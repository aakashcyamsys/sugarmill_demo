// Only the demo build includes the local recordings. The connected build uses plant feeds.
export const recordedCameras = { C1: "C1", C3: "C3", C5: "C5", C8: "C8", C9: "C9", C10: "C8" };
export const previewMode = import.meta.env.MODE === "alerts-preview";
export const hasRecordings = previewMode && import.meta.env.HAS_CAMERA_CLIPS;
export const hasClip = (camera) => hasRecordings && !!recordedCameras[camera];

const sources = new Map();
export function recording(camera) {
    if (!hasClip(camera)) return;
    const id = recordedCameras[camera];
    if (!sources.has(id)) {
        const embedded = document.getElementById("clip-" + id);
        let src = "/demo-media/" + id + ".mp4";
        if (embedded) {
            // Decode once per recording. Blob URLs support seeking without a file server.
            const raw = atob(embedded.textContent);
            const bytes = new Uint8Array(raw.length);
            for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
            src = URL.createObjectURL(new Blob([bytes], { type: "video/mp4" }));
        }
        sources.set(id, src);
    }
    return sources.get(id);
}
