import React, { useEffect, useRef, useState } from "react";
import {
    HardHat,
    PackageSearch,
    Pause,
    Play,
    Video,
    RotateCcw,
    ScanLine,
    Flame,
    CloudFog,
    Clock,
    MapPin,
    X,
    CheckCircle2,
    Maximize2,
} from "lucide-react";
import "./alerts.css";
import SimulatedHazard from "./SimulatedHazard";
import { hasRecordings, recording } from "./recordings";

const embedded = import.meta.env.VITE_DEMO_IMAGES;
const samples = [
    {
        image: "ppe.webp",
        title: "PPE Violation",
        icon: HardHat,
        godown: 1,
        camera: "C6",
        minutes: 2,
        box: [39, 11, 19, 29],
        color: "#ffb020",
        detail: "A worker near the conveyor is missing a safety helmet.",
    },
    {
        image: "restricted.webp",
        title: "Restricted Zone Entry",
        icon: ScanLine,
        godown: 2,
        camera: "C8",
        minutes: 5,
        box: [49, 22, 18, 45],
        color: "#ff7657",
        detail: "A person crossed the marked boundary of the restricted conveyor area.",
    },
    {
        image: "fire.webp",
        title: "Fire Detected",
        icon: Flame,
        godown: 3,
        camera: "C10",
        minutes: 12,
        box: [30, 12, 44, 63],
        color: "#ff414d",
        detail: "Flames are visible on wooden pallets beside the stacked sugar bags.",
    },
    {
        image: "smoke.webp",
        title: "Smoke Detected",
        icon: CloudFog,
        godown: 2,
        camera: "C9",
        minutes: 18,
        box: [35, 14, 42, 44],
        color: "#ffb020",
        detail: "A plume of smoke is rising behind the stacked sugar bags.",
    },
];

// The timecode points into the supplied clip. These are scripted review scenarios.
const recorded = [
    {
        image: "C3-55.webp",
        title: "PPE Check · Helmet",
        icon: HardHat,
        location: "Belt 3",
        camera: "C3",
        cue: 55,
        box: [64, 0.6, 15, 24],
        color: "#ffb020",
        detail: "Review helmet use at the bagging station. The worker’s head is visible beside the stitching machine.",
    },
    {
        image: "C1-38.webp",
        title: "Restricted Zone Entry",
        icon: ScanLine,
        location: "Belt 1",
        camera: "C1",
        cue: 38,
        box: [59, 4, 20, 55],
        color: "#ff7657",
        detail: "A worker moves beside the loading point. The highlighted area marks a simulated restricted zone.",
    },
    {
        image: "C8-10.webp",
        title: "Fire Detected",
        icon: Flame,
        godown: 3,
        camera: "C10",
        cue: 10,
        box: [1.5, 23, 21, 45],
        color: "#ff414d",
        effect: "fire",
        detail: "Training scenario with simulated flames near the sacks beside the belt. The recording itself shows no fire.",
    },
    {
        image: "C8-33.webp",
        title: "Smoke Detected",
        icon: CloudFog,
        godown: 2,
        camera: "C8",
        cue: 33,
        box: [46, 10, 25, 61],
        color: "#ffb020",
        effect: "smoke",
        detail: "Training scenario with a simulated smoke plume along the right edge of the conveyor. The smoke is an overlay.",
    },
    {
        image: "C9-33.webp",
        title: "No Bag Movement",
        icon: PackageSearch,
        godown: 2,
        location: "Godown 2 · Route B",
        camera: "C9",
        cue: 33,
        box: [54, 26, 19, 69],
        color: "#ffb020",
        detail: "No bags are visible on the Route B conveyor during this interval. Review the gap in bag flow before assuming the line has stopped.",
    },
];
const incidents = (hasRecordings ? [...recorded, samples[0]] : samples).map((event) => ({
    ...event,
    location: event.location || "Godown " + event.godown,
    timestamp: event.cue
        ? null
        : new Date(Date.now() - event.minutes * 60000).toLocaleString("en-IN", {
              timeZone: "Asia/Kolkata",
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
          }),
}));

