#!/usr/bin/env python3
"""landsby-folk.py: small people walking through the village loop (Snøfall TV, landsby-rolig). Local ffmpeg only, no paid calls.

  landsby-folk.py maske              draw assets/landsby/okkluder.png from the polygons in stier.json
  landsby-folk.py maal <opptak>      measure a walk-in-place take (key colour, bbox, step period, speed)
  landsby-folk.py lag [id ...]       render variants to MEDIA_DIR/video/tv/landsby-folk-<id>.mp4, then sjekk
  landsby-folk.py sjekk <id>         QA: yuv420p, length a multiple of the loop, first/last frame = rolig,
                                     every figure hidden where it enters and leaves, no green residue
  landsby-folk.py ark <id>           contact sheet of the square, assets/out/landsby-folk/ark-<id>.jpg
  landsby-folk.py --selvtest

Order per frame: bg, shadow, person, occluder (bg under the mask), snow. Outside the people the frame is the
rolig loop's own decoded frame, so the first and last frames match it and a cut to or from rolig is seamless.
Takes are walk-in-place cycles (camera locked, figure centred); the figure is moved along a path here, at the
take's own stride speed so the feet don't slide, and mirrored for leftward walks.
"""
import json
import os
import re
import statistics
import struct
import subprocess
import sys
import tempfile
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STIER = ROOT / "assets/landsby/stier.json"
W, H = 1280, 720
AVVIK_MAKS = 6  # per 16×16 block; two encodes of the same frame stay at 1–3, a figure in a block gives tens
GRØNN_MAKS = 0.002  # share of a figure's opaque pixels that may still be green-dominant


def media_dir() -> Path:
    return Path(os.environ.get("MEDIA_DIR") or ROOT / "public")


def last() -> dict:
    return json.loads(STIER.read_text())


def run(cmd, **kw):
    return subprocess.run(cmd, check=True, capture_output=True, **kw)


# --- mask -----------------------------------------------------------------------------------------

def inni(x, y, poly) -> bool:
    """Even-odd point in polygon."""
    ut = False
    j = len(poly) - 1
    for i in range(len(poly)):
        (xi, yi), (xj, yj) = poly[i], poly[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            ut = not ut
        j = i
    return ut


def raster(polys, w=W, h=H) -> bytearray:
    px = bytearray(w * h)
    for poly in polys:
        x0, x1 = max(0, int(min(p[0] for p in poly))), min(w - 1, int(max(p[0] for p in poly)) + 1)
        y0, y1 = max(0, int(min(p[1] for p in poly))), min(h - 1, int(max(p[1] for p in poly)) + 1)
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if inni(x + 0.5, y + 0.5, poly):
                    px[y * w + x] = 255
    return px


def png_gray(path: Path, px: bytes, w=W, h=H):
    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    raw = b"".join(b"\0" + bytes(px[y * w:(y + 1) * w]) for y in range(h))
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 0, 0, 0, 0))
                     + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))


def maske(cfg):
    ut = ROOT / cfg["maske"]
    png_gray(ut, raster(list(cfg["okkluder"].values())))
    # a red tint over bg shows where the mask sits, for checking it against the picture
    prøve = ROOT / "assets/out/landsby-folk/maske-prove.png"
    prøve.parent.mkdir(parents=True, exist_ok=True)
    run(["ffmpeg", "-v", "error", "-y", "-i", str(ROOT / cfg["bg"]), "-i", str(ut), "-filter_complex",
         "[1]format=gray,colorchannelmixer=rr=1:gg=0:bb=0[r];[0][r]blend=all_mode=screen:all_opacity=0.45",
         str(prøve)])
    print(ut, prøve)


# --- takes ----------------------------------------------------------------------------------------

