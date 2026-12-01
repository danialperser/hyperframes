"""Builds compositions/captions.html from src/timings.js: 1-3 word groups, active-word highlight, keyword colours."""
import json, re, html

src = open("src/timings.js").read()
WORDS = json.loads(re.search(r"export const WORDS = (\[.*?\]);", src, re.S).group(1))
WORDS = [w for w in WORDS if w["line"] != "moral"]  # the moral is the end card
# dialogue from tools/audio.py (Tyler's taunt)
WORDS = [{"w": "“Nice", "s": 2.3, "e": 2.55, "line": "taunt"}, {"w": "shoes,", "s": 2.55, "e": 2.78, "line": "taunt"}, {"w": "loser!”", "s": 2.78, "e": 3.1, "line": "taunt"}] + WORDS
WORDS.sort(key=lambda w: w["s"])

RED = {"laughed", "old.", "falling", "apart.", "forget", "fall...", "walked", "past.", "ignored", "loser!”"}
GOLD = {"only", "one", "stopped.", "helped", "every", "single", "richest", "scholarship.", "gift...", "black", "car", "remember", "son?"}


def norm(w):
    return w.lower().strip("“”\"")


groups, cur = [], []
for i, w in enumerate(WORDS):
    ends = re.search(r"[.?!”]$", w["w"]) is not None
    if cur and ((len(cur) >= 3 and not (ends and len(cur) == 3)) or cur[-1]["line"] != w["line"] or w["s"] - cur[-1]["e"] > 0.15):
        groups.append(cur)
        cur = []
    cur.append(w)
    if re.search(r"[.,?!…]$|\.\.\.$|”$", w["w"]):
        groups.append(cur)
        cur = []
if cur:
    groups.append(cur)

items, js = [], []
for gi, g in enumerate(groups):
    start = max(0.1, g[0]["s"] - 0.06)
    nxt = groups[gi + 1][0]["s"] - 0.06 if gi + 1 < len(groups) else 30
    end = min(g[-1]["e"] + 0.35, nxt)
    gid = f"cg{gi}"
    spans = []
    for wi, w in enumerate(g):
        cls = "w"
        n = norm(w["w"])
        if w["line"] == "taunt":
            cls += " red"
        elif n in RED:
            cls += " red"
        elif n in GOLD:
            cls += " gold"
        spans.append(f'<span id="{gid}w{wi}" class="{cls}">{html.escape(w["w"].upper())}</span>')
        hi = ', color: "#7ff0ff"' if cls == "w" else ""
        lo = ', color: "#ffffff"' if cls == "w" else ""
        js.append(f'  tl.fromTo("#{gid}w{wi}", {{ scale: 1, y: 0{lo} }}, {{ scale: 1.14, y: -6, duration: 0.08, ease: "back.out(3)"{hi} }}, {w["s"]:.3f});')
        js.append(f'  tl.to("#{gid}w{wi}", {{ scale: 1, y: 0, duration: 0.1, ease: "power2.out"{lo} }}, {max(w["s"] + 0.09, min(w["e"], end - 0.25)):.3f});')
    dialog = " dialog" if g[0]["line"] in ("taunt", "remember") else ""
    items.append(
        f'    <div id="{gid}" class="clip cap{dialog}" data-start="{start:.3f}" data-duration="{end - start:.3f}"><div class="inner" id="{gid}i">{" ".join(spans)}</div></div>'
    )
    js.append(f'  tl.fromTo("#{gid}i", {{ opacity: 0, scale: 0.7, y: 24 }}, {{ opacity: 1, scale: 1, y: 0, duration: 0.14, ease: "back.out(2.2)" }}, {start:.3f});')
    js.append(f'  tl.to("#{gid}i", {{ opacity: 0, duration: 0.1, ease: "power2.in" }}, {end - 0.1:.3f});')

out = f"""<template>
  <style>
    #root {{ position: absolute; inset: 0; pointer-events: none; }}
    .cap {{ position: absolute; left: 0; right: 0; top: 1040px; height: 200px; display: flex; align-items: center; justify-content: center; overflow: visible; }}
    .cap .inner {{ width: 790px; text-align: center; font-family: "Archivo Black", sans-serif; font-size: 76px; line-height: 1.02; color: #ffffff;
      -webkit-text-stroke: 14px #0b0b12; paint-order: stroke fill; text-shadow: 0 8px 0 rgba(0,0,0,0.55), 0 0 30px rgba(0,0,0,0.45); letter-spacing: 0.01em; }}
    .cap .w {{ display: inline-block; margin: 0 0.12em; transform-origin: 50% 70%; }}
    .cap .w.red {{ color: #ff5a4f; }}
    .cap .w.gold {{ color: #ffd23f; }}
    .cap .w.on {{ text-shadow: 0 8px 0 rgba(0,0,0,0.55), 0 0 26px rgba(255,210,63,0.55); }}
    .cap.dialog .inner {{ font-style: italic; color: #e9f4ff; }}
  </style>
  <div id="root" data-composition-id="captions" data-width="1080" data-height="1920">
{chr(10).join(items)}
  </div>
  <script>
  const tl = gsap.timeline({{ paused: true }});
{chr(10).join(js)}
  window.__timelines["captions"] = tl;
  </script>
</template>
"""
open("compositions/captions.html", "w").write(out)
moral = [w for w in json.loads(re.search(r"export const WORDS = (\[.*?\]);", src, re.S).group(1)) if w["line"] == "moral"]
t = open("compositions/titles.html").read()
t = re.sub(r"const times = \[[^\]]*\];", "const times = [" + ", ".join(f'{w["s"]:.2f}' for w in moral) + "];", t)
open("compositions/titles.html", "w").write(t)
print(len(groups), "groups")
for g in groups:
    print(f'{g[0]["s"]:.2f}', " ".join(w["w"] for w in g))
