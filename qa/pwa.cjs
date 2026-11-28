const assert = require("node:assert/strict");
const { chromium } = require(process.env.QA_PLAYWRIGHT || "playwright");

const origin = "http://127.0.0.1:19479";

async function checkLanguages(page) {
  const selector = page.locator("select").filter({ hasNot: page.locator('option[value="0"]') });
  const codes = await selector.locator("option").evaluateAll(options => options.map(option => option.value));
  assert.equal(new Set(codes).size, 5, `Language options: ${codes}`);
  const fields = ["label[for=stop]", ".panel h2:first-of-type", "legend", ".submit"];
  const translations = fields.map(() => new Set());
  for (const code of codes) {
    await selector.selectOption(code);
    await page.waitForFunction(lang => document.documentElement.lang === lang, code);
    for (const [i, field] of fields.entries()) {
      const text = (await page.locator(field).first().innerText()).trim();
      assert.ok(text, `${code}: ${field}`);
      translations[i].add(text);
    }
    await page.reload();
    await page.waitForFunction(lang => document.documentElement.lang === lang, code);
    assert.equal(await selector.inputValue(), code);
    console.log(`PASS: ${code}, translated controls and reload persistence`);
  }
  // Related languages may share individual words, but not the entire interface.
  assert.ok(translations.every(texts => texts.size > 1));
  assert.ok(translations.some(texts => texts.size === codes.length));
}

async function checkManifest(page, cdp) {
  const manifestURL = await page.locator('link[rel~="manifest"]').evaluate(link => link.href);
  const response = await page.request.get(manifestURL);
  assert.equal(response.status(), 200);
  const manifest = await response.json();
  assert.ok(manifest.name || manifest.short_name);
  assert.ok(["standalone", "minimal-ui", "fullscreen"].includes(manifest.display));
  const start = new URL(manifest.start_url, manifestURL);
  assert.equal(start.origin, origin);
  for (const size of [192, 512]) {
    const icon = manifest.icons.find(item => item.sizes.split(/\s+/).includes(`${size}x${size}`));
    assert.ok(icon, `${size}px manifest icon`);
    const dimensions = await page.evaluate(async src => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return [image.naturalWidth, image.naturalHeight];
    }, new URL(icon.src, manifestURL).href);
    assert.deepEqual(dimensions, [size, size]);
  }
  const { installabilityErrors } = await cdp.send("Page.getInstallabilityErrors");
  assert.deepEqual(installabilityErrors, []);
  console.log("PASS: manifest, decoded icons (192/512) and Chromium installability criteria");
  return start.href;
}

async function main() {
  const browser = await chromium.launch({ channel: "chromium" });
  try {
    const context = await browser.newContext();
    await context.routeWebSocket("**/*", ws => ws.close());
    await context.route("http://127.0.0.1:19478/**", route => {
      assert.equal(route.request().method(), "GET");
      return route.fulfill({ json: [] });
    });
    const page = await context.newPage();
    await page.goto(origin);
    assert.ok(await page.evaluate(() => isSecureContext));
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await checkLanguages(page);
    const cdp = await context.newCDPSession(page);
    const start = await checkManifest(page, cdp);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    await page.locator('input[type="radio"]').first().check();
    assert.equal(await page.locator(".submit").isEnabled(), true);
    await context.setOffline(true);
    await page.waitForFunction(() => !navigator.onLine && document.querySelector(".submit")?.disabled);
    const offline = await page.goto(start, { waitUntil: "domcontentloaded" });
    assert.ok(offline?.ok() && offline.fromServiceWorker(), "offline navigation served by worker");
    await page.locator("body").waitFor();
    assert.match(await page.locator("body").innerText(), /OcupaTIB/i);
    await context.setOffline(false);
    await page.goto(origin);
    await page.locator('input[type="radio"]').first().check();
    assert.ok(await page.locator(".submit").isEnabled());
    console.log("PASS: secure worker control, offline submission blocked, offline start URL and online recovery");
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
