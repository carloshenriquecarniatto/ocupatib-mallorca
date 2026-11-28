"use client";

import { useEffect, useRef, useState } from "react";
import {
  stops, readReports, submitReport, subscribeReports, type Level, type Report,
} from "../lib/reports";
import ReportSummary from "./report-summary";
import TravelOptions from "./travel-options";
import {
  detectLanguage, isLanguage, languages, localTime, messages, noRecentReports,
  preferenceKey, type Language,
} from "../lib/i18n";

const validityMinutes = 15;
const validity = validityMinutes * 60_000;
const stopKeys = ["inca", "binissalem", "consell"] as const;

export default function Page() {
  const [language, setLanguage] = useState<Language>("pt");
  const text = messages[language];
  const [stopIndex, setStopIndex] = useState(0);
  const [reports, setReports] = useState<Report[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "offline" | "error">("loading");
  const [now, setNow] = useState(0);
  const [level, setLevel] = useState<Level | null>(null);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<null | { stop: string } | "error">(null);
  const locked = useRef(false);
  const refresh = useRef<() => void>(() => {});

  useEffect(() => {
    let preferred = detectLanguage(navigator.languages?.length ? navigator.languages : [navigator.language]);
    try {
      const saved = localStorage.getItem(preferenceKey);
      if (isLanguage(saved)) preferred = saved;
    } catch { /* Browser storage may be unavailable. */ }
    setLanguage(preferred);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.querySelector('meta[name="description"]')?.setAttribute("content", text.description);
  }, [language, text.description]);

  function chooseLanguage(value: string) {
    if (!isLanguage(value)) return;
    setLanguage(value);
    try {
      localStorage.setItem(preferenceKey, value);
    } catch { /* The selection still applies to this page. */ }
  }

  useEffect(() => {
    let version = 0;
    async function load() {
      const request = ++version;
      setNow(Date.now());
      if (!navigator.onLine) {
        setStatus("offline");
        return;
      }
      try {
        const result = await readReports();
        if (request !== version) return;
        setReports(result);
        setNow(Date.now());
        setStatus("ready");
      } catch {
        if (request === version) setStatus(navigator.onLine ? "error" : "offline");
      }
    }
    refresh.current = load;
    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = subscribeReports(load);
    } catch {
      // A leitura periódica mantém o painel atualizado sem a subscrição.
    }
    void load();
    const timer = window.setInterval(load, 30_000);
    window.addEventListener("online", load);
    window.addEventListener("offline", load);
    window.addEventListener("focus", load);
    return () => {
      ++version;
      refresh.current = () => {};
      window.clearInterval(timer);
      window.removeEventListener("online", load);
      window.removeEventListener("offline", load);
      window.removeEventListener("focus", load);
      unsubscribe?.();
    };
  }, []);

  let latest: Report | undefined;
  let latestTime = -Infinity;
  for (const report of reports) {
    const time = Date.parse(report.created_at);
    if (report.stop_index >= 0 && report.stop_index < stopIndex &&
        time <= now && now - time <= validity && time > latestTime) {
      latest = report;
      latestTime = time;
    }
  }
  useEffect(() => {
    if (!Number.isFinite(latestTime)) return;
    const delay = Math.max(0, latestTime + validity + 1 - Date.now());
    const timer = window.setTimeout(() => setNow(Date.now()), delay);
    return () => window.clearTimeout(timer);
  }, [latestTime]);

  async function send() {
    if (!level || locked.current || !stops[stopIndex]) return;
    locked.current = true;
    setSending(true);
    setMessage(null);
    try {
      await submitReport(stopIndex, level);
      setMessage({ stop: stops[stopIndex] });
      setLevel(null);
      refresh.current();
    } catch {
      setMessage("error");
    } finally {
      locked.current = false;
      setSending(false);
    }
  }

  const stopKey = stopKeys[stopIndex];

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand"><span className="mark" aria-hidden="true">◎</span>
          <strong>OcupaTIB</strong><span>Mallorca</span></div>
        <label className="language">
          <span className="visually-hidden">{text.language}</span>
          <select aria-label={text.language} value={language}
            onChange={event => chooseLanguage(event.target.value)}>
            {Object.entries(languages).map(([tag, name]) =>
              <option key={tag} value={tag}>{name}</option>)}
          </select>
        </label>
      </header>

      <main>
        <section className="route">
          <p className="eyebrow">{text.route}</p>
          <h1 aria-label={text.direction}>Inca <span>→</span> UIB</h1>
          <label htmlFor="stop">{text.stop}</label>
          <select id="stop" value={stopIndex} disabled={sending} onChange={event => {
            setStopIndex(Number(event.target.value));
            setLevel(null);
            setMessage(null);
            setNow(Date.now());
          }}>
            {stops.map((stop, index) => <option key={index} value={index}>{stop}</option>)}
          </select>
        </section>

        <section className="panel" id="lotacao" aria-labelledby="latest-title">
          <p className="eyebrow">{text.before}</p>
          <h2 id="latest-title">{text.latest}</h2>
          <div role="status">
            {status === "offline" ? <p>{text.offline}</p>
              : status === "error" ? <p>{text.readError}</p>
              : status === "loading" ? <p>{text.loading}</p>
              : latest ? <>
                <strong className={`badge ${latest.level}`}>{text.levels[latest.level]}</strong>
                <p>{stops[latest.stop_index]} · <time dateTime={latest.created_at}>{localTime(language, latestTime)}</time> ({text.localTime})</p>
              </> : <p>{stopIndex === 0 ? text.first : noRecentReports(language, validityMinutes)}</p>}
          </div>
          {status === "error" && <button onClick={() => refresh.current()}>{text.retry}</button>}
        </section>

        <ReportSummary language={language} reports={reports} stopIndex={stopIndex}
          now={now} validity={validity} loading={status === "loading"} />

        {stopKey && <TravelOptions language={language} stop={stopKey} now={now} />}

        <section className="panel" id="relatar" aria-labelledby="report-title">
          <h2 id="report-title">{text.question}</h2>
          <p>{text.recordAt} <strong>{stops[stopIndex]}</strong>.</p>
          <fieldset disabled={sending || status === "offline"}>
            <legend>{text.observed}</legend>
            {(Object.keys(text.levels) as Level[]).map(value =>
              <label className="choice" key={value}>
                <input type="radio" name="level" checked={level === value} onChange={() => {
                  setLevel(value);
                  setMessage(null);
                }} /> {text.levels[value]}
              </label>
            )}
          </fieldset>
          <button className="submit" disabled={!level || sending || status === "offline"} onClick={send}>
            {sending ? text.sending : text.send}
          </button>
          <div role="status">{message && <p>{message === "error" ? text.sendError : text.sent(message.stop)}</p>}</div>
        </section>
      </main>

      <nav className="tabbar" aria-label={text.route}>
        <a href="#lotacao"><span aria-hidden="true">◉</span>{text.latest}</a>
        <a href="#relatar"><span aria-hidden="true">＋</span>{text.send}</a>
        <a href="#travel-title"><span aria-hidden="true">↗</span>{text.before}</a>
      </nav>
    </div>
  );
}
