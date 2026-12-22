import { existsSync } from "node:fs";

export const videoIds = ["C1", "C3", "C5", "C8", "C9"];
export const stillIds = ["C1-38", "C3-55", "C9-33", "C8-10", "C8-33"];
export const mediaFiles = [
    ...videoIds.map(id => `demo-media/${id}.mp4`),
    ...stillIds.map(id => `demo-media/${id}.webp`),
];
export const localMedia = mediaFiles.every(file => existsSync(file));
