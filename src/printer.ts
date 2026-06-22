import { CatPrinter } from "@opuu/cat-printer";

/** True if the browser exposes the Web Bluetooth API. */
export function bluetoothAvailable(): boolean {
  return typeof navigator !== "undefined" && "bluetooth" in navigator;
}

// A single printer instance is reused across prints so we don't re-prompt the
// browser's device chooser every time.
let printer: CatPrinter | null = null;

async function ensureConnected(): Promise<CatPrinter> {
  if (printer && printer.isConnected()) return printer;
  printer = new CatPrinter({ debug: true });
  // connect() opens the browser's Bluetooth device chooser; it must run inside
  // a user gesture (the Print button click), so keep it first in that chain.
  await printer.connect();
  return printer;
}

/**
 * Connect (if needed) and print the canvas image to the printer, applying
 * Floyd–Steinberg dithering — the best fit for photographs.
 */
export async function printCanvas(canvas: HTMLCanvasElement): Promise<void> {
  const p = await ensureConnected();
  const dataUrl = canvas.toDataURL("image/png");
  await p.printImage(dataUrl, { dither: "floyd-steinberg" });
  // Feed a little so the print clears the tear bar.
  await p.feed(80);
}
