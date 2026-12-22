import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import { localMedia, mediaFiles } from "./demo-assets.mjs";

export default defineConfig(({ mode }) => {
    const withClips = mode === "alerts-preview" && localMedia;
    return {
        define: {
            "import.meta.env.HAS_CAMERA_CLIPS": withClips,
        },
        plugins: [
            withClips && {
                name: "demo-media",
                apply: "build",
                generateBundle() {
                    for (const fileName of mediaFiles) {
                        this.emitFile({ type: "asset", fileName, source: readFileSync(fileName) });
                    }
                },
            },
        ],
        server: {
            allowedHosts: ["gmsugarmill.cyamsys.com"],
            proxy: { "/api": "http://127.0.0.1:8000" },
        },
    };
});
