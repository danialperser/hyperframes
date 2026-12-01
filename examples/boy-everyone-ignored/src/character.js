// Roblox-inspired R15-style character: rounded parts, painted face that changes expression, hair, clothes, props.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import * as T from "./tex.js";

const geoCache = new Map();
function rbox(w, h, d, r = 0.12) {
  const k = [w, h, d, r].join();
  if (!geoCache.has(k)) geoCache.set(k, new RoundedBoxGeometry(w, h, d, 3, r));
  return geoCache.get(k);
}
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0, ...o });
function mesh(geo, mat, parent, pos = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
const grp = (parent, pos = [0, 0, 0]) => {
  const g = new THREE.Group();
  g.position.set(...pos);
  parent.add(g);
  return g;
};

function headGeo(r, h, rr) {
  const pts = [new THREE.Vector2(0, -h / 2)];
  for (let i = 0; i <= 8; i++) {
    const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2);
    pts.push(new THREE.Vector2(r - rr + Math.cos(a) * rr, -h / 2 + rr + Math.sin(a) * rr));
  }
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    pts.push(new THREE.Vector2(r - rr + Math.cos(a) * rr, h / 2 - rr + Math.sin(a) * rr));
  }
  pts.push(new THREE.Vector2(0, h / 2));
  return new THREE.LatheGeometry(pts, 40);
}

const HEAD_R = 0.66,
  HEAD_H = 1.3;

