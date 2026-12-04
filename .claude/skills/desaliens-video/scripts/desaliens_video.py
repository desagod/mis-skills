#!/usr/bin/env python3
"""Edita clips en un TikTok/Reel 9:16 para Desaliens: cortes al ritmo, zoom en cada golpe,
glitch en los cambios, color espacial, grano, letra animada palabra por palabra y gancho arriba.

Ejemplo:
  python3 desaliens_video.py --clips toma1.mp4 toma2.mp4 --audio rola.wav --audio-start 45 \
      --duration 20 --lyrics letra.lrc --hook "un alien aprendió a rapear en Zacatecas" --out salida/

Letra: .lrc ("[00:45.20] primera línea") con tiempos de la canción, o .txt (una línea por renglón,
se reparten parejo en el video). Sin --bpm lo calcula solo. Necesita ffmpeg (con libass) y numpy.
"""
import argparse, json, math, os, re, shutil, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, "..", "fonts")
W, H, FPS = 1080, 1920, 30

STYLES = {  # fuente de letra, tamaño, mayúsculas, color de la palabra activa (ASS = &HBBGGRR), brillo
    "alien":  dict(font="Rubik Mono One", size=64, upper=True,  accent="&H00FFA6&", glow="&H00FF7A&", hook_font="Michroma", hook_size=50),
    "impact": dict(font="Anton",          size=112, upper=True, accent="&H00E6FF&", glow=None,        hook_font="Anton",    hook_size=78),
    "clean":  dict(font="Archivo Black",  size=72, upper=False, accent="&H00FFA6&", glow=None,        hook_font="Archivo Black", hook_size=56),
}
GRADES = {
    "space": "colorbalance=rs=-0.06:gs=0.04:bs=0.10:rm=-0.03:gm=0.05:bm=0.04:rh=0.02:bh=-0.02,eq=contrast=1.12:saturation=1.15:gamma=0.95",
    "dark":  "eq=contrast=1.2:saturation=0.85:brightness=-0.05,colorbalance=bs=0.08:bm=0.03",
    "none":  "null",
}


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.stderr.write(r.stderr[-3000:]); sys.exit("ffmpeg falló (ver arriba).")
    return r.stdout


