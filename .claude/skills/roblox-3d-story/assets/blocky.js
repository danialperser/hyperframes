// Reusable Roblox-style helpers for HyperFrames + Three.js. Pure functions of time: no clock, no Math.random.
import * as THREE from "./three.module.js";

export function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const smooth = (a, b, t) => {
  const x = clamp01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
export const lerp = (a, b, k) => a + (b - a) * k;

const plastic = (color) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.0 });

function box(w, h, d, color, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), plastic(color));
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

// A blocky figure: torso, head with face, two arms, two legs. Joints are pivots so limbs swing.
export function makeBlocky({ shirt = 0x2f7de1, pants = 0x2a2d3a, skin = 0xf2c14e } = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const torso = box(1.6, 1.8, 0.8, shirt);
  torso.position.y = 2.1;
  body.add(torso);
  const head = box(1.3, 1.2, 1.2, skin);
  head.position.y = 3.6;
  body.add(head);
  const faceMat = new THREE.MeshBasicMaterial({ color: 0x1b1b1b });
  for (const x of [-0.28, 0.28]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.02), faceMat);
    eye.position.set(x, 3.7, 0.61);
    body.add(eye);
  }
  const smile = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.09, 0.02), faceMat);
  smile.position.set(0, 3.38, 0.61);
  body.add(smile);
  const limb = (w, h, color, x, y) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    const m = box(w, h, 0.8, color);
    m.position.y = -h / 2;
    pivot.add(m);
    body.add(pivot);
    return pivot;
  };
  const armL = limb(0.8, 1.8, skin, -1.2, 2.95);
  const armR = limb(0.8, 1.8, skin, 1.2, 2.95);
  const legL = limb(0.78, 1.2, pants, -0.4, 1.2);
  const legR = limb(0.78, 1.2, pants, 0.4, 1.2);
  root.userData = { body, head, armL, armR, legL, legR };
  return root;
}

// Walk cycle; `speed` 0 = idle. phase is cycle position in radians.
export function pose(fig, { phase = 0, speed = 0, wave = 0, jump = 0, cheer = 0 } = {}) {
  const { body, head, armL, armR, legL, legR } = fig.userData;
  const s = Math.sin(phase) * speed;
  legL.rotation.x = s * 0.9;
  legR.rotation.x = -s * 0.9;
  armL.rotation.x = -s * 0.8;
  armR.rotation.x = s * 0.8;
  armR.rotation.z = -wave * (2.4 + Math.sin(phase * 3) * 0.35);
  armL.rotation.z = cheer * 2.6;
  if (cheer) armR.rotation.z = -cheer * 2.6;
  body.position.y = Math.abs(Math.cos(phase)) * speed * 0.18 + jump;
  head.rotation.y = Math.sin(phase * 0.5) * 0.12 * (1 - speed);
}

// Baseplate with studs, like the classic Roblox template.
export function makeBaseplate(size = 120, color = 0x3f9b4d) {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.BoxGeometry(size, 1, size), plastic(color));
  plate.position.y = -0.5;
  plate.receiveShadow = true;
  g.add(plate);
  const n = 40;
  const studs = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.45, 0.45, 0.25, 12),
    plastic(color),
    n * n,
  );
  const m = new THREE.Matrix4();
  const step = 3;
  let i = 0;
  for (let x = 0; x < n; x++)
    for (let z = 0; z < n; z++) {
      m.setPosition((x - n / 2) * step + 1.5, 0.12, (z - n / 2) * step + 1.5);
      studs.setMatrixAt(i++, m);
    }
  studs.receiveShadow = true;
  g.add(studs);
  return g;
}

// Deterministic cluster of blocky trees / bricks around the set.
export function makeProps(seed = 1) {
  const g = new THREE.Group();
  for (let i = 0; i < 22; i++) {
    const a = hash(seed + i) * Math.PI * 2;
    const r = 14 + hash(seed + i * 7) * 30;
    const h = 3 + hash(seed + i * 3) * 4;
    const tree = new THREE.Group();
    const trunk = box(1, h, 1, 0x7a4a26);
    trunk.position.y = h / 2;
    const leaf = box(4, 3.5, 4, i % 3 ? 0x2e8b3d : 0x3fb04f);
    leaf.position.y = h + 1.2;
    tree.add(trunk, leaf);
    tree.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    tree.rotation.y = hash(i) * 3;
    g.add(tree);
  }
  return g;
}

// Golden crown prop (blocks) for story payoffs.
export function makeCrown() {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({
    color: 0xffc533,
    roughness: 0.35,
    metalness: 0.15,
    emissive: 0xaa7700,
    emissiveIntensity: 0.6,
  });
  const band = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 1.8), gold);
  band.castShadow = true;
  g.add(band);
  for (const [x, z] of [
    [-0.75, -0.75],
    [0.75, -0.75],
    [-0.75, 0.75],
    [0.75, 0.75],
    [0, 0],
  ]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.7, 0.35), gold);
    p.position.set(x, 0.6, z);
    p.castShadow = true;
    g.add(p);
  }
  return g;
}

// Renderer + sky + lights. Returns everything needed to draw a frame.
export function makeStage(canvas, width, height, { sky = 0x8ed1ff } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(sky);
  scene.fog = new THREE.Fog(sky, 60, 140);
  const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 300);
  const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x3b5d34, 0.9);
  const sun = new THREE.DirectionalLight(0xfff0d0, 2.6);
  sun.position.set(25, 40, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -30,
    right: 30,
    top: 30,
    bottom: -30,
    near: 1,
    far: 120,
  });
  sun.shadow.bias = -0.0005;
  const rim = new THREE.PointLight(0x6fa8ff, 0, 40, 1.5);
  scene.add(hemi, sun, sun.target, rim);
  return { renderer, scene, camera, hemi, sun, rim };
}
