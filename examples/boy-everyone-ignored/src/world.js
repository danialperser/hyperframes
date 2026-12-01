// The set: schoolyard + school building, sidewalk, street, shops across the road, parked and moving cars, trees, sky.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import * as T from "./tex.js";

const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...o });
function add(parent, geo, mat, pos, { cast = true, receive = true, rot = null } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const rbox = (w, h, d, r = 0.15) => new RoundedBoxGeometry(w, h, d, 2, r);
function texMat(c, rep, o = {}) {
  return std({ map: T.toTex(c, { repeat: rep }), ...o });
}

export const LAYOUT = {
  fenceX: 30,
  gateZ0: -1,
  gateZ1: 9,
  curbX: 39,
  streetX0: 39,
  streetX1: 57,
  farCurb: 57,
  schoolZ: -42,
};

export function buildWorld(scene) {
  const W = new THREE.Group();
  scene.add(W);
  const R = T.rng(42);
  const dyn = { cars: [], leaves: null, dust: null };

  // ---------- ground ----------
  add(
    W,
    new THREE.PlaneGeometry(90, 110),
    texMat(T.asphalt(5), [10, 12], { roughness: 0.92, color: "#9a9aa2" }),
    [-15, 0, -5],
    { rot: [-Math.PI / 2, 0, 0], cast: false },
  );
  // court markings
  const cc = T.canvas(1024, 1024);
  const cx = cc.getContext("2d");
  cx.strokeStyle = "rgba(245,240,225,0.85)";
  cx.lineWidth = 10;
  cx.strokeRect(80, 80, 864, 864);
  cx.beginPath();
  cx.moveTo(80, 512);
  cx.lineTo(944, 512);
  cx.arc(512, 512, 120, 0, Math.PI * 2);
  cx.stroke();
  cx.beginPath();
  cx.arc(512, 80, 260, 0, Math.PI);
  cx.stroke();
  cx.beginPath();
  cx.arc(512, 944, 260, Math.PI, Math.PI * 2);
  cx.stroke();
  const courtTex = T.toTex(cc);
  courtTex.wrapS = courtTex.wrapT = THREE.ClampToEdgeWrapping;
  add(
    W,
    new THREE.PlaneGeometry(30, 30),
    new THREE.MeshStandardMaterial({ map: courtTex, transparent: true, roughness: 0.9 }),
    [-22, 0.02, 2],
    { rot: [-Math.PI / 2, 0, 0], cast: false },
  );
  // painted hopscotch / color play area
  const pc = T.canvas(512, 512);
  const px = pc.getContext("2d");
  const cols = ["#e85d5d", "#f2b632", "#3fa9f5", "#3fb68b"];
  for (let i = 0; i < 8; i++) {
    px.fillStyle = cols[i % 4];
    px.globalAlpha = 0.75;
    px.fillRect(200 + (i % 2) * 60, 20 + i * 60, 55, 55);
  }
  add(
    W,
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshStandardMaterial({ map: T.toTex(pc), transparent: true, roughness: 0.9 }),
    [5, 0.02, 12],
    { rot: [-Math.PI / 2, 0, 0.3], cast: false },
  );
  // grass strips / planters along the fence
  const grassMat = texMat(T.grass(11), [6, 1]);
  add(W, box(4, 0.4, 70), grassMat, [27, 0.2, -12]);
  add(W, box(4, 0.4, 30), grassMat, [27, 0.2, 27]);

  // ---------- school building ----------
  const brickMat = texMat(T.brick(3), [14, 5], { roughness: 0.85 });
  const bz = LAYOUT.schoolZ;
  add(W, box(84, 24, 16), brickMat, [-10, 12, bz - 8]);
  const trim = std({ color: "#e8e2d6", roughness: 0.6 });
  add(W, box(85, 1.2, 17), trim, [-10, 24.4, bz - 8]);
  add(W, box(85, 0.6, 16.6), trim, [-10, 8.2, bz - 8]);
  add(W, box(85, 0.6, 16.6), trim, [-10, 16.2, bz - 8]);
  add(W, box(85, 1.2, 16.6), std({ color: "#8a8478" }), [-10, 0.6, bz - 8]);
  // windows: instanced frames and glass
  const winGlass = new THREE.MeshStandardMaterial({
    color: "#253a52",
    roughness: 0.08,
    metalness: 0.6,
    emissive: "#ffd9a0",
    emissiveIntensity: 0.0,
  });
  const winFrame = std({ color: "#f4f1ea", roughness: 0.5 });
  const glassI = new THREE.InstancedMesh(box(3.4, 4.4, 0.2), winGlass, 72);
  const frameI = new THREE.InstancedMesh(box(4.0, 5.0, 0.3), winFrame, 72);
  const mullI = new THREE.InstancedMesh(box(0.22, 4.5, 0.4), winFrame, 72);
  const lit = new THREE.InstancedMesh(
    box(3.3, 4.3, 0.1),
    new THREE.MeshBasicMaterial({ color: "#ffe2b0" }),
    72,
  );
  const m4 = new THREE.Matrix4();
  let wi = 0,
    li = 0;
  for (let floor = 0; floor < 3; floor++)
    for (let i = 0; i < 16; i++) {
      const x = -48 + i * 5.2;
      if (floor === 0 && x > -12 && x < 2) continue;
      const y = 4.4 + floor * 8;
      m4.makeTranslation(x, y, bz + 0.05);
      frameI.setMatrixAt(wi, m4);
      m4.makeTranslation(x, y, bz + 0.15);
      glassI.setMatrixAt(wi, m4);
      m4.makeTranslation(x, y, bz + 0.2);
      mullI.setMatrixAt(wi, m4);
      if (R() < 0.35) {
        m4.makeTranslation(x, y, bz + 0.12);
        lit.setMatrixAt(li++, m4);
      }
      wi++;
    }
  for (const im of [glassI, frameI, mullI]) {
    im.count = wi;
    im.receiveShadow = true;
    W.add(im);
  }
  lit.count = li;
  W.add(lit);
  // entrance: steps, doors, canopy, columns, sign
  for (let s = 0; s < 3; s++)
    add(W, box(16, 0.4, 3 - s * 0.8), std({ color: "#b9b2a4" }), [
      -5,
      0.2 + s * 0.4,
      bz + 1.5 - s * 0.4,
    ]);
  add(
    W,
    box(10, 7, 0.4),
    new THREE.MeshStandardMaterial({ color: "#3a5a78", roughness: 0.1, metalness: 0.5 }),
    [-5, 4.6, bz + 0.1],
  );
  add(W, box(0.3, 7, 0.5), winFrame, [-5, 4.6, bz + 0.3]);
  add(W, box(16, 0.8, 6), trim, [-5, 9, bz + 3]);
  for (const x of [-12.5, 2.5])
    add(W, new THREE.CylinderGeometry(0.5, 0.5, 8.6, 16), trim, [x, 4.7, bz + 5.4]);
  const signTex = T.toTex(
    T.sign("WESTBROOK HIGH SCHOOL", {
      w: 2048,
      h: 256,
      bg: "#14365a",
      fg: "#f3e7c4",
      font: "bold 150px serif",
      border: "#c9a44a",
    }),
  );
  add(
    W,
    box(22, 2.75, 0.4),
    [
      std({ color: "#14365a" }),
      std({ color: "#14365a" }),
      std({ color: "#14365a" }),
      std({ color: "#14365a" }),
      std({ map: signTex, roughness: 0.5 }),
      std({ color: "#14365a" }),
    ],
    [-5, 11.4, bz + 0.4],
  );
  // flag pole
  add(
    W,
    new THREE.CylinderGeometry(0.15, 0.2, 22, 10),
    std({ color: "#d8d8d8", metalness: 0.8, roughness: 0.3 }),
    [12, 11, bz + 8],
  );
  const flag = add(
    W,
    new THREE.PlaneGeometry(5, 3, 10, 4),
    std({ color: "#2a62c9", side: THREE.DoubleSide }),
    [14.6, 19.8, bz + 8],
  );
  dyn.flag = flag;
  dyn.flagBase = flag.geometry.attributes.position.array.slice();

  // ---------- trees ----------
  const trunkMat = texMat(T.wood(13, "#6b4428"), [1, 3]);
  const leafMats = ["#4f9a3c", "#5aa845", "#3f8a35", "#e0902c", "#d66a24", "#c9a43a"].map((c) =>
    std({ color: c, roughness: 0.85, flatShading: true }),
  );
  function tree(x, z, s = 1, autumn = false) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(s);
    add(g, new THREE.CylinderGeometry(0.55, 0.8, 9, 10), trunkMat, [0, 4.5, 0]);
    add(g, new THREE.CylinderGeometry(0.25, 0.35, 3, 8), trunkMat, [1, 7.5, 0.3], {
      rot: [0, 0, -0.7],
    });
    const n = 5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + R();
      const r = i === 0 ? 0 : 2.4;
      const sz = i === 0 ? 4.2 : 3 + R() * 0.8;
      const mat = leafMats[autumn ? 3 + Math.floor(R() * 3) : Math.floor(R() * 3)];
      add(g, new THREE.IcosahedronGeometry(sz, 1), mat, [
        Math.cos(a) * r,
        10.5 + (i === 0 ? 1.5 : R() * 1.5),
        Math.sin(a) * r,
      ]);
    }
    W.add(g);
    return g;
  }
  tree(-32, -14, 1.1);
  tree(-6, -24, 1.0);
  tree(14, -20, 1.15);
  tree(-36, 14, 1.0);
  tree(20, 18, 0.95);
  // street trees (autumn) on the sidewalk
  for (const z of [-30, -13, 24, 46]) tree(36.5, z, 0.85, true);
  for (const z of [-22, 8, 34]) tree(59.5, z, 0.8, true);

  // ---------- benches, hoop, bike rack, trash cans ----------
  const woodMat = texMat(T.wood(17, "#9a6a3a"), [2, 1]);
  const metal = std({ color: "#2c3138", metalness: 0.6, roughness: 0.4 });
  function bench(x, z, ry) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    for (let i = 0; i < 3; i++) add(g, box(6, 0.25, 0.55), woodMat, [0, 1.6, -0.6 + i * 0.6]);
    for (let i = 0; i < 2; i++) add(g, box(6, 0.55, 0.2), woodMat, [0, 2.5 + i * 0.7, -1.05]);
    for (const sx of [-2.6, 2.6]) {
      add(g, box(0.25, 1.6, 1.6), metal, [sx, 0.8, -0.3]);
      add(g, box(0.25, 2, 0.2), metal, [sx, 2.6, -1.15]);
    }
    W.add(g);
  }
  bench(-6, -18, 0);
  bench(-26, -8, Math.PI / 2);
  bench(16, -13, -0.3);
  // basketball hoop
  add(W, new THREE.CylinderGeometry(0.3, 0.3, 12, 10), metal, [-22, 6, -14]);
  add(W, box(7, 4.5, 0.3), std({ color: "#f4f1ea" }), [-22, 12, -12.8]);
  add(W, new THREE.TorusGeometry(1.1, 0.1, 8, 20), std({ color: "#e05a1a" }), [-22, 10.6, -11.6], {
    rot: [Math.PI / 2, 0, 0],
  });
  // bike rack + bikes
  for (let i = 0; i < 4; i++) {
    const x = 18 + i * 1.6;
    add(W, new THREE.TorusGeometry(1.2, 0.1, 6, 16, Math.PI), metal, [x, 0, 6], {
      rot: [0, Math.PI / 2, 0],
    });
    if (i % 2 === 0) {
      const bc = ["#d64545", "#2d6cdf"][i / 2];
      const bm = std({ color: bc, metalness: 0.3, roughness: 0.4 });
      for (const dz of [-1.6, 1.6])
        add(
          W,
          new THREE.TorusGeometry(1.0, 0.12, 6, 18),
          std({ color: "#111" }),
          [x + 0.4, 1.0, 6 + dz],
          { rot: [0, Math.PI / 2, 0] },
        );
      add(W, box(0.15, 0.15, 3.2), bm, [x + 0.4, 1.9, 6], { rot: [0.25, 0, 0] });
      add(W, box(0.15, 1.4, 0.15), bm, [x + 0.4, 2.0, 6.9]);
    }
  }
  function trashcan(x, z, c = "#2f6d4a") {
    add(
      W,
      new THREE.CylinderGeometry(0.9, 0.8, 2.6, 16),
      std({ color: c, metalness: 0.3, roughness: 0.5 }),
      [x, 1.3, z],
    );
    add(W, new THREE.CylinderGeometry(0.95, 0.95, 0.25, 16), std({ color: "#222" }), [x, 2.7, z]);
  }
  trashcan(10, -26);
  trashcan(-16, -26, "#2d4f8a");
  trashcan(37.5, -14);

  // ---------- fence + gate ----------
  const fenceMat = std({ color: "#1f2a33", metalness: 0.6, roughness: 0.35 });
  const fx = LAYOUT.fenceX;
  function fenceRun(z0, z1) {
    const n = Math.floor((z1 - z0) / 0.6);
    const bars = new THREE.InstancedMesh(box(0.12, 4.5, 0.12), fenceMat, n);
    for (let i = 0; i < n; i++) {
      m4.makeTranslation(fx, 2.25, z0 + i * 0.6);
      bars.setMatrixAt(i, m4);
    }
    bars.castShadow = true;
    W.add(bars);
    add(W, box(0.2, 0.2, z1 - z0), fenceMat, [fx, 4.3, (z0 + z1) / 2]);
    add(W, box(0.2, 0.2, z1 - z0), fenceMat, [fx, 0.6, (z0 + z1) / 2]);
  }
  fenceRun(-48, LAYOUT.gateZ0);
  fenceRun(LAYOUT.gateZ1, 50);
  for (const z of [LAYOUT.gateZ0, LAYOUT.gateZ1]) {
    add(W, box(1.2, 6, 1.2), brickMat, [fx, 3, z]);
    add(W, new THREE.SphereGeometry(0.6, 12, 8), trim, [fx, 6.4, z]);
  }

  // ---------- sidewalk + street ----------
  const swMat = texMat(T.tiles(7), [2, 30], { roughness: 0.85 });
  add(W, box(9, 0.5, 140), swMat, [34.5, 0.25, 0], { cast: false });
  add(W, box(0.6, 0.55, 140), std({ color: "#c9c4b8" }), [38.8, 0.27, 0], { cast: false });
  const roadTex = T.asphalt(21);
  const rx = roadTex.getContext("2d");
  rx.fillStyle = "rgba(240,200,60,0.9)";
  for (let y = 0; y < 512; y += 64) rx.fillRect(244, y, 10, 40);
  rx.fillRect(262, 0, 0, 0);
  rx.fillStyle = "rgba(240,240,235,0.85)";
  rx.fillRect(12, 0, 8, 512);
  rx.fillRect(492, 0, 8, 512);
  add(
    W,
    new THREE.PlaneGeometry(18, 140),
    texMat(roadTex, [1, 8], { roughness: 0.75, color: "#c8c8cc" }),
    [48, 0.01, 0],
    { rot: [-Math.PI / 2, 0, 0], cast: false },
  );
  // crosswalk
  for (let i = 0; i < 8; i++)
    add(
      W,
      new THREE.PlaneGeometry(1.2, 6),
      std({ color: "#eeeeea", roughness: 0.6 }),
      [40 + i * 2.2, 0.03, -20],
      { rot: [-Math.PI / 2, 0, 0], cast: false },
    );
  add(W, box(7, 0.5, 140), swMat, [60.5, 0.25, 0], { cast: false });
  add(W, box(0.6, 0.55, 140), std({ color: "#c9c4b8" }), [57.2, 0.27, 0], { cast: false });

  // lamp posts, hydrant, bus stop
  const lampMat = std({ color: "#20262c", metalness: 0.7, roughness: 0.35 });
  dyn.lampBulbs = [];
  for (const z of [-40, -18, 4, 30, 52]) {
    add(W, new THREE.CylinderGeometry(0.2, 0.3, 13, 10), lampMat, [38, 6.5, z]);
    add(W, box(2.6, 0.3, 0.4), lampMat, [37, 13, z]);
    const bulb = add(
      W,
      box(1.2, 0.5, 0.9),
      new THREE.MeshStandardMaterial({
        color: "#fff1c8",
        emissive: "#ffd27a",
        emissiveIntensity: 0.0,
      }),
      [36, 12.7, z],
    );
    dyn.lampBulbs.push(bulb);
  }
  add(
    W,
    new THREE.CylinderGeometry(0.45, 0.5, 1.6, 12),
    std({ color: "#c8262a", roughness: 0.45 }),
    [37.8, 1.3, 24],
  );
  add(
    W,
    new THREE.SphereGeometry(0.45, 12, 8),
    std({ color: "#c8262a", roughness: 0.45 }),
    [37.8, 2.1, 24],
  );
  // bus stop shelter
  const glassM = new THREE.MeshStandardMaterial({
    color: "#a8c8e0",
    transparent: true,
    opacity: 0.25,
    roughness: 0.05,
    metalness: 0.3,
  });
  add(W, box(0.2, 7, 8), glassM, [32, 4, -26], { cast: false });
  add(W, box(3, 0.3, 8.6), lampMat, [33.4, 7.6, -26]);
  add(W, box(0.3, 7.6, 0.3), lampMat, [34.8, 3.8, -29.9]);
  add(W, box(0.3, 7.6, 0.3), lampMat, [34.8, 3.8, -22.1]);

  // ---------- shops across the street ----------
  const shops = [
    { z: -40, w: 18, h: 18, c: "#c8794a", name: "BAKERY", awn: ["#d64545", "#f4f1ea"] },
    { z: -21, w: 18, h: 22, c: "#8aa0b4", name: "CITY BANK", awn: null },
    { z: -2, w: 18, h: 16, c: "#d9b26a", name: "CAFE", awn: ["#2f7f4a", "#f4f1ea"] },
    { z: 17, w: 18, h: 20, c: "#9a5a5a", name: "BOOKS", awn: ["#24427a", "#f2d27a"] },
    { z: 36, w: 18, h: 17, c: "#7a8a6a", name: "FLOWERS", awn: ["#e05a8a", "#ffffff"] },
    { z: 55, w: 18, h: 21, c: "#b8a48a", name: "PHARMACY", awn: ["#2f9a6a", "#ffffff"] },
  ];
  for (const s of shops) {
    const g = new THREE.Group();
    g.position.set(64 + 6, 0, s.z);
    const facade = texMat(T.brick(30 + s.z), [4, 4], { color: s.c });
    add(g, box(12, s.h, s.w - 0.4), facade, [0, s.h / 2, 0]);
    add(g, box(12.4, 0.8, s.w), trim, [0, s.h + 0.4, 0]);
    // shop window (warm lit inside)
    add(
      g,
      box(0.3, 5, s.w - 6),
      new THREE.MeshStandardMaterial({
        color: "#6a4a2a",
        emissive: "#ffcf8a",
        emissiveIntensity: 0.55,
        roughness: 0.15,
        metalness: 0.2,
      }),
      [-6.05, 3.6, 0],
    );
    add(g, box(0.4, 5.6, 0.4), trim, [-6.1, 3.6, -(s.w - 6) / 2]);
    add(g, box(0.4, 5.6, 0.4), trim, [-6.1, 3.6, (s.w - 6) / 2]);
    // door
    add(g, box(0.3, 6, 2.6), std({ color: "#2a2018" }), [-6.05, 3, s.w / 2 - 1.8]);
    // upper windows
    for (let fy = 0; fy < Math.floor((s.h - 8) / 5); fy++)
      for (let k = -1; k <= 1; k++) {
        add(g, box(0.3, 2.8, 2.6), winFrame, [-6.05, 10 + fy * 5, k * 5], { cast: false });
        add(
          g,
          box(0.32, 2.4, 2.2),
          new THREE.MeshStandardMaterial({
            color: "#2b3f55",
            roughness: 0.1,
            metalness: 0.5,
            emissive: "#ffd9a0",
            emissiveIntensity: R() < 0.3 ? 0.6 : 0,
          }),
          [-6.1, 10 + fy * 5, k * 5],
          { cast: false },
        );
      }
    // sign
    const st = T.toTex(
      T.sign(s.name, {
        w: 1024,
        h: 200,
        bg: "#1b1b1f",
        fg: "#ffe9b8",
        font: "bold 120px sans-serif",
      }),
    );
    add(
      g,
      box(0.4, 1.8, s.w - 4),
      [
        std({ map: st }),
        std({ map: st }),
        std({ color: "#1b1b1f" }),
        std({ color: "#1b1b1f" }),
        std({ color: "#1b1b1f" }),
        std({ color: "#1b1b1f" }),
      ],
      [-6.3, 7.2, 0],
    );
    if (s.awn) {
      const ac = T.canvas(256, 64);
      const ax = ac.getContext("2d");
      for (let i = 0; i < 8; i++) {
        ax.fillStyle = s.awn[i % 2];
        ax.fillRect(i * 32, 0, 32, 64);
      }
      const at = T.toTex(ac, { repeat: [3, 1] });
      add(g, box(3.4, 0.25, s.w - 2), std({ map: at, roughness: 0.8 }), [-7.4, 6.1, 0], {
        rot: [0, 0, -0.35],
      });
    }
    // plant pots in front
    add(g, new THREE.CylinderGeometry(0.7, 0.55, 1.2, 12), std({ color: "#8a4a2a" }), [
      -7.8,
      0.6 + 0.5,
      -s.w / 2 + 1.4,
    ]);
    add(g, new THREE.IcosahedronGeometry(1.0, 1), leafMats[1], [-7.8, 2.2, -s.w / 2 + 1.4]);
    W.add(g);
  }
  // distant skyline behind the shops and the school
  const skyMat = std({ color: "#9fb0c4", roughness: 1 });
  for (let i = 0; i < 20; i++) {
    const h = 25 + R() * 40;
    add(W, box(12 + R() * 8, h, 12), skyMat, [95 + R() * 20, h / 2, -90 + i * 10], {
      cast: false,
      receive: false,
    });
    add(W, box(12, h * 0.8, 12 + R() * 8), skyMat, [-80 + i * 9, (h * 0.8) / 2, -95 - R() * 20], {
      cast: false,
      receive: false,
    });
  }

  // ---------- cars ----------
  dyn.cars.push(makeCar(W, "#b8b8be", false));
  dyn.cars.push(makeCar(W, "#c23b3b", false));
  dyn.cars.push(makeCar(W, "#2f5fa8", false));
  const parked = [
    [53.5, -34, "#e8e4dc"],
    [53.5, 40, "#4a7a5a"],
    [42.5, -48, "#d8a23a"],
  ];
  for (const [x, z, c] of parked) {
    const car = makeCar(W, c, false);
    car.root.position.set(x, 0, z);
  }
  dyn.limo = makeCar(W, "#0b0c10", true);

  // ---------- falling leaves (instanced, positions from time) ----------
  const leafGeo = new THREE.PlaneGeometry(0.3, 0.22);
  const leaves = new THREE.InstancedMesh(
    leafGeo,
    std({ color: "#e08a2c", side: THREE.DoubleSide, roughness: 0.8 }),
    90,
  );
  leaves.castShadow = false;
  const leafSeeds = [];
  for (let i = 0; i < 90; i++) {
    leafSeeds.push({
      x: 30 + R() * 14,
      z: -20 + R() * 50,
      y0: 8 + R() * 10,
      ph: R() * 100,
      sp: 0.6 + R() * 0.6,
      c: R(),
    });
    leaves.setColorAt(i, new THREE.Color().setHSL(0.06 + R() * 0.06, 0.75, 0.45 + R() * 0.15));
  }
  W.add(leaves);
  dyn.leaves = { mesh: leaves, seeds: leafSeeds };

  // ---------- dust motes in the light ----------
  const dg = new THREE.BufferGeometry();
  const dp = new Float32Array(400 * 3);
  const dseed = [];
  for (let i = 0; i < 400; i++) dseed.push([R(), R(), R(), R()]);
  dg.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  const dc = T.canvas(64);
  const dx = dc.getContext("2d");
  const grad = dx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,240,210,1)");
  grad.addColorStop(1, "rgba(255,240,210,0)");
  dx.fillStyle = grad;
  dx.fillRect(0, 0, 64, 64);
  const dust = new THREE.Points(
    dg,
    new THREE.PointsMaterial({
      size: 0.12,
      map: T.toTex(dc),
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      color: "#ffe2b0",
    }),
  );
  dust.frustumCulled = false;
  W.add(dust);
  dyn.dust = { pts: dust, seeds: dseed };

  return { group: W, dyn };
}

