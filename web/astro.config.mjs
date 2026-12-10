// @ts-check
import { defineConfig } from "astro/config";

// Every script ships as its own file: the site's Content-Security-Policy allows scripts from the
// site itself and one inline line by its hash (customHttp.yml), so nothing else may be inlined.
export default defineConfig({
  site: "https://subxvoice.app",
  vite: { build: { assetsInlineLimit: 0 } },
});
