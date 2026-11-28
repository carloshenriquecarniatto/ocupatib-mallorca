"use client";

import { messages, type Language } from "../lib/i18n";
import { summarizeReports, summaryText, type ReportSummary } from "../lib/report-summary";
import type { Report } from "../lib/reports";

type Props = {
  language: Language;
  reports: readonly Report[];
  stopIndex: number;
  now: number;
  validity: number;
  loading: boolean;
};

export function buildSummary(reports: readonly Report[], stopIndex: number, now: number, validity: number): ReportSummary {
  return summarizeReports(reports, stopIndex, now, validity);
}

export default function ReportSummaryView({ language, reports, stopIndex, now, validity, loading }: Props) {
  const summary = buildSummary(reports, stopIndex, now, validity);
  const text = summaryText(language);
  const levels = messages[language].levels;
  const percent = new Intl.NumberFormat(language, { style: "percent", maximumFractionDigits: 0 });

  return (
    <section className="panel" aria-labelledby="summary-title">
      <h2 id="summary-title">{text.title}</h2>
      {loading ? <p>{messages[language].loading}</p> : summary.total === 0 ? <p>{text.none}</p> : (
        <>
          <p className="summary-total">{text.total(summary.total)}</p>
          <ul className="summary-list">
            {summary.counts.map(({ level, count, share }) => (
              <li key={level}>
                <span className={`badge ${level}`}>{levels[level]}</span>
                <span className="summary-count">{text.unit(count)}</span>
                <span className="summary-share">{percent.format(share)}</span>
                <span className="summary-bar" aria-hidden="true">
                  <span className={level} style={{ width: `${share * 100}%` }} />
                </span>
              </li>
            ))}
          </ul>
          <p className="note">{text.disclaimer}</p>
        </>
      )}
    </section>
  );
}
