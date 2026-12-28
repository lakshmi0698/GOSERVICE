import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";

const SITE_URL = (process.env.VITE_SITE_URL || "https://goservices.pages.dev").replace(/\/$/, "");

/** Injects the production URL into canonical/OG tags and emits robots.txt + sitemap.xml. */
function siteUrlPlugin(): Plugin {
  return {
    name: "goservices-site-url",
    transformIndexHtml: (html) => html.replaceAll("__SITE_URL__", SITE_URL),
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "robots.txt", source: `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${SITE_URL}/sitemap.xml\n` });
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${SITE_URL}/</loc></url>\n  <url><loc>${SITE_URL}/privacy/</loc></url>\n</urlset>\n` });
    },
  };
}

export default defineConfig({
  plugins: [react(), siteUrlPlugin()],
  server: {
    fs: { allow: [".."] }, // lets the site import ../shared (config + validation)
    proxy: { "/api": "http://localhost:8788" }, // wrangler pages dev (npm run dev:api)
  },
  build: {
    target: "es2020",
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        admin: resolve(__dirname, "admin/index.html"),
        privacy: resolve(__dirname, "privacy/index.html"),
      },
    },
  },
});
