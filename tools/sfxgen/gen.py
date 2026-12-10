"""GoblinVTT spell sound set: offline render -> WAV (48 kHz stereo)."""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from dsp import *
import scipy.io.wavfile as wf

OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/sfxgen/wav'
os.makedirs(OUT, exist_ok=True)
R = {}
def snd(name):
    def deco(fn): R[name] = fn; return fn
    return deco

# ---------- shared building blocks ----------
def thump(f0=90, f1=35, d=0.6, dec=0.18, click=0.4):
    x = sine(sweep(f0, f1, d), d) * env_ad(d, 0.004, dec)
    c = hp(white(0.02), 1500) * env_ad(0.02, 0.0005, 0.004) * click
    return mix((x, 1, 0), (c, 1, 0))
def whoosh(d=0.6, f0=600, f1=3000, q=1.2, peak=0.5, color=pink):
    x = moving_bp(color(d), lambda t: f0 * (f1 / f0) ** t, q)
    return x * env_lin(d, [(0, 0), (d * peak, 1), (d, 0)])
def saw(f, d, voices=1, det=0.006):
    t = T(d); y = np.zeros_like(t)
    for v in range(voices):
        ff = np.asarray(f) * (1 + det * (v - (voices - 1) / 2))
        ph = np.cumsum(np.broadcast_to(ff, t.shape)) / SR + rng.uniform()
        y += 2 * (ph % 1) - 1
    return y / voices
def formant(x, fs=(800, 1150, 2900), qs=(6, 8, 10), gs=(1, 0.6, 0.3)):
    return sum(bp(x, f, q) * g for f, q, g in zip(fs, qs, gs))
def choir(freqs, d, vowel=(800, 1150, 2900), att=0.4, rel=None):
    y = sum(formant(saw(f * (1 + 0.004 * np.sin(2 * np.pi * (4.5 + i * 0.3) * T(d))), d, 3, 0.008), vowel) for i, f in enumerate(freqs))
    rel = rel or d * 0.4
    return y * env_lin(d, [(0, 0), (att, 1), (d - rel, 0.8), (d, 0)])
def bells(freqs, d, dec=1.2, ratio=1.4, index=2.0, step=0.0):
    return mix(*[(fm_bell(f, d, ratio, index, dec), 1, i * step) for i, f in enumerate(freqs)])
def crystals(n, d, fmin=2500, fmax=9000, spread=0.25):
    parts = []
    for i in range(n):
        f = np.exp(rng.uniform(np.log(fmin), np.log(fmax)))
        m = modal([f, f * 2.32, f * 4.25], [0.12, 0.07, 0.04], [1, 0.4, 0.2], 0.4, 0.01)
        parts.append((panl(m, rng.uniform(-0.7, 0.7)), rng.uniform(0.3, 1.0), rng.uniform(0, spread)))
    return mix(*parts)
def rumble(d, f=120, amp_rate=6):
    x = lp(brown(d), f, 4); mod = np.clip(lp(rng.standard_normal(N(d)), amp_rate, 2) * 8 + 1, 0.1, None)
    return x * mod / (np.std(x * mod) + 1e-9)
def sizzle(d, rate=900, curve=None):
    return crackle(d, rate, 6500, 0.9, 0.0015, curve) + hp(white(d), 5000) * 0.08
def ws(x, w=0.6, ms=9): return widen(x, ms, w)

# ======================= CAST (per family) =======================
@snd('cast_fire')
def _():
    d = 0.9; a = whoosh(d, 200, 2200, 0.8, 0.85, pink) * 0.8
    c = crackle(d, 60, 2500, 1, 0.003, lambda t: t ** 1.5) * 1.6
    fl = moving_lp(pink(d), lambda t: 300 + 2500 * t ** 2) * env_lin(d, [(0, 0), (0.8, 0.7), (0.9, 0)])
    return reverb(mix((ws(a), 1, 0), (ws(c), 1, 0), (ws(fl), 0.7, 0), (thump(110, 50, 0.4, 0.09, 0.2), 0.6, 0.78)), 0.9, 0.18)
