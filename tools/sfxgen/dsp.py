"""Small offline sound-design toolkit (numpy/scipy, 48 kHz stereo)."""
import numpy as np, scipy.signal as ss
SR = 48000
rng = np.random.default_rng(7)

def T(d): return np.arange(int(round(d * SR))) / SR
def N(d): return int(round(d * SR))

# ---------- sources ----------
def white(d): return rng.standard_normal(N(d))
def pink(d):
    n = N(d); X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); f[0] = 1
    X /= np.sqrt(f); y = np.fft.irfft(X, n); return y / (np.std(y) + 1e-9)
def brown(d):
    n = N(d); X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); f[0] = 1
    X /= f; X[f < 18] = 0; y = np.fft.irfft(X, n); return y / (np.std(y) + 1e-9)
def sine(f, d, ph=0):
    """f may be scalar or array (instant frequency)"""
    n = N(d); f = np.broadcast_to(np.asarray(f, float), (n,)) if np.ndim(f) == 0 else np.asarray(f, float)[:n]
    return np.sin(2 * np.pi * np.cumsum(f) / SR + ph)
def sweep(f0, f1, d, curve='exp'):
    t = T(d) / max(d, 1e-9)
    return f0 * (f1 / f0) ** t if curve == 'exp' else f0 + (f1 - f0) * t

# ---------- envelopes ----------
def env_ad(d, a, dec, shape=1.0):
    t = T(d); e = np.where(t < a, (t / max(a, 1e-6)) ** shape, np.exp(-(t - a) / max(dec, 1e-6)))
    return e
def env_lin(d, pts):
    """pts: [(time, value), ...]"""
    t = T(d); xs, ys = zip(*pts); return np.interp(t, xs, ys)
