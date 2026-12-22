import React, { useEffect, useRef } from "react";

// A removable training overlay. The pixels in the source recordings never change.
// Sample a scrolling noise field so the plume follows the playback clock, including seeks.
const field = new Float32Array(256 * 256);
for (let i = 0; i < field.length; i++) {
    const n = Math.sin(i * 12.9898) * 43758.5453;
    field[i] = n - Math.floor(n);
}
function noise(x, y) {
    const i = Math.floor(x),
        j = Math.floor(y);
    const a = x - i,
        b = y - j;
    const u = a * a * (3 - 2 * a),
        v = b * b * (3 - 2 * b);
    const l = i & 255,
        r = (i + 1) & 255,
        t = (j & 255) * 256,
        d = ((j + 1) & 255) * 256;
    return (
        (field[t + l] * (1 - u) + field[t + r] * u) * (1 - v) +
        (field[d + l] * (1 - u) + field[d + r] * u) * v
    );
}
function turbulence(x, y) {
    return (
        0.53 * noise(x, y) +
        0.26 * noise(2 * x, 2 * y) +
        0.14 * noise(4 * x, 4 * y) +
        0.07 * noise(8 * x, 8 * y)
    );
}
function draw(ctx, image, fire, seconds) {
    const { width, height, data } = image;
    const time = seconds * (fire ? 3.8 : 1.3);
    let p = 0;
    for (let row = 0; row < height; row++) {
        const h = 1 - row / height;
        const y = h * 4 - time;
        const drift = 0.22 * Math.sin(5 * h - time * 0.65) * h + 0.3 * h;
        for (let col = 0; col < width; col++) {
            const x = (col / width) * 2 - 1;
            const warp = turbulence(x * 3 + 7, y) - 0.5;
            const n = turbulence(x * 5 + warp * 3, y + warp * 2);
            const offset = Math.abs(x - drift + warp * 0.7);
            const plume = Math.max(0, 1 - offset / (0.14 + 0.65 * h));
            const vapor = plume * Math.min(1, h * 6, (1 - h) * 5) * (0.28 + 0.9 * n);
            const base = h - 0.08 - x * 0.08 - warp * 0.1 - x * x * 0.18;
            const hot =
                fire && base > 0 ? 0.79 - h * 1.08 - offset * 1.24 + (n - 0.48) * 1.46 + warp * 0.5 : 0;
            if (hot > 0.04) {
                data[p++] = 235 + hot * 120;
                data[p++] = 22 + 395 * hot;
                data[p++] = 425 * hot - 146;
                data[p++] = Math.min(1, base * 16, hot * 4) * 255;
            } else {
                const gray = fire ? 35 + n * 56 : 125 + n * 105;
                data[p++] = gray;
                data[p++] = gray;
                data[p++] = gray + 3;
                data[p++] = 325 * vapor;
            }
        }
    }
    ctx.putImageData(image, 0, 0);
}

export default function SimulatedHazard({ kind, video, cue }) {
    const ref = useRef(null);
    const fire = kind === "fire";
    useEffect(() => {
        const ctx = ref.current.getContext("2d");
        const image = ctx.createImageData(136, 168);
        const player = video?.current;
        draw(ctx, image, fire, cue);
        if (!player) return;
        let last = -1;
        const timer = setInterval(() => {
            if (player.currentTime === last) return;
            last = player.currentTime;
            draw(ctx, image, fire, last);
        }, 80);
        return () => clearInterval(timer);
    }, [fire, video, cue]);
    return (
        <canvas
            ref={ref}
            aria-hidden="true"
            className={"alert-effect " + kind}
            width="136"
            height="168"
        />
    );
}
