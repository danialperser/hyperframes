import json, sys, math
from PIL import Image, ImageDraw
data = json.load(open(sys.argv[1])); S = 40
tiles = []
for d in data:
    cx, cz = d["cam"][0], d["cam"][2]
    pts = [(v[0], v[1]) for v in d["chars"].values()] + [(cx, cz)]
    mx = sum(p[0] for p in pts) / len(pts); mz = sum(p[1] for p in pts) / len(pts)
    W = 520; im = Image.new("RGB", (W, W), "white"); dr = ImageDraw.Draw(im)
    def P(x, z): return (W / 2 + (x - mx) * S / 2.2, W / 2 + (z - mz) * S / 2.2)
    for xx in range(-60, 80, 5): dr.line([P(xx, mz - 60), P(xx, mz + 60)], fill="#eee")
    for xx, col in ((30, "#888"), (39, "#c90")): dr.line([P(xx, mz - 60), P(xx, mz + 60)], fill=col, width=2)
    lx, lz = d["limo"]; dr.rectangle([P(lx - 3.1, lz - 8.5), P(lx + 3.1, lz + 8.5)], outline="black")
    dx, dz = d["dir"][0], d["dir"][2]; n = math.hypot(dx, dz) or 1; dx /= n; dz /= n
    hf = math.atan(math.tan(math.radians(d["fov"] / 2)) * 1080 / 1920)
    for s in (-1, 1):
        a = math.atan2(dz, dx) + s * hf
        dr.line([P(cx, cz), P(cx + math.cos(a) * 25, cz + math.sin(a) * 25)], fill="red")
    dr.ellipse([P(cx - .4, cz - .4), P(cx + .4, cz + .4)], fill="red")
    for k, (x, z, y) in d["chars"].items():
        dr.ellipse([P(x - .8, z - .8), P(x + .8, z + .8)], outline="blue", width=2)
        dr.line([P(x, z), P(x + math.sin(y) * 1.8, z + math.cos(y) * 1.8)], fill="blue", width=2)
        dr.text(P(x + .9, z), k, fill="black")
    dr.text((5, 5), f"t={d['t']}  cam y={d['cam'][1]:.1f}  (x right, z down)", fill="black")
    tiles.append(im)
c = 3; rows = (len(tiles) + c - 1) // c
o = Image.new("RGB", (520 * c, 520 * rows), "white")
for i, im in enumerate(tiles): o.paste(im, ((i % c) * 520, (i // c) * 520))
o.save(sys.argv[2])
