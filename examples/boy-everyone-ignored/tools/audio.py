"""Score, sound design and mix, synthesized locally (no samples, no downloads).
Writes assets/audio/music.wav, sfx.wav and mix_preview.wav (48 kHz stereo). Run after tools/tts.py and tools/steps.cjs."""
import json, numpy as np, soundfile as sf
from scipy.signal import fftconvolve, butter, sosfilt, resample_poly
from kokoro_onnx import Kokoro

SR = 48000
DUR = 30.0
N = int(SR * DUR)
rng = np.random.default_rng(7)


def buf():
    return np.zeros((N, 2), np.float32)


def place(dst, sig, t, gain=1.0, pan=0.0):
    """Add mono or stereo signal at time t (s) with equal-power pan."""
    i = int(t * SR)
    if i >= N:
        return
    if sig.ndim == 1:
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        sig = np.stack([sig * l, sig * r], 1)
    n = min(len(sig), N - i)
    if i < 0:
        sig = sig[-i:]
        i = 0
        n = min(len(sig), N)
    dst[i : i + n] += sig[:n] * gain


def env_adsr(n, a=0.005, r=0.3):
    e = np.ones(n, np.float32)
    na, nr = int(a * SR), int(r * SR)
    if na:
        e[:na] = np.linspace(0, 1, na)
    if nr and nr < n:
        e[-nr:] *= np.linspace(1, 0, nr)
    return e


def lp(x, f, order=2):
    return sosfilt(butter(order, f, "low", fs=SR, output="sos"), x, axis=0)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, "high", fs=SR, output="sos"), x, axis=0)


def bp(x, f1, f2, order=2):
    return sosfilt(butter(order, [f1, f2], "band", fs=SR, output="sos"), x, axis=0)


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


NOTE = {n: i for i, n in enumerate(["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"])}


def m(name):  # "A3" -> midi
    return 12 * (int(name[-1]) + 1) + NOTE[name[:-1]]


# ---------------- instruments ----------------
def piano(f, dur=2.5, vel=0.6):
    n = int(SR * dur)
    t = np.arange(n) / SR
    out = np.zeros(n, np.float32)
    B = 0.00035
    for k in range(1, 12):
        fk = f * k * np.sqrt(1 + B * k * k)
        if fk > 12000:
            break
        decay = 0.6 + 0.35 * k + f / 900
        out += (1 / k**1.35) * np.sin(2 * np.pi * fk * t + k) * np.exp(-t * decay)
    ham = rng.standard_normal(int(0.012 * SR)) * np.linspace(1, 0, int(0.012 * SR)) * 0.08
    out[: len(ham)] += lp(ham, 3000)
    out *= env_adsr(n, 0.002, 0.25) * vel * (0.5 + 0.5 * vel)
    return out


def strings(f, dur, vel=0.4, attack=0.7):
    n = int(SR * dur)
    t = np.arange(n) / SR
    out = np.zeros(n, np.float32)
    for d in (-0.0022, -0.0009, 0.0004, 0.0013, 0.0025):
        vib = 1 + 0.0025 * np.sin(2 * np.pi * (5.0 + d * 300) * t + d * 1e3)
        ph = 2 * np.pi * np.cumsum(f * (1 + d) * vib) / SR
        for k in range(1, 18):
            if f * k > 7000:
                break
            out += np.sin(k * ph) / k * np.exp(-k * f / 2600)
    out /= 5
    out *= env_adsr(n, attack, min(0.9, dur * 0.4)) * vel
    return out


def bell(f, dur=2.5, vel=0.3):
    n = int(SR * dur)
    t = np.arange(n) / SR
    out = np.zeros(n, np.float32)
    for r, a, d in ((1, 1, 1.6), (2.76, 0.45, 3.0), (5.4, 0.25, 5.0), (8.9, 0.1, 8.0)):
        out += a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d)
    return out * env_adsr(n, 0.001, 0.2) * vel


