import "./style.css";
import { loadImageToCanvas } from "./camera";
import { formatStamp } from "./stamp";
import { dither, toRows, type DitherMethod } from "./dither";
import { printRows, bluetoothAvailable } from "./printer";

// Locked-in print settings, tuned on the GT01.
const DITHER_METHOD: DitherMethod = "atkinson";
const CONTRAST = 20;
const ROW_DELAY_MS = 0;

const canvas = document.querySelector<HTMLCanvasElement>("#capture")!;
const home = document.querySelector<HTMLElement>("#home")!;
const stage = document.querySelector<HTMLElement>("#stage")!;
const controls = document.querySelector<HTMLElement>("#controls")!;
const cameraInput = document.querySelector<HTMLInputElement>("#camera-input")!;
const uploadInput = document.querySelector<HTMLInputElement>("#upload-input")!;
const takeBtn = document.querySelector<HTMLButtonElement>("#take")!;
const uploadBtn = document.querySelector<HTMLButtonElement>("#upload")!;
const retakeBtn = document.querySelector<HTMLButtonElement>("#retake")!;
const printBtn = document.querySelector<HTMLButtonElement>("#print")!;
const statusEl = document.querySelector<HTMLDivElement>("#status")!;

type StatusKind = "info" | "error" | "success";

let hasPhoto = false;

function setStatus(message: string, kind: StatusKind = "info"): void {
  statusEl.textContent = message;
  statusEl.dataset.kind = kind;
  statusEl.hidden = false;
}

function describe(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

// Shared handler for both the camera and upload file inputs.
async function handleFile(input: HTMLInputElement): Promise<void> {
  const file = input.files?.[0];
  input.value = ""; // reset so picking the same source again still fires
  if (!file) return;

  try {
    await loadImageToCanvas(file, canvas, formatStamp());
    hasPhoto = true;
    home.hidden = true;
    stage.hidden = false;
    controls.hidden = false;
    setStatus("Photo ready. Tap Print to send it to the printer.", "info");
  } catch (err) {
    setStatus(`Could not load image: ${describe(err)}`, "error");
  }
}

// "Take Photo"/"Retake" open the device camera; "Upload Image" opens the picker.
takeBtn.addEventListener("click", () => cameraInput.click());
retakeBtn.addEventListener("click", () => cameraInput.click());
uploadBtn.addEventListener("click", () => uploadInput.click());
cameraInput.addEventListener("change", () => handleFile(cameraInput));
uploadInput.addEventListener("change", () => handleFile(uploadInput));

printBtn.addEventListener("click", async () => {
  if (!hasPhoto) return;
  if (!bluetoothAvailable()) {
    setStatus("Web Bluetooth isn't available — use Chrome on Android or desktop.", "error");
    return;
  }
  printBtn.disabled = true;
  retakeBtn.disabled = true;
  try {
    setStatus("Connecting to printer...", "info");
    const rows = toRows(dither(canvas, DITHER_METHOD, CONTRAST));
    await printRows(rows, { rowDelayMs: ROW_DELAY_MS });
    setStatus("Printed", "success");
  } catch (err) {
    setStatus(`Print failed: ${describe(err)}`, "error");
  } finally {
    printBtn.disabled = false;
    retakeBtn.disabled = false;
  }
});

if (!window.isSecureContext) {
  setStatus("Needs HTTPS or localhost for camera + Bluetooth access.", "error");
}
