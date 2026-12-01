// "The Boy Everyone Ignored": choreography, props, moods and the shot list. All values are functions of t.

// path keys: [t, x, z] (linear between keys), [t, x, z, "cut"] teleports at t.
// face keys: [t, yaw] world yaw used when standing still. look: [t0, t1, targetId].
// acts: [t0, t1, name, params?, fadeIn?, fadeOut?]. expr: [t, name, overrides?]. talk: [t0, t1].
// props: [t0, t1, kind, hand].
export const CHOR = {
  leo: {
    cast: "leo",
    vis: [[0, 30]],
    path: [
      [0, -6, -6],
      [3.05, -6, -6],
      [8.0, 11, 1.5],
      [8.0, 24.5, 4.2, "cut"],
      [9.7, 32.8, 4.6],
      [10.3, 33.6, 6.2],
      [13.55, 33.6, 6.4],
      [14.75, 34.2, 12.5],
      [17.0, 34.2, 12.6],
      [17.35, 33.4, 13.1],
      [18.75, 33.4, 13.1],
      [19.05, 34.0, 13.5],
      [20.25, 34.0, 0.0, "cut"],
      [25.3, 34.0, 0.0],
      [25.7, 34.6, 0.3],
    ],
    face: [
      [0, 0.75],
      [3.0, 1.2],
      [10.3, 0.0],
      [17.3, 1.5],
      [18.75, 0.0],
      [20.25, 2.2],
      [21.9, 1.6],
    ],
    look: [
      [17.35, 18.7, null],
      [18.75, 20.25, "hale"],
      [22.4, 30, "haleSuit"],
    ],
    mood: [
      [0, 8.1, "sad"],
      [8.1, 13.4, "sad"],
    ],
    acts: [
      [0, 3.05, "sadIdle", {}, 0, 0.2],
      [3.0, 8.0, "clutch", {}, 0.3, 0.2, 0.55],
      [10.3, 13.55, "notice", {}, 0.4, 0.2],
      [14.7, 16.05, "kneel", { offer: true }, 0.25, 0.05],
      [16.0, 17.1, "liftHelp", {}, 0.05, 0.25],
      [17.3, 18.75, "crouchPick", { speed: 5 }, 0.3, 0.3],
      [18.85, 19.5, "handOver", {}, 0.25, 0.25],
      [20.25, 22.3, "look", { pitch: 0.0 }, 0, 0.3],
      [22.3, 23.9, "surprised", {}, 0.2, 0.4],
      [26.3, 27.7, "holdCard", {}, 0.25, 0.3],
      [27.6, 30, "holdUp", {}, 0.35, 0.3],
    ],
    expr: [
      [0, "cry"],
      [3.0, "sad"],
      [8.0, "sad"],
      [10.55, "shock"],
      [11.4, "worry"],
      [13.2, "worry", { brow: 0.4, eye: 1.05 }],
      [14.7, "worry"],
      [15.6, "smile"],
      [17.3, "neutral", { py: 0.6 }],
      [18.8, "smile"],
      [19.6, "grin", { open: 0.35 }],
      [20.25, "neutral"],
      [22.45, "shock"],
      [23.8, "grin", { open: 0.4, tears: 0.3 }],
      [26.4, "joy"],
      [27.6, "joy"],
    ],
    props: [
      [17.45, 19.3, "stack", "R"],
      [26.35, 30, "envelope", "R"],
    ],
  },
  tyler: {
    cast: "tyler",
    vis: [
      [0, 8.05],
      [20.25, 30],
    ],
    path: [
      [0, -11.5, -12.2],
      [20.25, 31.8, -4.0, "cut"],
    ],
    face: [
      [0, 0.6],
      [20.25, 1.3],
    ],
    look: [
      [0, 8, "leo"],
      [22.5, 30, "haleSuit"],
    ],
    talk: [[2.28, 3.05]],
    acts: [
      [0.0, 8.05, "laugh", {}, 0.3, 0.2],
      [20.25, 24.0, "crossArms", {}, 0, 0.3],
      [24.0, 26.5, "surprised", {}, 0.15, 0.4],
      [26.5, 30, "ashamed", {}, 0.4, 0.3],
    ],
    expr: [
      [0, "laugh"],
      [2.25, "smirk"],
      [3.1, "laugh"],
      [20.25, "smirk"],
      [22.6, "neutral"],
      [24.05, "shock"],
      [26.5, "ashamed"],
    ],
  },
  madison: {
    cast: "madison",
    vis: [
      [0, 8.05],
      [20.25, 30],
    ],
    path: [
      [0, -13.6, -9.6],
      [20.25, 31.2, -6.6, "cut"],
    ],
    face: [
      [0, 0.9],
      [20.25, 1.2],
    ],
    look: [
      [0, 8, "leo"],
      [22.5, 30, "haleSuit"],
    ],
    acts: [
      [0.0, 8.05, "film", {}, 0.3, 0.2],
      [20.25, 24.2, "film", {}, 0, 0.1],
      [24.2, 26.5, "phoneDown", {}, 0.05, 0.3],
      [26.5, 30, "ashamed", {}, 0.4, 0.3],
    ],
    expr: [
      [0, "laugh", { eye: 0.0 }],
      [3.6, "smirk"],
      [5.5, "laugh"],
      [20.25, "smirk"],
      [24.1, "shock"],
      [26.5, "ashamed"],
    ],
    props: [[0, 25.0, "phone", "R"]],
  },
  jake: {
    cast: "jake",
    vis: [
      [0, 8.05],
      [20.25, 30],
    ],
    path: [
      [0, -9.4, -13.8],
      [20.25, 33.4, -6.9, "cut"],
    ],
    face: [
      [0, 0.5],
      [20.25, 1.0],
    ],
    look: [
      [0, 8, "leo"],
      [22.5, 30, "haleSuit"],
    ],
    acts: [
      [0.0, 3.5, "laughDouble", {}, 0.3, 0.3],
      [3.5, 8.05, "mimic", {}, 0.3, 0.2],
      [20.25, 24.0, "look", {}, 0, 0.3],
      [24.0, 26.5, "surprised", {}, 0.15, 0.4],
      [26.5, 30, "ashamed", {}, 0.4, 0.3],
    ],
    expr: [
      [0, "laugh"],
      [20.25, "neutral"],
      [24.0, "shock"],
      [26.5, "ashamed"],
    ],
  },
  hale: {
    cast: "hale",
    vis: [[8.0, 20.26]],
    path: [
      [8.0, 34.5, 22.8],
      [10.45, 34.35, 16.1],
      [10.85, 34.3, 15.2],
    ],
    face: [[10.85, Math.PI]],
    look: [
      [12.0, 14.4, null],
      [14.6, 20.3, "leo"],
    ],
    mood: [[8, 10.45, "old"]],
    acts: [
      [10.45, 11.1, "trip", {}, 0.05, 0.0],
      [11.05, 15.3, "sit", { lookUp: true, yaw: 0.0 }, 0.0, 0.2],
      [15.3, 16.0, "sit", { lookUp: true, reach: true }, 0.2, 0.0],
      [16.0, 17.2, "getUp", {}, 0.0, 0.3],
      [17.2, 19.3, "stepOut", {}, 0.2, 0.2],
      [19.25, 20.3, "pat", {}, 0.3, 0.1],
    ],
    expr: [
      [8, "neutral"],
      [10.5, "pain"],
      [11.6, "worry", { tears: 0.15 }],
      [14.5, "shock", { open: 0.4 }],
      [15.2, "smile"],
      [16.4, "grin", { open: 0.3 }],
      [17.3, "smile"],
      [18.9, "grin", { open: 0.25 }],
    ],
    props: [
      [8, 10.48, "cane", "R"],
      [8, 10.5, "folder", "L"],
      [19.35, 20.3, "stack", "L"],
    ],
  },
  haleSuit: {
    cast: "haleSuit",
    vis: [[21.95, 30]],
    path: [
      [21.95, 40.4, 1.3],
      [22.75, 37.0, 1.0],
      [25.0, 37.0, 1.0],
      [25.6, 36.6, 0.7],
    ],
    face: [[21.95, -Math.PI / 2]],
    look: [[22.6, 30, "leo"]],
    acts: [
      [21.95, 22.8, "stepOut", {}, 0, 0.2],
      [22.55, 23.9, "talk", {}, 0.2, 0.3],
      [25.45, 26.45, "handOver", {}, 0.25, 0.2],
      [26.6, 30, "pat", {}, 0.3, 0.2],
    ],
    expr: [
      [21.95, "neutral"],
      [22.5, "talk"],
      [23.9, "smile"],
      [25.6, "grin", { open: 0.3 }],
      [27.5, "smile"],
    ],
    talk: [[22.55, 23.85]],
    props: [[25.2, 26.35, "envelope", "R"]],
  },
  woman: {
    cast: "woman",
    vis: [[8, 20.26]],
    path: [
      [8.0, 36.6, -0.5],
      [17.5, 36.8, 39],
    ],
    mood: [[8, 20.3, "phone"]],
    expr: [[8, "neutral", { py: 0.7 }]],
    props: [[8, 20.3, "phone", "R"]],
  },
  suitman: {
    cast: "suitman",
    vis: [[8, 20.26]],
    path: [
      [8.0, 37.5, 33],
      [19.8, 37.5, -20],
    ],
    mood: [[8, 20.3, "coffee"]],
    expr: [
      [8, "neutral"],
      [11.7, "neutral", { px: -0.8 }],
      [12.6, "neutral"],
    ],
    props: [
      [8, 20.3, "coffee", "R"],
      [8, 20.3, "briefcase", "L"],
    ],
  },
  kid1: {
    cast: "kid1",
    vis: [
      [0, 8.05],
      [9.0, 17],
      [20.25, 30],
    ],
    path: [
      [0, -3.4, -18.6],
      [8.0, -3.4, -18.6],
      [9.0, 38.1, 1.0, "cut"],
      [16.6, 38.1, 32],
      [20.25, 31.0, 2.2, "cut"],
    ],
    face: [
      [0, 2.6],
      [20.25, 1.8],
    ],
    look: [[22.6, 30, "haleSuit"]],
    mood: [[9, 17, "phone"]],
    acts: [
      [0, 8, "talk", {}, 0, 0],
      [23.9, 27.5, "surprised", {}, 0.2, 0.3],
      [27.6, 30, "clap", {}, 0.25, 0.2],
    ],
    expr: [
      [0, "smile"],
      [9, "neutral", { py: 0.7 }],
      [20.25, "neutral"],
      [23.95, "shock"],
      [27.6, "grin"],
    ],
    talk: [
      [0.5, 1.6],
      [4.0, 5.2],
    ],
    props: [[9, 17, "phone", "R"]],
  },
  kid2: {
    cast: "kid2",
    vis: [
      [0, 8.05],
      [20.25, 30],
    ],
    path: [
      [0, -5.6, -17.2],
      [20.25, 30.6, -0.8, "cut"],
    ],
    face: [
      [0, 0.9],
      [20.25, 2.2],
    ],
    look: [[22.6, 30, "haleSuit"]],
    acts: [
      [0, 8, "laugh", { point: false }, 0, 0],
      [24.0, 27.5, "surprised", {}, 0.2, 0.3],
      [27.7, 30, "clap", {}, 0.25, 0.2],
    ],
    expr: [
      [0, "grin"],
      [20.25, "neutral"],
      [24.0, "shock"],
      [27.7, "grin"],
    ],
  },
  kid3: {
    cast: "kid3",
    vis: [
      [0, 8.05],
      [20.25, 30],
    ],
    path: [
      [0, -22, 0],
      [3, -18, 3],
      [6, -22, 6],
      [8, -20, 2],
      [20.25, 32.6, 2.9, "cut"],
    ],
    face: [[20.25, 2.8]],
    look: [[22.6, 30, "haleSuit"]],
    acts: [
      [24.1, 27.5, "surprised", {}, 0.2, 0.3],
      [27.65, 30, "clap", {}, 0.25, 0.2],
    ],
    expr: [
      [0, "grin"],
      [20.25, "neutral"],
      [24.1, "shock"],
      [27.65, "grin"],
    ],
  },
  kid4: {
    cast: "kid4",
    vis: [
      [0, 8.05],
      [20.25, 30],
    ],
    path: [
      [0, 14.4, -12.6],
      [20.25, 31.7, -2.3, "cut"],
    ],
    face: [
      [0, -0.6],
      [20.25, 1.6],
    ],
    look: [[22.6, 30, "haleSuit"]],
    acts: [
      [0, 8, "phoneLook", {}, 0, 0],
      [24.0, 27.5, "surprised", {}, 0.2, 0.3],
      [27.8, 30, "clap", {}, 0.25, 0.2],
    ],
    expr: [
      [0, "smile", { py: 0.7 }],
      [20.25, "neutral"],
      [24.0, "shock"],
      [27.8, "joy", { tears: 0 }],
    ],
    props: [[0, 8.05, "phone", "R"]],
  },
};

