import { AutoModel, AutoProcessor, RawImage } from "@huggingface/transformers";

const modelId = "Nablo404/birefnet-lite-webgpu";
const revision = "10883585422a51cbdba03688af08be8425c3bdca";

self.onmessage = async ({ data }: MessageEvent<Blob>) => {
  try {
    const gpu = navigator as Navigator & {
      gpu?: { requestAdapter(): Promise<{ features: { has(feature: string): boolean } } | null> };
    };
    const adapter = await gpu.gpu?.requestAdapter();
    if (!adapter?.features.has("shader-f16")) throw new Error("This device does not support FP16 WebGPU.");

    self.postMessage({ stage: "Loading the background-removal model…" });
    const [model, processor] = await Promise.all([
      AutoModel.from_pretrained(modelId, {
        revision, device: "webgpu", dtype: "fp16",
        progress_callback(event) {
          if (event.status === "progress" && event.file.endsWith(".onnx")) {
            self.postMessage({ stage: `Loading the background-removal model · ${Math.round(event.progress)}%` });
          }
        },
      }),
      AutoProcessor.from_pretrained(modelId, { revision }),
    ]);
    try {
      self.postMessage({ stage: "Separating the product from its background…" });
      const image = await RawImage.fromBlob(data);
      const inputs = await processor(image);
      const result = await model({ input_image: inputs.pixel_values });
      const output = result.output_image;
      if (!output) throw new Error("The model returned no mask.");
      const mask = RawImage.fromTensor(output[0].sigmoid().mul(255).to("uint8")).grayscale();
      const resized = await mask.resize(image.width, image.height);
      const product = image.rgba();
      // A cutout may reduce the original alpha but must never make invisible pixels opaque.
      for (let i = 0; i < resized.data.length; i++) {
        product.data[i * 4 + 3] = Math.round(product.data[i * 4 + 3] * resized.data[i] / 255);
      }
      const canvas = product.toCanvas() as unknown as OffscreenCanvas;
      const imageBlob = await canvas.convertToBlob({ type: "image/png" });
      self.postMessage({ image: imageBlob });
    } finally {
      await model.dispose();
    }
  } catch {
    self.postMessage({ error: "Background removal is unavailable for this image or device." });
  }
};
