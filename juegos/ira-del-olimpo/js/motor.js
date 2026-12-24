// Motor: mapa, rutas, unidades, combate, economía e IA rival. No toca la interfaz salvo por FX.
const W = 72, N = W * W, WORLD = W * T;
let G = null;                       // partida en curso
const FX = { say() {}, snd() {}, ping() {}, end() {}, level() {} }; // la interfaz sustituye estas funciones
const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rngOf = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const ti = (x, y) => (y / T | 0) * W + (x / T | 0);
const inMap = (a, b) => a >= 0 && b >= 0 && a < W && b < W;
const free = (x, y) => x > 0 && y > 0 && x < WORLD && y < WORLD && !G.block[ti(x, y)];

function newGame(m, idx, S) {
  const dif = DIFF[S.dif] || DIFF[0], up = id => S.up[id] || 0, god = S.god;
  G = { m, idx, dif, t: 0, ents: [], res: [], proj: [], fx: [], zones: [], block: new Uint8Array(N), occ: new Array(N).fill(null), hgt: new Float32Array(N), seen: new Uint8Array(N), vis: new Uint8Array(N), nid: 1, over: 0, wave: 0, st: { kills: 0, lost: 0, got: 0, heroFell: 0 }, tm: 0, fogT: 0, sel: [], quest: 0, hist: {} };
  const team = () => ({ res: { f: 300, w: 300, g: 160, v: 0 }, age: 0, pop: 0, cap: 0, max: 80, tech: {}, minor: [], pw: [], cds: {}, bon: { gf: 1, gw: 1, gg: 1, gv: 1, atk: 1, hp: 1, inf: 1, infhp: 1, arq: 1, cabhp: 1, cabsp: 1, vsp: 1, bhp: 1, build: 1, myth: 1, tcost: 1, pcd: 1, tower: 1 } });
  const a = team(), e = team(); G.tm = [a, e];
  const b = a.bon; a.god = god; a.pw = [GODS[god].pw];
  b.gf = b.gw = b.gg = 1 + up('gat') * 0.05; b.gv = 1 + up('fav') * 0.1; b.build = 1 + up('bui') * 0.15; b.atk = 1 + up('atk') * 0.05; b.hp = 1 + up('hp') * 0.06; b.arq = b.tower = 1 + up('rng') * 0.06; b.pcd = 1 - up('pcd') * 0.06; b.myth = 1 + up('myt') * 0.06;
  a.res.f += up('ini') * 50; a.res.w += up('ini') * 50; a.res.g += up('ini') * 50; a.res.v += 10 + up('fav') * 5; a.max += up('pop') * 5; a.xcap = up('pop') * 5;
  if (god === 'zeus') { b.gv *= 1.25; b.inf *= 1.12; } if (god === 'posei') { b.cabhp *= 1.2; b.bhp *= 1.25; } if (god === 'hades') b.arq *= 1.15;
  e.god = ['zeus', 'posei', 'hades'][(idx + 1) % 3]; if (m.wave && m.wave.dead) e.god = 'hades'; if (m.boss2) e.god = 'zeus';
  e.bon.atk = 0.9 + dif.e * 0.1; e.bon.hp = 0.85 + dif.e * 0.15; const mul = (m.ai ? m.ai.mul : 1) * dif.e; e.bon.gf = e.bon.gw = e.bon.gg = e.bon.gv = mul;
  genMap(m);
  const [px, py] = G.home, ago = addB('ago', px - 2, py - 2, 0, 1), n = 5 + up('vil');
  G.ago = ago; fog();
  for (let i = 0; i < n; i++) { const v = addU('vil', ago.x + 78 + (i % 3) * 18, ago.y - 40 + (i / 3 | 0) * 22, 0); autoWork(v, i < 3 ? 'f' : 'w'); }
  const H = HEROES[S.hero]; G.hero = { k: S.hero, lv: 1, xp: 0, pts: 1 + up('hsk'), sk: [0, 0, 0, 0], cd: [0, 0], dead: 0, hp: H.hp * (1 + up('hhp') * 0.12), atk: H.atk * (1 + up('hat') * 0.12), H };
  spawnHero();
  if (m.ai) {
    const [ex, ey] = G.foe, w = m.ai; G.foeAgo = addB('ago', ex - 2, ey - 2, 1, 1);
    for (let i = 0; i < 5; i++) addU('vil', G.foeAgo.x - 80 - (i % 3) * 18, G.foeAgo.y + 20 + (i / 3 | 0) * 22, 1);
    for (let i = 0; i < 2 + idx; i++) addU('hop', G.foeAgo.x - 100 + i * 14, G.foeAgo.y + 90, 1);
    for (let i = 0; i < w.tor; i++) { const an = Math.PI * (0.55 + (i % 5) * 0.115) + (i > 4 ? 0.1 : 0), r = i > 4 ? 6 : 9; placeNear('tor', ex + Math.round(Math.cos(an) * r), ey + Math.round(Math.sin(an) * r), 1, 1, 1); }
    G.ai = { next: 0, atk: w.first / Math.sqrt(dif.e), n: 0, alarm: 0, rally: null };
  }
  if (m.wave) G.nextWave = m.wave.first;
  if (m.boss) { const p = G.foe, z = addU(m.boss.t, p[0] * T, p[1] * T, 1); boss(z, m.boss); for (let i = 0; i < m.boss.guard; i++) { const q = i * Math.PI * 2 / m.boss.guard; addU(i % 3 ? 'esq' : 'min', z.x + Math.cos(q) * 90, z.y + Math.sin(q) * 90, 1); } }
  G.ents.filter(u => u.team === 1 && u.t === 'vil').forEach((v, i) => autoWork(v, 'fwfwg'[i]));
  recount(); fog(); return G;
}
function boss(z, d) { z.boss = d.n; z.max = z.hp = z.max * d.hp * (0.7 + 0.3 * G.dif.e); z.sc = d.sc; z.rad = 26; G.boss = z; }

