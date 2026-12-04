---
name: beat-video
description: Convierte un beat (WAV/MP3) y su portada en videos listos para subir con visualizador de onda: YouTube 16:9 con el beat completo y barra de progreso, reel 9:16 de 30 s (toma solo la parte más fuerte del beat) con la palabra de ManyChat arriba, y miniatura JPG. Úsala cuando LayHackrs pida un video de type beat, visualizer, video para YouTube, Shorts o Reels de un beat, o hacer videos en lote.
---

# beat-video

Script: `scripts/beat_video.py` (necesita `ffmpeg` y Pillow).

```bash
python3 .claude/skills/beat-video/scripts/beat_video.py \
  --audio "CLOUD - Prod. LayHackrs (84 BPM Dm) [Tagged].wav" \
  --cover cloud.png --name CLOUD --artist "Nujabes x Cooking Soul" \
  --bpm 84 --key Dm --word CLOUD --out salida/
```

Salida en `--out`:
- `NOMBRE - YouTube 16x9.mp4`: beat completo, portada a la izquierda, título, onda y barra de progreso.
- `NOMBRE - Reel 9x16.mp4`: 30 s de la parte más fuerte del beat (`--reel-start` y `--reel-seconds` para elegir a mano), con `Comment "PALABRA" and I'll send you the link` arriba.
- `NOMBRE - miniatura.jpg`: miniatura para YouTube.
- Sin `--cover` crea una portada op-art blanco/negro en el estilo premium.

Opciones: `--format youtube|reel|both` (por defecto both), `--preset` de x264 (`veryfast` por defecto; `slow` para menos peso).

Reglas:
- Para YouTube usa la versión **con tag** del beat; nunca subas el WAV sin tag.
- Todo texto en pantalla va en inglés (lo genera el script).
- La palabra de `--word` tiene que coincidir con la automatización de ManyChat de ese reel.
- El reel deja libres los ~200 px de arriba y abajo que tapa la interfaz de Instagram.
- Un minuto de beat tarda ~1 min en renderizar en la nube; un beat de 3 min, unos 3–4 min.
- Para lotes: un comando por beat; no hay que tocar el script.
