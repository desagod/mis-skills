#!/usr/bin/env python3
"""Beat + portada -> video con visualizador para YouTube (16:9), reel (9:16) y miniatura.

Uso:
  python3 beat_video.py --audio CLOUD.wav --cover cloud.png --name CLOUD \
      --artist "Nujabes x Cooking Soul" --bpm 84 --key Dm --word CLOUD --out salida/

Sin --cover genera una portada estilo LayHackrs (negro, círculos op-art).
Necesita ffmpeg y Pillow.
"""
import argparse, json, math, os, shutil, subprocess, sys, tempfile

FONT_DISPLAY = ["/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf", "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf",
                "/System/Library/Fonts/Supplemental/Arial Bold.ttf", "C:/Windows/Fonts/arialbd.ttf"]
FONT_MONO = ["/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
             "/System/Library/Fonts/Menlo.ttc", "C:/Windows/Fonts/consola.ttf"]


def pick(paths):
    for p in paths:
        if os.path.exists(p):
            return p
    sys.exit("No encontré una fuente. Pasa --font-display y --font-mono.")


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.stderr.write(r.stderr[-3000:])
        sys.exit("ffmpeg falló (ver arriba).")
    return r.stdout


def duration(path):
    out = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "json", path])
    return float(json.loads(out)["format"]["duration"])