// Moods: lighting + grade per time range (blended over 0.01 s at cuts, i.e. switched on the cut).
export const MOODS = [
  {
    t0: 0,
    t1: 8.0,
    env: "royal",
    envI: 0.85,
    sunEl: 0.85,
    sunAz: 2.4,
    sunCol: "#fff4e4",
    sunI: 2.4,
    hemiI: 0.6,
    top: "#3f7cc4",
    horizon: "#cfe1ee",
    fog: "#c4d6e2",
    fogD: 0.0042,
    exposure: 0.95,
    temp: -0.06,
    sat: 0.82,
    contrast: 1.08,
    bloom: 0.14,
    lamps: 0,
    dust: 0,
    leaves: 0,
    clouds: 0.55,
  },
  {
    t0: 8.0,
    t1: 20.25,
    env: "venice",
    envI: 0.8,
    sunEl: 0.2,
    sunAz: -0.95,
    sunCol: "#ffb066",
    sunI: 3.6,
    hemiI: 0.4,
    top: "#5d7fb8",
    horizon: "#ffc98f",
    fog: "#e8b88a",
    fogD: 0.005,
    exposure: 0.95,
    temp: 0.1,
    sat: 1.05,
    contrast: 1.08,
    bloom: 0.26,
    lamps: 0.6,
    dust: 1,
    leaves: 1,
    clouds: 0.45,
  },
  {
    t0: 20.25,
    t1: 30.1,
    env: "spruit",
    envI: 0.55,
    sunEl: 0.42,
    sunAz: -2.2,
    sunCol: "#ffd7a0",
    sunI: 2.3,
    hemiI: 0.35,
    top: "#6a9ad4",
    horizon: "#ffe2c0",
    fog: "#f2dcc4",
    fogD: 0.0045,
    exposure: 0.92,
    temp: 0.06,
    sat: 1.04,
    contrast: 1.08,
    bloom: 0.2,
    lamps: 0,
    dust: 0.5,
    leaves: 0,
    clouds: 0.35,
  },
];