/* ---------- mapa ---------- */
function genMap(m) {
  const r = rngOf(m.seed || (Math.random() * 1e9 | 0)), ph = [r() * 9, r() * 9, r() * 9, r() * 9]; G.rnd = r;
  const home = G.home = [15, 57], foe = G.foe = [57, 15], ds = (x, y, p) => hyp(x - p[0], y - p[1]);
  const lakes = []; for (let i = 0, g = 0; i < m.lakes && g < 200; g++) { const x = 14 + r() * 44, y = 14 + r() * 44, s = 3 + r() * 3.5; if (ds(x, y, home) > 17 && ds(x, y, foe) > 17) { lakes.push([x, y, s]); i++; } }
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const e = Math.min(x, y, W - 1 - x, W - 1 - y), a = Math.atan2(y - 36, x - 36);
    const c = Math.max(0, 44 - hyp(x - 36, y - 36)); let h = Math.min(e, c * 1.1) - 3.4 - Math.sin(a * 5 + ph[0]) * 1.1 - Math.sin(a * 11 + ph[1]) * 0.7;
    for (const l of lakes) h = Math.min(h, (ds(x, y, l) - l[2] - Math.sin(a * 9 + ph[2]) * 0.5) * 1.1);
    G.hgt[y * W + x] = h; if (h < 0.15) G.block[y * W + x] = 1;
  }
  const put = (k, x, y, s, amt) => { x |= 0; y |= 0; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (!inMap(x + i, y + j) || G.block[(y + j) * W + x + i] || G.hgt[(y + j) * W + x + i] < 0.9) return 0; const o = { id: G.nid++, k: 'r', t: k, x: (x + s / 2) * T, y: (y + s / 2) * T, tx: x, ty: y, s, amt, v: k === 'w' ? r() * 4 | 0 : 0, n: 0 }; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { G.block[(y + j) * W + x + i] = 2; G.occ[(y + j) * W + x + i] = o; } G.res.push(o); return 1; };
  const clump = (k, cx, cy, n, sp, amt, clear) => { for (let g = 0, c = 0; c < n && g < n * 8; g++) { const x = cx + (r() + r() - 1) * sp, y = cy + (r() + r() - 1) * sp; if (clear && (ds(x, y, home) < clear || ds(x, y, foe) < clear)) continue; if (put(k, x, y, 1, amt)) c++; } };
  for (const [p, s] of [[home, 1], [foe, -1]]) { // s orienta la base hacia el centro
    const at = (a, d) => [p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d * s]; let q;
    q = at(0.1, 7); if (s < 0) q = [p[0] - 7, p[1] + 1]; clump('f', q[0], q[1], 7, 2, 260);
    put('g', p[0] - 1, p[1] - 8 * s - (s < 0 ? 0 : 1), 2, 3500); clump('w', p[0] - 7 * s, p[1] - 5 * s, 18, 3.5, 160); clump('w', p[0] + 6 * s, p[1] + 7 * s, 18, 3.2, 160); clump('w', p[0] + 9 * s, p[1] - 8 * s, 14, 3, 160);
  }
  const golds = 3 + (m.gold || 0); for (let i = 0, g = 0; i < golds && g < 300; g++) { const x = 12 + r() * 48, y = 12 + r() * 48; if (ds(x, y, home) > 14 && ds(x, y, foe) > 14 && put('g', x, y, 2, 3500)) i++; }
  for (let i = 0; i < 4; i++) clump('f', 14 + r() * 44, 14 + r() * 44, 6, 2, 260, 14);
  for (let i = 0; i < m.forest; i++) clump('w', 6 + r() * 60, 6 + r() * 60, 12 + r() * 16 | 0, 3 + r() * 3, 160, 13);
  // abre un camino si la isla quedó partida
  const f = flow('conn', [foe[1] * W + foe[0]]);
  if (f[home[1] * W + home[0]] > 1e8) for (let i = 0; i <= 200; i++) { const k = i / 200, cx = home[0] + (foe[0] - home[0]) * k + Math.sin(k * 6) * 3, cy = home[1] + (foe[1] - home[1]) * k + Math.sin(k * 6) * 3; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const q = (cy + y | 0) * W + (cx + x | 0), o = G.occ[q]; if (o) dropRes(o); if (G.block[q] === 1) { G.block[q] = 0; G.hgt[q] = 1.2; } } }
  flows.clear();
}
function dropRes(o) { for (let j = 0; j < o.s; j++) for (let i = 0; i < o.s; i++) { const q = (o.ty + j) * W + o.tx + i; G.block[q] = 0; G.occ[q] = null; } o.amt = 0; o.dead = 1; G.res.splice(G.res.indexOf(o), 1); flows.clear(); }

/* ---------- rutas: campo de distancias por destino, compartido entre unidades ---------- */
const flows = new Map(), INF = 1e9, DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
const Q = new Int32Array(N + 1), inQ = new Uint8Array(N);
function flow(key, seeds) {
  let f = flows.get(key); if (f) return f;
  f = new Int32Array(N).fill(INF); let h = 0, t = 0; inQ.fill(0); const bl = G.block;
  for (const s of seeds) if (s >= 0 && s < N) { f[s] = 0; Q[t++] = s; inQ[s] = 1; }
  while (h !== t) {
    const c = Q[h]; h = (h + 1) % (N + 1); inQ[c] = 0; const x = c % W, y = c / W | 0, b = f[c];
    for (let i = 0; i < 8; i++) {
      const a = x + DX[i], z = y + DY[i]; if (a < 0 || z < 0 || a >= W || z >= W) continue; const q = z * W + a; if (bl[q]) continue;
      if (i > 3 && (bl[y * W + a] || bl[z * W + x])) continue;
      const v = b + (i > 3 ? 14 : 10); if (v < f[q]) { f[q] = v; if (!inQ[q]) { inQ[q] = 1; Q[t] = q; t = (t + 1) % (N + 1); } }
    }
  }
  if (flows.size > 160) flows.delete(flows.keys().next().value); flows.set(key, f); return f;
}
const tilesOf = e => { const o = []; for (let j = 0; j < e.s; j++) for (let i = 0; i < e.s; i++) o.push((e.ty + j) * W + e.tx + i); return o; };
const fieldTo = e => e.k === 'u' ? flow('p' + ti(e.x, e.y), [ti(e.x, e.y)]) : flow('e' + e.id, tilesOf(e));
function los(x0, y0, x1, y1, tgt) {
  const d = hyp(x1 - x0, y1 - y0), n = Math.ceil(d / 14), nx = -(y1 - y0) / (d || 1) * 7, ny = (x1 - x0) / (d || 1) * 7;
  for (let i = 1; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (let s = -1; s < 2; s += 2) { const a = x + nx * s, b = y + ny * s; if (a < 0 || b < 0 || a >= WORLD || b >= WORLD) return false; const q = ti(a, b); if (G.block[q]) { if (tgt && G.occ[q] === tgt) continue; return false; } } } return true;
}
const speed = u => { const t = G.tm[u.team], b = t.bon; let s = u.sp; if (u.t === 'vil') s *= b.vsp; else s *= 1 + (t.tech.ts || 0) * 0.08; if (u.t === 'cab') s *= b.cabsp; if (G.haste > 0 && u.team === 0) s *= 1.4; return s; };
function step(u, ax, ay, dt) {
  const dx = ax - u.x, dy = ay - u.y, l = hyp(dx, dy) || 1, s = Math.min(l, speed(u) * dt), nx = u.x + dx / l * s, ny = u.y + dy / l * s; u.mv = 1; face(u, ax, ay);
  if (free(nx, ny)) { u.x = nx; u.y = ny; } else if (free(nx, u.y)) u.x = nx; else if (free(u.x, ny)) u.y = ny; else u.nf = 1;
}
const face = (u, x, y) => { const d = (x - u.x) - (y - u.y); if (Math.abs(d) > 3) u.dir = d < 0 ? -1 : 1; };
// Avanza hacia (x,y). Devuelve 1 al llegar y -1 si no hay camino.
function go(u, x, y, dt, stop, tgt, fld) {
  const d = tgt ? distE(u, tgt) : hyp(x - u.x, y - u.y); if (d <= stop) return 1;
  if ((u.lt -= dt) <= 0) { u.lt = 0.25 + Math.random() * 0.1; u.los = u.nf <= 0 && los(u.x, u.y, x, y, tgt); if (hyp(u.x - u.sx, u.y - u.sy) < 3) { u.stk = (u.stk || 0) + 1; if (u.stk > 2) u.nf = 1; } else u.stk = 0; u.sx = u.x; u.sy = u.y; }
  u.nf -= dt; if (u.los && u.nf <= 0) { step(u, x, y, dt); return 0; }
  const f = fld || (tgt ? fieldTo(tgt) : flow('p' + ti(x, y), [ti(x, y)])), c = ti(u.x, u.y), cx = c % W, cy = c / W | 0; let best = f[c], bi = -1;
  for (let i = 0; i < 8; i++) { const a = cx + DX[i], z = cy + DY[i]; if (!inMap(a, z)) continue; const q = z * W + a; if (G.block[q] || (i > 3 && (G.block[cy * W + a] || G.block[z * W + cx]))) continue; if (f[q] < best) { best = f[q]; bi = q; } }
  if (bi < 0) { if (f[c] >= INF) return -1; step(u, x, y, dt); return u.stk > 5 ? -1 : 0; }
  step(u, (bi % W + 0.5) * T, ((bi / W | 0) + 0.5) * T, dt); return 0;
}
function distE(u, e) { // de borde a borde
  if (e.k === 'u') return hyp(u.x - e.x, u.y - e.y) - e.rad - (u.rad || 0);
  const h = e.s * T / 2; return hyp(Math.max(0, Math.abs(u.x - e.x) - h), Math.max(0, Math.abs(u.y - e.y) - h)) - (u.rad || 0);
}