export function makeCharacter(spec, seed = 1) {
  const root = new THREE.Group();
  root.name = spec.id;
  const s = spec.scale || 1;
  root.scale.setScalar(s);
  const skin = std({ color: spec.skin, roughness: 0.55 });
  const J = {};
  J.pelvis = grp(root, [0, 2.4, 0]);

  // --- clothes materials ---
  const top = spec.top;
  const frontTex = T.toTex(T.torsoFront(top, seed));
  const backTex = T.toTex(T.torsoBack(top, seed + 1));
  const sideTex = T.toTex(T.fabric(top.color, seed + 2));
  const topSide = std({ map: sideTex });
  const torsoMats = [
    topSide,
    topSide,
    topSide,
    topSide,
    std({ map: frontTex }),
    std({ map: backTex }),
  ];
  const sleeve =
    top.sleeve === "short"
      ? null
      : std({ map: T.toTex(T.fabric(top.sleeveColor || top.color, seed + 3)) });
  const pantsMat = std({ map: T.toTex(T.pantsTex(spec.pants, seed + 4)), roughness: 0.85 });
  const pantsPlain = std({
    map: T.toTex(T.pantsTex({ ...spec.pants, rip: false }, seed + 5)),
    roughness: 0.85,
  });
  const shoeL = std({ map: T.toTex(T.shoeTex(spec.shoes, seed + 6, "L")), roughness: 0.6 });
  const shoeR = std({ map: T.toTex(T.shoeTex(spec.shoes, seed + 7, "R")), roughness: 0.6 });

  // pelvis
  mesh(rbox(1.92, 0.62, 0.98, 0.14), pantsPlain, J.pelvis, [0, 0.12, 0]);
  if (spec.pants.belt)
    mesh(
      rbox(1.96, 0.14, 1.02, 0.05),
      std({ color: "#2a1d14", roughness: 0.5 }),
      J.pelvis,
      [0, 0.38, 0],
    );
  // legs
  for (const side of ["L", "R"]) {
    const sx = side === "L" ? 0.48 : -0.48;
    const hip = (J["hip" + side] = grp(J.pelvis, [sx, 0, 0]));
    mesh(
      rbox(0.9, 1.08, 0.94, 0.12),
      side === "L" && spec.pants.rip ? pantsMat : pantsPlain,
      hip,
      [0, -0.5, 0],
    );
    const knee = (J["knee" + side] = grp(hip, [0, -1.0, 0]));
    mesh(
      rbox(0.84, 1.1, 0.88, 0.12),
      side === "R" && spec.pants.rip ? pantsMat : pantsPlain,
      knee,
      [0, -0.52, 0],
    );
    const ank = (J["ank" + side] = grp(knee, [0, -1.05, 0]));
    mesh(rbox(0.9, 0.38, 1.24, 0.14), side === "L" ? shoeL : shoeR, ank, [0, -0.17, 0.16]);
  }
  // chest
  J.chest = grp(J.pelvis, [0, 0.42, 0]);
  mesh(rbox(2.02, 1.48, 1.02, 0.16), torsoMats, J.chest, [0, 0.72, 0]);
  if (top.kind === "hoodie")
    mesh(rbox(1.5, 0.55, 0.5, 0.2), std({ map: sideTex }), J.chest, [0, 1.35, -0.55]);
  if (top.kind === "suit" || top.kind === "chauffeur")
    mesh(rbox(1.2, 0.25, 0.9, 0.08), std({ color: "#f5f5f2" }), J.chest, [0, 1.5, 0]);
  // arms
  for (const side of ["L", "R"]) {
    const sx = side === "L" ? 1.42 : -1.42;
    const sh = (J["sh" + side] = grp(J.chest, [sx, 1.28, 0]));
    mesh(
      rbox(0.8, 1.02, 0.84, 0.13),
      sleeve || (top.sleeve === "short" ? std({ map: sideTex }) : skin),
      sh,
      [0, -0.42, 0],
    );
    const el = (J["el" + side] = grp(sh, [0, -0.92, 0]));
    mesh(
      rbox(0.74, 0.95, 0.78, 0.12),
      sleeve && top.sleeve !== "short" ? sleeve : skin,
      el,
      [0, -0.44, 0],
    );
    if (top.cuff) mesh(rbox(0.78, 0.12, 0.82, 0.05), std({ color: top.cuff }), el, [0, -0.86, 0]);
    const wr = (J["wr" + side] = grp(el, [0, -0.92, 0]));
    mesh(rbox(0.66, 0.5, 0.66, 0.16), skin, wr, [0, -0.2, 0.02]);
    J["hand" + side] = grp(wr, [0, -0.38, 0.05]);
  }
  if (spec.watch)
    mesh(
      rbox(0.8, 0.16, 0.84, 0.05),
      std({ color: "#c8a24a", metalness: 0.8, roughness: 0.3 }),
      J.elL,
      [0, -0.8, 0],
    );
  // neck + head
  J.neck = grp(J.chest, [0, 1.46, 0]);
  mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.3, 16), skin, J.neck, [0, 0.08, 0]);
  J.head = grp(J.neck, [0, 0.72, 0]);
  mesh(headGeo(HEAD_R, HEAD_H, 0.28), skin, J.head);
  // face decal
  const fc = T.canvas(spec.faceRes || 512);
  const faceTex = T.toTex(fc, { aniso: 8 });
  faceTex.wrapS = faceTex.wrapT = THREE.ClampToEdgeWrapping;
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    transparent: true,
    roughness: 0.5,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const face = new THREE.Mesh(
    new THREE.CylinderGeometry(
      HEAD_R + 0.004,
      HEAD_R + 0.004,
      HEAD_H - 0.42,
      32,
      1,
      true,
      -1.35,
      2.7,
    ),
    faceMat,
  );
  face.renderOrder = 2;
  J.head.add(face);
  buildHair(spec, J.head, seed);
  buildAccessories(spec, J, seed);

  const ch = {
    id: spec.id,
    spec,
    root,
    J,
    face: { canvas: fc, ctx: fc.getContext("2d"), tex: faceTex, key: "" },
    props: {},
  };
  return ch;
}

function hairMat(color) {
  return std({ color, roughness: 0.62 });
}

