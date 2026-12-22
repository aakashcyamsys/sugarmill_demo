import { build } from "vite";
import { localMedia, videoIds, stillIds } from "./demo-assets.mjs";
import { readFileSync, writeFileSync } from "node:fs";

const inline = (file, mime) => "data:" + mime + ";base64," + readFileSync("public/" + file, "base64");
const images = Object.fromEntries(
    ["ppe.webp", "restricted.webp", "fire.webp", "smoke.webp"].map((file) => [
        file,
        inline("demo/" + file, "image/webp"),
    ]),
);
const clips = (localMedia ? videoIds : [])
    .map((id) => {
        const base64 = readFileSync("demo-media/" + id + ".mp4", "base64");
        return `<script type="application/octet-stream" id="clip-${id}">${base64}</script>`;
    })
    .join("\n");
for (const file of localMedia ? stillIds : []) {
    images[file + ".webp"] =
        "data:image/webp;base64," + readFileSync("demo-media/" + file + ".webp", "base64");
}
const logo = inline("mill.svg", "image/svg+xml");
const font = inline("fonts/inter-latin-wght-normal.woff2", "font/woff2");

const { output } = await build({
    configFile: false,
    mode: "alerts-preview",
    define: {
        "import.meta.env.HAS_CAMERA_CLIPS": localMedia,
        "import.meta.env.VITE_DEMO_IMAGES": JSON.stringify(images),
    },
    build: {
        write: false,
        cssCodeSplit: false,
        rollupOptions: { input: "src/main.jsx", output: { format: "iife" } },
    },
});
const js = output.find((file) => file.type === "chunk").code.replaceAll("/mill.svg", logo);
const css = output
    .find((file) => file.fileName.endsWith(".css"))
    .source.replace(/@import[^{}]*?["')];/g, "");
const faces = ["DM Sans", "Manrope"]
    .map(
        (family) =>
            `@font-face{font-family:"${family}";src:url(${font}) format("woff2");font-weight:100 900}`,
    )
    .join("");
const license = readFileSync("public/fonts/Inter-LICENSE.txt", "utf8");
const html = readFileSync("index.html", "utf8")
    .replace("/mill.svg", logo)
    .replace("</head>", () => `<style>${faces}${css}</style><!--${license}--></head>`)
    .replace(
        '<script type="module" src="/src/main.jsx"></script>',
        () => `${clips}<script>${js.replaceAll("</script", "<\\/script")}</script>`,
    );
writeFileSync("Sugar-Mill-Solution.html", html);
