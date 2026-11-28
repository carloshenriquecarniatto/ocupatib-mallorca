// Freeze the browser at this instant before loading the dashboard. The backend
// returns the same rows after every poll; the UI must expire them on its own.
const now = new Date("2026-11-28T10:00:00Z");
const rows = [
  // Minutes before now, stop index, reported level.
  [1, 0, "available"],
  [14, 1, "available"],
  [3, 1, "busy"],
  [4, 0, "full"],
  [16, 1, "full"],       // Already expired.
  [-1440, 0, "busy"],    // Future timestamp.
  [1, 2, "full"],        // At the selected stop.
  [1, 3, "full"],        // Downstream.
];
const reports = rows.map(([minutes, stop_index, level], index) => ({
  id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
  created_at: new Date(now.getTime() - minutes * 60_000).toISOString(),
  stop_index,
  level,
})).sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id));

// Order: available, busy, full. Percentages are exact shares; the browser
// assertion should allow the precision used by the UI (e.g. 33% or 33.3%).
const occupancyCases = [
  { stop: 2, elapsedMinutes: 0, counts: [2, 1, 1], percentages: [50, 25, 25] },
  { stop: 1, elapsedMinutes: 0, counts: [1, 0, 1], percentages: [50, 0, 50] },
  { stop: 0, elapsedMinutes: 0, counts: [0, 0, 0], percentages: null },
  { stop: 2, elapsedMinutes: 2, counts: [1, 1, 1], percentages: [100/3, 100/3, 100/3] },
  { stop: 2, elapsedMinutes: 16, counts: [0, 0, 0], percentages: null },
];

// Source-independent timetable facts. Adapt to the implemented provider's
// schema only if the application has a timetable input.
const transit = {
  stop: "Consell",
  destination: "UIB",
  departures: [
    { route: "QA-10", stop: "Consell", to: "UIB", time: "2026-11-28T09:59:00Z" },
    { route: "QA-90", stop: "Consell", to: "Inca", time: "2026-11-28T10:01:00Z" },
    { route: "QA-30", stop: "Consell", to: "UIB", time: "2026-11-28T10:12:00Z" },
    { route: "QA-10", stop: "Consell", to: "UIB", time: "2026-11-28T10:05:00Z" },
  ],
  next: "QA-10",
  nextMinutes: 5,
  alternative: "QA-30",
};

module.exports = { now, reports, occupancyCases, transit };
