import { defineConfig } from "vite";
import { localMedia } from "./demo-assets.mjs";

export default defineConfig(({ mode, command }) => ({
    define: {
        "import.meta.env.HAS_CAMERA_CLIPS": command === "serve" && mode === "alerts-preview" && localMedia,
    },
    server: {
        allowedHosts: ["gmsugarmill.cyamsys.com"],
        proxy: { "/api": "http://127.0.0.1:8000" },
    },
}));
