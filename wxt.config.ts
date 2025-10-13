import { defineConfig } from "wxt";

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: {
    host_permissions: [
      "https://www.gradescope.com/*",
      "https://canvas.cmu.edu/*",
      "https://canvas.edu/*",
    ],
    permissions: ["storage", "unlimitedStorage"],
  },
  // srcDir: "src", (this breaks hot reload if you have nested entrypoints eg. background/index.ts)
});
