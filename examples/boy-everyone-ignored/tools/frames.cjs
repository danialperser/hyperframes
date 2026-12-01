// Render chosen times of the 3D engine (no overlays) into a contact sheet, and report ms per frame.
// usage: node tools/frames.cjs out.jpg 0.5,2,4 [cols]
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript" };
(async () => {
  const [out, times, cols = "4"] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on(
    "console",
    (m) =>
      /error|warn/i.test(m.type()) &&
      !/GPU stall|KHR_parallel/.test(m.text()) &&
      console.log("console:", m.text()),
  );
  p.on("pageerror", (e) => console.log("pageerror:", e.message));
  await p.route("http://local.test/**", (route) => {
    let file = path.join(ROOT, decodeURIComponent(new URL(route.request().url()).pathname));
    if (!fs.existsSync(file))
      file = file.replace(path.join(ROOT, "tools") + path.sep, ROOT + path.sep);
    if (!file.startsWith(ROOT) || !fs.existsSync(file))
      return route.fulfill({ status: 404, body: "" });
    route.fulfill({
      status: 200,
      body: fs.readFileSync(file),
      contentType: TYPES[path.extname(file)] || "application/octet-stream",
    });
  });
  const t0 = Date.now();
  await p.goto("http://local.test/tools/preview.html");
  await p.waitForFunction("window.done", null, { timeout: 600000 });
  console.log("setup ms", Date.now() - t0);
  const ts = times.split(",").map(Number);
  const shots = [];
  for (const t of ts) {
    const ms = await p.evaluate((t) => {
      const a = performance.now();
      window.renderAt(t);
      const gl = document.getElementById("gl").getContext("webgl2");
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      return performance.now() - a;
    }, t);
    const f = path.join(path.dirname(out), `f_${t}.png`);
    await p.screenshot({ path: f });
    shots.push(f);
    console.log("t", t, "ms", Math.round(ms));
  }
  await b.close();
  const { execFileSync } = require("child_process");
  const c = +cols;
  const py = `
from PIL import Image, ImageDraw
import sys
fs=${JSON.stringify(shots)}; ts=${JSON.stringify(ts)}; c=${c}
W,H=270,480
rows=(len(fs)+c-1)//c
o=Image.new('RGB',(W*c,H*rows),'black')
for i,f in enumerate(fs):
  im=Image.open(f).convert('RGB').resize((W,H)); d=ImageDraw.Draw(im); d.rectangle((0,0,60,18),fill='black'); d.text((3,3),str(ts[i]),fill='white')
  o.paste(im,((i%c)*W,(i//c)*H))
o.save(${JSON.stringify(out)}, quality=88)
`;
  execFileSync("python3", ["-c", py]);
})();