function makeCar(W, color, luxury) {
  const g = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({
    color,
    metalness: luxury ? 0.7 : 0.4,
    roughness: luxury ? 0.18 : 0.35,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  });
  const glass = new THREE.MeshStandardMaterial({
    color: "#0d1218",
    roughness: 0.05,
    metalness: 0.9,
  });
  const chrome = new THREE.MeshStandardMaterial({
    color: "#e8e8ec",
    metalness: 1,
    roughness: 0.15,
  });
  const L = luxury ? 17 : 14.5;
  add(g, rbox(6.2, 2.2, L, 0.6), paint, [0, 1.95, 0]);
  add(g, rbox(5.6, 2.0, L * 0.52, 0.7), paint, [0, 3.7, -L * 0.06]);
  // windows as a slightly inset glass band
  add(g, rbox(5.7, 1.5, L * 0.5, 0.5), glass, [0, 3.8, -L * 0.06]);
  for (const z of [L * 0.34, -L * 0.34])
    for (const x of [-2.75, 2.75]) {
      const w = add(
        g,
        new THREE.CylinderGeometry(1.2, 1.2, 0.9, 20),
        new THREE.MeshStandardMaterial({ color: "#121212", roughness: 0.8 }),
        [x, 1.2, z],
        { rot: [0, 0, Math.PI / 2] },
      );
      add(g, new THREE.CylinderGeometry(0.7, 0.7, 0.95, 16), chrome, [x, 1.2, z], {
        rot: [0, 0, Math.PI / 2],
      });
      w.userData.wheel = true;
    }
  add(g, box(4.4, 0.9, 0.2), chrome, [0, 2.0, L / 2 + 0.02]);
  for (const x of [-2.2, 2.2]) {
    add(
      g,
      box(1.3, 0.5, 0.2),
      new THREE.MeshStandardMaterial({
        color: "#fff",
        emissive: "#fff4d8",
        emissiveIntensity: 1.5,
      }),
      [x, 2.4, L / 2 + 0.02],
    );
    add(
      g,
      box(1.3, 0.45, 0.2),
      new THREE.MeshStandardMaterial({
        color: "#600",
        emissive: "#ff2a2a",
        emissiveIntensity: 0.8,
      }),
      [x, 2.5, -L / 2 - 0.02],
    );
  }
  add(g, box(6.3, 0.2, L * 0.9), chrome, [0, 1.15, 0]);
  let door = null;
  if (luxury) {
    // rear door on the curb side (-x), hinged at its front edge
    const hinge = new THREE.Group();
    hinge.position.set(-3.12, 0, -L * 0.02);
    g.add(hinge);
    add(hinge, rbox(0.25, 3.6, 3.6, 0.1), paint, [0, 2.9, -1.8]);
    add(hinge, box(0.1, 0.12, 0.8), chrome, [-0.15, 3.1, -3.0]);
    door = hinge;
    // hood ornament
    add(g, new THREE.SphereGeometry(0.2, 10, 8), chrome, [0, 3.2, L / 2 - 0.6]);
  }
  W.add(g);
  return { root: g, door, L };
}

