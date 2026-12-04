---
name: desaliens-video
description: Edita clips en TikToks/Reels 9:16 para Desaliens (nombre artístico de Jesús, estética espacial; NUNCA vende beats): cortes al ritmo de la rola, zoom en cada golpe, glitch en los cambios, color espacial con grano, letra animada palabra por palabra con fuentes de moda y gancho arriba en los primeros segundos. Úsala cuando pidan videos, TikToks, Reels, Shorts o lyric videos de Desaliens.
---

# desaliens-video

Script: `scripts/desaliens_video.py` (necesita `ffmpeg` con libass y `numpy`). Fuentes incluidas en `fonts/` (licencia OFL, uso comercial libre).

```bash
python3 .claude/skills/desaliens-video/scripts/desaliens_video.py \
  --clips toma1.mp4 toma2.mp4 toma3.mp4 \
  --audio "rola.wav" --audio-start 45 --duration 20 \
  --lyrics letra.lrc --hook "un alien aprendió a rapear en Zacatecas 👽" \
  --handle "@desaliens" --style alien --out salida/
```

Qué hace:
- **Cortes al ritmo**: calcula el BPM solo (o pásalo con `--bpm`) y cambia de clip cada `--cut-every` golpes (4 = cada compás; 2 = más rápido; 0 = sin cortes). Va alternando los clips en orden.
- **Movimiento**: punch-in al entrar cada clip y un pulso de zoom en cada golpe.
- **Glitch**: separación RGB y flash de 4 cuadros en cada corte.
- **Color** (`--grade`): `space` (sombras azul/verde, más contraste; por defecto), `dark` (frío y apagado) o `none`. Siempre lleva viñeta y grano.
- **Encuadre** (`--fit`): los clips verticales se recortan; los horizontales van encajados sobre un fondo borroso. `crop` fuerza recorte.
- **Letra** (`--lyrics`): grupos de 2–3 palabras grandes al centro, la palabra que suena en color, con pop al entrar.
  - `.lrc` con tiempos de la canción: `[00:45.20] primera línea`. Una línea vacía con tiempo marca silencio.
  - `.txt` sin tiempos: reparte las líneas parejo en el video (menos preciso).
- **Gancho** (`--hook`): caja blanca arriba los primeros 2.8 s. Es lo que detiene el scroll: frase corta y concreta.
- **Cierre**: "DESALIENS" + `--handle` en el último 1.8 s.

Estilos de letra (`--style`):
- `alien`: Rubik Mono One con brillo verde ácido, gancho en Michroma (futurista ancha). El look de la marca.
- `impact`: Anton enorme en mayúsculas, palabra activa en amarillo. Para partes agresivas.
- `clean`: Archivo Black (el look "TikTok bold"), mayúsculas y minúsculas, verde ácido.

Salida: `NOMBRE - TikTok 9x16.mp4` y `NOMBRE - portada.jpg` (`--name`).

Notas:
- La letra y el gancho van en el idioma de la rola (la regla de "todo en inglés" es solo para LayHackrs).
- Deja libres los ~250 px de abajo y la columna derecha: ahí van los botones de TikTok. El script ya acomoda la letra en el centro.
- Para letra sincronizada exacta sin escribir el .lrc a mano: correr Whisper en la compu de Jesús (`whisper rola.wav --language es --output_format srt`) y convertir el SRT a LRC. En la nube no se puede descargar el modelo.
- ~20 s de video tardan 2–4 min en la nube.