def nøkkelfarge(take: Path) -> str:
    """Median of the border of the first frame: the key colour the model actually painted."""
    w, h = 64, 36
    b = run(["ffmpeg", "-v", "error", "-i", str(take), "-frames:v", "1", "-vf", f"scale={w}:{h}",
             "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]).stdout
    kant = [(x, y) for x in range(w) for y in (0, 1, h - 2, h - 1)] + [(x, y) for y in range(h) for x in (0, 1, w - 2, w - 1)]
    med = [int(statistics.median(b[(y * w + x) * 3 + c] for x, y in kant)) for c in range(3)]
    return "0x%02X%02X%02X" % tuple(med)


def nøkkel(o) -> str:
    """Key, despill, erode alpha 1 px, feather slightly."""
    return (f"chromakey={o['nøkkel']}:{o.get('likhet', 0.12)}:{o.get('blanding', 0.06)},format=rgba,"
            "despill=type=green:mix=0.6:expand=0.1,split[kc][ka];"
            "[ka]alphaextract,erosion,gblur=sigma=0.8[kam];[kc][kam]alphamerge")


def maal(cfg, navn) -> dict:
    """Bbox of the figure over the take, its median height, and the speed its stride implies (heights/s)."""
    o = dict(cfg["opptak"][navn])
    take = ROOT / o["fil"]
    o["nøkkel"] = o.get("nøkkel") or nøkkelfarge(take)
    s = 2  # measure at half size
    w, h = W // s, H // s
    with tempfile.NamedTemporaryFile(suffix=".raw") as f:
        run(["ffmpeg", "-v", "error", "-y", "-i", str(take), "-filter_complex",
             f"[0]fps=24,{nøkkel(o)},alphaextract,scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", "gray", f.name])
        data = Path(f.name).read_bytes()
    tett = re.compile(rb"[\x80-\xff]")
    bokser, fot = [], []
    for i in range(len(data) // (w * h)):
        fr = data[i * w * h:(i + 1) * w * h]
        rader = [y for y in range(h) if max(fr[y * w:(y + 1) * w]) >= 128]
        if not rader:
            continue
        xs = []
        for y in rader:
            r = fr[y * w:(y + 1) * w]
            m = [k.start() for k in tett.finditer(r)]
            xs.append((m[0], m[-1]))
        y0, y1 = rader[0], rader[-1]
        bokser.append((min(a for a, _ in xs), y0, max(b for _, b in xs), y1))
        fotrader = [xs[k] for k, y in enumerate(rader) if y >= y1 - (y1 - y0) * 0.12]
        fot.append(max(b for _, b in fotrader) - min(a for a, _ in fotrader))
    if len(bokser) < 24:
        raise SystemExit(f"{navn}: fant ingen figur i {take} (nøkkel {o['nøkkel']})")
    høyde = statistics.median(b[3] - b[1] for b in bokser) * s
    sentrum = [(b[0] + b[2]) / 2 * s for b in bokser]
    # a step is one period of the feet spread: from one widest stance to the next
    snitt = statistics.mean(fot)
    kryss = [i for i in range(1, len(fot)) if fot[i - 1] < snitt <= fot[i]]
    periode = (kryss[-1] - kryss[0]) / (len(kryss) - 1) / 24 if len(kryss) > 2 else None
    skritt = (sorted(fot)[int(len(fot) * 0.9)] - sorted(fot)[int(len(fot) * 0.1)]) * s
    fart = skritt / periode / høyde if periode else 0.9
    o.update(bbox=[min(b[0] for b in bokser) * s, min(b[1] for b in bokser) * s,
                   max(b[2] for b in bokser) * s + s, max(b[3] for b in bokser) * s + s],
             høyde=høyde, fart=round(fart, 3), steg_s=round(periode or 0, 3),
             drift=round(max(sentrum) - min(sentrum), 1))
    return o


# --- paths ----------------------------------------------------------------------------------------

def skala(cfg):
    """Figure height in px from the feet's y: least squares over the calibration points."""
    k = cfg["skala"]["kalibrering"]
    n = len(k)
    mx, my = sum(p["y"] for p in k) / n, sum(p["h"] for p in k) / n
    a = sum((p["y"] - mx) * (p["h"] - my) for p in k) / sum((p["y"] - mx) ** 2 for p in k)
    return lambda y: a * (y - mx) + my


def tidslinje(sti, start, fart, h):
    """[(t, x, y)] at every waypoint; speed in px/s = heights/s × height at that y, so feet keep pace."""
    ut = [(start, *sti[0])]
    for (x0, y0), (x1, y1) in zip(sti, sti[1:]):
        lengde = ((x1 - x0) ** 2 + (y1 - y0) ** 2) ** 0.5
        n = max(1, int(lengde))
        dt = sum(lengde / n / (fart * h(y0 + (y1 - y0) * (i + 0.5) / n)) for i in range(n))
        ut.append((ut[-1][0] + dt, x1, y1))
    return ut


def uttrykk(tl, k) -> str:
    """Piecewise linear ffmpeg expression of coordinate k (1 = x, 2 = y) over the time line."""
    e = f"{tl[-1][k]:.2f}"
    for a, b in reversed(list(zip(tl, tl[1:]))):
        e = f"if(lt(t,{b[0]:.4f}),{a[k]:.2f}+({b[k] - a[k]:.2f})*(t-{a[0]:.4f})/{b[0] - a[0]:.4f},{e})"
    return e


def ved(tl, t):
    for a, b in zip(tl, tl[1:]):
        if t < b[0]:
            f = (t - a[0]) / (b[0] - a[0])
            return a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f
    return tl[-1][1], tl[-1][2]


def trinn(tl, h, faktor):
    """Time windows with one whole-pixel height each: [(t0, t1, height)]. Scale is fixed per window so ffmpeg
    never sees a frame change size; a 1 px step at this size does not show."""
    t, slutt, ut = tl[0][0], tl[-1][0], []
    while t < slutt:
        hh = max(4, round(h(ved(tl, t)[1]) * faktor))
        if ut and ut[-1][2] == hh:
            ut[-1][1] = t + 1 / 24
        else:
            ut.append([t, t + 1 / 24, hh])
        t += 1 / 24
    ut[-1][1] = slutt
    return ut


# --- render ---------------------------------------------------------------------------------------

def lys(cfg) -> tuple:
    """Mean colour of a patch of lit snow: the light the people stand in."""
    x, y, w, h = cfg["lys"]
    b = run(["ffmpeg", "-v", "error", "-i", str(ROOT / cfg["bg"]), "-vf", f"crop={w}:{h}:{x}:{y},scale=1:1:flags=area",
             "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]).stdout
    return tuple(c / 255 for c in b[:3])


def bakgrunn(cfg, vid) -> Path:
    """The loop a variant is cut into: rolig, or a weather loop (`rolig` per variant)."""
    return media_dir() / cfg["varianter"][vid].get("rolig", cfg["rolig"])


def per(cfg, vid) -> int:
    """Frames in one background loop: rolig is 10 s, a weather loop is whatever its cut gave (storm 205)."""
    if "rolig" not in cfg["varianter"][vid]:
        return round(cfg["loop"] * 24)
    return int(json.loads(run(["ffprobe", "-v", "error", "-count_frames", "-show_entries", "stream=nb_read_frames",
                               "-of", "json", str(bakgrunn(cfg, vid))]).stdout)["streams"][0]["nb_read_frames"])


def lengde(cfg, vid) -> float:
    v = cfg["varianter"][vid]
    return v["løkker"] * per(cfg, vid) / 24 if "løkker" in v else v["lengde"]


def graf(cfg, vid, tak) -> tuple:
    v = cfg["varianter"][vid]
    d = lengde(cfg, vid)
    h = skala(cfg)
    lr, lg, lb = lys(cfg)
    mørk = v.get("mørk", cfg.get("mørk", 0.85))
    inn, deler, skygger, folk = [], [], [], []
    tider = []
    for i, f in enumerate(v["figurer"]):
        o = tak[f["opptak"]]
        inn += ["-stream_loop", "-1", "-i", str(ROOT / o["fil"])]
        x0, y0, x1, y1 = o["bbox"]
        bw, bh = x1 - x0, y1 - y0
        faktor = o.get("størrelse", 1.0) * bh / o["høyde"]  # bbox is taller than the figure (lantern, hood swing)
        tempo = f.get("tempo", 1.0)  # the take plays faster and the path speeds up with it, so feet keep pace
        tl = tidslinje(f["sti"], f.get("start", 0.0), o["fart"] * f.get("fart", 1.0) * tempo, lambda y: h(y) * o.get("størrelse", 1.0))
        if tl[-1][0] > d:
            raise SystemExit(f"{vid}: figur {i} er ikke ute før {d} s (slutter {tl[-1][0]:.1f} s); kortere sti eller senere lengde")
        tider.append((tl[0][0], tl[-1][0]))
        venstre = f["sti"][-1][0] < f["sti"][0][0]
        lean = f.get("lean", 0.0)  # degrees forward, into the wind
        rot = ""
        if lean:
            import math
            a = math.radians(lean if not venstre else -lean)
            nw, nh = round(bw * math.cos(a) + bh * abs(math.sin(a))), round(bh * math.cos(a) + bw * abs(math.sin(a)))
            rot = f",rotate={a:.4f}:ow={nw}:oh={nh}:c=black@0"
            faktor *= nh / bh
            bw, bh = nw, nh
        vinduer = trinn(tl, h, faktor)
        deler.append(f"[{4 + i}:v]setpts=PTS/{tempo},fps=24,trim=0:{d},{nøkkel(o)},crop={x1 - x0}:{y1 - y0}:{x0}:{y0},"
                     f"colorchannelmixer=rr={lr * mørk:.3f}:gg={lg * mørk:.3f}:bb={lb * mørk:.3f}"
                     f"{',hflip' if venstre != bool(o.get('mot_venstre')) else ''}{rot},split={len(vinduer)}"
                     + "".join(f"[f{i}_{k}]" for k in range(len(vinduer))))
        X, Y = uttrykk(tl, 1), uttrykk(tl, 2)
        for k, (t0, t1, hh) in enumerate(vinduer):
            ww = max(2, round(hh * bw / bh))
            sh = max(2, round(hh / 6))
            deler.append(f"[f{i}_{k}]trim={t0:.4f}:{t1:.4f},scale={ww}:{hh}:flags=area,split[p{i}_{k}][s{i}_{k}]")
            # shadow: the silhouette squashed flat under the feet, blurred, half dark
            deler.append(f"[s{i}_{k}]colorchannelmixer=rr=0:gg=0:bb=0:aa=0.55,scale={ww}:{sh},"
                         f"pad={ww + 8}:{sh + 8}:4:4:color=black@0,gblur=sigma=1.5:planes=15[q{i}_{k}]")
            skygger.append((f"q{i}_{k}", f"'{X}-{ww + 8}/2'", f"'{Y}-{sh + 8}/2'"))
            folk.append((f"p{i}_{k}", f"'{X}-{ww}/2'", f"'{Y}-{hh}'"))
    deler.append(f"color=c=black@0:s={W}x{H}:r=24:d={d},format=rgba[l0]")
    n = 0
    for lag, x, y in skygger + folk:
        deler.append(f"[l{n}][{lag}]overlay=x={x}:y={y}:eval=frame:eof_action=pass:format=auto[l{n + 1}]")
        n += 1
    snø = cfg["snø_fart"]
    # a weather loop brings its own snow: its flakes are where it is brighter than the plate
    snølag = ("[3:v]fps=24,trim=0:%s,format=gbrp,split[rs][rol];[rs][bgq]blend=all_mode=subtract[fl];"
              "[under][fl]blend=all_mode=addition,format=gbrap[min]" % d if "rolig" in v else
              f"[1:v]split[s1][s2];[s1][s2]vstack,crop={W}:{H}:0:'{H}-mod(t*{snø},{H})',format=gbrp[snø];"
              "[under][snø]blend=all_mode=screen:all_opacity=0.8,format=gbrap[min];"
              "[3:v]fps=24,trim=0:%s,format=gbrp[rol];[bgq]nullsink" % d)
    deler += [
        f"[l{n}]split[la][lb]",
        "[la]alphaextract[aa]",
        "[2:v]format=gray,negate[inv]",
        "[aa][inv]blend=all_mode=multiply,split[am][am2]",
        "[lb][am]alphamerge[lo]",
        "[0:v]format=gbrp,split[bgp][bgq]",
        "[bgp][lo]overlay=format=gbrp[under]",
        snølag,
        # outside the people the frame is rolig's own, so its seam carries over unchanged
        "[am2]lut=y='min(255,val*4)'[mm]",
        "[min][mm]alphamerge[min2]",
        "[rol][min2]overlay=format=gbrp,format=yuv420p[ut]",
    ]
    hode = ["-loop", "1", "-framerate", "24", "-t", str(d), "-i", str(ROOT / cfg["bg"]),
            "-loop", "1", "-framerate", "24", "-t", str(d), "-i", str(ROOT / cfg["snø"]),
            "-loop", "1", "-framerate", "24", "-t", str(d), "-i", str(ROOT / cfg["maske"]),
            "-stream_loop", "-1", "-i", str(bakgrunn(cfg, vid))]
    return hode + inn, ";\n".join(deler), tider


def ut_fil(cfg, vid) -> Path:
    return media_dir() / f"video/tv/landsby-folk-{vid}.mp4"


def tak_for(cfg, vid) -> dict:
    return {f["opptak"]: maal(cfg, f["opptak"]) for f in cfg["varianter"][vid]["figurer"]}


def lag(cfg, vid):
    d = lengde(cfg, vid)
    if round(d * 24) % per(cfg, vid):
        raise SystemExit(f"{vid}: lengde {d} s er ikke et multiplum av løkka ({per(cfg, vid)} bilder)")
    tak = tak_for(cfg, vid)
    inn, g, tider = graf(cfg, vid, tak)
    ut = ut_fil(cfg, vid)
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False) as f:
        f.write(g)
    tmp = ut.with_name(ut.stem + ".tmp.mp4")
    try:
        subprocess.run(["ffmpeg", "-v", "error", "-y", *inn, "-/filter_complex", f.name, "-map", "[ut]",
                        "-frames:v", str(round(d * 24)), "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-maxrate", "2500k", "-bufsize", "5000k",
                        "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", str(tmp)], check=True)
    finally:
        os.unlink(f.name)
    tmp.replace(ut)
    print(ut)
    return sjekk(cfg, vid, tak, tider)


# --- QA -------------------------------------------------------------------------------------------

def avvik(a: Path, na: int, b: Path, nb: int) -> int:
    """Largest mean difference over 16×16 blocks (0–255, luma). Whole-frame PSNR hides a 30 px figure in
    encoder noise; a block the figure covers shows it."""
    r = run(["ffmpeg", "-v", "error", "-i", str(a), "-i", str(b), "-lavfi",
             f"[0]select=eq(n\\,{na}),setpts=0,format=gray[x];[1]select=eq(n\\,{nb}),setpts=0,format=gray[y];"
             f"[x][y]blend=all_mode=difference,scale={W // 16}:{H // 16}:flags=area",
             "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "gray", "-"]).stdout
    return max(r)


def grønnandel(cfg, o) -> float:
    """Share of opaque figure pixels that are still green-dominant after key and despill, at a size near the
    one used in the village (40 px tall)."""
    x0, y0, x1, y1 = o["bbox"]
    hh = 40 * (y1 - y0) // int(o["høyde"])
    ww = max(2, round(hh * (x1 - x0) / (y1 - y0)))
    b = run(["ffmpeg", "-v", "error", "-i", str(ROOT / o["fil"]), "-filter_complex",
             f"[0]fps=24,{nøkkel(o)},crop={x1 - x0}:{y1 - y0}:{x0}:{y0},scale={ww}:{hh}:flags=area",
             "-f", "rawvideo", "-pix_fmt", "rgba", "-"]).stdout
    tette = grønne = 0
    for i in range(0, len(b), 4):
        if b[i + 3] >= 64:
            tette += 1
            r, g, bl = b[i], b[i + 1], b[i + 2]
            if g > 50 and g > max(r, bl) + 25:
                grønne += 1
    return grønne / max(1, tette)


def sjekk(cfg, vid, tak=None, tider=None) -> bool:
    ut, rolig = ut_fil(cfg, vid), bakgrunn(cfg, vid)
    tak = tak or tak_for(cfg, vid)
    if tider is None:
        tider = graf(cfg, vid, tak)[2]
    p = json.loads(run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_frames", "-show_entries",
                        "stream=width,height,pix_fmt,r_frame_rate,nb_read_frames", "-of", "json", str(ut)]).stdout)["streams"][0]
    n = int(p["nb_read_frames"])
    per_ = per(cfg, vid)
    feil = []
    if p["pix_fmt"] != "yuv420p":
        feil.append(f"pix_fmt {p['pix_fmt']}")
    if (p["width"], p["height"], p["r_frame_rate"]) != (W, H, "24/1"):
        feil.append(f"format {p['width']}x{p['height']} {p['r_frame_rate']}")
    if n % per_:
        feil.append(f"{n} bilder er ikke et multiplum av {per_}")
    punkter = [("første bilde", 0), ("siste bilde", n - 1)]
    for i, (t0, t1) in enumerate(tider):
        punkter += [(f"figur {i} inn", round(t0 * 24)), (f"figur {i} ut", min(n - 1, round(t1 * 24) - 1))]
    for navn, k in punkter:
        av = avvik(ut, k, rolig, k % per_)
        print(f"  {navn} (bilde {k}): avvik {av} mot rolig")
        if av > AVVIK_MAKS:
            feil.append(f"{navn} skiller seg fra rolig (avvik {av} > {AVVIK_MAKS})")
    for navn, o in tak.items():
        g = grønnandel(cfg, o)
        print(f"  {navn}: grønt i {g:.2%} av figuren")
        if g > GRØNN_MAKS:
            feil.append(f"{navn}: grønne rester i {g:.2%} av figuren")
    for f in feil:
        print(f"FEIL {vid}: {f}", file=sys.stderr)
    print(f"{vid}: {'OK' if not feil else 'FEIL'}")
    return not feil


def ark(cfg, vid):
    ut = ROOT / f"assets/out/landsby-folk/ark-{vid}.jpg"
    ut.parent.mkdir(parents=True, exist_ok=True)
    d = lengde(cfg, vid)
    run(["ffmpeg", "-v", "error", "-y", "-i", str(ut_fil(cfg, vid)), "-vf",
         f"select='not(mod(n\\,{round(d * 24) // 12}))',crop=560:220:400:290,scale=560:220,tile=3x4", "-frames:v", "1", str(ut)])
    print(ut)


# --- selftest -------------------------------------------------------------------------------------

def selvtest():
    sq = [[10, 10], [20, 10], [20, 20], [10, 20]]
    assert inni(15, 15, sq) and not inni(25, 15, sq)
    px = raster([sq], 32, 32)
    assert sum(1 for v in px if v) == 100, sum(1 for v in px if v)
    with tempfile.TemporaryDirectory() as t:
        f = Path(t) / "m.png"
        png_gray(f, px, 32, 32)
        b = run(["ffmpeg", "-v", "error", "-i", str(f), "-f", "rawvideo", "-pix_fmt", "gray", "-"]).stdout
        assert b == bytes(px), "png roundtrip"
    h = skala({"skala": {"kalibrering": [{"y": 100, "h": 10}, {"y": 200, "h": 20}, {"y": 300, "h": 30}]}})
    assert abs(h(250) - 25) < 1e-9
    tl = tidslinje([[0, 200], [100, 200]], 1.0, 1.0, h)  # 1 height/s at 20 px = 20 px/s
    assert abs(tl[-1][0] - 6.0) < 1e-6, tl
    assert abs(ved(tl, 3.5)[0] - 50) < 1e-6
    e = uttrykk(tl, 1)
    for t in (1.0, 3.5, 6.0, 9.0):  # evaluate the ffmpeg expression the way ffmpeg would
        py = e.replace("if(", "_if(").replace("lt(", "_lt(")
        v = eval(py, {"_if": lambda c, a, b: a if c else b, "_lt": lambda a, b: a < b, "t": t})
        assert abs(v - ved(tl, max(t, 1.0))[0]) < 0.05, (t, v)
    tr = trinn(tl, h, 1.0)
    assert tr[0][2] == 20 and abs(tr[-1][1] - 6.0) < 1e-9
    print("landsby-folk selvtest OK")


def main(a):
    if a[:1] == ["--selvtest"]:
        return selvtest()
    cfg = last()
    if a[:1] == ["maske"]:
        return maske(cfg)
    if a[:1] == ["maal"]:
        return print(json.dumps(maal(cfg, a[1]), ensure_ascii=False, indent=1))
    if a[:1] == ["lag"]:
        ider = a[1:] or [k for k, v in cfg["varianter"].items() if not v.get("utsatt")]
        ok = True
        for vid in ider:
            ok = lag(cfg, vid) and ok
            ark(cfg, vid)
        sys.exit(0 if ok else 1)
    if a[:1] == ["sjekk"]:
        sys.exit(0 if all([sjekk(cfg, v) for v in a[1:]]) else 1)
    if a[:1] == ["ark"]:
        return [ark(cfg, v) for v in a[1:]]
    print(__doc__)
    sys.exit(2)


if __name__ == "__main__":
    main(sys.argv[1:])