// limo: arrives 20.25, decelerates, stops at z = 2.2 at 21.75
export function limoAt(t) {
  const x = 42.6;
  if (t < 20.25) return { x, z: -200, dist: 0 };
  const k = Math.min(1, (t - 20.25) / 1.5);
  const z0 = -40,
    z1 = 2.2;
  const e = 1 - (1 - k) * (1 - k);
  return { x, z: z0 + (z1 - z0) * e, dist: (z1 - z0) * e };
}
export function doorAngle(t) {
  const k = Math.min(1, Math.max(0, (t - 21.8) / 0.45));
  const c = Math.min(1, Math.max(0, (t - 24.7) / 0.3));
  return 1.15 * (1 - Math.pow(1 - k, 3)) * (1 - c * c);
}
// traffic during the street scene
export function trafficAt(i, t) {
  const lanes = [
    { x: 44.2, z0: -90, v: 16, dir: 1, t0: 8.0 },
    { x: 52.0, z0: 80, v: -14, dir: -1, t0: 8.0 },
    { x: 44.2, z0: -120, v: 17, dir: 1, t0: 11.0 },
  ];
  const L = lanes[i];
  if (t < 8 || t > 20.25) return { x: L.x, z: -400, yaw: 0, dist: 0 };
  const d = (t - L.t0) * L.v;
  return { x: L.x, z: L.z0 + d, yaw: L.dir > 0 ? 0 : Math.PI, dist: Math.abs(d) };
}

