// Dev preview without a server: serves project files through Playwright request routing.
// usage: node tools/shot.cjs <page relative to project> <out.png> [w h]
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..");
const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".hdr": "application/octet-stream",
  ".json": "application/json",
};
(async () => {
  const [page, out, w, h] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +(w || 1600), height: +(h || 900) } });
  p.on("console", (m) => console.log("console:", m.text()));
  p.on("pageerror", (e) => console.log("pageerror:", e.message));
  await p.route("http://local.test/**", (route) => {
    const rel = decodeURIComponent(new URL(route.request().url()).pathname);
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file))
      return route.fulfill({ status: 404, body: "" });
    route.fulfill({
      status: 200,
      body: fs.readFileSync(file),
      contentType: TYPES[path.extname(file)] || "application/octet-stream",
    });
  });
  await p.goto("http://local.test/" + page);
  await p.waitForFunction("window.done", null, { timeout: 180000 });
  await p.screenshot({ path: out });
  await b.close();
})();