@snd('cast_frost')
def _():
    d = 1.0; air = moving_bp(white(d), lambda t: 2500 + 5000 * t, 2.0) * env_lin(d, [(0, 0), (0.85, 0.6), (1, 0)])
    g = grains(d, 40, 2500, 9000, (0.03, 0.12), lambda t: 0.2 + t)
    return reverb(mix((ws(air), 0.7, 0), (ws(g, 0.9), 0.55, 0), (crystals(5, 0.3, 4000, 9000), 0.35, 0.7)), 1.6, 0.3)
@snd('cast_storm')
def _():
    d = 0.9; t = T(d); f = 80 * (1 + 2 * (t / d) ** 2)
    hum = lp(saw(f, d, 3, 0.01), 1800) * env_lin(d, [(0, 0), (0.85, 0.8), (0.9, 0)])
    sp = crackle(d, 50, 4500, 1.2, 0.002, lambda u: 0.1 + u ** 2) * 2.2
    return reverb(mix((ws(hum, 0.4), 0.45, 0), (ws(sp, 0.8), 1, 0)), 0.8, 0.15)
@snd('cast_arcane')
def _():
    d = 1.0; sw = moving_bp(pink(d), lambda t: 400 * 12 ** t, 3.0) * env_lin(d, [(0, 0), (0.9, 1), (1, 0)])
    b = bells([523, 659, 784, 1047], 0.9, 0.5, 1.5, 1.8, 0.1)
    return reverb(mix((ws(sw), 0.6, 0), (b, 0.25, 0.1), (ws(grains(d, 30, 1500, 6000, (0.04, 0.1), lambda t: t)), 0.4, 0)), 1.5, 0.3)
@snd('cast_light')
def _():
    d = 1.3; c = choir([262, 330, 392, 523], d, (800, 1150, 2900), 0.7, 0.4)
    g = grains(d, 25, 2000, 7000, (0.05, 0.15), lambda t: t)
    return reverb(mix((ws(c, 0.7), 0.6, 0), (ws(g), 0.35, 0), (bells([1568, 2093], 1.0, 0.6, 2.0, 1.0, 0.05), 0.18, 0.9)), 2.2, 0.35)
@snd('cast_life')
def _():
    d = 1.2; notes = [392, 494, 587, 784, 988]
    pl = mix(*[(modal([f, 2 * f, 3 * f], [0.5, 0.3, 0.15], [1, 0.3, 0.12], 0.9), 1, i * 0.09) for i, f in enumerate(notes)])
    pad = choir([196, 294], d, (500, 900, 2600), 0.6) * 0.5
    return reverb(mix((pl, 0.4, 0), (ws(pad), 0.5, 0)), 1.8, 0.3)
@snd('cast_decay')
def _():
    d = 1.1; t = T(d); drone = lp(saw(55 * (1 - 0.15 * t / d), d, 3, 0.02), 400) * env_lin(d, [(0, 0), (0.7, 1), (1.1, 0)])
    wh = formant(pink(d), (600, 1000, 2400), (5, 6, 8)) * env_lin(d, [(0, 0), (0.5, 1), (1.0, 0.2), (1.1, 0)])
    return reverb(mix((ws(drone, 0.3), 0.6, 0), (ws(wh, 0.8), 0.7, 0)), 1.6, 0.35, dark=0.9)
@snd('cast_nature')
def _():
    d = 1.0; rus = crackle(d, 400, 3000, 0.7, 0.002, lambda t: 0.3 + t) * 0.8
    creak = modal([140, 310, 560], [0.4, 0.25, 0.15], [1, 0.5, 0.3], d) * env_lin(d, [(0, 0), (0.4, 1), (1, 0.3)])
    return reverb(mix((ws(rus), 1, 0), (ws(creak, 0.3), 0.35, 0.2)), 1.0, 0.2)
@snd('cast_force')
def _():
    d = 1.0; w = whoosh(d, 300, 1500, 1.5, 0.8, pink); r = rumble(d, 90) * env_lin(d, [(0, 0), (0.8, 1), (1, 0)])
    return reverb(mix((ws(w, 0.9), 0.8, 0), (st(r), 0.35, 0)), 1.0, 0.2)