def fade(x, fi=0.002, fo=0.02):
    n = len(x); a = min(N(fi), n // 2); b = min(N(fo), n // 2)
    if a: x[:a] *= np.linspace(0, 1, a) if x.ndim == 1 else np.linspace(0, 1, a)[:, None]
    if b: x[-b:] *= np.linspace(1, 0, b) if x.ndim == 1 else np.linspace(1, 0, b)[:, None]
    return x

# ---------- filters ----------
def _sos(kind, f, q=0.707, order=2):
    nyq = SR / 2
    if kind == 'bp':
        bw = f / q; lo = max(20, f - bw / 2); hi = min(nyq * 0.98, f + bw / 2)
        return ss.butter(order, [lo / nyq, hi / nyq], 'bandpass', output='sos')
    return ss.butter(order, min(f, nyq * 0.98) / nyq, {'lp': 'lowpass', 'hp': 'highpass'}[kind], output='sos')
def lp(x, f, o=2): return ss.sosfilt(_sos('lp', f, order=o), x, axis=0)
def hp(x, f, o=2): return ss.sosfilt(_sos('hp', f, order=o), x, axis=0)
def bp(x, f, q=1.0, o=2): return ss.sosfilt(_sos('bp', f, q, o), x, axis=0)
def spectral(x, gain_fn, nper=1024):
    """time-varying spectral shaping: gain_fn(freqs[F,1], times[1,T]) -> gain[F,T] (mono x)"""
    f, t, Z = ss.stft(x, SR, nperseg=nper, noverlap=nper * 3 // 4)
    g = gain_fn(f[:, None], t[None, :] / max(len(x) / SR, 1e-9))
    _, y = ss.istft(Z * g, SR, nperseg=nper, noverlap=nper * 3 // 4)
    y = y[:len(x)]
    if len(y) < len(x): y = np.pad(y, (0, len(x) - len(y)))
    return y
def moving_bp(x, f_of_t, q=1.5):
    """band-pass whose centre follows f_of_t(normalized time) via spectral shaping"""
    def g(f, tt):
        fc = f_of_t(tt); bw = fc / q
        return np.exp(-0.5 * ((f - fc) / (bw / 2.0 + 1e-9)) ** 2)
    return spectral(x, g)
def moving_lp(x, f_of_t, slope=2.0):
    def g(f, tt):
        fc = f_of_t(tt); return 1 / (1 + (f / (fc + 1e-9)) ** (2 * slope))
    return spectral(x, g)

# ---------- generators ----------
def modal(freqs, decays, amps, d, jitter=0.0):
    t = T(d); y = np.zeros_like(t)
    for f, dc, a in zip(freqs, decays, amps):
        y += a * np.sin(2 * np.pi * f * (1 + jitter * rng.standard_normal()) * t + rng.uniform(0, 6.28)) * np.exp(-t / dc)
    return y
def crackle(d, rate, f=3000, q=1.2, dec=0.004, curve=None, amp_jit=1.0):
    """sparse random clicks (fire crackle, sparks): rate per second (or curve(tnorm)*rate)"""
    n = N(d); y = np.zeros(n); t = 0.0
    while True:
        r = rate * (curve(t / d) if curve else 1.0)
        t += rng.exponential(1.0 / max(r, 1e-3))
        if t >= d: break
        i = int(t * SR); L = N(dec * 8); seg = rng.standard_normal(min(L, n - i)) * np.exp(-np.arange(min(L, n - i)) / (dec * SR))
        y[i:i + len(seg)] += seg * (rng.uniform(0.2, 1.0) ** amp_jit)
    return bp(y, f, q) if f else y
def grains(d, rate, fmin, fmax, glen=(0.02, 0.08), curve=None, wave='sine'):
    """tiny tonal grains (sparkle, shimmer)"""
    n = N(d); y = np.zeros(n); t = 0.0
    while True:
        r = rate * (curve(t / d) if curve else 1.0); t += rng.exponential(1.0 / max(r, 1e-3))
        if t >= d: break
        L = rng.uniform(*glen); m = N(L); i = int(t * SR); m = min(m, n - i)
        if m <= 8: continue
        f = np.exp(rng.uniform(np.log(fmin), np.log(fmax))); tt = np.arange(m) / SR
        w = np.sin(np.pi * np.arange(m) / m) ** 2
        s = np.sin(2 * np.pi * f * tt) if wave == 'sine' else (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * f * 2.76 * tt))
        y[i:i + m] += s * w * rng.uniform(0.3, 1.0)
    return y
def fm_bell(f, d, ratio=1.4, index=3.0, dec=1.0):
    t = T(d); e = np.exp(-t / dec)
    return np.sin(2 * np.pi * f * t + index * e * np.sin(2 * np.pi * f * ratio * t)) * e
def saturate(x, drive=2.0): return np.tanh(x * drive) / np.tanh(drive)

# ---------- space ----------
def ir(rt60=1.2, pre=0.01, dark=0.5, d=None, er=True):
    d = d or rt60 * 1.1; n = N(d); t = np.arange(n) / SR
    out = []
    for ch in range(2):
        x = rng.standard_normal(n) * np.exp(-6.9 * t / rt60)
        # darker over time
        x = spectral(x, lambda f, tt: np.exp(-(f / 8000.0) * (0.3 + dark * 3 * tt)), nper=512)
        if er:
            for k in range(8):
                j = N(pre + rng.uniform(0.003, 0.04));
                if j < n: x[j] += rng.uniform(-0.6, 0.6)
        x = np.concatenate([np.zeros(N(pre)), x])[:n]
        out.append(x)
    y = np.stack(out, 1); return y / np.sqrt(np.sum(y ** 2) / 2)
def reverb(x, rt60=1.2, wet=0.25, pre=0.012, dark=0.5):
    x = tail(st(x), rt60 * 0.9); h = ir(rt60, pre, dark)
    w = np.stack([ss.fftconvolve(x[:, c], h[:, c])[:len(x)] for c in range(2)], 1)
    return x * (1 - wet * 0.5) + w * wet
def tail(x, secs):
    """append silence so reverb/decay can ring"""
    pad = np.zeros((N(secs),) + x.shape[1:]); return np.concatenate([x, pad])

# ---------- stereo ----------
def st(x):
    return x if x.ndim == 2 else np.stack([x, x], 1)
def widen(x, ms=7.0, amount=0.6):
    """decorrelated stereo from mono: Haas + opposite-polarity side"""
    m = x if x.ndim == 1 else x.mean(1); dl = N(ms / 1000)
    s = np.concatenate([np.zeros(dl), m[:-dl]]) if dl else m
    side = hp(m - s, 250) * amount
    return np.stack([m + side, m - side], 1)
def panl(x, p):
    """p in [-1,1]"""
    x = x if x.ndim == 1 else x.mean(1); a = (p + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], 1)
def mix(*parts):
    """parts: (signal, gain, start_sec)"""
    L = max(N(s) + len(x) for x, g, s in parts)
    y = np.zeros((L, 2))
    for x, g, s in parts:
        x = st(x); i = N(s); y[i:i + len(x)] += x * g
    return y

# ---------- mastering ----------
def master(y, target_rms_db=-17.0, ceiling_db=-1.0, trim_db=-60.0):
    y = st(y).astype(np.float64); y -= y.mean(0)
    y = hp(y, 28, 2)
    # loudness: loudest 300 ms window RMS -> target
    m = y.mean(1); w = N(0.3); e = np.convolve(m ** 2, np.ones(w) / w, 'same'); peak_rms = np.sqrt(e.max() + 1e-12)
    y *= 10 ** (target_rms_db / 20) / peak_rms
    # look-ahead limiter
    c = 10 ** (ceiling_db / 20); a = np.abs(y).max(1); look = N(0.003)
    need = np.maximum(1.0, a / c)
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    g = 1 / maximum_filter1d(need, size=2 * look + 1)
    g = np.minimum(g, uniform_filter1d(g, size=look * 2 + 1))
    y *= g[:, None]
    y = np.clip(y, -c, c)
    # trim trailing silence
    thr = 10 ** (trim_db / 20); idx = np.where(np.abs(y).max(1) > thr)[0]
    if len(idx): y = y[:min(len(y), idx[-1] + N(0.05))]
    return fade(y, 0.001, 0.03)