function buildHair(spec, head, seed) {
  const h = spec.hair;
  if (!h) return;
  const m = hairMat(h.color);
  const R = HEAD_R + 0.07;
  // shells follow the head's own rounded-cylinder profile so corners never poke through
  const shell = (cutY, grow = 0.07, phiStart = 0, phiLen = Math.PI * 2, mat = m) => {
    const r0 = HEAD_R + grow,
      h = HEAD_H + grow * 1.6,
      rr = 0.28 + grow;
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const y = cutY + (h / 2 - cutY) * (i / 24);
      const dy = Math.max(0, y - (h / 2 - rr));
      const x = dy > 0 ? r0 - rr + Math.sqrt(Math.max(0, rr * rr - dy * dy)) : r0;
      pts.push(new THREE.Vector2(Math.max(0.001, x), y));
    }
    pts.push(new THREE.Vector2(0.0, h / 2));
    return mesh(new THREE.LatheGeometry(pts, 40, phiStart, phiLen), mat, head, [0, 0, 0]);
  };
  const cap = (thetaLen) => shell(thetaLen > 1.25 ? 0.2 : 0.28);
  const back = (thetaLen = 1.9) =>
    shell(
      thetaLen > 1.95 ? -0.45 : thetaLen > 1.8 ? -0.3 : -0.1,
      0.075,
      Math.PI / 2 + 0.25,
      Math.PI - 0.5,
    );
  const r = T.rng(seed * 7 + 3);
  switch (h.style) {
    case "messy": {
      cap(1.25, 0.18);
      back(2.0, 0.12);
      for (let i = 0; i < 18; i++) {
        const ring = i < 11 ? 0.5 : 0.22;
        const a = (i / (i < 11 ? 11 : 7)) * Math.PI * 2 + (i < 11 ? 0 : 0.4);
        const t = mesh(rbox(0.34, 0.3, 0.46, 0.11), m, head, [
          Math.sin(a) * ring,
          0.66 + r() * 0.1 + (i < 11 ? 0 : 0.08),
          Math.cos(a) * ring,
        ]);
        t.rotation.set(
          0.5 * Math.cos(a) + (r() - 0.5) * 0.5,
          a,
          -0.5 * Math.sin(a) + (r() - 0.5) * 0.5,
        );
      }
      // fringe falling over forehead
      for (let i = -2; i <= 2; i++) {
        const t = mesh(rbox(0.28, 0.36, 0.16, 0.07), m, head, [i * 0.2, 0.42, 0.64]);
        t.rotation.set(-0.35, 0, i * 0.18 + (r() - 0.5) * 0.3);
      }
      break;
    }
    case "cap": {
      cap(1.1, 0.16);
      back(1.7, 0.1);
      const capMat = std({ color: h.capColor || "#1f4fa8", roughness: 0.6 });
      shell(0.22, 0.12, 0, Math.PI * 2, capMat);
      const brim = mesh(rbox(1.0, 0.08, 0.75, 0.04), capMat, head, [0, 0.32, -0.88]);
      brim.rotation.x = 0.12;
      mesh(new THREE.SphereGeometry(0.07, 10, 8), capMat, head, [0, 0.8, 0]);
      mesh(rbox(0.5, 0.1, 0.06, 0.03), capMat, head, [0, 0.3, -0.79]);
      break;
    }
    case "ponytail": {
      cap(1.3, 0.16);
      back(2.1, 0.1);
      const pt = mesh(new THREE.CapsuleGeometry(0.26, 0.9, 6, 14), m, head, [0, 0.25, -0.86]);
      pt.rotation.x = 0.5;
      mesh(
        new THREE.TorusGeometry(0.2, 0.06, 8, 16),
        std({ color: h.tie || "#ff5fa2" }),
        head,
        [0, 0.55, -0.72],
      ).rotation.x = 1.1;
      for (const sx of [-1, 1]) {
        const lock = mesh(rbox(0.22, 0.9, 0.3, 0.1), m, head, [sx * 0.66, -0.05, 0.25]);
        lock.rotation.z = sx * 0.06;
      }
      // bangs
      const bang = mesh(rbox(1.1, 0.3, 0.2, 0.1), m, head, [0.12, 0.5, 0.6]);
      bang.rotation.z = -0.18;
      break;
    }
    case "curly": {
      cap(1.2, 0.14);
      back(1.9, 0.1);
      for (let i = 0; i < 26; i++) {
        const a = r() * Math.PI * 2,
          el = r() * 1.0;
        const rad = R * 1.02;
        mesh(new THREE.SphereGeometry(0.2 + r() * 0.08, 10, 8), m, head, [
          Math.sin(a) * Math.sin(el) * rad,
          0.16 + Math.cos(el) * rad * 0.9,
          Math.cos(a) * Math.sin(el) * rad * (Math.cos(a) > 0.5 ? 0.85 : 1),
        ]);
      }
      break;
    }
    case "balding": {
      // grey ring of hair around the sides and back, bald crown
      const g = new THREE.SphereGeometry(R, 28, 10, Math.PI * 0.62, Math.PI * 1.76, 1.0, 0.75);
      mesh(g, m, head, [0, 0.05, -0.02]);
      // eyebrows bushy handled on face; mustache volume
      break;
    }
    case "neat": {
      cap(1.3, 0.14);
      back(1.85, 0.08);
      const side = mesh(rbox(1.0, 0.28, 0.4, 0.12), m, head, [0.1, 0.62, 0.38]);
      side.rotation.set(-0.4, 0, -0.15);
      break;
    }
    case "bun": {
      cap(1.3, 0.14);
      back(1.8, 0.1);
      mesh(new THREE.SphereGeometry(0.34, 16, 12), m, head, [0, 0.82, -0.42]);
      break;
    }
    case "chauffeur": {
      cap(1.1, 0.1);
      back(1.6, 0.05);
      const hm = std({ color: "#15161a", roughness: 0.5 });
      mesh(new THREE.CylinderGeometry(0.8, 0.72, 0.4, 28), hm, head, [0, 0.72, 0]);
      const brim = mesh(rbox(0.9, 0.06, 0.45, 0.03), hm, head, [0, 0.55, 0.72]);
      brim.rotation.x = -0.2;
      mesh(
        new THREE.CylinderGeometry(0.81, 0.81, 0.08, 28),
        std({ color: "#c9a44a", metalness: 0.7, roughness: 0.3 }),
        head,
        [0, 0.58, 0],
      );
      break;
    }
  }
}

