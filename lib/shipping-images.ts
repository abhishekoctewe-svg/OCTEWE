export const MAX_VARIATIONS = 40;
export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
export const MAX_IMAGE_EDGE = 8192;
export const MAX_IMAGE_PIXELS = 24_000_000;
const OUTPUT_EDGE = 1024;
const PALETTE = ["#ffffff", "#f2f5f7", "#f5f1eb", "#ebf1f3", "#efeeeb"];

export type ImageMode = "product" | "model";
export class InvalidCutoutError extends Error {}

export async function validateShippingImage(file: Blob) {
  if (!file.size || file.size > MAX_UPLOAD_BYTES) throw new Error("Choose an image no larger than 20 MiB.");
  const data = new DataView(await file.arrayBuffer());
  const tag = (offset: number, value: string) => [...value].every((char, i) =>
    offset + i < data.byteLength && data.getUint8(offset + i) === char.charCodeAt(0));
  let width = 0;
  let height = 0;
  let format = "";
  const n = data.byteLength;

  if (n >= 33 && data.getUint32(0) === 0x89504e47 && data.getUint32(4) === 0x0d0a1a0a && data.getUint32(8) === 13 && tag(12, "IHDR")) {
    format = "image/png";
    width = data.getUint32(16);
    height = data.getUint32(20);
    for (let offset = 8; offset + 12 <= n;) {
      if (tag(offset + 4, "acTL")) throw new Error("Choose a still image. Animated files are unsupported.");
      if (tag(offset + 4, "IDAT")) break;
      offset += 12 + data.getUint32(offset);
    }
  } else if (n >= 20 && tag(0, "RIFF") && tag(8, "WEBP") && data.getUint32(4, true) + 8 === n) {
    format = "image/webp";
    const size = data.getUint32(16, true);
    if (20 + size <= n) {
      if (tag(12, "VP8X") && size === 10) {
        if (data.getUint8(20) & 2) throw new Error("Choose a still image. Animated files are unsupported.");
        width = 1 + (data.getUint32(23, true) & 0xffffff);
        height = 1 + (data.getUint32(26, true) & 0xffffff);
      } else if (tag(12, "VP8L") && size >= 5 && data.getUint8(20) === 0x2f) {
        const bits = data.getUint32(21, true);
        width = 1 + (bits & 0x3fff);
        height = 1 + ((bits >>> 14) & 0x3fff);
      } else if (tag(12, "VP8 ") && size >= 10 && data.getUint8(23) === 0x9d && data.getUint16(24) === 0x012a) {
        width = data.getUint16(26, true) & 0x3fff;
        height = data.getUint16(28, true) & 0x3fff;
      }
    }
  } else if (n >= 4 && data.getUint16(0) === 0xffd8) {
    format = "image/jpeg";
    for (let offset = 2; offset + 4 <= n && data.getUint8(offset++) === 0xff;) {
      while (offset < n && data.getUint8(offset) === 0xff) offset++;
      if (offset + 3 > n) break;
      const marker = data.getUint8(offset++);
      if (marker === 0xda || marker === 0xd9) break;
      const length = data.getUint16(offset);
      if (length < 2 || offset + length > n) break;
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker) && length >= 8) {
        height = data.getUint16(offset + 3);
        width = data.getUint16(offset + 5);
        break;
      }
      offset += length;
    }
  }
  if (!format) throw new Error("Choose a PNG, JPEG or WebP image.");
  if (file.type && file.type !== format) throw new Error("The file contents do not match the declared image format.");
  if (!width || !height) throw new Error("This image header is incomplete or damaged.");
  checkDimensions(width, height);
  return { width, height, format };
}

function checkDimensions(width: number, height: number) {
  if (Math.min(width, height) < 16 || Math.max(width, height) > MAX_IMAGE_EDGE || width * height > MAX_IMAGE_PIXELS) {
    throw new Error("Use an image at least 16 × 16 pixels, with a maximum side of 8,192 pixels and up to 24 megapixels.");
  }
}

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser could not create an image canvas.");
  context.imageSmoothingQuality = "high";
  return { canvas, context };
}

