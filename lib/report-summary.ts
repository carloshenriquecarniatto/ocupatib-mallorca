import type { Level, Report } from "./reports";
import type { Language } from "./i18n";

export const summaryLevels: readonly Level[] = ["full", "busy", "available"];

export type LevelCount = { level: Level; count: number; share: number };
export type ReportSummary = {
  total: number;
  counts: LevelCount[];
  windowMinutes: number;
};

/**
 * Counts recent reports from earlier stops. A report is not proof of a unique
 * person or of the same vehicle, so the UI must call these "reports".
 */
export function summarizeReports(
  reports: readonly Report[],
  stopIndex: number,
  now: number,
  validity: number,
): ReportSummary {
  const counts = new Map<Level, number>(summaryLevels.map(level => [level, 0]));
  let total = 0;
  for (const report of reports) {
    const time = Date.parse(report.created_at);
    if (report.stop_index < 0 || report.stop_index >= stopIndex) continue;
    if (!(time <= now) || now - time > validity) continue;
    if (!counts.has(report.level)) continue;
    counts.set(report.level, (counts.get(report.level) ?? 0) + 1);
    total += 1;
  }
  return {
    total,
    counts: summaryLevels.map(level => ({
      level,
      count: counts.get(level) ?? 0,
      share: total ? (counts.get(level) ?? 0) / total : 0,
    })),
    windowMinutes: Math.round(validity / 60_000),
  };
}

type SummaryText = {
  title: string;
  unit: (n: number) => string;
  total: (n: number) => string;
  none: string;
  disclaimer: string;
};

const text: Record<Language, SummaryText> = {
  pt: {
    title: "O que dizem os relatos recentes",
    unit: n => `${n} ${n === 1 ? "relato" : "relatos"}`,
    total: n => `${n} ${n === 1 ? "relato" : "relatos"} recentes`,
    none: "Nenhum relato recente para comparar.",
    disclaimer: "Cada relato é anônimo e pode vir da mesma pessoa ou do mesmo autocarro.",
  },
  en: {
    title: "What recent reports say",
    unit: n => `${n} ${n === 1 ? "report" : "reports"}`,
    total: n => `${n} recent ${n === 1 ? "report" : "reports"}`,
    none: "No recent reports to compare.",
    disclaimer: "Each report is anonymous and may come from the same person or the same bus.",
  },
  es: {
    title: "Lo que dicen los avisos recientes",
    unit: n => `${n} ${n === 1 ? "aviso" : "avisos"}`,
    total: n => `${n} ${n === 1 ? "aviso reciente" : "avisos recientes"}`,
    none: "No hay avisos recientes para comparar.",
    disclaimer: "Cada aviso es anónimo y puede venir de la misma persona o del mismo autobús.",
  },
  ca: {
    title: "Què diuen els avisos recents",
    unit: n => `${n} ${n === 1 ? "avís" : "avisos"}`,
    total: n => `${n} ${n === 1 ? "avís recent" : "avisos recents"}`,
    none: "No hi ha avisos recents per comparar.",
    disclaimer: "Cada avís és anònim i pot venir de la mateixa persona o del mateix autobús.",
  },
  "ca-ES-x-mallorca": {
    title: "Què diuen ets avisos recents",
    unit: n => `${n} ${n === 1 ? "avís" : "avisos"}`,
    total: n => `${n} ${n === 1 ? "avís recent" : "avisos recents"}`,
    none: "No hi ha avisos recents per comparar.",
    disclaimer: "Cada avís és anònim i pot venir de sa mateixa persona o des mateix bus.",
  },
};

export function summaryText(language: Language): SummaryText {
  return text[language];
}
