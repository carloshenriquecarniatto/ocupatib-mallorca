// Regenerates lib/timetable.json from the official TIB/CTM GTFS feed.
// Data: Consorci de Transports de Mallorca, CC-BY 4.0.
// Usage: node scripts/build-timetable.mjs [path-to-gtfs.zip]
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const FEED = "https://www.tib.org/documents/20124/478141/ctm-mallorca-es.zip";
const zip = process.argv[2] || join(tmpdir(), "ctm-mallorca.zip");

if (!process.argv[2]) {
  execFileSync("curl", ["-fsSL", FEED, "-o", zip]);
}

const dir = mkdtempSync(join(tmpdir(), "gtfs-"));
execFileSync("unzip", ["-oq", zip, "-d", dir]);

const parseCsv = text => {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n") { row.push(field.replace(/\r$/, "")); rows.push(row); row = []; field = ""; }
    else field += ch;
  }
  if (field || row.length) { row.push(field.replace(/\r$/, "")); rows.push(row); }
  return rows.filter(r => r.length > 1);
};

const read = name => {
  const [head, ...rows] = parseCsv(readFileSync(join(dir, name), "utf8").trim());
  return rows.map(cells => {
    const out = {};
    head.forEach((c, i) => { out[c] = cells[i]; });
    return out;
  });
};

// Corridor stops: rail stations plus the Inca bus station and Palma Intermodal.
const nodes = {
  inca: { rail: "1014", bus: "27012" },
  binissalem: { rail: "1012" },
  consell: { rail: "1011" },
  palma: { rail: "1023", bus: "984" },
  uib: { metro: "1031" },
};

const wanted = {
  T1: "rail", T2: "rail", T3: "rail", M1: "metro", "301": "bus", "302": "bus", "304": "bus",
};

const routes = new Map(read("routes.txt").map(r => [r.route_id, r.route_short_name]));
const trips = new Map();
for (const t of read("trips.txt")) {
  const line = routes.get(t.route_id);
  if (line && wanted[line]) trips.set(t.trip_id, { line, mode: wanted[line], service: t.service_id });
}

const pairs = [];
for (const [town, node] of Object.entries(nodes)) {
  for (const [mode, id] of Object.entries(node)) pairs.push([`${town}:${mode}`, id]);
}
const nodeOf = new Map(pairs.map(([key, id]) => [id, key]));
// Bus 301/302/304 call at several Inca stops depending on direction.
for (const id of ["27013", "27014", "27019", "27020", "27005"]) nodeOf.set(id, "inca:bus");

// Group stop_times per trip, keep only corridor stops.
const byTrip = new Map();
for (const s of read("stop_times.txt")) {
  if (!trips.has(s.trip_id) || !nodeOf.has(s.stop_id)) continue;
  let list = byTrip.get(s.trip_id);
  if (!list) byTrip.set(s.trip_id, list = []);
  list.push({ key: nodeOf.get(s.stop_id), seq: Number(s.stop_sequence), dep: s.departure_time, arr: s.arrival_time });
}

const departures = [];
for (const [tripId, stops] of byTrip) {
  const { line, mode, service } = trips.get(tripId);
  stops.sort((a, b) => a.seq - b.seq);
  for (let i = 0; i < stops.length; i++) {
    for (let j = i + 1; j < stops.length; j++) {
      if (stops[i].key === stops[j].key) continue;
      // Only the journey the app plans: towards Palma, then metro to the UIB.
      if (!(stops[j].key === "palma:rail" || stops[j].key === "palma:bus" ||
            (stops[i].key === "palma:rail" && stops[j].key === "uib:metro"))) continue;
      if (stops[i].key === "uib:metro") continue;
      departures.push({
        m: mode, l: line, f: stops[i].key, t: stops[j].key, s: service,
        d: stops[i].dep, a: stops[j].arr,
      });
    }
  }
}

// Collapse calendar entries with identical week patterns into one service group.
const calendar = read("calendar.txt");
const groups = new Map();
for (const c of calendar) {
  const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
    .map((d, i) => (c[d] === "1" ? i : -1)).filter(i => i >= 0);
  const signature = `${days.join("")}|${c.start_date}|${c.end_date}`;
  if (!groups.has(signature)) groups.set(signature, { days, start: c.start_date, end: c.end_date, ids: [] });
  groups.get(signature).ids.push(c.service_id);
}

const serviceIndex = new Map();
const services = [];
for (const g of groups.values()) {
  const index = services.push({ d: g.days, f: g.start, t: g.end, x: {} }) - 1;
  for (const id of g.ids) serviceIndex.set(id, index);
}

for (const e of read("calendar_dates.txt")) {
  const index = serviceIndex.get(e.service_id);
  if (index === undefined) continue;
  services[index].x[e.date] = Number(e.exception_type);
}

const serviceOf = {};
for (const [id, index] of serviceIndex) serviceOf[id] = index;

const out = {
  source: "Consorci de Transports de Mallorca (TIB/CTM) GTFS, CC-BY 4.0",
  feed: FEED,
  fetched: new Date().toISOString().slice(0, 10),
  services,
  serviceOf,
  departures,
};

writeFileSync(new URL("../lib/timetable.json", import.meta.url), JSON.stringify(out));
rmSync(dir, { recursive: true, force: true });
console.log(`services=${services.length} departures=${departures.length}`);
