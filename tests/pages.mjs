// Run after npm run build. Serve only the files GitHub Pages will publish.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const types = {
  woff2: "font/woff2",
  html: "text/html",
  js: "application/javascript",
  css: "text/css",
};
const server = createServer(async (req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  if (!path.startsWith("/Prevale/")) return res.writeHead(404).end();
  const file = path.slice("/Prevale/".length) || "index.html";
  if (!/^(index\.html|assets\/[\w.-]+)$/.test(file))
    return res.writeHead(404).end();
  try {
    const contents = await readFile("dist/" + file);
    res.writeHead(200, { "Content-Type": types[file.split(".").pop()] });
    res.end(contents);
  } catch {
    res.writeHead(404).end();
  }
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const url = "http://127.0.0.1:" + server.address().port + "/Prevale/";
let browser;
try {
  browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage();
  const failures = [],
    assets = [];
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("requestfailed", (request) => failures.push(request.url()));
  page.on("response", (response) => {
    if (response.status() >= 400) failures.push(response.url());
    if (response.url().includes("/assets/")) assets.push(response.url());
  });
  const click = (id) => page.locator('[data-id="' + id + '"]').click();
  const readSave = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("kingdom.world.1")));

  await page.goto(url);
  await click("worlds");
  await click("new:1");
  await click("create:standard");
  await page.waitForFunction(() => !!localStorage.getItem("kingdom.world.1"));
  const saved = await readSave();
  await page.reload();
  await click("worlds");
  await click("load:1");
  await click("book");
  assert.ok(await page.locator(".development").isVisible());
  assert.equal((await readSave()).seed, saved.seed);

  const other = await browser.newPage();
  await other.goto(url);
  await other.locator('[data-id="worlds"]').click();
  await other.locator('[data-id="new:1"]').waitFor();
  assert.equal(
    await other.evaluate(() => localStorage.getItem("kingdom.world.1")),
    null,
  );
  assert.ok(assets.some((asset) => asset.endsWith(".js")));
  assert.ok(assets.some((asset) => asset.endsWith(".css")));
  assert.ok(assets.every((asset) => asset.startsWith(url + "assets/")));
  assert.deepEqual(failures, []);
  console.log(
    "Production assets, save reload and independent browser contexts passed.",
  );
} finally {
  await browser?.close();
  server.close();
}
