import { defineConfig } from "vite";
import basicSsl from "@vitejs/plugin-basic-ssl";

// `base: "./"` keeps asset paths relative so the same build works when served
// from a GitHub Pages project subpath (e.g. /Cat-Printer/) or from root.
//
// The dev server runs over HTTPS (self-signed) and is exposed on the local
// network so a phone on the same WiFi can reach it — camera + Web Bluetooth
// both require a secure context, which a plain http:// LAN address is not.
export default defineConfig({
  base: "./",
  plugins: [basicSsl()],
  server: {
    host: true,
  },
});