# ======================= TRAVEL =======================
@snd('whoosh_fire')
def _():
    d = 0.6; w = whoosh(d, 2500, 500, 1.0, 0.45, pink); c = crackle(d, 90, 3000, 1, 0.003) * env_lin(d, [(0, 0), (0.3, 1), (0.6, 0)]) * 1.4
    roar = moving_lp(pink(d), lambda t: 1500 - 900 * t) * env_lin(d, [(0, 0), (0.3, 0.6), (0.6, 0)])
    return reverb(mix((ws(w), 0.8, 0), (ws(c), 1, 0), (ws(roar), 0.6, 0)), 0.6, 0.12)
@snd('whoosh_ice')
def _():
    d = 0.6; w = whoosh(d, 6000, 2000, 1.8, 0.45, white); g = grains(d, 60, 4000, 10000, (0.01, 0.04))
    return reverb(mix((ws(w), 0.7, 0), (ws(g), 0.35, 0)), 0.9, 0.2)
@snd('whoosh_arcane')
def _():
    d = 0.4; t = T(d); z = sine(sweep(1800, 400, d), d) * env_ad(d, 0.01, 0.12)
    z2 = sine(sweep(2700, 600, d), d) * env_ad(d, 0.01, 0.1) * 0.5
    w = whoosh(d, 3000, 900, 2, 0.4, pink) * 0.6
    return reverb(mix((ws(z + z2, 0.4), 0.35, 0), (ws(w), 0.8, 0)), 0.8, 0.2)
@snd('whoosh_dark')
def _():
    d = 0.6; w = whoosh(d, 900, 250, 1.2, 0.5, brown); wh = formant(pink(d), (500, 900, 2300)) * env_lin(d, [(0, 0), (0.3, 1), (0.6, 0)])
    return reverb(mix((ws(w), 0.9, 0), (ws(wh, 0.8), 0.45, 0)), 1.2, 0.3, dark=0.9)
@snd('beam')
def _():
    d = 0.9; t = T(d); trem = 0.75 + 0.25 * np.sin(2 * np.pi * 23 * t)
    b = lp(saw(np.array(220.0), d, 4, 0.012), 3000) + 0.6 * lp(saw(np.array(330.0), d, 3, 0.01), 2500)
    b = b * trem * env_lin(d, [(0, 0), (0.04, 1), (0.6, 0.8), (0.9, 0)])
    return reverb(mix((ws(b, 0.5), 0.4, 0), (ws(whoosh(d, 4000, 1500, 2, 0.1, white)), 0.3, 0)), 0.9, 0.2)
@snd('zap')
def _():
    d = 0.45; sp = crackle(d, 500, 4000, 0.9, 0.0012) * 1.5; t = T(d)
    buzz = lp(saw(np.array(110.0), d, 2, 0.02), 2500) * (0.6 + 0.4 * (rng.random(N(d)) > 0.5)) * env_ad(d, 0.005, 0.15)
    return reverb(mix((ws(sp), 1, 0), (ws(buzz, 0.3), 0.4, 0)), 0.6, 0.15)

# ======================= FIRE =======================
@snd('hit_fire')
def _():
    d = 1.1; fl = moving_lp(pink(d), lambda t: 4000 * (1 - t) + 300) * env_ad(d, 0.01, 0.25)
    c = crackle(d, 120, 2800, 1, 0.003, lambda t: np.exp(-3 * t)) * 1.5
    return reverb(mix((thump(120, 45, 0.5, 0.1, 0.5), 0.8, 0), (ws(fl), 0.9, 0), (ws(c), 1, 0.03)), 1.0, 0.2)
@snd('boom_fire')
def _():
    d = 2.8; sub = thump(95, 28, 1.6, 0.45, 0.9)
    body = saturate(lp(brown(d), 900, 2) * env_ad(d, 0.006, 0.45), 2.5)
    crunch = bp(white(0.4), 1800, 0.7) * env_ad(0.4, 0.002, 0.06)
    fireball = moving_lp(pink(d), lambda t: 6000 * np.exp(-4 * t) + 200) * env_ad(d, 0.01, 0.7)
    debris = crackle(d, 160, 3000, 0.9, 0.003, lambda t: np.exp(-2.2 * t)) * 1.6
    pre = whoosh(0.25, 300, 3000, 1, 0.95, pink)
    return reverb(mix((pre, 0.35, 0), (sub, 1.2, 0.22), (ws(body, 0.5), 0.9, 0.22), (ws(crunch), 0.7, 0.22), (ws(fireball, 0.8), 0.8, 0.22), (ws(debris), 0.8, 0.3)), 2.6, 0.32)
