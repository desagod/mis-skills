// Datos del juego: todo el equilibrio se ajusta en este archivo.
// Recursos: f = comida, w = madera, g = oro, v = favor divino
const RES = { f: 'Comida', w: 'Madera', g: 'Oro', v: 'Favor' };
const AGES = ['Arcaica', 'Clásica', 'Heroica', 'Mítica'];
const AGE_UP = [
  { c: { f: 350 }, time: 25, req: 'cua' },
  { c: { f: 650, g: 350 }, time: 35, req: 'tem' },
  { c: { f: 900, g: 800 }, time: 45, req: 'for' },
];

// cls: vil, inf, arq, cab, asedio, mito, heroe · rad: radio · sc: escala del dibujo
const U = {
  vil: { n: 'Aldeano', d: 'Recolecta y construye.', cls: 'vil', hp: 50, atk: 4, rng: 14, cd: 1.2, sp: 66, rad: 8, pop: 1, c: { f: 50 }, time: 8, sc: 1 },
  hop: { n: 'Hoplita', d: 'Infantería sólida. Fuerte contra jinetes.', cls: 'inf', hp: 125, atk: 11, rng: 14, cd: 1.1, sp: 62, rad: 9, pop: 1, c: { f: 50, w: 20 }, time: 9, sc: 1.05 },
  arq: { n: 'Arquero', d: 'Dispara de lejos. Fuerte contra hoplitas.', cls: 'arq', hp: 65, atk: 9, rng: 165, cd: 1.3, sp: 66, rad: 8, pop: 1, c: { w: 45, g: 25 }, time: 10, sc: 1, shot: 'arrow' },
  cab: { n: 'Jinete', d: 'Muy rápido. Fuerte contra arqueros.', cls: 'cab', hp: 150, atk: 14, rng: 16, cd: 1.1, sp: 112, rad: 12, pop: 2, c: { f: 70, g: 45 }, time: 13, age: 1, sc: 1.1 },
  cat: { n: 'Catapulta', d: 'Destroza edificios. Débil sin escolta.', cls: 'asedio', hp: 120, atk: 42, rng: 235, cd: 3.4, sp: 40, rad: 14, pop: 3, c: { w: 160, g: 110 }, time: 20, age: 2, sc: 1.2, shot: 'rock', splash: 42 },
  min: { n: 'Minotauro', d: 'Embiste a varios enemigos con su hacha.', cls: 'mito', hp: 380, atk: 30, rng: 18, cd: 1.4, sp: 66, rad: 13, pop: 3, c: { f: 150, v: 16 }, time: 18, age: 1, sc: 1.45, splash: 34 },
  tri: { n: 'Tritón', d: 'Lanza agua a presión a distancia.', cls: 'mito', hp: 290, atk: 26, rng: 140, cd: 1.4, sp: 66, rad: 12, pop: 3, c: { f: 150, v: 16 }, time: 18, age: 1, sc: 1.35, shot: 'water', splash: 28 },
  cer: { n: 'Cerbero', d: 'Tres cabezas, velocidad endiablada.', cls: 'mito', hp: 310, atk: 21, rng: 16, cd: 0.75, sp: 104, rad: 14, pop: 3, c: { f: 150, v: 16 }, time: 18, age: 1, sc: 1.3 },
  cic: { n: 'Cíclope', d: 'Gigante que aplasta grupos y muros.', cls: 'mito', hp: 850, atk: 58, rng: 22, cd: 1.9, sp: 52, rad: 17, pop: 5, c: { g: 220, v: 30 }, time: 28, age: 2, sc: 2, splash: 48 },
  tit: { n: 'Titán', d: 'La fuerza primigenia. Casi imparable.', cls: 'mito', hp: 2600, atk: 130, rng: 28, cd: 2.2, sp: 42, rad: 24, pop: 9, c: { g: 450, v: 65 }, time: 45, age: 3, sc: 2.9, splash: 70 },
  esq: { n: 'Esqueleto', d: 'Guerrero alzado del Inframundo.', cls: 'inf', hp: 80, atk: 9, rng: 14, cd: 1, sp: 70, rad: 8, pop: 0, c: {}, time: 1, sc: 1 },
  her: { n: 'Héroe', cls: 'heroe', hp: 420, atk: 24, rng: 16, cd: 0.9, sp: 82, rad: 10, pop: 0, c: {}, time: 1, sc: 1.25 },
};
// Ventajas: atacante -> objetivo
const COUNTER = { inf: { cab: 1.7 }, arq: { inf: 1.5 }, cab: { arq: 1.8, asedio: 2, vil: 1.4 }, heroe: { mito: 1.8 }, mito: { inf: 1.25, arq: 1.2 } };