/* ---------- entidades ---------- */
function addU(t, x, y, team) {
  const d = U[t], b = G.tm[team].bon; let hp = d.hp * b.hp; if (d.cls === 'inf') hp *= b.infhp; if (t === 'cab') hp *= b.cabhp; if (d.cls === 'mito') hp *= b.myth * (1 + (G.tm[team].tech.tm || 0) * 0.15);
  const p = nearFree(x, y), u = { id: G.nid++, k: 'u', t, team, x: p[0], y: p[1], hp, max: hp, sp: d.sp, rad: d.rad, cls: d.cls, rng: d.rng, shot: d.shot, splash: d.splash, cd: 0, at: 0, dir: team ? -1 : 1, o: { k: 'idle', x: p[0], y: p[1] }, lt: 0, nf: 0, sx: 0, sy: 0, ac: Math.random() * 0.4, an: Math.random() * 4, stun: 0 };
  G.ents.push(u); return u;
}
function nearFree(x, y) {
  x = clamp(x, 20, WORLD - 20); y = clamp(y, 20, WORLD - 20); if (free(x, y)) return [x, y]; const a = x / T | 0, b = y / T | 0;
  for (let r = 1; r < 24; r++) { let bd = 1e9, bp; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && inMap(a + i, b + j) && !G.block[(b + j) * W + a + i]) { const px = (a + i + 0.5) * T, py = (b + j + 0.5) * T, d = hyp(px - x, py - y); if (d < bd) { bd = d; bp = [px, py]; } } if (bp) return bp; } return [x, y];
}
function addB(t, tx, ty, team, done) {
  const d = B[t], hp = d.hp * G.tm[team].bon.bhp, b = { id: G.nid++, k: 'b', t, team, tx, ty, s: d.s, x: (tx + d.s / 2) * T, y: (ty + d.s / 2) * T, max: hp, hp: done ? hp : hp * 0.1, pr: done ? 1 : 0, q: [], rad: 0, cd: 0, rally: null, n: 0 };
  for (const q of tilesOf(b)) { const o = G.occ[q]; if (o && o.k === 'r') dropRes(o); G.occ[q] = b; if (!d.flat) G.block[q] = 3; }
  G.ents.push(b); flows.clear(); if (!d.flat) for (const u of G.ents) if (u.k === 'u' && !free(u.x, u.y)) { const p = nearFree(u.x, u.y); u.x = p[0]; u.y = p[1]; }
  if (done) recount(); return b;
}
function canPlace(t, tx, ty, team) {
  const s = B[t].s; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { if (!inMap(tx + i, ty + j)) return false; const q = (ty + j) * W + tx + i; if (G.block[q] || G.occ[q] || G.hgt[q] < 0.6 || (team === 0 && !G.seen[q])) return false; } return true;
}
function placeNear(t, tx, ty, team, rad, done, gap = 0) {
  const s = B[t].s; for (let r = 0; r < rad + 10; r++) for (let k = 0; k < 14; k++) {
    const a = Math.random() * 6.283, x = Math.round(tx + Math.cos(a) * r - s / 2), y = Math.round(ty + Math.sin(a) * r - s / 2); if (!canPlace(t, x, y, team)) continue; let ok = 1;
    if (gap) for (let j = -1; j <= s && ok; j++) for (let i = -1; i <= s; i++) { const q = (y + j) * W + x + i; if (G.occ[q] || G.block[q]) { ok = 0; break; } } if (ok) return addB(t, x, y, team, done);
  } return null;
}
const can = (team, c) => { for (const k in c) if (G.tm[team].res[k] < c[k]) return false; return true; };
const pay = (team, c, s = 1) => { for (const k in c) G.tm[team].res[k] -= c[k] * s; };
function recount() { for (const t of G.tm) { t.pop = 0; t.cap = t.xcap || 0; } for (const e of G.ents) { if (e.k === 'u') G.tm[e.team].pop += U[e.t].pop; else { if (e.pr >= 1) G.tm[e.team].cap += B[e.t].cap || 0; for (const q of e.q) if (q.k === 'u') G.tm[e.team].pop += U[q.t].pop; } } for (const t of G.tm) t.cap = Math.min(t.cap, t.max); }
const count = (team, t) => { let n = 0; for (const e of G.ents) if (e.team === team && e.t === t && (e.k === 'u' || e.pr >= 1)) n++; return n; };
const mythOf = team => GODS[G.tm[team].god].m;
const unitsOf = b => (B[b.t].units || []).map(u => u === '@m' ? mythOf(b.team) : u);
function techCost(id, team) { const lv = G.tm[team].tech[id] || 0, c = {}; for (const k in TECH[id].c) c[k] = Math.round(TECH[id].c[k] * (1 + lv * 0.9) * G.tm[team].bon.tcost); return c; }
const busy = (team, k, t) => G.ents.some(e => e.k === 'b' && e.team === team && e.q.some(q => q.k === k && (!t || q.t === t)));
// Cola de producción. Devuelve un texto si no se puede.
function enqueue(b, k, t, god) {
  const tm = G.tm[b.team]; let c, time;
  if (b.pr < 1) return 'Aún en construcción'; if (b.q.length >= 6) return 'Cola llena';
  if (k === 'u') { const d = U[t]; if ((d.age || 0) > tm.age) return 'Necesitas la era ' + AGES[d.age]; if (tm.pop + d.pop > tm.cap) return tm.cap >= tm.max ? 'Población máxima' : 'Construye más casas'; c = d.c; time = d.time; }
  if (k === 't') { const d = TECH[t], lv = tm.tech[t] || 0; if (lv >= d.max) return 'Nivel máximo'; if (lv > tm.age) return 'Necesitas la era ' + AGES[lv]; if (busy(b.team, 't', t)) return 'Ya se está investigando'; c = techCost(t, b.team); time = d.time; }
  if (k === 'a') { const d = AGE_UP[tm.age]; if (!d) return 'Era máxima'; if (!count(b.team, d.req)) return 'Necesitas: ' + B[d.req].n; if (busy(b.team, 'a')) return 'Ya estás avanzando'; c = d.c; time = d.time; }
  for (const r in c) if (tm.res[r] < c[r]) return 'Falta ' + RES[r].toLowerCase() + ': ' + Math.ceil(c[r] - tm.res[r]);
  pay(b.team, c); b.q.push({ k, t, god, c, left: time, tot: time }); recount(); return '';
}
function applyMinor(tm, g) {
  const b = tm.bon; tm.minor.push(g.id); tm.pw.push(g.pw);
  if (g.id === 'atenea') { b.infhp *= 1.18; for (const u of G.ents) if (u.team === 0 && u.cls === 'inf') { u.max *= 1.18; u.hp *= 1.18; } }
  if (g.id === 'hermes') { b.cabsp *= 1.15; b.vsp *= 1.15; } if (g.id === 'apolo') { b.arq *= 1.18; b.tower *= 1.18; } if (g.id === 'dioniso') { b.gf *= 1.12; b.gw *= 1.12; b.gg *= 1.12; b.gv *= 1.12; }
  if (g.id === 'hefesto') b.tcost *= 0.65; if (g.id === 'ares') b.atk *= 1.12;
}
function updB(b, dt) {
  const d = B[b.t], tm = G.tm[b.team]; if (b.pr < 1) return;
  if (b.q.length) {
    const q = b.q[0]; q.left -= dt * tm.bon.build * (b.team ? G.dif.e : 1);
    if (q.left <= 0) {
      b.q.shift();
      if (q.k === 'u') { const r = b.rally, a = r ? Math.atan2(r.y - b.y, r.x - b.x) : b.team ? 2.4 : -0.8, h = b.s * 16 + 14, u = addU(q.t, b.x + clamp(Math.cos(a) * h * 1.5, -h, h), b.y + clamp(Math.sin(a) * h * 1.5, -h, h), b.team); if (u.t === 'vil') { if (r && r.e && !r.e.dead) u.o = { k: 'gat', e: r.e, r: r.e.t }; else if (r) order([u], 'move', r.x, r.y); else autoWork(u); } else if (r) order([u], 'amove', r.x, r.y); if (!b.team) { FX.snd('ready'); G.hist[q.t] = (G.hist[q.t] || 0) + 1; } }
      if (q.k === 't') { tm.tech[q.t] = (tm.tech[q.t] || 0) + 1; if (q.t === 'tm') for (const u of G.ents) if (u.team === b.team && u.cls === 'mito') { u.max *= 1.13; u.hp *= 1.13; } if (!b.team) { FX.say(TECH[q.t].n + ' mejorado: ' + TECH[q.t].d); FX.snd('tech'); } }
      if (q.k === 'a') { tm.age++; if (!b.team) { applyMinor(tm, q.god); FX.say('¡Era ' + AGES[tm.age] + '! ' + q.god.n + ' te concede ' + PW[q.god.pw].n, 1); FX.snd('age'); } else FX.say('El enemigo ha llegado a la era ' + AGES[tm.age]); }
      recount();
    }
  }
  if (d.atk) { b.cd -= dt; if (b.cd <= 0) { const t = nearest(b, d.rng, 1); if (t) { b.cd = d.cd; const n = b.t === 'ago' ? 2 : 1; for (let i = 0; i < n; i++) shoot(b, t, d.atk * tm.bon.tower * (1 + (tm.tech.tr || 0) * 0.14) * (1 + tm.age * 0.2), 'arrow', 0, 60 + i * 6); } else b.cd = 0.3; } }
}

