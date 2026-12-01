---
name: roblox-3d-story
description: Make automated 3D storytelling videos in a Roblox-like blocky style with Three.js in HyperFrames - animated blocky characters, camera moves, lighting, vertical 1080x1920 at 30 fps. Use for "Roblox style", "blocky 3D", "3D story short", "Three.js character video". Free, local, no paid APIs.
---

# Roblox-style 3D story (Three.js + HyperFrames)

Layer on top of `/hyperframes` (contract, check, render) and `references/types/3d.md`. Reference project: `examples/roblox-3d-story/` (10 s, 1080x1920, 30 fps).

## Setup

1. `three` is a root devDependency (`bun install`). New project: `npx hyperframes init <dir> --skip-skills --skill=hyperframes`.
2. Copy `node_modules/three/build/three.module.js` to `<dir>/lib/three.module.js` (not committed; the example does it with `npm run setup`) and this skill's `assets/blocky.js` next to it (local files: no render-time network).
3. Root: `data-width="1080" data-height="1920"`, one `<canvas>`, `<script type="module">`.

## Helpers (`assets/blocky.js`)

`makeStage` (renderer, soft shadows, sun, hemisphere, rim light), `makeBaseplate` (studs), `makeProps`, `makeBlocky` (torso, head, face, pivoted limbs), `pose` (walk/wave/cheer/jump), `makeCrown`, `smooth`/`lerp`/`hash`.

## Recipe

- Story in 3-4 shots (~2.5 s each): establish → action → reaction → payoff/crane out. One beat per shot.
- `renderAt(t)` is a pure function of time: position, pose, light and camera all come from `t` via keyframes + `smooth`. Draw only in the `hf-seek` listener; register `window.__hf.buildReady["three"]`. No `Math.random`, `Date.now`, `setAnimationLoop`.
- Camera: keyframe array `[time, position, lookAt]`; vary dolly, orbit, push-in, crane. Vertical frame: fov ~52, keep the hero 18-24 units away so a 4-unit figure fits fully.
- Light: warm sun key, cool point rim that rises at the payoff, hemisphere fill; keep metalness low (no env map).
- Text: GSAP overlays on dark pills, inside the safe zone (top ≥ 340 px, bottom ≤ ~1260 px).
- Verify: `check` (0 errors), `snapshot --at ...` and look, then `render -o renders/x.mp4 --fps 30`; `ffprobe` must show 1080x1920, 30 fps.
