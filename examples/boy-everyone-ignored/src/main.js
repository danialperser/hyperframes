// Engine: builds the world and cast, precomputes motion, renders any time t deterministically with a custom post chain.
import * as THREE from "three";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { makeCharacter, applyPose, setFace, makeProp } from "./character.js";
import { CAST, EXPR } from "./cast.js";
import { buildWorld, makeSky } from "./world.js";
import { idle, walk, ACTIONS, mixPose, smooth, lerp, clamp, easeIO, hash } from "./anim.js";
import { CHOR, MOODS, SHOTS, FADES, PAPER, limoAt, doorAngle, trafficAt } from "./story.js";
import { WORDS } from "./timings.js";
import * as T from "./tex.js";

const W = 1080,
  H = 1920;

export async function start(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, W / H, 0.3, 900);
  const sky = makeSky();
  scene.add(sky);
  scene.fog = new THREE.FogExp2("#cfe0ee", 0.004);

  // environments (CC0 Poly Haven HDRIs via three.js examples)
  const pm = new THREE.PMREMGenerator(renderer);
  const loader = new RGBELoader();
  const envs = {};
  for (const [k, f] of [
    ["royal", "royal_esplanade_1k"],
    ["venice", "venice_sunset_1k"],
    ["spruit", "spruit_sunrise_1k"],
  ]) {
    const hdr = await loader.loadAsync(`assets/env/${f}.hdr`);
    envs[k] = pm.fromEquirectangular(hdr).texture;
    hdr.dispose();
  }

  const sun = new THREE.DirectionalLight("#ffffff", 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, {
    left: -22,
    right: 22,
    top: 22,
    bottom: -22,
    near: 1,
    far: 220,
  });
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight("#cfe3ff", "#6b5a48", 0.4);
  scene.add(hemi);
  const rim = new THREE.DirectionalLight("#9cc8ff", 0.0);
  scene.add(rim, rim.target);

  const { dyn } = buildWorld(scene);

  // ---------- cast ----------
  const chars = {};
  let seed = 1;
  for (const id in CHOR) {
    const c = makeCharacter(CAST[CHOR[id].cast], seed++);
    scene.add(c.root);
    chars[id] = c;
    c.props = (CHOR[id].props || []).map(([t0, t1, kind, hand]) => {
      const p = makeProp(kind === "stack" ? "folder" : kind);
      if (kind === "stack") {
        p.traverse(
          (m) =>
            m.isMesh &&
            (m.material = new THREE.MeshStandardMaterial({ color: "#f4f2ea", roughness: 0.8 })),
        );
      }
      (hand === "R" ? c.J.handR : c.J.handL).add(p);
      if (kind === "phone") p.rotation.set(-0.3, 0, 0);
      if (kind === "cane") p.rotation.set(0.1, 0, 0);
      if (kind === "envelope") p.rotation.set(0.6, hand === "R" ? -0.4 : 0.4, 0);
      if (kind === "folder" || kind === "stack") p.rotation.set(0, Math.PI / 2, 0);
      p.userData = { t0, t1, kind };
      return p;
    });
  }
  // cane lying on the sidewalk after the fall
  const groundCane = makeProp("cane");
  groundCane.rotation.set(Math.PI / 2, 0, 1.2);
  groundCane.position.set(35.8, 0.6, 14.9);
  scene.add(groundCane);

  // papers
  const paperTexC = T.canvas(128, 160);
  const px = paperTexC.getContext("2d");
  px.fillStyle = "#fbfaf5";
  px.fillRect(0, 0, 128, 160);
  px.fillStyle = "#9aa3b0";
  for (let y = 22; y < 150; y += 10) px.fillRect(12, y, 104 - (y % 30), 3);
  px.fillStyle = "#c23b3b";
  px.fillRect(12, 8, 50, 6);
  const paperMat = new THREE.MeshStandardMaterial({
    map: T.toTex(paperTexC),
    side: THREE.DoubleSide,
    roughness: 0.85,
  });
  const R = T.rng(77);
  const papers = [];
  for (let i = 0; i < PAPER.count; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.1), paperMat);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    let x, z;
    do {
      x = 32.4 + R() * 4.0;
      z = 11.4 + R() * 3.4;
    } while (Math.hypot(x - 34.2, z - 12.6) < 0.9);
    papers.push({
      m,
      end: [x, 0.04, z],
      dur: 0.7 + R() * 0.7,
      spin: (R() - 0.5) * 8,
      sway: R() * 6,
      yaw: R() * 6,
      h: 1 + R() * 2.5,
    });
  }
  papers.sort(
    (a, b) =>
      Math.hypot(a.end[0] - 33.4, a.end[2] - 13) - Math.hypot(b.end[0] - 33.4, b.end[2] - 13),
  );
  papers.forEach((p, i) => (p.pick = PAPER.pick0 + i * PAPER.pickStep));

  // ---------- precompute motion ----------
  const DT = 1 / 120,
    N = Math.ceil(30.5 / DT);
  const tracks = {};
  const posAt = (keys, t) => {
    let prev = keys[0];
    if (t <= prev[0]) return [prev[1], prev[2]];
    for (let i = 1; i < keys.length; i++) {
      const k = keys[i];
      if (k[3] === "cut") {
        if (t < k[0]) return [prev[1], prev[2]];
        prev = k;
        continue;
      }
      if (t < k[0]) {
        const u = (t - prev[0]) / (k[0] - prev[0]);
        return [lerp(prev[1], k[1], u), lerp(prev[2], k[2], u)];
      }
      prev = k;
    }
    return [prev[1], prev[2]];
  };
  const isCutNear = (keys, t) =>
    keys.some((k) => k[3] === "cut" && t >= k[0] && t < k[0] + DT * 1.5);
  const angTo = (a, b) => {
    let d = b - a;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return d;
  };
  for (const id in CHOR) {
    const C = CHOR[id];
    const xs = new Float32Array(N),
      zs = new Float32Array(N),
      sp = new Float32Array(N),
      ph = new Float32Array(N),
      yw = new Float32Array(N);
    let phase = 0,
      yaw = (C.face && C.face[0][1]) || 0;
    const scale = CAST[C.cast].scale || 1;
    for (let i = 0; i < N; i++) {
      const t = i * DT;
      const [x, z] = posAt(C.path, t);
      const [x2, z2] = posAt(C.path, t + DT);
      const cut = isCutNear(C.path, t + DT) || isCutNear(C.path, t);
      let vx = (x2 - x) / DT,
        vz = (z2 - z) / DT;
      if (cut) vx = vz = 0;
      const speed = Math.hypot(vx, vz);
      xs[i] = x;
      zs[i] = z;
      sp[i] = speed;
      const amp = clamp(speed / 4.0, 0, 1.6);
      let md = "neutral";
      for (const m of C.mood || []) if (t >= m[0] && t < m[1]) md = m[2];
      const cyc =
        (amp < 1 ? 3.7 : 3.7 + (amp - 1) * 4) *
        scale *
        (md === "old" ? 0.55 : md === "sad" ? 0.82 : 1);
      phase += (2 * Math.PI * speed * DT) / cyc;
      ph[i] = phase;
      // facing
      let target = null;
      if (speed > 0.35) target = Math.atan2(vx, vz);
      else {
        const lk = (C.look || []).find((l) => t >= l[0] && t < l[1]);
        if (lk && lk[2] && tracks[lk[2]]) {
          const o = tracks[lk[2]];
          target = Math.atan2(o.x[i] - x, o.z[i] - z);
        } else if (lk && lk[2] && CHOR[lk[2]]) {
          const [ox, oz] = posAt(CHOR[lk[2]].path, t);
          target = Math.atan2(ox - x, oz - z);
        } else if (C.face) {
          let f = null;
          for (const k of C.face) if (t >= k[0]) f = k[1];
          target = f;
        }
      }
      if (cut && C.face) {
        let f = null;
        for (const k of C.face) if (t + DT >= k[0]) f = k[1];
        if (f !== null) yaw = f;
      }
      if (target !== null) yaw += angTo(yaw, target) * Math.min(1, DT * (speed > 5 ? 10 : 6));
      yw[i] = yaw;
    }
    tracks[id] = { x: xs, z: zs, speed: sp, phase: ph, yaw: yw };
  }
  const idx = (t) => Math.max(0, Math.min(N - 1, Math.round(t / DT)));

  // ---------- post chain ----------
  const rtScene = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 0 });
  rtScene.depthTexture = new THREE.DepthTexture(W, H);
  rtScene.depthTexture.type = THREE.UnsignedIntType;
  const rtA = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
  const dofMat = new THREE.ShaderMaterial({
    uniforms: {
      tColor: { value: rtScene.texture },
      tDepth: { value: rtScene.depthTexture },
      near: { value: 0.3 },
      far: { value: 900 },
      focus: { value: 10 },
      aperture: { value: 0 },
      res: { value: new THREE.Vector2(W, H) },
      dir: { value: new THREE.Vector2(0, 0) },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `
      uniform sampler2D tColor, tDepth; uniform float near, far, focus, aperture; uniform vec2 res, dir; varying vec2 vUv;
      float lin(float d){ return near * far / (far - d * (far - near)); }
      float coc(vec2 uv){ float z = lin(texture2D(tDepth, uv).r); return clamp(aperture * abs(1.0 / focus - 1.0 / z) * focus * 9.0, 0.0, 14.0); }
      void main(){
        vec3 c0 = texture2D(tColor, vUv).rgb;
        float zc = lin(texture2D(tDepth, vUv).r);
        float c = coc(vUv);
        vec3 acc = c0; float wsum = 1.0;
        if (aperture > 0.001) {
          for (int i = 1; i < 22; i++) {
            float fi = float(i);
            float r = sqrt(fi / 22.0) * 14.0;
            float a = fi * 2.39996;
            vec2 o = vec2(cos(a), sin(a)) * r;
            vec2 uv = vUv + o / res;
            float zs = lin(texture2D(tDepth, uv).r);
            float cs = clamp(aperture * abs(1.0 / focus - 1.0 / zs) * focus * 9.0, 0.0, 14.0);
            float spread = zs < zc - 0.05 ? cs : min(cs, c + 1.0);
            float w = smoothstep(r - 1.5, r + 0.5, spread);
            acc += texture2D(tColor, uv).rgb * w; wsum += w;
          }
        }
        vec3 col = acc / wsum;
        if (length(dir) > 0.0001) {
          vec3 mb = vec3(0.0);
          for (int i = 0; i < 9; i++) { float f = float(i) / 8.0 - 0.5; mb += texture2D(tColor, vUv + dir * f).rgb; }
          col = mix(col, mb / 9.0, 0.9);
        }
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const dofQuad = new FullScreenQuad(dofMat);
  const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.35, 0.5, 1.15);
  const finalMat = new THREE.ShaderMaterial({
    uniforms: {
      tColor: { value: rtA.texture },
      exposure: { value: 1 },
      temp: { value: 0 },
      sat: { value: 1 },
      contrast: { value: 1 },
      fade: { value: 0 },
      frame: { value: 0 },
      res: { value: new THREE.Vector2(W, H) },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `
      uniform sampler2D tColor; uniform float exposure, temp, sat, contrast, fade, frame; uniform vec2 res; varying vec2 vUv;
      vec3 aces(vec3 x){ x /= 0.6; return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + frame * 0.618) * 43758.5453); }
      vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
      void main(){
        vec2 uv = vUv;
        vec2 cc = uv - 0.5;
        float ca = dot(cc, cc) * 0.004;
        vec3 col = vec3(texture2D(tColor, uv + cc * ca).r, texture2D(tColor, uv).g, texture2D(tColor, uv - cc * ca).b);
        col *= exposure;
        col *= vec3(1.0 + temp, 1.0 + temp * 0.2, 1.0 - temp);
        col = aces(col);
        float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col = mix(vec3(l), col, sat);
        // split toning: cool shadows, warm highlights
        col += (vec3(-0.012, 0.004, 0.02) * (1.0 - smoothstep(0.0, 0.45, l))) + vec3(0.02, 0.008, -0.015) * smoothstep(0.5, 1.0, l);
        col = clamp((col - 0.5) * contrast + 0.5, 0.0, 1.0);
        float v = smoothstep(0.95, 0.25, length(cc * vec2(1.0, 0.75)));
        col *= mix(0.68, 1.0, v);
        col = toSRGB(col);
        col += (h(uv * res) - 0.5) * 0.028;
        col = mix(col, vec3(0.0), fade);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const finalQuad = new FullScreenQuad(finalMat);

  // ---------- helpers for shots ----------
  const tmp = new THREE.Vector3();
  const partOf = { head: "head", chest: "chest", handR: "handR", handL: "handL", root: null };
  const helper = {
    v: (x, y, z) => new THREE.Vector3(x, y, z),
    mix: lerp,
    ease: easeIO,
    at: (id, part) => {
      const c = chars[id];
      if (part === "root") return c.root.position.clone();
      if (part === "card") {
        const p = c.props.find((q) => q.userData.kind === "envelope");
        return p.children[0].getWorldPosition(new THREE.Vector3());
      }
      return c.J[partOf[part]].getWorldPosition(new THREE.Vector3());
    },
    yaw: (id) => chars[id].root.rotation.y,
    orbit: (T, yaw, pitch, dist) => (
      (dist *= 2.0),
      new THREE.Vector3(
        T.x + Math.sin(yaw) * Math.cos(pitch) * dist,
        T.y + Math.sin(pitch) * dist,
        T.z + Math.cos(yaw) * Math.cos(pitch) * dist,
      )
    ),
    car: () => dyn.limo.root.position,
  };

  const inRange = (r, t) => r.some(([a, b]) => t >= a && t < b);
  const exprAt = (C, t) => {
    let cur = C.expr ? C.expr[0] : [0, "neutral"];
    for (const e of C.expr || []) if (t >= e[0]) cur = e;
    return { ...EXPR[cur[1]], ...(cur[2] || {}) };
  };
  const wordOpen = (t) => {
    for (const w of WORDS)
      if (t >= w.s && t < w.e)
        return (
          Math.sin(Math.PI * clamp((t - w.s) / (w.e - w.s))) *
          (0.55 + 0.45 * Math.abs(Math.sin(t * 23)))
        );
    return 0;
  };

  function poseChar(id, t) {
    const C = CHOR[id];
    const c = chars[id];
    const vis = inRange(C.vis, t);
    c.root.visible = vis;
    if (!vis) return;
    const i = idx(t);
    const tr = tracks[id];
    c.root.position.set(tr.x[i], 0, tr.z[i]);
    c.root.rotation.y = tr.yaw[i];
    const speed = tr.speed[i];
    let mood = "neutral";
    for (const m of C.mood || []) if (t >= m[0] && t < m[1]) mood = m[2];
    const amp = clamp(speed / 4.0, 0, 1.6);
    let pose = mixPose(
      idle(
        t,
        hash(id.length * 3.1) * 10,
        mood === "old" ? "old" : mood === "sad" ? "sad" : "neutral",
      ),
      walk(tr.phase[i], Math.max(amp, 0.35), mood),
      smooth(0.15, 0.9, speed),
    );
    for (const a of C.acts || []) {
      const [t0, t1, name, params = {}, fi = 0.25, fo = 0.25, cap = 1] = a;
      if (t < t0 - 0.001 || t > t1 + fo) continue;
      let w = fi > 0 ? smooth(t0, t0 + fi, t) : t >= t0 ? 1 : 0;
      if (t > t1) w *= 1 - smooth(t1, t1 + fo, t);
      w *= cap;
      if (w > 0) pose = mixPose(pose, ACTIONS[name](Math.max(0, t - t0), params), w);
    }
    applyPose(c, pose);
    // face
    const e = exprAt(C, t);
    if ((C.talk || []).some(([a, b]) => t >= a && t < b)) {
      e.mouth = "talk";
      e.open = id === "haleSuit" ? wordOpen(t) : 0.5 + 0.5 * Math.sin(t * 19) * Math.sin(t * 7.3);
    }
    if (e.mouth === "laugh") e.open = 0.55 + 0.45 * Math.abs(Math.sin(t * 8.5));
    if (!e.squint && e.eye > 0.2) {
      const bp = (t + hash(seed + id.length) * 3) % 3.4;
      if (bp < 0.14) e.eye = e.eye * (1 - Math.sin((Math.PI * bp) / 0.14));
    }
    setFace(c, e);
    for (const p of c.props) p.visible = t >= p.userData.t0 && t < p.userData.t1;
  }

  function applyMood(t) {
    let m = MOODS[0];
    for (const x of MOODS) if (t >= x.t0) m = x;
    scene.environment = envs[m.env];
    scene.environmentIntensity = m.envI;
    const dir = new THREE.Vector3(
      Math.cos(m.sunEl) * Math.sin(m.sunAz),
      Math.sin(m.sunEl),
      Math.cos(m.sunEl) * Math.cos(m.sunAz),
    );
    sun.color.set(m.sunCol);
    sun.intensity = m.sunI;
    hemi.intensity = m.hemiI;
    sky.material.uniforms.top.value.set(m.top);
    sky.material.uniforms.horizon.value.set(m.horizon);
    sky.material.uniforms.sunDir.value.copy(dir);
    sky.material.uniforms.sunColor.value.set(m.sunCol);
    sky.material.uniforms.time.value = t;
    sky.material.uniforms.cloudAmt.value = m.clouds;
    scene.fog.color.set(m.fog);
    scene.fog.density = m.fogD;
    finalMat.uniforms.exposure.value = m.exposure;
    finalMat.uniforms.temp.value = m.temp;
    finalMat.uniforms.sat.value = m.sat;
    finalMat.uniforms.contrast.value = m.contrast;
    bloom.strength = m.bloom;
    for (const b of dyn.lampBulbs) b.material.emissiveIntensity = m.lamps * 2;
    return { m, dir };
  }

  // Occluder cheat: per shot, hide characters (not in shot.keep) that stand between camera and subject.
  const hiddenCache = new Map();
  const seg = new THREE.Line3(),
    cp = new THREE.Vector3();
  function computeHidden(shot) {
    const hide = new Set();
    if (shot.keep === "all") return hide;
    const keep = new Set(shot.keep || []);
    for (const id of shot.hide || []) hide.add(id);
    for (const f of [0.08, 0.5, 0.92]) {
      const tt = lerp(shot.t0, shot.t1, f);
      for (const id in CHOR) poseChar(id, tt);
      scene.updateMatrixWorld(true);
      const cam = shot.f(helper, f, tt);
      const target = cam.focus || cam.look;
      seg.set(cam.pos, target);
      const L = cam.pos.distanceTo(target);
      for (const id in chars) {
        if (keep.has(id) || !chars[id].root.visible) continue;
        const c = chars[id];
        const pts = [
          "head",
          "chest",
          "handR",
          "handL",
          "elR",
          "elL",
          "shR",
          "shL",
          "kneeL",
          "kneeR",
        ].map((j) => c.J[j].getWorldPosition(new THREE.Vector3()));
        for (const p of pts) {
          const u = seg.closestPointToPointParameter(p, true);
          seg.at(u, cp);
          if (u * L < L - 1.0 && cp.distanceTo(p) < 1.6) {
            hide.add(id);
            break;
          }
        }
      }
    }
    return hide;
  }

  function renderAt(t) {
    t = Math.min(29.999, Math.max(0, t));
    const { m, dir } = applyMood(t);
    for (const id in CHOR) poseChar(id, t);
    // limo + door
    const L = limoAt(t);
    dyn.limo.root.position.set(L.x, 0, L.z);
    dyn.limo.root.visible = t >= 20.2;
    dyn.limo.door.rotation.y = doorAngle(t);
    dyn.limo.root.traverse((o) => o.userData.wheel && (o.rotation.x = -L.dist / 1.2));
    dyn.cars.forEach((car, i) => {
      const c = trafficAt(i, t);
      car.root.position.set(c.x, 0, c.z);
      car.root.rotation.y = c.yaw;
    });
    groundCane.visible = t >= 10.48 && t < 20.25;
    // flag wave
    const fp = dyn.flag.geometry.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const x0 = dyn.flagBase[i * 3];
      const k = (x0 + 2.5) / 5;
      fp.setZ(i, Math.sin(x0 * 1.6 - t * 5) * 0.35 * k);
    }
    fp.needsUpdate = true;
    // leaves
    const lm = dyn.leaves.mesh;
    const M = new THREE.Matrix4(),
      Q = new THREE.Quaternion(),
      E = new THREE.Euler();
    dyn.leaves.seeds.forEach((s, i) => {
      const life = 6;
      const u = ((t * s.sp + s.ph) % life) / life;
      const y = s.y0 * (1 - u) + 0.05;
      E.set(t * 2 + s.ph, t * 1.3 + s.ph, Math.sin(t * 3 + s.ph));
      Q.setFromEuler(E);
      M.compose(
        new THREE.Vector3(
          s.x + Math.sin(t * 1.3 + s.ph) * 1.2 - u * 3,
          y,
          s.z + Math.cos(t * 0.9 + s.ph) * 0.8,
        ),
        Q,
        new THREE.Vector3(1, 1, 1).multiplyScalar(m.leaves > 0 ? 1 : 0.0001),
      );
      lm.setMatrixAt(i, M);
    });
    lm.instanceMatrix.needsUpdate = true;
    // papers
    for (const p of papers) {
      const m2 = p.m;
      if (t < PAPER.t || t >= 20.25) {
        m2.visible = false;
        continue;
      }
      m2.visible = true;
      const lt = t - PAPER.t;
      const k = clamp(lt / p.dur);
      const [fx, fy, fz] = PAPER.from;
      const [ex, ey, ez] = p.end;
      m2.position.set(
        lerp(fx, ex, k) + Math.sin(lt * 5 + p.sway) * 0.3 * (1 - k),
        lerp(fy, ey, k) + Math.sin(Math.PI * k) * p.h * 0.6,
        lerp(fz, ez, k),
      );
      m2.rotation.set(
        lerp(-0.3, -Math.PI / 2, k) + Math.sin(lt * 7 + p.sway) * 0.8 * (1 - k),
        p.yaw + p.spin * lt * (1 - k),
        Math.sin(lt * 6) * 0.5 * (1 - k),
      );
      if (t >= p.pick) {
        const kk = clamp((t - p.pick) / 0.22);
        const hp = chars.leo.J.handR.getWorldPosition(tmp);
        m2.position.lerp(hp, kk);
        if (kk >= 1) m2.visible = false;
      }
    }
    const picked = papers.filter((p) => t >= p.pick + 0.22).length;
    const leoStack = chars.leo.props.find((p) => p.userData.kind === "stack");
    if (leoStack) leoStack.scale.set(1, 0.2 + 0.8 * (picked / papers.length), 1);
    // dust motes around the camera focus
    scene.updateMatrixWorld(true);

    // camera
    const shot = SHOTS.find((s) => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
    const k = clamp((t - shot.t0) / (shot.t1 - shot.t0));
    const cam = shot.f(helper, k, t);
    const si = SHOTS.indexOf(shot);
    if (!hiddenCache.has(si)) {
      hiddenCache.set(si, computeHidden(shot));
      for (const id in CHOR) poseChar(id, t);
      scene.updateMatrixWorld(true);
    }
    for (const id of hiddenCache.get(si)) chars[id].root.visible = false;
    camera.position.copy(cam.pos);
    camera.fov = cam.fov;
    camera.updateProjectionMatrix();
    camera.lookAt(cam.look);
    // subtle handheld drift
    camera.rotation.z += Math.sin(t * 0.9) * 0.004;
    camera.rotateX(Math.sin(t * 1.3 + 1) * 0.002);
    camera.rotateY(Math.sin(t * 1.1 + 2) * 0.002);
    camera.updateMatrixWorld(true);

    // the scholarship card always turns its face to the lens (readability cheat)
    for (const id of ["leo", "haleSuit"])
      for (const p of chars[id].props)
        if (p.userData.kind === "envelope" && p.visible) {
          const wp = p.getWorldPosition(new THREE.Vector3());
          const m4 = new THREE.Matrix4().lookAt(camera.position, wp, new THREE.Vector3(0, 1, 0));
          const q = new THREE.Quaternion()
            .setFromRotationMatrix(m4)
            .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, 0, 0.12)));
          const pq = p.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
          p.quaternion.copy(pq.multiply(q));
        }
    scene.updateMatrixWorld(true);
    // sun + shadows follow the subject
    const focusP = cam.focus || cam.look;
    sun.target.position.copy(focusP);
    sun.position.copy(focusP).addScaledVector(dir, 90);
    sun.shadow.camera.updateProjectionMatrix();
    rim.position.copy(focusP).addScaledVector(new THREE.Vector3(-dir.x, 0.4, -dir.z), 50);
    rim.target.position.copy(focusP);
    rim.intensity = 0.6;

    // dust
    const dp = dyn.dust.pts.geometry.attributes.position;
    dyn.dust.seeds.forEach((s, i) => {
      dp.setXYZ(
        i,
        focusP.x + (s[0] - 0.5) * 16 + Math.sin(t * 0.3 + s[3] * 9) * 0.5,
        0.5 + s[1] * 8 + Math.sin(t * 0.5 + s[3] * 7) * 0.3,
        focusP.z + (s[2] - 0.5) * 16 + Math.cos(t * 0.4 + s[3] * 5) * 0.5,
      );
    });
    dp.needsUpdate = true;
    dyn.dust.pts.material.opacity = 0.55 * m.dust;

    // render
    renderer.setRenderTarget(rtScene);
    renderer.render(scene, camera);
    const focusDist = cam.focus ? camera.position.distanceTo(cam.focus) : 30;
    dofMat.uniforms.focus.value = focusDist;
    dofMat.uniforms.aperture.value = cam.aperture || 0;
    dofMat.uniforms.near.value = camera.near;
    dofMat.uniforms.far.value = camera.far;
    dofMat.uniforms.dir.value.set(...(cam.blur || [0, 0]));
    renderer.setRenderTarget(rtA);
    dofQuad.render(renderer);
    bloom.render(renderer, null, rtA, 0, false);
    let fade = 0;
    for (const [a, b, f0, f1] of FADES)
      if (t >= a && t <= b) fade = lerp(f0, f1, easeIO(clamp((t - a) / (b - a))));
    finalMat.uniforms.fade.value = fade;
    finalMat.uniforms.frame.value = Math.round(t * 30);
    renderer.setRenderTarget(null);
    finalQuad.render(renderer);
  }

  renderAt.steps = () => {
    const out = {};
    for (const id in tracks) {
      const tr = tracks[id];
      const ev = [];
      for (let i = 1; i < N; i++) {
        const t = i * DT;
        if (!inRange(CHOR[id].vis, t) || tr.speed[i] < 0.3) continue;
        if (Math.floor(tr.phase[i] / Math.PI) !== Math.floor(tr.phase[i - 1] / Math.PI))
          ev.push([
            +t.toFixed(3),
            +tr.speed[i].toFixed(2),
            +tr.x[i].toFixed(1),
            +tr.z[i].toFixed(1),
          ]);
      }
      out[id] = ev;
    }
    return out;
  };
  renderAt.debug = (t) => {
    renderAt(t);
    const out = {
      cam: [camera.position.x, camera.position.y, camera.position.z],
      dir: camera.getWorldDirection(new THREE.Vector3()).toArray(),
      fov: camera.fov,
      chars: {},
      limo: [dyn.limo.root.position.x, dyn.limo.root.position.z],
    };
    for (const id in chars)
      if (chars[id].root.visible)
        out.chars[id] = [
          chars[id].root.position.x,
          chars[id].root.position.z,
          chars[id].root.rotation.y,
        ];
    return out;
  };
  // warm up: compile everything once at several moods
  for (const t of [0.5, 9, 21.5]) renderAt(t);
  const gl = renderer.getContext();
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  return renderAt;
}