/* ---------- combate ---------- */
const foes = (a, b) => a.team !== b.team;
function nearest(u, r, unitsOnly) {
  let best, bd = 1e9; for (const e of G.ents) { if (e.team === u.team || e.hp <= 0) continue; if (e.k === 'b' && unitsOnly) continue; if (Math.abs(e.x - u.x) > r + 80 || Math.abs(e.y - u.y) > r + 80) continue; let d = distE(u, e); if (d > r) continue; if (e.k === 'b') d += 260 - (B[e.t].atk ? 60 : 0); else if (e.t === 'vil') d += 30; if (d < bd) { bd = d; best = e; } } return best;
}
function atkOf(u) {
  const tm = G.tm[u.team], b = tm.bon, tc = tm.tech; let a = U[u.t].atk * b.atk;
  if (u.t === 'her') a = U.her.atk * G.hero.atk * (1 + (G.hero.lv - 1) * 0.12);
  else { if (u.cls === 'inf') a *= b.inf; if (u.cls === 'arq') a *= b.arq; if (u.cls === 'mito') a *= b.myth * (1 + (tc.tm || 0) * 0.15); }
  a *= 1 + (tc[u.shot ? 'tr' : 'ta'] || 0) * 0.14;
  if (u.team === 0 && G.heroU) { const h = G.heroU; if (G.hero.sk[3] && hyp(h.x - u.x, h.y - u.y) < 260) a *= 1 + G.hero.sk[3] * 0.08; if (u.buff > 0) a *= 1.1 + G.hero.sk[1] * 0.13; }
  if (u.boss) a *= 1.3; return a;
}
const rngU = u => u.shot ? u.rng * (1 + (G.tm[u.team].tech.tr || 0) * 0.05) : u.rng;
function strike(u, t) {
  const a = atkOf(u); u.at = 1; u.cd = U[u.t].cd / (u.team === 0 && G.haste > 0 ? 1.35 : 1);
  if (u.shot) shoot(u, t, a, u.shot, u.splash || 0, 18 * (U[u.t].sc || 1)); else { hurt(t, a, u); if (u.splash) for (const e of near(t.x, t.y, u.splash + (t.k === 'b' ? 0 : t.rad))) if (e !== t && foes(e, u)) hurt(e, a * 0.6, u); FX.snd('hit', u); }
}
function shoot(s, t, dmg, kind, spl, z) { G.proj.push({ x: s.x, y: s.y, z, t, tx: t.x, ty: t.y, dmg, kind, spl, s, d0: Math.max(30, hyp(t.x - s.x, t.y - s.y)), team: s.team }); FX.snd(kind === 'rock' ? 'rock' : 'arrow', s); }
const near = (x, y, r) => G.ents.filter(e => e.hp > 0 && (e.k === 'b' ? distE({ x, y }, e) : hyp(e.x - x, e.y - y) - e.rad) <= r);
function hurt(e, d, src) {
  if (e.hp <= 0 || e.dead) return; const sc = src && (src.cls || (src.k === 'b' ? 'tor' : ''));
  if (e.k === 'b') { d *= sc === 'asedio' ? 4 : sc === 'mito' ? 1.7 : sc === 'arq' || sc === 'tor' ? 0.3 : sc === 'heroe' ? 0.7 : sc ? 0.42 : 1; if (e.pr < 1) d *= 1.5; }
  else { const m = COUNTER[sc]; if (m && m[e.cls]) d *= m[e.cls]; d *= 1 - (G.tm[e.team].tech.td || 0) * 0.11; if (sc === 'tor' && e.cls === 'asedio') d *= 0.4; }
  e.hp -= d; e.hit = 0.15;
  if (e.team === 0 && src && (e.k === 'b' || e.t === 'vil')) FX.ping(e);
  if (e.team === 1 && G.ai && e.k === 'b') G.ai.alarm = { x: e.x, y: e.y, t: G.t };
  if (e.k === 'u' && src && src.k && e.o.k === 'idle' && !e.o.e && e.t !== 'vil' && src.hp > 0) e.o.e = src;
  if (e.hp <= 0) die(e, src);
}
function die(e, src) {
  e.dead = 1; const mine = e.team === 0;
  if (e.k === 'b') { for (const q of tilesOf(e)) { G.occ[q] = null; if (G.block[q] === 3) G.block[q] = 0; } flows.clear(); G.fx.push({ k: 'dust', x: e.x, y: e.y, r: e.s * 22, t: 0, d: 1.2 }); FX.snd('fall', e); if (mine) FX.say('Has perdido: ' + B[e.t].n); for (const q of e.q) pay(e.team, q.c, -1); }
  else { G.fx.push({ k: 'dead', x: e.x, y: e.y, t: 0, d: 6, c: e.t === 'esq' ? '#efe6cf' : '#8e2b1d', r: e.rad }); if (e.t === 'her') { G.hero.dead = 22 + G.hero.lv * 3; G.heroU = null; G.st.heroFell++; FX.say(G.hero.H.n + ' ha caído. Volverá en ' + G.hero.dead + ' s', 1); } }
  if (mine) { if (e.k === 'u') { G.st.lost++; if (G.tm[0].god === 'hades' && ['inf', 'arq', 'cab'].includes(e.cls) && e.t !== 'esq' && Math.random() < 0.25) addU('esq', e.x, e.y, 0); } }
  else { G.st.kills++; const xp = e.k === 'b' ? 40 : Math.max(8, U[e.t].hp / 9 * (e.boss ? 3 : 1)); if (src && src.team === 0) G.tm[0].res.v += e.cls === 'mito' ? 3 : 0.3; if (G.heroU) heroXp(xp * (hyp(G.heroU.x - e.x, G.heroU.y - e.y) < 420 ? 1 : 0.35)); }
  if (G.sel.includes(e)) G.sel = G.sel.filter(x => x !== e);
  if (G.boss === e) { G.bossDead = 1; }
  if (e === G.foeAgo && G.m.boss2 && !G.boss) { const z = addU(G.m.boss2.t, e.x, e.y, 1); boss(z, G.m.boss2); z.o = { k: 'amove', x: G.ago.x, y: G.ago.y }; FX.say('¡Cronos despierta bajo las ruinas!', 1); FX.snd('age'); }
}
function updProj(p, dt) {
  if (!p.t.dead) { p.tx = p.t.x; p.ty = p.t.y; } const dx = p.tx - p.x, dy = p.ty - p.y, d = hyp(dx, dy), s = (p.kind === 'rock' ? 260 : 430) * dt; p.dist = d;
  if (d <= s + 4) { p.dead = 1; if (p.spl) { G.fx.push({ k: p.kind === 'water' ? 'splash' : 'dust', x: p.tx, y: p.ty, r: p.spl, t: 0, d: 0.5 }); for (const e of near(p.tx, p.ty, p.spl)) if (e.team !== p.team) hurt(e, e === p.t ? p.dmg : p.dmg * 0.6, p.s); } else if (!p.t.dead) hurt(p.t, p.dmg, p.s); return; }
  p.x += dx / d * s; p.y += dy / d * s;
}