@snd('roar_fire')
def _():
    d = 1.4; base = pink(d); turb = np.clip(1 + 0.5 * lp(rng.standard_normal(N(d)), 12, 2) * 10, 0.2, None)
    roar = moving_lp(base * turb, lambda t: 2200 - 900 * t) * env_lin(d, [(0, 0), (0.08, 1), (1.0, 0.8), (1.4, 0)])
    c = crackle(d, 140, 2600, 1, 0.003) * 1.3
    return reverb(mix((ws(roar, 0.8), 1, 0), (ws(c), 0.8, 0), (thump(80, 40, 0.5, 0.15, 0.2), 0.5, 0)), 1.0, 0.2)
@snd('column_fire')
def _():
    d = 2.0; down = whoosh(0.5, 4000, 400, 1.2, 0.9, pink)
    roar = moving_lp(pink(1.6), lambda t: 3500 * np.exp(-1.5 * t) + 300) * env_ad(1.6, 0.02, 0.5)
    return reverb(mix((ws(down), 0.7, 0), (thump(100, 32, 1.0, 0.3, 0.7), 1.1, 0.45), (ws(roar, 0.8), 0.9, 0.45), (ws(crackle(1.4, 150, 3000, 1, 0.003, lambda t: np.exp(-2 * t))), 1.2, 0.5)), 2.0, 0.3)

# ======================= FROST =======================
@snd('hit_ice')
def _():
    d = 1.2; cr = crystals(14, 1.0, 2500, 11000, 0.12); crunch = bp(white(0.25), 3500, 0.8) * env_ad(0.25, 0.001, 0.05)
    return reverb(mix((thump(150, 70, 0.3, 0.06, 0.6), 0.6, 0), (ws(crunch), 0.9, 0), (cr, 0.55, 0.01)), 1.4, 0.28)
@snd('blast_cold')
def _():
    d = 1.6; blast = moving_bp(white(d), lambda t: 6000 - 3000 * t, 1.2) * env_lin(d, [(0, 0), (0.05, 1), (1.0, 0.5), (1.6, 0)])
    form = crackle(d, 300, 7000, 1.5, 0.0015, lambda t: t) * 1.2
    return reverb(mix((ws(blast), 0.8, 0), (ws(form), 0.9, 0), (crystals(10, 1.2, 3000, 10000, 1.0), 0.35, 0.3)), 1.6, 0.3)
@snd('hail')
def _():
    d = 2.2; pel = crackle(d, 90, 2500, 0.8, 0.004, lambda t: np.sin(np.pi * min(1, t * 1.2)) + 0.05) * 1.5
    th = crackle(d, 18, 200, 0.8, 0.02, lambda t: np.sin(np.pi * min(1, t * 1.2)) + 0.05) * 2.5
    wind = whoosh(d, 600, 1200, 0.8, 0.4, pink) * 0.5
    return reverb(mix((ws(pel), 1, 0), (ws(th, 0.3), 0.8, 0), (ws(wind), 0.6, 0), (crystals(12, 1.6, 3000, 9000, 1.6), 0.25, 0.2)), 1.3, 0.25)

# ======================= STORM =======================
@snd('strike_lightning')
def _():
    d = 3.0; crack = mix(*[(hp(white(0.03), 1200) * env_ad(0.03, 0.0003, 0.006), rng.uniform(0.5, 1), k * 0.018) for k in range(7)])
    zz = crackle(0.25, 900, 5000, 0.8, 0.001) * 1.2
    roll = rumble(2.6, 160, 4) * env_lin(2.6, [(0, 0), (0.15, 1), (1.2, 0.5), (2.6, 0)])
    return reverb(mix((st(crack), 1.2, 0), (ws(zz), 0.9, 0), (thump(70, 30, 1.0, 0.35, 0.3), 0.9, 0.05), (ws(roll, 0.6), 0.9, 0.12)), 2.4, 0.3)
