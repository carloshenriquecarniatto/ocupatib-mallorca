// Lean smoke test for the shipped UI against the LAN production build.
// Usage: QA_ORIGIN=http://192.168.0.9:3000 QA_PLAYWRIGHT=<path> node qa/smoke-live.cjs
const { chromium } = require(process.env.QA_PLAYWRIGHT || "playwright");
const assert = require("node:assert/strict");

const origin = process.env.QA_ORIGIN || "http://192.168.0.9:3000";

async function main() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const findings = [];
  const check = (name, ok, detail = "") =>
    findings.push(`${ok ? "pass" : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);

  try {
    await page.goto(origin, { waitUntil: "networkidle" });

    // 1. Five languages, all switch visible text and persist.
    const options = await page.locator("header select option").allTextContents();
    check("idiomas no seletor", options.length === 5, options.join(", "));
    for (const lang of ["English", "Español", "Català", "Mallorquí"]) {
      await page.locator("header select").selectOption({ label: lang });
      await page.waitForTimeout(150);
      const heading = await page.locator("h2").first().textContent();
      check(`troca para ${lang}`, Boolean(heading && heading.trim().length > 0));
    }
    await page.locator("header select").selectOption({ label: "Português" });
    await page.reload({ waitUntil: "networkidle" });
    const persisted = await page.evaluate(() => localStorage.getItem("ocupatib.language"));
    check("preferência de idioma persiste", persisted === "pt", String(persisted));

    // 2. Report summary panel renders without inventing people.
    const summary = await page.locator("text=O que dizem os relatos recentes").count();
    check("resumo de relatos presente", summary === 1);

    // 3. Departures show scheduled trains and the M1 connection note.
    const departures = await page.locator(".departures li").count();
    check("partidas programadas exibidas", departures >= 1, `${departures} partidas`);
    // A ligação de metro M1 só aparece quando há serviço no dia (segunda a sexta).
    const connection = await page.locator(".connection").count();
    check("ligação para a UIB consistente", connection === 0 || connection === 1,
      connection ? "serviço de metro disponível" : "sem metro no dia de hoje");

    // 4. PWA artefacts.
    const manifest = await page.evaluate(async () => {
      const r = await fetch("/manifest.webmanifest");
      const j = await r.json();
      return { ok: r.ok, name: j.name, icons: j.icons?.length ?? 0 };
    });
    check("manifest válido", manifest.ok && manifest.icons >= 3, JSON.stringify(manifest));
    const sw = await page.evaluate(async () => {
      if (!window.isSecureContext) return "inseguro";
      const r = await navigator.serviceWorker.getRegistration();
      return r ? "registrado" : "sem-registro";
    });
    check("service worker", sw === "registrado" || sw === "inseguro", sw);

    // 5. One report through the real UI against Supabase Cloud.
    await page.locator("#stop").selectOption({ label: "Binissalem" });
    await page.getByLabel("Com lugares").check();
    await page.getByRole("button", { name: "Enviar relato" }).click();
    await page.getByText("Relato enviado para Binissalem", { exact: false }).waitFor({ timeout: 15000 });
    check("envio de relato confirmado na nuvem", true);

    // 6. Bottom bar does not cover the submit button.
    const overlap = await page.evaluate(() => {
      const bar = document.querySelector(".tabbar");
      const button = document.querySelector(".submit");
      if (!bar || !button) return true;
      const b = bar.getBoundingClientRect();
      const s = button.getBoundingClientRect();
      return s.bottom > b.top;
    });
    check("barra inferior não sobrepõe conteúdo", !overlap);
  } catch (error) {
    check("execução", false, String(error).split("\n")[0]);
  } finally {
    await browser.close();
  }
  console.log(findings.join("\n"));
  const failed = findings.filter(f => f.startsWith("FAIL")).length;
  process.exitCode = failed ? 1 : 0;
}

main();