/* ---------- héroe y poderes ---------- */
function spawnHero() {
  const h = G.hero, u = addU('her', G.ago.x + 90, G.ago.y + 40, 0); u.max = U.her.hp * h.hp * (1 + (h.lv - 1) * 0.1) * (1 + h.sk[2] * 0.25); u.hp = u.max; u.sp = U.her.sp * h.H.sp; if (h.H.rng) { u.rng = h.H.rng; u.shot = h.H.shot; } u.splash = h.H.splash; G.heroU = u; h.dead = 0;
}
function heroXp(n) { const h = G.hero; if (h.lv >= 12) return; h.xp += n; while (h.xp >= h.lv * 70 && h.lv < 12) { h.xp -= h.lv * 70; h.lv++; h.pts++; const u = G.heroU; if (u) { const k = 1 + 0.1 / (1 + (h.lv - 2) * 0.1); u.max *= k; u.hp = Math.min(u.max, u.hp + u.max * 0.3); G.fx.push({ k: 'ring', x: u.x, y: u.y, r: 60, t: 0, d: 0.8, c: '#ffe27a' }); } FX.level(); } }
function learn(i) { const h = G.hero; if (h.pts < 1 || h.sk[i] >= 3) return; h.pts--; h.sk[i]++; if (i === 2 && G.heroU) { const k = (1 + h.sk[2] * 0.25) / (1 + (h.sk[2] - 1) * 0.25); G.heroU.max *= k; G.heroU.hp *= k; } }
function heroAct(i) {
  const h = G.hero, u = G.heroU; if (!u) return 'El héroe está caído'; if (!h.sk[i]) return 'Aprende antes esta habilidad'; if (h.cd[i] > 0) return 'Recargando: ' + Math.ceil(h.cd[i]) + ' s'; h.cd[i] = SKILLS[i].cd; u.at = 1;
  if (i === 0) { const r = 85 + h.sk[0] * 20; G.fx.push({ k: 'quake', x: u.x, y: u.y, r, t: 0, d: 0.7 }); for (const e of near(u.x, u.y, r)) if (e.team) { hurt(e, (45 + 45 * h.sk[0]) * h.atk * (1 + h.lv * 0.05), u); if (!e.boss) e.stun = 1.2; } FX.snd('boom', u); }
  else { G.fx.push({ k: 'ring', x: u.x, y: u.y, r: 240, t: 0, d: 0.7, c: '#ff9d3c' }); for (const e of near(u.x, u.y, 240)) if (!e.team && e.k === 'u') e.buff = 10; FX.snd('horn', u); } return '';
}
function power(id, x, y, team = 0) {
  const p = PW[id], tm = G.tm[team];
  if (!team) { if (tm.cds[id] > 0) return 'Recargando: ' + Math.ceil(tm.cds[id]) + ' s'; if (tm.res.v < p.v) return 'Falta favor: ' + Math.ceil(p.v - tm.res.v); }
  const all = near(x, y, p.r || 0), en = all.filter(e => e.team !== team), src = { team, cls: '', hp: 0 };
  if (id === 'rayo') { const t = en.sort((a, b) => (b.k === 'u') - (a.k === 'u') || b.hp - a.hp)[0]; if (!t) return 'Apunta a un enemigo'; G.fx.push({ k: 'bolt', x: t.x, y: t.y, t: 0, d: 0.5 }); hurt(t, 500, src); }
  if (id === 'ola') { G.fx.push({ k: 'wave', x, y, r: p.r, t: 0, d: 1 }); const o = G.ago; for (const e of en) { hurt(e, 130, src); if (e.k === 'u' && !e.boss && !e.dead) { const a = Math.atan2(e.y - o.y, e.x - o.x); for (let i = 0; i < 9; i++) { const nx = e.x + Math.cos(a) * 12, ny = e.y + Math.sin(a) * 12; if (free(nx, ny)) { e.x = nx; e.y = ny; } } e.stun = 1.5; } } }
  if (id === 'almas') { for (let i = 0; i < 6; i++) { const u = addU('esq', x + Math.cos(i) * 34, y + Math.sin(i) * 34, team); G.fx.push({ k: 'ring', x: u.x, y: u.y, r: 20, t: 0, d: 0.7, c: '#5dffb0' }); } }
  if (id === 'cura') { G.fx.push({ k: 'ring', x, y, r: p.r, t: 0, d: 1, c: '#8dffa8' }); for (const e of all) if (e.team === team) e.hp = Math.min(e.max, e.hp + (e.k === 'u' ? e.max * 0.6 : 250)); }
  if (id === 'viento') { G.haste = 15; for (const e of G.ents) if (!e.team && e.k === 'u') G.fx.push({ k: 'ring', x: e.x, y: e.y, r: 16, t: 0, d: 0.6, c: '#c8f4ff' }); }
  if (id === 'flechas') G.zones.push({ k: 'arrows', x, y, r: p.r, left: 5, tick: 0, dmg: 22, team, bld: 0.4 });
  if (id === 'meteoro') G.zones.push({ k: 'meteor', x, y, r: p.r, left: 4, tick: 0, dmg: 95, team, bld: 1.6 });
  if (id === 'vino') { G.fx.push({ k: 'ring', x, y, r: p.r, t: 0, d: 1.2, c: '#c65ad0' }); for (const e of en) if (e.k === 'u') e.stun = e.boss ? 3 : 8; }
  if (id === 'oro') tm.res.g += 450;
  if (!team) { tm.res.v -= p.v; tm.cds[id] = p.cd * tm.bon.pcd; G.st.pw = 1; } FX.snd(id === 'rayo' || id === 'meteoro' || id === 'ola' ? 'boom' : 'tech'); return '';
}
function updZone(z, dt) { z.left -= dt; z.tick -= dt; if (z.tick <= 0) { z.tick = 0.4; const n = z.k === 'meteor' ? 2 : 7; for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, r = Math.sqrt(Math.random()) * z.r; G.fx.push({ k: z.k === 'meteor' ? 'met' : 'arr', x: z.x + Math.cos(a) * r, y: z.y + Math.sin(a) * r, t: 0, d: 0.45, r: 40 }); } if (z.k === 'meteor') { FX.snd('boom', z); G.shake = 0.3; } for (const e of near(z.x, z.y, z.r)) if (e.team !== z.team) hurt(e, z.dmg * 0.5 * (e.k === 'b' ? z.bld : 1), null); } }