// papers flying out of the folder at the fall
export const PAPER = { t: 10.5, from: [34.5, 3.0, 15.6], count: 9, pick0: 17.45, pickStep: 0.15 };

// Shot list. Each shot returns camera { pos, look, fov, focus (world point or null), aperture, blur:[x,y] }.
// Helpers passed in: at(id, part) -> THREE.Vector3, yaw(id), orbit(target, yaw, pitch, dist), v(x,y,z), mix(a,b,k), ease(k).
export const SHOTS = [
  {
    t0: 0.0,
    t1: 1.65,
    name: "hook-ecu",
    keep: ["leo"],
    f: (h, k) => {
      const T = h.at("leo", "head");
      return {
        pos: h.orbit(T, h.yaw("leo") + h.mix(0.35, 0.12, k), -0.06, h.mix(5.2, 3.9, h.ease(k))),
        look: T.clone().add(h.v(0, -0.3, 0)),
        fov: 26,
        focus: T,
        aperture: 1.0,
      };
    },
  },
  {
    t0: 1.65,
    t1: 3.0,
    name: "bullies-low",
    keep: ["tyler", "madison", "jake"],
    f: (h, k) => {
      const T = h.at("tyler", "chest").add(h.v(-0.6, 1.5, 0.6));
      return {
        pos: h.orbit(T, h.yaw("tyler") + h.mix(-0.35, -0.15, k), -0.3, h.mix(5.6, 4.8, k)),
        look: T,
        fov: 36,
        focus: T,
        aperture: 0.45,
      };
    },
  },
  {
    t0: 3.0,
    t1: 4.35,
    name: "hoodie-track",
    keep: ["leo"],
    f: (h) => {
      const T = h.at("leo", "chest").add(h.v(0, 0.3, 0));
      return {
        pos: h.orbit(T, h.yaw("leo") + 0.75, 0.02, 6.2),
        look: T,
        fov: 30,
        focus: T,
        aperture: 0.5,
      };
    },
  },
  {
    t0: 4.35,
    t1: 5.9,
    name: "shoes",
    keep: ["leo"],
    f: (h, k) => {
      const T = h.at("leo", "root").add(h.v(0, 0.3, 0.3));
      return {
        pos: h.orbit(T, h.yaw("leo") + h.mix(0.5, 0.2, k), 0.95, 2.5),
        look: T,
        fov: 40,
        focus: T,
        aperture: 0.7,
      };
    },
  },
  {
    t0: 5.9,
    t1: 8.0,
    name: "wide-bullies",
    keep: ["leo", "madison", "jake"],
    hide: ["tyler"],
    f: (h, k) => {
      const L = h.at("leo", "chest");
      const M = h.at("madison", "head");
      const pos = h.v(
        -19 + k * 1.5,
        9.0 + h.ease(Math.max(0, (k - 0.82) / 0.18)) * 3.0,
        -16.5 + k * 1.0,
      );
      const look = L.clone()
        .lerp(M, 0.15)
        .add(h.v(0, h.ease(Math.max(0, (k - 0.82) / 0.18)) * 18, 0));
      return {
        pos,
        look,
        fov: 32,
        focus: L,
        aperture: 0.25,
        blur: [0, k > 0.86 ? (k - 0.86) * 0.1 : 0],
      };
    },
  },
  {
    t0: 8.0,
    t1: 9.65,
    name: "street-crane",
    keep: ["leo"],
    f: (h, k) => {
      const L = h.at("leo", "head");
      const e = h.ease(k);
      const look = h.v(L.x, L.y + (1 - e) * 10, L.z);
      return {
        pos: h.v(h.mix(46, 38.8, e), h.mix(17, 5.4, e), h.mix(-15, -3.5, e)),
        look,
        fov: 40,
        focus: L,
        aperture: 0.15,
        blur: [0, k < 0.12 ? (0.12 - k) * 0.12 : 0],
      };
    },
  },
  {
    t0: 9.65,
    t1: 10.95,
    name: "old-man-trip",
    keep: ["hale"],
    f: (h, k, t) => {
      const T = h.at("hale", "chest");
      const shake = t > 10.45 ? Math.exp(-(t - 10.45) * 5) * 0.12 : 0;
      return {
        pos: h.v(T.x + 9.5, 3.8, T.z - 9.0 + Math.sin(t * 50) * shake),
        look: T.clone().add(h.v(0, -0.6, -0.8)),
        fov: t > 10.45 ? 30 : 36,
        focus: T,
        aperture: 0.3,
      };
    },
  },
  {
    t0: 10.95,
    t1: 12.35,
    name: "ground-passersby",
    keep: "all",
    f: (h, k) => {
      const T = h.at("hale", "head");
      return {
        pos: h.v(h.mix(41.0, 40.6, k), h.mix(13.5, 12.8, k), h.mix(18.6, 18.0, k)),
        look: h.v(T.x + 0.2, 0.8, T.z - 0.4),
        fov: 40,
        focus: T,
        aperture: 0.6,
      };
    },
  },
  {
    t0: 12.35,
    t1: 13.6,
    name: "leo-notices",
    keep: ["leo"],
    f: (h, k) => {
      const T = h.at("leo", "head");
      return {
        pos: h.orbit(T, h.yaw("leo") - 0.45, 0.0, h.mix(3.4, 2.7, h.ease(k))),
        look: T.clone().add(h.v(0, -0.3, 0)),
        fov: 28,
        focus: T,
        aperture: 0.9,
      };
    },
  },
  {
    t0: 13.6,
    t1: 14.95,
    name: "leo-runs",
    keep: ["leo"],
    f: (h, k, t) => {
      const T = h.at("leo", "chest");
      const p = h.orbit(T, h.yaw("leo") + 0.35, 0.05, h.mix(4.8, 4.0, k));
      p.y += Math.sin(t * 17) * 0.06;
      return { pos: p, look: T, fov: 36, focus: T, aperture: 0.4 };
    },
  },
  {
    t0: 14.95,
    t1: 16.0,
    name: "only-one",
    keep: ["leo", "hale"],
    f: (h, k) => {
      const A = h.at("leo", "chest"),
        B = h.at("hale", "chest");
      const T = A.clone().lerp(B, 0.5);
      return {
        pos: h.orbit(T, Math.PI / 2 - 0.25 + k * 0.2, h.mix(0.42, 0.32, k), h.mix(6.6, 5.8, k)),
        look: T,
        fov: 36,
        focus: T,
        aperture: 0.15,
      };
    },
  },
  {
    t0: 16.0,
    t1: 17.25,
    name: "help-up",
    keep: ["leo", "hale"],
    f: (h, k) => {
      const A = h.at("leo", "chest"),
        B = h.at("hale", "chest");
      const T = A.clone()
        .lerp(B, 0.5)
        .add(h.v(0, 0.3, 0));
      return {
        pos: h.v(T.x + h.mix(11.5, 10.0, k), 1.6, T.z + h.mix(-1.6, -0.8, k)),
        look: T,
        fov: 34,
        focus: T,
        aperture: 0.4,
      };
    },
  },
  {
    t0: 17.25,
    t1: 18.75,
    name: "papers",
    keep: ["leo"],
    f: (h, k) => {
      const T = h.at("leo", "chest").add(h.v(-0.6, -1.2, 0));
      return {
        pos: h.orbit(T, h.yaw("leo") + 0.3 + k * 0.25, 0.25, 5.4),
        look: T.clone().add(h.v(0, 0.6, 0)),
        fov: 36,
        focus: T,
        aperture: 0.35,
      };
    },
  },
  {
    t0: 18.75,
    t1: 20.25,
    name: "old-man-smile",
    keep: ["hale"],
    f: (h, k) => {
      const T = h.at("hale", "head").add(h.v(0, -0.15, 0));
      return {
        pos: h.orbit(T, h.yaw("hale") - 0.4, -0.04, h.mix(2.6, 2.2, h.ease(k))),
        look: T.clone().add(h.v(0, -0.25, 0)),
        fov: 28,
        focus: T,
        aperture: 0.8,
      };
    },
  },
  {
    t0: 20.25,
    t1: 21.85,
    name: "car-arrives",
    keep: [],
    f: (h) => {
      const C = h.car();
      return {
        pos: h.v(41.4, 1.3, 18.0),
        look: h.v(C.x - 0.6, 2.4, C.z + 4),
        fov: 36,
        focus: h.v(C.x, 2, C.z + 8),
        aperture: 0.25,
      };
    },
  },
  {
    t0: 21.85,
    t1: 22.5,
    name: "door-step",
    keep: ["haleSuit"],
    f: (h, k) => {
      const T = h.v(39.0, 1.6, 0.6);
      return {
        pos: h.v(h.mix(33.6, 34.0, k), 2.4, h.mix(-8.0, -7.4, k)),
        look: h.v(39.0, 2.0, 1.0),
        fov: 38,
        focus: T,
        aperture: 0.4,
      };
    },
  },
  {
    t0: 22.5,
    t1: 23.9,
    name: "remember-me",
    keep: ["leo", "haleSuit"],
    f: (h, k) => {
      const T = h.at("haleSuit", "head").add(h.v(0, -0.25, 0));
      const L = h.at("leo", "head");
      const d = T.clone().sub(L).setY(0).normalize();
      const side = h.v(d.z, 0, -d.x);
      const pos = L.clone()
        .addScaledVector(d, -h.mix(3.6, 3.0, h.ease(k)))
        .addScaledVector(side, -1.5)
        .add(h.v(0, -0.2, 0));
      return { pos, look: T.clone().add(h.v(0, -0.45, 0)), fov: 30, focus: T, aperture: 0.8 };
    },
  },
  {
    t0: 23.9,
    t1: 24.65,
    name: "leo-shock",
    keep: ["leo"],
    f: (h, k) => {
      const T = h.at("leo", "head");
      return {
        pos: h.orbit(T, h.yaw("leo") + 0.8, 0.0, h.mix(2.2, 1.9, h.ease(k))),
        look: T.clone().add(h.v(0, -0.3, 0)),
        fov: 28,
        focus: T,
        aperture: 0.9,
      };
    },
  },
  {
    t0: 24.65,
    t1: 25.6,
    name: "bullies-shock",
    keep: ["tyler", "madison", "jake"],
    f: (h, k) => {
      const T = h.at("tyler", "head").lerp(h.at("madison", "head"), 0.45);
      return {
        pos: h.orbit(T, h.yaw("tyler") + 0.15, 0.0, h.mix(6.4, 4.8, h.ease(Math.min(1, k * 2.2)))),
        look: T,
        fov: 32,
        focus: T,
        aperture: 0.5,
      };
    },
  },
  {
    t0: 25.6,
    t1: 26.9,
    name: "handover",
    keep: ["leo", "haleSuit"],
    f: (h, k) => {
      const A = h.at("leo", "chest"),
        B = h.at("haleSuit", "chest");
      const T = A.clone()
        .lerp(B, 0.5)
        .add(h.v(0, -0.2, 0));
      return {
        pos: h.v(T.x + 0.3, 4.2, T.z + h.mix(12.5, 11.5, k)),
        look: T,
        fov: 36,
        focus: T,
        aperture: 0.45,
      };
    },
  },
  {
    t0: 26.9,
    t1: 27.75,
    name: "scholarship-insert",
    keep: ["leo"],
    f: (h, k) => {
      const E = h.at("leo", "card");
      return {
        pos: E.clone().add(h.v(h.mix(-2.8, -2.4, k), 1.3, h.mix(2.6, 2.2, k))),
        look: E,
        fov: 32,
        focus: E,
        aperture: 1.0,
      };
    },
  },
  {
    t0: 27.75,
    t1: 30.0,
    name: "finale-crane",
    keep: "all",
    f: (h, k) => {
      const A = h.at("leo", "head"),
        B = h.at("haleSuit", "head");
      const T = A.clone()
        .lerp(B, 0.4)
        .add(h.v(0, -0.6, 0));
      const e = h.ease(k);
      const pos = h.v(h.mix(30.2, 25.5, e), h.mix(6.4, 17, e), h.mix(7.5, 13.5, e));
      return {
        pos,
        look: T.clone().add(h.v(0, e * 1.0, 0)),
        fov: 34,
        focus: T,
        aperture: h.mix(0.35, 0.1, e),
      };
    },
  },
];

// fades: [t0, t1, from, to] for black overlay
export const FADES = [
  [0, 0.25, 1, 0],
  [19.95, 20.25, 0, 1],
  [20.25, 20.45, 1, 0],
  [29.6, 30, 0, 1],
];
