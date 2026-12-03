#!/usr/bin/env -S uv run -q --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "opencv-python-headless"]
# ///
"""landsby-vaer.py: weather variants of the village loop (Snøfall TV), locked to the plate assets/landsby/bg.png.

  landsby-vaer.py maske                 draw assets/landsby/vaer-maske.png (+ assets/out/landsby-vaer/maske-prove.png)
  landsby-vaer.py generer <vær>         one paid Veo call (loop.sh, 17 NOK) from bg.png with
                                        assets/prompts/tv/landsby-vaer/<vær>.txt → assets/out/landsby-vaer-<vær>-N.raw.mp4
                                        (run under `fnox exec --`, the key comes from the environment)
  landsby-vaer.py lag <raw.mp4> <vær>   stabilise onto the plate, composite through the mask, loop, encode to
                                        MEDIA_DIR/video/tv/landsby-rolig-<vær>-vN.mp4 (next free N) + sidecar, then sjekk
  landsby-vaer.py sjekk <mp4>           QA (exit 1 on failure): outside the mask = plate (snow flakes allowed, no
                                        darkening, no block change), drift ≤ 1 px, seam step ≤ p95 of normal steps,
                                        no black or frozen frame
  landsby-vaer.py ark <mp4>             contact sheets (frames 0, mid, last; seam ±2) to assets/out/landsby-vaer/
  landsby-vaer.py --selvtest            synthetic clip, no calls

Why: Veo clips zoom and drift (Lærdom tv: «There is like a zoom in and an out effect?») and add people. Every
frame is warped back onto the plate with ECC (affine, fitted on the static town only), and only the mask (sky,
chimney smoke) shows the video; elsewhere the plate itself plus a faint key of bright moving flakes, so nothing
but weather can move. The loop is cut where the masked region repeats best and crossfaded in the mask only, so
no frame «fades out».
"""
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
W, H = 1280, 720
FPS = 24
PLATE = "assets/landsby/bg.png"
MASKE = "assets/landsby/vaer-maske.png"
UT = ROOT / "assets/out/landsby-vaer"
MIN_LOOP = 6 * FPS
FADE = 12  # 0.5 s
SNØ_ALFA = 0.55  # max opacity of the flake key over the houses
# sjekk thresholds (8-bit, yuv420p crf 23 round trip of a static plate stays well under these)
MØRKERE = 14  # outside pixels may be brighter than the plate (flakes), never darker than this
MØRK_ANDEL = 0.002
BLOKK_MAKS = 6  # mean |diff| per 16×16 block of the clip's per-pixel median outside the mask; a standing figure gives tens
BLOKK_FLAK = 45  # the same per frame: wind streaks of the flake key reach ~35, a bright blob more
DRIFT_MAKS = 1.0

# Hand-tuned on bg.png (1280×720): sky above the horizon minus the steeple, and wind-bent smoke above the
# chimneys that smoke in the storm take. Ellipses are (cx, cy, rx, ry, angle), leaning with the plume.
HIMMEL = [[0, 0], [1280, 0], [1280, 118], [790, 116], [784, 96], [778, 116], [0, 120]]
RØYK = [(487, 182, 24, 34, 0), (595, 180, 62, 26, -25), (840, 135, 40, 48, -15), (1068, 180, 58, 26, -25),
        (1130, 215, 25, 18, -30), (1232, 225, 45, 24, -30)]
FJÆR = 9


def run(cmd, **kw):
    return subprocess.run(cmd, check=True, capture_output=True, **kw)


def media_dir() -> Path:
    return Path(os.environ.get("MEDIA_DIR") or ROOT / "public")


def plate() -> np.ndarray:
    return cv2.imread(str(ROOT / PLATE), cv2.IMREAD_COLOR)


# --- mask -----------------------------------------------------------------------------------------

def lag_maske(w=W, h=H, himmel=True, røyk=True) -> np.ndarray:
    sx, sy = w / W, h / H
    m = np.zeros((h, w), np.uint8)
    if himmel:
        cv2.fillPoly(m, [np.int32([[x * sx, y * sy] for x, y in HIMMEL])], 255)
    for cx, cy, rx, ry, v in RØYK if røyk else ():
        cv2.ellipse(m, (int(cx * sx), int(cy * sy)), (int(rx * sx), int(ry * sy)), v, 0, 360, 255, -1)
    k = max(3, int(FJÆR * sx) | 1) * 2 + 1
    return cv2.GaussianBlur(m, (k, k), 0)


