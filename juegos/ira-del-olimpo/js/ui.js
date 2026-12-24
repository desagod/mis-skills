// Interfaz: menú, tienda, controles de ratón y táctiles, panel de órdenes y bucle principal.
{
const KEY = 'ira-del-olimpo-1', BASE = { d: 0, up: {}, heroes: ['aquiles'], hero: 'aquiles', god: 'zeus', stars: {}, best: 0, dif: 0, snd: true };
const clean = o => { // valida una partida guardada antes de usarla
  const s = { ...BASE, up: {}, stars: {} }; if (!o || typeof o !== 'object') return s; const int = (v, m) => clamp(Math.floor(+v) || 0, 0, m);
  s.d = int(o.d, 1e7); s.best = int(o.best, 1e4); s.dif = int(o.dif, 2); s.snd = o.snd !== false; for (const g of SHOP) for (const it of g[1]) s.up[it.id] = int(o.up && o.up[it.id], it.max); MISSIONS.forEach((m, i) => { s.stars[i] = int(o.stars && o.stars[i], 3); });
  s.heroes = Object.keys(HEROES).filter(h => h === 'aquiles' || (Array.isArray(o.heroes) && o.heroes.includes(h))); s.hero = s.heroes.includes(o.hero) ? o.hero : 'aquiles'; s.god = GODS[o.god] && done(s) >= GODS[o.god].need ? o.god : 'zeus'; return s;
};
const done = s => MISSIONS.filter((m, i) => s.stars[i]).length;
let S; try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { S = clean(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* sin almacenamiento: se juega igual */ } };
const html = (id, h) => { const e = $(id); if (e._h !== h) { e._h = h; e.innerHTML = h; } };
const starsH = n => `<span class="stars" aria-label="${n} de 3 estrellas">${[1, 2, 3].map(i => `<i>${ico('star', i <= n ? '#fff4dd' : 'none')}</i>`).join('')}</span>`;
const mmss = t => { t = Math.max(0, Math.ceil(t)); return (t / 60 | 0) + ':' + String(t % 60).padStart(2, '0'); };

/* ---------- menú ---------- */
let tab = 'camp'; const TABS = { camp: 'Campaña', shop: 'Mejoras', gods: 'Dioses y héroes', help: 'Cómo jugar' };
const coin = n => `<span style="font-variant-numeric:tabular-nums">${n}</span>`;
function menu() {
  $('menu').hidden = false; $('game').hidden = true; $('modal').hidden = true; $('purse').textContent = S.d; $('tabs').querySelector('div').innerHTML = Object.keys(TABS).map(k => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${TABS[k]}</button>`).join('');
  const n = done(S); let h = '';
  if (tab === 'camp') {
    h = `<div class="seg" role="group" aria-label="Dificultad">${DIFF.map((d, i) => `<button data-dif="${i}" class="${i === S.dif ? 'on' : ''}">${d.n}${i ? ' · x' + String(d.r).replace('.', ',') + ' dracmas' : ''}</button>`).join('')}</div>`;
    h += MISSIONS.map((m, i) => { const open = i === 0 || S.stars[i - 1]; return `<div class="row ${open ? '' : 'off'}"><div class="no">${i + 1}</div><div><b>${m.n} ${S.stars[i] ? starsH(S.stars[i]) : ''}</b>${m.d}</div>${open ? `<button class="b ${S.stars[i] ? 'alt' : ''}" data-play="${i}">${S.stars[i] ? 'Repetir' : 'Jugar'}</button>` : '<span>Cerrada</span>'}</div>`; }).join('');
    h += `<div class="row"><div class="no">∞</div><div><b>${ENDLESS.n}</b>${ENDLESS.d}${S.best ? ' Tu récord: oleada ' + S.best + '.' : ''}</div>${n ? '<button class="b" data-play="-1">Jugar</button>' : '<span>Gana la 1.ª batalla</span>'}</div>`;
  }
  if (tab === 'shop') h = '<h2>Gasta tus dracmas</h2><p style="margin:0">Estas mejoras son permanentes y valen para todas las batallas.</p>' + SHOP.map(([t, l]) => `<h3>${t}</h3><div class="shop">${l.map(it => { const lv = S.up[it.id] || 0, p = shopPrice(it, lv), mx = lv >= it.max; return `<div class="up"><i>${ico(it.ic)}</i><div><b>${it.n}</b>${it.d}<div class="pips">${Array.from({ length: it.max }, (_, i) => `<u class="${i < lv ? 'on' : ''}"></u>`).join('')}</div></div><button class="buy" data-buy="${it.id}" ${mx || S.d < p ? 'disabled' : ''} aria-label="Comprar ${it.n}">${mx ? 'Máx.' : p}</button></div>`; }).join('')}</div>`).join('');
  if (tab === 'gods') {
    h = '<h2>Tu dios protector</h2><div class="gods">' + Object.entries(GODS).map(([k, g]) => { const ok = n >= g.need; return `<button class="god ${S.god === k ? 'on' : ''}" data-god="${k}" ${ok ? '' : 'disabled style="opacity:.55"'}><img alt="" src="${portrait(g.m)}"><b>${g.n}</b><em>${g.t}</em>${g.d} Poder: ${PW[g.pw].n}. Criatura: ${U[g.m].n}.${ok ? '' : `<em>Gana ${g.need} misiones</em>`}</button>`; }).join('') + '</div>';
    h += '<h3 style="font-size:26px">Tu héroe</h3><div class="gods">' + Object.entries(HEROES).map(([k, g]) => { const own = S.heroes.includes(k); return `<button class="god ${S.hero === k ? 'on' : ''}" data-hero="${k}" ${own || S.d >= g.price ? '' : 'style="opacity:.6"'}><img alt="" src="${portrait(k)}"><b>${g.n}</b>${g.d}${own ? '' : `<em>${g.price} dracmas</em>`}</button>`; }).join('') + '</div>';
  }
  if (tab === 'help') h = `<h2>Cómo jugar</h2><div class="help"><p><b>El plan.</b> Crea aldeanos en el Ágora sin parar, repártelos entre comida, madera y oro, levanta casas y un cuartel, y avanza de era para desbloquear dioses, criaturas y mejoras.</p><p><b>En el móvil.</b> Toca para seleccionar y toca el destino para ordenar. Arrastra para mover el mapa y pellizca para acercar. Con el botón del recuadro, arrastra para seleccionar un grupo. Doble toque: todas las unidades iguales.</p><p><b>En el ordenador.</b> Clic izquierdo selecciona, arrastrar selecciona un grupo y clic derecho ordena. Flechas o bordes mueven el mapa y la rueda acerca. Las letras Q W E R T, A S D F G y Z X C pulsan las órdenes. Espacio: héroe. Punto: aldeano libre. Mayús + número guarda un grupo.</p><p><b>Quién gana a quién.</b> Hoplitas a jinetes, jinetes a arqueros, arqueros a hoplitas. Las criaturas arrasan soldados y los héroes matan criaturas. Para las ciudades, catapultas, criaturas o poderes: los soldados apenas arañan los muros.</p><p><b>Favor divino.</b> Construye un templo y pon aldeanos a rezar. El favor paga los poderes y las criaturas.</p><p><b>El héroe.</b> Gana experiencia al luchar. Cada nivel da un punto para una de sus 4 habilidades. Si cae, vuelve solo.</p><p><b>Dracmas.</b> Cada batalla da dracmas, también si pierdes. La estrella 2 pide rapidez o pocas bajas; la 3, que tu héroe no caiga.</p></div><h3>Guardar tu progreso</h3><p style="margin:0 0 8px">Se guarda solo en este navegador. Para llevarlo a otro dispositivo, copia este código y pégalo allí.</p><textarea id="code" spellcheck="false" aria-label="Código de progreso"></textarea><div style="display:flex;gap:10px;margin-top:8px;flex-wrap:wrap"><button class="b" data-copy="1">Copiar</button><button class="b alt" data-load="1">Cargar código</button><span id="cmsg" style="align-self:center;font-weight:700"></span></div>`;
  $('page').innerHTML = h; if (tab === 'help') $('code').value = btoa(JSON.stringify(S));
}
$('menu').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; Snd.start(); const d = b.dataset; Snd.on = S.snd;
  if (d.tab) { tab = d.tab; Snd.play('click'); menu(); } if (d.dif) { S.dif = +d.dif; save(); menu(); } if (d.play) return start(+d.play);
  if (d.buy) { const it = shopItem(d.buy), lv = S.up[it.id] || 0, p = shopPrice(it, lv); if (lv < it.max && S.d >= p) { S.d -= p; S.up[it.id] = lv + 1; save(); Snd.play('coin'); menu(); } }
  if (d.god) { S.god = d.god; save(); Snd.play('click'); menu(); } if (d.hero) { const h = HEROES[d.hero]; if (!S.heroes.includes(d.hero)) { if (S.d < h.price) return Snd.play('no'); S.d -= h.price; S.heroes.push(d.hero); Snd.play('coin'); } S.hero = d.hero; save(); menu(); }
  if (d.copy) { const c = $('code'); (navigator.clipboard ? navigator.clipboard.writeText(c.value) : Promise.reject()).then(() => $('cmsg').textContent = 'Copiado', () => { c.focus(); c.select(); $('cmsg').textContent = 'Selecciónalo y cópialo a mano'; }); }
  if (d.load) { try { const o = JSON.parse(atob($('code').value.trim())); if (!o || typeof o !== 'object' || !('up' in o)) throw 0; S = clean(o); save(); menu(); $('cmsg').textContent = 'Progreso cargado'; } catch (e) { $('cmsg').textContent = 'Ese código no es válido'; } }
});

/* ---------- partida ---------- */
const ui = { mode: null, box: null, hover: null, pt: [0, 0], mark: null }; let paused = false, spd = 1, pings = [], groups = {}, boxTool = false, mission = 0, lastPing = -99, choosing = null;
function start(i) {
  mission = i; const m = i < 0 ? ENDLESS : MISSIONS[i]; newGame(m, i < 0 ? 4 : i, S); $('menu').hidden = true; $('modal').hidden = true; $('game').hidden = false; ui.mode = ui.box = null; paused = false; pings = []; groups = {}; boxTool = false; lastPing = -99; $('msgs').innerHTML = ''; resize(); makeGround(); cam.z = VW < 760 ? 0.95 : 1.15; look(G.ago.x + 40, G.ago.y); G.sel = [G.ago]; tipHide(); hud(); FX.say(m.n, 1);
}
FX.say = (t, big) => { const d = document.createElement('div'); d.textContent = t; if (big) d.className = 'big'; const m = $('msgs'); for (const c of m.children) if (c.textContent === t) return; m.append(d); while (m.children.length > 3) m.firstChild.remove(); setTimeout(() => d.remove(), big ? 3600 : 2600); };
FX.snd = (k, e) => { if (e && e.x !== undefined) { const p = w2s(e.x, e.y); if (p[0] < -80 || p[1] < -80 || p[0] > VW + 80 || p[1] > VH + 80 || (e.team && !G.vis[ti(clamp(e.x, 0, WORLD - 1), clamp(e.y, 0, WORLD - 1))])) return; } Snd.play(k); };
FX.ping = e => { if (G.t - lastPing < 12) return; const p = w2s(e.x, e.y); if (p[0] > 0 && p[1] > 60 && p[0] < VW && p[1] < VH - 140) return; lastPing = G.t; pings.push({ x: e.x, y: e.y, t: 0 }); FX.say('¡Atacan ' + (e.k === 'b' ? 'tu ciudad' : 'a tus aldeanos') + '!'); Snd.play('horn'); };
FX.level = () => { FX.say(G.hero.H.n + ' sube a nivel ' + G.hero.lv + ': mejora una habilidad'); Snd.play('tech'); };
FX.end = r => {
  const endless = G.m.endless, rec = endless && G.wave > S.best; S.d += r.pay; if (endless) S.best = Math.max(S.best, G.wave); else if (r.win) S.stars[mission] = Math.max(S.stars[mission] || 0, r.stars); save(); Snd.play(r.win ? 'age' : 'lose'); const st = G.st, g = G;
  setTimeout(() => { if (G !== g) return; modal(`<h2>${endless ? 'Oleada ' + G.wave : r.win ? 'Victoria' : 'Derrota'}</h2>${r.win ? starsH(r.stars) : ''}<p style="margin:8px 0 0">${endless ? (rec ? 'Nuevo récord. ' : 'Tu récord es la oleada ' + S.best + '. ') : ''}${r.win ? 'Los poetas cantarán esta batalla.' : 'Tu Ágora ha caído, pero lo ganado te hace más fuerte.'}</p><div class="pay" style="margin-top:12px"><i>${ico('g', '#ffcf4d')}</i>+${r.pay}</div><dl><div><dt>Tiempo</dt><dd>${mmss(G.t)}</dd></div><div><dt>Bajas enemigas</dt><dd>${st.kills}</dd></div><div><dt>Tus bajas</dt><dd>${st.lost}</dd></div><div><dt>Recursos</dt><dd>${Math.round(st.got)}</dd></div></dl><div class="btns">${r.win && !endless && mission < 7 ? '<button class="b" data-m="next">Siguiente batalla</button>' : ''}<button class="b ${r.win ? 'alt' : ''}" data-m="shop">Gastar dracmas</button><button class="b alt" data-m="again">Repetir</button></div>`); }, 1400);
};
function modal(h) { $('box').innerHTML = '<div class="gr"></div><section>' + h + '</section>'; $('modal').hidden = false; const b = $('box').querySelector('button'); if (b) b.focus({ preventScroll: true }); }
function pause(v) { if (!G || G.over || choosing) return; paused = v; if (v) modal(`<h2>Pausa</h2><p style="margin:8px 0 0">${G.m.n}. ${G.m.goal}.</p><div class="btns"><button class="b" data-m="cont">Continuar</button><button class="b alt" data-m="again">Empezar de nuevo</button><button class="b alt" data-m="snd">Sonido: ${S.snd ? 'sí' : 'no'}</button><button class="b alt" data-m="quit">Abandonar</button></div>`); else $('modal').hidden = true; }
function chooseGod() { const a = G.tm[0].age, up = AGE_UP[a]; choosing = MINOR[a]; paused = true; modal(`<h2>Era ${AGES[a + 1]}</h2><p style="margin:6px 0 14px">Elige qué dios te acompaña. No podrás cambiarlo en esta batalla.</p><div class="gods">${MINOR[a].map((g, i) => `<button class="god" data-minor="${i}"><span style="display:block;width:44px;height:44px;color:#8a3510;margin-bottom:6px">${ico(PW[g.pw].ic)}</span><b>${g.n}</b>${g.d}<em>${PW[g.pw].n}</em>${PW[g.pw].d}</button>`).join('')}</div><div class="btns"><button class="b" data-m="cont">Aún no</button></div>`); }
$('modal').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; const d = b.dataset; Snd.play('click'); if (d.minor) { const g = choosing[+d.minor]; choosing = null; paused = false; $('modal').hidden = true; tell(enqueue(G.ago, 'a', '', g)); hud(); } if (d.m === 'cont') { choosing = null; paused = false; $('modal').hidden = true; } if (d.m === 'snd') { $('mus').onclick(); b.textContent = 'Sonido: ' + (S.snd ? 'sí' : 'no'); } if (d.m === 'again') start(mission); if (d.m === 'next') start(mission + 1); if (d.m === 'shop') { tab = 'shop'; G = null; menu(); } if (d.m === 'quit') { tab = 'camp'; G = null; menu(); } });
const tell = m => { if (m) { FX.say(m); Snd.play('no'); } else Snd.play('click'); return !m; };

/* ---------- selección y órdenes ---------- */
const mineU = () => G.sel.filter(e => e.k === 'u' && !e.team);
function pick(sx, sy, touch) {
  const tol = touch ? 24 : 15, z = cam.z; let best, bd = 1e9; for (const e of G.ents) { if (e.k !== 'u' || (e.team && !G.vis[ti(e.x, e.y)])) continue; const p = w2s(e.x, e.y), sc = e.sc || U[e.t].sc, dx = Math.abs(p[0] - sx), dy = p[1] - 14 * sc * z - sy; if (dx < Math.max(tol, 11 * sc * z) && Math.abs(dy) < Math.max(tol, 20 * sc * z)) { const d = dx + Math.abs(dy) * 0.7 - (e.team ? 4 : 0); if (d < bd) { bd = d; best = e; } } } if (best) return best;
  for (const h of [0, 14, 28, 42, 56]) { const w = s2w(sx, sy + h * z); if (w[0] < 0 || w[1] < 0 || w[0] >= WORLD || w[1] >= WORLD) continue; const o = G.occ[ti(w[0], w[1])]; if (o && G.seen[ti(w[0], w[1])] && !(h > 30 && o.k === 'r' && o.t !== 'w') && !(h && o.k === 'b' && (B[o.t].flat || h > 14 + o.s * 12))) return o; } return null;
}
function select(l, add) { l = l.filter(Boolean); if (add) { const s = new Set(G.sel.filter(e => e.k === 'u' && !e.team)); l.forEach(e => s.has(e) ? s.delete(e) : s.add(e)); l = [...s]; } G.sel = l; ui.mode = null; if (l.length) Snd.play('click'); hud(); }
function command(sx, sy, touch) {
  const w = s2w(sx, sy), e = pick(sx, sy, touch), us = mineU(), x = clamp(w[0], 20, WORLD - 20), y = clamp(w[1], 20, WORLD - 20); if (!us.length) { const b = G.sel[0]; if (b && b.k === 'b' && !b.team && B[b.t].units) { b.rally = { x, y, e: e && e.k === 'r' ? e : null }; Snd.play('go'); } return; }
  const vil = us.filter(u => u.t === 'vil'), mil = us.filter(u => u.t !== 'vil'); let col = '#8dffa8'; Snd.play('go');
  if (e && e.team === 1) { col = '#ff5a4a'; order(us, 'atk', e.x, e.y, e); }
  else {
    let ok = 0; if (vil.length && e) { const set = (k, r) => { ok = 1; vil.forEach(v => { v.o = { k, e, r }; v.lt = 0; if (r && v.car && v.car.k !== r) v.car = null; }); }; if (e.k === 'r') set('gat', e.t); else if (e.k === 'b') { if (e.pr < 1 || e.hp < e.max - 1) set('bld'); else if (e.t === 'gra') set('gat', 'f'); else if (e.t === 'tem') set('gat', 'v'); else if (B[e.t].drop) { ok = 1; vil.forEach(v => { if (v.car) v.o = { k: 'gat', r: v.car.k, e: v.o.k === 'gat' ? v.o.e : null, drop: e }; else order([v], 'move', x, y); }); } } }
    if (!ok && vil.length) order(vil, 'move', x, y); if (mil.length) order(mil, 'amove', x, y); if (e && ok) col = '#ffe27a';
  } ui.mark = { x: e ? e.x : x, y: e ? e.y : y, t: 1, c: col };
}
function snapPlace(t, w) { const s = B[t].s, a = Math.round(w[0] / T - s / 2), b = Math.round(w[1] / T - s / 2); if (canPlace(t, a, b, 0)) return [a, b]; for (let r = 1; r < 3; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (canPlace(t, a + i, b + j, 0)) return [a + i, b + j]; return [a, b]; }
function act(sx, sy, keep) { // clic con un modo activo
  const w = s2w(sx, sy), m = ui.mode; ui.pt = w;
  if (m.k === 'place') { m.tile = snapPlace(m.t, w); if (!canPlace(m.t, ...m.tile, 0)) return tell('Ahí no cabe'); if (!can(0, B[m.t].c)) { ui.mode = null; return tell('No te alcanza'); } pay(0, B[m.t].c); const b = addB(m.t, ...m.tile, 0, 0), v = mineU().filter(u => u.t === 'vil'); v.forEach(u => { u.o = { k: 'bld', e: b }; u.lt = 0; }); Snd.play('build'); if (!keep) ui.mode = null; }
  else if (m.k === 'power') { if (w[0] < 0 || w[1] < 0 || w[0] >= WORLD || w[1] >= WORLD || !G.vis[ti(...w)]) return tell('Necesitas ver la zona'); if (tell(power(m.id, w[0], w[1]))) ui.mode = null; }
  else if (m.k === 'rally') { const e = pick(sx, sy, true); m.b.rally = { x: clamp(w[0], 20, WORLD - 20), y: clamp(w[1], 20, WORLD - 20), e: e && e.k === 'r' ? e : null }; ui.mode = null; Snd.play('go'); } hud();
}
let lastTap = { t: 0 };
function tap(sx, sy, touch, add) {
  if (ui.mode) return act(sx, sy, add); const e = pick(sx, sy, touch), now = performance.now(), dbl = e && lastTap.e === e && now - lastTap.t < 380; lastTap = { t: now, e };
  if (e && e.k === 'u' && !e.team) { if (dbl) return select(G.ents.filter(u => u.k === 'u' && !u.team && u.t === e.t && inView(u))); return select([e], add); }
  const us = mineU(); if (touch && us.length) { const repair = e && e.k === 'b' && !e.team && !(us.some(u => u.t === 'vil') && (e.pr < 1 || e.hp < e.max - 1 || e.t === 'gra')); if (!repair) { command(sx, sy, touch); return hud(); } }
  if (e && e.k !== 'r') select([e]); else if (e) { if (!us.length) select([e]); else if (!touch) select([]); } else if (!add) select([]);
}
const inView = u => { const p = w2s(u.x, u.y); return p[0] > 0 && p[1] > 40 && p[0] < VW && p[1] < VH - 100; };
function boxSel(b, add) { const x0 = Math.min(b[0], b[2]), x1 = Math.max(b[0], b[2]), y0 = Math.min(b[1], b[3]), y1 = Math.max(b[1], b[3]); let l = G.ents.filter(u => { if (u.k !== 'u' || u.team) return false; const p = w2s(u.x, u.y); return p[0] > x0 && p[0] < x1 && p[1] - 10 * cam.z > y0 - 8 && p[1] - 10 * cam.z < y1 + 8; }); const m = l.filter(u => u.t !== 'vil'); if (m.length) l = m; select(l, add); }

const ptr = new Map(); let pinch = 0, drag = null, mouse = null;
const zoom = (k, x, y) => { const z = clamp(cam.z * k, 0.45, 2.2), r = z / cam.z; cam.x += (x - VW / 2) / cam.z * (1 - 1 / r); cam.y += (y - VH / 2) / cam.z * (1 - 1 / r); cam.z = z; };
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => { if (!G) return; Snd.start(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* puntero ya liberado */ } const t = e.pointerType !== 'mouse'; if (!t && e.button === 2) { if (ui.mode) { ui.mode = null; hud(); } else command(e.clientX, e.clientY); return; } if (!t && e.button === 1) { drag = { pan: 1, x: e.clientX, y: e.clientY, m: 9, t }; e.preventDefault(); return; } if (e.button > 0) return; ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, m: 0, t, pan: t && !boxTool }; else { drag = null; ui.box = null; pinch = 0; } });
cv.addEventListener('pointermove', e => {
  if (!G) return; if (e.pointerType === 'mouse') mouse = [e.clientX, e.clientY]; if (ptr.has(e.pointerId)) ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (ui.mode) { ui.pt = s2w(e.clientX, e.clientY); if (ui.mode.k === 'place') ui.mode.tile = snapPlace(ui.mode.t, ui.pt); }
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = hyp(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (pinch) zoom(d / pinch, mx, my); pinch = d; return; }
  if (!drag) return; drag.m = Math.max(drag.m, hyp(e.clientX - drag.sx, e.clientY - drag.sy) || drag.m); if (drag.m < (drag.t ? 10 : 6)) return; if (drag.pan) { cam.x -= (e.clientX - drag.x) / cam.z; cam.y -= (e.clientY - drag.y) / cam.z; drag.x = e.clientX; drag.y = e.clientY; } else if (!ui.mode) ui.box = [drag.sx, drag.sy, e.clientX, e.clientY];
});
const up = e => { if (!G) return; const had = ptr.delete(e.pointerId), d = drag; if (ptr.size) { return; } drag = null; pinch = 0; if (!d) return; if (d.pan && !had) return; if (e.type === 'pointercancel') { ui.box = null; return; } if (ui.box) { boxSel(ui.box, e.shiftKey); ui.box = null; if (boxTool && G.sel.length) boxTool = false; hud(); } else if (d.m < (d.t ? 10 : 6)) tap(e.clientX, e.clientY, d.t, e.shiftKey); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); document.addEventListener('pointerleave', () => mouse = null);
cv.addEventListener('wheel', e => { e.preventDefault(); if (G) zoom(Math.exp(-e.deltaY * 0.0012), e.clientX, e.clientY); }, { passive: false });
const mm = e => { if (!(e.buttons & 1) && e.type !== 'pointerdown') return; const r = mini.getBoundingClientRect(), s = mscale(); cam.x = ((e.clientX - r.left) * mini.width / r.width - mini.width / 2) / s; cam.y = ((e.clientY - r.top) * mini.height / r.height - mini.height / 2) / s + WORLD * K / 2; }; mini.addEventListener('pointerdown', mm); mini.addEventListener('pointermove', mm);
const keys = {}, HK = 'QWERTASDFGZXCVB'; addEventListener('keyup', e => delete keys[e.key]); addEventListener('blur', () => { for (const k in keys) delete keys[k]; mouse = null; });
addEventListener('keydown', e => {
  if (!G || $('game').hidden || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key; if (k === 'Escape') { if (ui.mode) { ui.mode = null; hud(); } else if (!$('modal').hidden) { if (!G.over) { choosing = null; pause(false); } } else if (G.sel.length) select([]); else pause(true); return; } if (!$('modal').hidden) return;
  if (k.startsWith('Arrow')) { keys[k] = 1; e.preventDefault(); return; } if (k === ' ') { e.preventDefault(); return quick('hero'); } if (k === '.') return quick('idle'); if (k === 'p' || k === 'P') return pause(true);
  const n = e.code.match(/^Digit([1-9])$/); if (n) { if (e.shiftKey) { groups[n[1]] = G.sel.slice(); FX.say('Grupo ' + n[1] + ' guardado'); } else if (groups[n[1]]) select(groups[n[1]].filter(u => !u.dead)); return; }
  const i = HK.indexOf(k.toUpperCase()); if (i >= 0 && k.length === 1 && cmds[i] && !e.repeat) run(cmds[i]);
});
function quick(k) {
  if (k === 'hero') { if (!G.heroU) return tell(G.hero.H.n + ' vuelve en ' + Math.ceil(G.hero.dead) + ' s'); if (G.sel.length === 1 && G.sel[0] === G.heroU) look(G.heroU.x, G.heroU.y); select([G.heroU]); }
  if (k === 'army') select(G.ents.filter(u => u.k === 'u' && !u.team && u.t !== 'vil')); if (k === 'idle') { const l = G.ents.filter(u => u.t === 'vil' && !u.team && u.o.k === 'idle'); if (!l.length) return tell('Todos los aldeanos trabajan'); const i = (l.indexOf(G.sel[0]) + 1) % l.length; select([l[i]]); look(l[i].x, l[i].y); }
  if (k === 'box') { boxTool = !boxTool; if (boxTool) FX.say('Arrastra para seleccionar un grupo'); hud(); } if (k === 'ago') { select([G.ago]); look(G.ago.x, G.ago.y); }
}

/* ---------- panel ---------- */
let cmds = []; const TRADE = 100;
function listCmds() {
  const s = G.sel, o = [], tm = G.tm[0]; if (!s.length) return o; const us = mineU(), b = s[0];
  if (us.length) {
    const v = us.filter(u => u.t === 'vil'); if (us.length === 1 && us[0] === G.heroU) { SKILLS.forEach((k, i) => { const h = G.hero; o.push({ ic: k.ic, n: k.n.split(' ')[0], x: h.sk[i] + '/3' + (h.pts && h.sk[i] < 3 ? ' · subir' : ''), d: k.n + '. ' + k.d + ' Nivel ' + h.sk[i] + ' de 3. Puntos: ' + h.pts, no: !h.pts || h.sk[i] >= 3, on: h.pts && h.sk[i] < 3, fn: () => { if (!h.pts) return 'Sube de nivel para ganar puntos'; if (h.sk[i] >= 3) return 'Habilidad al máximo'; learn(i); Snd.play('tech'); } }); }); }
    if (v.length) {
      BUILD_ORDER.forEach(t => { const d = B[t], lock = (d.age || 0) > tm.age; o.push({ im: t, n: d.n, c: d.c, lock: lock && AGES[d.age], d: d.d, on: ui.mode && ui.mode.t === t, fn: () => { if (lock) return 'Necesitas la era ' + AGES[d.age]; if (!can(0, d.c)) return miss(d.c); ui.pt = s2w(VW / 2, VH / 2); ui.mode = { k: 'place', t, tile: snapPlace(t, ui.pt) }; } }); });
      [['f', 'Comida'], ['w', 'Madera'], ['g', 'Oro'], ['v', 'Rezar']].forEach(([k, n]) => o.push({ ic: k, n, x: 'x' + tally(0)[k], d: 'Manda a estos aldeanos a por ' + RES[k].toLowerCase() + '.', fn: () => { let ok = 0; v.forEach(u => { ok |= autoWork(u, k); }); return ok ? '' : k === 'v' ? 'Necesitas un templo' : 'No hay ' + n.toLowerCase() + ' a la vista'; } }));
    }
    if (us.length > v.length) { o.push({ ic: 'flag', n: 'Retirada', d: 'Vuelven al Ágora sin pararse a luchar.', fn: () => order(us, 'move', G.ago.x + 100, G.ago.y - 60) }); o.push({ ic: 'x', n: 'Alto', d: 'Se quedan donde están.', fn: () => us.forEach(u => { u.o = idle(u); }) }); }
    if (us.length > 1) { const ty = [...new Set(us.map(u => u.t))]; if (ty.length > 1) ty.forEach(t => o.push({ im: t === 'her' ? G.hero.k : t, n: 'Solo x' + us.filter(u => u.t === t).length, d: 'Selecciona solo ' + U[t].n.toLowerCase() + '.', fn: () => { select(us.filter(u => u.t === t)); } })); }
  } else if (b.k === 'b' && !b.team && b.pr >= 1) {
    if (b.t === 'ago' && AGE_UP[tm.age]) { const a = AGE_UP[tm.age], ok = count(0, a.req); o.push({ ic: 'up', n: AGES[tm.age + 1], c: a.c, lock: !ok && 'Pide ' + B[a.req].n, d: 'Avanza de era: nuevo dios menor, poder, unidades y mejoras.', on: 1, fn: () => { if (!ok) return 'Necesitas: ' + B[a.req].n; if (busy(0, 'a')) return 'Ya estás avanzando'; if (!can(0, a.c)) return miss(a.c); chooseGod(); } }); }
    unitsOf(b).forEach(t => { const d = U[t], lock = (d.age || 0) > tm.age && AGES[d.age]; o.push({ im: t, n: d.n, c: d.c, lock, d: d.d + ' Población: ' + d.pop + '.', fn: () => enqueue(b, 'u', t) }); });
    (B[b.t].tech || []).forEach(t => { const d = TECH[t], lv = tm.tech[t] || 0, mx = lv >= d.max; o.push({ ic: d.ic, n: d.n + ' ' + 'I'.repeat(Math.min(lv + 1, 3)), c: mx ? null : techCost(t, 0), x: mx ? 'Máx.' : '', lock: !mx && lv > tm.age && AGES[lv], no: mx, d: d.d + ' por nivel.', fn: () => enqueue(b, 't', t) }); });
    if (b.t === 'mer') [['f', 'g'], ['w', 'g'], ['g', 'f'], ['g', 'w']].forEach(([a, z]) => o.push({ ic: z, n: '+70 ' + RES[z].toLowerCase(), c: { [a]: TRADE }, d: 'Cambia 100 de ' + RES[a].toLowerCase() + ' por 70 de ' + RES[z].toLowerCase() + '.', fn: () => { if (!can(0, { [a]: TRADE })) return miss({ [a]: TRADE }); tm.res[a] -= TRADE; tm.res[z] += 70; Snd.play('coin'); } }));
    if (B[b.t].units) o.push({ ic: 'flag', n: 'Reunión', d: 'Elige adónde van las unidades nuevas. En un recurso, los aldeanos lo recogen.', on: ui.mode && ui.mode.k === 'rally', fn: () => { ui.mode = { k: 'rally', b }; FX.say('Toca el punto de reunión'); } });
    if (b.hp < b.max - 1) o.push({ ic: 'hammer', n: 'Reparar', d: 'Los 3 aldeanos más cercanos lo reparan.', fn: () => { G.ents.filter(u => u.t === 'vil' && !u.team).sort((a, c) => distE(a, b) - distE(c, b)).slice(0, 3).forEach(u => { u.o = { k: 'bld', e: b }; }); } });
  } return o;
}
const miss = c => { for (const k in c) if (G.tm[0].res[k] < c[k]) return 'Falta ' + RES[k].toLowerCase() + ': ' + Math.ceil(c[k] - G.tm[0].res[k]); return ''; };
function run(c) { tell(c.fn() || ''); if (G) hud(); }
$('cmd').addEventListener('click', e => { const b = e.target.closest('button'); if (b && cmds[b.dataset.i]) run(cmds[b.dataset.i]); });
const tipHide = () => { $('tip').hidden = true; }, tipShow = (b, h) => { $('tip').innerHTML = h; $('tip').hidden = false; };
$('cmd').addEventListener('pointerover', e => { const b = e.target.closest('button'), c = b && cmds[b.dataset.i]; if (c && e.pointerType === 'mouse') tipShow(b, `<b>${c.n}${HK[b.dataset.i] ? ' (' + HK[b.dataset.i] + ')' : ''}</b>${c.d}`); }); $('cmd').addEventListener('pointerleave', tipHide);
$('pow').addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b && e.pointerType === 'mouse') tipShow(b, b.dataset.p ? `<b>${PW[b.dataset.p].n}: ${PW[b.dataset.p].v} de favor</b>${PW[b.dataset.p].d}` : `<b>${SKILLS[b.dataset.h].n}</b>${SKILLS[b.dataset.h].d}`); }); $('pow').addEventListener('pointerleave', tipHide);
$('pow').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.h) return tell(heroAct(+b.dataset.h)); const id = b.dataset.p, p = PW[id], tm = G.tm[0]; if (tm.cds[id] > 0) return tell('Recargando: ' + Math.ceil(tm.cds[id]) + ' s'); if (tm.res.v < p.v) return tell(p.n + ': falta favor (' + Math.floor(tm.res.v) + '/' + p.v + ')'); if (!p.pt) { tell(power(id, G.ago.x, G.ago.y)); FX.say(p.n); } else { const w = ui.mode && ui.mode.id === id; ui.mode = w ? null : { k: 'power', id }; ui.pt = s2w(VW / 2, VH / 2); if (!w) FX.say(p.n + ': toca el objetivo'); } hud(); });
$('quick').addEventListener('click', e => { const b = e.target.closest('button'); if (b) quick(b.dataset.q); });
$('inf').addEventListener('click', e => { const b = e.target.closest('button[data-x]'), s = G.sel[0]; if (!b || !s || !s.q) return; const q = s.q.splice(+b.dataset.x, 1)[0]; if (q) { pay(0, q.c, -1); recount(); Snd.play('click'); hud(); } });
$('pau').innerHTML = `<i>${ico('menu')}</i>`; $('pau').onclick = () => pause(true); $('spd').onclick = () => { spd = spd === 1 ? 1.5 : spd === 1.5 ? 2 : 1; $('spd').textContent = String(spd).replace('.', ',') + 'x'; Snd.play('click'); };
const sndB = () => { $('mus').innerHTML = `<i style="opacity:${S.snd ? 1 : 0.35}">${ico('horn')}</i>`; $('mus').setAttribute('aria-pressed', S.snd); Snd.on = S.snd; }; $('mus').onclick = () => { S.snd = !S.snd; save(); sndB(); }; sndB(); $('pi').innerHTML = ico('g', '#8a4a10');

// Pasos guiados de la primera batalla; cada uno da un pequeño premio
const QUEST = [
  ['Toca el Ágora y crea 3 aldeanos', () => (G.hist.vil || 0) >= 3, { f: 60 }], ['Selecciona aldeanos y construye una casa', () => count(0, 'cas') > 0, { w: 60 }], ['Construye un cuartel', () => count(0, 'cua') > 0, { f: 80 }], ['Sube una habilidad de tu héroe', () => G.hero.sk.some(x => x), { g: 50 }], ['Entrena 5 soldados', () => (G.hist.hop || 0) + (G.hist.arq || 0) >= 5, { f: 100 }], ['Avanza a la era Clásica en el Ágora', () => G.tm[0].age > 0, { w: 120 }], ['Construye un templo y pon 2 aldeanos a rezar', () => tally(0).v >= 2, { v: 15 }], ['Investiga una mejora en la herrería o el almacén', () => Object.keys(G.tm[0].tech).length > 0, { g: 120 }], ['Invoca una criatura en el templo', () => (G.hist[mythOf(0)] || 0) > 0, { v: 12 }], ['Ataca el Ágora enemiga, al este', () => false, {}]];
function goalH() {
  const m = G.m, h = []; let t = m.goal; if (m.secs) t += '<br>Quedan ' + mmss(m.secs - G.t); if (m.endless) t = 'Oleada ' + G.wave + (S.best ? ' · récord ' + S.best : ''); h.push('<b>' + t + '</b>'); if (m.wave && !(m.secs && G.nextWave > m.secs - 20)) h.push('Próxima oleada en ' + mmss(G.nextWave - G.t));
  if (m.k === 'base') { h.push(mmss(G.t) + ' · estrella rápida antes de ' + mmss(m.par)); if (G.foeAgo.dead) { if (m.boss2) h.push('Acaba con Cronos'); } else if (G.foeAgo.hp < G.foeAgo.max) h.push('Ágora enemiga: ' + Math.ceil(G.foeAgo.hp / G.foeAgo.max * 100) + '%'); } if (m.k === 'boss' && G.boss) h.push('Polifemo, al este: ' + Math.ceil(Math.max(0, G.boss.hp / G.boss.max) * 100) + '%');
  if (m.tut && QUEST[G.quest]) { const q = QUEST[G.quest]; if (q[1]()) { G.quest++; for (const k in q[2]) G.tm[0].res[k] += q[2][k]; FX.say('Hecho: ' + Object.entries(q[2]).map(([k, v]) => '+' + v + ' de ' + RES[k].toLowerCase()).join(', ')); Snd.play('coin'); } else h.push(`<div class="q">${G.quest + 1}. ${q[0]}</div>`); } return h.map(x => x.startsWith('<') ? x : `<div>${x}</div>`).join('');
}
function hud() {
  if (!G) return; const tm = G.tm[0], r = tm.res, c = tally(0); for (const k of 'fwgv') html('r-' + k, `<i title="${RES[k]}">${ico(k)}</i>${Math.floor(r[k])}<small title="Aldeanos trabajando">${c[k]}</small>`); html('r-p', `<i title="Población">${ico('pop')}</i><b class="${tm.pop >= tm.cap ? 'low' : ''}">${tm.pop}/${tm.cap}</b>`); html('age', 'Era ' + AGES[tm.age]); html('goal', goalH());
  const s = G.sel, b = s[0]; let h = '';
  if (!b) h = '<h3>' + GODS[tm.god].n + ' te observa</h3>Selecciona tu Ágora, aldeanos o soldados para darles órdenes.';
  else if (b.k === 'r') h = `<h3>${{ f: 'Arbusto de bayas', w: 'Árbol', g: 'Mina de oro' }[b.t]}</h3>Quedan ${Math.ceil(b.amt)} de ${RES[b.t].toLowerCase()}.`;
  else if (s.length > 1) { const m = {}; s.forEach(u => { m[u.t] = (m[u.t] || 0) + 1; }); h = `<h3>${s.length} unidades</h3><div class="hp"><u style="width:${Math.round(s.reduce((a, u) => a + u.hp, 0) / s.reduce((a, u) => a + u.max, 0) * 100)}%"></u></div>` + Object.entries(m).map(([t, n]) => t === 'her' ? G.hero.H.n : U[t].n + ' x' + n).join(', '); }
  else {
    const her = b.t === 'her', n = her ? G.hero.H.n + ' · nivel ' + G.hero.lv : b.boss || (b.k === 'u' ? U : B)[b.t].n; h = `<h3>${n}${b.team ? ' enemigo' : ''}</h3><div class="hp"><u style="width:${Math.round(b.hp / b.max * 100)}%"></u></div>`;
    if (her) h += `Vida ${Math.ceil(b.hp)}/${Math.round(b.max)} · Ataque ${Math.round(atkOf(b))}<br>${G.hero.lv < 12 ? 'Experiencia ' + Math.floor(G.hero.xp) + '/' + G.hero.lv * 70 : 'Nivel máximo'} · Puntos ${G.hero.pts}`; else if (b.k === 'u') h += `Vida ${Math.ceil(b.hp)}/${Math.round(b.max)} · Ataque ${Math.round(atkOf(b))}<br>` + (b.t === 'vil' ? { gat: 'Recogiendo ' + (RES[b.o.r] || '').toLowerCase(), bld: 'Construyendo', idle: 'Sin trabajo', move: 'De camino' }[b.o.k] || '' : U[b.t].d);
    else if (b.pr < 1) h += `En obras: ${Math.floor(b.pr * 100)}%`; else if (!b.team && b.q.length) h += `${b.q[0].k === 'u' ? 'Entrenando' : b.q[0].k === 'a' ? 'Avanzando de era' : 'Investigando'}: ${Math.ceil(b.q[0].left)} s<div id="qq">${b.q.map((q, i) => `<button data-x="${i}" title="Cancelar" aria-label="Cancelar">${q.k === 'u' ? `<img alt="" src="${portrait(q.t)}">` : `<i>${ico(q.k === 'a' ? 'up' : TECH[q.t].ic)}</i>`}${i ? '' : '<u></u>'}</button>`).join('')}</div>`; else h += b.t === 'gra' ? workers(b) + ' de 3 aldeanos' : b.t === 'tem' && !b.team ? workers(b) + ' aldeanos rezando' : B[b.t].d;
  } html('inf', h); const u = $('inf').querySelector('#qq u'); if (u && b.q && b.q[0]) u.style.width = (1 - b.q[0].left / b.q[0].tot) * 100 + '%';
  cmds = listCmds(); const box = $('cmd'); while (box.children.length > cmds.length) box.lastChild.remove(); while (box.children.length < cmds.length) { const e = document.createElement('button'); e.dataset.i = box.children.length; box.append(e); }
  cmds.forEach((k, i) => { const e = box.children[i], no = k.no || k.lock || (k.c && !can(0, k.c)), cl = no ? 'no' : k.on ? 'on' : '', t = (k.im ? `<img alt="" src="${portrait(k.im)}">` : `<i>${ico(k.ic)}</i>`) + `<em>${k.n}</em><div class="c">${k.lock ? k.lock : k.c ? Object.keys(k.c).map(q => `<span class="${r[q] < k.c[q] ? 'f' : ''}"><i>${ico(q)}</i>${k.c[q]}</span>`).join('') : k.x || ''}</div>`; if (e._h !== t) { e._h = t; e.innerHTML = t; } if (e.className !== cl) e.className = cl; });
  const H = G.hero, pb = $('pow'), sig = tm.pw.join() + H.sk.slice(0, 2).map(x => x > 0).join(); if (pb._s !== sig) { pb._s = sig; pb.innerHTML = tm.pw.map(p => `<button data-p="${p}" aria-label="${PW[p].n}">${ico(PW[p].ic)}<u></u><s></s></button>`).join('') + [0, 1].filter(i => H.sk[i]).map(i => `<button data-h="${i}" aria-label="${SKILLS[i].n}" style="border-color:#ffcf4d">${ico(SKILLS[i].ic)}<u></u><s></s></button>`).join(''); }
  for (const e of pb.children) { const p = e.dataset.p, cd = p ? tm.cds[p] || 0 : H.cd[e.dataset.h], tot = p ? PW[p].cd * tm.bon.pcd : SKILLS[e.dataset.h].cd, q = e.querySelector('u'), t = cd > 0 ? Math.ceil(cd) : p ? PW[p].v : ''; q.style.transform = `scaleY(${clamp(cd / tot, 0, 1)})`; const l = e.querySelector('s'); if (l.textContent !== String(t)) l.textContent = t; e.className = ui.mode && ui.mode.id === p && p ? 'on' : (p && r.v < PW[p].v) || !(p || G.heroU) ? 'no' : ''; }
  html('quick', `<button data-q="hero" title="Héroe (espacio)" aria-label="Héroe">${ico('crown')}${H.dead > 0 ? `<s>${Math.ceil(H.dead)}</s>` : H.pts ? `<s>${H.pts}</s>` : ''}</button><button data-q="army" title="Todo el ejército" aria-label="Todo el ejército">${ico('army')}</button><button data-q="idle" title="Aldeano sin trabajo (.)" aria-label="Aldeano sin trabajo">${ico('idle')}${c.i ? `<s>${c.i}</s>` : ''}</button><button data-q="ago" title="Ágora" aria-label="Ir al Ágora">${ico('v')}</button><button data-q="box" class="${boxTool ? 'on' : ''}" title="Seleccionar grupo" aria-label="Seleccionar grupo">${ico('box')}</button>`);
}

/* ---------- bucle principal ---------- */
let last = 0, acc = 0, hT = 0;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (t - last) / 1000 || 0); last = t; if (!G || $('game').hidden) return; Snd.music();
  if (!paused) { acc = Math.min(acc + dt * spd, 0.25); while (acc >= 1 / 30) { acc -= 1 / 30; update(1 / 30); } let v = 620 * dt / cam.z, x = 0, y = 0; if (keys.ArrowLeft) x--; if (keys.ArrowRight) x++; if (keys.ArrowUp) y--; if (keys.ArrowDown) y++; if (mouse && !drag && $('modal').hidden) { if (mouse[0] < 10) x--; if (mouse[0] > VW - 10) x++; if (mouse[1] > VH - 6) y++; } cam.x += x * v; cam.y += y * v; }
  cam.x = clamp(cam.x, -WORLD * K, WORLD * K); cam.y = clamp(cam.y, 0, WORLD * K); pings.forEach(p => { p.t += dt; }); pings = pings.filter(p => p.t < 6); draw(ui, t); if ((hT -= dt) <= 0) { hT = 0.15; hud(); drawMini(pings); }
}
document.addEventListener('mousemove', e => { if (e.target !== cv) mouse = e.clientY > VH - 6 || e.clientX < 10 || e.clientX > VW - 10 ? [e.clientX, e.clientY] : null; }); document.documentElement.addEventListener('mouseleave', () => { mouse = null; });
addEventListener('resize', () => { resize(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && G && !paused && $('modal').hidden) pause(true); });
resize(); menu(); requestAnimationFrame(frame);
}