/* ---------- órdenes ---------- */
function order(us, k, x, y, e) {
  const n = us.length, side = Math.ceil(Math.sqrt(n)), gap = us.some(u => u.rad > 12) ? 36 : 25, p = nearFree(x, y), key = 'p' + ti(p[0], p[1]);
  us.slice().sort((a, b) => (a.shot ? 1 : 0) - (b.shot ? 1 : 0)).forEach((u, i) => {
    u.lt = 0; u.stk = 0; u.nf = 0; let ax = p[0] + ((i % side) - (side - 1) / 2) * gap, ay = p[1] + ((i / side | 0) - (side - 1) / 2) * gap; if (n < 2 || !free(ax, ay)) { ax = p[0]; ay = p[1]; }
    u.o = { k, x: ax, y: ay, gx: p[0], gy: p[1], e };
  });
}
const nearFreeRes = o => { for (const q of tilesOf(o)) for (let i = 0; i < 4; i++) { const a = q % W + DX[i], b = (q / W | 0) + DY[i]; if (inMap(a, b) && !G.block[b * W + a]) return true; } return false; };
function findRes(kind, u, max = 1e9) {
  let best, bd = max; const chk = (o, pen) => { const d = hyp(o.x - u.x, o.y - u.y) + pen; if (d < bd) { bd = d; best = o; } };
  if (kind !== 'v') for (const o of G.res) if (o.t === kind && (u.team || G.seen[o.ty * W + o.tx]) && hyp(o.x - u.x, o.y - u.y) < bd && nearFreeRes(o)) chk(o, 0);
  if (kind === 'f') for (const b of G.ents) if (b.t === 'gra' && b.team === u.team && b.pr >= 1 && workers(b, u) < 3) chk(b, -60);
  if (kind === 'v') for (const b of G.ents) if (b.t === 'tem' && b.team === u.team && b.pr >= 1) chk(b, 0);
  return best;
}
const workers = (b, u) => { let n = 0; for (const e of G.ents) if (e !== u && e.o && e.o.k === 'gat' && e.o.e === b) n++; return n; };
function tally(team) { const c = { f: 0, w: 0, g: 0, v: 0, b: 0, i: 0 }; for (const e of G.ents) if (e.team === team && e.t === 'vil') { if (e.o.k === 'gat') c[e.o.r]++; else if (e.o.k === 'bld') c.b++; else c.i++; } return c; }
function autoWork(u, kind) {
  if (!kind) { const c = tally(u.team); kind = c.f <= c.w * 1.2 ? 'f' : c.w <= c.g * 1.7 ? 'w' : 'g'; }
  const o = findRes(kind, u); if (!o) return false; u.o = { k: 'gat', e: o, r: kind }; u.lt = 0; if (u.car && u.car.k !== kind) u.car = null; return true;
}
const RATE = { f: 1.25, w: 1.2, g: 1.1, v: 0.13 }, TECHR = { f: 'tf', w: 'tw', g: 'tg', v: 'tv' };
function gather(u, dt) {
  const o = u.o, tm = G.tm[u.team], k = o.r, c = u.car;
  if (o.drop) { const b = o.drop; if (b.dead) { o.drop = null; return; } const g = go(u, b.x, b.y, dt, 16, b); if (g === 1) { tm.res[c.k] += c.n; if (!u.team) G.st.got += c.n; u.car = null; o.drop = null; if (o.e && !o.e.dead) return; } else if (g < 0) { u.car = null; o.drop = null; } return; }
  if (!o.e || o.e.dead) { if (c && c.n > 5) { o.drop = depot(u); if (o.drop) return; } const e = findRes(k, u); if (e) { o.e = e; u.lt = 0; } else { u.o = idle(u); if (!u.team) FX.say('Un aldeano no encuentra más ' + RES[k].toLowerCase()); } return; }
  const e = o.e, farm = e.t === 'gra';
  if (farm && !o.in) { if (workers(e, u) >= 3) { o.e = null; const q = findRes('f', u); if (q) o.e = q; else u.o = idle(u); return; } o.fx = e.x + (Math.random() - 0.5) * 66; o.fy = e.y + (Math.random() - 0.5) * 66; o.in = 1; }
  if (!farm) o.in = 0;
  const g = farm ? go(u, o.fx, o.fy, dt, 8) : go(u, e.x, e.y, dt, 14, e);
  if (g < 0) { o.bad = (o.bad || 0) + 1; o.e = null; if (o.bad > 3) u.o = idle(u); return; } if (!g) return;
  face(u, e.x, e.y); if (u.at <= 0) { u.at = 1; if (k === 'w') FX.snd('chop', u); if (k === 'g') FX.snd('mine', u); }
  const n = RATE[k] * tm.bon['g' + k] * (1 + (tm.tech[TECHR[k]] || 0) * (k === 'v' ? 0.3 : 0.2)) * dt;
  if (k === 'v') { tm.res.v += n; return; } if (farm) { tm.res.f += n * 0.72; if (!u.team) G.st.got += n * 0.72; return; }
  u.car = c && c.k === k ? c : { k, n: 0 }; const a = Math.min(n, e.amt); u.car.n += a; e.amt -= a; if (e.amt <= 0) dropRes(e); if (u.car.n >= 14) { o.drop = depot(u); u.lt = 0; if (!o.drop) u.o = idle(u); }
}
const depot = u => { let b, d = 1e9; for (const e of G.ents) if (e.k === 'b' && e.team === u.team && B[e.t].drop && e.pr >= 1) { const z = hyp(e.x - u.x, e.y - u.y) - e.s * 16; if (z < d) { d = z; b = e; } } return b; };
const idle = u => ({ k: 'idle', x: u.x, y: u.y });
function build(u, dt) {
  const b = u.o.e; if (b.dead) { u.o = idle(u); return; }
  if (b.pr >= 1 && b.hp >= b.max) {
    let nb, d = 420; for (const e of G.ents) if (e.k === 'b' && e.team === u.team && e.pr < 1) { const z = hyp(e.x - u.x, e.y - u.y); if (z < d) { d = z; nb = e; } } if (nb) { u.o = { k: 'bld', e: nb }; return; }
    if (b.t === 'gra' && workers(b, u) < 3) u.o = { k: 'gat', e: b, r: 'f' }; else if (b.t === 'tem' && workers(b, u) < 3) u.o = { k: 'gat', e: b, r: 'v' }; else if (b.t === 'alm') { let o, z = 1e9; for (const r of G.res) { const q = hyp(r.x - u.x, r.y - u.y); if (q < z && nearFreeRes(r)) { z = q; o = r; } } if (o && z < 260) u.o = { k: 'gat', e: o, r: o.t }; else autoWork(u); } else autoWork(u) || (u.o = idle(u)); return;
  }
  const g = B[b.t].flat ? go(u, b.x, b.y, dt, 40) : go(u, b.x, b.y, dt, 16, b); if (g < 0) { u.o = idle(u); return; } if (!g) return;
  face(u, b.x, b.y); if (u.at <= 0) { u.at = 1; FX.snd('build', u); }
  const r = dt / B[b.t].time * G.tm[u.team].bon.build * 0.75; if (b.pr < 1) { b.pr += r; b.hp = Math.min(b.max, b.hp + b.max * 0.9 * r); if (b.pr >= 1) { b.pr = 1; recount(); if (!b.team) { FX.say(B[b.t].n + ' en pie'); FX.snd('ready'); } } } else { b.hp = Math.min(b.max, b.hp + b.max * r * 0.6); }
}
function updU(u, dt) {
  u.cd -= dt; u.at = Math.max(0, u.at - dt * 2.600); u.hit = Math.max(0, (u.hit || 0) - dt); if (u.buff > 0) u.buff -= dt; u.mv = 0;
  if (u.stun > 0) { u.stun -= dt; return; } const o = u.o; if (u.t === 'her' && G.hero.sk[2]) u.hp = Math.min(u.max, u.hp + u.max * 0.006 * G.hero.sk[2] * dt);
  if (o.k === 'gat') gather(u, dt); else if (o.k === 'bld') build(u, dt);
  else if (o.k === 'atk') { if (!o.e || o.e.dead) { u.o = idle(u); return; } fight(u, o.e, dt); }
  else if (o.k === 'move') { if (travel(u, dt)) u.o = idle(u); }
  else { // idle y avance atacando
    if (o.e && (o.e.dead || !foes(o.e, u) || (o.k === 'idle' && hyp(u.x - o.x, u.y - o.y) > 380))) o.e = null;
    if ((u.ac -= dt) <= 0 && u.t !== 'vil') { u.ac = 0.4 + Math.random() * 0.15; if (!o.e || o.e.k === 'b' || u.stk > 2) { const n = nearest(u, Math.max(210, rngU(u) + 40), o.k === 'idle' && u.team === 0); if (n) o.e = n; } }
    if (o.e) fight(u, o.e, dt); else if (o.k === 'amove') { if (travel(u, dt)) u.o = idle(u); } else if (hyp(u.x - o.x, u.y - o.y) > 60 && u.t !== 'vil' && go(u, o.x, o.y, dt, 20) < 0) { o.x = u.x; o.y = u.y; }
  }
}
function travel(u, dt) { const o = u.o, dl = hyp(o.x - u.x, o.y - u.y); if (dl < 6 || (u.stk > 3 && dl < 90)) return 1; return go(u, o.x, o.y, dt, 5, null, hyp(o.gx - u.x, o.gy - u.y) > 90 ? flow('p' + ti(o.gx, o.gy), [ti(o.gx, o.gy)]) : null); }
function fight(u, t, dt) { const r = rngU(u); if (distE(u, t) <= r) { face(u, t.x, t.y); if (u.cd <= 0) strike(u, t); return; } if (go(u, t.x, t.y, dt, r * 0.95, t) < 0) { u.o.e = null; if (u.o.k === 'atk') u.o = idle(u); u.ac = 1; } }
function separate() {
  const cell = 48, w = Math.ceil(WORLD / cell), m = new Map(); for (const u of G.ents) if (u.k === 'u') { const q = (u.y / cell | 0) * w + (u.x / cell | 0); let l = m.get(q); l ? l.push(u) : m.set(q, [u]); }
  const pair = (a, b) => { const work = e => e.o.k === 'gat' && !e.mv; if (a.o.k === 'gat' && b.o.k === 'gat') return; const r = a.rad + b.rad, dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy); if (d >= r) return; const nx = d ? dx / d : Math.random() - 0.5, ny = d ? dy / d : Math.random() - 0.5, p = (r - d) * 0.35, fa = work(a) ? 0.1 : b.rad / r * 2, fb = work(b) ? 0.1 : a.rad / r * 2; if (free(a.x - nx * p * fa, a.y - ny * p * fa)) { a.x -= nx * p * fa; a.y -= ny * p * fa; } if (free(b.x + nx * p * fb, b.y + ny * p * fb)) { b.x += nx * p * fb; b.y += ny * p * fb; } };
  for (const [q, l] of m) { for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) pair(l[i], l[j]); for (const n of [1, w - 1, w, w + 1]) { const o = m.get(q + n); if (o) for (const a of l) for (const b of o) pair(a, b); } }
}