def maske():
    m = lag_maske()
    cv2.imwrite(str(ROOT / MASKE), m)
    UT.mkdir(parents=True, exist_ok=True)
    p = plate().astype(np.float32)
    p[..., 2] = np.clip(p[..., 2] + m * 0.5, 0, 255)  # red tint shows where the mask sits
    cv2.imwrite(str(UT / "maske-prove.png"), p.astype(np.uint8))
    print(ROOT / MASKE, UT / "maske-prove.png")


def les_maske() -> np.ndarray:
    f = ROOT / MASKE
    if not f.exists():
        maske()
    return cv2.imread(str(f), cv2.IMREAD_GRAYSCALE)


# --- video io -------------------------------------------------------------------------------------

def les(fil, w=W, h=H) -> np.ndarray:
    b = run(["ffmpeg", "-v", "error", "-i", str(fil), "-vf", f"fps={FPS},scale={w}:{h}:flags=bicubic",
             "-f", "rawvideo", "-pix_fmt", "bgr24", "-"]).stdout
    return np.frombuffer(b, np.uint8).reshape(-1, h, w, 3)


def skriv(fil, frames: np.ndarray):
    h, w = frames.shape[1:3]
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{h}",
                          "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "23",
                          "-maxrate", "2500k", "-bufsize", "5000k", "-pix_fmt", "yuv420p", "-g", "48",
                          "-movflags", "+faststart", str(fil)], stdin=subprocess.PIPE)
    p.stdin.write(np.ascontiguousarray(frames).tobytes())
    p.stdin.close()
    if p.wait():
        raise SystemExit(f"ffmpeg feilet: {fil}")


# --- stabilise ------------------------------------------------------------------------------------

def grå(img) -> np.ndarray:
    # blur hides flakes and codec noise, so ECC locks on the buildings
    return cv2.GaussianBlur(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), (0, 0), 2.0).astype(np.float32)


def statisk(maske: np.ndarray) -> np.ndarray:
    """Where ECC may look: the town, well clear of the weather mask."""
    s = (maske < 4).astype(np.uint8) * 255
    return cv2.erode(s, np.ones((15, 15), np.uint8))


def anslå(frames, ref, maske) -> list:
    """Affine warp per frame that maps plate coordinates into the frame (ECC, coarse to fine, seeded by the last)."""
    g0, st = grå(ref), statisk(maske)
    små = [(cv2.resize(g0, None, fx=f, fy=f), cv2.resize(st, None, fx=f, fy=f, interpolation=cv2.INTER_NEAREST), f)
           for f in (0.25, 0.5, 1.0)]
    krit = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6)
    a = np.eye(2, 3, dtype=np.float32)
    ut = []
    for fr in frames:
        g = grå(fr)
        for gr, sm, f in små:
            ai = a.copy()
            ai[:, 2] *= f
            gi = cv2.resize(g, gr.shape[::-1])
            try:
                _, ai = cv2.findTransformECC(gr, gi, ai, cv2.MOTION_AFFINE, krit, sm, 5)
            except cv2.error:
                pass  # keep the coarser estimate for this level
            a = ai.copy()
            a[:, 2] /= f
        ut.append(a.copy())
    return ut


def stabiliser(frames, ref, warps) -> np.ndarray:
    h, w = ref.shape[:2]
    ut = np.empty_like(frames)
    for i, (fr, a) in enumerate(zip(frames, warps)):
        v = cv2.warpAffine(fr, a, (w, h), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderValue=(0, 0, 0))
        ok = cv2.warpAffine(np.full((fr.shape[0], fr.shape[1]), 255, np.uint8), a, (w, h),
                            flags=cv2.INTER_NEAREST | cv2.WARP_INVERSE_MAP)
        v[ok == 0] = ref[ok == 0]  # a zoomed-in frame leaves no black border: the plate fills it
        ut[i] = v
    return ut


def drift(frames, ref, maske) -> float:
    """Largest remaining shift (px) of the town against the plate, by phase correlation."""
    st = statisk(maske).astype(np.float32) / 255
    g0, han = grå(ref) * st, cv2.createHanningWindow(ref.shape[1::-1], cv2.CV_32F)
    return max(float(np.hypot(*cv2.phaseCorrelate(g0, grå(f) * st, han)[0])) for f in frames)


# --- composite ------------------------------------------------------------------------------------

