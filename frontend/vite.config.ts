import { defineConfig } from "vite";

// Builds one ES module that Home Assistant loads as a custom panel.
export default defineConfig({
  build: {
    outDir: "../custom_components/family_chat/frontend",
    emptyOutDir: true,
    target: "es2021",
    lib: {
      entry: "src/panel.ts",
      formats: ["es"],
      fileName: () => "family-chat-panel.js",
    },
  },
});