function buildAccessories(spec, J, seed) {
  const acc = spec.acc || [];
  if (acc.includes("backpack")) {
    const bm = std({
      color: spec.backpackColor || "#5a6b3a",
      map: T.toTex(T.fabric(spec.backpackColor || "#5a6b3a", seed + 20)),
      roughness: 0.8,
    });
    mesh(rbox(1.6, 1.4, 0.7, 0.2), bm, J.chest, [0, 0.75, -0.82]);
    mesh(rbox(1.2, 0.6, 0.35, 0.15), bm, J.chest, [0, 0.42, -1.25]);
    for (const sx of [-0.62, 0.62]) {
      mesh(rbox(0.22, 1.35, 0.08, 0.03), std({ color: "#3b4527" }), J.chest, [sx, 0.85, 0.53]);
      mesh(rbox(0.22, 0.08, 1.1, 0.03), std({ color: "#3b4527" }), J.chest, [sx, 1.5, 0]);
    }
    // a little patch of duct tape on the backpack
    mesh(
      rbox(0.5, 0.18, 0.04, 0.02),
      std({ color: "#9a9a9a", roughness: 0.4 }),
      J.chest,
      [0.3, 1.1, -1.18],
    );
  }
  if (acc.includes("glasses")) {
    const gm = std({ color: spec.glassesColor || "#2b2118", roughness: 0.3, metalness: 0.4 });
    const lens = new THREE.MeshStandardMaterial({
      color: "#cfe6ff",
      transparent: true,
      opacity: 0.18,
      roughness: 0.05,
      metalness: 0.2,
    });
    for (const sx of [-0.25, 0.25]) {
      const ring = mesh(new THREE.TorusGeometry(0.17, 0.028, 8, 24), gm, J.head, [
        sx,
        0.06,
        HEAD_R + 0.06,
      ]);
      ring.castShadow = false;
      const l = mesh(new THREE.CircleGeometry(0.16, 20), lens, J.head, [sx, 0.06, HEAD_R + 0.055]);
      l.castShadow = false;
    }
    mesh(rbox(0.16, 0.03, 0.03, 0.01), gm, J.head, [0, 0.1, HEAD_R + 0.07]);
    for (const sx of [-0.43, 0.43])
      mesh(rbox(0.03, 0.03, 0.62, 0.01), gm, J.head, [sx * 1.0, 0.08, 0.36]).position.x = sx * 1.08;
  }
  if (acc.includes("sunglasses")) {
    const gm = std({ color: "#0b0b0d", roughness: 0.15, metalness: 0.6 });
    mesh(rbox(0.5, 0.26, 0.06, 0.08), gm, J.head, [-0.27, 0.08, HEAD_R + 0.03]);
    mesh(rbox(0.5, 0.26, 0.06, 0.08), gm, J.head, [0.27, 0.08, HEAD_R + 0.03]);
    mesh(rbox(1.36, 0.05, 0.05, 0.02), gm, J.head, [0, 0.18, HEAD_R + 0.03]);
  }
  if (acc.includes("chain")) {
    const chain = mesh(
      new THREE.TorusGeometry(0.62, 0.05, 8, 32, Math.PI),
      std({ color: "#e8c04a", metalness: 0.9, roughness: 0.25 }),
      J.chest,
      [0, 1.42, 0.5],
    );
    chain.rotation.set(Math.PI * 0.55, 0, Math.PI);
  }
  if (acc.includes("tie_mesh")) {
    // nothing: tie is painted
  }
  if (acc.includes("bowtie"))
    mesh(rbox(0.4, 0.16, 0.1, 0.04), std({ color: "#111" }), J.chest, [0, 1.38, 0.52]);
}