def flak(stab) -> np.ndarray:
    """Alpha (0..1) of small bright moving flakes: brighter than the clip's per-pixel median and than their
    5×5 neighbourhood (top-hat), so drifting smoke, roofs and dark figures never key."""
    g = np.stack([cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in stab])
    med = np.median(g, axis=0).astype(np.int16)
    k = np.ones((5, 5), np.uint8)
    a = np.empty(g.shape, np.float32)
    for i, f in enumerate(g):
        lys = np.clip(f.astype(np.int16) - med - 22, 0, None)
        th = cv2.morphologyEx(f, cv2.MORPH_TOPHAT, k).astype(np.int16)
        a[i] = np.clip(np.minimum(lys, th) / 40.0, 0, 1) * SNØ_ALFA
    return a


def komponer(stab, ref, maske) -> np.ndarray:
    """Sky: the video. Smoke zones: the plate times the video's change against its own clear ground, so the plume and
    its gusts move while the ground under them keeps the plate's tone (the video's hazier snowfield showed the
    ellipses as pale patches). Elsewhere: plate plus the flake key."""
    h, w = ref.shape[:2]
    m = (maske.astype(np.float32) / 255)[..., None]
    mh = (lag_maske(w, h, røyk=False).astype(np.float32) / 255)[..., None]
    mr = np.clip(m - mh, 0, 1)
    rader = np.flatnonzero(mr.max(axis=(1, 2)) > 0)
    y0, y1 = (rader.min(), rader.max() + 1) if rader.size else (0, 0)
    # smoke darkens, so a bright percentile is the ground without it (a median would cancel a steady plume)
    med = np.percentile(stab[:, y0:y1], 85, axis=0).astype(np.float32) + 4
    a = flak(stab)[..., None]
    r = ref.astype(np.float32)
    ut = np.empty_like(stab)
    for i, s in enumerate(stab):
        base = r * (1 - a[i]) + 250 * a[i]  # flakes over the town, white, faint
        sf = s.astype(np.float32)
        rel = r.copy()
        rel[y0:y1] = r[y0:y1] * (sf[y0:y1] + 4) / med
        ut[i] = np.clip(base * (1 - m) + sf * mh + rel * mr, 0, 255).astype(np.uint8)
    return ut


# --- loop -----------------------------------------------------------------------------------------

def signatur(frames, maske) -> np.ndarray:
    m = cv2.resize(maske, (160, 90)).astype(np.float32) / 255
    return np.stack([cv2.resize(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY), (160, 90), interpolation=cv2.INTER_AREA)
                     .astype(np.float32) * m for f in frames])


def loopvalg(frames, maske) -> tuple:
    """(i, j): the loop plays i..j-1 and j follows on as i; the pair (±1 frame) with the smallest masked difference."""
    s = signatur(frames, maske)
    n, par = len(s), []
    for i in range(1, n):
        for j in range(i + MIN_LOOP, n - FADE):
            d = sum(float(np.abs(s[i + k] - s[j + k]).mean()) for k in (-1, 0, 1))
            par.append((d, i, j))
    if not par:
        raise SystemExit(f"for kort klipp: {n} bilder, trenger {MIN_LOOP + FADE + 2}")
    # the longest loop among the near-best: a short storm loop repeats visibly on a screen watched all day
    grense = min(par)[0] * 1.15
    _, i, j = max((j - i, i, j) for d, i, j in par if d <= grense)
    return i, j


def loop(frames, i, j) -> np.ndarray:
    """frames i..j-1; the first FADE frames blend from j+m (what follows j-1) into i+m."""
    ut = frames[i:j].astype(np.float32)
    for m in range(FADE):
        w = (m + 1) / (FADE + 1)
        ut[m] = frames[j + m] * (1 - w) + frames[i + m] * w
    return np.clip(ut, 0, 255).astype(np.uint8)


# --- check ----------------------------------------------------------------------------------------

