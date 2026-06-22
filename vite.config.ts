import { defineConfig, type Plugin } from "vite";
import basicSsl from "@vitejs/plugin-basic-ssl";

// Content Security Policy for the production build. It's injected only at build
// time so it doesn't interfere with Vite's dev server, which needs inline
// scripts + websockets for hot-reload. GitHub Pages can't set HTTP headers, so
// this ships as a <meta> tag. Note: frame-ancestors and HSTS can't be enforced
// via <meta> — only as real headers.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join("; ");

function cspPlugin(): Plugin {
  return {
    name: "inject-csp",
    apply: "build",
    transformIndexHtml() {
      return [
        {
          tag: "meta",
          attrs: { "http-equiv": "Content-Security-Policy", content: CSP },
          injectTo: "head-prepend",
        },
      ];
    },
  };
}

// `base: "./"` keeps asset paths relative so the same build works when served
// from a GitHub Pages project subpath (e.g. /Cat-Printer/) or from root.
//
// The dev server runs over HTTPS (self-signed) and is exposed on the local
// network so a phone on the same WiFi can reach it — camera + Web Bluetooth
// both require a secure context, which a plain http:// LAN address is not.
export default defineConfig({
  base: "./",
  plugins: [basicSsl(), cspPlugin()],
  server: {
    host: true,
  },
});