// ---------------- props ----------------
export function makeProp(kind) {
  const g = new THREE.Group();
  if (kind === "phone") {
    mesh(
      rbox(0.36, 0.7, 0.07, 0.05),
      std({ color: "#202024", roughness: 0.25, metalness: 0.5 }),
      g,
      [0, -0.15, 0.25],
    );
    mesh(
      new THREE.PlaneGeometry(0.31, 0.62),
      new THREE.MeshBasicMaterial({ color: "#8fd3ff" }),
      g,
      [0, -0.15, 0.29],
    );
    const rec = mesh(
      new THREE.CircleGeometry(0.035, 12),
      new THREE.MeshBasicMaterial({ color: "#ff2a2a" }),
      g,
      [0.1, 0.12, 0.292],
    );
    rec.castShadow = false;
  } else if (kind === "cane") {
    const m = std({ color: "#4a2d18", roughness: 0.45 });
    mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 10), m, g, [0, -1.25, 0.15]);
    const hook = mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 16, Math.PI), m, g, [0, 0.05, -0.05]);
    hook.rotation.y = Math.PI / 2;
  } else if (kind === "folder") {
    mesh(rbox(0.14, 1.1, 0.85, 0.03), std({ color: "#c9853a", roughness: 0.7 }), g, [0, -0.2, 0.2]);
  } else if (kind === "coffee") {
    mesh(
      new THREE.CylinderGeometry(0.2, 0.16, 0.5, 14),
      std({ color: "#f2efe6" }),
      g,
      [0, -0.05, 0.2],
    );
    mesh(
      new THREE.CylinderGeometry(0.21, 0.21, 0.08, 14),
      std({ color: "#3a2a20" }),
      g,
      [0, 0.22, 0.2],
    );
    mesh(
      new THREE.CylinderGeometry(0.205, 0.17, 0.18, 14),
      std({ color: "#8a5a35" }),
      g,
      [0, -0.05, 0.2],
    );
  } else if (kind === "briefcase") {
    mesh(rbox(0.3, 0.9, 1.2, 0.06), std({ color: "#3a2416", roughness: 0.45 }), g, [0, -0.55, 0.1]);
    mesh(
      rbox(0.1, 0.1, 0.4, 0.03),
      std({ color: "#c9a44a", metalness: 0.8, roughness: 0.3 }),
      g,
      [0, -0.05, 0.1],
    );
  } else if (kind === "envelope") {
    const c = T.canvas(512, 340);
    const x = c.getContext("2d");
    const gr = x.createLinearGradient(0, 0, 512, 340);
    gr.addColorStop(0, "#fff3c4");
    gr.addColorStop(0.5, "#f3c74f");
    gr.addColorStop(1, "#d79a22");
    x.fillStyle = gr;
    x.fillRect(0, 0, 512, 340);
    x.strokeStyle = "#8a5a10";
    x.lineWidth = 10;
    x.strokeRect(14, 14, 484, 312);
    x.fillStyle = "#5a3a08";
    x.textAlign = "center";
    x.font = "bold 46px serif";
    x.fillText("FULL", 256, 130);
    x.fillText("SCHOLARSHIP", 256, 190);
    x.font = "28px serif";
    x.fillText("HALE INDUSTRIES", 256, 260);
    const tex = T.toTex(c);
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    const m = std({
      map: tex,
      roughness: 0.35,
      metalness: 0.3,
      emissive: new THREE.Color("#ffcf55"),
      emissiveIntensity: 0.25,
      emissiveMap: tex,
    });
    const card = mesh(
      new THREE.BoxGeometry(1.5, 1.0, 0.03),
      [
        std({ color: "#d9a83a" }),
        std({ color: "#d9a83a" }),
        std({ color: "#d9a83a" }),
        std({ color: "#d9a83a" }),
        m,
        std({ color: "#e8bf55" }),
      ],
      g,
      [0, -0.1, 0.65],
    );
    card.rotation.x = 0;
  }
  return g;
}

