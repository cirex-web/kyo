import { defineConfig } from "wxt";
import svgr from "vite-plugin-svgr";

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: {
    optional_host_permissions: ["*://*/*"],
    permissions: ["storage", "unlimitedStorage", "alarms"],
    author: {
      email: "cirex314@gmail.com",
    },
    version: "1.2.0",
    name: "Kyo - A Zero-Effort todo list for Canvas and Gradescope",
    description: "See your Gradescope and Canvas assignments in one place!",
  },
  vite: () => ({
    plugins: [svgr()],
  }),
  // srcDir: "src", (this breaks hot reload if you have nested entrypoints eg. background/index.ts)
});