def kontroll(frames, ref, maske) -> list:
    """Failures as text; empty = OK."""
    feil = []
    ute = maske == 0
    # luma only: yuv420p halves chroma, so saturated edges differ in colour after any encode
    r = cv2.cvtColor(ref, cv2.COLOR_BGR2GRAY).astype(np.int16)
    def blokk(d):
        b = cv2.resize(np.abs(d).astype(np.float32) * ute, None, fx=1 / 16, fy=1 / 16, interpolation=cv2.INTER_AREA)
        y, x = np.unravel_index(b.argmax(), b.shape)
        return float(b.max()), f"({x * 16}, {y * 16})"
    g = np.stack([cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in frames]).astype(np.int16)
    for n, f in enumerate(g):
        dl = f - r
        if (dl[ute] < -MØRKERE).mean() > MØRK_ANDEL:  # the flake key only brightens: dark = a figure or a shift
            feil.append(f"bilde {n}: utenfor masken mørkere enn platen ({(dl[ute] < -MØRKERE).mean():.2%})")
            break
        v, hvor = blokk(dl)
        if v > BLOKK_FLAK:
            feil.append(f"bilde {n}: blokk {hvor} avviker {v:.1f} fra platen")
            break
    v, hvor = blokk(np.median(g, axis=0) - r)
    if v > BLOKK_MAKS:
        feil.append(f"medianbildet: blokk {hvor} avviker {v:.1f} fra platen")
    dr = drift(frames, ref, maske)
    if dr > DRIFT_MAKS:
        feil.append(f"drift {dr:.2f} px > {DRIFT_MAKS}")
    s = signatur(frames, maske)
    steg = np.array([np.abs(s[k] - s[k - 1]).mean() for k in range(1, len(s))])
    søm = float(np.abs(s[0] - s[-1]).mean())
    if søm > np.percentile(steg, 95):
        feil.append(f"skjøt {søm:.2f} > p95 av vanlige steg {np.percentile(steg, 95):.2f}")
    if steg.size and steg.min() < 0.01:
        feil.append(f"frosset bilde ved {int(steg.argmin()) + 1}")
    lum = np.array([cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).mean() for f in frames])
    if lum.min() < 0.4 * cv2.cvtColor(ref, cv2.COLOR_BGR2GRAY).mean():
        feil.append(f"svart bilde ved {int(lum.argmin())}")
    return feil


def sjekk(fil) -> bool:
    fr = les(fil)
    feil = kontroll(fr, plate(), les_maske())
    for f in feil:
        print("SJEKK FEIL:", f)
    if not feil:
        print(f"sjekk OK: {fil} ({len(fr)} bilder, {len(fr) / FPS:.2f} s)")
    return not feil


