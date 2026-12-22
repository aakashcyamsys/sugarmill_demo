import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
    LayoutDashboard,
    Video,
    GitBranch,
    Warehouse,
    ClipboardList,
    Upload,
    Settings,
    Sun,
    Moon,
    RefreshCw,
    Download,
    Factory,
    Camera,
    AlertTriangle,
    Bell,
    CheckCircle2,
    ArrowRight,
    Plus,
    Search,
    Menu,
    X,
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    CalendarDays,
    Clock,
    Database,
    Radio,
    Eye,
    Save,
    Info,
    Map,
    ArrowUpRight,
    ShieldCheck,
    HardDrive,
    Filter,
    TrendingUp,
    Maximize2,
} from "lucide-react";
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    CartesianGrid,
    XAxis,
    YAxis,
    Tooltip,
    BarChart,
    Bar,
} from "recharts";
import "./style.css?date-range-v3";
import Alerts from "./Alerts";
import { previewMode as offlinePreview, hasClip, hasRecordings, recording } from "./recordings";
import { demoHistory, sessionDay, demoDashboard, demoLog } from "./demoCounts";

const CAMS = Array.from({ length: 11 }, (_, i) => "C" + (i + 1));
const ROLE = {
    C1: "Primary · Belt 1",
    C2: "Primary · Belt 2",
    C3: "Primary · Belt 3",
    C4: "Primary · Belt 4",
    C5: "Belt 5 + Belt 6 · Merge",
    C6: "Belt 7 · Godown 1 entry",
    C7: "Forward transfer checkpoint",
    C8: "Godown 2 · Entry route A",
    C9: "Godown 2 · Entry route B",
    C10: "Godown 3 · Entry",
    C11: "Godown 3 · Exit",
};
const NAV = [
    ["Overview", LayoutDashboard],
    ["Plant Flow", GitBranch],
    ["Live Cameras", Video],
    ["Godowns", Warehouse],
    ["Alerts", Bell],
    ["Reconciliation", ShieldCheck],
    ["Count Log", Clock],
    ["Event History", ClipboardList],
    ["Settings", Settings],
];
const init = {
    counts: Object.fromEntries(CAMS.map((c) => [c, 0])),
    received: { G1: 0, G2: 0, G3: 0 },
    hourly: [],
    events: [],
    latest: {},
    produced: 0,
    merged: 0,
    total_received: 0,
    unreconciled: 0,
    total_events: 0,
};
const nf = (n) => Number(n || 0).toLocaleString("en-IN");
const productionDateFormat = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
});
const indiaProductionToday = (now = new Date()) => {
    // The IST calendar date six hours ago labels the current 06:00–06:00 shift.
    const parts = productionDateFormat.formatToParts(new Date(now.getTime() - 6 * 60 * 60 * 1000));
    const value = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
    return `${value.year}-${value.month}-${value.day}`;
};
const addCalendarDays = (value, amount) => {
    const date = new Date(`${value}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + amount);
    return date.toISOString().slice(0, 10);
};
const formatDateLabel = (value, options = { day: "numeric", month: "short", year: "numeric" }) =>
    new Intl.DateTimeFormat("en-IN", { ...options, timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
const getDateRange = (preset, customDate, today) => {
    if (preset === "yesterday") {
        const yesterday = addCalendarDays(today, -1);
        return { from: yesterday, to: yesterday };
    }
    if (preset === "7days") return { from: addCalendarDays(today, -6), to: today };
    if (preset === "30days") return { from: addCalendarDays(today, -29), to: today };
    if (preset === "1year") return { from: addCalendarDays(today, -364), to: today };
    if (preset === "custom") return { from: customDate, to: customDate };
    return { from: today, to: today };
};
const formatRangeCaption = ({ from, to }) =>
    `${formatDateLabel(from)} 6:00 AM – ${formatDateLabel(addCalendarDays(to, 1))} 6:00 AM IST`;
const time = (s) =>
    s
        ? new Date(s).toLocaleString("en-IN", {
              timeZone: "Asia/Kolkata",
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
              day: "2-digit",
              month: "short",
          })
        : "No data";
const dashboardSessionKey = "mill-dashboard-session";
const json = async (url, opts) => {
    const response = await fetch(url, opts);
    if (response.status === 401 && !url.startsWith("/api/auth/")) {
        window.dispatchEvent(new Event("mill-auth-expired"));
    }
    if (!response.ok) throw new Error((await response.text()).slice(0, 200));
    return response.json();
};
function LoginPage({ onLogin }) {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const submit = async (event) => {
        event.preventDefault();
        setError("");
        setSubmitting(true);
        try {
            await onLogin(username, password);
        } catch {
            setError("The ID or password is incorrect.");
        } finally {
            setSubmitting(false);
        }
    };
    return (
        <main className="login-screen">
            <section className="login-panel">
                <div className="login-brand">
                    <span className="login-mark"><Factory size={24} /></span>
                    <div><strong>Sugar Mill Solution</strong><small>by Cyamsys Technologies</small></div>
                </div>
                <div className="login-heading">
                    <span className="login-kicker"><ShieldCheck size={15} /> ADMIN ACCESS</span>
                    <h1>Log in</h1>
                </div>
                <form onSubmit={submit}>
                    <label htmlFor="admin-id">Admin ID</label>
                    <input
                        id="admin-id"
                        autoComplete="username"
                        value={username}
                        onChange={(event) => setUsername(event.target.value)}
                        required
                    />
                    <label htmlFor="admin-password">Password</label>
                    <input
                        id="admin-password"
                        type="password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        required
                    />
                    {error && <p className="login-error" role="alert">{error}</p>}
                    <button className="btn primary login-submit" type="submit" disabled={submitting}>
                        {submitting ? "Logging in…" : "Log in"}
                    </button>
                </form>
            </section>
        </main>
    );
}
function DateRangeControl({ preset, customDate, today, onPresetChange, onCustomDateChange }) {
    const [calendarOpen, setCalendarOpen] = useState(false);
    const [rangeMenuOpen, setRangeMenuOpen] = useState(false);
    const [visibleMonth, setVisibleMonth] = useState(() => {
        const selected = customDate || today;
        return new Date(`${selected.slice(0, 7)}-01T00:00:00Z`);
    });
    const year = visibleMonth.getUTCFullYear();
    const month = visibleMonth.getUTCMonth();
    const monthLabel = new Intl.DateTimeFormat("en-IN", {
        month: "long", year: "numeric", timeZone: "UTC",
    }).format(visibleMonth);
    const firstWeekday = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const calendarCells = [
        ...Array(firstWeekday).fill(null),
        ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
    ];
    const earliest = offlinePreview ? addCalendarDays(today, -6) : null;
    const presetOptions = [
        ["today", "Today"],
        ["yesterday", "Yesterday"],
        ["7days", "Last 7 days"],
        ...(offlinePreview ? [] : [["30days", "Last 30 days"], ["1year", "Last 1 year"]]),
    ];
    const selectedPresetLabel = preset === "custom"
        ? formatDateLabel(customDate)
        : presetOptions.find(([value]) => value === preset)?.[1] || "Today";
    const shiftMonth = (amount) => {
        setVisibleMonth(new Date(Date.UTC(year, month + amount, 1)));
    };
    const selectCustomDate = (day) => {
        const selected = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        onCustomDateChange(selected);
        setCalendarOpen(false);
    };
    return (
        <div className="range-control">
            <div className="range-presets" role="group" aria-label="Reporting period">
                {presetOptions.map(([value, label]) => (
                    <button
                        key={value}
                        type="button"
                        className={`range-preset ${preset === value ? "active" : ""}`}
                        aria-pressed={preset === value}
                        onClick={() => { onPresetChange(value); setCalendarOpen(false); }}
                    >
                        {label}
                    </button>
                ))}
            </div>
            <div className="mobile-range-picker">
                <button
                    type="button"
                    className="mobile-range-trigger"
                    aria-label="Reporting period"
                    aria-expanded={rangeMenuOpen}
                    onClick={() => setRangeMenuOpen((open) => !open)}
                >
                    <span>{selectedPresetLabel}</span>
                    <ChevronDown size={16} />
                </button>
                {rangeMenuOpen && (
                    <div className="mobile-range-menu" role="listbox" aria-label="Choose reporting period">
                        {presetOptions.map(([value, label]) => (
                            <button
                                type="button"
                                role="option"
                                aria-selected={preset === value}
                                className={preset === value ? "selected" : ""}
                                key={value}
                                onClick={() => { onPresetChange(value); setRangeMenuOpen(false); setCalendarOpen(false); }}
                            >
                                {label}
                            </button>
                        ))}
                        <button
                            type="button"
                            role="option"
                            aria-selected={preset === "custom"}
                            className={preset === "custom" ? "selected" : ""}
                            onClick={() => { setRangeMenuOpen(false); setCalendarOpen(true); }}
                        >
                            Choose custom date…
                        </button>
                    </div>
                )}
            </div>
            <div className="calendar-anchor">
                <button
                    type="button"
                    className={`calendar-trigger ${preset === "custom" ? "active" : ""}`}
                    aria-label="Choose a custom date"
                    aria-expanded={calendarOpen}
                    onClick={() => setCalendarOpen((open) => !open)}
                >
                    <CalendarDays size={16} />
                    <span>{preset === "custom" ? formatDateLabel(customDate) : "Custom date"}</span>
                </button>
                {calendarOpen && (
                    <div className="calendar-popover" role="dialog" aria-label="Choose a reporting date">
                        <div className="calendar-header">
                            <button type="button" className="calendar-nav" aria-label="Previous month" disabled={earliest && visibleMonth.toISOString().slice(0, 7) <= earliest.slice(0, 7)} onClick={() => shiftMonth(-1)}><ChevronLeft size={17} /></button>
                            <strong>{monthLabel}</strong>
                            <button type="button" className="calendar-nav" aria-label="Next month" disabled={`${year}-${String(month + 1).padStart(2, "0")}-01` >= today.slice(0, 7) + "-01"} onClick={() => shiftMonth(1)}><ChevronRight size={17} /></button>
                        </div>
                        <div className="calendar-grid calendar-weekdays" aria-hidden="true">
                            {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}
                        </div>
                        <div className="calendar-grid">
                            {calendarCells.map((day, index) => {
                                if (day === null) return <span className="calendar-empty" key={`empty-${index}`} />;
                                const value = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                                return (
                                    <button
                                        type="button"
                                        key={value}
                                        className={`calendar-day ${customDate === value && preset === "custom" ? "selected" : ""} ${value === today ? "today" : ""}`}
                                        aria-pressed={customDate === value && preset === "custom"}
                                        disabled={value > today || (earliest && value < earliest)}
                                        onClick={() => selectCustomDate(day)}
                                    >
                                        {day}
                                    </button>
                                );
                            })}
                        </div>
                        <div className="calendar-footer">
                            <span>Business day starts at 6:00 AM IST</span>
                            <button type="button" onClick={() => { onPresetChange("today"); setCalendarOpen(false); }}>Today</button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
function App() {
    const [tab, setTab] = useState("Overview"),
        [theme, setTheme] = useState(
            localStorage.getItem("mill-theme") || "dark",
        ),
        [liveData, setData] = useState(init),
        [health, setHealth] = useState(null),
        [settings, setSettings] = useState({ streams: {} }),
        [err, setErr] = useState(""),
        [toast, setToast] = useState(""),
        [selected, setSelected] = useState("C1"),
        [mobile, setMobile] = useState(false),
        [search, setSearch] = useState(""),
        [cameraFilter, setCameraFilter] = useState(hasRecordings ? "Clips" : "All"),
        [liveRecon, setRecon] = useState({ segments: [] }),
        [detectorHealth] = useState({});
    const countLogOpen = tab === "Count Log";
    const alertsOpen = tab === "Alerts";
    const [authState, setAuthState] = useState(offlinePreview
        ? { status: "preview", username: "Offline preview" }
        : { status: "checking", username: "" });
    const [cameraConnections, setCameraConnections] = useState({});
    const [datePreset, setDatePreset] = useState("today");
    const [today, setToday] = useState(indiaProductionToday);
    const [customDate, setCustomDate] = useState(today);
    const [previewStart] = useState(Date.now);
    const [previewTime, setPreviewTime] = useState(previewStart);
    useEffect(() => {
        const updateToday = () => {
            const now = new Date();
            setToday(indiaProductionToday(now));
            if (offlinePreview) setPreviewTime(now.getTime());
        };
        const timer = setInterval(updateToday, 1000);
        window.addEventListener("focus", updateToday);
        return () => {
            clearInterval(timer);
            window.removeEventListener("focus", updateToday);
        };
    }, []);
    const [loading, setLoading] = useState(!offlinePreview);
    const [refreshing, setRefreshing] = useState(false);
    const [previewVersion, setPreviewVersion] = useState(0);
    useEffect(() => {
        if (!toast) return;
        const timeout = setTimeout(() => setToast(""), 3500);
        return () => clearTimeout(timeout);
    }, [toast]);
    const [downloadingReport, setDownloadingReport] = useState(false);
    const [reportError, setReportError] = useState("");
    const [liveRange, setLoadedRange] = useState(null);
    const dashboardRequest = useRef(null);
    const history = useMemo(() => offlinePreview ? demoHistory(today) : null, [today]);
    const week = useMemo(() => history
        ? [...history, sessionDay(today, previewStart, previewTime)]
        : null, [history, today, previewStart, previewTime]);
    const validDate = week && customDate < week[0].date ? week[0].date : customDate;
    const selectedRange = getDateRange(datePreset, validDate, today);
    const data = useMemo(() => week
        ? demoDashboard(week, selectedRange.from, selectedRange.to, ROLE)
        : liveData, [week, selectedRange.from, selectedRange.to, liveData]);
    const recon = week ? data.reconciliation : liveRecon;
    const dateParam = `&from=${encodeURIComponent(selectedRange.from)}&to=${encodeURIComponent(selectedRange.to)}`;
    const loadedRange = week ? dateParam : liveRange;
    const downloadReport = async () => {
        setDownloadingReport(true);
        setReportError("");
        try {
            const params = new URLSearchParams(selectedRange);
            const response = await fetch(`/api/report.pdf?${params}`);
            if (response.status === 401) {
                window.dispatchEvent(new Event("mill-auth-expired"));
                return;
            }
            if (!response.ok || !response.headers.get("Content-Type")?.startsWith("application/pdf")) {
                throw new Error("PDF download failed");
            }
            const url = URL.createObjectURL(await response.blob());
            const link = document.createElement("a");
            link.href = url;
            link.download = `sugar-mill-report_${selectedRange.from}_${selectedRange.to}.pdf`;
            document.body.append(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch {
            setReportError("Could not download the PDF report. Please try again.");
        } finally {
            setDownloadingReport(false);
        }
    };
    const changePreset = (value) => {
        if (value === datePreset) return;
        setDatePreset(value);
    };
    const changeCustomDate = (value) => {
        setCustomDate(value);
        setDatePreset("custom");
    };
    const acceptSession = (session) => setAuthState({
        status: "authenticated",
        username: session.username,
    });
    const signIn = async (username, password) => {
        const session = await json("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password }),
        });
        sessionStorage.setItem(dashboardSessionKey, "active");
        acceptSession(session);
    };
    const clearSession = () => {
        sessionStorage.removeItem(dashboardSessionKey);
        setAuthState({ status: "anonymous", username: "" });
    };
    const signOut = async () => {
        try {
            await json("/api/auth/logout", { method: "POST" });
        } finally {
            clearSession();
        }
    };
    useEffect(() => {
        if (offlinePreview) return;
        if (!sessionStorage.getItem(dashboardSessionKey)) {
            clearSession();
            return;
        }
        json("/api/auth/session", { cache: "no-store" })
            .then(acceptSession)
            .catch(clearSession);
    }, []);
    useEffect(() => {
        window.addEventListener("mill-auth-expired", clearSession);
        return () => window.removeEventListener("mill-auth-expired", clearSession);
    }, []);
    useEffect(() => {
        if (authState.status !== "authenticated") return;
        const controller = new AbortController();
        const renewSession = async () => {
            try {
                const response = await fetch("/api/auth/session", {
                    method: "POST",
                    signal: controller.signal,
                });
                if (response.status === 401 && !controller.signal.aborted) clearSession();
            } catch {
                // Retry on the next interval after a temporary connection loss.
            }
        };
        renewSession();
        const timer = setInterval(renewSession, 60000);
        return () => {
            controller.abort();
            clearInterval(timer);
        };
    }, [authState.status]);
    useEffect(() => {
        document.documentElement.dataset.theme = theme;
        localStorage.setItem("mill-theme", theme);
    }, [theme]);
    const refresh = async (manual = false) => {
        if (authState.status !== "authenticated" || (!manual && dashboardRequest.current)) return;

        dashboardRequest.current?.abort();
        const request = new AbortController();
        dashboardRequest.current = request;
        const options = { signal: request.signal, cache: "no-store" };
        const timeout = setTimeout(() => request.abort(), 15000);
        if (manual) {
            setRefreshing(true);
            setToast("");
        }

        try {
            const [dashboard, status, reconciliation] = await Promise.all([
                json(`/api/dashboard?limit=500${dateParam}`, options),
                json("/api/health", options),
                json("/api/reconciliation", options).catch(() => null),
            ]);
            if (dashboardRequest.current !== request) return;

            setData(dashboard);
            setLoadedRange(dateParam);
            setHealth(status);
            if (reconciliation) setRecon(reconciliation);
            setErr("");
            setLoading(false);
            if (manual) {
                if (tab === "Live Cameras") setPreviewVersion((version) => version + 1);
                setToast("Dashboard refreshed.");
            }
        } catch {
            if (dashboardRequest.current !== request) return;

            setLoading(false);
            setErr("Dashboard data may be out of date. Retrying automatically…");
        } finally {
            clearTimeout(timeout);
            request.abort();
            if (dashboardRequest.current === request) {
                dashboardRequest.current = null;
                if (manual) setRefreshing(false);
            }
        }
    };
    useEffect(() => {
        setRefreshing(false);
        if (authState.status !== "authenticated" || countLogOpen || alertsOpen) return;

        setLoading(true);
        refresh();
        const id = setInterval(refresh, 4000);
        return () => {
            clearInterval(id);
            dashboardRequest.current?.abort();
            dashboardRequest.current = null;
        };
    }, [dateParam, authState.status, countLogOpen, alertsOpen]);
    useEffect(() => {
        if (authState.status !== "authenticated") return;
        const loadCameras = () => json("/api/cameras")
            .then(({ cameras }) => setSettings({ streams: Object.fromEntries(
                cameras.map((id) => [id, `/api/camera-frame/${encodeURIComponent(id)}`]),
            ) }))
            .catch(() => {});
        loadCameras();
        const id = setInterval(loadCameras, 30000);
        return () => clearInterval(id);
    }, [authState.status]);
    const count = (c) => data.counts?.[c] || 0;
    const openCam = (c) => {
        setSelected(c);
    };
    const showRecording = (id, cue) => {
        setSelected(id);
        setCameraFilter("Clips");
        setTab("Live Cameras");
        requestAnimationFrame(() => {
            const tile = document.getElementById("preview-" + id);
            tile?.scrollIntoView({ block: "center" });
            const video = tile?.querySelector("video");
            if (video && cue != null) video.currentTime = cue;
        });
    };
    const filtered = CAMS.filter(
        (c) =>
            cameraFilter === "All" ||
            (cameraFilter === "Clips" && hasClip(c)) ||
            (cameraFilter === "Production" && Number(c.slice(1)) <= 4) ||
            (cameraFilter === "Merge" && c === "C5") ||
            (cameraFilter === "Checkpoints" && Number(c.slice(1)) >= 6),
    );
    const showDaily = week && datePreset === "7days";
    const series = showDaily ? week.map(({date, counts}) => ({
        hour: formatDateLabel(date, {day: "numeric", month: "short"}),
        produced: counts.produced,
        received: counts.received,
    })) : data.hourly.map((r) => ({
        hour: r.hour.slice(11) + ":00",
        produced: ["C1", "C2", "C3", "C4"].reduce((a, c) => a + (r[c] || 0), 0),
        received: (r.C6 || 0) + (r.C8 || 0) + (r.C10 || 0),
    }));
    if (authState.status === "checking") {
        return <main className="login-screen"><div className="login-checking">Sugar Mill Solution</div></main>;
    }
    if (authState.status !== "authenticated" && !offlinePreview) return <LoginPage onLogin={signIn} />;
    return (
        <div className={"shell " + (tab === "Event History" ? "event-history-page" : "")}>
            <aside className={"sidebar " + (mobile ? "open" : "")}>
                <div className="logo">
                    <div className="logo-mark">
                        <Factory size={24} />
                    </div>
                    <div>
                        <b>
                            Sugar Mill Solution
                        </b>
                        <small>by Cyamsys Technologies</small>
                    </div>
                    <button
                        className="only-mobile icon-btn"
                        onClick={() => setMobile(false)}
                    >
                        <X size={20} />
                    </button>
                </div>
                <div className="nav-caption">OPERATIONS</div>
                <nav>
                    {NAV.map(([n, Icon]) => (
                        <button
                            key={n}
                            className={
                                "nav-item " + (tab === n ? "active" : "")
                            }
                            onClick={() => {
                                setTab(n);
                                setMobile(false);
                            }}
                        >
                            <Icon size={19} />
                            <span>{n}</span>
                            {tab === n && (
                                <ChevronRight
                                    size={15}
                                    className="nav-chevron"
                                />
                            )}
                        </button>
                    ))}
                </nav>
                <div className="side-spacer" />
                <div className="sidebar-bottom">
                    Sugar Mill / Unit 01 <span>v4.0</span>
                </div>
            </aside>
            <div className="workspace">
                <header className="topbar">
                    <div className="top-left">
                        <button
                            className="icon-btn only-mobile"
                            onClick={() => setMobile(true)}
                        >
                            <Menu size={20} />
                        </button>
                        <span className="top-location">Unit 01</span>
                        <ChevronRight size={15} />
                        <strong>{tab}</strong>
                    </div>
                    <div className="top-actions">
                        <button
                            className="theme-btn"
                            title="Switch light / dark theme"
                            onClick={() =>
                                setTheme(theme === "dark" ? "light" : "dark")
                            }
                        >
                            {theme === "dark" ? (
                                <Sun size={18} />
                            ) : (
                                <Moon size={18} />
                            )}
                            <span>
                                {theme === "dark" ? "Light" : "Dark"} mode
                            </span>
                        </button>
                        <span className="avatar">SM</span>
                    </div>
                </header>
                <main className="content">
                    <div className="page-heading">
                        <div>
                            <div className="eyebrow">
                                INDUSTRIAL INTELLIGENCE <span>/</span> {alertsOpen ? "SAFETY" : "BAG TRACEABILITY"}
                            </div>
                            <h1>
                                {tab === "Overview"
                                    ? "Production Control Center"
                                    : tab}
                            </h1>
                            {tab !== "Settings" && <p>
                                {tab === "Overview"
                                    ? "Track production, conveyor transfers and final godown receipts from one workspace."
                                    : alertsOpen
                                      ? (hasRecordings ? "Review safety alerts by location and replay flagged moments." : "Simulated safety detections from Godowns 1, 2 and 3.")
                                    : tab === "Plant Flow"
                                      ? "Click any checkpoint to inspect its camera and camera count."
                                      : tab === "Live Cameras"
                                        ? (offlinePreview ? "Camera previews with simulated bag counts." : "Focused camera inspection with count overlays and easy stream setup.")
                                        : tab === "Godowns"
                                          ? "Final receiving counts for all three warehouses."
                                          : tab === "Reconciliation"
                                            ? "Review route-level counts without confusing transit with missing bags."
                                            : countLogOpen
                                              ? "Compare recorded counts with a past operating day."
                                              : tab === "Event History"
                                              ? (offlinePreview ? "Search simulated hourly camera counts." : "Search camera events recorded in SQLite.")
                                              : "Camera previews use the settings in config.py."}
                            </p>}
                        </div>
                        {!countLogOpen && !alertsOpen && !offlinePreview && <div className="heading-actions">
                            <button
                                type="button"
                                className="btn ghost"
                                onClick={() => refresh(true)}
                                disabled={refreshing}
                                aria-busy={refreshing}
                            >
                                <RefreshCw size={16} /> {refreshing ? "Refreshing…" : "Refresh"}
                            </button>
                        </div>}
                    </div>
                    {alertsOpen ? <Alerts showRecording={showRecording} /> : countLogOpen ? <CountLog week={week} /> : <>
                    {err && (
                        <div className="warning" role="alert">
                            <AlertTriangle size={18} />
                            {err}
                        </div>
                    )}
                    <section className="date-filter panel" aria-label="Reporting period">
                        <div className="date-filter-label">REPORTING PERIOD</div>
                        <DateRangeControl
                            today={today}
                            preset={datePreset}
                            customDate={validDate}
                            onPresetChange={changePreset}
                            onCustomDateChange={changeCustomDate}
                        />
                        <button className="btn primary report-download" onClick={downloadReport} disabled={downloadingReport || offlinePreview}>
                            <Download size={16} /> {downloadingReport ? "Preparing PDF…" : "Download PDF report"}
                        </button>
                    </section>
                    {reportError && <div className="warning" role="alert">{reportError}</div>}
                    <div className="date-scope">Showing {formatRangeCaption(selectedRange)} · {offlinePreview ? (selectedRange.to === today ? "Demo · Today’s counts started at page load" : "Demo counts") : "Camera video is live"}</div>
                    {loading && <div className="daily-message" role="status">Updating dashboard…</div>}
                    <div className="dashboard-content" style={{ display: tab !== "Live Cameras" && (loading || (err && loadedRange !== dateParam)) ? "none" : undefined }}>
                    {tab === "Overview" && (
                        <>
                            <div className="kpi-grid">
                                <Kpi
                                    label="Production total"
                                    val={data.produced}
                                    sub="C1 + C2 + C3 + C4"
                                    icon={Factory}
                                    color="blue"
                                />
                                <Kpi
                                    label="Merge checkpoint"
                                    val={count("C5")}
                                    sub="Both belts · C5"
                                    icon={GitBranch}
                                    color="purple"
                                />
                                <Kpi
                                    label="Godown received"
                                    val={data.total_received}
                                    sub="C6 + C8 + C10"
                                    icon={Warehouse}
                                    color="green"
                                />
                                <Kpi
                                    label="Unreconciled"
                                    val={data.unreconciled}
                                    sub="Aggregate difference · not missing"
                                    icon={AlertTriangle}
                                    color="amber"
                                />
                            </div>
                            <div className="overview-monitoring-layout">
                                <section className="panel flow-panel">
                                    <PanelTitle
                                        title="Live conveyor topology"
                                        sub="Select a camera node to inspect its live monitoring panel"
                                        right={
                                            <span className="small-chip">
                                                <span className="dot green" />
                                                11 cameras
                                            </span>
                                        }
                                    />
                                    <PlantMap
                                        count={count}
                                        selected={selected}
                                        onSelect={openCam}
                                    />
                                    <div className="overview-godowns">
                                        <div className="receiving-card">
                                            <span className="receiving-icon">
                                                <Warehouse size={16} />
                                            </span>
                                            <div>
                                                <small>GODOWN 1 · C6</small>
                                                <strong>
                                                    {nf(data.received.G1)}
                                                </strong>
                                            </div>
                                            <span className="receiving-route">
                                                Belt 7
                                            </span>
                                        </div>
                                        <div className="receiving-card">
                                            <span className="receiving-icon">
                                                <Warehouse size={16} />
                                            </span>
                                            <div>
                                                <small>
                                                    GODOWN 2 · C8
                                                </small>
                                                <strong>
                                                    {nf(data.received.G2)}
                                                </strong>
                                            </div>
                                            <span className="receiving-route">
                                                C8 entry
                                            </span>
                                        </div>
                                        <div className="receiving-card">
                                            <span className="receiving-icon">
                                                <Warehouse size={16} />
                                            </span>
                                            <div>
                                                <small>GODOWN 3 · C10</small>
                                                <strong>
                                                    {nf(data.received.G3)}
                                                </strong>
                                            </div>
                                            <span className="receiving-route">
                                                Final entry
                                            </span>
                                        </div>
                                    </div>
                                </section>
                                <CameraMonitoringPanel
                                    id={selected}
                                    count={count(selected)}
                                    latest={data.latest[selected]}
                                    url={settings.streams?.[selected]}
                                    detector={detectorHealth[selected]}
                                    expected={null}
                                    transit={null}
                                    missing={null}
                                />
                            </div>
                            <div className="overview-bottom">
                                <section className="panel">
                                    <PanelTitle
                                        title="Production vs receiving"
                                        sub={showDaily ? "Daily demo totals · Today’s counts start at page load" : "Hourly camera crossing totals (IST)"}
                                        right={<TrendingUp size={18} />}
                                    />
                                    <div className="chart-wrap">
                                        <ResponsiveContainer
                                            width="100%"
                                            height="100%"
                                        >
                                            <AreaChart data={series}>
                                                <CartesianGrid
                                                    vertical={false}
                                                    stroke="var(--grid)"
                                                />
                                                <XAxis
                                                    dataKey="hour"
                                                    tickLine={false}
                                                    axisLine={false}
                                                    tick={{
                                                        fill: "var(--muted)",
                                                        fontSize: 11,
                                                    }}
                                                />
                                                <YAxis
                                                    tickLine={false}
                                                    axisLine={false}
                                                    tick={{
                                                        fill: "var(--muted)",
                                                        fontSize: 11,
                                                    }}
                                                />
                                                <Tooltip
                                                    contentStyle={{
                                                        background:
                                                            "var(--panel)",
                                                        border: "1px solid var(--border)",
                                                        color: "var(--text)",
                                                    }}
                                                />
                                                <Area
                                                    isAnimationActive={!offlinePreview}
                                                    dataKey="produced"
                                                    type="monotone"
                                                    stroke="#4d91ff"
                                                    fill="#4d91ff"
                                                    fillOpacity={0.12}
                                                    strokeWidth={2}
                                                />
                                                <Area
                                                    isAnimationActive={!offlinePreview}
                                                    dataKey="received"
                                                    type="monotone"
                                                    stroke="#1fbd91"
                                                    fill="none"
                                                    strokeWidth={2}
                                                />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    </div>
                                    <div className="chart-legend">
                                        <span>
                                            <i className="dot blue" /> Produced
                                        </span>
                                        <span>
                                            <i className="dot green" /> Received
                                        </span>
                                    </div>
                                </section>
                                <section className="panel">
                                    <PanelTitle
                                        title="Recent events"
                                        sub="Latest recorded camera crossings"
                                        right={
                                            <button
                                                className="link-btn"
                                                onClick={() =>
                                                    setTab("Event History")
                                                }
                                            >
                                                View all{" "}
                                                <ArrowUpRight size={15} />
                                            </button>
                                        }
                                    />
                                    <Events
                                        events={data.events.slice(0, 7)}
                                        compact
                                    />
                                </section>
                            </div>
                        </>
                    )}
                    {tab === "Plant Flow" && (
                        <>
                            <div className="flow-page-grid">
                                <section className="panel">
                                    <PanelTitle
                                        title="Plant routing & verification"
                                        sub="Godown entries: C6 / G1, C8 / G2, C10 / G3"
                                    />
                                    <PlantMap
                                        count={count}
                                        selected={selected}
                                        onSelect={openCam}
                                        expanded
                                    />
                                </section>
                                <section className="panel">
                                    <PanelTitle
                                        title="Selected checkpoint"
                                        sub="Click a camera node to change selection"
                                    />
                                    <CameraInspector
                                        id={selected}
                                        count={count(selected)}
                                        latest={data.latest[selected]}
                                        url={settings.streams?.[selected]}
                                        onOpen={() => hasClip(selected) ? showRecording(selected) : openCam(selected)}
                                    />
                                    <div className="routing-note">
                                        <ShieldCheck size={17} /> Route-aware
                                        rule: a bag sent to Godown 1 is not
                                        expected at Godown 2 or 3. Counts alone
                                        cannot prove a bag is missing.
                                    </div>
                                </section>
                            </div>
                            <div className="panel route-summary">
                                <PanelTitle
                                    title="Checkpoint responsibilities"
                                    sub=""
                                />
                                <div className="responsibility-grid">
                                    {CAMS.map((c) => (
                                        <button
                                            key={c}
                                            onClick={() => openCam(c)}
                                        >
                                            <span className="camera-code">
                                                {c}
                                            </span>
                                            <span>{ROLE[c]}</span>
                                            <b>{nf(count(c))}</b>
                                            <ChevronRight size={15} />
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}
                    {tab === "Live Cameras" && (
                        <>
                            {loadedRange === dateParam && <div className="kpi-grid camera-kpis">
                                <Kpi label="Production total" val={data.produced} sub="C1 + C2 + C3 + C4" icon={Factory} color="blue" />
                                <Kpi label="Merge checkpoint" val={count("C5")} sub="Belt 5 / Belt 6 Merge" icon={GitBranch} color="purple" />
                                <Kpi label="Godown received" val={data.total_received} sub="Confirmed final entries" icon={Warehouse} color="green" />
                                <Kpi label="Unreconciled" val={data.unreconciled} sub="Aggregate difference · not missing" icon={AlertTriangle} color="amber" />
                            </div>}
                            <div className="camera-toolbar">
                                <div className="segmented">
                                    {[...(hasRecordings ? ["Clips"] : []), "All", "Production", "Merge", "Checkpoints"].map((x) => (
                                        <button
                                            className={
                                                cameraFilter === x
                                                    ? "active"
                                                    : ""
                                            }
                                            key={x}
                                            onClick={() => setCameraFilter(x)}
                                        >
                                            {x}
                                        </button>
                                    ))}
                                </div>
                                <span className="camera-help"><Info size={15} /> {hasRecordings ? "C8 and C10 share the same recording." : offlinePreview ? "Local camera clips are optional." : "Previews show frames processed by the counting program"}</span>
                            </div>
                            <div className="camera-workspace">
                                <section className={offlinePreview ? "camera-grid with-clips" : "camera-grid"}>
                                    {filtered.map((c) => {
                                        const url = settings.streams?.[c];
                                        const previewUrl = url && previewVersion ? `${url}?refresh=${previewVersion}` : url;
                                        return <CameraTile key={c} id={c} role={ROLE[c]} count={loadedRange === dateParam ? count(c) : null} url={previewUrl} detector={detectorHealth[c]} selected={selected === c} onConnectionChange={(online) => setCameraConnections((current) => ({ ...current, [c]: online }))} onSelect={() => openCam(c)} />;
                                    })}
                                </section>
                                <section className="panel camera-selector">
                                    <PanelTitle
                                        title="Camera navigator"
                                        sub={offlinePreview ? "Select a camera to locate its preview" : "Select a camera to inspect or configure"}
                                        right={
                                            <span className="small-chip">
                                                11 cameras
                                            </span>
                                        }
                                    />
                                    <div className="camera-list">
                                        {CAMS.map((c) => (
                                            <button
                                                key={c}
                                                className={
                                                    "camera-list-item " +
                                                    (selected === c
                                                        ? "selected"
                                                        : "")
                                                }
                                                onClick={() => {
                                                    if (offlinePreview) {
                                                        if (!filtered.includes(c)) setCameraFilter("All");
                                                        requestAnimationFrame(() => document.getElementById("preview-" + c)?.scrollIntoView({block:"center"}));
                                                    }
                                                    setSelected(c);
                                                }}
                                            >
                                                <div className="camera-list-icon">
                                                    <Camera size={20} />
                                                </div>
                                                <div>
                                                    <strong>{c}</strong>
                                                    <small>{ROLE[c]}</small>
                                                </div>
                                                <div className="camera-list-right">
                                                    <b>{loadedRange === dateParam ? nf(count(c)) : "—"}</b>
                                                    {!hasClip(c) && <span>{cameraConnections[c] || ["worker running", "receiving events"].includes(detectorHealth[c]?.status) ? "Online" : detectorHealth[c]?.status === "stale" ? "Stale" : settings.streams?.[c] ? "Connecting" : "Offline"}</span>}
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </section>
                            </div>
                            {loadedRange === dateParam && <div className="overview-bottom camera-bottom">
                                <section className="panel">
                                    <PanelTitle title="Production vs receiving" sub={showDaily ? "Daily demo totals (IST)" : "Hourly totals for selected period (IST)"} />
                                    {series.length ? <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={series}><CartesianGrid vertical={false} stroke="var(--grid)"/><XAxis dataKey="hour" axisLine={false} tickLine={false} tick={{fill:"var(--muted)",fontSize:10}}/><YAxis axisLine={false} tickLine={false} tick={{fill:"var(--muted)",fontSize:10}}/><Tooltip/><Area isAnimationActive={!offlinePreview} type="monotone" dataKey="produced" name="Produced" stroke="#468eff" fill="#468eff" fillOpacity={0.12}/><Area isAnimationActive={!offlinePreview} type="monotone" dataKey="received" name="Received" stroke="#1fbd91" fill="#1fbd91" fillOpacity={0.1}/></AreaChart></ResponsiveContainer></div> : <div className="camera-empty-state">No hourly history available yet.</div>}
                                </section>
                                <section className="panel"><PanelTitle title="Recent events" sub="Latest recorded camera crossings" right={<button className="link-btn" onClick={() => setTab("Event History")}>View all <ArrowUpRight size={15}/></button>}/><Events events={data.events.slice(0, 7)} compact /></section>
                            </div>}
                        </>
                    )}
                    {tab === "Godowns" && (
                        <>
                            <div className="godown-cards">
                                {[
                                    [
                                        "G1",
                                        "Godown 01",
                                        "C6",
                                        "Belt 7 receiving",
                                    ],
                                    [
                                        "G2",
                                        "Godown 02",
                                        "C8",
                                        "C8 entry count",
                                    ],
                                    [
                                        "G3",
                                        "Godown 03",
                                        "C10",
                                        "Entry camera (C11 is exit)",
                                    ],
                                ].map(([g, n, c, sub]) => (
                                    <div className="panel godown-card" key={g}>
                                        <div className="godown-symbol">
                                            <Warehouse size={24} />
                                        </div>
                                        <small>{n.toUpperCase()}</small>
                                        <strong>{nf(data.received[g])}</strong>
                                        <span>bags received</span>
                                        <div className="godown-divider" />
                                        <div className="godown-source">
                                            <span>{sub}</span>
                                            <b>{c}</b>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="overview-bottom">
                                <section className="panel">
                                    <PanelTitle
                                        title="Godown comparison"
                                        sub="Final entry verification"
                                    />
                                    <div className="chart-wrap tall">
                                        <ResponsiveContainer
                                            width="100%"
                                            height="100%"
                                        >
                                            <BarChart
                                                data={[
                                                    {
                                                        name: "Godown 1",
                                                        bags: data.received.G1,
                                                    },
                                                    {
                                                        name: "Godown 2",
                                                        bags: data.received.G2,
                                                    },
                                                    {
                                                        name: "Godown 3",
                                                        bags: data.received.G3,
                                                    },
                                                ]}
                                            >
                                                <CartesianGrid
                                                    vertical={false}
                                                    stroke="var(--grid)"
                                                />
                                                <XAxis
                                                    dataKey="name"
                                                    axisLine={false}
                                                    tickLine={false}
                                                    tick={{
                                                        fill: "var(--muted)",
                                                        fontSize: 12,
                                                    }}
                                                />
                                                <YAxis
                                                    axisLine={false}
                                                    tickLine={false}
                                                    tick={{
                                                        fill: "var(--muted)",
                                                        fontSize: 11,
                                                    }}
                                                />
                                                <Tooltip
                                                    contentStyle={{
                                                        background:
                                                            "var(--panel)",
                                                        border: "1px solid var(--border)",
                                                        color: "var(--text)",
                                                    }}
                                                />
                                                <Bar
                                                    isAnimationActive={!offlinePreview}
                                                    dataKey="bags"
                                                    fill="#468eff"
                                                    radius={[6, 6, 0, 0]}
                                                />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </section>
                                <section className="panel">
                                    <PanelTitle
                                        title="Receiving breakdown"
                                        sub="Camera counts used in warehouse totals"
                                    />
                                    <GodownRows data={data} count={count} />
                                    <div className="panel-note">
                                        <Info size={16} /> Godown entries use C6, C8 and C10. C11 is the Godown 3 exit.
                                    </div>
                                </section>
                            </div>
                        </>
                    )}
                    {tab === "Reconciliation" && (
                        <div className="recon-layout">
                            <section className="panel">
                                <PanelTitle
                                    title="Route reconciliation workspace"
                                    sub="Expected movement vs downstream detections · aggregate comparison"
                                    right={
                                        <span className="small-chip">
                                            <ShieldCheck size={15} /> Review
                                            only
                                        </span>
                                    }
                                />
                                <div className="recon-grid">
                                    {(recon.segments || []).map((r) => (
                                        <div className="recon-card" key={r.id}>
                                            <div className="recon-name">
                                                <GitBranch size={18} />
                                                <strong>{r.label}</strong>
                                            </div>
                                            <div className="recon-metrics">
                                                <div>
                                                    <small>Upstream</small>
                                                    <b>{nf(r.sent)}</b>
                                                    <span>{r.upstream}</span>
                                                </div>
                                                <ArrowRight size={19} />
                                                <div>
                                                    <small>Downstream</small>
                                                    <b>{nf(r.seen)}</b>
                                                    <span>{r.downstream}</span>
                                                </div>
                                                <div className="recon-diff">
                                                    <small>
                                                        Count difference
                                                    </small>
                                                    <b>
                                                        {r.delta > 0 ? "+" : ""}
                                                        {nf(r.delta)}
                                                    </b>
                                                    <span>
                                                        Not confirmed missing
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="recon-track">
                                                <div
                                                    style={{
                                                        width: `${r.sent ? Math.min(100, (100 * r.seen) / r.sent) : 0}%`,
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="panel-note">
                                    <Info size={16} />
                                    {recon.note || "Waiting for backend"}
                                </div>
                            </section>
                            <section className="panel">
                                <PanelTitle
                                    title="Godown endpoint verification"
                                    sub="Final receiving cameras only"
                                />
                                <GodownRows data={data} count={count} />
                                <div className="routing-note">
                                    <AlertTriangle size={17} /> C6 only counts
                                    Belt 7 → Godown 1. C8 counts Godown 2 entry;
                                    C10 counts Godown 3 entry and C11 its exit. Camera
                                    outages and delayed arrivals cannot be
                                    inferred from SQLite totals alone.
                                </div>
                            </section>
                        </div>
                    )}
                    {tab === "Event History" && (
                        <section className="panel event-history-panel">
                            <PanelTitle
                                title={offlinePreview ? "Hourly demo counts" : "SQLite event ledger"}
                                sub={offlinePreview ? `${nf(data.total_events)} simulated camera totals` : `${nf(data.total_events)} saved records · latest ${data.events.length} loaded`}
                            />
                            <div className="table-tools">
                                <Search size={17} />
                                <input
                                    placeholder="Search camera, route, source, notes..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </div>
                            <Events
                                events={data.events.filter((r) =>
                                    Object.values(r)
                                        .join(" ")
                                        .toLowerCase()
                                        .includes(search.toLowerCase()),
                                )}
                            />
                        </section>
                    )}
                    {tab === "Settings" && (
                        <div className="settings-grid">
                            <section className="panel">
                                <PanelTitle
                                    title="Appearance & system"
                                />
                                <div className="setting-row">
                                    <div>
                                        <strong>Dashboard appearance</strong>
                                    </div>
                                    <button
                                        className="btn ghost"
                                        onClick={() =>
                                            setTheme(
                                                theme === "dark"
                                                    ? "light"
                                                    : "dark",
                                            )
                                        }
                                    >
                                        {theme === "dark" ? (
                                            <Sun size={17} />
                                        ) : (
                                            <Moon size={17} />
                                        )}{" "}
                                        {theme === "dark"
                                            ? "Light mode"
                                            : "Dark mode"}
                                    </button>
                                </div>
                                <div className="setting-row">
                                    <div>
                                        <strong>Storage</strong>
                                    </div>
                                    <span className="small-chip">
                                        <HardDrive size={14} /> data/bag_counts.sqlite3
                                    </span>
                                </div>
                                <div className="setting-row">
                                    <div>
                                        <strong>Refresh interval</strong>
                                    </div>
                                    <span className="small-chip">
                                        4 seconds
                                    </span>
                                </div>
                                <div className="setting-row">
                                    <div>
                                        <strong>Demo simulator</strong>
                                    </div>
                                    <span className="small-chip">
                                        {health?.demo_mode ? "ON" : "OFF"}
                                    </span>
                                </div>
                                <div className="setting-row">
                                    <div>
                                        <strong>Admin session</strong>
                                        <small>{authState.username}</small>
                                    </div>
                                    <button className="btn ghost" disabled={offlinePreview} onClick={signOut}>Log out</button>
                                </div>
                            </section>
                        </div>
                    )}
                    </div>
                    </>}
                    <footer>
                        Sugar Mill Solution Control Room{" "}
                        <span>
                            {alertsOpen ? "Alert reviews are separate from plant records."
                                : offlinePreview ? "Offline preview · Simulated bag counts"
                                : "SQLite-backed monitoring · No confirmed missing claims without event-level route matching"}
                        </span>
                    </footer>
                </main>
            </div>
            {toast && (
                <div className="toast" role="status">
                    <CheckCircle2 size={18} />
                    {toast}
                </div>
            )}
        </div>
    );
}
function Kpi({ label, val, sub, icon: Icon, color }) {
    return (
        <div className="kpi panel">
            <div className="kpi-head">
                <span>{label}</span>
                <div className={"kpi-icon " + color}>
                    <Icon size={19} />
                </div>
            </div>
            <div className="kpi-val">{nf(val)}</div>
            <div className="kpi-sub">{sub}</div>
        </div>
    );
}
function CameraTile({ id, role, count, url, detector, selected, onSelect, onConnectionChange }) {
    const [previewOnline, setPreviewOnline] = useState(false);
    const detectorOnline = ["worker running", "receiving events"].includes(detector?.status);
    const online = previewOnline || detectorOnline;
    useEffect(() => onConnectionChange?.(previewOnline), [previewOnline]);
    const status = online ? "Online" : detector?.status === "stale" ? "Stale" : url ? "Connecting" : "Offline";
    return <article id={"preview-" + id} className={`panel camera-tile ${selected ? "selected" : ""}`} onClick={onSelect}>
        <div className="camera-tile-heading">
            <span className="camera-tile-id">{id}</span>
            {!hasClip(id) && <span className={`camera-tile-live ${online ? "online" : ""}`}><i/> {online ? "Live" : status}</span>}
            <CameraView id={id} count={count} url={url} onConnectionChange={setPreviewOnline}/>
            <button className="camera-tile-fullscreen" aria-label={`Fullscreen ${id} camera preview`} title="Fullscreen preview" onClick={(event) => { event.stopPropagation(); event.currentTarget.closest(".camera-tile")?.querySelector(".camera-frame")?.requestFullscreen?.(); }}><Maximize2 size={17}/></button>
        </div>
        <div className="camera-tile-count"><strong>{count == null ? "—" : nf(count)}</strong><Camera size={18}/><span>{role}</span></div>
    </article>;
}
const COUNT_LOG_SHIFTS = [
    ["Shift A", 0, 480],
    ["Shift B", 480, 960],
    ["Shift C", 960, 1440],
];
const logTime = (minute) => {
    const clock = (minute + 360) % 1440;
    const hour = Math.floor(clock / 60);
    return `${hour % 12 || 12}:${String(clock % 60).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
};
const logRange = (start, end) => `${logTime(start)} – ${logTime(end)}`;
const sumMinutes = (minutes, start, end) =>
    minutes.slice(start, end).reduce((total, count) => total + count, 0);

function CountLogTable({ title, right, report, rows }) {
    return (
        <section className="panel count-log-panel">
            <PanelTitle title={title} right={right} />
            <div className="table-scroll">
                <table className="event-table count-log-table" aria-label={title}>
                    <thead>
                        <tr>
                            <th scope="col">Time (IST)</th>
                            <th scope="col">Today · {formatDateLabel(report.today)}</th>
                            <th scope="col">
                                {report.comparison_date === report.yesterday ? "Yesterday · " : ""}
                                {formatDateLabel(report.comparison_date)}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map(({ label, start, end }) => (
                            <tr key={start}>
                                <th scope="row">{label}</th>
                                <td>{start > report.current_minute ? "—" : nf(sumMinutes(report.today_minutes, start, end))}</td>
                                <td>{nf(sumMinutes(report.comparison_minutes, start, end))}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

function WeeklyCounts({ week, camera }) {
    const key = camera || "produced";
    const total = week.reduce((sum, day) => sum + day.counts[key], 0);
    return (
        <section className="panel count-log-panel">
            <PanelTitle title="Last 7 days" sub={`Demo counts · ${camera || "Production total"} · Today’s counts start at page load`}
                right={<span className="small-chip">{nf(total)} bags</span>} />
            <div className="table-scroll">
                <table className="event-table count-log-table weekly-counts" aria-label="Last 7 days">
                    <thead>
                        <tr>
                            <th scope="col">Date</th>
                            {COUNT_LOG_SHIFTS.map(([name]) => <th key={name} scope="col">{name}</th>)}
                            <th scope="col">Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        {week.map(({ date, minutes, counts }) => (
                            <tr key={date}>
                                <th scope="row">{formatDateLabel(date, {day: "numeric", month: "short"})}</th>
                                {COUNT_LOG_SHIFTS.map(([name, start, end]) => (
                                    <td key={name}>{start >= minutes.length ? "—" :
                                        nf(minutes.slice(start, end).reduce((sum, row) => sum + row[key], 0))}</td>
                                ))}
                                <td><strong>{nf(counts[key])}</strong></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

function CountLog({ week }) {
    const [camera, setCamera] = useState("");
    const [hour, setHour] = useState(null);
    const [comparisonDate, setComparisonDate] = useState("");
    const [liveYesterday, setYesterday] = useState("");
    const [liveReport, setReport] = useState(null);
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        const controller = new AbortController();
        if (offlinePreview) return;
        let timer;
        const load = async () => {
            try {
                const query = new URLSearchParams();
                if (camera) query.set("camera_id", camera);
                if (comparisonDate) query.set("comparison_date", comparisonDate);
                const result = await json(`/api/count-log?${query}`, { signal: controller.signal, cache: "no-store" });
                if (!controller.signal.aborted) {
                    setReport(result);
                    setYesterday(result.yesterday);
                    setFailed(false);
                }
            } catch {
                if (!controller.signal.aborted) setFailed(true);
            } finally {
                if (!controller.signal.aborted) timer = setTimeout(load, 15000);
            }
        };
        load();
        return () => {
            controller.abort();
            clearTimeout(timer);
        };
    }, [camera, comparisonDate]);

    const report = week ? demoLog(week, camera, comparisonDate) : liveReport;
    const yesterday = week ? report.yesterday : liveYesterday;

    const changeComparisonDate = (value) => {
        if (value === comparisonDate) return;
        setReport(null);
        setFailed(false);
        setComparisonDate(value);
    };

    const shiftRows = COUNT_LOG_SHIFTS.map(([name, start, end]) => ({
        label: `${name} · ${logRange(start, end)}`, start, end,
    }));
    const hourlyRows = Array.from({ length: 24 }, (_, index) => {
        const start = index * 60;
        const end = start + 60;
        return { label: logRange(start, end), start, end };
    });
    const selectedHour = hour ?? Math.floor((report?.current_minute ?? 0) / 60);
    const minuteRows = Array.from({ length: 60 }, (_, minute) => {
        const start = selectedHour * 60 + minute;
        return { label: logTime(start), start, end: start + 1 };
    });
    return (
        <div className="count-log">
            <section className="panel count-log-filters" aria-label="Count log filters">
                <label className="count-log-field">
                    Count source
                    <select value={camera} onChange={(event) => {
                        setReport(null);
                        setFailed(false);
                        setCamera(event.target.value);
                    }}>
                        <option value="">Production total (C1–C4)</option>
                        {CAMS.map((id) => <option key={id} value={id}>{id} · {ROLE[id]}</option>)}
                    </select>
                </label>
                <label className="count-log-field">
                    Compare with
                    <input
                        type="date"
                        min={week?.[0].date}
                        max={yesterday || undefined}
                        value={week ? report.comparison_date : comparisonDate || yesterday}
                        disabled={!yesterday}
                        onChange={(event) => {
                            if (event.target.validity.valid) changeComparisonDate(event.target.value);
                        }}
                    />
                </label>
                {comparisonDate && <button className="btn ghost" onClick={() => changeComparisonDate("")}>
                    Use yesterday
                </button>}
                <p>Operating days start at 6:00 AM IST. Shift C is counted on the day it starts. A dash marks a period that has yet to start.</p>
            </section>
            {week && <WeeklyCounts week={week} camera={camera} />}
            {failed && <div className="warning" role="status">Could not update the count log. Retrying automatically.</div>}
            {!report && !failed && <div className="daily-message" role="status">Loading count log…</div>}
            {report && <>
                <CountLogTable title="Shift totals" report={report} rows={shiftRows} />
                <CountLogTable title="Hourly totals" report={report} rows={hourlyRows} />
                <CountLogTable title="Minute-by-minute counts" report={report} rows={minuteRows} right={
                    <label className="count-log-field">
                        Hour
                        <select value={hour ?? ""} onChange={(event) => {
                            setHour(event.target.value === "" ? null : Number(event.target.value));
                        }}>
                            <option value="">Current hour · {hourlyRows[Math.floor(report.current_minute / 60)].label}</option>
                            {hourlyRows.map(({ label }, index) => <option key={index} value={index}>{label}</option>)}
                        </select>
                    </label>
                } />
            </>}
        </div>
    );
}

function PanelTitle({ title, sub, right }) {
    return (
        <div className="panel-title">
            <div>
                <h2>{title}</h2>
                {sub && <p>{sub}</p>}
            </div>
            {right && <div className="panel-title-right">{right}</div>}
        </div>
    );
}
function PlantMap({ count, selected, onSelect, expanded }) {
    const node = (id, caption, cls = "") => (
        <button
            type="button"
            aria-pressed={selected === id}
            aria-label={`${id}, ${caption}${selected === id ? ", selected" : ""}`}
            className={"flow-node " + cls + (selected === id ? " focused" : "")}
            onClick={() => onSelect(id)}
        >
            <div>
                <Camera size={14} />
                <b>{id}</b>
            </div>
            <strong>{nf(count(id))}</strong>
            <small>{caption}</small>
        </button>
    );
    return (
        <div className={"plant-map " + (expanded ? "expanded" : "")}>
            <div className="flow-stage">
                01 · PRODUCTION <span>4 primary belts</span>
            </div>
            <div className="production-nodes">
                {["C1", "C2", "C3", "C4"].map((c, i) =>
                    node(c, `Belt ${i + 1}`, "production"),
                )}
            </div>
            <div className="merge-arrow">
                <span>↓</span> Dynamic merge into Belt 5 / Belt 6 <span>↓</span>
            </div>
            <div className="merge-node">
                {node("C5", "Both merging belts", "merge")}
            </div>
            <div className="split-label">
                ↓ Route distribution — not all bags pass every camera ↓
            </div>
            <div className="flow-stage">
                02 · ROUTES & ENDPOINTS <span>3 destinations</span>
            </div>
            <div className="branch-grid">
                <div className="branch">
                    <div className="branch-head">
                        <span>G1</span> GODOWN 1
                    </div>
                    <div className="branch-line">Belt 7</div>
                    {node("C6", "Final G1 entry", "receive")}
                    <div className="warehouse-end">
                        <Warehouse size={15} /> {nf(count("C6"))} received
                    </div>
                </div>
                <div className="branch">
                    <div className="branch-head">
                        <span>G2</span> GODOWN 2
                    </div>
                    {node("C7", "Forward route", "merge")}
                    <div className="branch-line">Separate entry routes</div>
                    <div className="branch-pair">
                        {node("C8", "G2 entry", "receive")}
                        {node("C9", "Route B checkpoint", "receive")}
                    </div>
                    <div className="warehouse-end">
                        <Warehouse size={15} /> {nf(count("C8"))}{" "}
                        received
                    </div>
                </div>
                <div className="branch">
                    <div className="branch-head">
                        <span>G3</span> GODOWN 3
                    </div>
                    {node("C10", "G3 entry", "receive")}
                    <div className="branch-line">↓</div>
                    {node("C11", "G3 exit", "merge")}
                    <div className="warehouse-end">
                        <Warehouse size={15} /> {nf(count("C10"))} received
                    </div>
                </div>
            </div>
        </div>
    );
}
function GodownRows({ data, count }) {
    return (
        <div className="godown-rows">
            {[
                ["G1", "Godown 01", "C6", "#4b8eff"],
                ["G2", "Godown 02", "C8", "#1fbd91"],
                ["G3", "Godown 03", "C10", "#a47df9"],
            ].map(([g, label, source, color]) => (
                <div className="godown-row" key={g}>
                    <div className="godown-row-head">
                        <span>
                            <Warehouse size={17} />
                            <b>{label}</b>
                            <small>{source}</small>
                        </span>
                        <strong>{nf(data.received[g])}</strong>
                    </div>
                    <div className="progress">
                        <div
                            style={{
                                width: `${data.total_received ? (100 * data.received[g]) / data.total_received : 0}%`,
                                background: color,
                            }}
                        />
                    </div>
                </div>
            ))}
            <div className="godown-total">
                <span>Total verified receipts</span>
                <strong>{nf(data.total_received)} bags</strong>
            </div>
        </div>
    );
}
function CameraView(props) {
    if (!props.url && hasClip(props.id)) return <RecordingView key={props.id} id={props.id} />;
    return <StreamView {...props} />;
}

function RecordingView({ id }) {
    const video = useRef(null);
    const [failed, setFailed] = useState(false);
    return (
        <div className="camera-view">
            <div className="camera-frame">
                {failed ? <div className="feed-empty"><Video size={30} />Recording unavailable</div> :
                    <video ref={video} className="camera-image" aria-label={id + " recording"}
                        src={recording(id)} autoPlay muted loop playsInline controls
                        onError={() => setFailed(true)} />}
            </div>
            <div className="camera-view-meta">
                <span><b>{id}</b><span>{ROLE[id]}</span></span>
                <button className="feed-fullscreen" onClick={() => video.current?.requestFullscreen?.()}>
                    <Maximize2 size={15} /> Fullscreen
                </button>
            </div>
        </div>
    );
}

function StreamView({ id, url, onConnectionChange }) {
    const [failed, setFailed] = useState(false);
    const [loaded, setLoaded] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const frame = React.useRef(null);
    const isRtsp = /^rtsps?:\/\//i.test(url || "");
    const imageRef = useRef(null);
    useEffect(() => {
        setFailed(false);
        setLoaded(false);
        setAttempt(0);
        onConnectionChange?.(false);
    }, [id, url]);
    useEffect(() => {
        if (!failed || !url || isRtsp) return;
        const timer = setTimeout(() => {
            setFailed(false);
            setAttempt((current) => current + 1);
        }, 5000);
        return () => clearTimeout(timer);
    }, [failed, url, isRtsp]);
    // Release the HTTP connection between frames so API requests can run
    // even when all eleven previews are visible over HTTP/1.1.
    useEffect(() => {
        const image = imageRef.current;
        if (!image) return;
        let timer;
        const fail = () => {
            clearTimeout(timer);
            setFailed(true);
            setLoaded(false);
            onConnectionChange?.(false);
        };
        const nextFrame = () => {
            timer = setTimeout(fail, 5000);
            image.src = `${url}${url.includes("?") ? "&" : "?"}t=${Date.now()}`;
        };
        image.onload = () => {
            clearTimeout(timer);
            setLoaded(true);
            onConnectionChange?.(true);
            timer = setTimeout(nextFrame, 200);
        };
        image.onerror = fail;
        nextFrame();
        return () => {
            clearTimeout(timer);
            image.onload = image.onerror = null;
            image.removeAttribute("src");
        };
    }, [id, url, failed, attempt]);
    const fullscreen = () => {
        if (frame.current?.requestFullscreen) frame.current.requestFullscreen();
    };
    return (
        <div className="camera-view">
            <div className="camera-frame" ref={frame}>
                {url && !isRtsp && !failed ? (
                    <img
                        key={`${id}:${url}:${attempt}`}
                        ref={imageRef}
                        fetchpriority="low"
                        alt={`${id} configured feed`}
                        className="camera-image"
                    />
                ) : (
                    <div className="feed-empty">
                        <Video size={35} />
                        <strong>
                            {offlinePreview ? "No recording for " + id : failed
                                ? "Unable to load camera feed"
                                : "No camera feed configured"}
                        </strong>
                        <small>
                            {offlinePreview ? (hasRecordings ? "Select a camera from the Clips filter." : "No local camera clips installed.") : failed
                                ? "Check that the counting program and camera are running. Retrying in 5 seconds."
                                : "Enable this camera in config.py and restart the backend"}
                        </small>
                    </div>
                )}
            </div>
            <div className="camera-view-meta">
                <span>
                    <i
                        className={
                            "dot " +
                            (loaded ? "green" : failed ? "red" : "amber")
                        }
                    />
                    <b>{id}</b>
                    <span>
                        {loaded
                            ? "Live preview"
                            : failed
                              ? "Retrying"
                            : isRtsp
                              ? "Connecting"
                              : url
                                ? "Connecting"
                                : "Offline"}
                    </span>
                </span>
                <button
                    className="feed-fullscreen"
                    aria-label={`Fullscreen ${id} camera preview`}
                    title="Fullscreen preview"
                    onClick={fullscreen}
                >
                    <Maximize2 size={15} /> Fullscreen
                </button>
            </div>
        </div>
    );
}
function CameraMonitoringPanel({ id, count, latest, url, detector }) {
    const [streamOnline, setStreamOnline] = useState(false);
    const state = detector?.status;
    const detectorOnline =
        state === "worker running" || state === "receiving events";
    const online = streamOnline || detectorOnline;
    const status = online ? "Online" : state === "stale" ? "Stale" : "Offline";
    useEffect(() => setStreamOnline(false), [id, url]);
    return (
        <section className="panel camera-monitoring">
            <header className="monitoring-header">
                <span className="monitor-camera-icon">
                    <Camera size={20} />
                </span>
                <div>
                    <strong>CAM {id.slice(1).padStart(2, "0")}</strong>
                    <small>{ROLE[id]}</small>
                </div>
                {!hasClip(id) && (
                    <span className={"monitor-status " + (online ? "online" : "offline")}>
                        <i /> {status}
                    </span>
                )}
            </header>
            <CameraView
                id={id}
                count={count}
                url={url}
                onConnectionChange={setStreamOnline}
            />
            <div className="monitoring-content">
                <div className="monitor-primary-metrics">
                    <div>
                        <small>Camera count</small>
                        <strong>{nf(count)}</strong>
                    </div>
                    <div>
                        <small>Bags / minute</small>
                        <strong>—</strong>
                    </div>
                </div>
                <div className="verification-block">
                    <div>
                        <span>Verification progress</span>
                        <b>Not available</b>
                    </div>
                    <div className="verification-track">
                        <i />
                    </div>
                </div>
                <div className="monitor-status-cards">
                    <div className="expected">
                        <small>Expected</small>
                        <strong>—</strong>
                    </div>
                    <div className="transit">
                        <small>In transit</small>
                        <strong>—</strong>
                    </div>
                    <div className="missing">
                        <small>Suspected missing</small>
                        <strong>—</strong>
                    </div>
                </div>
                <div className="monitor-footer">
                    <div>
                        <small>Upstream checkpoint</small>
                        <strong>
                            {id === "C6"
                                ? "Belt 7 entry"
                                : id === "C8"
                                  ? "Godown 2 · Route 1"
                                  : id === "C9"
                                    ? "Godown 2 · Route 2"
                                    : id === "C11"
                                      ? "Godown 3 · exit"
                                      : id === "C1"
                                        ? "Primary production"
                                        : ROLE[id]}
                        </strong>
                    </div>
                    <div>
                        <small>Last detection</small>
                        <strong>{time(latest)}</strong>
                    </div>
                    <div>
                        <small>Camera health</small>
                        <strong>
                            {hasClip(id) ? "Playback" : status}
                            {!hasClip(id) && (url
                                ? " · Feed configured"
                                : " · No feed configured")}
                        </strong>
                    </div>
                    <div>
                        <small>Detection status</small>
                        <strong>{offlinePreview ? "Simulated counts" : state || "Not connected"}</strong>
                    </div>
                </div>
            </div>
        </section>
    );
}
function CameraInspector({ id, count, latest, url, onOpen }) {
    return (
        <>
            <CameraView id={id} count={count} url={url} />
            <div className="inspector-stats">
                <div>
                    <small>Camera</small>
                    <strong>{id}</strong>
                </div>
                <div>
                    <small>Last event</small>
                    <strong className="time-text">{time(latest)}</strong>
                </div>
            </div>
            <button className="btn ghost full" onClick={onOpen}>
                <Eye size={16} /> Open camera workspace
            </button>
        </>
    );
}
function Events({ events, compact = false }) {
    return (
        <div className="table-scroll">
            <table className="event-table">
                <thead>
                    <tr>
                        <th>Camera</th>
                        <th>Timestamp</th>
                        <th>Bags</th>
                        {!compact && (
                            <>
                                <th>Route</th>
                                <th>Source</th>
                                <th>Note</th>
                            </>
                        )}
                    </tr>
                </thead>
                <tbody>
                    {events.length ? (
                        events.map((r, i) => (
                            <tr key={r.event_id || i}>
                                <td>
                                    <span className="camera-code">
                                        {r.camera_id}
                                    </span>
                                </td>
                                <td>{time(r.timestamp)}</td>
                                <td className="count-cell">
                                    +{nf(r.bag_count)}
                                </td>
                                {!compact && (
                                    <>
                                        <td>{r.route}</td>
                                        <td>{r.source}</td>
                                        <td>{r.note || "—"}</td>
                                    </>
                                )}
                            </tr>
                        ))
                    ) : (
                        <tr>
                            <td
                                colSpan={compact ? 3 : 6}
                                className="empty-cell"
                            >
                                No matching SQLite events
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}
createRoot(document.getElementById("root")).render(<App />);