@snd('boom_thunder')
def _():
    d = 1.8; pres = whoosh(0.8, 2500, 200, 0.8, 0.05, pink)
    return reverb(mix((thump(75, 26, 1.4, 0.4, 1.0), 1.3, 0), (ws(saturate(lp(brown(d), 600) * env_ad(d, 0.005, 0.35), 2)), 0.8, 0), (ws(pres), 0.6, 0)), 2.2, 0.3)
@snd('shatter')
def _():
    d = 1.8; ring = modal([1320, 1985, 2790, 3710], [0.9, 0.6, 0.45, 0.3], [1, 0.7, 0.5, 0.3], d) * 0.6
    glass = crystals(24, 1.2, 3000, 12000, 0.35); burst = bp(white(0.15), 4000, 0.7) * env_ad(0.15, 0.0005, 0.03)
    return reverb(mix((thump(110, 50, 0.4, 0.08, 1), 0.8, 0), (ws(burst), 1, 0), (ws(ring, 0.3), 0.5, 0), (glass, 0.5, 0.02)), 1.8, 0.3)
@snd('zap_touch')
def _():
    d = 0.6; sp = crackle(d, 800, 3500, 0.8, 0.001, lambda t: np.exp(-3 * t)) * 1.6
    buzz = lp(saw(np.array(95.0), d, 3, 0.03), 2200) * env_ad(d, 0.003, 0.12)
    return reverb(mix((ws(sp), 1, 0), (ws(buzz, 0.3), 0.6, 0), (thump(160, 80, 0.15, 0.04, 0.5), 0.4, 0)), 0.6, 0.12)

# ======================= ARCANE =======================
@snd('hit_force')
def _():
    d = 0.9; sh = bells([880, 1320], 0.8, 0.35, 1.41, 1.2) * 0.5
    return reverb(mix((thump(130, 55, 0.4, 0.07, 0.6), 1, 0), (ws(bp(white(0.12), 1500, 1) * env_ad(0.12, 0.001, 0.03)), 0.6, 0), (sh, 0.35, 0.01), (ws(grains(0.6, 40, 2000, 6000, (0.02, 0.06), lambda t: 1 - t)), 0.3, 0.02)), 1.2, 0.25)
@snd('ward')
def _():
    d = 1.1; sh = bells([1175, 1760, 2349], d, 0.6, 2.0, 2.5, 0.01); hum = sine(220, d) * env_ad(d, 0.02, 0.4) * 0.4
    sw = whoosh(0.3, 1500, 6000, 2, 0.6, white) * 0.5
    return reverb(mix((ws(sw), 0.7, 0), (sh, 0.4, 0.05), (ws(hum, 0.4), 0.5, 0.05)), 1.4, 0.3)
@snd('blink')
def _():
    d = 1.0; rev = moving_bp(pink(0.45), lambda t: 500 * 10 ** t, 2) * env_lin(0.45, [(0, 0), (0.43, 1), (0.45, 0)])
    pop = sine(sweep(900, 200, 0.12), 0.12) * env_ad(0.12, 0.001, 0.03)
    sp = grains(0.6, 70, 2500, 8000, (0.02, 0.06), lambda t: 1 - t)
    return reverb(mix((ws(rev), 0.8, 0), (ws(pop, 0.3), 0.8, 0.45), (ws(sp), 0.4, 0.45)), 1.3, 0.3)
@snd('dispel')
def _():
    d = 1.2; suck = moving_bp(pink(0.6), lambda t: 6000 / 10 ** t, 2) * env_lin(0.6, [(0, 0), (0.55, 1), (0.6, 0)])
    down = sine(sweep(1500, 120, 0.6), 0.6) * env_ad(0.6, 0.005, 0.25)
    return reverb(mix((ws(suck), 0.8, 0), (ws(down, 0.3), 0.4, 0.55), (thump(120, 40, 0.4, 0.1, 0.4), 0.7, 0.58)), 1.6, 0.3)
