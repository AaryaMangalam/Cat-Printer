import { PRINT_WIDTH } from "./camera";

export type DitherMethod = "floyd-steinberg" | "atkinson" | "bayer" | "threshold";

/** A 1-bit image: `pixels[y*width + x]` is 1 for a black dot, 0 for white. */
export interface BinaryImage {
  width: number;
  height: number;
  pixels: Uint8Array;
}

// Standard recursive 8x8 Bayer matrix (values 0..63) for ordered dithering.
const BAYER_8 = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46,
  6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27,
  49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21,
];

/** Read the canvas as a grayscale buffer (0..255), applying a contrast adjustment. */
function toGrayscale(canvas: HTMLCanvasElement, contrast: number): Float32Array {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not get a 2D canvas context.");
  const { width, height } = canvas;
  const { data } = ctx.getImageData(0, 0, width, height);

  // Standard contrast factor; `contrast` is roughly -100..100.
  const factor = (259 * (contrast + 255)) / (255 * (259 - contrast));
  const gray = new Float32Array(width * height);
  for (let i = 0; i < gray.length; i++) {
    const avg = (data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2]) / 3;
    gray[i] = Math.max(0, Math.min(255, factor * (avg - 128) + 128));
  }
  return gray;
}

/** Floyd–Steinberg error diffusion — most detail, but can look grainy. */
function floydSteinberg(gray: Float32Array, w: number, h: number, out: Uint8Array): void {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const newV = gray[i] < 128 ? 0 : 255;
      const err = gray[i] - newV;
      out[i] = newV === 0 ? 1 : 0;
      if (x + 1 < w) gray[i + 1] += (err * 7) / 16;
      if (x > 0 && y + 1 < h) gray[i - 1 + w] += (err * 3) / 16;
      if (y + 1 < h) gray[i + w] += (err * 5) / 16;
      if (x + 1 < w && y + 1 < h) gray[i + 1 + w] += (err * 1) / 16;
    }
  }
}

/** Atkinson dithering — higher contrast, cleaner, less ink than Floyd–Steinberg. */
function atkinson(gray: Float32Array, w: number, h: number, out: Uint8Array): void {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const newV = gray[i] < 128 ? 0 : 255;
      const err = (gray[i] - newV) / 8;
      out[i] = newV === 0 ? 1 : 0;
      const spread = (xx: number, yy: number) => {
        if (xx >= 0 && xx < w && yy >= 0 && yy < h) gray[yy * w + xx] += err;
      };
      spread(x + 1, y);
      spread(x + 2, y);
      spread(x - 1, y + 1);
      spread(x, y + 1);
      spread(x + 1, y + 1);
      spread(x, y + 2);
    }
  }
}

/** Bayer ordered dithering — regular cross-hatch pattern, no random grain. */
function bayer(gray: Float32Array, w: number, h: number, out: Uint8Array): void {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const threshold = ((BAYER_8[(y & 7) * 8 + (x & 7)] + 0.5) * 255) / 64;
      out[y * w + x] = gray[y * w + x] < threshold ? 1 : 0;
    }
  }
}

/** Plain threshold — pure black/white, high contrast, best for line art/text. */
function thresholdDither(gray: Float32Array, out: Uint8Array): void {
  for (let i = 0; i < gray.length; i++) out[i] = gray[i] < 128 ? 1 : 0;
}

/**
 * Convert a 384px-wide canvas to a 1-bit image using the chosen dithering
 * method and contrast adjustment.
 */
export function dither(
  canvas: HTMLCanvasElement,
  method: DitherMethod,
  contrast = 0,
): BinaryImage {
  if (canvas.width !== PRINT_WIDTH) {
    throw new Error(`Canvas must be ${PRINT_WIDTH}px wide, got ${canvas.width}px.`);
  }
  const { width, height } = canvas;
  const gray = toGrayscale(canvas, contrast);
  const pixels = new Uint8Array(width * height);

  switch (method) {
    case "floyd-steinberg":
      floydSteinberg(gray, width, height, pixels);
      break;
    case "atkinson":
      atkinson(gray, width, height, pixels);
      break;
    case "bayer":
      bayer(gray, width, height, pixels);
      break;
    case "threshold":
      thresholdDither(gray, pixels);
      break;
  }
  return { width, height, pixels };
}

/**
 * Pack a 1-bit image into printer rows (`width / 8` bytes each, set bit = black,
 * least-significant bit = leftmost pixel).
 */
export function toRows(image: BinaryImage): Uint8Array[] {
  const { width, height, pixels } = image;
  const bytesPerRow = width / 8;
  const rows: Uint8Array[] = [];
  for (let y = 0; y < height; y++) {
    const row = new Uint8Array(bytesPerRow);
    for (let x = 0; x < width; x++) {
      if (pixels[y * width + x]) row[x >> 3] |= 1 << (x & 7);
    }
    rows.push(row);
  }
  return rows;
}
