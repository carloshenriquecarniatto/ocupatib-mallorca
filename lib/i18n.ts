import type { Level } from "./reports";

export const languages = {
  pt: "Português",
  en: "English",
  es: "Español",
  ca: "Català",
  "ca-ES-x-mallorca": "Mallorquí",
} as const;
export type Language = keyof typeof languages;
export const preferenceKey = "ocupatib.language";

export function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(languages, value);
}

export function detectLanguage(preferences: readonly string[]): Language {
  for (const preference of preferences) {
    const tag = preference.toLowerCase();
    if (tag === "ca-es-x-mallorca" || tag === "ca-x-mallorca") return "ca-ES-x-mallorca";
    const base = tag.split("-")[0];
    if (isLanguage(base)) return base;
  }
  return "pt";
}

type Messages = {
  language: string; description: string; route: string; direction: string; stop: string;
  before: string; latest: string; offline: string; readError: string; loading: string;
  localTime: string; first: string; empty: { one: string; other: string }; retry: string;
  question: string; recordAt: string; observed: string; levels: Record<Level, string>;
  send: string; sending: string; sent: (stop: string) => string; sendError: string;
};

export const messages: Record<Language, Messages> = {
  pt: {
    language: "Idioma", description: "Painel demonstrativo de relatos de ocupação no trajeto de Inca à UIB.",
    route: "Rota piloto · Demonstração", direction: "De Inca à UIB", stop: "A sua parada",
    before: "Antes da sua parada", latest: "Último relato",
    offline: "Sem ligação à internet. A leitura será retomada quando a ligação voltar.",
    readError: "Não foi possível consultar os relatos.", loading: "A consultar os relatos…",
    localTime: "hora local", first: "O trajeto começa aqui. Não há paradas anteriores.",
    empty: { one: "Nenhum relato nas paradas anteriores no último minuto.", other: "Nenhum relato nas paradas anteriores nos últimos {n} minutos." },
    retry: "Tentar novamente", question: "Como está o ônibus?", recordAt: "Registre a ocupação em",
    observed: "Ocupação observada", levels: { available: "Com lugares", busy: "Quase cheio", full: "Lotado" },
    send: "Enviar relato", sending: "A enviar…", sent: stop => `Relato enviado para ${stop}.`,
    sendError: "Não foi possível confirmar o envio do relato.",
  },
  en: {
    language: "Language", description: "Demo dashboard showing bus crowding reports on the route from Inca to UIB.",
    route: "Pilot route · Demo", direction: "Inca to UIB", stop: "Your stop",
    before: "Before your stop", latest: "Latest report",
    offline: "No internet connection. Reports will update when you’re back online.",
    readError: "Couldn’t load the reports.", loading: "Loading reports…",
    localTime: "local time", first: "The route starts here. There are no earlier stops.",
    empty: { one: "No reports from earlier stops in the last minute.", other: "No reports from earlier stops in the last {n} minutes." },
    retry: "Try again", question: "How crowded is the bus?", recordAt: "Report how crowded the bus is at",
    observed: "Observed crowding", levels: { available: "Seats available", busy: "Almost full", full: "Full" },
    send: "Send report", sending: "Sending…", sent: stop => `Report sent for ${stop}.`,
    sendError: "Couldn’t confirm that your report was sent.",
  },
  es: {
    language: "Idioma", description: "Panel de demostración con avisos de ocupación en el trayecto de Inca a la UIB.",
    route: "Ruta piloto · Demostración", direction: "De Inca a la UIB", stop: "Tu parada",
    before: "Antes de tu parada", latest: "Último aviso",
    offline: "Sin conexión a internet. Los avisos se actualizarán cuando vuelva la conexión.",
    readError: "No se han podido consultar los avisos.", loading: "Consultando los avisos…",
    localTime: "hora local", first: "El recorrido empieza aquí. No hay paradas anteriores.",
    empty: { one: "No hay avisos de las paradas anteriores en el último minuto.", other: "No hay avisos de las paradas anteriores en los últimos {n} minutos." },
    retry: "Volver a intentarlo", question: "¿Cómo de lleno va el autobús?", recordAt: "Indica la ocupación en",
    observed: "Ocupación observada", levels: { available: "Hay asientos libres", busy: "Casi lleno", full: "Lleno" },
    send: "Enviar aviso", sending: "Enviando…", sent: stop => `Aviso enviado para la parada de ${stop}.`,
    sendError: "No se ha podido confirmar el envío del aviso.",
  },
  ca: {
    language: "Idioma", description: "Tauler de demostració amb avisos d’ocupació en el trajecte d’Inca a la UIB.",
    route: "Ruta pilot · Demostració", direction: "D’Inca a la UIB", stop: "La teva parada",
    before: "Abans de la teva parada", latest: "Últim avís",
    offline: "Sense connexió a internet. Els avisos s’actualitzaran quan torni la connexió.",
    readError: "No s’han pogut consultar els avisos.", loading: "S’estan consultant els avisos…",
    localTime: "hora local", first: "El trajecte comença aquí. No hi ha parades anteriors.",
    empty: { one: "No hi ha avisos de les parades anteriors durant l’últim minut.", other: "No hi ha avisos de les parades anteriors durant els últims {n} minuts." },
    retry: "Torna-ho a provar", question: "Com va de ple l’autobús?", recordAt: "Indica l’ocupació a",
    observed: "Ocupació observada", levels: { available: "Hi ha seients lliures", busy: "Gairebé ple", full: "Ple" },
    send: "Envia l’avís", sending: "S’està enviant…", sent: stop => `S’ha enviat l’avís per a ${stop}.`,
    sendError: "No s’ha pogut confirmar l’enviament de l’avís.",
  },
  "ca-ES-x-mallorca": {
    language: "Idioma", description: "Tauler de demostració amb avisos d’ocupació en es trajecte d’Inca a la UIB.",
    route: "Ruta pilot · Demostració", direction: "D’Inca a la UIB", stop: "Sa teva aturada",
    before: "Abans de sa teva aturada", latest: "Darrer avís",
    offline: "No hi ha connexió a internet. Ets avisos s’actualitzaran quan torni sa connexió.",
    readError: "No s’han pogut consultar ets avisos.", loading: "Se consulten ets avisos…",
    localTime: "hora local", first: "Es trajecte comença aquí. No hi ha aturades anteriors.",
    empty: { one: "No hi ha avisos de ses aturades anteriors durant es darrer minut.", other: "No hi ha avisos de ses aturades anteriors durant es darrers {n} minuts." },
    retry: "Torna-ho a provar", question: "Com va de ple es bus?", recordAt: "Indica s’ocupació a",
    observed: "Ocupació observada", levels: { available: "Hi ha seients lliures", busy: "Quasi ple", full: "Ple" },
    send: "Envia s’avís", sending: "S’envia…", sent: stop => `S’ha enviat s’avís per a ${stop}.`,
    sendError: "No s’ha pogut confirmar s’enviament de s’avís.",
  },
};

export function noRecentReports(language: Language, minutes: number): string {
  const forms = messages[language].empty;
  const template = minutes === 1 ? forms.one : forms.other;
  return template.replace("{n}", new Intl.NumberFormat(language).format(minutes));
}

export function localTime(language: Language, timestamp: number): string {
  return new Intl.DateTimeFormat(language, {
    hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid",
  }).format(timestamp);
}
