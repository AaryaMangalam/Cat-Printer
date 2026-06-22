import "./style.css";
import { startCamera, captureFrame } from "./camera";
import { formatStamp } from "./stamp";
import { printCanvas, bluetoothAvailable } from "./printer";

const video = document.querySelector<HTMLVideoElement>("#preview")!;
const canvas = document.querySelector<HTMLCanvasElement>("#capture")!;
const snapBtn = document.querySelector<HTMLButtonElement>("#snap")!;
const retakeBtn = document.querySelector<HTMLButtonElement>("#retake")!;
const printBtn = document.querySelector<HTMLButtonElement>("#print")!;
const statusEl = document.querySelector<HTMLDivElement>("#status")!;

type StatusKind = "info" | "error" | "success";

function setStatus(message: string, kind: StatusKind = "info"): void {
  statusEl.textContent = message;
  statusEl.dataset.kind = kind;
  statusEl.hidden = false;
}

function describe(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function showLiveView(): void {
  canvas.hidden = true;
  video.hidden = false;
  snapBtn.hidden = false;
  retakeBtn.hidden = true;
  printBtn.hidden = true;
}

function showCapturedView(): void {
  video.hidden = true;
  canvas.hidden = false;
  snapBtn.hidden = true;
  retakeBtn.hidden = false;
  printBtn.hidden = false;
}

snapBtn.addEventListener("click", () => {
  try {
    captureFrame(video, canvas, formatStamp());
    showCapturedView();
    setStatus("Captured. Tap Print to send it to the printer.", "info");
  } catch (err) {
    setStatus(`Capture failed: ${describe(err)}`, "error");
  }
});

retakeBtn.addEventListener("click", () => {
  showLiveView();
  statusEl.hidden = true;
});

printBtn.addEventListener("click", async () => {
  if (!bluetoothAvailable()) {
    setStatus("Web Bluetooth isn't available — use Chrome on Android or desktop.", "error");
    return;
  }
  printBtn.disabled = true;
  retakeBtn.disabled = true;
  try {
    setStatus("Connecting to printer…", "info");
    await printCanvas(canvas);
    setStatus("Printed ✅", "success");
  } catch (err) {
    setStatus(`Print failed: ${describe(err)}`, "error");
  } finally {
    printBtn.disabled = false;
    retakeBtn.disabled = false;
  }
});

async function init(): Promise<void> {
  if (!window.isSecureContext) {
    setStatus("Needs HTTPS or localhost for camera + Bluetooth access.", "error");
  }
  try {
    await startCamera(video);
    showLiveView();
  } catch (err) {
    setStatus(`Camera error: ${describe(err)}`, "error");
  }
}

void init();