const B = {
  ago: { n: 'Ágora', d: 'Corazón de tu ciudad. Si cae, pierdes.', s: 4, hp: 3600, cap: 15, atk: 14, rng: 230, cd: 1, units: ['vil'], drop: 1, c: { w: 500 }, time: 60 },
  cas: { n: 'Casa', d: '+10 de población.', s: 2, hp: 420, cap: 10, c: { w: 50 }, time: 9 },
  gra: { n: 'Granja', d: 'Comida infinita para 3 aldeanos.', s: 3, hp: 220, flat: 1, slots: 3, c: { w: 80 }, time: 10 },
  alm: { n: 'Almacén', d: 'Acorta viajes y mejora la recolección.', s: 2, hp: 450, drop: 1, c: { w: 60 }, time: 9, tech: ['tf', 'tw', 'tg'] },
  cua: { n: 'Cuartel', d: 'Entrena a tus soldados.', s: 3, hp: 950, units: ['hop', 'arq', 'cab'], c: { w: 130 }, time: 16, tech: ['ts'] },
  tor: { n: 'Torre', d: 'Dispara a los enemigos cercanos.', s: 2, hp: 800, atk: 15, rng: 230, cd: 1.1, c: { w: 80, g: 60 }, time: 16 },
  tem: { n: 'Templo', d: 'Reza para ganar favor. Invoca criaturas.', s: 3, hp: 900, units: ['@m', 'cic', 'tit'], c: { w: 120, g: 50 }, time: 18, tech: ['tv', 'tm'] },
  for: { n: 'Herrería', d: 'Mejora armas y armaduras.', s: 3, hp: 800, c: { w: 130, g: 40 }, time: 16, age: 1, tech: ['ta', 'td', 'tr'] },
  mer: { n: 'Mercado', d: 'Cambia unos recursos por otros.', s: 3, hp: 700, c: { w: 120 }, time: 14, age: 1 },
  tal: { n: 'Taller', d: 'Construye catapultas.', s: 3, hp: 800, units: ['cat'], c: { w: 160, g: 80 }, time: 18, age: 2 },
};
const BUILD_ORDER = ['cas', 'gra', 'alm', 'cua', 'tem', 'tor', 'for', 'mer', 'tal'];

// Mejoras dentro de la partida. El nivel n exige estar en la era n-1 (salvo e0: desde el principio)
const TECH = {
  tf: { n: 'Arados', d: '+20% de comida', max: 3, c: { w: 80, g: 30 }, time: 14, ic: 'f' },
  tw: { n: 'Hachas', d: '+20% de madera', max: 3, c: { f: 80, g: 30 }, time: 14, ic: 'w' },
  tg: { n: 'Picos', d: '+20% de oro', max: 3, c: { f: 80, w: 60 }, time: 14, ic: 'g' },
  ts: { n: 'Marcha', d: '+8% de velocidad del ejército', max: 3, c: { f: 100, g: 60 }, time: 16, ic: 'boot' },
  ta: { n: 'Filos', d: '+14% de ataque cuerpo a cuerpo', max: 3, c: { f: 110, g: 80 }, time: 20, ic: 'sword' },
  td: { n: 'Corazas', d: '-11% de daño recibido', max: 3, c: { f: 110, g: 80 }, time: 20, ic: 'shield' },
  tr: { n: 'Puntas', d: '+14% de daño y alcance a distancia', max: 3, c: { w: 110, g: 80 }, time: 20, ic: 'bow' },
  tv: { n: 'Ofrendas', d: '+30% de favor', max: 3, c: { f: 120, g: 60 }, time: 18, ic: 'v' },
  tm: { n: 'Icor', d: '+15% de vida y daño de criaturas', max: 3, c: { g: 150, v: 10 }, time: 22, ic: 'beast' },
};

