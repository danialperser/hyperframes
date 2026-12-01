// Procedural, seeded canvas textures (no downloaded images, no Math.random).
import * as THREE from "three";

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvas(w, h = w) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

export function toTex(c, { repeat = [1, 1], srgb = true, aniso = 4 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = aniso;
  return t;
}

const hex = (c) => "#" + new THREE.Color(c).getHexString();
export function shade(c, k) {
  const col = new THREE.Color(c);
  const hsl = {};
  col.getHSL(hsl);
  col.setHSL(hsl.h, hsl.s, Math.min(1, Math.max(0, hsl.l * k)));
  return "#" + col.getHexString();
}

// Fine speckle noise over a filled base: fabric, concrete, asphalt.
export function noiseFill(ctx, w, h, base, amount, seed, size = 1) {
  ctx.fillStyle = hex(base);
  ctx.fillRect(0, 0, w, h);
  const r = rng(seed);
  const n = Math.floor((w * h) / (size * size * 3));
  for (let i = 0; i < n; i++) {
    const v = r();
    ctx.fillStyle =
      v > 0.5 ? `rgba(255,255,255,${(v - 0.5) * amount})` : `rgba(0,0,0,${(0.5 - v) * amount})`;
    ctx.fillRect(r() * w, r() * h, size, size);
  }
}

export function fabric(base, seed = 1, { weave = true } = {}) {
  const c = canvas(256);
  const x = c.getContext("2d");
  noiseFill(x, 256, 256, base, 0.18, seed);
  if (weave) {
    x.globalAlpha = 0.06;
    x.strokeStyle = "#000";
    for (let i = 0; i < 256; i += 3) {
      x.beginPath();
      x.moveTo(i, 0);
      x.lineTo(i, 256);
      x.stroke();
    }
    x.globalAlpha = 1;
  }
  return c;
}

export function brick(seed = 3) {
  const c = canvas(512);
  const x = c.getContext("2d");
  const r = rng(seed);
  x.fillStyle = "#c9b9a6";
  x.fillRect(0, 0, 512, 512);
  const bw = 64,
    bh = 26;
  for (let row = 0; row < 512 / bh; row++) {
    for (let col = -1; col < 512 / bw + 1; col++) {
      const ox = row % 2 ? bw / 2 : 0;
      const l = 0.75 + r() * 0.35;
      const base = new THREE.Color(0.62 * l, 0.27 * l, 0.2 * l);
      x.fillStyle = "#" + base.getHexString();
      x.fillRect(col * bw + ox + 2, row * bh + 2, bw - 4, bh - 4);
      x.fillStyle = `rgba(255,255,255,${r() * 0.08})`;
      x.fillRect(col * bw + ox + 2, row * bh + 2, bw - 4, 4);
    }
  }
  const t = noiseOver(c, 0.12, seed + 1);
  return t;
}

function noiseOver(c, amount, seed) {
  const x = c.getContext("2d");
  const r = rng(seed);
  for (let i = 0; i < (c.width * c.height) / 3; i++) {
    const v = r();
    x.fillStyle =
      v > 0.5 ? `rgba(255,255,255,${(v - 0.5) * amount})` : `rgba(0,0,0,${(0.5 - v) * amount})`;
    x.fillRect(r() * c.width, r() * c.height, 1, 1);
  }
  return c;
}

export function asphalt(seed = 5) {
  const c = canvas(512);
  const x = c.getContext("2d");
  noiseFill(x, 512, 512, "#4a4c52", 0.35, seed);
  const r = rng(seed + 9);
  for (let i = 0; i < 25; i++) {
    x.strokeStyle = `rgba(20,20,24,${0.25 + r() * 0.3})`;
    x.lineWidth = 1 + r() * 1.5;
    x.beginPath();
    let px = r() * 512,
      py = r() * 512;
    x.moveTo(px, py);
    for (let k = 0; k < 6; k++) {
      px += (r() - 0.5) * 50;
      py += (r() - 0.5) * 50;
      x.lineTo(px, py);
    }
    x.stroke();
  }
  return c;
}

export function tiles(seed = 7, base = "#b9b4aa", size = 64) {
  const c = canvas(512);
  const x = c.getContext("2d");
  noiseFill(x, 512, 512, base, 0.2, seed);
  const r = rng(seed);
  for (let i = 0; i < 512; i += size)
    for (let j = 0; j < 512; j += size) {
      x.fillStyle = `rgba(0,0,0,${r() * 0.06})`;
      x.fillRect(i, j, size, size);
    }
  x.strokeStyle = "rgba(60,55,50,0.55)";
  x.lineWidth = 2;
  for (let i = 0; i <= 512; i += size) {
    x.beginPath();
    x.moveTo(i, 0);
    x.lineTo(i, 512);
    x.moveTo(0, i);
    x.lineTo(512, i);
    x.stroke();
  }
  return c;
}

export function grass(seed = 11) {
  const c = canvas(512);
  const x = c.getContext("2d");
  noiseFill(x, 512, 512, "#4f8a3a", 0.25, seed, 2);
  const r = rng(seed);
  for (let i = 0; i < 9000; i++) {
    const g = 90 + r() * 90;
    x.strokeStyle = `rgba(${40 + r() * 40},${g},${30 + r() * 20},0.6)`;
    const px = r() * 512,
      py = r() * 512;
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px + (r() - 0.5) * 3, py - 3 - r() * 5);
    x.stroke();
  }
  return c;
}

