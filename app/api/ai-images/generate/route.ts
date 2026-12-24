import { generationKey } from "@/lib/workspace-access-policy";
import { ApiRequestError, readLimitedBody } from "@/lib/api-request";
import { enforceApiRateLimit } from "@/lib/api-rate-limit";
import { requireWorkspaceAccess } from "@/lib/api-auth";
import OpenAI from "openai";
import { toFile } from "openai/uploads";
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import sharp from "sharp";

export const runtime = "nodejs";
export const maxDuration = 120;

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const MAX_REQUEST_SIZE = 21 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 25000000;
const MAX_OUTPUT_SIZE = 100 * 1024;
const allowedTypes = ["image/png", "image/jpeg", "image/webp"];

const unavailable = "Image generation is temporarily unavailable.";

function buildPrompt(scene: string) {
  return `
Create ONE standalone, photorealistic ecommerce product photograph
based on the seller's uploaded original product photograph.

SCENE AND COMPOSITION:
${scene}

STRICT OUTPUT RULES:
- Exactly one complete product photograph.
- Exactly one instance of the product unless the original clearly contains a set.
- One continuous photographic scene.
- No collage, grid, montage, split screen, panels or multiple views.
- No duplicate products.
- No text, labels, watermarks or promotional claims.
- Do not add props that could be mistaken as included product components.

PRODUCT ACCURACY:
- Preserve the exact product identity and visible details.
- Preserve shape, proportions, colour, material, texture and design.
- Preserve the actual number of items and accessories.
- For jewellery, preserve exact chain, pendant, stones, settings and proportions.
- Never redesign, replace, remove or add product components.
- Never make the product look smaller, lighter, thinner or different.
- Never invent packaging, dimensions, weights, certifications or features.
- Models or display stands may present the product, but must not obscure or alter it.
- Only the background, lighting, setting and photographic composition may change.

The product must remain faithful to the seller's original photograph.
Create one individual marketplace-ready product photograph.
`;
}

async function compressUnderLimit(
  input: Buffer,
  outputFormat: "jpeg" | "png" | "webp"
) {
  const widths = [1024, 896, 768, 640, 512];
  const qualities = [76, 68, 60, 52, 44];
  let bestOutput: Buffer | null = null;

  for (const width of widths) {
    for (const quality of qualities) {
      let pipeline = sharp(input)
        .rotate()
        .resize({
          width,
          height: width,
          fit: "inside",
          withoutEnlargement: true,
        });

      if (outputFormat === "jpeg") {
        pipeline = pipeline.jpeg({
          quality,
          mozjpeg: true,
          chromaSubsampling: "4:2:0",
        });
      } else if (outputFormat === "webp") {
        pipeline = pipeline.webp({ quality, effort: 4 });
      } else {
        pipeline = pipeline.png({ compressionLevel: 9 });
      }

      const output = await pipeline.toBuffer();

      if (!bestOutput || output.length < bestOutput.length) {
        bestOutput = output;
      }

      if (output.length < MAX_OUTPUT_SIZE) return output;

      if (outputFormat === "png") break;
    }
  }

  if (!bestOutput) throw new Error("Image processing failed.");
  return bestOutput;
}

async function readImage(formData: FormData) {
  const image = formData.get("image");

  if (!(image instanceof File)) {
    throw new ApiRequestError(
      "Please upload a product image.",
      400
    );
  }

  if (!allowedTypes.includes(image.type)) {
    throw new ApiRequestError(
      "Supported formats are PNG, JPEG and WebP.",
      415
    );
  }

  if (image.size === 0 || image.size > MAX_FILE_SIZE) {
    throw new ApiRequestError(
      "Image must be between 1 byte and 20 MB.",
      413
    );
  }

  const buffer = Buffer.from(await image.arrayBuffer());

  try {
    const decoder = sharp(buffer, {
      limitInputPixels: MAX_IMAGE_PIXELS,
      failOn: "error",
    });

    const metadata = await decoder.metadata();

    const expectedFormat = {
      "image/jpeg": "jpeg",
      "image/png": "png",
      "image/webp": "webp",
    }[image.type];

    if (
      !metadata.width ||
      !metadata.height ||
      metadata.width * metadata.height > MAX_IMAGE_PIXELS ||
      metadata.format !== expectedFormat ||
      (metadata.pages || 1) > 1
    ) {
      throw new Error("Invalid image metadata");
    }

    await decoder
      .resize(64, 64, { fit: "inside" })
      .raw()
      .toBuffer();

  } catch {
    throw new ApiRequestError(
      "Invalid or unsupported image. Use a valid image under 25 megapixels.",
      400
    );
  }

  return { image, buffer };
}

