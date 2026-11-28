"use client";

import { useMemo } from "react";
import type { Language } from "../lib/i18n";
import { formatTime, metroToUib, nextToPalma, type Upcoming } from "../lib/timetable";

type StopKey = "inca" | "binissalem" | "consell";

type Copy = {
  title: string; scheduled: string; away: (n: number) => string;
  now: string; metro: string; rail: string; connection: string;
  total: (time: string) => string; none: string; source: string;
};

const copy: Record<Language, Copy> = {
  pt: {
    title: "Próximas partidas para Palma",
    scheduled: "Horário programado", away: n => `em ${n} min`, now: "agora",
    metro: "Metro", rail: "Trem", connection: "Ligação para a UIB",
    total: t => `chegada à UIB às ${t}`, none: "Sem partidas programadas nas próximas 3 horas.",
    source: "Horários oficiais TIB/CTM. Não incluem atrasos nem trânsito.",
  },
  en: {
    title: "Next departures to Palma",
    scheduled: "Scheduled", away: n => `in ${n} min`, now: "now",
    metro: "Metro", rail: "Train", connection: "Connection to the UIB",
    total: n => `UIB arrival at ${n}`, none: "No scheduled departures in the next 3 hours.",
    source: "Official TIB/CTM timetable. Delays and traffic are not included.",
  },
  es: {
    title: "Próximas salidas a Palma",
    scheduled: "Horario programado", away: n => `en ${n} min`, now: "ahora",
    metro: "Metro", rail: "Tren", connection: "Enlace a la UIB",
    total: n => `llegada a la UIB a las ${n}`, none: "No hay salidas programadas en las próximas 3 horas.",
    source: "Horarios oficiales TIB/CTM. No incluyen retrasos ni tráfico.",
  },
  ca: {
    title: "Properes sortides a Palma",
    scheduled: "Horari programat", away: n => `d’aquí a ${n} min`, now: "ara",
    metro: "Metro", rail: "Tren", connection: "Enllaç a la UIB",
    total: n => `arribada a la UIB a les ${n}`, none: "No hi ha sortides programades a les properes 3 hores.",
    source: "Horaris oficials TIB/CTM. No inclouen retards ni trànsit.",
  },
  "ca-ES-x-mallorca": {
    title: "Properes sortides cap a Palma",
    scheduled: "Horari programat", away: n => `d’aquí a ${n} min`, now: "ara",
    metro: "Metro", rail: "Tren", connection: "Enllaç cap a sa UIB",
    total: n => `arribada a sa UIB a les ${n}`, none: "No hi ha sortides programades a ses properes 3 hores.",
    source: "Horaris oficials TIB/CTM. No inclouen retards ni trànsit.",
  },
};

export default function TravelOptions({ language, stop, now }: {
  language: Language; stop: StopKey; now: number;
}) {
  const text = copy[language];
  const trips = useMemo(() => nextToPalma(stop, now, 3), [stop, now]);
  const first = trips[0];
  const metros = useMemo(
    () => (first ? metroToUib(first.arr, now, 1) : []),
    [first, now],
  );

  return (
    <section className="panel" aria-labelledby="travel-title">
      <h2 id="travel-title">{text.title}</h2>
      <p className="note">{text.scheduled} · {text.source}</p>
      {trips.length === 0 ? <p>{text.none}</p> : (
        <ul className="departures">
          {trips.map(trip => (
            <li key={`${trip.line}-${trip.dep}`}>
              <span className={`mode ${trip.mode}`}>{trip.mode === "metro" ? text.metro : text.rail}</span>
              <strong>{trip.line}</strong>
              <time>{formatTime(trip.dep)}</time>
              <span className="away">{trip.minutesAway === 0 ? text.now : text.away(trip.minutesAway)}</span>
            </li>
          ))}
        </ul>
      )}
      {first && metros[0] && (
        <p className="connection">
          {text.connection}: <strong>{formatTime(metros[0].dep)}</strong>{" "}
          {text.total(formatTime(metros[0].arr))}
        </p>
      )}
    </section>
  );
}