def boom(dur=2.2, f0=58, f1=32, vel=1.0):
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 4)
    out = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.8)
    nz = lp(rng.standard_normal(n), 400) * np.exp(-t * 14) * 0.6
    out = np.tanh((out + nz) * 1.6) * vel
    return out.astype(np.float32)


def riser(dur=1.6, vel=0.5):
    n = int(SR * dur)
    t = np.arange(n) / SR
    k = t / dur
    noise = rng.standard_normal(n)
    # time-varying band: process in chunks
    out = np.zeros(n)
    ch = 2400
    for i in range(0, n, ch):
        kk = (i + ch / 2) / n
        fc = 300 + 7000 * kk**2
        seg = bp(noise[max(0, i - 2000) : i + ch], fc * 0.7, min(fc * 1.4, 20000))[-min(ch, n - i) :]
        out[i : i + len(seg)] = seg
    tone = np.sin(2 * np.pi * np.cumsum(180 + 900 * k**2) / SR) * 0.25
    return ((out * 0.8 + tone) * (k**2.2) * vel).astype(np.float32)


def whoosh(dur=0.5, vel=0.5, f0=400, f1=3000):
    n = int(SR * dur)
    t = np.arange(n) / SR
    k = t / dur
    noise = rng.standard_normal(n)
    out = np.zeros(n)
    ch = 1200
    for i in range(0, n, ch):
        kk = (i + ch / 2) / n
        fc = f0 + (f1 - f0) * np.sin(np.pi * kk)
        seg = bp(noise[max(0, i - 1500) : i + ch], fc * 0.6, min(fc * 1.6, 20000))[-min(ch, n - i) :]
        out[i : i + len(seg)] = seg
    return (out * np.sin(np.pi * k) ** 2 * vel).astype(np.float32)


def thud(vel=0.8, f=70):
    n = int(0.45 * SR)
    t = np.arange(n) / SR
    out = np.sin(2 * np.pi * f * t * (1 - t)) * np.exp(-t * 12) + lp(rng.standard_normal(n), 900) * np.exp(-t * 30) * 0.5
    return (np.tanh(out * 1.5) * vel).astype(np.float32)


def step(kind="sneaker", vel=0.4):
    n = int(0.16 * SR)
    t = np.arange(n) / SR
    nz = rng.standard_normal(n)
    if kind == "heel":
        out = hp(nz, 1800) * np.exp(-t * 70) * 1.2 + np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 90) * 0.3
    elif kind == "dress":
        out = bp(nz, 500, 4000) * np.exp(-t * 45) + np.sin(2 * np.pi * 180 * t) * np.exp(-t * 40) * 0.5
    elif kind == "run":
        out = bp(nz, 200, 3000) * np.exp(-t * 28) * 1.2 + np.sin(2 * np.pi * 90 * t) * np.exp(-t * 30) * 0.8
    else:  # soft sneaker on asphalt/stone
        out = bp(nz, 250, 2600) * np.exp(-t * 32) + np.sin(2 * np.pi * 110 * t) * np.exp(-t * 35) * 0.5
    out = lp(out, 5200 if kind == "heel" else 4200, 4)
    return (out * vel * (0.8 + 0.4 * rng.random())).astype(np.float32)


def rustle(dur=0.25, vel=0.3):
    n = int(dur * SR)
    t = np.arange(n) / SR
    nz = bp(rng.standard_normal(n), 1800, 6500, 3)
    am = np.abs(np.sin(2 * np.pi * (18 + 10 * rng.random()) * t)) * np.sin(np.pi * t / dur)
    return (nz * am * vel).astype(np.float32)


def clap(vel=0.5):
    n = int(0.09 * SR)
    t = np.arange(n) / SR
    out = bp(rng.standard_normal(n), 900, 5000) * np.exp(-t * 60)
    return (out * vel).astype(np.float32)