export function wood(seed = 13, base = "#8a5a35") {
  const c = canvas(256);
  const x = c.getContext("2d");
  noiseFill(x, 256, 256, base, 0.15, seed);
  const r = rng(seed);
  for (let i = 0; i < 40; i++) {
    x.strokeStyle = `rgba(40,20,5,${0.1 + r() * 0.2})`;
    x.beginPath();
    const y = r() * 256;
    x.moveTo(0, y);
    for (let k = 0; k <= 256; k += 32) x.lineTo(k, y + Math.sin(k * 0.05 + i) * 3);
    x.stroke();
  }
  return c;
}

// Text sign texture.
export function sign(
  text,
  {
    w = 1024,
    h = 256,
    bg = "#1d3557",
    fg = "#ffffff",
    font = "bold 120px sans-serif",
    border = null,
  } = {},
) {
  const c = canvas(w, h);
  const x = c.getContext("2d");
  x.fillStyle = bg;
  x.fillRect(0, 0, w, h);
  if (border) {
    x.strokeStyle = border;
    x.lineWidth = 14;
    x.strokeRect(10, 10, w - 20, h - 20);
  }
  x.fillStyle = fg;
  x.font = font;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(text, w / 2, h / 2 + 4);
  return c;
}

// ---------------- clothing ----------------

