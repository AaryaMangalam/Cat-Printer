import "./style.css";
import { loadImageToCanvas } from "./camera";
import { formatStamp } from "./stamp";
import { printCanvas, bluetoothAvailable } from "./printer";

const canvas = document.querySelector<HTMLCanvasElement>("#capture")!;
const placeholder = document.querySelector<HTMLParagraphElement>("#placeholder")!;
const fileInput = document.querySelector<HTMLInputElement>("#file")!;
const takeBtn = document.querySelector<HTMLButtonElement>("#take")!;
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

// "Take Photo" opens the device camera (or photo picker) via the file input.
takeBtn.addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", async () => {
  const file = fileInput.files?.[0];
  fileInput.value = ""; // reset so picking the same source again still fires
  if (!file) return;

  try {
    await loadImageToCanvas(file, canvas, formatStamp());
    canvas.hidden = false;
    placeholder.hidden = true;
    printBtn.hidden = false;
    takeBtn.textContent = "Retake 📷";
    hasPhoto = true;
    setStatus("Photo ready. Tap Print to send it to the printer.", "info");
  } catch (err) {
    setStatus(`Could not load photo: ${describe(err)}`, "error");
  }
});

printBtn.addEventListener("click", async () => {
  if (!hasPhoto) return;
  if (!bluetoothAvailable()) {
    setStatus("Web Bluetooth isn't available — use Chrome on Android or desktop.", "error");
    return;
  }
  printBtn.disabled = true;
  takeBtn.disabled = true;
  try {
    setStatus("Connecting to printer…", "info");
    await printCanvas(canvas);
    setStatus("Printed ✅", "success");
  } catch (err) {
    setStatus(`Print failed: ${describe(err)}`, "error");
  } finally {
    printBtn.disabled = false;
    takeBtn.disabled = false;
  }
});

if (!window.isSecureContext) {
  setStatus("Needs HTTPS or localhost for camera + Bluetooth access.", "error");
}