def reverb(x, secs=2.4, wet=0.28, damp=5000):
    n = int(secs * SR)
    t = np.arange(n) / SR
    irL = rng.standard_normal(n) * np.exp(-t * 3.0 / secs * 2.3)
    irR = rng.standard_normal(n) * np.exp(-t * 3.0 / secs * 2.3)
    irL, irR = lp(irL, damp), lp(irR, damp)
    irL[: int(0.012 * SR)] = 0
    irR[: int(0.017 * SR)] = 0
    irL /= np.sqrt((irL**2).sum())
    irR /= np.sqrt((irR**2).sum())
    yl = fftconvolve(x[:, 0], irL)[: len(x)]
    yr = fftconvolve(x[:, 1], irR)[: len(x)]
    return x * (1 - wet) + np.stack([yl, yr], 1) * wet * 1.6


# ================= MUSIC =================
mus = buf()
pads = buf()


def chord_strings(notes, t0, t1, vel=0.32, attack=0.7):
    for i, nn in enumerate(notes):
        place(pads, strings(midi(m(nn)), t1 - t0 + 0.8, vel, attack), t0, 1.0, pan=(-0.5 + i / max(1, len(notes) - 1)) * 0.8)


def arp(notes, t0, t1, step_s, vel=0.45, pan=0.15):
    t = t0
    i = 0
    while t < t1 - 0.05:
        place(mus, piano(midi(m(notes[i % len(notes)])), 2.6, vel * (0.85 + 0.15 * ((i % 4) == 0))), t, 1.0, pan=pan * (1 if i % 2 else -1))
        t += step_s
        i += 1


# 0-3: hook — low drone, three falling piano notes, a deep hit at 0
chord_strings(["A2", "E3", "A3"], 0.0, 3.1, 0.22, 1.2)
for tt, nn, v in ((0.15, "E5", 0.5), (0.9, "C5", 0.45), (1.65, "A4", 0.5), (2.4, "B4", 0.35)):
    place(mus, piano(midi(m(nn)), 3.0, v), tt, 1.0, 0.1)
place(mus, boom(2.5, 50, 30, 0.7), 0.02, 0.7)
# 3-8: bullying — Am F C G arpeggios, tense and sad
prog = [("A3", "C4", "E4", "A4"), ("F3", "A3", "C4", "F4"), ("C3", "G3", "C4", "E4"), ("G3", "B3", "D4", "G4")]
for i, ch in enumerate(prog):
    t0 = 3.0 + i * 1.25
    arp(list(ch), t0, t0 + 1.25, 0.3125, 0.33)
    place(mus, piano(midi(m(ch[0]) - 12), 2.5, 0.5), t0, 0.9)
chord_strings(["A3", "E4"], 3.0, 5.5, 0.16)
chord_strings(["C4", "G4"], 5.5, 8.0, 0.16)
# 8-14: the fall — Dm Am E Dm, heartbeat under the fall
for (t0, ch) in ((8.0, ("D3", "F3", "A3", "D4")), (9.5, ("A2", "E3", "A3", "C4")), (11.0, ("E3", "G#3", "B3", "E4")), (12.5, ("D3", "F3", "A3", "D4"))):
    arp(list(ch), t0, t0 + 1.5, 0.375, 0.3)
    chord_strings([ch[1], ch[3]], t0, t0 + 1.5, 0.2)
for tb in (10.62, 11.3, 11.98, 12.66, 13.34):
    place(mus, thud(0.55, 52), tb, 0.8)
    place(mus, thud(0.35, 48), tb + 0.24, 0.8)
# 14-20: kindness — warm F C G Am, melody, swell
for (t0, ch) in ((14.0, ("F3", "A3", "C4", "F4")), (15.5, ("C3", "G3", "C4", "E4")), (17.0, ("G3", "B3", "D4", "G4")), (18.5, ("A3", "C4", "E4", "A4"))):
    arp(list(ch), t0, t0 + 1.5, 0.25, 0.32)
    chord_strings([ch[0], ch[2], ch[3]], t0, t0 + 1.5, 0.28)
    place(mus, piano(midi(m(ch[0]) - 12), 3, 0.55), t0, 0.9)