function encode(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("The browser could not encode this image.")), type, quality);
  });
}

export async function prepareShippingImage(file: Blob) {
  const { width, height, format } = await validateShippingImage(file);
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file.slice(0, file.size, format), { imageOrientation: "from-image" });
  } catch {
    throw new Error("This browser could not decode the image. Try exporting it again as PNG or JPEG.");
  }
  try {
    checkDimensions(bitmap.width, bitmap.height);
    if (!(bitmap.width === width && bitmap.height === height) && !(bitmap.width === height && bitmap.height === width)) {
      throw new Error("The decoded image size does not match its header.");
    }
    const scale = Math.min(1, 1536 / Math.max(bitmap.width, bitmap.height));
    const { canvas, context } = makeCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
    try {
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return { source: await encode(canvas, "image/png"), width: bitmap.width, height: bitmap.height };
    } finally {
      canvas.width = 0;
    }
  } finally {
    bitmap.close();
  }
}

function foregroundBounds(bitmap: ImageBitmap) {
  const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
  const { canvas, context } = makeCanvas(Math.max(1, Math.round(bitmap.width * scale)), Math.max(1, Math.round(bitmap.height * scale)));
  try {
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    let left = canvas.width, top = canvas.height, right = -1, bottom = -1;
    let visible = 0;
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        if (data[(y * canvas.width + x) * 4 + 3] < 16) continue;
        visible++;
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
      }
    }
    const area = visible / (canvas.width * canvas.height);
    if (area < 0.01 || area > 0.995) throw new InvalidCutoutError("The cutout did not isolate a usable foreground.");
    const x = Math.max(0, Math.floor((left - 4) / scale));
    const y = Math.max(0, Math.floor((top - 4) / scale));
    return { x, y, width: Math.min(bitmap.width, Math.ceil((right + 5) / scale)) - x,
      height: Math.min(bitmap.height, Math.ceil((bottom + 5) / scale)) - y };
  } finally {
    canvas.width = 0;
  }
}

export async function renderShippingVariations({
  source, cutout, mode, start, total, signal, onImage,
}: {
  source: Blob;
  cutout: boolean;
  mode: ImageMode;
  start: number;
  total: number;
  signal: AbortSignal;
  onImage: (variation: number, blob: Blob, thumbnail: Blob) => void | Promise<void>;
}) {
  signal.throwIfAborted();
  const bitmap = await createImageBitmap(source);
  try {
    const bounds = cutout ? foregroundBounds(bitmap) : { x: 0, y: 0, width: bitmap.width, height: bitmap.height };
    const { canvas, context } = makeCanvas(OUTPUT_EDGE, OUTPUT_EDGE);
    const thumb = makeCanvas(240, 240);
    try {
      for (let index = start; index < total; index++) {
        signal.throwIfAborted();
        const background = PALETTE[index % PALETTE.length];
        const target = (mode === "model" ? 994 : 900) - Math.floor(index / PALETTE.length) * 16;
        const scale = target / Math.max(bounds.width, bounds.height);
        const width = bounds.width * scale;
        const height = bounds.height * scale;
        context.fillStyle = background;
        context.fillRect(0, 0, OUTPUT_EDGE, OUTPUT_EDGE);
        context.drawImage(bitmap, bounds.x, bounds.y, bounds.width, bounds.height,
          (OUTPUT_EDGE - width) / 2, (OUTPUT_EDGE - height) / 2, width, height);
        thumb.context.drawImage(canvas, 0, 0, 240, 240);
        const [blob, thumbnail] = await Promise.all([
          encode(canvas, "image/jpeg", 0.88), encode(thumb.canvas, "image/jpeg", 0.78),
        ]);
        signal.throwIfAborted();
        await onImage(index + 1, blob, thumbnail);
      }
    } finally {
      canvas.width = 0;
      thumb.canvas.width = 0;
    }
  } finally {
    bitmap.close();
  }
}
