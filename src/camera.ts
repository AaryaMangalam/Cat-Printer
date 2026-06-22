import { STAMP_STRIP_HEIGHT, drawStampStrip } from "./stamp";

/** The cat printer's fixed print width, in pixels. */
export const PRINT_WIDTH = 384;

/**
 * Load an image file (e.g. a photo from the device camera) into `canvas`,
 * scaled to the printer width with a date/time strip drawn below it.
 *
 * EXIF orientation is honored via `createImageBitmap`, so portrait photos from
 * the phone aren't drawn sideways.
 */
export async function loadImageToCanvas(
  file: File,
  canvas: HTMLCanvasElement,
  footerText: string,
  targetWidth: number = PRINT_WIDTH,
): Promise<void> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const photoHeight = Math.round((bitmap.height / bitmap.width) * targetWidth);
    canvas.width = targetWidth;
    canvas.height = photoHeight + STAMP_STRIP_HEIGHT;

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not get a 2D canvas context.");

    // White background so the strip (and any edges) print as blank paper.
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Photo on top, date/time strip directly below it.
    ctx.drawImage(bitmap, 0, 0, targetWidth, photoHeight);
    drawStampStrip(ctx, footerText, photoHeight, targetWidth);
  } finally {
    bitmap.close();
  }
}