// sky dome with gradient, sun glow and soft procedural clouds
export function makeSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color("#4a86c8") },
      horizon: { value: new THREE.Color("#cfe3f2") },
      sunDir: { value: new THREE.Vector3(0.3, 0.4, 0.5).normalize() },
      sunColor: { value: new THREE.Color("#fff2d0") },
      cloudCol: { value: new THREE.Color("#ffffff") },
      time: { value: 0 },
      cloudAmt: { value: 0.5 },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
    fragmentShader: `
      uniform vec3 top, horizon, sunDir, sunColor, cloudCol; uniform float time, cloudAmt; varying vec3 vDir;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.03; a*=0.5; } return s; }
      void main(){
        vec3 d = normalize(vDir);
        float y = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(horizon, top, pow(y, 0.55));
        float sd = max(dot(d, normalize(sunDir)), 0.0);
        col += sunColor * (pow(sd, 400.0) * 6.0 + pow(sd, 12.0) * 0.35 + pow(sd, 3.0) * 0.12);
        if (d.y > 0.0) {
          vec2 uv = d.xz / (d.y + 0.18) * 1.6 + vec2(time * 0.01, 0.0);
          float c = smoothstep(0.55 - cloudAmt * 0.25, 0.85, fbm(uv));
          vec3 cc = mix(cloudCol * 0.85, cloudCol * 1.1 + sunColor * 0.25 * pow(sd, 4.0), fbm(uv * 1.7 + 3.0));
          col = mix(col, cc, c * smoothstep(0.0, 0.15, d.y) * 0.85);
        }
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), mat);
  m.frustumCulled = false;
  m.renderOrder = -1;
  return m;
}