// Front of an upper torso. kind: hoodie | tee | varsity | suit | cardigan | blouse | coat | chauffeur
export function torsoFront(spec, seed) {
  const c = canvas(512);
  const x = c.getContext("2d");
  const col = spec.color;
  noiseFill(x, 512, 512, col, spec.kind === "hoodie" && spec.worn ? 0.3 : 0.16, seed);
  const r = rng(seed);
  const dark = shade(col, 0.72);
  const k = spec.kind;
  if (k === "hoodie") {
    // kangaroo pocket
    x.fillStyle = shade(col, 0.88);
    x.beginPath();
    x.moveTo(110, 300);
    x.lineTo(402, 300);
    x.lineTo(440, 500);
    x.lineTo(72, 500);
    x.closePath();
    x.fill();
    x.strokeStyle = dark;
    x.lineWidth = 5;
    x.stroke();
    // ribbed hem
    x.fillStyle = dark;
    x.fillRect(0, 486, 512, 26);
    // neckline + drawstrings
    x.fillStyle = dark;
    x.beginPath();
    x.ellipse(256, 0, 120, 70, 0, 0, Math.PI);
    x.fill();
    x.strokeStyle = spec.strings || "#e9e4d8";
    x.lineWidth = 8;
    x.beginPath();
    x.moveTo(215, 55);
    x.lineTo(205, 190);
    x.moveTo(297, 55);
    x.lineTo(309, 175);
    x.stroke();
    if (spec.print) {
      x.fillStyle = "rgba(255,255,255,0.35)";
      x.font = "bold 54px sans-serif";
      x.textAlign = "center";
      x.fillText(spec.print, 256, 250);
    }
    if (spec.worn) {
      // patches with stitches, stains, a tear
      const patch = (px, py, w, h, c2, rot) => {
        x.save();
        x.translate(px, py);
        x.rotate(rot);
        x.fillStyle = c2;
        x.fillRect(-w / 2, -h / 2, w, h);
        x.setLineDash([7, 6]);
        x.strokeStyle = "#f1e9d0";
        x.lineWidth = 3;
        x.strokeRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10);
        x.restore();
      };
      patch(395, 150, 80, 70, "#7b5a3a", 0.12);
      patch(140, 390, 70, 60, "#4b5f7a", -0.2);
      x.setLineDash([]);
      for (let i = 0; i < 7; i++) {
        x.fillStyle = `rgba(60,45,30,${0.08 + r() * 0.12})`;
        x.beginPath();
        x.ellipse(r() * 512, r() * 512, 10 + r() * 30, 8 + r() * 20, r() * 3, 0, Math.PI * 2);
        x.fill();
      }
      x.strokeStyle = "#2b2b2b";
      x.lineWidth = 4;
      x.beginPath();
      x.moveTo(300, 420);
      x.lineTo(320, 440);
      x.lineTo(310, 455);
      x.lineTo(332, 470);
      x.stroke();
    }
  } else if (k === "tee") {
    x.fillStyle = dark;
    x.beginPath();
    x.ellipse(256, 0, 110, 55, 0, 0, Math.PI);
    x.fill();
    x.fillStyle = col;
    x.beginPath();
    x.ellipse(256, 0, 92, 40, 0, 0, Math.PI);
    x.fill();
    if (spec.heart) {
      x.fillStyle = spec.heart;
      x.beginPath();
      x.moveTo(256, 330);
      x.bezierCurveTo(150, 250, 190, 160, 256, 215);
      x.bezierCurveTo(322, 160, 362, 250, 256, 330);
      x.fill();
    }
    if (spec.print) {
      x.fillStyle = spec.printColor || "#fff";
      x.font = "bold 64px sans-serif";
      x.textAlign = "center";
      x.fillText(spec.print, 256, 270);
    }
  } else if (k === "varsity") {
    x.fillStyle = "#f4f1ea";
    x.fillRect(0, 480, 512, 32);
    x.fillStyle = dark;
    x.fillRect(0, 486, 512, 8);
    x.fillStyle = "#f4f1ea";
    x.fillRect(246, 0, 20, 512);
    for (let i = 0; i < 5; i++) {
      x.fillStyle = "#d9d2c0";
      x.beginPath();
      x.arc(256 + 30, 80 + i * 90, 9, 0, Math.PI * 2);
      x.fill();
    }
    x.fillStyle = "#f4f1ea";
    x.font = "bold 170px serif";
    x.textAlign = "center";
    x.fillText(spec.letter || "W", 130, 250);
    x.strokeStyle = shade(col, 0.6);
    x.lineWidth = 6;
    x.strokeText(spec.letter || "W", 130, 250);
    x.fillStyle = shade(col, 0.6);
    x.beginPath();
    x.ellipse(256, 0, 110, 50, 0, 0, Math.PI);
    x.fill();
  } else if (k === "suit" || k === "chauffeur") {
    // shirt V, tie, lapels, buttons, pocket square
    x.fillStyle = "#f5f5f2";
    x.beginPath();
    x.moveTo(170, 0);
    x.lineTo(342, 0);
    x.lineTo(256, 250);
    x.closePath();
    x.fill();
    x.fillStyle = spec.tie || "#7a1020";
    x.beginPath();
    x.moveTo(240, 20);
    x.lineTo(272, 20);
    x.lineTo(282, 200);
    x.lineTo(256, 240);
    x.lineTo(230, 200);
    x.closePath();
    x.fill();
    x.fillStyle = shade(spec.tie || "#7a1020", 0.7);
    x.fillRect(240, 10, 32, 26);
    x.strokeStyle = shade(col, 0.55);
    x.lineWidth = 7;
    x.beginPath();
    x.moveTo(160, 0);
    x.lineTo(205, 120);
    x.lineTo(256, 270);
    x.moveTo(352, 0);
    x.lineTo(307, 120);
    x.lineTo(256, 270);
    x.stroke();
    x.fillStyle = shade(col, 0.5);
    for (const by of [320, 400]) {
      x.beginPath();
      x.arc(256, by, 10, 0, Math.PI * 2);
      x.fill();
    }
    x.strokeStyle = shade(col, 0.6);
    x.lineWidth = 4;
    x.strokeRect(345, 170, 80, 8);
    if (k === "suit") {
      x.fillStyle = "#e8d9a8";
      x.beginPath();
      x.moveTo(360, 170);
      x.lineTo(380, 150);
      x.lineTo(400, 170);
      x.fill();
    }
  } else if (k === "cardigan") {
    x.fillStyle = "#d8d2c4";
    x.beginPath();
    x.moveTo(190, 0);
    x.lineTo(322, 0);
    x.lineTo(256, 200);
    x.closePath();
    x.fill();
    x.strokeStyle = shade(col, 0.7);
    x.lineWidth = 6;
    x.beginPath();
    x.moveTo(256, 200);
    x.lineTo(256, 512);
    x.stroke();
    x.fillStyle = "#3b2b1e";
    for (let i = 0; i < 4; i++) {
      x.beginPath();
      x.arc(274, 240 + i * 70, 8, 0, Math.PI * 2);
      x.fill();
    }
    for (let i = 0; i < 512; i += 10) {
      x.strokeStyle = "rgba(0,0,0,0.06)";
      x.beginPath();
      x.moveTo(i, 0);
      x.lineTo(i, 512);
      x.stroke();
    }
    x.strokeStyle = shade(col, 0.75);
    x.lineWidth = 4;
    x.strokeRect(80, 330, 110, 90);
    x.strokeRect(322, 330, 110, 90);
  } else if (k === "coat") {
    x.strokeStyle = shade(col, 0.6);
    x.lineWidth = 6;
    x.beginPath();
    x.moveTo(256, 60);
    x.lineTo(256, 512);
    x.stroke();
    x.fillStyle = shade(col, 0.8);
    x.beginPath();
    x.moveTo(150, 0);
    x.lineTo(256, 110);
    x.lineTo(362, 0);
    x.fill();
    x.fillStyle = "#222";
    for (let i = 0; i < 4; i++) {
      x.beginPath();
      x.arc(236, 160 + i * 85, 9, 0, Math.PI * 2);
      x.arc(276, 160 + i * 85, 9, 0, Math.PI * 2);
      x.fill();
    }
    x.fillStyle = shade(col, 0.6);
    x.fillRect(0, 300, 512, 20);
  }
  if (spec.chain) {
    x.strokeStyle = "#e9c046";
    x.lineWidth = 7;
    x.beginPath();
    x.arc(256, 40, 130, 0.35, Math.PI - 0.35);
    x.stroke();
    x.fillStyle = "#f2cd4a";
    x.beginPath();
    x.arc(256, 175, 20, 0, Math.PI * 2);
    x.fill();
  }
  return c;
}