def ark(fil):
    UT.mkdir(parents=True, exist_ok=True)
    fr = les(fil)
    n, navn = len(fr), Path(fil).stem
    def lagre(idx, ut):
        rad = [cv2.resize(fr[k % n], (640, 360)) for k in idx]
        cv2.imwrite(str(ut), np.vstack([np.hstack(rad[k:k + 3]) for k in range(0, len(rad), 3)]))
        print(ut)
    lagre([0, n // 2, n - 1], UT / f"ark-{navn}.jpg")
    lagre([n - 3, n - 2, n - 1, 0, 1, 2], UT / f"ark-{navn}-skjot.jpg")  # seam: last three, then first three


# --- commands -------------------------------------------------------------------------------------

def generer(vær):
    UT.mkdir(parents=True, exist_ok=True)
    jpg = UT / "bg.jpg"
    run(["ffmpeg", "-v", "error", "-y", "-i", str(ROOT / PLATE), "-q:v", "2", str(jpg)])
    n = 1
    while (ROOT / f"assets/out/landsby-vaer-{vær}-{n}.raw.mp4").exists():
        n += 1
    # first frame only: the model need not end on the plate, the loop is cut here
    subprocess.run(["bash", str(ROOT / "assets/bin/loop.sh"), str(jpg),
                    str(ROOT / f"assets/prompts/tv/landsby-vaer/{vær}.txt"), f"landsby-vaer-{vær}-{n}", "10"],
                   check=True, env={**os.environ, "FORSTE": "1", "SEAM": "0", "LAERDOM_TYPE": "tv"})


def neste(vær) -> Path:
    d = media_dir() / "video/tv"
    n = 1
    while (d / f"landsby-rolig-{vær}-v{n}.mp4").exists():
        n += 1
    return d / f"landsby-rolig-{vær}-v{n}.mp4"


def lag(raw, vær):
    ref, m = plate(), les_maske()
    fr = les(raw)
    print(f"{len(fr)} bilder; stabiliserer …", flush=True)
    warps = anslå(fr, ref, m)
    skala = [float(np.sqrt(abs(np.linalg.det(a[:, :2])))) for a in warps]
    print(f"skala {min(skala):.3f}–{max(skala):.3f}, flytt maks "
          f"{max(float(np.hypot(*a[:, 2])) for a in warps):.1f} px", flush=True)
    stab = stabiliser(fr, ref, warps)
    print(f"drift etter stabilisering {drift(stab, ref, m):.2f} px", flush=True)
    i, j = loopvalg(stab, m)
    print(f"loop {i}–{j} ({(j - i) / FPS:.2f} s)", flush=True)
    ut = loop(komponer(stab, ref, m), i, j)
    fil = neste(vær)
    fil.parent.mkdir(parents=True, exist_ok=True)
    skriv(fil, ut)
    sys.path.insert(0, str(ROOT / "assets/bin"))
    import medie
    medie.write("lokal ffmpeg + opencv (landsby-vaer.py)", fil, "assets/bin/landsby-vaer.py", None,
                "gemini-omni-1.2-flash + opencv", images=[PLATE, MASKE],
                extra={"raw": medie.rel(raw), "prompt": f"assets/prompts/tv/landsby-vaer/{vær}.txt", "loop": [i, j]})
    print(fil)
    return sjekk(fil)


def selvtest():
    w, h = 320, 180
    rng = np.random.default_rng(1)
    ref = cv2.GaussianBlur(rng.integers(40, 220, (h, w, 3), dtype=np.uint8), (0, 0), 3)
    ref[: h // 6] = (90, 50, 30)  # sky
    for x in range(10, w, 30):  # «houses» for ECC to lock on
        cv2.rectangle(ref, (x, h // 2), (x + 15, h - 20), (40, 60, 200), -1)
    m = lag_maske(w, h)
    n = 200
    fr = np.empty((n, h, w, 3), np.uint8)
    sann = []
    for k in range(n):  # slow zoom-out and drift, like a Veo clip, plus moving clouds and flakes
        s, tx, ty = 1 - 0.1 * k / n, 4 * k / n, -3 * k / n
        a = np.float32([[s, 0, tx + (1 - s) * w / 2], [0, s, ty + (1 - s) * h / 2]])
        sann.append(a)
        f = ref.copy()
        f[: h // 6, :, 0] = 90 + 20 * np.sin(np.arange(w) / 9 + k / 6)
        fr[k] = cv2.warpAffine(f, a, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
        for _ in range(15):
            x, y = (rng.integers(0, w), rng.integers(0, h))
            cv2.circle(fr[k], (int(x), int(y)), 1, (255, 255, 255), -1)
    warps = anslå(fr, ref, m)
    # warps map plate→frame, so they should match the synthetic warps
    pts = np.float32([[w / 4, h / 3, 1], [3 * w / 4, h / 3, 1], [w / 4, h - 20, 1], [3 * w / 4, h - 20, 1]]).T  # the town
    fe = [float(np.abs(a @ pts - b @ pts).max()) for a, b in zip(warps, sann)]
    feil = max(fe)
    assert feil < DRIFT_MAKS, f"ECC bommer {feil:.2f} px"
    stab = stabiliser(fr, ref, warps)
    assert drift(stab, ref, m) <= DRIFT_MAKS
    i, j = loopvalg(stab, m)
    assert j - i >= MIN_LOOP and j + FADE <= n
    ut = loop(komponer(stab, ref, m), i, j)
    ute = m == 0
    assert (ut[:, ute].astype(np.int16) - ref[ute] >= 0).all(), "utenfor masken: bare lysere flak, aldri annet"
    with tempfile.TemporaryDirectory() as t:  # through the real encoder
        f = Path(t) / "t.mp4"
        skriv(f, ut)
        rt = les(f, w, h)
    assert len(rt) == len(ut)
    assert kontroll(rt, ref, m) == [], kontroll(rt, ref, m)
    person = rt.copy()
    person[40:60, h - 60:h - 40] = 20  # a dark figure in the town
    assert any("platen" in e for e in kontroll(person, ref, m))
    halv = rt.copy()  # the sky jumps at the wrap
    halv[-1] = np.clip(halv[-1] + (m[..., None] > 0) * 60, 0, 255)
    assert any("skjøt" in e for e in kontroll(halv, ref, m)), kontroll(halv, ref, m)
    frys = rt.copy()
    frys[10] = frys[9]
    assert any("frosset" in e for e in kontroll(frys, ref, m))
    svart = rt.copy()
    svart[5] = 0
    assert any("svart" in e or "mørkere" in e for e in kontroll(svart, ref, m))
    skjev = np.stack([np.roll(f, 3, axis=1) for f in rt])
    assert any("drift" in e or "platen" in e for e in kontroll(skjev, ref, m))
    print("landsby-vaer selvtest OK")


def main(a):
    if a[:1] == ["--selvtest"]:
        return selvtest()
    if a[:1] == ["maske"]:
        return maske()
    if a[:1] == ["generer"] and len(a) == 2:
        return generer(a[1])
    if a[:1] == ["lag"] and len(a) == 3:
        sys.exit(0 if lag(Path(a[1]).resolve(), a[2]) else 1)
    if a[:1] == ["sjekk"] and len(a) == 2:
        sys.exit(0 if sjekk(a[1]) else 1)
    if a[:1] == ["ark"] and len(a) == 2:
        return ark(a[1])
    print(__doc__)
    sys.exit(2)


if __name__ == "__main__":
    main(sys.argv[1:])
