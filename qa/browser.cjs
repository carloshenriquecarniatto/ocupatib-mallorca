const { chromium } = require(process.env.QA_PLAYWRIGHT || "playwright");
const assert = require("node:assert/strict");

async function main() {
  const browser = await chromium.launch();
  try {
    const origin = "http://127.0.0.1:19479";
    async function open() {
      const context = await browser.newContext({ serviceWorkers: "block" });
      // No Realtime server is available. Exercise the actual periodic read instead.
      await context.routeWebSocket("**/*", ws => ws.close());
      await context.route("**/*", async route => {
        const req = route.request();
        const url = new URL(req.url());
        if (url.origin === origin) return route.continue();
        if (url.origin !== "http://127.0.0.1:19478" || url.pathname !== "/rest/v1/reports") {
          return route.abort();
        }
        // Stand in only for the Supabase gateway. PostgREST binds its real anon role.
        const response = await context.request.fetch(process.env.QA_REST_URL + "/reports" + url.search, {
          method: req.method(), data: req.postData() || undefined,
          headers: { "Content-Type": "application/json" },
        });
        await route.fulfill({ response });
      });
      const page = await context.newPage();
      await page.goto(origin);
      await page.getByText("O trajeto começa aqui.", { exact: false }).waitFor();
      return page;
    }
    const [sender, reader] = await Promise.all([open(), open()]);
    await reader.getByLabel("A sua parada").selectOption("2");
    await reader.locator(".badge").filter({ hasText: "Com lugares" }).waitFor();
    await sender.getByLabel("A sua parada").selectOption("1");
    await sender.getByRole("radio", { name: "Lotado" }).check();
    await sender.getByRole("button", { name: "Enviar relato" }).click();
    await sender.getByText("Relato enviado para Binissalem.").waitFor();
    await reader.locator(".badge").filter({ hasText: "Lotado" }).waitFor({ timeout: 40000 });
    assert.match(await reader.locator("time").locator("..").innerText(), /Binissalem/);
    await reader.getByLabel("A sua parada").selectOption("1");
    await reader.locator(".badge").filter({ hasText: "Com lugares" }).waitFor();
    await reader.context().setOffline(true);
    await reader.getByText("Sem ligação à internet.", { exact: false }).waitFor();
    assert.equal(await reader.getByRole("radio").first().isDisabled(), true);
    await reader.context().setOffline(false);
    await reader.locator(".badge").waitFor();
    // Only the reader's clock is advanced. The report timestamps came from Postgres.
    await reader.clock.install();
    await reader.getByLabel("A sua parada").selectOption("2");
    await reader.locator(".badge").filter({ hasText: "Lotado" }).waitFor();
    await reader.clock.fastForward(16 * 60_000);
    await reader.getByText("Nenhum relato nas paradas anteriores", { exact: false }).waitFor();
    console.log("PASS: two isolated Chromium contexts, submission, polling without reload, upstream stop filter, offline/recovery, 15-minute expiry.");
  } finally {
    await browser.close();
  }
}
main().catch(err => { console.error(err); process.exitCode = 1; });