mel = [(14.0, "C5"), (14.75, "A4"), (15.5, "G4"), (16.25, "E5"), (17.0, "D5"), (17.75, "B4"), (18.5, "C5"), (19.0, "E5"), (19.5, "A5")]
for tt, nn in mel:
    place(mus, piano(midi(m(nn)), 2.4, 0.42), tt, 1.0, 0.2)
place(mus, riser(1.55, 0.55), 18.6, 1.0)
# 20.25: the twist — hit, then suspense pulse
place(mus, boom(2.6, 62, 30, 1.0), 20.25, 1.0)
place(mus, whoosh(0.4, 0.35, 3000, 400), 20.0, 1.0)
for i in range(9):
    tt = 20.75 + i * 0.25
    place(mus, piano(midi(m("A2")), 0.5, 0.35 if i % 2 == 0 else 0.22), tt, 1.0)
chord_strings(["A2", "E3"], 20.3, 22.5, 0.2, 0.3)
# "Remember me, son?" — near silence, one high string
chord_strings(["E5"], 22.4, 24.0, 0.12, 0.4)
# 24: swell — F, G, then C major lift
chord_strings(["F3", "A3", "C4", "F4", "A4"], 24.0, 25.6, 0.33, 0.25)
place(mus, boom(1.6, 70, 40, 0.45), 24.0, 1.0)
chord_strings(["G3", "B3", "D4", "G4"], 25.6, 26.6, 0.33, 0.2)
for (t0, ch) in ((26.6, ("C3", "G3", "C4", "E4")), (27.5, ("G2", "D3", "G3", "B3")), (28.4, ("A2", "E3", "A3", "C4")), (29.2, ("F2", "C3", "F3", "A3"))):
    chord_strings([c for c in ch] + [ch[2][:-1] + "5"], t0, t0 + 1.1 if t0 < 29 else 31, 0.3, 0.3)
    arp(list(ch[1:]) + [ch[3][:-1] + "5"], t0, min(t0 + 0.9, 30), 0.15, 0.3)
    place(mus, piano(midi(m(ch[0])), 3, 0.6), t0, 0.9)
for tt, nn in ((26.6, "E5"), (27.2, "G5"), (27.5, "D5"), (28.4, "C5"), (28.8, "E5"), (29.2, "F5")):
    place(mus, piano(midi(m(nn)), 2.6, 0.45), tt, 1.0, -0.2)
for i, nn in enumerate(["C6", "E6", "G6", "C7"]):
    place(mus, bell(midi(m(nn)), 2.5, 0.16), 26.3 + i * 0.07, 1.0, -0.5 + i * 0.33)

music = reverb(mus + pads, 2.8, 0.32)
music = hp(music, 35)
# fade the end, silence right before the boom (the cut to black)
tt = np.arange(N) / SR
gate = np.ones(N)
gate[(tt > 20.12) & (tt < 20.25)] = 0.0
gate = np.convolve(gate, np.ones(240) / 240, "same")
music *= gate[:, None]
music *= np.clip((30 - tt) / 0.6, 0, 1)[:, None]

# ================= SFX =================
sfx = buf()
amb = buf()
# schoolyard ambience 0-8: murmur + birds
mur = bp(rng.standard_normal(N), 250, 2200) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.37 * tt) * np.sin(2 * np.pi * 0.11 * tt + 1))
mur2 = bp(rng.standard_normal(N), 300, 1800) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.23 * tt + 2))
amb += np.stack([mur, mur2], 1) * 0.022 * ((tt < 8.0))[:, None]
for i in range(16):
    t0 = rng.random() * 30
    n = int(0.12 * SR)
    tb = np.arange(n) / SR
    f = 3200 + 1600 * rng.random()
    chirp = np.sin(2 * np.pi * np.cumsum(f + 1500 * np.sin(2 * np.pi * 18 * tb)) / SR) * np.sin(np.pi * tb / 0.12) * 0.03
    for r in range(2 + int(rng.random() * 3)):
        place(amb, chirp, t0 + r * 0.16, 1.0, pan=rng.random() * 2 - 1)