export function torsoBack(spec, seed) {
  const c = canvas(256);
  const x = c.getContext("2d");
  noiseFill(x, 256, 256, spec.color, 0.16, seed);
  if (spec.kind === "varsity") {
    x.fillStyle = "#f4f1ea";
    x.font = "bold 90px sans-serif";
    x.textAlign = "center";
    x.fillText(spec.number || "07", 128, 160);
  }
  return c;
}

export function pantsTex(spec, seed) {
  const c = canvas(256);
  const x = c.getContext("2d");
  noiseFill(x, 256, 256, spec.color, spec.denim ? 0.3 : 0.15, seed);
  if (spec.denim) {
    x.globalAlpha = 0.12;
    x.strokeStyle = "#ffffff";
    for (let i = -256; i < 256; i += 4) {
      x.beginPath();
      x.moveTo(i, 0);
      x.lineTo(i + 256, 256);
      x.stroke();
    }
    x.globalAlpha = 1;
    x.strokeStyle = "rgba(210,170,90,0.55)";
    x.setLineDash([6, 5]);
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(20, 0);
    x.lineTo(20, 256);
    x.moveTo(236, 0);
    x.lineTo(236, 256);
    x.stroke();
    x.setLineDash([]);
  }
  if (spec.rip) {
    x.fillStyle = "#e9e3d3";
    x.beginPath();
    x.ellipse(128, 90, 46, 22, 0.1, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = "#f6f2e6";
    x.lineWidth = 3;
    for (let i = -40; i <= 40; i += 9) {
      x.beginPath();
      x.moveTo(128 + i, 72);
      x.lineTo(128 + i + 3, 108);
      x.stroke();
    }
    x.fillStyle = "rgba(60,40,20,0.25)";
    x.beginPath();
    x.ellipse(70, 200, 30, 18, 0, 0, Math.PI * 2);
    x.fill();
  }
  return c;
}

export function shoeTex(spec, seed, side) {
  const c = canvas(256);
  const x = c.getContext("2d");
  noiseFill(x, 256, 256, spec.color, spec.worn ? 0.35 : 0.1, seed);
  x.fillStyle = spec.sole || "#f2f2ee";
  x.fillRect(0, 196, 256, 60);
  if (spec.worn) {
    x.fillStyle = "rgba(70,55,40,0.35)";
    x.fillRect(0, 186, 256, 20);
    if (side === "L") {
      x.fillStyle = "#9a9a9a";
      x.fillRect(60, 60, 150, 44);
      x.strokeStyle = "#777";
      x.strokeRect(60, 60, 150, 44);
    } else {
      x.fillStyle = "#1a1a1a";
      x.beginPath();
      x.ellipse(200, 170, 30, 14, 0, 0, Math.PI * 2);
      x.fill();
    }
  } else if (spec.swoosh) {
    x.strokeStyle = spec.swoosh;
    x.lineWidth = 14;
    x.beginPath();
    x.moveTo(40, 150);
    x.quadraticCurveTo(120, 190, 230, 90);
    x.stroke();
  }
  return c;
}

// ---------------- faces ----------------
// expression: { eye, px, py, brow, browY, mouth, open, tears, blush, squint }
export function drawFace(ctx, look, e, S = 512) {
  ctx.clearRect(0, 0, S, S);
  const cx = S / 2;
  const eyeY = S * 0.43 - (e.browY || 0) * 0;
  const eyeDX = S * 0.15;
  const ew = S * 0.095,
    eh = S * 0.122;
  const open = Math.max(0, Math.min(1, e.eye ?? 1));
  // blush
  if ((e.blush || 0) > 0 || look.blush) {
    ctx.fillStyle = `rgba(240,110,110,${0.22 * Math.max(e.blush || 0, look.blush ? 0.8 : 0)})`;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + s * S * 0.2, S * 0.56, S * 0.06, S * 0.035, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // wrinkles for the elderly
  if (look.age) {
    ctx.strokeStyle = "rgba(90,60,40,0.35)";
    ctx.lineWidth = S * 0.006;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(
        cx + s * (eyeDX + ew * 1.9),
        eyeY,
        ew * 0.7,
        s > 0 ? -0.6 : Math.PI - 0.6 + 0.6,
        s > 0 ? 0.6 : Math.PI + 0.6,
      );
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx - S * 0.08, S * 0.3);
    ctx.lineTo(cx + S * 0.08, S * 0.3);
    ctx.moveTo(cx - S * 0.06, S * 0.275);
    ctx.lineTo(cx + S * 0.06, S * 0.275);
    ctx.stroke();
  }
  for (const s of [-1, 1]) {
    const ex = cx + s * eyeDX;
    if (open < 0.15 || e.squint) {
      ctx.strokeStyle = "#1c1410";
      ctx.lineWidth = S * 0.014;
      ctx.lineCap = "round";
      ctx.beginPath();
      if (e.squint) ctx.arc(ex, eyeY + eh * 0.25, ew * 0.95, Math.PI * 1.15, Math.PI * 1.85);
      else ctx.arc(ex, eyeY - eh * 0.1, ew * 0.95, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    } else {
      const h = eh * open;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, ew, h, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, ew, h, 0, 0, Math.PI * 2);
      ctx.clip();
      const ix = ex + (e.px || 0) * ew * 0.4,
        iy = eyeY + (e.py || 0) * eh * 0.4;
      ctx.fillStyle = look.iris || "#5b3a1e";
      ctx.beginPath();
      ctx.arc(ix, iy, ew * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0d0a08";
      ctx.beginPath();
      ctx.arc(ix, iy, ew * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ix - ew * 0.25, iy - ew * 0.28, ew * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ix + ew * 0.22, iy + ew * 0.2, ew * 0.08, 0, Math.PI * 2);
      ctx.fill();
      // upper lid shadow
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      ctx.fillRect(ex - ew, eyeY - h, ew * 2, h * 0.3);
      ctx.restore();
      ctx.strokeStyle = "#1c1410";
      ctx.lineWidth = S * 0.01;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, ew, h, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      if (look.lashes) {
        ctx.lineWidth = S * 0.008;
        for (let i = 0; i < 3; i++) {
          const a = Math.PI * (1.25 + i * 0.2);
          const sx = ex + Math.cos(a) * ew,
            sy = eyeY + Math.sin(a) * h;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + s * S * 0.012 + Math.cos(a) * S * 0.012, sy - S * 0.022);
          ctx.stroke();
        }
      }
    }
    // brows: brow > 0 angry (inner down), < 0 sad (inner up)
    const b = e.brow || 0;
    const by = eyeY - eh - S * 0.045 - (e.browY || 0) * S * 0.04;
    ctx.strokeStyle = look.brows || "#3a2416";
    ctx.lineWidth = S * (look.age ? 0.03 : 0.024);
    ctx.lineCap = "round";
    // inner end (towards the nose) at ex - s*ew: angry pulls it down, sad lifts it
    ctx.beginPath();
    ctx.moveTo(ex + s * ew * 1.1, by - b * S * 0.012);
    ctx.quadraticCurveTo(ex, by - S * 0.012 - b * S * 0.01, ex - s * ew * 1.0, by + b * S * 0.035);
    ctx.stroke();
    // tears
    if ((e.tears || 0) > 0.02) {
      const tl = e.tears;
      ctx.fillStyle = "rgba(140,200,255,0.85)";
      ctx.beginPath();
      ctx.moveTo(ex - s * ew * 0.3, eyeY + eh * 0.8);
      ctx.quadraticCurveTo(
        ex - s * ew * 0.6,
        eyeY + eh + tl * S * 0.14,
        ex - s * ew * 0.2,
        eyeY + eh + tl * S * 0.16,
      );
      ctx.quadraticCurveTo(ex, eyeY + eh + tl * S * 0.08, ex - s * ew * 0.1, eyeY + eh * 0.8);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.beginPath();
      ctx.arc(ex - s * ew * 0.25, eyeY + eh + tl * S * 0.12, S * 0.007, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // nose hint
  ctx.strokeStyle = "rgba(80,45,30,0.35)";
  ctx.lineWidth = S * 0.01;
  ctx.beginPath();
  ctx.arc(cx, S * 0.53, S * 0.025, 0.2, Math.PI - 0.2);
  ctx.stroke();
  // mustache/beard behind mouth
  if (look.beard) {
    ctx.fillStyle = look.beard;
    ctx.beginPath();
    ctx.moveTo(cx - S * 0.25, S * 0.5);
    ctx.quadraticCurveTo(cx - S * 0.27, S * 0.86, cx, S * 0.9);
    ctx.quadraticCurveTo(cx + S * 0.27, S * 0.86, cx + S * 0.25, S * 0.5);
    ctx.quadraticCurveTo(cx + S * 0.18, S * 0.7, cx, S * 0.7);
    ctx.quadraticCurveTo(cx - S * 0.18, S * 0.7, cx - S * 0.25, S * 0.5);
    ctx.fill();
  }
  // mouth
  const my = S * 0.655;
  const mw = S * 0.13;
  const o = Math.max(0, Math.min(1, e.open || 0));
  ctx.lineCap = "round";
  ctx.strokeStyle = "#3a1a14";
  ctx.lineWidth = S * 0.02;
  const m = e.mouth || "flat";
  const openMouth = (w, h, smileK) => {
    ctx.fillStyle = "#4a1414";
    ctx.beginPath();
    ctx.moveTo(cx - w, my - smileK * S * 0.01);
    ctx.quadraticCurveTo(cx, my + h * 2 + smileK * S * 0.02, cx + w, my - smileK * S * 0.01);
    ctx.quadraticCurveTo(cx, my - h * 0.3 + smileK * S * 0.02, cx - w, my - smileK * S * 0.01);
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - w, my - h, w * 2, h * 0.55 + S * 0.012);
    ctx.fillStyle = "#d65a5a";
    ctx.beginPath();
    ctx.ellipse(cx, my + h * 1.5, w * 0.6, h * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  if (m === "smile") {
    ctx.beginPath();
    ctx.arc(cx, my - S * 0.06, mw, Math.PI * 0.2, Math.PI * 0.8);
    ctx.stroke();
  } else if (m === "grin" || m === "laugh") {
    openMouth(mw * 1.15, S * (0.03 + 0.05 * Math.max(o, 0.4)), 1);
  } else if (m === "smirk") {
    ctx.beginPath();
    ctx.moveTo(cx - mw * 0.8, my + S * 0.005);
    ctx.quadraticCurveTo(cx + mw * 0.2, my + S * 0.03, cx + mw, my - S * 0.03);
    ctx.stroke();
  } else if (m === "sad") {
    ctx.beginPath();
    ctx.arc(cx, my + S * 0.07, mw * 0.8, Math.PI * 1.22, Math.PI * 1.78);
    ctx.stroke();
  } else if (m === "o") {
    ctx.fillStyle = "#4a1414";
    ctx.beginPath();
    ctx.ellipse(cx, my + S * 0.01, mw * 0.45, S * (0.035 + 0.05 * o), 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (m === "talk") {
    if (o < 0.15) {
      ctx.beginPath();
      ctx.arc(cx, my - S * 0.04, mw * 0.8, Math.PI * 0.25, Math.PI * 0.75);
      ctx.stroke();
    } else openMouth(mw * 0.8, S * 0.03 * o + S * 0.008, 0.3);
  } else if (m === "worry") {
    ctx.beginPath();
    ctx.moveTo(cx - mw * 0.7, my + S * 0.01);
    ctx.bezierCurveTo(
      cx - mw * 0.3,
      my - S * 0.02,
      cx + mw * 0.3,
      my + S * 0.03,
      cx + mw * 0.7,
      my,
    );
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx - mw * 0.6, my);
    ctx.lineTo(cx + mw * 0.6, my);
    ctx.stroke();
  }
  if (look.beard) {
    ctx.fillStyle = shade(look.beard, 0.92);
    ctx.beginPath();
    ctx.moveTo(cx - S * 0.15, my - S * 0.025);
    ctx.quadraticCurveTo(cx - S * 0.07, my - S * 0.08, cx, my - S * 0.055);
    ctx.quadraticCurveTo(cx + S * 0.07, my - S * 0.08, cx + S * 0.15, my - S * 0.025);
    ctx.quadraticCurveTo(cx, my - S * 0.03, cx - S * 0.15, my - S * 0.025);
    ctx.fill();
  }
}