/* ---------- niebla ---------- */
function fog() { G.vis.fill(0); for (const e of G.ents) { if (e.team) continue; const r = e.k === 'b' ? (e.pr < 1 ? 4 : e.t === 'tor' ? 11 : 9) : e.t === 'her' ? 10 : 8, cx = e.x / T, cy = e.y / T; for (let y = Math.max(0, cy - r | 0); y < Math.min(W, cy + r); y++) for (let x = Math.max(0, cx - r | 0); x < Math.min(W, cx + r); x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 < r * r) { G.vis[y * W + x] = 1; G.seen[y * W + x] = 1; } } }

/* ---------- rival ---------- */
function ai() {
  const A = G.ai, c = G.m.ai, t = G.tm[1], my = G.ents.filter(e => e.team === 1 && !e.dead), ago = G.foeAgo; if (ago.dead) { my.forEach(u => { if (u.k === 'u' && u.o.k === 'idle' && u.t !== 'vil') u.o = { k: 'amove', x: G.ago.x, y: G.ago.y, gx: G.ago.x + 100, gy: G.ago.y - 90 }; }); return; }
  const vil = my.filter(e => e.t === 'vil'), mil = my.filter(e => e.k === 'u' && e.t !== 'vil'), n = k => my.filter(e => e.t === k).length, bl = my.filter(e => e.k === 'b' && e.pr >= 1);
  if (vil.length < c.v && !ago.q.length && G.t > 4) enqueue(ago, 'u', 'vil');
  const cnt = tally(1); for (const v of vil) if (v.o.k === 'idle') autoWork(v, n('tem') && cnt.v < 2 && t.age ? 'v' : cnt.f < 3 || cnt.f <= cnt.w ? 'f' : cnt.w <= cnt.g ? 'w' : 'g') || autoWork(v, 'w') || autoWork(v, 'g');
  if (cnt.f > cnt.g + 4) { const v = vil.find(q => q.o.k === 'gat' && q.o.r === 'f'); if (v) autoWork(v, 'g'); }
  const unf = my.find(e => e.k === 'b' && e.pr < 1); if (unf && !cnt.b) vil.slice(0, 2).forEach(v => v.o = { k: 'bld', e: unf });
  if (!unf) {
    const want = [[t.cap - t.pop < 5 && t.cap < t.max, 'cas'], [G.t > 40 && !n('cua'), 'cua'], [G.t > 70 && !n('alm'), 'alm'], [G.t > 130 && n('gra') < 2, 'gra'], [G.t > 180 && !n('tem'), 'tem'], [G.t > 330 && n('gra') < 3, 'gra'], [t.age > 0 && !n('for'), 'for'], [G.t > 420 && n('cua') < 2 && c.v > 12, 'cua'], [n('tor') < c.tor, 'tor'], [t.age > 1 && !n('tal'), 'tal']].find(w => w[0]);
    if (want && can(1, B[want[1]].c)) { const b = placeNear(want[1], ago.tx + 2, ago.ty + 2, 1, 6 + Math.random() * 4 | 0, 0, 1); if (b) { pay(1, B[want[1]].c); vil.filter(v => v.o.k === 'gat').slice(0, 2).forEach(v => { v.o = { k: 'bld', e: b }; v.lt = 0; }); } }
  }
  const au = AGE_UP[t.age], saving = au && t.age < c.age && G.t > [200, 430, 700][t.age] / G.dif.e && n(au.req); if (saving) enqueue(ago, 'a');
  if (!saving || Math.random() < 0.25) for (const b of bl) if (b.q.length < 2) { const us = unitsOf(b).filter(u => u !== 'vil' && (U[u].age || 0) <= t.age); if (us.length) enqueue(b, 'u', us[Math.random() * us.length | 0]); if (B[b.t].tech && Math.random() < 0.04 * G.dif.e) enqueue(b, 't', B[b.t].tech[Math.random() * B[b.t].tech.length | 0]); }
  const home = mil.filter(u => u.o.k === 'idle' && !u.boss);
  if (A.alarm && G.t - A.alarm.t < 6) { for (const u of home) if (!u.o.e) u.o = { k: 'amove', x: A.alarm.x, y: A.alarm.y + 60, gx: A.alarm.x, gy: A.alarm.y + 60 }; }
  else if (G.t > A.atk && home.length >= Math.min(26, c.w0 + A.n * 2)) { A.n++; A.atk = G.t + c.every / Math.sqrt(G.dif.e); const tg = G.ents.filter(e => e.k === 'b' && !e.team), b = tg[Math.random() * tg.length | 0] || G.ago; order(home, 'amove', b.x + 60, b.y - 60); FX.say('¡El enemigo marcha hacia tu ciudad!', 1); FX.snd('horn'); }
  else for (const u of home) if (!u.o.e && !u.set) { const d = hyp(u.x - ago.x, u.y - ago.y); if (d > 700) { if (Math.random() < 0.5) order([u], 'amove', ago.x - 150, ago.y + 150); else order([u], 'amove', G.ago.x + 90, G.ago.y - 90); } else { u.set = 1; order([u], 'move', ago.x - 130 - Math.random() * 90, ago.y + 130 + Math.random() * 90); } }
  if (t.age > 1 && G.t > (A.pw || 0)) { A.pw = G.t + 110 / G.dif.e; const v = G.ents.filter(e => !e.team && e.k === 'u' && e.t !== 'vil'), h = v[Math.random() * v.length | 0]; if (h && mil.some(m => hyp(m.x - h.x, m.y - h.y) < 420)) { power('flechas', h.x, h.y, 1); FX.say('¡Un dios enemigo hace llover flechas!'); } }
}
function waveGo() {
  const w = G.m.wave, n = ++G.wave, d = G.dif.e; let bud = (3 + n * 2.1 + n * n * 0.075) * w.mul * d; const dead = w.dead, out = []; if (G.m.endless && n > 12) bud *= 1.25;
  const opt = (dead ? [['esq', 1, 1], ['arq', 1.3, 2], ['cer', 5, 4], ['min', 6, 6], ['cic', 12, 9], ['tit', 30, 14]] : [['hop', 1.1, 1], ['arq', 1.2, 1], ['cab', 2.2, 3], [mythOf(1), 5, 5], ['cat', 4, 6], ['cic', 12, 9], ['tit', 30, 14]]).filter(o => n >= o[2]);
  if (n % 5 === 0) { const b = opt[opt.length - 1]; if (b[1] <= bud) { out.push(b[0]); bud -= b[1]; } } while (bud >= 1 && out.length < 46) { const o = opt[Math.pow(Math.random(), 1.400) * opt.length | 0]; if (o[1] <= bud + 0.3) { out.push(o[0]); bud -= o[1]; } }
  const sp = [G.foe, [22, 14], [58, 50]], s = n < 4 ? sp[0] : sp[n % 3], us = out.map((t, i) => addU(t, s[0] * T + (i % 7 - 3) * 26, s[1] * T + (i / 7 | 0) * 26, 1)); us.forEach(u => { u.wv = 1; const b = G.tm[1].bon; if (G.m.endless) { u.max *= 1 + n * 0.02 * b.hp; u.hp = u.max; } });
  order(us, 'amove', G.ago.x + 100, G.ago.y - 100); FX.say('Oleada ' + n + (s === sp[0] ? '' : ' por otro flanco'), 1); FX.snd('horn');
}