// ---------------- pose ----------------
export const ZERO = {
  y: 0,
  lean: 0,
  twist: 0,
  tilt: 0,
  spineX: 0,
  spineY: 0,
  spineZ: 0,
  neckX: 0,
  neckY: 0,
  neckZ: 0,
  shLx: 0,
  shLy: 0,
  shLz: 0.06,
  elL: -0.12,
  wrL: 0,
  shRx: 0,
  shRy: 0,
  shRz: 0.06,
  elR: -0.12,
  wrR: 0,
  hipLx: 0,
  hipLz: 0.02,
  kneeL: 0,
  ankL: 0,
  hipRx: 0,
  hipRz: 0.02,
  kneeR: 0,
  ankR: 0,
};

export function applyPose(ch, p) {
  const J = ch.J;
  J.pelvis.position.y = 2.4 + p.y;
  J.pelvis.rotation.set(p.lean, p.twist, p.tilt);
  J.chest.rotation.set(p.spineX, p.spineY, p.spineZ);
  J.neck.rotation.set(p.neckX, p.neckY, p.neckZ);
  J.shL.rotation.set(p.shLx, p.shLy, p.shLz);
  J.shR.rotation.set(p.shRx, -p.shRy, -p.shRz);
  J.elL.rotation.set(p.elL, 0, 0);
  J.elR.rotation.set(p.elR, 0, 0);
  J.wrL.rotation.set(p.wrL, 0, 0);
  J.wrR.rotation.set(p.wrR, 0, 0);
  J.hipL.rotation.set(p.hipLx, 0, p.hipLz);
  J.hipR.rotation.set(p.hipRx, 0, -p.hipRz);
  J.kneeL.rotation.set(p.kneeL, 0, 0);
  J.kneeR.rotation.set(p.kneeR, 0, 0);
  J.ankL.rotation.set(p.ankL, 0, 0);
  J.ankR.rotation.set(p.ankR, 0, 0);
}

export function setFace(ch, e) {
  const key = JSON.stringify(e, (k, v) => (typeof v === "number" ? Math.round(v * 20) / 20 : v));
  if (key === ch.face.key) return;
  ch.face.key = key;
  T.drawFace(ch.face.ctx, ch.spec.look || {}, e, ch.face.canvas.width);
  ch.face.tex.needsUpdate = true;
}
