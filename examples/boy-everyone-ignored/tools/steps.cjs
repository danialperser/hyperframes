// Dump footstep events from the motion engine: tools/steps.json
const { chromium } = require("playwright");
const fs = require("fs"),
  path = require("path");
const ROOT = path.resolve(__dirname, "..");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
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
  fs.writeFileSync(
    path.join(__dirname, "steps.json"),
    JSON.stringify(await p.evaluate(() => window.renderAt.steps())),
  );
  await b.close();
})();