const GODS = {
  zeus: { n: 'Zeus', t: 'Señor del rayo', d: 'Favor +25%. Infantería con +12% de ataque.', pw: 'rayo', m: 'min', need: 0 },
  posei: { n: 'Poseidón', t: 'Señor de los mares', d: 'Jinetes con +20% de vida. Edificios con +25% de vida.', pw: 'ola', m: 'tri', need: 2 },
  hades: { n: 'Hades', t: 'Señor del Inframundo', d: 'Arqueros con +15% de daño. 1 de cada 4 soldados caídos vuelve como esqueleto.', pw: 'almas', m: 'cer', need: 4 },
};
// Al avanzar de era eliges uno de los dos dioses menores
const MINOR = [
  [{ id: 'atenea', n: 'Atenea', d: 'Infantería con +18% de vida.', pw: 'cura' }, { id: 'hermes', n: 'Hermes', d: 'Jinetes y aldeanos se mueven un 15% más rápido.', pw: 'viento' }],
  [{ id: 'apolo', n: 'Apolo', d: 'Arqueros y torres con +18% de daño.', pw: 'flechas' }, { id: 'dioniso', n: 'Dioniso', d: 'Toda la recolección +12%.', pw: 'vino' }],
  [{ id: 'hefesto', n: 'Hefesto', d: 'Mejoras un 35% más baratas.', pw: 'oro' }, { id: 'ares', n: 'Ares', d: 'Todo el ejército con +12% de ataque.', pw: 'meteoro' }],
];
const PW = {
  rayo: { n: 'Rayo', d: '500 de daño a un objetivo.', v: 10, cd: 40, pt: 1, r: 46, ic: 'bolt' },
  ola: { n: 'Maremoto', d: 'Una ola golpea y empuja.', v: 12, cd: 55, pt: 1, r: 125, ic: 'wave' },
  almas: { n: 'Almas', d: 'Alza 6 esqueletos.', v: 10, cd: 45, pt: 1, r: 60, ic: 'skull' },
  cura: { n: 'Bendición', d: 'Cura a las tropas de la zona.', v: 8, cd: 45, pt: 1, r: 150, ic: 'heart' },
  viento: { n: 'Viento', d: 'Tu ejército va y golpea más rápido 15 s.', v: 10, cd: 70, ic: 'boot' },
  flechas: { n: 'Sol de Apolo', d: 'Lluvia de flechas ardientes.', v: 14, cd: 60, pt: 1, r: 115, ic: 'bow' },
  vino: { n: 'Embriaguez', d: 'Aturde a los enemigos 8 s.', v: 12, cd: 60, pt: 1, r: 140, ic: 'cup' },
  oro: { n: 'Don de oro', d: '+450 de oro al instante.', v: 15, cd: 90, ic: 'g' },
  meteoro: { n: 'Meteoros', d: 'Arrasa tropas y edificios.', v: 25, cd: 95, pt: 1, r: 130, ic: 'meteor' },
};

const HEROES = {
  aquiles: { n: 'Aquiles', d: 'Equilibrado y letal cuerpo a cuerpo.', hp: 1, atk: 1, sp: 1, price: 0 },
  atalanta: { n: 'Atalanta', d: 'Cazadora veloz que dispara a distancia.', hp: 0.75, atk: 1, sp: 1.15, rng: 175, shot: 'arrow', price: 350 },
  heracles: { n: 'Heracles', d: 'Lento, enorme y muy resistente.', hp: 1.7, atk: 1.25, sp: 0.88, splash: 36, price: 700 },
};
const SKILLS = [
  { n: 'Golpe sísmico', d: 'Daña y aturde alrededor.', cd: 14, act: 1, ic: 'quake' },
  { n: 'Grito de guerra', d: 'Más ataque a los aliados cercanos 10 s.', cd: 28, act: 1, ic: 'horn' },
  { n: 'Piel de león', d: '+25% de vida y regeneración.', ic: 'shield' },
  { n: 'Liderazgo', d: '+8% de ataque a los aliados cercanos.', ic: 'crown' },
];

// Mejoras permanentes: se compran con dracmas entre batallas
const SHOP = [
  ['Ciudad', [
    { id: 'gat', n: 'Manos hábiles', d: '+5% de recolección', max: 6, p: 60, ic: 'f' },
    { id: 'ini', n: 'Cofres llenos', d: '+50 de comida, madera y oro al empezar', max: 5, p: 50, ic: 'g' },
    { id: 'vil', n: 'Fundadores', d: '+1 aldeano al empezar', max: 3, p: 120, ic: 'pop' },
    { id: 'bui', n: 'Arquitectos', d: '+15% de velocidad de obra y entrenamiento', max: 4, p: 80, ic: 'hammer' }]],
  ['Ejército', [
    { id: 'atk', n: 'Bronce templado', d: '+5% de ataque', max: 6, p: 70, ic: 'sword' },
    { id: 'hp', n: 'Escudos de Esparta', d: '+6% de vida de las tropas', max: 6, p: 70, ic: 'shield' },
    { id: 'rng', n: 'Arcos de Creta', d: '+6% de daño a distancia', max: 5, p: 70, ic: 'bow' },
    { id: 'pop', n: 'Mando', d: '+5 de población inicial y máxima', max: 4, p: 90, ic: 'horn' }]],
  ['Héroe', [
    { id: 'hhp', n: 'Sangre divina', d: '+12% de vida del héroe', max: 5, p: 60, ic: 'heart' },
    { id: 'hat', n: 'Filo de héroe', d: '+12% de ataque del héroe', max: 5, p: 60, ic: 'sword' },
    { id: 'hsk', n: 'Veterano', d: '+1 punto de habilidad al empezar', max: 3, p: 150, ic: 'crown' }]],
  ['Olimpo', [
    { id: 'fav', n: 'Devotos', d: '+10% de favor y +5 al empezar', max: 5, p: 60, ic: 'v' },
    { id: 'pcd', n: 'Ira divina', d: '-6% de recarga de poderes', max: 5, p: 80, ic: 'bolt' },
    { id: 'myt', n: 'Estirpe mítica', d: '+6% de vida y daño de criaturas', max: 5, p: 90, ic: 'beast' }]],
];
const shopItem = id => SHOP.flatMap(g => g[1]).find(x => x.id === id);
const shopPrice = (it, lv) => Math.round(it.p * Math.pow(1.55, lv) / 5) * 5;