def probe(path):
    out = json.loads(run(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height", "-of", "json", path]))
    v = next((s for s in out.get("streams", []) if s.get("codec_type") == "video"), None)
    return float(out["format"]["duration"]), (v["width"], v["height"]) if v else None


def detect_beats(audio, start, dur):
    """BPM y fase con la envolvente de ataques (autocorrelación)."""
    import numpy as np
    sr = 11025
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(start), "-t", str(dur), "-i", audio, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True).stdout
    x = np.frombuffer(raw, dtype=np.float32)
    hop = 128; n = len(x) // hop
    if n < 100:
        return 90.0, 0.0
    e = np.log1p(100 * np.sqrt((x[: n * hop].reshape(n, hop) ** 2).mean(1)))
    on = np.maximum(0, np.diff(e, prepend=e[0]))
    fps = sr / hop; tt = np.arange(n) / fps
    best = (-1, 90.0, 0.0)
    for bpm in np.arange(70, 180.01, 0.25):  # el tempo cuyos golpes caen en más ataques
        T = 60 / bpm
        for ph in np.linspace(0, T, 24, endpoint=False):
            grid = np.arange(ph, tt[-1], T)
            sc = np.interp(grid, tt, on).mean() - np.interp(grid + T / 2, tt, on).mean() * 0.5
            if sc > best[0]:
                best = (sc, bpm, ph)
    _, bpm, phase = best
    if bpm > 140:  # los hi-hats engañan: para cortar se usa el pulso lento (trap a 150 = 75)
        bpm /= 2
    fps = 1.0
    return round(float(bpm), 1), phase / fps


def segments(total, beat, phase, every):
    if every <= 0:
        return [(0.0, total)]
    step = beat * every
    cuts = [0.0]; t = phase if phase > 0.2 else phase + step
    while t < total - 0.4:
        cuts.append(t); t += step
    cuts.append(total)
    return [(a, b - a) for a, b in zip(cuts, cuts[1:]) if b - a > 0.05]


def render_segment(src, src_dims, ss, dur, out, beat, punch, grade, fit, glitch):
    sw, sh = src_dims
    vertical = sw / sh <= 0.75
    B = beat * FPS
    z = f"1+{0.10 if punch else 0}*exp(-on/{FPS}*9)+0.03*exp(-mod(on\\,{B:.3f})/{FPS}*14)"
    zp = f"zoompan=z='{z}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s={W}x{H}:fps={FPS}"
    if fit == "crop" or (fit == "auto" and vertical):
        base = f"[0:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},setsar=1,{zp}[z]"
    else:  # horizontal: fondo borroso + clip encajado
        base = (f"[0:v]split[a][b];[a]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},gblur=sigma=30,eq=brightness=-0.25[bg];"
                f"[b]scale={W}:-2,setsar=1[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1,{zp}[z]")
    fx = [GRADES[grade], "vignette=angle=PI/4.5", "noise=alls=9:allf=t"]
    if glitch:
        fx.insert(0, "rgbashift=rh=-16:bh=16:gv=6:enable='lt(t,0.13)'")
        fx.insert(1, "eq=brightness=0.25:enable='lt(t,0.05)'")
    fc = base + ";[z]" + ",".join(fx) + ",format=yuv420p[v]"
    run(["ffmpeg", "-y", "-v", "error", "-ss", f"{ss:.3f}", "-t", f"{dur + 0.2:.3f}", "-i", src, "-filter_complex", fc,
         "-map", "[v]", "-t", f"{dur:.3f}", "-r", str(FPS), "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", out])


# ---------- Letra ----------
def parse_lyrics(path, audio_start, total):
    txt = open(path, encoding="utf-8").read()
    lines = []
    for raw in txt.splitlines():
        m = re.match(r"\s*\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)", raw)
        if m:
            t = int(m.group(1)) * 60 + float(m.group(2)) - audio_start
            if m.group(3).strip():
                lines.append([t, m.group(3).strip()])
            else:
                lines.append([t, ""])  # marca de silencio
        elif raw.strip() and not raw.strip().startswith("["):
            lines.append([None, raw.strip()])
    if lines and lines[0][0] is None:  # .txt sin tiempos: reparte parejo
        step = (total - 0.6) / len(lines)
        lines = [[0.3 + i * step, l[1]] for i, l in enumerate(lines)]
    out = []
    for i, (t, text) in enumerate(lines):
        end = lines[i + 1][0] if i + 1 < len(lines) else min(total, t + 3.5)
        if text and end > 0 and t < total:
            out.append((max(0, t), min(total, end), text))
    return out


def chunks(text, maxc=14):
    words, cur, res = text.split(), [], []
    for w in words:
        if cur and (len(" ".join(cur + [w])) > maxc or len(cur) >= 3):
            res.append(cur); cur = []
        cur.append(w)
    if cur:
        res.append(cur)
    return res


def ts(t):
    t = max(0, t); h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def ass_escape(s):
    return s.replace("\\", "\\\\").replace("{", "(").replace("}", ")")


def build_ass(path, lyr, hook, hook_dur, handle, total, st):
    hdr = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,{st['font']},{st['size']},&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,1,0,1,7,3,5,60,60,0,1
Style: Glow,{st['font']},{st['size']},&HFF000000,&HFF000000,{st['glow'] or '&H00000000&'},&HFF000000,0,0,0,0,100,100,1,0,1,16,0,5,60,60,0,1
Style: Hook,{st['hook_font']},{st['hook_size']},&H00000000,&H00000000,&H00FFFFFF,&H00FFFFFF,0,0,0,0,100,100,0,0,3,18,0,8,90,90,0,1
Style: End,Michroma,74,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,6,0,1,0,0,5,60,60,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    ev = []
    Y = 1180
    for (a, b, text) in lyr:
        text = text.upper() if st["upper"] else text
        groups = chunks(text, 12 if st["size"] > 90 else 14)
        weights = [sum(len(w) + 2 for w in g) for g in groups]
        tot = sum(weights); t = a
        for g, wgt in zip(groups, weights):
            gd = (b - a) * wgt / tot; g_end = t + gd
            wl = [len(w) + 2 for w in g]; wt = t
            plain = ass_escape(" ".join(g))
            if st["glow"]:
                ev.append(f"Dialogue: 0,{ts(t)},{ts(g_end)},Glow,,0,0,0,,{{\\pos(540,{Y})\\blur12\\fscx80\\fscy80\\t(0,90,\\fscx100\\fscy100)}}{plain}")
            for i, w in enumerate(g):
                wd = gd * wl[i] / sum(wl); we = g_end if i == len(g) - 1 else wt + wd
                parts = []
                for j, w2 in enumerate(g):
                    s = ass_escape(w2)
                    parts.append(f"{{\\c{st['accent']}}}{s}{{\\c&HFFFFFF&}}" if j == i else s)
                pop = "\\fscx80\\fscy80\\t(0,90,\\fscx100\\fscy100)" if i == 0 else ""
                ev.append(f"Dialogue: 1,{ts(wt)},{ts(we)},Cap,,0,0,0,,{{\\pos(540,{Y}){pop}}}{' '.join(parts)}")
                wt = we
            t = g_end
    if hook:
        ev.append(f"Dialogue: 2,{ts(0)},{ts(hook_dur)},Hook,,0,0,0,,{{\\pos(540,300)\\fscx70\\fscy70\\t(0,120,\\fscx100\\fscy100)\\fad(0,200)}}{ass_escape(hook)}")
    end_t = max(0, total - 1.8)
    ev.append(f"Dialogue: 2,{ts(end_t)},{ts(total)},End,,0,0,0,,{{\\pos(540,880)\\fad(250,0)\\blur1}}DESALIENS")
    if handle:
        ev.append(f"Dialogue: 2,{ts(end_t)},{ts(total)},End,,0,0,0,,{{\\pos(540,990)\\fs38\\fad(250,0)\\c&H00FFA6&}}{ass_escape(handle)}")
    open(path, "w", encoding="utf-8").write(hdr + "\n".join(ev) + "\n")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--clips", nargs="+", required=True)
    p.add_argument("--audio", help="Canción (si no, usa el audio del primer clip)")
    p.add_argument("--audio-start", type=float, default=0, help="Segundo de la canción donde arranca el video")
    p.add_argument("--duration", type=float, default=20)
    p.add_argument("--bpm", type=float); p.add_argument("--cut-every", type=int, default=4, help="Golpes entre cortes (0 = sin cortes)")
    p.add_argument("--lyrics"); p.add_argument("--hook", default=""); p.add_argument("--hook-seconds", type=float, default=2.8)
    p.add_argument("--handle", default="", help="Ej. @desaliens, sale al final")
    p.add_argument("--style", choices=list(STYLES), default="alien"); p.add_argument("--grade", choices=list(GRADES), default="space")
    p.add_argument("--fit", choices=["auto", "crop", "blur"], default="auto")
    p.add_argument("--name", default="desaliens"); p.add_argument("--out", default=".")
    a = p.parse_args()
    if not shutil.which("ffmpeg"):
        sys.exit("Falta ffmpeg.")
    os.makedirs(a.out, exist_ok=True)
    audio = a.audio or a.clips[0]
    adur, _ = probe(audio)
    total = min(a.duration, adur - a.audio_start)
    clips = []
    for c in a.clips:
        d, dims = probe(c)
        if not dims:
            sys.exit(f"{c} no tiene video.")
        clips.append([c, d, dims, 0.0])
    if a.bpm:
        bpm, phase = a.bpm, 0.0
    else:
        bpm, phase = detect_beats(audio, a.audio_start, total)
    beat = 60 / bpm
    segs = segments(total, beat, phase, a.cut_every)
    print(f"BPM {bpm} · {len(segs)} cortes · {total:.1f} s")
    with tempfile.TemporaryDirectory() as tmp:
        parts = []
        for i, (t0, d) in enumerate(segs):
            c = clips[i % len(clips)]
            if c[3] + d > c[1]:
                c[3] = 0.0
            if d > c[1]:
                d = c[1] - 0.05
            out = os.path.join(tmp, f"s{i:03d}.mp4")
            render_segment(c[0], c[2], c[3], d, out, beat, punch=True, grade=a.grade, fit=a.fit, glitch=i > 0)
            c[3] += d; parts.append(out)
        lst = os.path.join(tmp, "list.txt")
        open(lst, "w").write("".join(f"file '{x}'\n" for x in parts))
        lyr = parse_lyrics(a.lyrics, a.audio_start, total) if a.lyrics else []
        ass = os.path.join(tmp, "subs.ass")
        build_ass(ass, lyr, a.hook, a.hook_seconds, a.handle, total, STYLES[a.style])
        final = os.path.join(a.out, f"{a.name} - TikTok 9x16.mp4")
        fonts = os.path.abspath(FONTS).replace("\\", "/").replace(":", "\\:")
        assp = ass.replace("\\", "/").replace(":", "\\:")
        run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst, "-ss", f"{a.audio_start:.3f}", "-t", f"{total:.3f}", "-i", audio,
             "-filter_complex", f"[0:v]ass='{assp}':fontsdir='{fonts}',format=yuv420p[v];[1:a]afade=t=in:d=0.15,afade=t=out:st={max(0, total - 1.0):.2f}:d=1.0[a]",
             "-map", "[v]", "-map", "[a]", "-t", f"{total:.3f}", "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
             "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", final])
        cover = os.path.join(a.out, f"{a.name} - portada.jpg")
        run(["ffmpeg", "-y", "-v", "error", "-ss", f"{min(1.2, total / 3):.2f}", "-i", final, "-frames:v", "1", "-q:v", "2", cover])
    print(f"video: {final}\nportada: {cover}")


if __name__ == "__main__":
    main()
