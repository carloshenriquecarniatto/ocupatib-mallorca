// Only the installed app's entry page gets a fallback. No request or response
// is written to Cache Storage, including HTML and Next.js client bundles.
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || request.mode !== "navigate") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname !== "/") return;

  event.respondWith(fetch(request, { cache: "no-store" }).catch(offlinePage));
});

function offlinePage() {
  return new Response(`<!doctype html>
<html lang="pt"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#172c30"><title>OcupaTIB Mallorca</title>
</head><body><main>
<header><strong>OcupaTIB Mallorca</strong> · Inca → UIB</header>
<h1>Sem ligação</h1><p>Ligue-se à internet para consultar ou enviar relatos de ocupação.</p>
<a href="/">Tentar novamente</a>
</main><script>
const messages = {
  pt: ["Sem ligação", "Ligue-se à internet para consultar ou enviar relatos de ocupação.", "Tentar novamente"],
  ca: ["Sense connexió", "Connecta’t a internet per consultar o enviar avisos d’ocupació.", "Torna-ho a provar"],
  es: ["Sin conexión", "Conéctate a internet para consultar o enviar avisos de ocupación.", "Volver a intentar"],
  en: ["You’re offline", "Connect to the internet to view or send crowding reports.", "Try again"],
  "ca-ES-x-mallorca": ["No hi ha connexió", "Connecta’t a internet per consultar o enviar avisos de s’ocupació des bus.", "Torna-ho a provar"]
};
let saved;
// Same preference and language negotiation as lib/i18n.ts, without loading the app bundle.
try { saved = localStorage.getItem("ocupatib.language"); } catch {}
const lang = [saved, ...navigator.languages].map(value => {
  const tag = value?.toLowerCase();
  if (tag === "ca-es-x-mallorqui" || tag === "ca-x-mallorqui") return "ca-ES-x-mallorqui";
  return tag?.split("-")[0];
})
  .find(value => Object.hasOwn(messages, value)) || "pt";
document.documentElement.lang = lang;
const [heading, detail, retry] = messages[lang];
document.title = heading + " · OcupaTIB Mallorca";
document.querySelector("h1").textContent = heading;
document.querySelector("p").textContent = detail;
document.querySelector("a").textContent = retry;
</script></body></html>`, {
    status: 503,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}