const DIFF = [{ n: 'Normal', e: 1, r: 1 }, { n: 'Difícil', e: 1.35, r: 1.5 }, { n: 'Legendaria', e: 1.8, r: 2.2 }];

// ai: v aldeanos máx., mul economía, first/every segundos entre ataques, w0 tamaño, age era máx., tor torres
const MISSIONS = [
  { n: 'Costas de Ítaca', d: 'Funda tu ciudad y toma el Ágora de un caudillo pirata.', goal: 'Destruye el Ágora enemiga', k: 'base', seed: 11, forest: 13, lakes: 0, par: 840, r: 130, tut: 1, ai: { v: 9, mul: 0.6, first: 330, every: 150, w0: 3, age: 1, tor: 0 } },
  { n: 'Las Termópilas', d: 'Aguanta en el paso hasta que lleguen los refuerzos.', goal: 'Resiste 8 minutos', k: 'waves', secs: 480, seed: 27, forest: 16, lakes: 3, r: 160, wave: { first: 80, every: 48, mul: 0.8 } },
  { n: 'Bosques de Creta', d: 'Una ciudad rival oculta entre la espesura.', goal: 'Destruye el Ágora enemiga', k: 'base', seed: 35, forest: 30, lakes: 1, par: 960, r: 200, ai: { v: 13, mul: 0.85, first: 270, every: 130, w0: 5, age: 2, tor: 1 } },
  { n: 'La cueva de Polifemo', d: 'El cíclope duerme al otro lado de la isla. Prepárate bien.', goal: 'Derrota a Polifemo', k: 'boss', boss: { t: 'cic', n: 'Polifemo', hp: 5, sc: 2.7, guard: 8 }, seed: 48, forest: 20, lakes: 4, par: 840, r: 240, wave: { first: 170, every: 75, mul: 0.7 } },
  { n: 'Campos de Tebas', d: 'Mucho oro en el centro y un rival que también lo quiere.', goal: 'Destruye el Ágora enemiga', k: 'base', seed: 52, forest: 14, lakes: 2, gold: 6, par: 1020, r: 290, ai: { v: 17, mul: 1.05, first: 240, every: 115, w0: 7, age: 2, tor: 2 } },
  { n: 'Asedio de Troya', d: 'Murallas de torres. Trae catapultas o criaturas.', goal: 'Destruye el Ágora enemiga', k: 'base', seed: 66, forest: 18, lakes: 2, par: 1140, r: 350, ai: { v: 19, mul: 1.15, first: 260, every: 110, w0: 8, age: 3, tor: 6 } },
  { n: 'Puertas del Inframundo', d: 'Los muertos no se cansan. Tú tampoco puedes.', goal: 'Resiste 11 minutos', k: 'waves', secs: 660, seed: 73, forest: 20, lakes: 5, r: 420, wave: { first: 70, every: 42, mul: 1.35, dead: 1 } },
  { n: 'La caída de Cronos', d: 'Toma su ciudad y derrota al titán que despierta debajo.', goal: 'Destruye el Ágora y vence a Cronos', k: 'base', boss2: { t: 'tit', n: 'Cronos', hp: 2.4, sc: 3.8 }, seed: 88, forest: 17, lakes: 3, par: 1320, r: 600, ai: { v: 22, mul: 1.35, first: 230, every: 100, w0: 10, age: 3, tor: 4 } },
];
const ENDLESS = { n: 'Asedio infinito', d: 'Oleadas cada vez peores. Ganas dracmas por cada una.', goal: 'Resiste todas las oleadas que puedas', k: 'waves', endless: 1, seed: 0, forest: 18, lakes: 3, r: 0, wave: { first: 70, every: 45, mul: 1 } };
