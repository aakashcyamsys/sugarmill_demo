// Completed operating days are independent of the current preview session.
function buildDay(date) {
    const start = Date.parse(date + "T06:00:00+05:30");
    const seed = Math.floor(start / 86400000);
    const speed = [5, 6, 5, 4, 6, 5, 7][seed % 7];
    const minutes = [];
    for (let i = 0; i < 1440; i++) {
        // Each production belt has a varying throughput and a short break per shift.
        const belt = (index) => {
            const cycle = i + seed * 7 + index * 113;
            const shift = Math.floor(i / 480);
            const pause = 8 + ((seed * index + shift * 17) % 28);
            if (cycle % 480 < pause) return 0;
            const extra = (seed + shift + index) % 3 === 0 ? 1 : 0;
            return speed + extra + ((cycle * (2 + index) + Math.floor(i / 9)) % 7) - 3;
        };
        const C1 = belt(1),
            C2 = belt(2),
            C3 = belt(3),
            C4 = belt(4);
        const produced = C1 + C2 + C3 + C4;
        const routeDelay = Number((i + seed) % 13 === 0);
        const C5 = produced - Number((i + seed) % 19 === 0);
        const received = C5 - routeDelay;
        const C6 = Math.round(received * (0.36 + 0.05 * Math.sin(i / 70 + seed)));
        const C8 = Math.round(received * (0.34 + 0.04 * Math.cos(i / 45 + seed)));
        const C10 = received - C6 - C8;
        minutes.push({
            C1,
            C2,
            C3,
            C4,
            C5,
            C6,
            C7: C8 + routeDelay,
            C8,
            C9: 0,
            C10,
            C11: Math.round(C10 * 0.72),
            produced,
            received,
        });
    }
    return summarize(date, start, minutes, start + 86400000 - 1);
}

// One bag per second, rotating across four belts and then three destinations.
// Delays model travel between checkpoints. Counts depend on elapsed time, so
// a throttled background tab catches up without scheduling every missed tick.
function sessionCounts(seconds) {
    const produced = Math.max(0, seconds);
    const received = Math.max(0, produced - 5);
    const C8 = Math.floor((received + 1) / 3);
    const C10 = Math.floor(received / 3);
    return {
        C1: Math.floor((produced + 3) / 4),
        C2: Math.floor((produced + 2) / 4),
        C3: Math.floor((produced + 1) / 4),
        C4: Math.floor(produced / 4),
        C5: Math.max(0, produced - 2),
        C6: Math.floor((received + 2) / 3),
        C7: Math.floor((Math.max(0, produced - 4) + 1) / 3),
        C8,
        C9: 0,
        C10,
        C11: Math.max(0, C10 - 2),
        produced,
        received,
    };
}

export function sessionDay(date, openedAt, now) {
    const start = Date.parse(date + "T06:00:00+05:30");
    const first = Math.max(start, openedAt);
    const empty = sessionCounts(0);
    const minutes = Array(Math.floor((first - start) / 60000)).fill(empty);
    let previous = empty;
    while (minutes.length <= Math.floor((now - start) / 60000)) {
        const end = Math.min(now, start + (minutes.length + 1) * 60000 - 1);
        const cumulative = sessionCounts(Math.floor((end - first) / 1000));
        const row = {};
        for (const key in cumulative) row[key] = cumulative[key] - previous[key];
        minutes.push(row);
        previous = cumulative;
    }
    return summarize(date, start, minutes, now);
}

function summarize(date, start, minutes, now) {
    const hours = [];
    for (let i = 0; i < minutes.length; i += 60) {
        const end = Math.min(i + 59, minutes.length - 1);
        hours.push({
            ...totals(minutes.slice(i, end + 1)),
            hour: new Date(start + (i + 330) * 60000).toISOString().slice(0, 13),
            timestamp: new Date(Math.min(now, start + (end + 1) * 60000 - 1)).toISOString(),
        });
    }
    return { date, minutes, hours, counts: totals(minutes) };
}

function totals(rows) {
    const sum = {};
    for (const row of rows) {
        for (const [key, value] of Object.entries(row)) sum[key] = (sum[key] || 0) + value;
    }
    return sum;
}

export function demoHistory(today) {
    const midnight = Date.parse(today + "T00:00:00Z");
    return Array.from({ length: 6 }, (_, i) => {
        const date = new Date(midnight - (6 - i) * 86400000).toISOString().slice(0, 10);
        return buildDay(date);
    });
}

export function demoDashboard(week, from, to, roles) {
    const days = week.filter((day) => day.date >= from && day.date <= to);
    const counts = totals(days.map((day) => day.counts));
    const hourly = days.flatMap((day) => day.hours);
    const events = [];
    const latest = {};
    for (const row of hourly) {
        for (const [id, route] of Object.entries(roles)) {
            if (!row[id]) continue;
            latest[id] = row.timestamp;
            events.push({
                camera_id: id,
                timestamp: row.timestamp,
                bag_count: row[id],
                route,
                source: "Demo",
                note: "Hourly count",
            });
        }
    }
    events.reverse();
    const { produced, C5: merged, received } = counts;
    return {
        counts,
        produced,
        merged,
        total_received: received,
        unreconciled: produced - received,
        received: { G1: counts.C6, G2: counts.C8, G3: counts.C10 },
        hourly,
        latest,
        total_events: events.length,
        events,
        reconciliation: {
            segments: [
                {
                    id: 1,
                    label: "Production to merge",
                    upstream: "C1–C4",
                    downstream: "C5",
                    sent: produced,
                    seen: merged,
                    delta: produced - merged,
                },
                {
                    id: 2,
                    label: "Merge to godowns",
                    upstream: "C5",
                    downstream: "C6 + C8 + C10",
                    sent: merged,
                    seen: received,
                    delta: merged - received,
                },
            ],
            note: "Simulated count differences for the selected period.",
        },
    };
}

export function demoLog(week, camera, comparisonDate) {
    const today = week[6];
    const yesterday = week[5];
    const comparison = week.find((day) => day.date === comparisonDate) || yesterday;
    const key = camera || "produced";
    return {
        today: today.date,
        yesterday: yesterday.date,
        comparison_date: comparison.date,
        today_minutes: today.minutes.map((row) => row[key]),
        comparison_minutes: comparison.minutes.map((row) => row[key]),
        current_minute: today.minutes.length - 1,
    };
}