# street ambience 8-20.25: city rumble + car passes
rumble = lp(rng.standard_normal(N), 180) * 0.09 + bp(rng.standard_normal(N), 400, 1500) * 0.012
amb += np.stack([rumble, rumble], 1) * ((tt >= 8.0) & (tt < 20.25))[:, None]
for tpass in (9.4, 13.2, 16.9):
    place(sfx, whoosh(1.6, 0.16, 120, 900), tpass, 1.0, pan=0.4)
    place(sfx, lp(rng.standard_normal(int(1.6 * SR)), 140) * np.sin(np.linspace(0, np.pi, int(1.6 * SR))) * 0.2, tpass, 1.0)
# morning ambience 20.25-30: lighter murmur + birds (already), soft wind
amb += np.stack([mur2, mur], 1) * 0.013 * (tt >= 20.25)[:, None]

# footsteps from the motion engine
steps = json.load(open("tools/steps.json"))
kinds = {"leo": "sneaker", "hale": "dress", "woman": "heel", "suitman": "dress", "kid1": "sneaker", "haleSuit": "dress", "kid3": "sneaker"}
gains = {"leo": 0.5, "hale": 0.32, "woman": 0.1, "suitman": 0.12, "kid1": 0.06, "haleSuit": 0.45, "kid3": 0.05}
for cid, ev in steps.items():
    if cid not in kinds:
        continue
    for t, sp, x, z in ev:
        k = "run" if sp > 5 else kinds[cid]
        g = gains[cid] * (1.3 if k == "run" else 1.0)
        place(sfx, step(k, g), t, 1.0, pan=float(np.clip((x - 34) / 20, -0.6, 0.6)))
# cane taps while the old man walks
for t, *_ in steps.get("hale", []):
    place(sfx, lp(step("heel", 0.1), 3000), t + 0.18, 1.0, 0.1)

# voices from Kokoro: taunt + laughs (pitched up a little to sound young)
K = Kokoro("/root/.cache/hyperframes/tts/models/kokoro-v1.0.onnx", "/root/.cache/hyperframes/tts/voices/voices-v1.0.bin")


def voice(text, v, speed=1.1, pitch=1.12, lang="en-us"):
    a, sr = K.create(text, voice=v, speed=speed, lang=lang)
    idx = np.where(np.abs(a) > 0.004)[0]
    a = a[max(0, idx[0] - 100) : idx[-1] + 400]
    up = int(round(SR / pitch))
    return resample_poly(a, up, sr).astype(np.float32)


taunt = voice("Nice shoes, loser!", "am_puck", 1.15, 1.1)
place(sfx, taunt / np.abs(taunt).max() * 0.55, 2.3, 1.0, -0.1)
for t, v, txt, pan, g in (
    (1.75, "af_sky", "Ha ha ha!", 0.4, 0.18),
    (3.15, "am_puck", "Ha ha ha ha!", -0.3, 0.2),
    (4.4, "am_echo", "Ha ha!", 0.2, 0.14),
    (5.4, "af_nicole", "Hee hee hee!", 0.45, 0.13),
    (6.5, "am_puck", "Ha ha ha!", -0.35, 0.16),
    (7.3, "af_sky", "Ha ha!", 0.3, 0.12),
):
    a = voice(txt, v, 1.25, 1.18)
    place(sfx, a / np.abs(a).max() * g, t, 1.0, pan)

# the fall: cane clatter, papers, body thud
place(sfx, thud(0.75, 85), 10.66, 1.0)
for i in range(4):
    place(sfx, step("heel", 0.25 - i * 0.05), 10.52 + i * 0.09, 1.0, 0.2)
for i in range(7):
    place(sfx, rustle(0.22 + rng.random() * 0.2, 0.07), 10.5 + i * 0.13, 1.0, rng.random() - 0.5)