def loudest_window(path, win, total):
    """Segundo de inicio de la ventana más fuerte (para el reel), alineado a 0.5 s."""
    if total <= win:
        return 0.0
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "2000", "-f", "s16le", "-"],
                         capture_output=True).stdout
    import array
    a = array.array("h"); a.frombytes(raw[: len(raw) // 2 * 2])
    sec = [sum(x * x for x in a[i:i + 1000]) for i in range(0, len(a), 1000)]  # energía por medio segundo
    n = int(win * 2)
    best, bi, s = -1, 0, sum(sec[:n])
    for i in range(0, len(sec) - n):
        if i:
            s += sec[i + n - 1] - sec[i - 1]
        if s > best and i / 2 >= 5:  # evita arrancar en la intro
            best, bi = s, i
    return bi / 2


def make_cover(path, name, size=1400):
    from PIL import Image, ImageDraw
    img = Image.new("RGB", (size, size), (8, 8, 10)); d = ImageDraw.Draw(img)
    c = size // 2
    for i, r in enumerate(range(size, 0, -38)):  # círculos concéntricos op-art
        d.ellipse([c - r // 2 * 1.4, c - r // 2 * 1.4, c + r // 2 * 1.4, c + r // 2 * 1.4],
                  fill=(240, 240, 240) if i % 2 else (8, 8, 10))
    for k in range(24):  # rayos
        a0, a1 = 2 * math.pi * k / 24, 2 * math.pi * (k + 0.5) / 24
        pts = [(c, c), (c + 2 * size * math.cos(a0), c + 2 * size * math.sin(a0)), (c + 2 * size * math.cos(a1), c + 2 * size * math.sin(a1))]
        if k % 2:
            mask = Image.new("L", (size, size), 0); ImageDraw.Draw(mask).polygon(pts, fill=255)
            inv = Image.eval(img, lambda v: 255 - v); img.paste(inv, (0, 0), mask)
    img.save(path)


def textfile(tmp, key, text):
    p = os.path.join(tmp, key + ".txt")
    with open(p, "w", encoding="utf-8") as f:
        f.write(text)
    return p.replace("\\", "/").replace(":", "\\:")


def esc(p):
    return p.replace("\\", "/").replace(":", "\\:")


def render(a, kind, tmp):
    W, H = (1920, 1080) if kind == "youtube" else (1080, 1920)
    fd, fm = esc(a.font_display), esc(a.font_mono)
    sub = f"{a.artist} Type Beat" if a.artist else "Type Beat"
    info = " · ".join(x for x in [f"{a.bpm} BPM" if a.bpm else "", a.key or ""] if x)
    T = {k: textfile(tmp, f"{kind}_{k}", v) for k, v in {
        "name": a.name.upper(), "sub": sub, "info": info, "prod": "Prod. by LayHackrs_",
        "cta": f'Comment "{a.word.upper()}" and I\'ll send you the link' if a.word else "Link in bio"}.items()}
    if kind == "youtube":
        start, dur = 0.0, a.total
        cov, cx, cy = 660, 170, (H - 660) // 2
        bars = "showwaves=s=980x240:mode=cline:rate=30:scale=sqrt:draw=full:colors=white@0.95"
        bx, by = 900, 620
        texts = [
            f"drawtext=fontfile='{fd}':textfile='{T['name']}':fontsize=120:fontcolor=white:x=900:y=240",
            f"drawtext=fontfile='{fd}':textfile='{T['sub']}':fontsize=46:fontcolor=white@0.85:x=904:y=390",
            f"drawtext=fontfile='{fm}':textfile='{T['info']}':fontsize=34:fontcolor=white@0.7:x=906:y=460",
            f"drawtext=fontfile='{fm}':textfile='{T['prod']}':fontsize=30:fontcolor=white@0.8:x=906:y=950",
        ]
        prog = f"drawbox=x=900:y=920:w=980:h=4:color=white@0.25:t=fill"
        progress = (980, 900, 920)
    else:
        dur = min(a.reel_seconds, a.total)
        start = a.reel_start if a.reel_start is not None else loudest_window(a.audio, dur, a.total)
        cov, cx, cy = 820, (W - 820) // 2, 300
        bars = "showwaves=s=900x220:mode=cline:rate=30:scale=sqrt:draw=full:colors=white@0.95"
        bx, by = 90, 1480
        texts = [
            f"drawtext=fontfile='{fd}':textfile='{T['name']}':fontsize=110:fontcolor=white:x=(w-text_w)/2:y=1170",
            f"drawtext=fontfile='{fd}':textfile='{T['sub']}':fontsize=48:fontcolor=white@0.85:x=(w-text_w)/2:y=1310",
            f"drawtext=fontfile='{fm}':textfile='{T['info']}':fontsize=36:fontcolor=white@0.7:x=(w-text_w)/2:y=1390",
            f"drawtext=fontfile='{fd}':textfile='{T['cta']}':fontsize=40:fontcolor=black:box=1:boxcolor=white:boxborderw=22:x=(w-text_w)/2:y=210",
            f"drawtext=fontfile='{fm}':textfile='{T['prod']}':fontsize=32:fontcolor=white@0.8:x=(w-text_w)/2:y=1730",
        ]
        prog = ""
        progress = (900, 90, 1700)
    fade = f"afade=t=in:d=0.4,afade=t=out:st={max(0, dur - 1.2):.2f}:d=1.2" if kind == "reel" else "afade=t=out:st=" + f"{max(0, dur - 2):.2f}:d=2"
    fc = (
        f"[1:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},gblur=sigma=40,eq=brightness=-0.32:saturation=0.8,setsar=1[bg];"
        f"[1:v]scale={cov}:{cov}:force_original_aspect_ratio=increase,crop={cov}:{cov},setsar=1[cv];"
        f"[0:a]asplit[a1][a2];[a1]{bars}[bars];"
        f"[bg][cv]overlay={cx}:{cy}[v1];[v1][bars]overlay={bx}:{by}:shortest=1[v2];"
        f"[v2]{','.join(texts)}{(',' + prog) if prog else ''}[v3];"
        f"color=c=black@0.0:s={progress[0]}x4:r=30,format=rgba[pb0];color=c=white:s={progress[0]}x4:r=30[pb1];"
        f"[pb0][pb1]overlay=x='-{progress[0]}+{progress[0]}*t/{dur:.3f}':y=0:shortest=1[pb];"
        f"[v3][pb]overlay={progress[1]}:{progress[2]}:shortest=1,format=yuv420p[v];[a2]{fade}[aout]"
    )
    out = os.path.join(a.out, f"{a.slug} - {'YouTube 16x9' if kind == 'youtube' else 'Reel 9x16'}.mp4")
    run(["ffmpeg", "-y", "-v", "error", "-ss", f"{start:.2f}", "-t", f"{dur:.2f}", "-i", a.audio,
         "-loop", "1", "-framerate", "30", "-i", a.cover, "-filter_complex", fc, "-map", "[v]", "-map", "[aout]",
         "-t", f"{dur:.2f}", "-r", "30", "-c:v", "libx264", "-preset", a.preset, "-crf", "20", "-pix_fmt", "yuv420p",
         "-c:a", "aac", "-b:a", "320k", "-movflags", "+faststart", out])
    return out, start, dur


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--audio", required=True); p.add_argument("--cover"); p.add_argument("--name", required=True)
    p.add_argument("--artist", default=""); p.add_argument("--bpm", default=""); p.add_argument("--key", default="")
    p.add_argument("--word", default="", help="Palabra de ManyChat para el reel (ej. CLOUD)")
    p.add_argument("--format", choices=["youtube", "reel", "both"], default="both")
    p.add_argument("--reel-seconds", type=float, default=30); p.add_argument("--reel-start", type=float)
    p.add_argument("--preset", default="veryfast"); p.add_argument("--out", default=".")
    p.add_argument("--font-display"); p.add_argument("--font-mono")
    a = p.parse_args()
    if not shutil.which("ffmpeg"):
        sys.exit("Falta ffmpeg.")
    a.font_display = a.font_display or pick(FONT_DISPLAY); a.font_mono = a.font_mono or pick(FONT_MONO)
    os.makedirs(a.out, exist_ok=True)
    a.slug = a.name.upper().replace("/", "-")
    a.total = duration(a.audio)
    with tempfile.TemporaryDirectory() as tmp:
        if not a.cover:
            a.cover = os.path.join(a.out, f"{a.slug} - portada.png"); make_cover(a.cover, a.name)
        kinds = ["youtube", "reel"] if a.format == "both" else [a.format]
        for k in kinds:
            out, st, du = render(a, k, tmp)
            print(f"{k}: {out}  (desde {st:.1f}s, {du:.1f}s)")
            if k == "youtube":
                thumb = os.path.join(a.out, f"{a.slug} - miniatura.jpg")
                run(["ffmpeg", "-y", "-v", "error", "-ss", f"{min(20, du / 2):.1f}", "-i", out, "-frames:v", "1", "-q:v", "2", thumb])
                print(f"miniatura: {thumb}")


if __name__ == "__main__":
    main()
