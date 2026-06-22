# Cat Printer

Print photos straight from your phone to a cheap Bluetooth thermal "cat printer" — no app store, no backend, just a web page.

### ▶ Live: **https://aaryamangalam.github.io/Cat-Printer/**

Take a photo (or upload one), it gets stamped with the date and time, and prints to a GT01-class cat printer over Web Bluetooth — entirely in the browser.

## Features

- **Capture or upload** — use the device camera (front/back, flash, zoom all handled natively) or pick an existing image
- **Automatic date/time caption** printed below the photo (`Weekday, Nth Month Year | HH:MM`)
- **Floyd–Steinberg dithering** for smooth, photo-friendly thermal output
- **Fully client-side** — prints over Web Bluetooth directly from the browser; nothing leaves your device
- **Add to home screen** with its own name and icon (web manifest)

## Requirements

- A **Chromium browser** — Chrome or Edge on Android or desktop. Web Bluetooth isn't supported in Safari or Firefox, so iOS Safari won't work.
- A compatible cat printer. Tested on a **GT01**; other models using the same protocol (GB01/02/03, YT01, MX-series) are likely to work.

## How it works

1. The chosen image is drawn to a **384px-wide** canvas (the printer's fixed width) with a white caption strip beneath it.
2. The canvas is dithered to 1-bit black/white using Floyd–Steinberg error diffusion.
3. Each row is streamed to the printer over Web Bluetooth, **paced** so the printer's buffer doesn't overrun.

The BLE connection and command protocol use the [`@opuu/cat-printer`](https://github.com/opuu/cat-printer) SDK; dithering and row pacing live in [`src/dither.ts`](src/dither.ts) and [`src/printer.ts`](src/printer.ts).

## Local development

```bash
npm install
npm run dev      # serves HTTPS on localhost and your LAN IP
```

Camera and Web Bluetooth require a **secure context**, so the dev server runs over HTTPS (self-signed). To test on a phone, open the printed `https://<your-lan-ip>:5173/` URL on a device on the same WiFi and accept the one-time certificate warning.

```bash
npm run build    # type-check + production build to dist/
npm run preview  # preview the production build locally
```

## Deployment

Every push to `main` triggers [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which builds the app and publishes it to GitHub Pages.

## Acknowledgements

- [`@opuu/cat-printer`](https://github.com/opuu/cat-printer) — in-browser BLE SDK for cat printers (AGPL-3.0)
- The cat-printer reverse-engineering community, including [rbaron/catprinter](https://github.com/rbaron/catprinter)