@snd('psychic')
def _():
    d = 1.3; t = T(d); whine = sine(sweep(600, 2400, d) * (1 + 0.03 * np.sin(2 * np.pi * 7 * t)), d) * env_ad(d, 0.05, 0.5)
    w2 = sine(sweep(640, 2300, d), d) * env_ad(d, 0.05, 0.5); ring = sine(4200, d) * env_ad(d, 0.2, 0.6) * 0.15
    return reverb(mix((thump(90, 40, 0.4, 0.1, 0.2), 0.6, 0), (ws(whine + w2, 0.5), 0.22, 0), (ws(ring), 1, 0.1)), 1.8, 0.35)

# ======================= LIGHT =======================
@snd('hit_radiant')
def _():
    d = 1.4; b = bells([1047, 1319, 1568, 2093], d, 0.8, 2.0, 1.5, 0.015)
    air = whoosh(0.5, 2000, 8000, 1.5, 0.05, white)
    return reverb(mix((thump(140, 60, 0.3, 0.06, 0.3), 0.6, 0), (ws(air), 0.5, 0), (b, 0.35, 0), (ws(grains(1.0, 40, 3000, 9000, (0.03, 0.1), lambda t: 1 - t)), 0.3, 0.05)), 2.0, 0.35)
@snd('pillar_light')
def _():
    d = 2.2; c = choir([262, 392, 523, 659], d, (800, 1150, 2900), 0.25, 1.0)
    down = whoosh(0.4, 8000, 1500, 1.5, 0.3, white)
    return reverb(mix((ws(down), 0.6, 0), (thump(120, 45, 0.6, 0.15, 0.4), 0.7, 0.2), (ws(c, 0.7), 0.6, 0.2), (bells([2093, 2637], 1.6, 0.9, 2.0, 1.0, 0.1), 0.15, 0.25)), 2.6, 0.4)
@snd('bless')
def _():
    d = 1.2; notes = [1047, 1319, 1568, 2093, 2637]
    return reverb(mix(*[(fm_bell(f, 0.9, 3.01, 1.2, 0.35), 0.3, i * 0.07) for i, f in enumerate(notes)], (ws(grains(d, 40, 3000, 9000, (0.03, 0.1))), 0.3, 0)), 2.0, 0.4)

# ======================= LIFE =======================
@snd('heal')
def _():
    d = 1.6; ch = bells([523, 659, 784, 1047], d, 1.0, 1.0, 0.8, 0.04)
    pad = choir([262, 392], d, (500, 900, 2600), 0.4) * 0.6
    sh = grains(d, 35, 2000, 8000, (0.05, 0.15), lambda t: 0.3 + t)
    return reverb(mix((ch, 0.3, 0), (ws(pad), 0.4, 0), (ws(sh), 0.3, 0.1)), 2.2, 0.4)
@snd('heal_big')
def _():
    d = 2.6; c = choir([196, 262, 330, 392, 523], d, (700, 1100, 2800), 0.8, 1.0)
    b = bells([784, 988, 1175, 1568, 1976], 2.0, 1.2, 1.0, 0.8, 0.12)
    swell = lp(brown(d), 200) * env_lin(d, [(0, 0), (1.0, 1), (2.6, 0)])
    return reverb(mix((ws(c, 0.7), 0.55, 0), (b, 0.25, 0.5), (st(swell), 0.35, 0), (ws(grains(d, 30, 2500, 9000, (0.05, 0.15), lambda t: t)), 0.25, 0.3)), 2.8, 0.45)

# ======================= DECAY =======================
@snd('hit_necrotic')
def _():
    d = 1.4; t = T(d); groan = lp(saw(70 * (1 - 0.2 * t / d), d, 4, 0.02), 600) * env_ad(d, 0.02, 0.4)
    hiss = moving_bp(pink(d), lambda u: 3000 - 2000 * u, 1.5) * env_ad(d, 0.01, 0.35)
    diss = (sine(311, d) + sine(330, d)) * env_ad(d, 0.01, 0.3) * 0.3
    return reverb(mix((thump(100, 35, 0.6, 0.15, 0.5), 0.9, 0), (ws(groan, 0.4), 0.5, 0), (ws(hiss), 0.7, 0), (ws(diss, 0.5), 0.3, 0)), 1.8, 0.35, dark=0.9)