function clock(seconds) {
    const pad = (n) => String(Math.floor(n)).padStart(2, "0");
    return pad(seconds / 60) + ":" + pad(seconds % 60);
}

function Markup({ event, video }) {
    const [x, y, w, h] = event.box;
    return (
        <>
            {event.effect && <SimulatedHazard kind={event.effect} cue={event.cue} video={video} />}
            <span
                className="alert-box"
                style={{
                    left: x + "%",
                    top: y + "%",
                    width: w + "%",
                    height: h + "%",
                    borderColor: event.color,
                }}
            />
        </>
    );
}

function Snapshot({ event }) {
    const source = (event.cue ? "/demo-media/" : "/demo/") + event.image;
    return (
        <div className={"alert-snapshot" + (event.cue ? " from-clip" : "")}>
            <div className="alert-image">
                <img src={embedded ? embedded[event.image] : source} alt={event.detail} />
                <Markup event={event} />
            </div>
            <span className="alert-camera">
                {event.camera}{event.effect ? " · Simulation" : event.cue ? "" : " · Sample"}
            </span>
            {event.cue && (
                <span className="alert-play">
                    <Play size={13} fill="currentColor" />
                    Replay · 7 sec
                </span>
            )}
        </div>
    );
}

function Replay({ event }) {
    const video = useRef(null);
    const [overlay, setOverlay] = useState(true);
    const [playing, setPlaying] = useState(false);
    const [failed, setFailed] = useState(false);
    const [time, setTime] = useState(event.cue);
    const start = event.cue - 3,
        end = event.cue + 4;
    function play() {
        video.current.play().catch(() => setPlaying(false));
    }
    function jump(t) {
        video.current.currentTime = t;
        setTime(t);
    }
    if (failed)
        return (
            <>
                <Snapshot event={event} />
                <small>Replay unavailable. Showing the saved frame.</small>
            </>
        );
    return (
        <div className="alert-replay">
            <div className="alert-player">
                <video
                    ref={video}
                    src={recording(event.camera)}
                    muted
                    playsInline
                    aria-label={event.camera + " incident replay"}
                    onLoadedMetadata={() => {
                        jump(start);
                        play();
                    }}
                    onPlay={() => setPlaying(true)}
                    onPause={() => setPlaying(false)}
                    onTimeUpdate={(e) => {
                        const t = e.currentTarget.currentTime;
                        if (t >= end) jump(start);
                        else setTime(t);
                    }}
                    onError={() => setFailed(true)}
                />
                {overlay && <Markup event={event} video={video} />}
                <span className="alert-camera">
                    {event.camera} · {overlay ? "Simulation" : "Original recording"}
                </span>
            </div>
            <div className="replay-controls">
                <button
                    aria-label={playing ? "Pause replay" : "Play replay"}
                    onClick={() => (playing ? video.current.pause() : play())}
                >
                    {playing ? <Pause size={17} /> : <Play size={17} />}
                </button>
                <button
                    title="Jump to trigger"
                    aria-label="Jump to trigger"
                    onClick={() => jump(event.cue)}
                >
                    <RotateCcw size={16} />
                </button>
                <span>{clock(time)}</span>
                <input
                    type="range"
                    min={start}
                    max={end}
                    step="0.05"
                    value={time}
                    aria-label="Replay time"
                    onChange={(e) => jump(+e.target.value)}
                />
                <button
                    className="overlay-switch"
                    aria-pressed={overlay}
                    onClick={() => setOverlay(!overlay)}
                >
                    {overlay ? "Show original" : "Show simulation"}
                </button>
            </div>
        </div>
    );
}

