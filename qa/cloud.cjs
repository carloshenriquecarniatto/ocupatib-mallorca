// One real INSERT. No retries, cleanup writes, credential logging or traces.
const { chromium } = require(process.env.QA_PLAYWRIGHT || "playwright");
const assert = require("node:assert/strict");
const { setTimeout: delay } = require("node:timers/promises");

async function until(predicate, description, timeout = 20000) {
  const end = Date.now() + timeout;
  while (!predicate() && Date.now() < end) await delay(50);
  assert.ok(predicate(), description);
}

async function main() {
  const browser = await chromium.launch();
  let stage = "setup";
  try {
    const [a, b] = await Promise.all([browser.newContext(), browser.newContext()]);
    const [sender, reader] = await Promise.all([a.newPage(), b.newPage()]);
    let subscribed = false;
    let event;
    let started;
    let postCount = 0;
    let postStatus;
    let rows = [];
    reader.on("websocket", socket => {
      if (new URL(socket.url()).protocol !== "wss:") return;
      socket.on("framereceived", ({ payload }) => {
        let frame;
        try { frame = JSON.parse(payload.toString()); } catch { return; }
        const name = Array.isArray(frame) ? frame[3] : frame.event;
        const body = Array.isArray(frame) ? frame[4] : frame.payload;
        if (name === "system" && body?.status === "ok" && body.extension === "postgres_changes") subscribed = true;
        const data = body?.data;
        if (started && name === "postgres_changes" && data?.type === "INSERT" &&
            data.schema === "public" && data.table === "reports" &&
            data.record.stop_index === 1 && data.record.level === "full") event = data.record;
      });
    });
    const reports = request => new URL(request.url()).pathname === "/rest/v1/reports";
    sender.on("request", req => { if (reports(req) && req.method() === "POST") postCount++; });
    sender.on("response", res => {
      if (reports(res) && res.request().method() === "POST") postStatus = res.status();
    });
    reader.on("response", async res => {
      if (!started || !reports(res) || res.request().method() !== "GET" || !res.ok()) return;
      try { rows = await res.json(); } catch { /* Navigation may close the response. */ }
    });
    stage = "cloud read and Realtime subscription (before write)";
    await Promise.all([sender, reader].map(page => page.goto("http://127.0.0.1:19479")));
    for (const page of [sender, reader]) await page.getByText("O trajeto começa aqui.", { exact: false }).waitFor();
    await reader.getByLabel("A sua parada").selectOption("2");
    await sender.getByLabel("A sua parada").selectOption("1");
    await sender.getByRole("radio", { name: "Lotado" }).check();
    await until(() => subscribed, "No postgres_changes subscription confirmation");
    stage = "single cloud POST and reader observation";
    started = Date.now();
    await sender.getByRole("button", { name: "Enviar relato" }).click();
    await sender.getByText("Relato enviado para Binissalem.").waitFor();
    await until(() => event && rows.some(row => row.id === event.id), "Reader did not observe the inserted row via both WebSocket and REST");
    await reader.locator(".badge").filter({ hasText: "Lotado" }).waitFor();
    const time = reader.locator("time");
    assert.match(await time.locator("..").innerText(), /Binissalem/);
    const row = rows.find(item => item.id === event.id);
    assert.equal(Date.parse(await time.getAttribute("datetime")), Date.parse(row.created_at));
    assert.equal(postCount, 1);
    assert.equal(postStatus, 201);
    console.log(JSON.stringify({ result: "PASS", postCount, postStatus, stop: "Binissalem", reader: "Consell",
      level: event.level, id: event.id, created_at: row.created_at, elapsedMs: Date.now() - started,
      evidence: "Reader received postgres_changes INSERT over WSS, fetched same UUID, rendered same timestamp without reload." }, null, 2));
  } catch (err) {
    console.error(`FAIL: ${stage}: ${err.name}`); // Playwright errors can include URLs with keys.
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
main();
