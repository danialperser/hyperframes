// Top-down blocking map for given times: characters (dot + facing), camera + horizontal view cone, limo.
// usage: node tools/map.cjs out.png 11.2,17.9
const { chromium } = require("playwright");
const fs = require("fs"),
  path = require("path");
const ROOT = path.resolve(__dirname, "..");
(async () => {
  const [out, times] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.route("http://local.test/**", (route) => {
    let file = path.join(ROOT, decodeURIComponent(new URL(route.request().url()).pathname));
    if (!fs.existsSync(file))
      file = file.replace(path.join(ROOT, "tools") + path.sep, ROOT + path.sep);
    if (!fs.existsSync(file)) return route.fulfill({ status: 404, body: "" });
    route.fulfill({
      status: 200,
      body: fs.readFileSync(file),
      contentType: file.endsWith(".js")
        ? "text/javascript"
        : file.endsWith(".html")
          ? "text/html"
          : "application/octet-stream",
    });
  });
  await p.goto("http://local.test/tools/preview.html");
  await p.waitForFunction("window.done", null, { timeout: 600000 });
  const data = [];
  for (const t of times.split(",").map(Number))
    data.push({ t, ...(await p.evaluate((t) => window.renderAt.debug(t), t)) });
  await b.close();
  fs.writeFileSync(out + ".json", JSON.stringify(data));
  require("child_process").execFileSync("python3", [
    path.join(__dirname, "map.py"),
    out + ".json",
    out,
  ]);
})();
