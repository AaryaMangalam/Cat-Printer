/** The cat printer's fixed print width, in pixels. */
export const PRINT_WIDTH = 384;

/**
 * Start the rear camera and stream it into the given <video> element.
 * Resolves once the stream is playing.
 */
export async function startCamera(video: HTMLVideoElement): Promise<MediaStream> {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: { ideal: "environment" },
      width: { ideal: 1280 },
      height: { ideal: 720 },
    },
    audio: false,
  });
  video.srcObject = stream;
  await video.play();
  return stream;
}

/**
 * Capture the current video frame into `canvas`, scaled to the printer width
 * while preserving aspect ratio.
 */
export function captureFrame(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  targetWidth: number = PRINT_WIDTH,
): void {
  const { videoWidth, videoHeight } = video;
  if (!videoWidth || !videoHeight) {
    throw new Error("Camera is not ready yet — give it a moment.");
  }

  const targetHeight = Math.round((videoHeight / videoWidth) * targetWidth);
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not get a 2D canvas context.");
  ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
}