async function createProductPlan(openai: OpenAI, buffer: Buffer, mimeType: string, imageCount: number) {
  const dataUrl = `data:${mimeType};base64,${buffer.toString("base64")}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_completion_tokens: 5000,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: `You are an ecommerce product photography art director.
Analyse the uploaded product image and create exactly ${imageCount} genuinely distinct,
product-relevant photography concepts.

Return JSON only in this shape:
{
  "productSummary": "short identification based only on visible evidence",
  "concepts": [
    { "title": "short scene name", "scene": "detailed visual direction" }
  ]
}

Rules:
- All ${imageCount} concepts must suit the actual visible product and its category.
- Vary setting, surface, composition, lighting and presentation meaningfully.
- Choose realistic contexts, not random unrelated backgrounds.
- Jewellery may use tasteful model presentation, jewellery busts, velvet,
  stone, wood, display stands and clean studio scenes when appropriate.
- Kitchen products may use relevant kitchen counters, dining settings,
  cooking contexts and organized shelves when appropriate.
- Fashion, decor, accessories and other categories must receive their own
  relevant visual contexts.
- These are examples, not fixed templates. Decide from the actual image.
- Keep the product as the clear hero subject in every concept.
- Never propose changing the product's design, colour, quantity or features.
- Do not assume unseen product details or claim a material unless visible.
- Do not create concepts that misrepresent what the seller will ship.
- Every scene must be distinct from the other ${imageCount - 1}.`,
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `Analyse this product and create the ${imageCount}-scene photography plan.`,
          },
          {
            type: "image_url",
            image_url: { url: dataUrl, detail: "high" },
          },
        ],
      },
    ],
  });

  const content = response.choices[0]?.message?.content;
  if (!content) throw new Error("AI did not return a product photography plan.");

  const parsed = JSON.parse(content) as {
    productSummary?: string;
    concepts?: { title?: string; scene?: string }[];
  };

  if (!Array.isArray(parsed.concepts) || parsed.concepts.length < imageCount) {
    const count = Array.isArray(parsed.concepts) ? parsed.concepts.length : 0;
    const finishReason = response.choices[0]?.finish_reason || "unknown";
    throw new Error(
      `Scene planning returned only ${count}/${imageCount} concepts (finish reason: ${finishReason}). Please retry.`
    );
  }

  const concepts = parsed.concepts.slice(0, imageCount).map((concept, index) => ({
    variation: index + 1,
    title: String(concept.title || `Concept ${index + 1}`).slice(0, 80),
    scene: String(concept.scene || "").slice(0, 1200),
  }));

  if (concepts.some((concept) => !concept.scene.trim())) {
    throw new Error("The image plan contains an incomplete scene. Please try again.");
  }

  return {
    productSummary: String(parsed.productSummary || "Product identified from uploaded image"),
    concepts,
  };
}

export async function POST(request: Request) {
  const access = await requireWorkspaceAccess();

  if (access.response) {
    return access.response;
  }
  const apiKey = generationKey();
  if (!apiKey) {
    return NextResponse.json({ success: false, error: unavailable }, { status: 503 });
  }
  try {
    const openai = new OpenAI({ apiKey });
    const contentType =
      request.headers.get("content-type") || "";

    if (!contentType.toLowerCase().startsWith(
      "multipart/form-data;"
    )) {
      throw new ApiRequestError(
        "Multipart image upload required.",
        415
      );
    }

    const bytes = await readLimitedBody(
      request,
      MAX_REQUEST_SIZE
    );

    let formData: FormData;

    try {
      formData = await new Response(
        Buffer.from(bytes),
        {
          headers: {
            "content-type": contentType,
          },
        }
      ).formData();
    } catch {
      throw new ApiRequestError(
        "Invalid image upload.",
        400
      );
    }
    const action = String(formData.get("action") || "generate");
    const { image, buffer } = await readImage(formData);

    if (action === "plan") {
      const imageCount = Number(formData.get("imageCount"));

      if (!Number.isInteger(imageCount) || imageCount < 1 || imageCount > 20) {
        return NextResponse.json(
          { success: false, error: "Image quantity must be between 1 and 20." },
          { status: 400 }
        );
      }

      const planLimitResponse =
        await enforceApiRateLimit("image_plan");

      if (planLimitResponse) {
        return planLimitResponse;
      }

      const plan = await createProductPlan(openai, buffer, image.type, imageCount);
      return NextResponse.json({ success: true, ...plan });
    }

    if (action !== "generate") {
      return NextResponse.json(
        { success: false, error: "Unsupported generation action." },
        { status: 400 }
      );
    }

    const outputFormat = String(formData.get("outputFormat") || "");

    if (!["jpeg", "png", "webp"].includes(outputFormat)) {
      return NextResponse.json(
        { success: false, error: "Choose JPEG, PNG or WebP output." },
        { status: 400 }
      );
    }

    const rawConcepts = formData.get("concepts");
    let concepts: { variation: number; title: string; scene: string }[];

    try {
      concepts = JSON.parse(String(rawConcepts || "[]"));
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid image concept." },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(concepts) ||
      concepts.length !== 1 ||
      concepts.some((item) =>
        !item ||
        typeof item !== "object" ||
        !Number.isInteger(item.variation) ||
        item.variation < 1 ||
        item.variation > 20 ||
        typeof item.title !== "string" ||
        item.title.length > 80 ||
        typeof item.scene !== "string" ||
        !item.scene.trim() ||
        item.scene.length > 1200
      )
    ) {
      return NextResponse.json(
        { success: false, error: "Generate requests must contain exactly one valid planned scene." },
        { status: 400 }
      );
    }

    const generationLimitResponse =
      await enforceApiRateLimit("image_generate");

    if (generationLimitResponse) {
      return generationLimitResponse;
    }

    const item = concepts[0];
    const response = await openai.images.edit({
      model: "gpt-image-1.5",
      image: await toFile(buffer, image.name, { type: image.type }),
      prompt: buildPrompt(item.scene),
      n: 1,
      input_fidelity: "high",
      output_format: outputFormat as "jpeg" | "png" | "webp",
      quality: "medium",
      size: "1024x1024",
    });

    const base64 = response.data?.[0]?.b64_json;
    if (!base64) {
      throw new Error(`Variation ${item.variation} returned no image.`);
    }

    const compressed = await compressUnderLimit(
      Buffer.from(base64, "base64"),
      outputFormat as "jpeg" | "png" | "webp"
    );

    const mimeType = outputFormat === "jpeg" ? "image/jpeg" : `image/${outputFormat}`;

    const generated = [{
      id: randomUUID(),
      variation: item.variation,
      title: item.title,
      mimeType,
      sizeBytes: compressed.length,
      dataUrl: `data:${mimeType};base64,${compressed.toString("base64")}`,
    }];

    return NextResponse.json({
      success: true,
      count: generated.length,
      images: generated,
    });
  } catch (error) {
    if (error instanceof OpenAI.AuthenticationError || error instanceof OpenAI.PermissionDeniedError) {
      return NextResponse.json({ success: false, error: unavailable }, { status: 503 });
    }
    if (error instanceof ApiRequestError) {
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: error.status }
      );
    }

    console.error(
      "OCTEWE AI IMAGE STUDIO REQUEST FAILED"
    );
    return NextResponse.json(
      {
        success: false,
        error: "Unable to process the product image. Please try again.",
      },
      { status: 500 }
    );
  }
}
