// Pose library: pure functions of time. Pose fields are documented in character.js (ZERO).
import { ZERO } from "./character.js";

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, t) => {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
export const lerp = (a, b, k) => a + (b - a) * k;
export const easeIO = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
export const hash = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export function mixPose(a, b, w) {
  if (w <= 0) return a;
  const o = { ...a };
  for (const k in b) o[k] = lerp(a[k] ?? 0, b[k], w);
  return o;
}

const P = (o) => ({ ...ZERO, ...o });

export function idle(t, seed = 0, mood = "neutral") {
  const b = Math.sin((t + seed) * 1.7);
  const sway = Math.sin((t + seed * 3) * 0.6);
  const p = P({
    spineX: 0.02 * b,
    neckY: 0.08 * Math.sin((t + seed) * 0.45),
    neckX: 0.03 * Math.sin((t + seed) * 0.8),
    shLz: 0.07 + 0.01 * b,
    shRz: 0.07 + 0.01 * b,
    tilt: 0.02 * sway,
    y: -0.02 + 0.015 * b,
    hipLz: 0.03,
    hipRz: 0.03,
    kneeL: 0.04,
    kneeR: 0.04,
  });
  if (mood === "sad")
    Object.assign(p, { neckX: 0.42, spineX: 0.14, shLz: 0.03, shRz: 0.03, shLx: 0.05, shRx: 0.05 });
  if (mood === "old") Object.assign(p, { spineX: 0.2, neckX: -0.08 });
  return p;
}

// Locomotion. phase in radians, amp 0..1 walk, >1 run. mood: sad | old | brisk.
export function walk(phase, amp, mood = "neutral") {
  const run = clamp((amp - 1) / 0.6);
  const A = mood === "old" ? 0.32 : mood === "sad" ? 0.42 : 0.5 + run * 0.35;
  const s = Math.sin(phase),
    c = Math.cos(phase);
  const legL = -s * A;
  const legR = s * A;
  const kneeL = A * (0.15 + 1.1 * Math.max(0, c)) + run * 0.5 * Math.max(0, c);
  const kneeR = A * (0.15 + 1.1 * Math.max(0, -c)) + run * 0.5 * Math.max(0, -c);
  const armA = (mood === "sad" ? 0.25 : mood === "old" ? 0.18 : 0.55 + run * 0.4) * (A / 0.5);
  const p = P({
    hipLx: legL,
    hipRx: legR,
    kneeL,
    kneeR,
    ankL: -0.3 * Math.max(0, c) * A + 0.25 * Math.max(0, s) * A,
    ankR: -0.3 * Math.max(0, -c) * A + 0.25 * Math.max(0, -s) * A,
    shLx: s * armA,
    shRx: -s * armA,
    elL: -0.25 - run * 1.2 - 0.25 * Math.max(0, -s) * armA,
    elR: -0.25 - run * 1.2 - 0.25 * Math.max(0, s) * armA,
    shLz: 0.08,
    shRz: 0.08,
    y: -0.1 * A * Math.abs(s) + 0.04 * A - run * 0.15,
    twist: 0.08 * s * A,
    spineY: -0.14 * s * A,
    lean: 0.04 + run * 0.22,
    spineX: 0.03 + run * 0.08,
    neckX: -0.04 - run * 0.1,
    tilt: 0.03 * c * A,
  });
  if (mood === "sad") Object.assign(p, { neckX: 0.38, spineX: 0.12, shLz: 0.03, shRz: 0.03 });
  if (mood === "old") Object.assign(p, { spineX: 0.22, neckX: -0.12 });
  if (mood === "phone") Object.assign(p, { shRx: -0.95, elR: -1.35, neckX: 0.38 });
  if (mood === "coffee") Object.assign(p, { shRx: -0.45, elR: -1.25 });
  return p;
}

// ---- actions: (lt = seconds since action start, d = params) -> pose ----
export const ACTIONS = {
  sadIdle: (lt, d) => idle(lt, d.seed || 0, "sad"),
  clutch: (lt) =>
    P({
      ...idle(lt, 2, "sad"),
      shLx: -0.35,
      shLz: 0.02,
      elL: -1.55,
      shRx: -0.3,
      shRz: 0.02,
      elR: -1.5,
    }),
  laugh: (lt, d) => {
    const k = Math.abs(Math.sin(lt * 8.5));
    const pointArm = d.point !== false;
    return P({
      spineX: -0.18 + 0.12 * k,
      neckX: -0.3 + 0.15 * k,
      y: -0.06 * k,
      shRx: -0.4,
      shRz: 0.25,
      elR: -1.7,
      shLx: pointArm ? -1.45 : -0.2,
      shLz: pointArm ? 0.05 : 0.3,
      elL: pointArm ? -0.08 : -1.5,
      kneeL: 0.08,
      kneeR: 0.08,
      tilt: 0.05 * Math.sin(lt * 4),
    });
  },
  laughDouble: (lt) => {
    const k = Math.abs(Math.sin(lt * 9));
    return P({
      spineX: 0.35 + 0.15 * k,
      neckX: -0.1,
      shLx: -0.5,
      shLz: 0.35,
      elL: -1.4,
      shRx: -0.5,
      shRz: 0.35,
      elR: -1.4,
      kneeL: 0.25,
      kneeR: 0.25,
      y: -0.25 - 0.05 * k,
    });
  },
  film: (lt) =>
    P({
      ...idle(lt, 5),
      shRx: -1.45,
      shRz: 0.12,
      elR: -0.95,
      wrR: 0.4,
      shLx: -0.25,
      elL: -0.6,
      neckX: 0.05,
      tilt: 0.04,
    }),
  mimic: (lt) => {
    // exaggerated limp imitation / pointing at shoes
    const s = Math.sin(lt * 6);
    return P({
      shLx: -1.2,
      shLz: 0.1,
      elL: -0.2,
      neckX: 0.3,
      spineX: 0.3,
      y: -0.15 + 0.08 * s,
      kneeL: 0.3 + 0.2 * s,
      kneeR: 0.3 - 0.2 * s,
      shRx: -0.8,
      elR: -2.0,
      hipLx: -0.2,
      hipRx: 0.1,
    });
  },
  crossArms: (lt) =>
    P({
      ...idle(lt, 7),
      shLx: -0.55,
      shLz: -0.35,
      shLy: 0.25,
      elL: -1.75,
      shRx: -0.6,
      shRz: -0.35,
      shRy: 0.25,
      elR: -1.7,
    }),
  look: (lt, d) => P({ ...idle(lt, d.seed || 1), neckY: d.yaw || 0, neckX: d.pitch || 0 }),
  notice: (lt) =>
    P({
      ...idle(lt, 3),
      neckX: -0.05 + 0.1 * Math.exp(-lt * 3),
      spineX: -0.05,
      shLz: 0.18,
      shRz: 0.18,
      elL: -0.5,
      elR: -0.5,
    }),
  trip: (lt) => {
    // 0..0.25 stumble forward, 0.25..0.7 drop onto the ground
    const a = smooth(0, 0.22, lt),
      b = smooth(0.2, 0.62, lt);
    const stumble = P({
      lean: 0.55,
      spineX: 0.35,
      neckX: -0.4,
      shLx: -1.4,
      shRx: -1.3,
      shLz: 0.4,
      shRz: 0.4,
      elL: -0.2,
      elR: -0.2,
      hipLx: -0.9,
      kneeL: 0.6,
      hipRx: 0.5,
      kneeR: 0.3,
      y: -0.25,
    });
    return mixPose(mixPose(P({ spineX: 0.2 }), stumble, a), ACTIONS.sit(0, {}), b);
  },
  sit: (lt, d) =>
    P({
      y: -1.95,
      lean: -0.08,
      hipLx: -1.45,
      hipRx: -1.25,
      hipLz: 0.12,
      hipRz: 0.18,
      kneeL: 0.3,
      kneeR: 0.75,
      ankL: -0.2,
      ankR: -0.1,
      spineX: -0.12 + 0.02 * Math.sin(lt * 1.3),
      neckX: d.lookUp ? -0.35 : 0.15,
      neckY: d.yaw || 0,
      shLx: 0.75,
      shLz: 0.25,
      elL: -0.1,
      shRx: d.reach ? -1.35 : 0.55,
      shRz: d.reach ? 0.1 : 0.2,
      elR: d.reach ? -0.1 : -0.15,
    }),
  kneel: (lt, d) =>
    P({
      y: -1.25,
      hipLx: -1.45,
      kneeL: 1.45,
      ankL: 0.0,
      hipRx: 0.05,
      kneeR: 1.6,
      ankR: 0.6,
      hipLz: 0.05,
      hipRz: 0.08,
      lean: 0.12,
      spineX: 0.22,
      neckX: d.lookDown ? 0.25 : -0.05,
      shRx: d.offer ? -1.25 : -0.3,
      elR: d.offer ? -0.15 : -0.5,
      shRz: 0.12,
      shLx: d.offer ? -0.5 : -0.2,
      elL: -0.7,
    }),
  liftHelp: (lt) => {
    // standing, pulling the old man up by the hand, slight lean back
    const k = smooth(0, 0.9, lt);
    return P({
      y: lerp(-1.25, 0, k),
      hipLx: lerp(-1.45, -0.15, k),
      kneeL: lerp(1.45, 0.25, k),
      hipRx: lerp(0.05, 0.15, k),
      kneeR: lerp(1.6, 0.25, k),
      ankR: lerp(0.6, 0, k),
      lean: lerp(0.12, -0.08, k),
      spineX: lerp(0.3, 0.0, k),
      shRx: lerp(-1.25, -1.0, k),
      elR: -0.2,
      shLx: lerp(-0.5, -0.9, k),
      elL: -0.6,
      neckX: 0.1,
    });
  },
  getUp: (lt) => {
    // from sitting to standing in ~1.1s, holding the helper's hand
    const k = easeIO(clamp(lt / 1.1));
    return mixPose(
      ACTIONS.sit(lt, { lookUp: true, reach: true }),
      P({
        spineX: 0.2,
        neckX: -0.1,
        shRx: -1.0,
        elR: -0.2,
        shLx: 0.1,
        elL: -0.3,
        kneeL: 0.1,
        kneeR: 0.1,
      }),
      k,
    );
  },
  crouchPick: (lt, d) => {
    const reach = 0.5 + 0.5 * Math.sin(lt * (d.speed || 4.2));
    return P({
      y: -1.35,
      hipLx: -1.75,
      kneeL: 2.1,
      ankL: -0.35,
      hipRx: -1.6,
      kneeR: 2.0,
      ankR: -0.4,
      hipLz: 0.25,
      hipRz: 0.25,
      lean: 0.35,
      spineX: 0.35 + 0.15 * reach,
      neckX: 0.35,
      shRx: -0.9 - 0.4 * reach,
      shRz: 0.15,
      elR: -0.2,
      shLx: -0.9,
      elL: -1.4,
    });
  },
  handOver: (lt) =>
    P({ ...idle(lt, 4), shRx: -1.25, elR: -0.35, shRz: 0.05, neckX: 0.12, spineX: 0.08 }),
  holdCard: (lt) =>
    P({
      ...idle(lt, 6),
      shLx: -1.0,
      elL: -1.0,
      shLz: -0.08,
      shRx: -1.0,
      elR: -1.0,
      shRz: -0.08,
      neckX: 0.25,
    }),
  holdUp: (lt) =>
    P({
      ...idle(lt, 6),
      shLx: -2.2,
      elL: -0.5,
      shLz: 0.1,
      shRx: -2.2,
      elR: -0.5,
      shRz: 0.1,
      neckX: -0.2,
      y: 0.05 * Math.abs(Math.sin(lt * 5)),
    }),
  pat: (lt) =>
    P({
      ...idle(lt, 8),
      shRx: -1.35,
      shRz: -0.05,
      elR: -0.55 - 0.12 * Math.sin(lt * 7),
      neckX: 0.12,
      spineX: 0.06,
    }),
  talk: (lt) =>
    P({
      ...idle(lt, 9),
      shRx: -0.75 - 0.1 * Math.sin(lt * 3),
      elR: -1.0,
      shRz: 0.1,
      neckX: 0.06 * Math.sin(lt * 5),
    }),
  surprised: (lt) => {
    const k = easeOut(lt / 0.25);
    return P({
      ...idle(lt, 10),
      spineX: -0.14 * k,
      neckX: -0.12 * k,
      shLz: 0.1 + 0.5 * k,
      shRz: 0.1 + 0.5 * k,
      elL: -0.9 * k,
      elR: -0.9 * k,
      shLx: -0.3 * k,
      shRx: -0.3 * k,
      y: 0.08 * Math.exp(-lt * 6),
    });
  },
  ashamed: (lt) =>
    P({
      ...idle(lt, 11, "sad"),
      neckX: 0.5,
      spineX: 0.15,
      shLx: 0.15,
      shRx: 0.15,
      shLz: 0.02,
      shRz: 0.02,
    }),
  phoneDown: (lt) => {
    const k = easeIO(clamp(lt / 0.6));
    return mixPose(ACTIONS.film(lt), P({ ...idle(lt, 5), shRx: -0.2, elR: -0.6, neckX: 0.1 }), k);
  },
  clap: (lt) => {
    const k = Math.sin(lt * 15);
    return P({
      ...idle(lt, 12),
      shLx: -1.15,
      shRx: -1.15,
      shLz: -0.15 + 0.17 * k,
      shRz: -0.15 + 0.17 * k,
      elL: -0.7,
      elR: -0.7,
      shLy: 0.3,
      shRy: 0.3,
      y: 0.03 * Math.abs(k),
    });
  },
  wipeTear: (lt) => P({ ...idle(lt, 13), shRx: -1.7, shRz: -0.25, elR: -1.9, neckX: 0.15 }),
  stepOut: (lt) => P({ ...idle(lt, 14, "old"), spineX: 0.1 }),
  doorHold: (lt) => P({ ...idle(lt, 15), shLx: -0.9, shLz: 0.3, elL: -0.3 }),
  cheer: (lt) =>
    P({
      ...idle(lt, 16),
      shLx: -2.6,
      shRx: -2.6,
      shLz: 0.25,
      shRz: 0.25,
      elL: -0.2,
      elR: -0.2,
      y: 0.25 * Math.abs(Math.sin(lt * 6)),
    }),
  phoneLook: (lt) => P({ ...idle(lt, 17), shRx: -0.95, elR: -1.35, neckX: 0.38 }),
};
