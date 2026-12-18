"use client";

import {
  AutoModel,
  AutoProcessor,
  RawImage,
} from "@huggingface/transformers";

const MODEL_ID = "Nablo404/birefnet-lite-webgpu";

type ProgressUpdate = {
  status?: string;
  progress?: number;
  file?: string;
};

type ModelBundle = {
  model: Awaited<ReturnType<typeof AutoModel.from_pretrained>>;
  processor: Awaited<ReturnType<typeof AutoProcessor.from_pretrained>>;
};

let modelPromise: Promise<ModelBundle> | null = null;

async function loadModel(
  onProgress?: (message: string) => void,
): Promise<ModelBundle> {
  if (!modelPromise) {
    modelPromise = (async () => {
      const model = await AutoModel.from_pretrained(MODEL_ID, {
        device: "webgpu",
        dtype: "fp16",
        progress_callback: (event: ProgressUpdate) => {
          if (event.status === "progress") {
            onProgress?.(
              `Downloading background-removal model: ${Math.round(event.progress ?? 0)}%`,
            );
          }
        },
      });

      const processor = await AutoProcessor.from_pretrained(MODEL_ID);

      return { model, processor };
    })().catch((error) => {
      modelPromise = null;
      throw error;
    });
  }

  return modelPromise;
}

export async function removeImageBackground(
  file: File,
  onProgress?: (message: string) => void,
): Promise<HTMLCanvasElement> {
  onProgress?.("Loading AI background-removal model...");

  const { model, processor } = await loadModel(onProgress);

  onProgress?.("Analysing your product image...");

  const image = await RawImage.fromBlob(file);
  const { pixel_values } = await processor(image);

  const result = await model({ input_image: pixel_values });

  if (!result.output_image) {
    throw new Error("The background-removal model returned no segmentation mask.");
  }

  const maskTensor = result.output_image[0]
    .sigmoid()
    .mul(255)
    .to("uint8");

  const mask = RawImage.fromTensor(maskTensor).grayscale();
  const resizedMask = await mask.resize(image.width, image.height);

  const product = image.clone().rgba();
  product.putAlpha(resizedMask);

  const canvas = product.toCanvas() as HTMLCanvasElement;

  if (!canvas || !canvas.width || !canvas.height) {
    throw new Error("Could not create the transparent product image.");
  }

  onProgress?.("Product background removed successfully.");

  return canvas;
}