# whip transitions
place(sfx, whoosh(0.45, 0.4, 600, 4000), 7.72, 1.0)
place(sfx, whoosh(0.35, 0.2, 2000, 500), 8.0, 1.0)
# kneel + help up cloth
place(sfx, rustle(0.35, 0.18), 14.85, 1.0)
place(sfx, rustle(0.5, 0.14), 16.05, 1.0)
# paper pick-ups (match PAPER.pick0 + i * pickStep)
for i in range(9):
    place(sfx, rustle(0.12, 0.16), 17.45 + i * 0.15, 1.0, -0.2 + 0.05 * i)
# hand over the stack
place(sfx, rustle(0.25, 0.15), 19.3, 1.0)
# limo: engine approach, tyres, door
n = int(1.8 * SR)
te = np.arange(n) / SR
eng = (np.sin(2 * np.pi * np.cumsum(38 + 10 * (1 - te / 1.8)) / SR) * 0.5 + lp(rng.standard_normal(n), 300) * 0.4) * np.minimum(1, te * 2) * (1 - 0.6 * te / 1.8)
place(sfx, eng.astype(np.float32) * 0.35, 20.25, 1.0, 0.3)
place(sfx, bp(rng.standard_normal(int(0.4 * SR)), 1500, 4000) * np.linspace(0.04, 0, int(0.4 * SR)), 21.55, 1.0, 0.3)
place(sfx, step("heel", 0.35), 21.82, 1.0, 0.3)
place(sfx, thud(0.25, 110), 24.75, 1.0, 0.3)
# impact sting on the reveal of who he is, shimmer on the card
place(sfx, whoosh(0.5, 0.25, 300, 2500), 23.6, 1.0)
for i in range(18):
    place(sfx, bell(midi(84 + int(rng.random() * 12)), 1.2, 0.05), 26.3 + rng.random() * 0.9, 1.0, rng.random() * 2 - 1)
# applause from the kids 27.6+
for i in range(140):
    t0 = 27.6 + rng.random() * 2.3
    place(sfx, clap(0.12 + 0.08 * rng.random()), t0, 1.0, rng.random() * 1.6 - 0.8)

sfx = lp(reverb(sfx + amb, 1.2, 0.18, 6000), 9000, 4)
sfx *= np.clip((30 - tt) / 0.5, 0, 1)[:, None]

# ================= MIX =================
vo, vsr = sf.read("assets/audio/vo.wav")
vo = resample_poly(vo, SR, vsr).astype(np.float32)[:N]
vo = np.pad(vo, (0, N - len(vo)))
vo = hp(vo, 70)
# gentle compression on the voice
venv = np.convolve(np.abs(vo), np.ones(480) / 480, "same")
gain = 1 / np.maximum(1, (venv / 0.12) ** 0.45)
vo = vo * gain
vo = vo / np.abs(vo).max() * 0.85
vo2 = np.stack([vo, vo], 1)
# duck music + sfx under the voice
act = np.convolve((np.abs(vo) > 0.02).astype(float), np.ones(int(0.25 * SR)) / (0.25 * SR), "same")
duck = 1 - 0.55 * np.clip(act * 3, 0, 1)
duck = np.convolve(duck, np.ones(2400) / 2400, "same")
music = music / np.abs(music).max() * 0.55 * duck[:, None]
sfx = sfx / np.abs(sfx).max() * 0.6 * (0.55 + 0.45 * duck)[:, None]
sf.write("assets/audio/music.wav", music.astype(np.float32), SR)
sf.write("assets/audio/sfx.wav", sfx.astype(np.float32), SR)
sf.write("assets/audio/voice.wav", vo2.astype(np.float32), SR)
mix = vo2 + music + sfx
mix = mix / np.abs(mix).max() * 0.89
sf.write("assets/audio/mix_preview.wav", mix.astype(np.float32), SR)
print("ok")
