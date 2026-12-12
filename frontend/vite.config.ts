import { defineConfig } from "vite";

// Builds the custom panel module and the small launcher card module.
export default defineConfig({
  build: {
    outDir: "../custom_components/family_chat/frontend",
    emptyOutDir: true,
    target: "es2021",
    lib: {
      entry: { "family-chat-panel": "src/panel.ts", "family-chat-launcher": "src/launcher.ts" },
      formats: ["es"],
      fileName: (_format, name) => `${name}.js`,
    },
  },
});
