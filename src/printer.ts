import { CatPrinter } from "@opuu/cat-printer";
import { floydSteinbergRows } from "./dither";

/** True if the browser exposes the Web Bluetooth API. */
export function bluetoothAvailable(): boolean {
  return typeof navigator !== "undefined" && "bluetooth" in navigator;
}

// Delay between sending each row. The SDK's own printBitmap() fires writes with
// no pacing, which overruns the printer's buffer (it prints ~50 rows then
// stops). A short gap lets the printer keep up. Lower = faster but riskier.
const ROW_DELAY_MS = 20;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// A single printer instance is reused across prints so we don't re-prompt the
// browser's device chooser every time.
let printer: CatPrinter | null = null;

async function ensureConnected(): Promise<CatPrinter> {
  if (printer && printer.isConnected()) return printer;
  printer = new CatPrinter({ debug: true });
  // connect() opens the browser's Bluetooth device chooser; it must run inside
  // a user gesture (the Print button click), so keep it first in that chain.
  // It also runs prepare() internally, setting print speed and energy.
  await printer.connect();
  return printer;
}

/**
 * Connect (if needed) and print the canvas image, sending each row with a small
 * delay so the printer's buffer doesn't overrun.
 */
export async function printCanvas(canvas: HTMLCanvasElement): Promise<void> {
  const p = await ensureConnected();
  const rows = floydSteinbergRows(canvas);

  // Send every row (including blank ones) so paper advances uniformly and the
  // image keeps its proportions.
  for (const row of rows) {
    await p.draw(row);
    await sleep(ROW_DELAY_MS);
  }

  // Feed a little so the print clears the tear bar.
  await p.feed(80);
}
