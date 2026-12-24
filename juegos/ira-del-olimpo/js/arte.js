// Dibujo: todo se genera por código y se guarda en lienzos para que vaya fluido.
const T = 32, K = 0.8;                       // tamaño de casilla y escala isométrica
const ix = (x, y) => (x - y) * K, iy = (x, y) => (x + y) * K / 2;
const TEAM = [{ a: '#2458c9', b: '#173a8c', c: '#6d9bff' }, { a: '#b8262a', b: '#74141b', c: '#ff7a6b' }];
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

const ICON = {
  f: '<path d="M12 22V9M12 12c-4 0-5-3-5-5 3 0 5 2 5 5zm0 0c4 0 5-3 5-5-3 0-5 2-5 5zm0 5c-4 0-5-3-5-5 3 0 5 2 5 5zm0 0c4 0 5-3 5-5-3 0-5 2-5 5zM12 8c-2-2-2-4 0-6 2 2 2 4 0 6z"/>',
  w: '<path d="M4 9h13v7H4z"/><circle cx="17.500" cy="12.500" r="3.500"/><path d="M7 11.500h5M8 14h5"/>',
  g: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7l1.600 3.300 3.600.5-2.600 2.500.6 3.600L12 15.200l-3.200 1.700.6-3.600-2.600-2.500 3.600-.5z"/>',
  v: '<path d="M6 20h12M8 17h8l1.500-6h-11zM12 11c-3-3-1-5 0-8 1 3 3 5 0 8z"/>',
  pop: '<circle cx="12" cy="7" r="4"/><path d="M4 21c0-5 3-8 8-8s8 3 8 8z"/>',
  sword: '<path d="M19 3l-9 11 2 2L21 5V3zM8 13l4 4M9 16l-5 5"/>',
  shield: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v5M12 16v5M3 12h5M16 12h5"/>',
  bow: '<path d="M7 3c9 2 12 9 12 14M7 3l12 14M4 20l11-11M4 16v4h4"/>',
  boot: '<path d="M8 3h6v9l6 4v4H7zM7 6L2 5M7 9L3 9M7 12l-3 1"/>',
  beast: '<path d="M7 9C3 9 3 5 3 3c2 3 4 3 5 3h8c1 0 3 0 5-3 0 2 0 6-4 6v5l-3 6h-4l-3-6z"/><path d="M10 12h.1M14 12h.1M10.500 17h3"/>',
  bolt: '<path d="M14 2L5 14h6l-2 8 10-13h-6z"/>',
  wave: '<path d="M2 18c4 0 3-11 11-11 5 0 7 4 4 6-2 1-4-1-3-2-5 1-3 7 8 7M2 21h20"/>',
  skull: '<path d="M5 11a7 7 0 0114 0c0 3-1 4-3 5v4H8v-4c-2-1-3-2-3-5z"/><path d="M9 11h.1M15 11h.1M12 14v1M10.500 20v-2M13.500 20v-2"/>',
  heart: '<path d="M12 20C4 14 3 10 3 8a4.500 4.500 0 019-1 4.500 4.500 0 019 1c0 2-1 6-9 12z"/>',
  cup: '<path d="M5 4h14c0 6-3 9-7 9S5 10 5 4zM12 13v6M8 20h8M5 6H2c0 3 2 4 4 4M19 6h3c0 3-2 4-4 4"/>',
  meteor: '<circle cx="8" cy="16" r="5"/><path d="M10 9l8-7M13 12l8-7M15 16l5-4"/>',
  quake: '<path d="M3 20l5-8 3 3 3-10 3 9 4 6zM12 20l-1-5"/>',
  horn: '<path d="M3 13c7 0 10-3 15-9l3 8c-4 5-10 8-15 7zM6 13v6"/>',
  crown: '<path d="M3 18L4 8l5 4 3-7 3 7 5-4 1 10z"/>',
  hammer: '<path d="M5 4h11l3 4h-6v3H5zM8 11h4v10H8z"/>',
  up: '<path d="M12 3l8 9h-5v9H9v-9H4z"/>',
  flag: '<path d="M6 22V3l13 4-13 5"/>',
  army: '<path d="M3 21L15 9M15 3h6v6zM21 21L9 9M3 3h6L3 9z"/>',
  idle: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>',
  box: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/>',
  x: '<path d="M5 5l14 14M19 5L5 19"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  star: '<path d="M12 2l3 7 7 .6-5.400 4.700L18.300 22 12 18l-6.300 4 1.700-7.700L2 9.600 9 9z"/>',
};
const ico = (n, fill) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${fill || 'none'}" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round">${ICON[n]}</svg>`;

/* ---------- primitivas ---------- */
const poly = (c, p, col) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fillStyle = col; c.fill(); };
const P = (x, y, z) => [ix(x, y), iy(x, y) - z];
const line = (c, x0, y0, x1, y1, w, col) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
const circ = (c, x, y, r, col) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill(); };
const ell = (c, x, y, a, b, col, rot = 0) => { c.beginPath(); c.ellipse(x, y, a, b, rot, 0, 7); c.fillStyle = col; c.fill(); };

const MAR = ['#fffaf0', '#e9dcc6', '#c4b093'], WALL = ['#fdf3e2', '#f3e3c9', '#cdb491'], WOOD = ['#b98550', '#99683a', '#70482a'];
function box(c, x0, y0, x1, y1, z0, z1, m) {
  poly(c, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], m[1]);
  poly(c, [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)], m[2]);
  poly(c, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], m[0]);
}
function gable(c, x0, y0, x1, y1, z, h, t, ped) {
  const m = (y0 + y1) / 2;
  poly(c, [P(x0, y0, z), P(x1, y0, z), P(x1, m, z + h), P(x0, m, z + h)], t.b);
  poly(c, [P(x0, y1, z), P(x1, y1, z), P(x1, m, z + h), P(x0, m, z + h)], t.a);
  for (let i = 1; i < 8; i++) { const x = x0 + (x1 - x0) * i / 8, a = P(x, y1, z), b = P(x, m, z + h); line(c, a[0], a[1], b[0], b[1], 0.8, t.b); }
  poly(c, [P(x1, y0, z), P(x1, y1, z), P(x1, m, z + h)], ped || MAR[1]);
  const a = P(x1, y1, z), b = P(x1, m, z + h), d = P(x1, y0, z), e = P(x0, m, z + h);
  line(c, a[0], a[1], b[0], b[1], 2, MAR[0]); line(c, b[0], b[1], d[0], d[1], 2, MAR[0]); line(c, e[0], e[1], b[0], b[1], 2, t.c);
}
function cols(c, x0, y0, x1, y1, z0, z1, n, w = 4) {
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1), a = P(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, z0), h = z1 - z0;
    line(c, a[0], a[1], a[0], a[1] - h, w, MAR[0]); line(c, a[0] + w * 0.3, a[1], a[0] + w * 0.3, a[1] - h, w * 0.4, MAR[2]);
    line(c, a[0] - w * 0.8, a[1] - h, a[0] + w * 0.8, a[1] - h, 2, MAR[0]);
  }
}
function banner(c, x, y, z, h, t) {
  const p = P(x, y, z); line(c, p[0], p[1], p[0], p[1] - h, 1.6, '#4a2f1c');
  poly(c, [[p[0], p[1] - h], [p[0] + 13, p[1] - h + 3], [p[0] + 9, p[1] - h + 7], [p[0] + 13, p[1] - h + 12], [p[0], p[1] - h + 11]], t.a);
}
function door(c, x, y, z, w, h, side, col = '#4b2c1a') { // side 0: cara izquierda (y1), 1: cara derecha (x1)
  const q = side ? [P(x, y - w, z), P(x, y + w, z), P(x, y + w, z + h), P(x, y - w, z + h)] : [P(x - w, y, z), P(x + w, y, z), P(x + w, y, z + h), P(x - w, y, z + h)];
  poly(c, q, col);
}
function amph(c, x, y, z, s = 1) { const p = P(x, y, z); ell(c, p[0], p[1] - 5 * s, 3.4 * s, 5 * s, '#c65f32'); ell(c, p[0], p[1] - 5 * s, 3.4 * s, 1.2 * s, '#2a150d'); line(c, p[0], p[1] - 9 * s, p[0], p[1] - 12 * s, 2.4 * s, '#c65f32'); }

const BDRAW = {
  ago(c, t, h) {
    box(c, -h, -h, h, h, 0, 5, MAR); box(c, -h + 6, -h + 6, h - 6, h - 6, 5, 10, MAR);
    box(c, -42, -44, 28, 20, 10, 40, WALL); door(c, 28, -12, 10, 8, 22, 1);
    cols(c, -44, 26, 36, 26, 10, 42, 7); cols(c, 36, -46, 36, 26, 10, 42, 6);
    box(c, -48, -50, 40, 30, 42, 48, MAR); gable(c, -50, -52, 42, 32, 48, 26, t);
    const p = P(42, -10, 56); circ(c, p[0], p[1], 5, t.a); circ(c, p[0], p[1], 2, MAR[0]);
    banner(c, -50, 50, 10, 36, t); banner(c, 50, 50, 10, 36, t); amph(c, 10, 48, 10, 1.2); amph(c, 20, 50, 10, 1.2);
    const f = P(-20, 46, 10); ell(c, f[0], f[1] - 7, 9, 3.4, MAR[2]); line(c, f[0], f[1], f[0], f[1] - 6, 4, MAR[1]); ell(c, f[0], f[1] - 8, 7, 2.2, '#3cc0cf');
  },
  cas(c, t) {
    box(c, -24, -22, 22, 22, 0, 24, WALL); door(c, 4, 22, 0, 6, 16, 0); door(c, 22, 4, 10, 5, 8, 1, t.a); door(c, -14, 22, 10, 4, 8, 0, t.a);
    gable(c, -27, -26, 25, 26, 24, 17, t, WALL[1]); amph(c, 27, 24, 0);
  },
  alm(c, t) {
    box(c, -26, -26, 26, 26, 0, 4, WOOD); box(c, -24, -24, 12, 6, 4, 22, WALL); door(c, -6, 6, 4, 7, 14, 0);
    gable(c, -28, -28, 16, 10, 22, 13, t, WALL[1]);
    for (let i = 0; i < 3; i++) { const p = P(18, -14 + i * 7, 6), q = P(26, -14 + i * 7, 6); line(c, p[0] - 8, p[1] - 5, q[0], q[1], 6, WOOD[i % 2]); circ(c, q[0], q[1], 3, '#e2b37a'); }
    amph(c, -14, 22, 4, 1.2); amph(c, -4, 23, 4, 1.2); amph(c, 6, 22, 4, 1.2);
  },
  cua(c, t) {
    box(c, -46, -46, 46, 46, 0, 3, ['#d8b27c', '#b98d58', '#94683d']);
    box(c, -44, -44, 14, -4, 3, 32, WALL); gable(c, -48, -48, 18, 0, 32, 17, t, WALL[1]); door(c, -14, -4, 3, 7, 20, 0);
    box(c, 20, -44, 44, 10, 3, 24, WALL); gable(c, 18, -48, 47, 12, 24, 12, t, WALL[1]);
    [[-32, -4], [4, -4]].forEach(([x, y]) => { const p = P(x, y, 20); circ(c, p[0], p[1], 6, t.a); circ(c, p[0], p[1], 3, MAR[0]); });
    [[-28, 28], [0, 32]].forEach(([x, y]) => { const p = P(x, y, 3); line(c, p[0], p[1], p[0], p[1] - 20, 3, WOOD[2]); line(c, p[0] - 7, p[1] - 13, p[0] + 7, p[1] - 13, 3, WOOD[1]); circ(c, p[0], p[1] - 21, 4, '#d9b36c'); });
    banner(c, 42, 42, 3, 34, t);
  },
  tor(c, t) {
    box(c, -24, -24, 24, 24, 0, 8, WALL); box(c, -17, -17, 17, 17, 8, 58, WALL); door(c, 0, 17, 8, 5, 14, 0); door(c, 17, 0, 34, 3, 10, 1); door(c, 0, 17, 34, 3, 10, 0);
    box(c, -21, -21, 21, 21, 58, 66, [t.c, t.a, t.b]);
    [[-18, 18], [0, 18], [18, 18], [18, 0], [18, -18]].forEach(([x, y]) => box(c, x - 4, y - 4, x + 4, y + 4, 66, 72, WALL)); banner(c, 0, 0, 66, 26, t);
  },
  tem(c, t) {
    box(c, -47, -47, 47, 47, 0, 4, MAR); box(c, -42, -42, 42, 42, 4, 8, MAR); box(c, -37, -37, 37, 37, 8, 12, MAR);
    box(c, -26, -26, 22, 22, 12, 42, ['#fff', '#f2c98e', '#c98a50']); door(c, 22, -2, 12, 7, 22, 1, '#ff9d3c');
    cols(c, -33, 32, 32, 32, 12, 46, 6, 5); cols(c, 32, -33, 32, 32, 12, 46, 6, 5);
    box(c, -37, -37, 37, 37, 46, 52, MAR); gable(c, -39, -39, 39, 39, 52, 24, t);
    const p = P(39, 0, 60); circ(c, p[0], p[1], 5, '#ffcf4d');
    [[44, 44], [-44, 44], [44, -44]].forEach(([x, y]) => { const q = P(x, y, 4); line(c, q[0], q[1], q[0], q[1] - 10, 3, '#4a2f1c'); ell(c, q[0], q[1] - 13, 3.5, 6, '#ff8a2b'); ell(c, q[0], q[1] - 12, 1.8, 3.5, '#ffe27a'); });
  },
  for(c, t) {
    box(c, -44, -44, 44, 44, 0, 3, ['#b9a184', '#94795b', '#6d5640']); box(c, -40, -40, 16, 16, 3, 30, ['#c9b9a2', '#b3a189', '#857159']);
    gable(c, -44, -44, 20, 20, 30, 17, t, '#a08c72'); door(c, -10, 16, 3, 11, 18, 0, '#ff7a24'); door(c, -10, 16, 3, 6, 11, 0, '#ffd45c');
    box(c, 22, -38, 40, -20, 3, 56, ['#5b4a3c', '#8d7a66', '#66533f']);
    const a = P(26, 24, 3); poly(c, [[a[0] - 10, a[1] - 12], [a[0] + 9, a[1] - 12], [a[0] + 5, a[1] - 7], [a[0] + 5, a[1]], [a[0] - 5, a[1]], [a[0] - 5, a[1] - 7]], '#3a3532'); banner(c, -40, 40, 3, 32, t);
  },
  mer(c, t) {
    box(c, -46, -46, 46, 46, 0, 3, ['#e6cfa6', '#c4a878', '#9b8056']);
    const st = (x, y, w, d, a) => { box(c, x, y, x + w, y + d, 3, 13, WOOD); [[x, y + d], [x + w, y + d], [x + w, y]].forEach(q => { const p = P(q[0], q[1], 13); line(c, p[0], p[1], p[0], p[1] - 16, 2, WOOD[2]); }); for (let i = 0; i < 6; i++) { const u = x - 3 + (w + 6) * i / 6, v = x - 3 + (w + 6) * (i + 1) / 6; poly(c, [P(u, y - 3, 38), P(v, y - 3, 38), P(v, y + d + 5, 26), P(u, y + d + 5, 26)], i % 2 ? '#fff6e4' : a); } };
    st(-40, -38, 36, 22, t.a); st(4, -38, 36, 22, '#e08a2c'); st(-38, 8, 40, 20, '#e08a2c');
    amph(c, 20, 20, 3, 1.5); amph(c, 32, 16, 3, 1.5); amph(c, 28, 32, 3, 1.5); banner(c, 42, 42, 3, 36, t);
  },
  tal(c, t) {
    box(c, -45, -45, 45, 45, 0, 3, ['#cda56f', '#a47c4b', '#7a5833']); box(c, -42, -42, 18, 4, 3, 28, WOOD); gable(c, -46, -46, 22, 8, 28, 16, t, WOOD[1]); door(c, -12, 4, 3, 14, 20, 0, '#3a2215');
    [[28, 0], [28, 26]].forEach(([x, y]) => { const p = P(x, y, 12); circ(c, p[0], p[1], 10, WOOD[2]); circ(c, p[0], p[1], 7, WOOD[0]); line(c, p[0] - 8, p[1], p[0] + 8, p[1], 2, WOOD[2]); line(c, p[0], p[1] - 8, p[0], p[1] + 8, 2, WOOD[2]); });
    for (let i = 0; i < 3; i++) { const p = P(-34, 18 + i * 8, 6), q = P(4, 18 + i * 8, 6); line(c, p[0], p[1], q[0], q[1], 6, WOOD[i % 2]); } banner(c, -42, 42, 3, 34, t);
  },
  gra(c, t) {
    box(c, -46, -46, 46, 46, 0, 2, ['#a8713f', '#8a5a30', '#6e4524']);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const p = P(-40 + i * 10, -40 + j * 10, 2); line(c, p[0], p[1], p[0] - 1, p[1] - 8, 2, (i + j) % 3 ? '#e8bf4a' : '#c99a2e'); circ(c, p[0] - 1, p[1] - 9, 2, '#f7da79'); }
    banner(c, -44, 44, 2, 22, t);
  },
};
// Caja visible de un dibujo [x, y, ancho, alto], en píxeles del lienzo
function bbox(cv) {
  const w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data; let a = w, b = h, e = 0, f = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 90) { if (x < a) a = x; if (x > e) e = x; if (y < b) b = y; if (y > f) f = y; } return [a, b, e - a + 1, f - b + 1];
}
const bcache = {};
function bSprite(type, team) {
  const k = type + team; if (bcache[k]) return bcache[k];
  const s = B[type].s, w = s * T * K * 2 + 40, h = s * T * K + 130, cv = mk(w * 2, h * 2), c = cv.getContext('2d');
  c.scale(2, 2); c.lineCap = 'butt'; c.translate(w / 2, h - s * T * K / 2 - 10);
  if (type !== 'gra') poly(c, [P(-s * 16, s * 16, 0), P(s * 16, s * 16, 0), P(s * 16 + 18, s * 16 - 18, 0), P(s * 16 + 18, -s * 16 - 8, 0), P(s * 16, -s * 16, 0)], 'rgba(30,20,10,.25)');
  BDRAW[type](c, TEAM[team], s * 16);
  const oy = h - s * T * K / 2 - 10; return bcache[k] = { cv, w, h, ox: w / 2, oy, top: oy - bbox(cv)[1] / 2 };
}

/* ---------- unidades: 4 pasos al andar (0-3) y 2 de ataque (4-5) ---------- */
const SKIN = '#d99a6c', SKD = '#b0744a';
function limb(c, x0, y0, x1, y1, w, col) { c.lineCap = 'round'; line(c, x0, y0, x1, y1, w, col); }
function man(c, t, fr, o) {
  const s = fr < 4 ? Math.sin(fr * Math.PI / 2) * 4 : 0, bob = fr % 2 ? -0.8 : 0, sk = o.skin || SKIN;
  limb(c, -1.5, -9, -2 - s, 0, 3.2, o.leg || SKD); limb(c, 1.5, -9, 2.5 + s, 0, 3.2, sk);
  if (o.cape) poly(c, [[-3, -20 + bob], [2, -20 + bob], [-3, -5], [-10 - s * 0.4, -4]], o.cape);
  poly(c, [[-5, -20 + bob], [5, -20 + bob], [6, -7], [-6, -7]], o.body); poly(c, [[1, -20 + bob], [5, -20 + bob], [6, -7], [1.500, -7]], 'rgba(0,0,0,.16)');
  if (o.belt) line(c, -5.500, -12, 5.500, -12, 2, o.belt);
  circ(c, 1, -24.500 + bob, 4.400, sk);
  if (o.helm) { c.beginPath(); c.arc(0.500, -25 + bob, 5, Math.PI * 0.95, Math.PI * 2.05); c.fillStyle = o.helm; c.fill(); c.fillRect(-4.500, -26 + bob, 3.500, 6); c.fillRect(4, -26 + bob, 1.500, 5); }
  if (o.crest) { c.beginPath(); c.moveTo(6, -29 + bob); c.quadraticCurveTo(0, -37 + bob, -6, -30 + bob); c.lineTo(-7, -23 + bob); c.lineTo(-4, -28 + bob); c.quadraticCurveTo(0, -31 + bob, 4, -28 + bob); c.closePath(); c.fillStyle = o.crest; c.fill(); }
  if (o.hair) { c.beginPath(); c.arc(0, -25.500 + bob, 4.900, Math.PI * 0.8, Math.PI * 1.9); c.fillStyle = o.hair; c.fill(); }
  if (o.beard) ell(c, 2.500, -21 + bob, 3, 3, o.beard);
  const a = fr === 4 ? -2 : fr === 5 ? 0.25 : -0.9 + s * 0.05; // ángulo del brazo del arma
  const hx = 3 + Math.cos(a) * 7, hy = -17 + bob + Math.sin(a) * 6;
  c.save(); c.translate(hx, hy); if (o.wep) o.wep(c, fr, a); c.restore();
  limb(c, 3, -18 + bob, hx, hy, 3, sk);
  if (o.shield) { circ(c, -3, -14 + bob, 6.800, '#e6b85a'); circ(c, -3, -14 + bob, 5.500, o.shield); circ(c, -3, -14 + bob, 2, '#fff3da'); }
}
const spear = (c, fr) => { c.rotate(fr === 5 ? 0.1 : fr === 4 ? -0.5 : -1.25); limb(c, -11, 0, 17, 0, 1.800, '#6b4424'); poly(c, [[16, -2.500], [23, 0], [16, 2.500]], '#eef2f5'); };
const blade = (c, fr) => { c.rotate(fr === 5 ? 0.3 : fr === 4 ? -2 : -1); limb(c, 0, 0, 14, 0, 3, '#eef2f5'); limb(c, 1, -3, 1, 3, 2, '#e6b85a'); };
const axe = (c, fr) => { c.rotate(fr === 5 ? 0.5 : fr === 4 ? -2.200 : -1.100); limb(c, -5, 0, 16, 0, 2.400, '#6b4424'); poly(c, [[10, 0], [13, -8], [19, -7], [17, 0], [19, 7], [13, 8]], '#dfe6ea'); };
const club = (c, fr) => { c.rotate(fr === 5 ? 0.5 : fr === 4 ? -2.200 : -1.200); poly(c, [[-3, -1.500], [16, -4.500], [19, 0], [16, 4.500], [-3, 1.500]], '#7a5130'); };
const bowW = (c, fr) => { c.beginPath(); c.arc(-3, 0, 10, -1.150, 1.150); c.lineWidth = 2; c.strokeStyle = '#6b3f1d'; c.stroke(); const p = fr === 4 ? -6 : 1; c.beginPath(); c.moveTo(1, -9); c.lineTo(p, 0); c.lineTo(1, 9); c.lineWidth = 0.800; c.strokeStyle = '#fff'; c.stroke(); if (fr === 4) limb(c, p, 0, 10, 0, 1.200, '#eee'); };
const tool = (c, fr) => { c.rotate(fr === 5 ? 0.6 : fr === 4 ? -2 : -1); limb(c, -3, 0, 11, 0, 1.800, '#6b4424'); poly(c, [[9, -5], [13, -4], [13, 3], [9, 2]], '#cdd6da'); };

const UDRAW = {
  vil: (c, t, f) => man(c, t, f, { body: '#fbefd8', belt: t.a, hair: '#4a2c18', wep: tool }),
  hop: (c, t, f) => man(c, t, f, { body: '#c98f3f', belt: t.b, helm: '#d9a648', crest: t.a, shield: t.a, wep: spear }),
  arq: (c, t, f) => man(c, t, f, { body: t.a, belt: '#fff0cf', hair: '#2e1a10', wep: bowW, cape: t.b }),
  esq: (c, t, f) => { man(c, t, f, { body: '#4b4640', skin: '#f1ead8', leg: '#d8cfb8', wep: blade, shield: t.b }); circ(c, 3, -25, 1.200, '#5dffb0'); circ(c, -0.500, -25, 1.200, '#5dffb0'); for (let i = 0; i < 3; i++) line(c, -3, -17 + i * 3, 4, -17 + i * 3, 1.200, '#f1ead8'); },
  cab(c, t, f) {
    const s = f < 4 ? Math.sin(f * Math.PI / 2) * 5 : 0;
    [[-9, s], [-6, -s], [8, -s], [11, s]].forEach(([x, k], i) => limb(c, x, -9, x + k, 0, 3, i % 2 ? '#7a4a26' : '#5b3519'));
    ell(c, 1, -12, 13, 6, '#8d5630'); limb(c, 10, -14, 16, -23, 6, '#8d5630'); ell(c, 19, -24, 5, 3, '#8d5630', 0.4); limb(c, 8, -18, 13, -27, 2.500, '#2e1a10'); limb(c, -12, -13, -17, -5, 3, '#2e1a10');
    ell(c, 0, -14, 7, 4.500, t.a);
    c.save(); c.translate(0, -11); c.scale(0.92, 0.92); man(c, t, f < 4 ? 0 : f, { body: '#c98f3f', belt: t.b, helm: '#d9a648', crest: t.a, wep: spear, cape: t.b }); c.restore();
  },
  cat(c, t, f) {
    [[-11, 0], [11, 0]].forEach(([x]) => { circ(c, x, -6, 6.500, '#4b2c1a'); circ(c, x, -6, 4, '#a87443'); });
    poly(c, [[-17, -13], [17, -13], [17, -8], [-17, -8]], '#99683a'); line(c, 0, -13, 0, -25, 4, '#70482a'); poly(c, [[-15, -13], [-9, -13], [-9, -10], [-15, -10]], t.a);
    const a = f === 5 ? -0.7 : -2.6; c.save(); c.translate(0, -15); c.rotate(a); limb(c, -5, 0, 22, 0, 3.200, '#c08c52'); circ(c, 23, 0, 4.500, '#70482a'); if (f !== 5) circ(c, 23, -3, 4, '#8b8680'); c.restore();
  },
  min(c, t, f) {
    man(c, t, f, { body: '#7a4526', skin: '#8b5230', leg: '#5a3219', belt: t.a, wep: axe }); ell(c, 0, -17, 7.500, 5, '#8b5230'); ell(c, 4, -24, 5, 3.600, '#a86a42', 0.3); circ(c, 2, -26, 0.900, '#ff4a2a');
    c.lineCap = 'round'; c.lineWidth = 2.400; c.strokeStyle = '#fbefd0'; c.beginPath(); c.arc(-4, -31, 4, 0.8, 3.6); c.stroke(); c.beginPath(); c.arc(6, -31, 4, -0.5, 2.300); c.stroke(); line(c, -6, -9, 6, -9, 3, t.a);
  },
  tri(c, t, f) {
    const s = f < 4 ? Math.sin(f * Math.PI / 2) * 2 : 0;
    c.beginPath(); c.moveTo(-5, -12); c.quadraticCurveTo(-4, -1, -11 + s, -1); c.lineTo(-18 + s, -6); c.lineTo(-17 + s, 2); c.quadraticCurveTo(4, 5, 6, -12); c.closePath(); c.fillStyle = '#168f8a'; c.fill();
    c.save(); c.beginPath(); c.rect(-30, -60, 70, 52); c.clip(); man(c, t, f < 4 ? 0 : f, { body: '#4fc0b0', skin: '#6fd3c0', belt: t.a, hair: '#0c5a63', beard: '#0c5a63', wep: (k, r) => { k.rotate(r === 5 ? 0 : r === 4 ? -0.6 : -1.300); limb(k, -10, 0, 17, 0, 2, '#e6b85a');[-4, 0, 4].forEach(y => limb(k, 16, y, 23, y, 1.500, '#e6b85a')); limb(k, 16, -4, 16, 4, 1.500, '#e6b85a'); } }); c.restore();
  },
  cer(c, t, f) {
    const s = f < 4 ? Math.sin(f * Math.PI / 2) * 5 : 0;
    [[-10, s], [-7, -s], [7, -s], [10, s]].forEach(([x, k]) => limb(c, x, -8, x + k, 0, 3.400, '#2b2025')); ell(c, 0, -12, 13, 6.500, '#3d2e34'); limb(c, -12, -13, -19, -20, 2.600, '#3d2e34');
    [[13, -21], [18, -15], [9, -26]].forEach(([x, y], i) => { const o = f === 5 ? 3 : 0; limb(c, 8, -14, x, y, 5, '#3d2e34'); ell(c, x + 3 + o, y, 5.500, 3.400, i % 2 ? '#4c3a41' : '#3d2e34', 0.2); poly(c, [[x - 2, y - 2], [x, y - 7], [x + 2, y - 2]], '#2b2025'); circ(c, x + 3 + o, y - 1, 1.100, '#ff8a2b'); });
    line(c, 7, -19, 12, -10, 3, t.a);
  },
  cic(c, t, f) {
    man(c, t, f, { body: '#a5763f', skin: '#c08a5c', leg: '#91633d', belt: t.a, wep: club }); ell(c, 0, -17, 7.500, 5, '#c08a5c'); line(c, -6, -20, 5, -9, 2.500, t.a); circ(c, 2.500, -25.500, 2.600, '#fff'); circ(c, 3.200, -25.500, 1.300, '#1c1108'); poly(c, [[1, -29], [2.500, -33], [4, -29]], '#efe0bd');
  },
  tit(c, t, f) {
    man(c, t, f, { body: '#54474a', skin: '#6b5b5c', leg: '#463a3d', wep: (k, r) => circ(k, 1, 0, 4.200, '#6b5b5c') }); poly(c, [[-9, -20], [8, -20], [7, -13], [-7, -13]], '#6b5b5c');
    limb(c, -7, -18, -9, -9, 4.500, '#54474a'); circ(c, -9, -8, 3, '#6b5b5c');
    [[-4, -19, 0, -13], [0, -13, 3, -8], [0, -13, -3, -9], [4, -18, 2, -14]].forEach(q => limb(c, ...q, 1.300, '#ff7a24')); circ(c, 3, -25, 1.200, '#ffd45c'); circ(c, -0.500, -25, 1.200, '#ffd45c');
    [[-4, -28], [0, -30], [4, -28]].forEach(([x, y]) => poly(c, [[x - 2, y], [x, y - 6], [x + 2, y]], '#3a2f32')); poly(c, [[-6, -10], [6, -10], [5, -5], [-5, -5]], t.b);
  },
  aquiles: (c, t, f) => man(c, t, f, { body: '#f0bd4c', belt: '#7a1f1f', helm: '#ffd66b', crest: '#fff6e0', shield: t.a, cape: t.a, wep: blade }),
  atalanta: (c, t, f) => { limb(c, -3, -25, -9, -15, 3, '#8c3a17'); man(c, t, f, { body: '#fff3da', belt: '#e6b85a', hair: '#8c3a17', cape: t.a, wep: bowW }); },
  heracles: (c, t, f) => { man(c, t, f, { body: '#c98a55', belt: t.a, hair: '#3a2012', beard: '#3a2012', cape: '#d8a14a', wep: club }); ell(c, 0, -18, 7, 4, SKIN); c.beginPath(); c.arc(0, -26, 5.600, Math.PI * 0.9, Math.PI * 1.950); c.fillStyle = '#d8a14a'; c.fill(); },
};
const ucache = {};
function uSprite(type, team, fr) {
  const k = type + team + fr; if (ucache[k]) return ucache[k];
  const sc = (U[type] || U.her).sc, w = 64 * sc, h = 56 * sc, q = 2.500, cv = mk(w * q, h * q), c = cv.getContext('2d');
  c.scale(q * sc, q * sc); c.translate(30, 48); UDRAW[type](c, TEAM[team], fr);
  return ucache[k] = { cv, w, h, ox: 30 * sc, oy: 48 * sc };
}

/* ---------- recursos naturales ---------- */
const rcache = {};
function rSprite(kind, v) {
  const k = kind + v; if (rcache[k]) return rcache[k];
  const w = kind === 'g' ? 120 : 64, h = kind === 'g' ? 90 : 84, cv = mk(w * 2, h * 2), c = cv.getContext('2d'); c.scale(2, 2); c.translate(w / 2, h - (kind === 'g' ? 28 : 16));
  if (kind === 'w') {
    ell(c, 8, 1, 17, 7, 'rgba(20,30,10,.28)');
    if (v < 2) { limb(c, 0, 2, 0, -8, 4, '#6b4424'); const g = v ? ['#2f6b3c', '#3f8a4a', '#5da85b'] : ['#26593a', '#357a48', '#4f9a58']; c.beginPath(); c.moveTo(0, -56 + v * 6); c.quadraticCurveTo(14, -22, 8, -4); c.quadraticCurveTo(0, 0, -8, -4); c.quadraticCurveTo(-14, -22, 0, -56 + v * 6); c.fillStyle = g[1]; c.fill(); c.beginPath(); c.moveTo(0, -56 + v * 6); c.quadraticCurveTo(14, -22, 8, -4); c.quadraticCurveTo(4, -2, 1, -2); c.fillStyle = g[0]; c.fill(); ell(c, -4, -24, 2.500, 11, g[2], 0.15); }
    else { limb(c, 0, 2, -2, -12, 5, '#7a5633'); limb(c, -1, -10, 8, -20, 3, '#7a5633'); const g = v === 2 ? ['#5d7a3a', '#7d9a4c', '#a3bb68'] : ['#4d7a35', '#6b9a41', '#93bd5c'];[[9, -22, 11], [-9, -22, 12], [0, -30, 14]].forEach(q => circ(c, q[0] + 2, q[1] + 3, q[2], g[0]));[[8, -24, 10], [-10, -24, 11], [-1, -32, 13]].forEach(q => circ(c, ...q, g[1]));[[-12, -28, 5], [-4, -37, 6], [6, -28, 4]].forEach(q => circ(c, ...q, g[2])); }
  } else if (kind === 'f') {
    ell(c, 3, 1, 15, 6, 'rgba(20,30,10,.25)');[[7, -7, 9], [-7, -7, 9], [0, -12, 10]].forEach(q => circ(c, ...q, '#3f7d3a'));[[-6, -10, 6], [2, -15, 6]].forEach(q => circ(c, ...q, '#5c9e4a'));[[-9, -6], [-3, -12], [4, -8], [9, -9], [1, -4], [-5, -3], [6, -15]].forEach(q => circ(c, ...q, 2.200, '#c2205a'));
  } else {
    poly(c, [[-48, 4], [-34, -20], [-18, -26], [-6, -42], [12, -38], [24, -22], [40, -16], [50, 4], [10, 24], [-14, 22]], '#8b7d72'); poly(c, [[-6, -42], [12, -38], [24, -22], [40, -16], [50, 4], [10, 24], [4, -10]], '#6a5d55');
    poly(c, [[-34, -20], [-18, -26], [-6, -42], [4, -10], [-22, -4]], '#a89a8c');[[-26, -4], [-8, -16], [14, -18], [26, -4], [2, 6], [-14, 10], [18, 10], [-36, -2]].forEach(([x, y], i) => { poly(c, [[x - 5, y], [x - 1, y - 6], [x + 5, y - 3], [x + 4, y + 4], [x - 2, y + 5]], '#f4bd2f'); poly(c, [[x - 5, y], [x - 1, y - 6], [x + 1, y - 1]], '#ffe88a'); });
  }
  return rcache[k] = { cv, w, h, ox: w / 2, oy: h - (kind === 'g' ? 28 : 16) };
}
// Retrato recortado para los botones de la interfaz
const pcache = {};
function portrait(type, team = 0) {
  const k = type + team; if (pcache[k]) return pcache[k];
  const s = B[type] ? bSprite(type, team) : uSprite(type, team, 0), cv = mk(112, 88), c = cv.getContext('2d'), q = bbox(s.cv), r = Math.min(108 / q[2], 86 / q[3]);
  c.drawImage(s.cv, ...q, 56 - q[2] * r / 2, 87 - q[3] * r, q[2] * r, q[3] * r);
  return pcache[k] = cv.toDataURL();
}