@snd('drain')
def _():
    d = 1.3; suck = moving_bp(pink(0.7), lambda t: 3000 / 6 ** t, 2) * env_lin(0.7, [(0, 0), (0.6, 1), (0.7, 0)])
    hb = mix((thump(60, 40, 0.25, 0.06, 0), 1, 0), (thump(55, 38, 0.25, 0.06, 0), 0.7, 0.18))
    return reverb(mix((ws(suck), 0.8, 0), (hb, 1.0, 0.65), (ws(formant(pink(1.0), (450, 800, 2300)) * env_ad(1.0, 0.3, 0.3)), 0.4, 0.2)), 1.5, 0.3, dark=0.9)
@snd('doom')
def _():
    d = 2.8; c = choir([110, 116.5, 164.8], d, (450, 800, 2300), 0.15, 1.6) * 0.8
    return reverb(mix((thump(70, 24, 1.8, 0.6, 0.8), 1.3, 0), (ws(saturate(lp(brown(d), 300) * env_ad(d, 0.01, 0.6), 2)), 0.6, 0), (ws(c, 0.6), 0.5, 0.05)), 2.8, 0.4, dark=1.0)

# ======================= NATURE =======================
@snd('hit_acid')
def _():
    d = 1.3; splash = moving_lp(white(0.5), lambda t: 5000 * np.exp(-3 * t) + 400) * env_ad(0.5, 0.003, 0.09)
    bub = mix(*[(sine(sweep(f, f * 1.8, 0.06), 0.06) * env_ad(0.06, 0.003, 0.02), 0.25, rng.uniform(0.05, 0.9)) for f in rng.uniform(300, 900, 14)])
    return reverb(mix((thump(110, 60, 0.25, 0.05, 0.3), 0.5, 0), (ws(splash), 1, 0), (ws(sizzle(d, 1200, lambda t: np.exp(-1.5 * t))), 0.6, 0.05), (ws(bub), 1, 0)), 1.0, 0.2)
@snd('gas')
def _():
    d = 2.0; hiss = moving_bp(white(d), lambda t: 3500 + 1500 * np.sin(np.pi * t), 0.9) * env_lin(d, [(0, 0), (0.1, 1), (1.4, 0.6), (2, 0)])
    bub = mix(*[(sine(sweep(f, f * 1.6, 0.08), 0.08) * env_ad(0.08, 0.004, 0.03), 0.2, rng.uniform(0.1, 1.8)) for f in rng.uniform(150, 500, 22)])
    return reverb(mix((ws(hiss), 0.6, 0), (ws(bub), 1, 0), (ws(lp(brown(d), 200) * env_lin(d, [(0, 0), (0.5, 1), (2, 0)])), 0.3, 0)), 1.6, 0.3)
@snd('vines')
def _():
    d = 1.8; creak = mix(*[(modal([f, f * 2.1, f * 3.4], [0.25, 0.15, 0.1], [1, 0.5, 0.3], 0.5) * env_lin(0.5, [(0, 0), (0.1, 1), (0.5, 0)]), 0.4, s) for f, s in zip(rng.uniform(120, 260, 5), np.linspace(0, 1.1, 5))])
    rus = crackle(d, 350, 2800, 0.7, 0.002, lambda t: np.sin(np.pi * t)) * 0.9
    snaps = crackle(d, 6, 1500, 1.2, 0.008) * 2.5
    return reverb(mix((ws(rus), 1, 0), (ws(creak, 0.4), 0.8, 0), (ws(snaps), 0.8, 0)), 1.1, 0.2)
@snd('web')
def _():
    d = 1.3; parts = []
    for k in range(5):
        L = rng.uniform(0.15, 0.3); f0 = rng.uniform(800, 1500)
        parts.append((moving_bp(white(L), lambda t, f0=f0: f0 * (1 + 0.8 * t), 6) * env_lin(L, [(0, 0), (L * 0.6, 1), (L, 0)]), 0.6, k * 0.2))
    return reverb(mix(*[(ws(x), g, s) for x, g, s in parts], (thump(200, 120, 0.15, 0.04, 0.1), 0.3, 0)), 0.9, 0.2)

