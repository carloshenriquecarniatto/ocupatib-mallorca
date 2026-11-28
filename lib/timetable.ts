import data from "./timetable.json";

export type Mode = "rail" | "metro";
export type Departure = {
  m: Mode; l: string; f: string; t: string; s: string; d: string; a: string;
};
type Service = { d: number[]; f: string; t: string; x: Record<string, number> };

const services = data.services as Service[];
const serviceOf = data.serviceOf as Record<string, number>;
const all = data.departures as Departure[];

export const feedSource = data.source;
export const feedFetched = data.fetched;

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function isoDate(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(date);
}

function weekdayIndex(date: Date): number {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Madrid", weekday: "short" }).format(date);
  return WEEKDAYS.indexOf(name);
}

function activeOn(service: Service, day: string, index: number): boolean {
  const exception = service.x[day];
  if (exception === 1) return true;
  if (exception === 2) return false;
  return day >= service.f && day <= service.t && service.d.includes(index);
}

function madridMinutes(now: number): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(new Date(now));
  const hour = Number(parts.find(p => p.type === "hour")?.value ?? 0) % 24;
  const minute = Number(parts.find(p => p.type === "minute")?.value ?? 0);
  return hour * 60 + minute;
}

function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function formatTime(minutes: number): string {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export type Upcoming = {
  mode: Mode; line: string; dep: number; arr: number; minutesAway: number;
};

function departuresWhere(from: string, to: string, now: number, horizon: number): Upcoming[] {
  const today = isoDate(new Date(now));
  const yesterday = isoDate(new Date(now - 86_400_000));
  const nowMin = madridMinutes(now);
  const todayIndex = weekdayIndex(new Date(now));
  const yesterdayIndex = (todayIndex + 6) % 7;
  const out: Upcoming[] = [];

  for (const dep of all) {
    if (!dep.f.startsWith(from) || !dep.t.startsWith(to)) continue;
    const index = serviceOf[dep.s];
    if (index === undefined) continue;
    const service = services[index];
    for (const [day, weekday, offset] of [
      [today, todayIndex, 0], [yesterday, yesterdayIndex, 1440],
    ] as const) {
      if (!activeOn(service, day, weekday)) continue;
      const start = toMinutes(dep.d);
      const away = start + offset - nowMin;
      if (away < 0 || away > horizon) continue;
      out.push({ mode: dep.m, line: dep.l, dep: start, arr: toMinutes(dep.a), minutesAway: away });
    }
  }
  return out.sort((a, b) => a.minutesAway - b.minutesAway);
}

/** Scheduled departures towards Palma from a corridor stop. */
export function nextToPalma(from: "inca" | "binissalem" | "consell", now: number, count = 3): Upcoming[] {
  return departuresWhere(from, "palma", now, 180).slice(0, count);
}

/** Scheduled metro departures Palma → UIB after a given arrival at the station. */
export function metroToUib(arrivalMinutes: number, now: number, count = 2): Upcoming[] {
  return departuresWhere("palma", "uib", now, 240)
    .filter(dep => dep.dep >= arrivalMinutes + 3)
    .slice(0, count);
}
