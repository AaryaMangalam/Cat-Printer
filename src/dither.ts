import { PRINT_WIDTH } from "./camera";

/**
 * Convert a 384px-wide canvas into packed 1-bit rows using Floyd–Steinberg
 * dithering (the best choice for photographs — error diffusion preserves
 * gradients and skin tones).
 *
 * Each row is `PRINT_WIDTH / 8` bytes. A set bit means a black pixel, with the
 * least-significant bit being the leftmost pixel — the cat printer's bitmap
 * format.
 */
export function floydSteinbergRows(canvas: HTMLCanvasElement): Uint8Array[] {
  if (canvas.width !== PRINT_WIDTH) {
    throw new Error(`Canvas must be ${PRINT_WIDTH}px wide, got ${canvas.width}px.`);
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not get a 2D canvas context.");

  const { width, height } = canvas;
  const { data } = ctx.getImageData(0, 0, width, height);

  // Grayscale buffer we can diffuse quantization error into.
  const gray = new Float32Array(width * height);
  for (let i = 0; i < gray.length; i++) {
    gray[i] = (data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2]) / 3;
  }

  // Floyd–Steinberg error diffusion (kernel from the original algorithm).
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const oldVal = gray[idx];
      const newVal = oldVal < 128 ? 0 : 255;
      gray[idx] = newVal;
      const err = oldVal - newVal;
      if (x + 1 < width) gray[idx + 1] += (err * 7) / 16;
      if (x > 0 && y + 1 < height) gray[idx - 1 + width] += (err * 3) / 16;
      if (y + 1 < height) gray[idx + width] += (err * 5) / 16;
      if (x + 1 < width && y + 1 < height) gray[idx + 1 + width] += (err * 1) / 16;
    }
  }

  // Pack to 1 bit per pixel (black = 1, LSB = leftmost pixel).
  const bytesPerRow = width / 8;
  const rows: Uint8Array[] = [];
  for (let y = 0; y < height; y++) {
    const row = new Uint8Array(bytesPerRow);
    for (let x = 0; x < width; x++) {
      if (gray[y * width + x] < 128) {
        row[x >> 3] |= 1 << (x & 7);
      }
    }
    rows.push(row);
  }
  return rows;
}