# ======================= FORCE / ELEMENTS =======================
@snd('gust')
def _():
    d = 1.8; w = moving_bp(pink(d), lambda t: 400 + 900 * np.sin(np.pi * t) ** 2, 1.0)
    w = w * env_lin(d, [(0, 0), (0.4, 1), (1.1, 0.7), (1.8, 0)]) * (1 + 0.3 * lp(rng.standard_normal(N(d)), 6, 2) * 10)
    return reverb(mix((ws(w, 0.9), 1, 0), (ws(whoosh(d, 2000, 4000, 2, 0.4, white)), 0.25, 0)), 1.0, 0.2)
@snd('quake')
def _():
    d = 3.0; r = rumble(d, 90, 3) * env_lin(d, [(0, 0), (0.3, 1), (2.2, 0.8), (3, 0)])
    rocks = crackle(d, 40, 900, 0.8, 0.012, lambda t: np.sin(np.pi * min(1, t * 1.1))) * 2.0
    return reverb(mix((st(r), 1.1, 0), (thump(55, 25, 1.2, 0.4, 0.4), 1.0, 0), (ws(rocks, 0.6), 0.8, 0.1)), 2.0, 0.3, dark=0.9)
@snd('blades')
def _():
    d = 1.8; t = T(d); sw = np.sin(2 * np.pi * 3.2 * t) * 0.5 + 0.5
    met = sum(bp(white(d), f, 25) for f in (1850, 2630, 3720, 5240)) * (0.3 + 0.7 * sw) * env_lin(d, [(0, 0), (0.2, 1), (1.4, 0.8), (1.8, 0)])
    sh = whoosh(d, 1200, 3000, 1, 0.5, pink) * (0.3 + 0.7 * sw)
    return reverb(mix((ws(met, 0.9), 0.9, 0), (ws(sh), 0.5, 0), (ws(modal([2210, 3120, 4630], [0.5, 0.4, 0.3], [1, 0.6, 0.4], 0.8)), 0.25, 0)), 1.4, 0.3)
@snd('gravity')
def _():
    d = 2.0; t = T(d); dr = sine(sweep(60, 240, d), d) * env_lin(d, [(0, 0), (0.5, 1), (2, 0)]); dr2 = sine(sweep(63, 250, d), d) * env_lin(d, [(0, 0), (0.5, 1), (2, 0)])
    rev = moving_bp(pink(d), lambda u: 300 * 8 ** u, 2.5) * env_lin(d, [(0, 0), (1.5, 1), (2, 0)])
    return reverb(mix((ws(dr + dr2, 0.4), 0.4, 0), (ws(rev), 0.6, 0)), 1.8, 0.3)

# ======================= UTILITY =======================
@snd('detect')
def _():
    d = 1.6; ping = fm_bell(1760, 1.2, 1.0, 0.5, 0.5)
    scan = moving_bp(pink(d), lambda t: 500 + 3000 * np.sin(np.pi * t), 6) * env_lin(d, [(0, 0), (0.3, 1), (1.3, 0.8), (1.6, 0)])
    return reverb(mix((ws(scan), 0.45, 0), (st(ping), 0.25, 0.2), (st(ping), 0.12, 0.7)), 2.2, 0.4)
@snd('buff')
def _():
    d = 1.0; up = sine(sweep(400, 1600, 0.4), 0.4) * env_ad(0.4, 0.1, 0.12) * 0.4
    return reverb(mix((ws(up, 0.4), 0.3, 0), (ws(grains(d, 50, 2000, 8000, (0.03, 0.09), lambda t: 1 - t * 0.7)), 0.45, 0.05), (bells([1319, 1976], 0.8, 0.4, 2.0, 1.0, 0.05), 0.15, 0.1)), 1.6, 0.35)

if __name__ == '__main__':
    names = sys.argv[2:] or list(R)
    for nm in names:
        y = master(R[nm]())
        wf.write(os.path.join(OUT, nm + '.wav'), SR, (y * 32767).astype(np.int16))
        print(nm, round(len(y) / SR, 2), 's')