function Details({ event, acknowledged, close, acknowledge, showRecording }) {
    const dialog = useRef(null);
    useEffect(() => {
        dialog.current.showModal();
    }, []);
    return (
        <dialog
            className="alert-dialog panel"
            ref={dialog}
            aria-labelledby="alert-title"
            onCancel={close}
            onClick={(e) => {
                if (e.target === dialog.current) close();
            }}
        >
            <div>
                <div className="alert-line">
                    <h2 id="alert-title">{event.title}</h2>
                    <button className="icon-btn" aria-label="Close" onClick={close}>
                        <X size={18} />
                    </button>
                </div>
                {event.cue ? <Replay event={event} /> : <Snapshot event={event} />}
                <div className="alert-meta">
                    {event.location} ·{" "}
                    {event.cue ? "Clip time " + clock(event.cue) : event.timestamp + " IST"}
                </div>
                <p>{event.detail}</p>
                <div className="alert-buttons">
                    {event.cue && (
                        <button
                            className="btn ghost"
                            onClick={() => showRecording(event.camera, event.cue)}
                        >
                            <Video size={16} />
                            View camera
                        </button>
                    )}
                    <button className="btn primary" onClick={acknowledge}>
                        <CheckCircle2 size={16} />
                        {acknowledged ? "Mark as active" : "Acknowledge alert"}
                    </button>
                </div>
            </div>
        </dialog>
    );
}

export default function Alerts({ showRecording }) {
    const [selected, select] = useState(null);
    const [godown, setGodown] = useState("");
    const [ack, setAck] = useState(() =>
        JSON.parse(sessionStorage.getItem("mill-demo-acknowledged") || "[]"),
    );
    const visible = incidents.filter(
        (e) => !godown || (godown === "production" ? !e.godown : e.godown === Number(godown)),
    );
    function toggleStatus() {
        const next = ack.includes(selected.image)
            ? ack.filter((key) => key !== selected.image)
            : [...ack, selected.image];
        sessionStorage.setItem("mill-demo-acknowledged", JSON.stringify(next));
        setAck(next);
        select(null);
    }
    return (
        <section className="safety-alerts" aria-label="Demo safety alerts">
            <div className="alert-line alert-tools">
                <div>
                    <strong>
                        {visible.length} {visible.length === 1 ? "alert" : "alerts"}
                    </strong>
                    <span> · {visible.filter((e) => !ack.includes(e.image)).length} active</span>
                </div>
                <select
                    aria-label="Filter by location"
                    value={godown}
                    onChange={(e) => setGodown(e.target.value)}
                >
                    <option value="">{hasRecordings ? "All locations" : "All godowns"}</option>
                    {hasRecordings && <option value="production">Production</option>}
                    {[1, 2, 3].map((n) => (
                        <option key={n} value={n}>
                            Godown {n}
                        </option>
                    ))}
                </select>
            </div>
            <div className="alert-grid">
                {visible.map((event) => {
                    const Icon = event.icon;
                    const done = ack.includes(event.image);
                    return (
                        <button
                            key={event.image}
                            className="panel alert-card"
                            onClick={() => select(event)}
                        >
                            <Snapshot event={event} />
                            {!event.cue && <Maximize2 className="alert-expand" size={16} />}
                            <div className="alert-copy">
                                <div className="alert-line">
                                    <h2>
                                        <Icon size={19} color={event.color} />
                                        {event.title}
                                    </h2>
                                    <span className={"alert-status" + (done ? " acknowledged" : "")}>
                                        {done ? "Acknowledged" : "Active"}
                                    </span>
                                </div>
                                <div className="alert-meta">
                                    <span>
                                        <MapPin size={14} />
                                        {event.location}
                                    </span>
                                    <span>
                                        <Clock size={14} />
                                        {event.cue
                                            ? "Clip time " + clock(event.cue)
                                            : event.timestamp + " IST"}
                                    </span>
                                </div>
                            </div>
                        </button>
                    );
                })}
            </div>
            {selected && (
                <Details
                    showRecording={showRecording}
                    event={selected}
                    close={() => select(null)}
                    acknowledged={ack.includes(selected.image)}
                    acknowledge={toggleStatus}
                />
            )}
        </section>
    );
}
