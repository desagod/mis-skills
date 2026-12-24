// Vista: cámara, terreno, niebla y dibujo de cada fotograma.
const $ = id => document.getElementById(id), cv = $('cv'), cx = cv.getContext('2d'), mini = $('mini'), mx = mini.getContext('2d');
let VW = 0, VH = 0, DPR = 1; const cam = { x: 0, y: 0, z: 1 };
let ground, fogC, fogX, fogI, miniBase; const SEA = '#0b5566';
function resize() { DPR = Math.min(devicePixelRatio || 1, 2); VW = innerWidth; VH = innerHeight; cv.width = VW * DPR; cv.height = VH * DPR; const r = mini.getBoundingClientRect(); mini.width = (r.width || 186) * DPR; mini.height = (r.height || 118) * DPR; if (G) drawMiniBase(); }
const s2w = (sx, sy) => { const a = ((sx - VW / 2) / cam.z + cam.x) / K, b = 2 * ((sy - VH / 2) / cam.z + cam.y) / K; return [(a + b) / 2, (b - a) / 2]; };
const w2s = (x, y) => [(ix(x, y) - cam.x) * cam.z + VW / 2, (iy(x, y) - cam.y) * cam.z + VH / 2];
const look = (x, y) => { cam.x = ix(x, y); cam.y = iy(x, y) + 30; };
const lerp3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
function makeGround() {
  const R = 13, S = W * R; ground = mk(S, S); const c = ground.getContext('2d'), im = c.createImageData(S, S), D = im.data, r = rngOf(7), nz = Float32Array.from({ length: 4096 }, r);
  const no = (x, y) => { const a = x | 0, b = y | 0, u = x - a, v = y - b, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), n = (i, j) => nz[((b + j & 63) << 6) + (a + i & 63)]; return (n(0, 0) * (1 - s) + n(1, 0) * s) * (1 - t) + (n(0, 1) * (1 - s) + n(1, 1) * s) * t; };
  const H = (x, y) => { x = clamp(x - 0.5, 0, W - 1.01); y = clamp(y - 0.5, 0, W - 1.01); const a = x | 0, b = y | 0, u = x - a, v = y - b, h = G.hgt; return (h[b * W + a] * (1 - u) + h[b * W + a + 1] * u) * (1 - v) + (h[(b + 1) * W + a] * (1 - u) + h[(b + 1) * W + a + 1] * u) * v; };
  const deep = [11, 85, 102], mid = [22, 138, 148], sh = [92, 200, 192], sand = [240, 214, 158], g1 = [142, 170, 82], g2 = [112, 146, 66], dry = [198, 184, 104], dirt = [196, 160, 106];
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = i / R, y = j / R, n = no(x * 1.7, y * 1.7) * 0.6 + no(x * 5, y * 5) * 0.4, h = H(x, y) + (n - 0.5) * 0.7; let c3;
    if (h < 0.15) { c3 = h < -2 ? lerp3(mid, deep, Math.min(1, (-2 - h) / 1.6)) : lerp3(sh, mid, Math.min(1, (0.15 - h) / 2.1)); if (h > -0.05) c3 = [232, 248, 240]; }
    else if (h < 1) c3 = lerp3([222, 190, 132], sand, Math.min(1, (h - 0.15) * 3)); else { const b = no(x * 0.35 + 9, y * 0.35); c3 = lerp3(g1, g2, n); if (b > 0.5) c3 = lerp3(c3, dry, Math.min(0.75, (b - 0.5) * 2.6)); if (h < 1.5) c3 = lerp3(sand, c3, (h - 1) * 2); for (const p of [G.home, G.foe]) { const d = hyp(x - p[0], y - p[1]) + (n - 0.5) * 3; if (d < 6 && !(p === G.foe && !G.m.ai)) c3 = lerp3(c3, dirt, Math.min(0.85, (6 - d) / 2)); } const s = 0.94 + no(x * 9, y * 9) * 0.12; c3 = [c3[0] * s, c3[1] * s, c3[2] * s]; }
    const q = (j * S + i) * 4; D[q] = c3[0]; D[q + 1] = c3[1]; D[q + 2] = c3[2]; D[q + 3] = 255;
  }
  c.putImageData(im, 0, 0); fogC = mk(W, W); fogX = fogC.getContext('2d'); fogI = fogX.createImageData(W, W); for (let i = 0; i < N; i++) { fogI.data[i * 4] = 11; fogI.data[i * 4 + 1] = 85; fogI.data[i * 4 + 2] = 102; fogI.data[i * 4 + 3] = 255; } drawMiniBase();
}
function drawMiniBase() { if (!ground) return; miniBase = mk(mini.width, mini.height); const c = miniBase.getContext('2d'), s = mscale(); c.setTransform(s * K, s * K / 2, -s * K, s * K / 2, mini.width / 2, mini.height / 2 - s * WORLD * K / 2); c.drawImage(ground, 0, 0, WORLD, WORLD); }
const mscale = () => Math.min(mini.width / (WORLD * 2 * K), mini.height / (WORLD * K)) * 0.98;
const isoT = c => { const z = cam.z * DPR; c.setTransform(z * K, z * K / 2, -z * K, z * K / 2, (VW / 2 - cam.x * cam.z) * DPR, (VH / 2 - cam.y * cam.z) * DPR); };
const flatT = c => { const z = cam.z * DPR; c.setTransform(z, 0, 0, z, (VW / 2 - cam.x * cam.z) * DPR, (VH / 2 - cam.y * cam.z) * DPR); };
const ringAt = (x, y, r, col, w = 2) => { cx.beginPath(); cx.ellipse(ix(x, y), iy(x, y), r * 1.13, r * 0.566, 0, 0, 7); cx.lineWidth = w; cx.strokeStyle = col; cx.stroke(); };
const bar = (x, y, w, k, col) => { cx.fillStyle = 'rgba(20,10,6,.8)'; cx.fillRect(x - w / 2 - 1, y - 1, w + 2, 5); cx.fillStyle = col; cx.fillRect(x - w / 2, y, w * clamp(k, 0, 1), 3); };
function draw(ui, tm) {
  const c = cx; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = SEA; c.fillRect(0, 0, cv.width, cv.height); if (G.shake > 0) { cam.x += (Math.random() - 0.5) * 5; cam.y += (Math.random() - 0.5) * 5; }
  isoT(c); c.imageSmoothingEnabled = true; c.drawImage(ground, 0, 0, WORLD, WORLD);
  flatT(c); const x0 = cam.x - VW / 2 / cam.z - 70, x1 = cam.x + VW / 2 / cam.z + 70, y0 = cam.y - VH / 2 / cam.z - 60, y1 = cam.y + VH / 2 / cam.z + 140;
  const on = e => { const a = ix(e.x, e.y), b = iy(e.x, e.y); return a > x0 - 60 && a < x1 + 60 && b > y0 && b < y1; }, sel = new Set(G.sel), list = [];
  for (const f of G.fx) if (f.k === 'dead' && G.vis[ti(f.x, f.y)]) { c.globalAlpha = 0.5 * (1 - f.t / f.d); ell(c, ix(f.x, f.y), iy(f.x, f.y), f.r * 1.2, f.r * 0.6, f.c); c.globalAlpha = 1; }
  for (const o of G.res) if (G.seen[o.ty * W + o.tx] && on(o)) list.push(o);
  for (const e of G.ents) if (on(e)) { if (e.team && !(e.k === 'b' ? tilesOf(e).some(q => G.seen[q]) : G.vis[ti(e.x, e.y)])) continue; if (e.k === 'b' && B[e.t].flat) drawB(e, sel.has(e)); else list.push(e); }
  for (const u of G.sel) { if (u.k === 'b' && u.rally) { const p = P(u.rally.x, u.rally.y, 0), a = P(u.x, u.y, 0); c.setLineDash([5, 5]); line(c, a[0], a[1], p[0], p[1], 1.500, '#fff'); c.setLineDash([]); line(c, p[0], p[1], p[0], p[1] - 22, 2, '#fff'); poly(c, [[p[0], p[1] - 22], [p[0] + 12, p[1] - 17], [p[0], p[1] - 12]], TEAM[0].c); } if (u.k === 'b' && B[u.t].rng) ringAt(u.x, u.y, B[u.t].rng + u.s * 16, 'rgba(255,255,255,.35)', 1); }
  list.sort((a, b) => a.x + a.y - b.x - b.y);
  for (const e of list) {
    const X = ix(e.x, e.y), Y = iy(e.x, e.y);
    if (e.k === 'r') { const s = rSprite(e.t, e.v); c.drawImage(s.cv, X - s.ox, Y - s.oy, s.w, s.h); if (ui.hover === e) ringAt(e.x, e.y, e.s * 18, '#fff'); }
    else if (e.k === 'b') drawB(e, sel.has(e)); else drawU(e, X, Y, sel.has(e), tm);
  }
  for (const p of G.proj) { const k = 1 - Math.min(1, (p.dist || p.d0) / p.d0), h = (p.z || 20) * (1 - k) + 12 * k + Math.sin(k * Math.PI) * (p.kind === 'rock' ? 70 : p.d0 * 0.12), a = P(p.x, p.y, h); if (p.kind === 'rock') { circ(c, a[0], a[1], 5, '#6f6862'); circ(c, a[0] - 1.500, a[1] - 1.500, 2.500, '#a8a098'); } else if (p.kind === 'water') { circ(c, a[0], a[1], 5, '#58d3dc'); circ(c, a[0] - 1, a[1] - 1, 2, '#fff'); } else { const g = Math.atan2(iy(p.tx, p.ty) - iy(p.x, p.y), ix(p.tx, p.ty) - ix(p.x, p.y)); line(c, a[0], a[1], a[0] - Math.cos(g) * 12, a[1] - Math.sin(g) * 12 + (k - 0.5) * 5, 1.800, p.team ? '#ffd0c0' : '#fff'); } }
  for (const f of G.fx) if (f.k !== 'dead') drawFx(f);
  if (ui.mark && (ui.mark.t -= 0.03) > 0) ringAt(ui.mark.x, ui.mark.y, 6 + ui.mark.t * 16, ui.mark.c, 2.500);
  isoT(c); const D = fogI.data; for (let i = 0; i < N; i++) { const t = G.vis[i] ? 0 : G.seen[i] ? 92 : 255, a = i * 4 + 3; D[a] += clamp(t - D[a], -14, 14); } fogX.putImageData(fogI, 0, 0); c.drawImage(fogC, 0, 0, WORLD, WORLD);
  if (ui.mode && ui.mode.k === 'place') { const [a, b] = ui.mode.tile, s = B[ui.mode.t].s, ok = canPlace(ui.mode.t, a, b, 0); c.fillStyle = ok ? 'rgba(120,230,110,.4)' : 'rgba(230,50,40,.45)'; c.fillRect(a * T, b * T, s * T, s * T); c.strokeStyle = '#fff'; c.lineWidth = 1; for (let i = 0; i <= s; i++) { c.beginPath(); c.moveTo((a + i) * T, b * T); c.lineTo((a + i) * T, (b + s) * T); c.moveTo(a * T, (b + i) * T); c.lineTo((a + s) * T, (b + i) * T); c.stroke(); } flatT(c); c.globalAlpha = 0.65; const S = bSprite(ui.mode.t, 0), x = (a + s / 2) * T, y = (b + s / 2) * T; c.drawImage(S.cv, ix(x, y) - S.ox, iy(x, y) - S.oy, S.w, S.h); c.globalAlpha = 1; }
  flatT(c); if (ui.mode && ui.mode.k === 'power') { const p = PW[ui.mode.id]; c.beginPath(); c.ellipse(ix(...ui.pt), iy(...ui.pt), p.r * 1.13, p.r * 0.566, 0, 0, 7); c.fillStyle = 'rgba(255,230,150,.28)'; c.fill(); ringAt(ui.pt[0], ui.pt[1], p.r, '#fff'); }
  if (ui.box) { c.setTransform(DPR, 0, 0, DPR, 0, 0); const b = ui.box; c.fillStyle = 'rgba(255,255,255,.16)'; c.strokeStyle = '#fff'; c.lineWidth = 1.500; c.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); c.strokeRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); }
}
function drawB(e, sel) {
  const c = cx, X = ix(e.x, e.y), Y = iy(e.x, e.y), s = bSprite(e.t, e.team), h = e.s * T / 2;
  if (sel) { c.beginPath(); [[-h, -h], [h, -h], [h, h], [-h, h]].forEach((q, i) => { const p = P(e.x + q[0] * 1.06, e.y + q[1] * 1.06, 0); i ? c.lineTo(...p) : c.moveTo(...p); }); c.closePath(); c.lineWidth = 2.500; c.strokeStyle = e.team ? '#ff7a6b' : '#fff'; c.stroke(); }
  if (e.pr < 1) { c.save(); c.translate(X, Y); box(c, -h, -h, h, h, 0, 3, ['#c9a878', '#a88555', '#7d5f39']); const vis = 24 + (s.h - 24) * e.pr; c.beginPath(); c.rect(-s.ox, s.h - s.oy - vis, s.w, vis); c.clip(); c.drawImage(s.cv, -s.ox, -s.oy, s.w, s.h); c.restore(); const t = P(e.x - h, e.y + h, 0), u = P(e.x + h, e.y + h, 0), v = P(e.x + h, e.y - h, 0); for (const p of [t, u, v]) line(c, p[0], p[1], p[0], p[1] - 34, 2, '#7a5130'); line(c, t[0], t[1] - 26, u[0], u[1] - 26, 1.500, '#7a5130'); line(c, u[0], u[1] - 26, v[0], v[1] - 26, 1.500, '#7a5130'); bar(X, Y - 52, 44, e.pr, '#ffcf4d'); return; }
  c.drawImage(s.cv, X - s.ox, Y - s.oy, s.w, s.h); const k = e.hp / e.max;
  if (k < 0.6) for (let i = 0; i < (k < 0.3 ? 4 : 2); i++) { const f = Math.sin(performance.now() / 90 + i * 2) * 2, a = X + (i - 1.500) * h * 0.55, b = Y - 24 - (i % 2) * 12; ell(c, a, b, 5, 9 + f, '#ff7a24'); ell(c, a, b + 3, 2.500, 5 + f / 2, '#ffe27a'); }
  if (sel || k < 1) bar(X, Y - s.top - 10, 46, k, e.team ? '#ff6b57' : '#7ee065'); if (e.q.length && !e.team) bar(X, Y - s.top - 4, 46, 1 - e.q[0].left / e.q[0].tot, '#ffcf4d');
}
function drawU(e, X, Y, sel, tm) {
  const c = cx, ty = e.t === 'her' ? G.hero.k : e.t, fr = e.at > 0.72 ? 5 : e.at > 0.25 && e.at < 0.5 ? 4 : e.mv ? (tm / 110 + e.an | 0) % 4 : 0, s = uSprite(ty, e.team, fr), k = (e.sc || U[e.t].sc) / U[e.t].sc;
  ell(c, X + 2, Y + 1, e.rad * 1.1, e.rad * 0.5, 'rgba(25,20,5,.28)'); if (sel || e.t === 'her') ringAt(e.x, e.y, e.rad + 3, sel ? '#fff' : '#ffcf4d', sel ? 2 : 1.500); if (e.buff > 0 || (G.haste > 0 && !e.team)) ringAt(e.x, e.y, e.rad + 6, '#ff9d3c', 1.200);
  c.save(); c.translate(X, Y); c.scale(e.dir * k, k); c.drawImage(s.cv, -s.ox, -s.oy, s.w, s.h); c.restore();
  if (e.car && e.car.n > 3) circ(c, X - 6 * e.dir, Y - 15, 4, { f: '#c2205a', w: '#99683a', g: '#f4bd2f' }[e.car.k]); if (e.stun > 0) for (let i = 0; i < 3; i++) circ(c, X + Math.cos(tm / 200 + i * 2.1) * 9, Y - 34 * U[e.t].sc + Math.sin(tm / 200 + i * 2.1) * 3, 2, '#ffe27a');
  const q = e.hp / e.max, top = Y - 38 * (e.sc || U[e.t].sc); if (sel || q < 0.999 || e.boss) bar(X, top, e.boss ? 80 : 16 + e.rad, q, e.team ? '#ff6b57' : '#7ee065'); if (e.boss) { c.font = '900 14px Cinzel,serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#21110b'; c.strokeText(e.boss, X, top - 6); c.fillStyle = '#fff'; c.fillText(e.boss, X, top - 6); }
}
function drawFx(f) {
  const c = cx, k = f.t / f.d, X = ix(f.x, f.y), Y = iy(f.x, f.y); c.globalAlpha = 1 - k;
  if (f.k === 'ring') ringAt(f.x, f.y, f.r * (0.3 + k * 0.7), f.c, 4); if (f.k === 'quake') { ringAt(f.x, f.y, f.r * k, '#fff', 6); ringAt(f.x, f.y, f.r * k * 0.7, '#e08a2c', 4); }
  if (f.k === 'dust') for (let i = 0; i < 8; i++) { const a = i * 0.8; circ(c, X + Math.cos(a) * f.r * k, Y + Math.sin(a) * f.r * k * 0.5 - k * 14, f.r * 0.28 * (1 - k * 0.5), i % 2 ? '#d8c3a0' : '#b99c74'); }
  if (f.k === 'splash') for (let i = 0; i < 7; i++) circ(c, X + Math.cos(i * 0.9) * f.r * k, Y + Math.sin(i * 0.9) * f.r * k * 0.5 - Math.sin(k * 3) * 14, 4, '#8fe6ea');
  if (f.k === 'wave') { for (let i = 0; i < 3; i++) ringAt(f.x, f.y, f.r * Math.max(0.05, k * 1.2 - i * 0.14), i ? '#58d3dc' : '#fff', 12 - i * 3); }
  if (f.k === 'bolt') { c.beginPath(); c.moveTo(X, Y); let x = X; for (let y = 1; y < 12; y++) { x += (Math.sin(y * 7 + f.x) * 16); c.lineTo(y === 11 ? X : x, Y - y * 38); } c.lineWidth = 9; c.strokeStyle = '#ffe27a'; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); circ(c, X, Y, 26 * (1 - k), '#fff6d0'); }
  if (f.k === 'arr') { c.globalAlpha = 1; const h = (1 - k) * 190; line(c, X + h * 0.2, Y - h, X + h * 0.2 + 4, Y - h - 18, 2.200, '#ffcf4d'); } if (f.k === 'met') { c.globalAlpha = 1; const h = (1 - k) * 260; line(c, X + h * 0.5, Y - h, X + h * 0.5 + 26, Y - h - 52, 9, 'rgba(255,140,40,.6)'); circ(c, X + h * 0.5, Y - h, 9, '#5b3a2c'); circ(c, X + h * 0.5 - 2, Y - h + 2, 5, '#ffcf4d'); }
  c.globalAlpha = 1;
}
function drawMini(pings) {
  const c = mx, s = mscale(), w = mini.width, h = mini.height; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#21110b'; c.fillRect(0, 0, w, h); c.drawImage(miniBase, 0, 0); c.setTransform(s * K, s * K / 2, -s * K, s * K / 2, w / 2, h / 2 - s * WORLD * K / 2);
  c.fillStyle = '#f4bd2f'; for (const o of G.res) if (o.t === 'g' && G.seen[o.ty * W + o.tx]) c.fillRect(o.tx * T, o.ty * T, 64, 64); c.fillStyle = 'rgba(30,70,30,.5)'; for (const o of G.res) if (o.t === 'w') c.fillRect(o.tx * T, o.ty * T, T, T); c.drawImage(fogC, 0, 0, WORLD, WORLD);
  for (const e of G.ents) { if (e.team && !(e.k === 'b' ? G.seen[ti(e.x, e.y)] : G.vis[ti(e.x, e.y)])) continue; c.fillStyle = e.team ? '#ff4a3d' : e.t === 'her' ? '#ffcf4d' : '#fff'; const r = e.k === 'b' ? e.s * 18 : e.t === 'her' || e.boss ? 40 : 22; c.fillRect(e.x - r, e.y - r, r * 2, r * 2); }
  c.setTransform(1, 0, 0, 1, 0, 0); const f = (x, y) => [w / 2 + x * s, h / 2 - s * WORLD * K / 2 + y * s], a = f(cam.x - VW / 2 / cam.z, cam.y - VH / 2 / cam.z); c.strokeStyle = '#fff'; c.lineWidth = DPR; c.strokeRect(a[0], a[1], VW / cam.z * s, VH / cam.z * s);
  for (const p of pings) { const q = f(ix(p.x, p.y), iy(p.x, p.y)); c.beginPath(); c.arc(q[0], q[1], (4 + (p.t * 14) % 14) * DPR, 0, 7); c.strokeStyle = '#ff4a3d'; c.lineWidth = 2 * DPR; c.stroke(); }
}