/* ---------- bucle ---------- */
function update(dt) {
  if (G.over) return; G.t += dt; if (G.haste > 0) G.haste -= dt; if (G.shake > 0) G.shake -= dt;
  const h = G.hero; h.cd[0] -= dt; h.cd[1] -= dt; for (const k in G.tm[0].cds) G.tm[0].cds[k] -= dt; if (h.dead > 0 && (h.dead -= dt) <= 0) { spawnHero(); FX.say(h.H.n + ' ha vuelto', 1); FX.snd('ready'); }
  for (const e of G.ents.slice()) if (!e.dead) { if (e.k === 'u') updU(e, dt); else { e.hit = Math.max(0, (e.hit || 0) - dt); updB(e, dt); } }
  separate(); for (const p of G.proj) updProj(p, dt); for (const z of G.zones) updZone(z, dt); for (const f of G.fx) f.t += dt;
  G.proj = G.proj.filter(p => !p.dead); G.zones = G.zones.filter(z => z.left > 0); G.fx = G.fx.filter(f => f.t < f.d); if (G.ents.some(e => e.dead)) { G.ents = G.ents.filter(e => !e.dead); recount(); }
  if ((G.fogT -= dt) <= 0) { G.fogT = 0.25; fog(); }
  if (G.ai && G.t > G.ai.next) { G.ai.next = G.t + 1; ai(); }
  const m = G.m; if (m.wave && !G.over) { if (G.t >= G.nextWave && !(m.secs && G.t > m.secs - 20)) { waveGo(); G.nextWave = G.t + m.wave.every; } if (Math.floor(G.t) !== G.lw) { G.lw = Math.floor(G.t); for (const u of G.ents) if (u.wv && u.o.k === 'idle' && !u.o.e) { const b = G.ents.filter(e => !e.team && e.k === 'b').sort((a, b) => hyp(a.x - u.x, a.y - u.y) - hyp(b.x - u.x, b.y - u.y))[0]; if (b) u.o = { k: 'amove', x: b.x, y: b.y, gx: b.x, gy: b.y, e: b }; } } }
  if (G.ago.dead) return finish(0);
  if (m.secs && G.t >= m.secs) return finish(1); if (m.k === 'boss' && G.bossDead) return finish(1); if (m.k === 'base' && G.foeAgo.dead && (!m.boss2 || G.bossDead)) return finish(1);
}
function finish(win) {
  G.over = 1; const m = G.m, s = G.st, r = { win, stars: 0 };
  if (m.endless) r.pay = Math.round((G.wave * 16 + G.wave * G.wave * 0.7) * G.dif.r); else if (win) { r.stars = 1 + (m.par ? G.t <= m.par : s.lost <= 40) + (s.heroFell === 0); r.pay = Math.round(m.r * G.dif.r * (0.8 + r.stars * 0.2)); } else r.pay = Math.round(Math.min(m.r * 0.5, 15 + s.kills * 1.2) * G.dif.r);
  FX.end(r);
}
