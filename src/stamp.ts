// Height (px) of the white strip drawn under the photo for the date/time.
export const STAMP_STRIP_HEIGHT = 40;

const STAMP_MAX_FONT_PX = 20;
const STAMP_MIN_FONT_PX = 10;
const STAMP_PADDING = 12;
const STAMP_FONT_STACK = "ui-sans-serif, system-ui, sans-serif";

/** English ordinal suffix for a day of the month: 1st, 2nd, 3rd, 4th, 21st… */
function ordinalSuffix(day: number): string {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) return "th";
  switch (day % 10) {
    case 1:
      return "st";
    case 2:
      return "nd";
    case 3:
      return "rd";
    default:
      return "th";
  }
}

const pad2 = (n: number): string => String(n).padStart(2, "0");

/**
 * Format a date as `Monday, 22nd June 2026 | 14:52` (24-hour time).
 */
export function formatStamp(date: Date = new Date()): string {
  const weekday = date.toLocaleDateString("en-US", { weekday: "long" });
  const month = date.toLocaleDateString("en-US", { month: "long" });
  const day = date.getDate();
  const time = `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  return `${weekday}, ${day}${ordinalSuffix(day)} ${month} ${date.getFullYear()} | ${time}`;
}

/**
 * Draw the date/time strip: a white band with centered black text. The font
 * shrinks to fit so a long date never clips the printer's 384px width.
 */
export function drawStampStrip(
  ctx: CanvasRenderingContext2D,
  text: string,
  top: number,
  width: number,
): void {
  ctx.fillStyle = "white";
  ctx.fillRect(0, top, width, STAMP_STRIP_HEIGHT);

  ctx.fillStyle = "black";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const maxTextWidth = width - STAMP_PADDING * 2;
  let fontPx = STAMP_MAX_FONT_PX;
  while (fontPx > STAMP_MIN_FONT_PX) {
    ctx.font = `bold ${fontPx}px ${STAMP_FONT_STACK}`;
    if (ctx.measureText(text).width <= maxTextWidth) break;
    fontPx -= 1;
  }

  ctx.fillText(text, width / 2, top + STAMP_STRIP_HEIGHT / 2);
}
