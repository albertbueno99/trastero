/* Reglas de Kofutopia. Las usa el servidor, que es quien manda, y también la página,
   para enseñar qué se puede hacer antes de pedirlo. Todo son funciones sobre el estado. */

export class Regla extends Error {}
const falla = m => { throw new Regla(m); };
export const VERSION = 3;

/* ---------- catálogo ---------- */
export const RECURSOS = { c: { n: 'comida', e: '🍖' }, m: { n: 'madera', e: '🪵' }, p: { n: 'piedra', e: '🪨' }, o: { n: 'oro', e: '🪙' } };

export const TRIBUS = {
  brezo: { nombre: 'Brezo', color: '#b0578d', tec: 'recoleccion', lema: 'Hortelanos de las colinas. Sus huertos dan el doble y sus granjas, más.' },
  cumbre: { nombre: 'Cumbre', color: '#5f7f9c', tec: 'escalada', lema: 'Gente de montaña. Sus canteras dan el doble y cruzan los montes.' },
  ribera: { nombre: 'Ribera', color: '#2f7fc1', tec: 'pesca', lema: 'Pescadores de la costa. Pesquerías y puertos les dan el doble y sus ciudades, más oro.' },
  fronda: { nombre: 'Fronda', color: '#3d8b4f', tec: 'caza', lema: 'Cazadores del bosque. Sus cotos de caza dan el doble.' },
  estepa: { nombre: 'Estepa', color: '#c98a2b', tec: 'monta', lema: 'Jinetes de la llanura. Empiezan con un jinete y sus ciudades dan más comida.' },
  yunque: { nombre: 'Yunque', color: '#b8442f', tec: 'escudos', lema: 'Herreros tozudos. Empiezan con un escudero y sus torres pegan más.' },
  senda: { nombre: 'Senda', color: '#7a5cc2', tec: null, lema: 'Caminantes. Sin técnica, pero empiezan con dos lanceros.' },
  candil: { nombre: 'Candil', color: '#1f9c93', tec: null, lema: 'Estudiosos. Sin técnica, pero aprenden y cambian de edad más barato.' }
};

export const EDADES = [null,
  { n: 'Aldea' },
  { n: 'Villa', coste: { c: 10, o: 6 } },
  { n: 'Reino', coste: { c: 20, o: 15, p: 8 } },
  { n: 'Imperio', coste: { c: 35, o: 30, p: 20 } }];

export const TECS = {
  recoleccion: { n: 'Recolección', edad: 1, de: null, da: 'Huertos donde hay fruta' },
  labranza: { n: 'Labranza', edad: 2, de: 'recoleccion', da: 'Granjas en los cultivos' },
  molinos: { n: 'Molinos', edad: 3, de: 'labranza', da: 'Molino: más comida de las granjas vecinas' },
  caza: { n: 'Caza', edad: 1, de: null, da: 'Cotos de caza' },
  arqueria: { n: 'Arquería', edad: 2, de: 'caza', da: 'Arquero. Defensa en el bosque' },
  ingenios: { n: 'Ingenios', edad: 3, de: 'arqueria', da: 'Catapulta: no le frenan murallas ni terreno' },
  tala: { n: 'Tala', edad: 1, de: null, da: 'Aserraderos y talar bosque' },
  carpinteria: { n: 'Carpintería', edad: 2, de: 'tala', da: 'Cuartel. Los aserraderos dan el doble' },
  pesca: { n: 'Pesca', edad: 1, de: null, da: 'Pesquerías' },
  navegacion: { n: 'Navegación', edad: 2, de: 'pesca', da: 'Puertos: dan oro y las tropas embarcan en ellos' },
  velas: { n: 'Velas', edad: 3, de: 'navegacion', da: 'Mar abierto y barcos más rápidos' },
  corso: { n: 'Corso', edad: 3, de: 'navegacion', da: 'Barcos de guerra: más ataque y alcance' },
  escalada: { n: 'Escalada', edad: 1, de: null, da: 'Subir a los montes, defenderse en ellos y abrir canteras' },
  mineria: { n: 'Minería', edad: 2, de: 'escalada', da: 'Minas de oro en el mineral' },
  forja: { n: 'Forja', edad: 3, de: 'mineria', da: 'Espadachín' },
  monta: { n: 'Monta', edad: 1, de: null, da: 'Jinete' },
  caminos: { n: 'Caminos', edad: 2, de: 'monta', da: 'Caminos: se anda el doble por ellos' },
  ordenes: { n: 'Órdenes', edad: 3, de: 'caminos', da: 'Caballero' },
  escudos: { n: 'Escudos', edad: 1, de: null, da: 'Escudero: aguanta flechas y piedras' },
  albanileria: { n: 'Albañilería', edad: 2, de: 'escudos', da: 'Torres que disparan solas a quien se acerca' },
  ritos: { n: 'Ritos', edad: 3, de: 'albanileria', da: 'Chamán y templos' },
  comercio: { n: 'Comercio', edad: 2, de: null, da: 'Mercados, cambiar recursos y hacer regalos' },
  banca: { n: 'Banca', edad: 3, de: 'comercio', da: 'Los mercados dan más y el cambio sale mejor' },
  arquitectura: { n: 'Arquitectura', edad: 4, de: null, da: 'La Maravilla' }
};

export const UNIDADES = {
  lancero: { n: 'Lancero', e: '🗡️', vida: 10, atq: 2, def: 2, mov: 1, alc: 1, coste: { c: 3 }, tec: null, nota: 'Fuerte contra jinetes y caballeros.' },
  arquero: { n: 'Arquero', e: '🏹', vida: 10, atq: 2, def: 1, mov: 1, alc: 2, coste: { c: 2, m: 2 }, tec: 'arqueria', nota: 'Dispara a dos casillas. Fuerte contra lanceros y espadachines.' },
  jinete: { n: 'Jinete', e: '🐎', vida: 10, atq: 2, def: 1, mov: 2, alc: 1, coste: { c: 4, o: 1 }, tec: 'monta', agil: true, nota: 'Puede moverse después de atacar. Fuerte contra arqueros y catapultas.' },
  escudero: { n: 'Escudero', e: '🛡️', vida: 15, atq: 1, def: 3, mov: 1, alc: 1, coste: { c: 3, p: 1 }, tec: 'escudos', nota: 'Las flechas, piedras y torres le hacen la mitad.' },
  espadachin: { n: 'Espadachín', e: '⚔️', vida: 15, atq: 3, def: 3, mov: 1, alc: 1, coste: { c: 4, o: 3 }, tec: 'forja' },
  catapulta: { n: 'Catapulta', e: '☄️', vida: 10, atq: 4, def: 0, mov: 1, alc: 3, coste: { m: 6, o: 3 }, tec: 'ingenios', nota: 'Tira a tres casillas y no le frenan murallas ni terreno.' },
  caballero: { n: 'Caballero', e: '🏇', vida: 15, atq: 4, def: 1, mov: 3, alc: 1, coste: { c: 6, o: 5 }, tec: 'ordenes', carga: true, nota: 'Si mata, puede atacar otra vez.' },
  chaman: { n: 'Chamán', e: '🔮', vida: 10, atq: 0, def: 1, mov: 1, alc: 1, coste: { c: 3, o: 3 }, tec: 'ritos', cura: true, nota: 'Cura a los aliados de al lado.' },
  aldeano: { n: 'Aldeano', e: '🧑‍🌾', vida: 6, atq: 0, def: 0, mov: 1, alc: 1, coste: { c: 3 }, tec: null, civil: true, nota: 'No lucha. Trabaja la casilla donde está al empezar tu turno: tala, recolecta, pica piedra o saca oro. Sobre un edificio tuyo, lo hace rendir el doble. Monta campamentos.' },
  explorador: { n: 'Explorador', e: '🧭', vida: 8, atq: 1, def: 1, mov: 3, alc: 1, coste: { c: 2 }, tec: null, vista: 2, nota: 'Rápido y ve lejos, pero flojo en combate.' },
  colono: { n: 'Colonos', e: '🛖', vida: 8, atq: 0, def: 0, mov: 1, alc: 1, coste: { c: 8, m: 4 }, tec: null, ed: 2, funda: true, civil: true, nota: 'Fundan una ciudad nueva a tres casillas o más de cualquier otra.' },
  coloso: { n: 'Coloso', e: '🗿', vida: 40, atq: 5, def: 4, mov: 1, alc: 1, coste: {}, tec: '-' }
};
/** Quién pega más (o menos) a quién. */
const VENTAJA = {
  lancero: { jinete: 1.5, caballero: 1.5 }, arquero: { lancero: 1.3, espadachin: 1.3, escudero: .5 }, jinete: { arquero: 1.5, catapulta: 1.5, chaman: 1.5 },
  caballero: { arquero: 1.5, catapulta: 1.5, chaman: 1.5 }, catapulta: { escudero: .5 }
};

export const OBRAS = {
  huerto: { n: 'Huerto', e: '🍎', tec: 'recoleccion', coste: { m: 2 }, da: '+1 🍖 por turno' },
  granja: { n: 'Granja', e: '🌾', tec: 'labranza', coste: { m: 4 }, da: '+2 🍖 en tierra de cultivo; +1 en llano junto a ciudad, molino o campamento' },
  coto: { n: 'Coto de caza', e: '🦌', tec: 'caza', coste: { m: 2 }, da: '+1 🍖 por turno' },
  pesqueria: { n: 'Pesquería', e: '🐟', tec: 'pesca', coste: { m: 3 }, da: '+2 🍖 por turno' },
  aserradero: { n: 'Aserradero', e: '🪓', tec: 'tala', coste: { o: 2 }, da: '+1 🪵 por turno' },
  talar: { n: 'Talar el bosque', e: '🪵', tec: 'tala', coste: {}, da: '+3 🪵 y queda llano' },
  cantera: { n: 'Cantera', e: '⛏️', tec: 'escalada', coste: { m: 3 }, da: '+1 🪨 por turno' },
  mina: { n: 'Mina de oro', e: '💰', tec: 'mineria', coste: { m: 5 }, da: '+2 🪙 por turno' },
  puerto: { n: 'Puerto', e: '⚓', tec: 'navegacion', coste: { m: 5 }, da: '+1 🪙 por turno y embarcar' },
  mercado: { n: 'Mercado', e: '⚖️', tec: 'comercio', coste: { m: 6 }, da: '+2 🪙 por turno. Uno por ciudad', unico: 1 },
  cuartel: { n: 'Cuartel', e: '🎪', tec: 'carpinteria', coste: { m: 5, p: 2 }, da: 'La ciudad mantiene 2 tropas más', unico: 1 },
  molino: { n: 'Molino', e: '🥖', tec: 'molinos', coste: { m: 5 }, da: '+1 🍖 por cada granja vecina', unico: 1 },
  torre: { n: 'Torre', e: '🗼', tec: 'albanileria', coste: { p: 6 }, da: 'Dispara sola a los rivales a 2 casillas' },
  templo: { n: 'Templo', e: '🏛️', tec: 'ritos', coste: { p: 8, o: 5 }, da: 'Cura a los tuyos de al lado y da 60 puntos', unico: 1 },
  maravilla: { n: 'Maravilla', e: '🏰', tec: 'arquitectura', coste: { m: 30, p: 30, o: 30 }, da: '400 puntos. Solo una' },
  campamento: { n: 'Campamento', e: '⛺', tec: null, coste: { m: 5 }, da: 'Amplía tu territorio a su alrededor' },
  camino: { n: 'Camino', e: '', tec: 'caminos', coste: { m: 1 }, da: 'Se anda el doble' }
};

export const MEJORAS = {
  gremio: { n: 'Gremio', da: '+1 🪙 cada turno' },
  granero: { n: 'Granero', da: '+1 🍖 cada turno' },
  muralla: { n: 'Muralla', da: 'Quien defienda la ciudad aguanta mucho más' },
  ensanche: { n: 'Ensanche', da: 'El territorio crece una casilla' },
  coloso: { n: 'Coloso', da: 'Una tropa enorme (una vez por ciudad)' }
};
export const MAPAS = { continente: 'Continente', tierra: 'Tierra firme', islas: 'Islas' };
export const MODOS = { puntos: 'Por puntos', conquista: 'Conquista', maravilla: 'Maravilla' };

/* ---------- utilidades ---------- */
/* El tablero es de hexágonos: las filas impares van media casilla a la derecha. */
const PAR = [[-1, -1], [0, -1], [-1, 0], [1, 0], [-1, 1], [0, 1]], IMPAR = [[0, -1], [1, -1], [-1, 0], [1, 0], [0, 1], [1, 1]];
const vec = y => y & 1 ? IMPAR : PAR;
/** Las seis casillas que tocan a una: [[x, y], …] (pueden caer fuera del mapa). */
export const vecinas = (x, y) => vec(y).map(([a, b]) => [x + a, y + b]);
export const dentro = (s, x, y) => x >= 0 && y >= 0 && x < s.n && y < s.n;
export const cas = (s, x, y) => dentro(s, x, y) ? s.mapa[y * s.n + x] : null;
export const dist = (a, b, c, d) => { const q = (a - (b - (b & 1)) / 2) - (c - (d - (d & 1)) / 2), r = b - d; return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)); };
export const unidadEn = (s, x, y) => s.unidades.find(u => u.x === x && u.y === y);
export const ciudadEn = (s, x, y) => s.ciudades.find(c => c.x === x && c.y === y);
export const ciudadDe = (s, id) => s.ciudades.find(c => c.id === id);
export const tiene = (s, j, t) => s.jugadores[j].tecs.includes(t);
export const ve = (s, j, x, y) => s.jugadores[j].visto[y * s.n + x] === '1';
export const tope = u => UNIDADES[u.tipo].vida + (u.vet ? 5 : 0);
export const llega = (p, coste) => Object.entries(coste).every(([k, v]) => p.rec[k] >= v);
const cobrar = (p, coste) => { for (const [k, v] of Object.entries(coste)) p.rec[k] -= v; };
const esAgua = c => c.t === 'a' || c.t === 'p';

function tirar(s) {
  let t = s.rng = (s.rng + 0x6D2B79F5) | 0;
  t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
function descubrir(s, j, x, y, r) {
  const a = s.jugadores[j].visto.split('');
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dentro(s, x + dx, y + dy) && dist(x, y, x + dx, y + dy) <= r) a[(y + dy) * s.n + x + dx] = '1';
  s.jugadores[j].visto = a.join('');
}
function nota(s, j, txt, x, y, g) {
  s.registro.push({ r: s.ronda, j, txt, x, y, g: g ? 1 : 0 });
  if (s.registro.length > 80) s.registro.splice(0, s.registro.length - 80);
}
const nombreDe = (s, j) => s.jugadores[j].nombre;

/* ---------- crear el mundo ---------- */
const SIL1 = ['Al', 'Bre', 'Cas', 'Dor', 'El', 'Far', 'Gar', 'Hon', 'Il', 'Jar', 'Lum', 'Mor', 'Nav', 'Or', 'Pe', 'Quin', 'Ros', 'Sal', 'Tor', 'Ul', 'Val', 'Zar'];
const SIL2 = ['', '', 'ma', 'ri', 'te', 'lo', 'be', 'gu', 'ni'];
const SIL3 = ['da', 'res', 'no', 'lar', 'ren', 'nia', 'ona', 'edo', 'les', 'osa', 'illa', 'ete', 'ún', 'raz'];
function bautizar(s) {
  for (let k = 0; k < 50; k++) {
    const n = SIL1[Math.floor(tirar(s) * SIL1.length)] + SIL2[Math.floor(tirar(s) * SIL2.length)] + SIL3[Math.floor(tirar(s) * SIL3.length)];
    if (!s.ciudades.some(c => c.nombre === n)) return n;
  }
  return 'Villa ' + (s.ciudades.length + 1);
}
function ruido(s, celda) {
  const g = Math.ceil(s.n / celda) + 2, v = Array.from({ length: g * g }, () => tirar(s));
  return (x, y) => {
    const fx = x / celda, fy = y / celda, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    const a = v[y0 * g + x0], b = v[y0 * g + x0 + 1], c = v[(y0 + 1) * g + x0], d = v[(y0 + 1) * g + x0 + 1];
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}
const corte = (v, parte) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * parte))];
const FORMA = { continente: { agua: .26, borde: .3, grano: 4 }, tierra: { agua: .09, borde: .12, grano: 5 }, islas: { agua: .44, borde: .2, grano: 2.6 } };

function terreno(s, k) {
  const n = s.n, F = FORMA[s.tipo], r1 = ruido(s, F.grano), r2 = ruido(s, 2), r3 = ruido(s, 3), r4 = ruido(s, 2.5);
  const alto = [], roca = [], hoja = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const b = Math.max(Math.abs(x - (n - 1) / 2), Math.abs(y - (n - 1) / 2)) / ((n - 1) / 2);
    alto.push(.65 * r1(x, y) + .35 * r2(x, y) - F.borde * b ** 3); roca.push(r3(x, y)); hoja.push(r4(x, y));
  }
  const mar = corte(alto, F.agua), monte = corte(roca, .84), bosque = corte(hoja, .6);
  s.mapa = alto.map((a, i) => ({ t: a < mar ? 'p' : roca[i] > monte ? 'm' : hoja[i] > bosque ? 'b' : 'l' }));
  const cand = [];
  for (let y = 2; y < n - 2; y++) for (let x = 2; x < n - 2; x++) if (!esAgua(cas(s, x, y))) cand.push([x, y]);
  if (cand.length < k * 4) return null;
  const cap = [cand[Math.floor(tirar(s) * cand.length)]];
  while (cap.length < k) {
    let mejor = null, md = -1;
    for (const c of cand) { const d = Math.min(...cap.map(o => Math.hypot(o[0] - c[0], o[1] - c[1]))) + tirar(s) * .5; if (d > md) { md = d; mejor = c; } }
    cap.push(mejor);
  }
  if (Math.min(...cap.flatMap((a, i) => cap.slice(i + 1).map(b => dist(a[0], a[1], b[0], b[1])))) < 4) return null;
  return cap;
}
function unidas(s, cap) {
  const n = s.n, visto = new Set([cap[0][1] * n + cap[0][0]]), cola = [cap[0]];
  while (cola.length) {
    const [x, y] = cola.pop();
    for (const [dx, dy] of vec(y)) { const c = cas(s, x + dx, y + dy), k = (y + dy) * n + x + dx; if (c && (c.t === 'l' || c.t === 'b') && !visto.has(k)) { visto.add(k); cola.push([x + dx, y + dy]); } }
  }
  return cap.every(([x, y]) => visto.has(y * n + x));
}
function barajar(s, v) { for (let i = v.length - 1; i > 0; i--) { const k = Math.floor(tirar(s) * (i + 1)); [v[i], v[k]] = [v[k], v[i]]; } return v; }
function fundar(s, x, y, dueno, cap) {
  const c = { id: s.ciudades.length, x, y, nombre: bautizar(s), dueno, nivel: 1, cap: cap ? 1 : 0, gremios: 0, graneros: 0, muralla: 0, radio: 1, elegir: 0 };
  s.ciudades.push(c);
  Object.assign(cas(s, x, y), { t: 'l', ci: 1, r: undefined, ru: undefined, rq: undefined });
  return c;
}
function reclamar(s, c) {
  for (let dy = -c.radio; dy <= c.radio; dy++) for (let dx = -c.radio; dx <= c.radio; dx++) {
    const q = cas(s, c.x + dx, c.y + dy);
    if (q && q.d == null && dist(c.x, c.y, c.x + dx, c.y + dy) <= c.radio && (!q.ci || (!dx && !dy))) { q.d = c.id; q.o = c.dueno; }
  }
  if (c.dueno >= 0) descubrir(s, c.dueno, c.x, c.y, c.radio + 1);
}

/** plazas: [{ u, nombre, tribu, bot }]. Devuelve el estado inicial de la partida. */
export function crear({ modo = 'puntos', limite = 30, tam = 0, mapa = 'continente', semilla = 1 }, plazas) {
  const k = plazas.length, n = Math.max(9, [0, 0, 14, 16, 18, 20, 21, 22, 23][k] + tam * 3 + (mapa === 'islas' ? 2 : 0));
  let s, cap;
  for (let i = 0; i < 60 && !cap; i++) {
    s = { v: VERSION, n, rng: (semilla + i * 7919) | 0, modo, limite, tipo: FORMA[mapa] ? mapa : 'continente', ronda: 1, turno: 0, sig: 1, mapa: [], ciudades: [], unidades: [], jugadores: [], registro: [], fin: null };
    cap = terreno(s, k);
    if (cap) {
      for (const [x, y] of cap) { // alrededor de cada capital: tierra y de todo un poco
        const uno = [], dos = []; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const q = cas(s, x + dx, y + dy), d = dist(x, y, x + dx, y + dy); if (q && d === 1) uno.push(q); else if (q && d === 2) dos.push(q); }
        const v = [...barajar(s, uno), ...barajar(s, dos)];
        [['l', 'fruta'], ['l', 'fruta'], ['b', 'caza'], ['l', 'cultivo'], ['m'], ['a', 'pesca'], ['b'], ['b']].forEach(([t, r], q) => { if (v[q]) { v[q].t = t; v[q].r = r; } });
        cas(s, x, y).t = 'l';
      }
      if (s.tipo !== 'islas' && i < 50 && !unidas(s, cap)) cap = null;
    }
  }
  if (!cap) falla('No ha salido un mapa jugable. Prueba otra vez.');
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { // la costa es agua baja
    const c = cas(s, x, y);
    if (c.t === 'p' && vec(y).some(([dx, dy]) => { const q = cas(s, x + dx, y + dy); return q && !esAgua(q); })) c.t = 'a';
  }
  const orden = barajar(s, plazas.map((p, i) => i));
  s.jugadores = orden.map(i => {
    const p = plazas[i], T = TRIBUS[p.tribu], mas = p.tribu === 'senda' ? 1 : 0;
    return { u: p.u ?? null, nombre: p.nombre, tribu: p.tribu, bot: p.bot ? 1 : 0, edad: 1, rec: { c: 6 + mas, m: 4 + mas, p: 0, o: 4 + mas }, tecs: T.tec ? [T.tec] : [], visto: '0'.repeat(n * n), vivo: 1, puntos: 0, bajas: 0, reliq: 0, mar: 0 };
  });
  s.jugadores.forEach((p, j) => {
    const [x, y] = cap[j], c = fundar(s, x, y, j, true);
    reclamar(s, c); descubrir(s, j, x, y, 2);
    nueva(s, j, { estepa: 'jinete', yunque: 'escudero' }[p.tribu] || 'lancero', x, y, c.id, false);
    vec(y).filter(([a, b]) => { const q = cas(s, x + a, y + b); return q && !esAgua(q) && q.t !== 'm'; }).slice(-2).forEach(([a, b]) => nueva(s, j, 'aldeano', x + a, y + b, c.id, false));
    if (p.tribu === 'senda') { const [dx, dy] = vec(y).find(([a, b]) => !esAgua(cas(s, x + a, y + b)) && cas(s, x + a, y + b).t !== 'm' && !unidadEn(s, x + a, y + b)); nueva(s, j, 'lancero', x + dx, y + dy, c.id, false); }
  });
  const tierra = []; s.mapa.forEach((c, i) => { if (!esAgua(c)) tierra.push([i % n, Math.floor(i / n)]); });
  const aldeas = Math.max(2, Math.round(tierra.length / 20) - k);
  for (const [x, y] of barajar(s, tierra.filter(([x, y]) => x > 0 && y > 0 && x < n - 1 && y < n - 1))) {
    if (s.ciudades.length >= k + aldeas) break;
    if (s.ciudades.every(c => dist(c.x, c.y, x, y) >= 3)) fundar(s, x, y, -1, false);
  }
  s.mapa.forEach(c => {
    if (c.ci || c.r || c.d != null) return;
    const q = tirar(s);
    if (c.t === 'l') c.r = q < .16 ? 'fruta' : q < .32 ? 'cultivo' : undefined;
    else if (c.t === 'b') c.r = q < .3 ? 'caza' : undefined;
    else if (c.t === 'm') c.r = q < .4 ? 'mineral' : undefined;
    else if (c.t === 'a') c.r = q < .3 ? 'pesca' : undefined;
  });
  let ruinas = Math.max(2, k), reliquias = Math.max(2, k);
  for (const [x, y] of barajar(s, tierra)) {
    const c = cas(s, x, y);
    if (!ruinas && !reliquias) break;
    if (c.ci || c.r || c.t === 'm' || c.d != null || !s.ciudades.every(o => dist(o.x, o.y, x, y) >= 2)) continue;
    if (ruinas) { c.ru = 1; ruinas--; } else { c.rq = 1; reliquias--; }
  }
  puntuar(s);
  return s;
}

function nueva(s, j, tipo, x, y, casa, cansada = true) {
  const u = { id: s.sig++, tipo, j, x, y, vida: UNIDADES[tipo].vida, casa, mov: cansada ? 1 : 0, atq: cansada ? 1 : 0 };
  s.unidades.push(u); descubrir(s, j, x, y, 1);
  return u;
}

/* ---------- consultas ---------- */
/** Las cifras con las que pelea y se mueve ahora mismo (cambian al embarcar). */
export function fuerza(s, u) {
  const b = UNIDADES[u.tipo];
  if (!u.mar) return b;
  const corso = tiene(s, u.j, 'corso');
  return { ...b, atq: corso ? 3 : 1, def: corso ? 2 : 1, alc: corso ? 2 : 1, mov: tiene(s, u.j, 'velas') ? 3 : 2, agil: false, carga: false, cura: false };
}
export function amparo(s, u) {
  const c = cas(s, u.x, u.y), ci = c.ci && ciudadEn(s, u.x, u.y);
  if (ci && ci.dueno === u.j) return ci.muralla ? 2.5 : 1.5;
  if (u.mar) return 1;
  if (c.t === 'b' && tiene(s, u.j, 'arqueria')) return 1.5;
  if (c.t === 'm' && tiene(s, u.j, 'escalada')) return 1.5;
  return 1;
}
const golpe = (atq, vida, max, def, amp) => atq <= 0 ? 0 : Math.max(1, Math.round(atq * (.5 + .5 * vida / max) * 5 / (1 + def * amp * .5)));
const ventaja = (a, d) => a.mar ? 1 : VENTAJA[a.tipo]?.[d.tipo] || 1;
/** Qué pasaría si a ataca a d: daño que hace, daño que recibe de vuelta y si alguien cae. */
export function choque(s, a, d) {
  const fa = fuerza(s, a), fd = fuerza(s, d);
  const dano = golpe(fa.atq * ventaja(a, d), a.vida, tope(a), fd.def, a.tipo === 'catapulta' && !a.mar ? 1 : amparo(s, d)), mata = dano >= d.vida;
  let contra = 0;
  if (!mata && dist(a.x, a.y, d.x, d.y) <= fd.alc) contra = Math.round(golpe(fd.atq * ventaja(d, a), d.vida - dano, tope(d), fa.def, amparo(s, a)) * .7);
  return { dano, mata, contra, muere: contra >= a.vida, ventaja: ventaja(a, d) };
}

function paso(s, u, x, y, a, b) {
  const de = cas(s, x, y), c = cas(s, a, b);
  if (u.mar) {
    if (esAgua(c)) return c.t === 'p' && !tiene(s, u.j, 'velas') ? null : [1, false];
    return c.t === 'm' && !tiene(s, u.j, 'escalada') ? null : [9, true];
  }
  if (esAgua(c)) return c.e === 'puerto' && c.o === u.j ? [9, true] : null;
  if (c.t === 'm' && !tiene(s, u.j, 'escalada')) return null;
  const via = q => (q.c || q.ci) && !(q.o != null && q.o !== u.j);
  if (via(de) && via(c)) return [.5, false];
  return [1, c.t !== 'l'];
}
/** Casillas a las que puede ir esta unidad ahora: Map de índice → { x, y, de } (de: casilla anterior del camino). */
export function alcanzables(s, u) {
  const sal = new Map();
  if (u.mov) return sal;
  const n = s.n, m = fuerza(s, u).mov, mejor = new Map([[u.y * n + u.x, m]]), cola = [[u.x, u.y, m]];
  const rivales = s.unidades.filter(o => o.j !== u.j && ve(s, u.j, o.x, o.y));
  while (cola.length) {
    const [x, y, r] = cola.shift();
    if (r <= 0 || mejor.get(y * n + x) > r) continue;
    for (const [dx, dy] of vec(y)) {
      const a = x + dx, b = y + dy, c = cas(s, a, b), k = b * n + a;
      if (!c || !ve(s, u.j, a, b)) continue;
      const o = unidadEn(s, a, b);
      if (o && o.j !== u.j) continue;
      const p = paso(s, u, x, y, a, b);
      if (!p) continue;
      let q = p[1] ? 0 : Math.max(0, r - p[0]);
      if (rivales.some(e => dist(e.x, e.y, a, b) <= 1)) q = 0;
      if (!mejor.has(k) || q > mejor.get(k)) { mejor.set(k, q); cola.push([a, b, q]); if (!o) sal.set(k, { x: a, y: b, de: [x, y] }); }
    }
  }
  return sal;
}
/** Unidades rivales a las que puede atacar ahora. */
export function objetivos(s, u) {
  const f = fuerza(s, u);
  if (u.atq || f.atq <= 0) return [];
  return s.unidades.filter(o => o.j !== u.j && dist(o.x, o.y, u.x, u.y) <= f.alc && ve(s, u.j, o.x, o.y));
}
export const puedeTomar = (s, u) => { const c = ciudadEn(s, u.x, u.y); return !!c && c.dueno !== u.j && !u.mov && !u.atq; };
export const puedeCurar = (s, u) => !!fuerza(s, u).cura && !u.atq && s.unidades.some(o => o.j === u.j && o !== u && dist(o.x, o.y, u.x, u.y) <= 1 && o.vida < tope(o));
export const puedeFundar = (s, u) => { const c = cas(s, u.x, u.y); return !!UNIDADES[u.tipo].funda && !u.mar && !u.atq && !c.ci && (c.t === 'l' || c.t === 'b') && c.o == null && s.ciudades.every(q => dist(q.x, q.y, u.x, u.y) >= 3); };
export const puedeSaquear = (s, u) => { const c = cas(s, u.x, u.y); return !u.atq && !u.mar && !!c.e && c.o != null && c.o !== u.j; };

const rebaja = (s, j, n) => s.jugadores[j].tribu === 'candil' ? Math.ceil(n * .75) : n;
export function precio(s, j, t) { return { o: rebaja(s, j, TECS[t].edad * (3 + s.ciudades.filter(q => q.dueno === j).length)) }; }
export function precioEdad(s, j) {
  const E = EDADES[s.jugadores[j].edad + 1];
  return E ? Object.fromEntries(Object.entries(E.coste).map(([k, v]) => [k, rebaja(s, j, v)])) : null;
}
/** Qué le falta para pasar de edad: null si puede (o ya está en la última). */
export function faltaEdad(s, j) {
  const p = s.jugadores[j];
  if (p.edad >= 4) return 'Ya estás en la última edad.';
  const sabe = p.tecs.filter(t => TECS[t].edad === p.edad).length;
  return sabe < 2 ? `Aprende ${2 - sabe === 1 ? 'una técnica más' : 'dos técnicas'} de esta edad.` : null;
}
export const precioCrecer = c => ({ c: 4 * c.nivel + 2, ...(c.nivel >= 3 ? { p: (c.nivel - 2) * 3 } : {}) });
export const cupo = (s, c) => c.nivel + 1 + (s.mapa.some(q => q && q.d === c.id && q.e === 'cuartel') ? 2 : 0);
/** Dónde sale lo que entrena una ciudad: en ella o, si está ocupada, en una casilla libre de al lado. [x, y] o null. */
export const salida = (s, c) => !unidadEn(s, c.x, c.y) ? [c.x, c.y] : vecinas(c.x, c.y).find(([x, y]) => { const q = cas(s, x, y); return q && !esAgua(q) && q.t !== 'm' && !q.ci && !unidadEn(s, x, y) && !(q.o != null && q.o !== c.dueno); }) || null;
export const tropas = (s, c) => s.unidades.filter(u => u.casa === c.id && !UNIDADES[u.tipo].civil).length;
export const civiles = (s, c) => s.unidades.filter(u => u.casa === c.id && UNIDADES[u.tipo].civil).length;
export const cupoCivil = c => c.nivel + 2;
/** Lo que saca un aldeano de la casilla donde está: { c | m | p | o: cuánto } o null. Sobre un edificio propio no saca: lo dobla. */
export function trabajo(s, u) {
  if (u.tipo !== 'aldeano' || u.mar) return null;
  const c = cas(s, u.x, u.y);
  if (c.ci || c.e || (c.o != null && c.o !== u.j)) return null;
  if (c.r === 'mineral') return { o: 2 };
  if (c.t === 'm') return { p: 2 };
  if (c.r === 'fruta' || c.r === 'cultivo' || c.r === 'caza') return { c: 2 };
  if (c.t === 'b') return { m: 2 };
  return null;
}
export const puedeAcampar = (s, u) => { const c = cas(s, u.x, u.y); return !!c && u.tipo === 'aldeano' && !u.mar && !u.atq && c.o == null && !c.ci && !c.e && !c.ru && (c.t === 'l' || c.t === 'b') && s.mapa.some((q, i) => q && q.o === u.j && dist(i % s.n, Math.floor(i / s.n), u.x, u.y) <= 2); };
export const cambio = (s, j) => tiene(s, j, 'banca') ? 2 : 3;
export const tieneMercado = (s, j) => s.mapa.some(q => q && q.e === 'mercado' && q.o === j);

/** Lo que entra cada turno: { c, m, p, o }. Lo que pisa un rival no produce. */
export function renta(s, j) {
  const r = { c: 0, m: 0, p: 0, o: s.jugadores[j].reliq || 0 }, T = s.jugadores[j].tribu, n = s.n;
  const pisado = new Set(s.unidades.filter(u => u.j !== j).map(u => u.y * n + u.x));
  for (const c of s.ciudades) if (c.dueno === j && !pisado.has(c.y * n + c.x)) { r.c += 1 + c.graneros + (T === 'estepa' ? 1 : 0); r.m += 1; r.o += c.nivel + c.cap + c.gremios + (T === 'ribera' ? 1 : 0); }
  const obreros = new Set();
  for (const u of s.unidades) if (u.j === j && u.tipo === 'aldeano') { obreros.add(u.y * n + u.x); const t = trabajo(s, u); if (t) for (const k in t) r[k] += t[k]; }
  s.mapa.forEach((q, i) => {
    if (!q || q.o !== j || !q.e || pisado.has(i)) return;
    const x = i % n, y = Math.floor(i / n), antes = obreros.has(i) ? { ...r } : null;
    switch (q.e) {
      case 'huerto': r.c += T === 'brezo' ? 2 : 1; break;
      case 'coto': r.c += T === 'fronda' ? 2 : 1; break;
      case 'pesqueria': r.c += T === 'ribera' ? 4 : 2; break;
      case 'granja': r.c += (q.r === 'cultivo' ? 2 : 1) + (T === 'brezo' ? 1 : 0); break;
      case 'molino': r.c += vec(y).filter(([dx, dy]) => { const v = cas(s, x + dx, y + dy); return v && v.e === 'granja' && v.o === j; }).length; break;
      case 'aserradero': r.m += tiene(s, j, 'carpinteria') ? 2 : 1; break;
      case 'cantera': r.p += T === 'cumbre' ? 2 : 1; break;
      case 'mina': r.o += 2; break;
      case 'puerto': r.o += T === 'ribera' ? 2 : 1; break;
      case 'mercado': r.o += tiene(s, j, 'banca') ? 3 : 2; break;
    }
    if (antes) for (const k of 'cmpo') r[k] += r[k] - antes[k]; // con un aldeano dentro rinde el doble
  });
  return r;
}

function cabe(s, j, x, y, que) {
  const c = cas(s, x, y);
  if (!c || c.ci) return false;
  if (que === 'camino') return (c.t === 'l' || c.t === 'b') && !c.c && (c.o == null || c.o === j) && ve(s, j, x, y);
  if (c.o !== j) return false;
  const solar = c.t === 'l' && !c.e && !c.r && !c.ru && !c.rq;
  switch (que) {
    case 'huerto': return c.r === 'fruta' && !c.e;
    case 'coto': return c.r === 'caza' && !c.e;
    case 'pesqueria': return c.r === 'pesca' && !c.e;
    case 'granja': return !c.e && (c.r === 'cultivo' || (solar && vec(y).some(([a, b]) => { const v = cas(s, x + a, y + b); return v && v.o === j && (v.ci || v.e === 'molino' || v.e === 'campamento'); })));
    case 'mina': return c.r === 'mineral' && !c.e;
    case 'aserradero': return c.t === 'b' && !c.e && !c.r;
    case 'cantera': return c.t === 'm' && !c.e && !c.r;
    case 'talar': return c.t === 'b' && !c.e;
    case 'puerto': return c.t === 'a' && !c.e && !c.r;
    case 'torre': return solar;
    case 'mercado': case 'cuartel': case 'molino': case 'templo': return solar && !s.mapa.some(q => q && q.d === c.d && q.e === que);
    case 'maravilla': return solar && !s.mapa.some(q => q && q.o === j && q.e === 'maravilla');
  }
  return false;
}
/** Lo que se puede hacer en una casilla: [{ que, coste, falta }] (falta: técnica que no se tiene). */
export function obras(s, j, x, y) {
  return Object.keys(OBRAS).filter(q => cabe(s, j, x, y, q)).map(q => ({ que: q, coste: OBRAS[q].coste, falta: tiene(s, j, OBRAS[q].tec) ? null : OBRAS[q].tec }));
}
export function reclutables(s, j) {
  return Object.keys(UNIDADES).filter(t => t !== 'coloso').map(t => ({ tipo: t, coste: UNIDADES[t].coste, falta: !UNIDADES[t].tec || tiene(s, j, UNIDADES[t].tec) ? null : UNIDADES[t].tec, edad: (UNIDADES[t].ed || 1) > s.jugadores[j].edad ? UNIDADES[t].ed : 0 }));
}
export const mejoras = c => ['gremio', 'granero', ...(c.muralla ? [] : ['muralla']), ...(c.radio < 2 ? ['ensanche'] : []), ...(c.nivel >= 4 && !c.coloso ? ['coloso'] : [])];

export function puntuar(s) {
  s.jugadores.forEach((p, j) => {
    p.puntos = s.ciudades.filter(c => c.dueno === j).reduce((t, c) => t + 80 + 40 * c.nivel, 0)
      + p.tecs.reduce((t, q) => t + 30 * TECS[q].edad, 0) + 100 * (p.edad - 1)
      + 3 * (p.visto.split('1').length - 1)
      + s.unidades.filter(u => u.j === j).reduce((t, u) => t + (u.tipo === 'coloso' ? 40 : 15) + (u.vet ? 10 : 0), 0)
      + s.mapa.reduce((t, c) => t + (c.o === j ? (c.e === 'templo' ? 60 : c.e === 'maravilla' ? 400 : c.e ? 8 : 0) : 0), 0)
      + 40 * (p.reliq || 0) + 10 * p.bajas;
  });
}

/* ---------- acciones ---------- */
function acabar(s, motivo, gana) {
  puntuar(s);
  const orden = s.jugadores.map((p, i) => i).sort((a, b) => (b === gana) - (a === gana) || (s.jugadores[b].vivo - s.jugadores[a].vivo) || (s.jugadores[b].puntos - s.jugadores[a].puntos));
  s.fin = { motivo, ganador: orden[0], orden };
  nota(s, orden[0], `${nombreDe(s, orden[0])} gana la partida.`, null, null, true);
}
function eliminar(s, j, por) {
  s.jugadores[j].vivo = 0;
  s.unidades = s.unidades.filter(u => u.j !== j);
  nota(s, por, `${nombreDe(s, j)} se queda sin ciudades y cae.`, null, null, true);
  if (s.jugadores.filter(p => p.vivo).length < 2) acabar(s, 'conquista');
}
function baja(s, u, por) {
  s.unidades = s.unidades.filter(o => o !== u);
  s.jugadores[por].bajas++;
}
function empezarTurno(s) {
  const j = s.turno, p = s.jugadores[j], n = s.n;
  for (const u of s.unidades) if (u.j === j) { u.mov = 0; u.atq = 0; }
  if (s.ronda > 1) { const r = renta(s, j); for (const k of 'cmpo') p.rec[k] += r[k]; }
  s.mapa.forEach((q, i) => { // las torres disparan al rival más tocado que tengan a tiro
    if (q.e !== 'torre' || q.o !== j) return;
    const x = i % n, y = Math.floor(i / n), d = s.unidades.filter(u => u.j !== j && dist(u.x, u.y, x, y) <= 2).sort((a, b) => a.vida - b.vida)[0];
    if (!d) return;
    const dano = Math.max(1, Math.round(golpe(p.tribu === 'yunque' ? 4 : 3, 1, 1, fuerza(s, d).def, amparo(s, d)) * (d.tipo === 'escudero' ? .5 : 1)));
    d.vida -= dano;
    if (d.vida <= 0) { baja(s, d, j); nota(s, j, `Una torre de ${p.nombre} acaba con un ${UNIDADES[d.tipo].n.toLowerCase()} de ${nombreDe(s, d.j)}.`, d.x, d.y); }
  });
  if (s.modo === 'maravilla' && s.mapa.some(q => q.e === 'maravilla' && q.o === j) && ++p.mar >= 5) acabar(s, 'maravilla', j);
}
function pasar(s) {
  const j = s.turno, N = s.jugadores.length, n = s.n;
  const templos = []; s.mapa.forEach((q, i) => { if (q.e === 'templo' && q.o === j) templos.push([i % n, Math.floor(i / n)]); });
  for (const u of s.unidades) if (u.j === j) {
    let cura = !u.mov && !u.atq ? (cas(s, u.x, u.y).o === j ? 4 : 2) : 0;
    if (templos.some(([x, y]) => dist(x, y, u.x, u.y) <= 1)) cura += 2;
    u.vida = Math.min(tope(u), u.vida + cura);
  }
  let k = j;
  do { k++; if (k >= N) { k = 0; s.ronda++; } } while (!s.jugadores[k].vivo);
  s.turno = k;
  if (s.ronda > s.limite) return acabar(s, 'puntos');
  empezarTurno(s);
}
const mia = (s, j, id) => s.unidades.find(u => u.id === id && u.j === j) || falla('Esa unidad no es tuya.');
const hueco = v => ['c', 'm', 'p', 'o'].includes(v);

/** Aplica una acción del jugador j. Cambia el estado, o lanza Regla con el motivo. */
export function aplicar(s, j, a) {
  if (s.fin) falla('La partida ha terminado.');
  if (s.turno !== j) falla('No es tu turno.');
  const yo = s.jugadores[j];
  const pagar = coste => { if (!llega(yo, coste)) falla('No te llegan los recursos.'); cobrar(yo, coste); };
  const saber = t => { if (t && !tiene(s, j, t)) falla(`Te falta la técnica ${TECS[t]?.n || ''}.`); };
  switch (a?.t) {
    case 'mover': {
      const u = mia(s, j, a.u), d = Number.isInteger(a.x) && Number.isInteger(a.y) && alcanzables(s, u).get(a.y * s.n + a.x);
      if (!d) falla('No puede llegar ahí.');
      u.x = a.x; u.y = a.y; u.mov = 1;
      const c = cas(s, u.x, u.y);
      if (esAgua(c) !== !!u.mar) { u.mar = esAgua(c) ? 1 : 0; u.atq = 1; }
      if (!u.mar) delete u.mar;
      descubrir(s, j, u.x, u.y, Math.max(c.t === 'm' ? 2 : 1, UNIDADES[u.tipo].vista || 1));
      if (c.rq) { delete c.rq; yo.reliq++; nota(s, j, `${yo.nombre} encuentra una reliquia: +1 de oro cada turno.`, u.x, u.y); }
      break;
    }
    case 'atacar': {
      const u = mia(s, j, a.u), d = objetivos(s, u).find(o => o.x === a.x && o.y === a.y);
      if (!d) falla('No puede atacar ahí.');
      const r = choque(s, u, d), cuerpo = dist(u.x, u.y, d.x, d.y) <= 1;
      d.vida -= r.dano; u.atq = 1;
      if (!fuerza(s, u).agil) u.mov = 1;
      if (r.mata) {
        baja(s, d, j);
        nota(s, j, `${yo.nombre} acaba con un ${UNIDADES[d.tipo].n.toLowerCase()} de ${nombreDe(s, d.j)}.`, d.x, d.y);
        u.b = (u.b || 0) + 1;
        if (u.b === 3 && !u.vet) { u.vet = 1; u.vida += 5; nota(s, j, `Un ${UNIDADES[u.tipo].n.toLowerCase()} de ${yo.nombre} se hace veterano.`, u.x, u.y); }
        if (fuerza(s, u).carga) u.atq = 0;
        if (cuerpo && esAgua(cas(s, d.x, d.y)) === !!u.mar && (cas(s, d.x, d.y).t !== 'm' || tiene(s, j, 'escalada'))) { u.x = d.x; u.y = d.y; descubrir(s, j, u.x, u.y, 1); }
      } else {
        u.vida -= r.contra;
        if (u.vida <= 0) { baja(s, u, d.j); nota(s, d.j, `Un ${UNIDADES[u.tipo].n.toLowerCase()} de ${yo.nombre} cae al atacar.`, d.x, d.y); }
      }
      break;
    }
    case 'tomar': {
      const u = mia(s, j, a.u), c = ciudadEn(s, u.x, u.y);
      if (!c || c.dueno === j) falla('Aquí no hay nada que tomar.');
      if (u.mov || u.atq) falla('Tiene que empezar el turno en la ciudad para tomarla.');
      const antes = c.dueno;
      c.dueno = j; u.mov = 1; u.atq = 1;
      for (const o of s.unidades) if (o.casa === c.id && o.j !== j) o.casa = null;
      if (antes < 0) reclamar(s, c);
      for (const q of s.mapa) if (q.d === c.id) q.o = j;
      descubrir(s, j, c.x, c.y, c.radio + 1);
      nota(s, j, antes < 0 ? `${yo.nombre} se queda con la aldea de ${c.nombre}.` : `${yo.nombre} toma ${c.nombre}, que era de ${nombreDe(s, antes)}.`, c.x, c.y, antes >= 0);
      if (antes >= 0 && !s.ciudades.some(q => q.dueno === antes)) eliminar(s, antes, j);
      break;
    }
    case 'saquear': {
      const u = mia(s, j, a.u), c = cas(s, u.x, u.y);
      if (!puedeSaquear(s, u)) falla('Aquí no hay nada que saquear.');
      nota(s, j, `${yo.nombre} saquea ${c.e === 'maravilla' ? 'la Maravilla' : 'un edificio'} de ${nombreDe(s, c.o)}.`, u.x, u.y, c.e === 'maravilla');
      delete c.e; yo.rec.o += 3; u.atq = 1; u.mov = 1;
      break;
    }
    case 'acampar': {
      const u = mia(s, j, a.u);
      if (!puedeAcampar(s, u)) falla('Aquí no se puede acampar: tiene que ser tierra libre pegada a tu territorio, con un aldeano que no haya hecho nada.');
      pagar(OBRAS.campamento.coste);
      const casa = s.ciudades.filter(c => c.dueno === j).sort((p, q) => dist(p.x, p.y, u.x, u.y) - dist(q.x, q.y, u.x, u.y))[0];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const q = cas(s, u.x + dx, u.y + dy); if (q && q.d == null && !q.ci && dist(u.x, u.y, u.x + dx, u.y + dy) <= 1) { q.d = casa.id; q.o = j; } }
      cas(s, u.x, u.y).e = 'campamento'; descubrir(s, j, u.x, u.y, 2); u.mov = 1; u.atq = 1;
      nota(s, j, `${yo.nombre} monta un campamento.`, u.x, u.y);
      break;
    }
    case 'fundar': {
      const u = mia(s, j, a.u);
      if (!puedeFundar(s, u)) falla('Aquí no se puede fundar: tiene que ser tierra libre, a tres casillas o más de otra ciudad.');
      s.unidades = s.unidades.filter(o => o !== u);
      delete cas(s, u.x, u.y).e;
      const c = fundar(s, u.x, u.y, j, false); reclamar(s, c);
      nota(s, j, `${yo.nombre} funda ${c.nombre}.`, c.x, c.y, true);
      break;
    }
    case 'curar': {
      const u = mia(s, j, a.u);
      if (!puedeCurar(s, u)) falla('No hay a quién curar.');
      for (const o of s.unidades) if (o.j === j && o !== u && dist(o.x, o.y, u.x, u.y) <= 1) o.vida = Math.min(tope(o), o.vida + 4);
      u.atq = 1; u.mov = 1;
      break;
    }
    case 'ruina': {
      const u = mia(s, j, a.u), c = cas(s, u.x, u.y);
      if (!c.ru) falla('Aquí no hay ruinas.');
      delete c.ru; u.mov = 1; u.atq = 1;
      const q = tirar(s), libres = Object.keys(TECS).filter(t => !tiene(s, j, t) && TECS[t].edad <= yo.edad && (!TECS[t].de || tiene(s, j, TECS[t].de)));
      if (q < .3) { yo.rec.o += 6; nota(s, j, `${yo.nombre} encuentra 6 de oro en unas ruinas.`, u.x, u.y); }
      else if (q < .55) { yo.rec.c += 8; yo.rec.m += 4; nota(s, j, `${yo.nombre} encuentra una despensa en unas ruinas.`, u.x, u.y); }
      else if (q < .8 || !libres.length) { descubrir(s, j, u.x, u.y, 4); u.vida = tope(u); nota(s, j, `${yo.nombre} encuentra un mapa antiguo en unas ruinas.`, u.x, u.y); }
      else { const t = libres[Math.floor(tirar(s) * libres.length)]; yo.tecs.push(t); nota(s, j, `${yo.nombre} descifra unos pergaminos y aprende ${TECS[t].n}.`, u.x, u.y); }
      break;
    }
    case 'disolver': { const u = mia(s, j, a.u); s.unidades = s.unidades.filter(o => o !== u); break; }
    case 'entrenar': {
      const c = ciudadDe(s, a.c), U = UNIDADES[a.tipo];
      if (!c || c.dueno !== j) falla('Esa ciudad no es tuya.');
      if (!U || a.tipo === 'coloso') falla('Esa unidad no existe.');
      saber(U.tec);
      if ((U.ed || 1) > yo.edad) falla(`Eso es de la edad de ${EDADES[U.ed].n}.`);
      const sale = salida(s, c);
      if (!sale) falla('No hay sitio: la ciudad y las casillas de alrededor están ocupadas.');
      if (U.civil ? civiles(s, c) >= cupoCivil(c) : tropas(s, c) >= cupo(s, c)) falla(U.civil ? 'La ciudad no puede mantener más aldeanos hasta que crezca.' : 'La ciudad no puede mantener más tropas hasta que crezca.');
      pagar(U.coste); nueva(s, j, a.tipo, sale[0], sale[1], c.id);
      break;
    }
    case 'crecer': {
      const c = ciudadDe(s, a.c);
      if (!c || c.dueno !== j) falla('Esa ciudad no es tuya.');
      if (c.nivel >= 8) falla('La ciudad ya no puede crecer más.');
      pagar(precioCrecer(c)); c.nivel++; c.elegir++;
      break;
    }
    case 'obra': {
      const O = OBRAS[a.que];
      if (!O || !Number.isInteger(a.x) || !Number.isInteger(a.y) || !cabe(s, j, a.x, a.y, a.que)) falla('Eso no se puede hacer en esa casilla.');
      saber(O.tec); pagar(O.coste);
      const c = cas(s, a.x, a.y);
      if (a.que === 'camino') c.c = 1;
      else if (a.que === 'talar') { c.t = 'l'; delete c.r; yo.rec.m += 3; }
      else { c.e = a.que; delete c.r; if (a.que === 'maravilla') nota(s, j, `${yo.nombre} levanta una Maravilla.`, a.x, a.y, true); }
      break;
    }
    case 'tecnica': {
      const T = TECS[a.tec];
      if (!T) falla('Esa técnica no existe.');
      if (tiene(s, j, a.tec)) falla('Ya la tienes.');
      if (T.edad > yo.edad) falla(`Esa técnica es de la edad de ${EDADES[T.edad].n}.`);
      if (T.de) saber(T.de);
      pagar(precio(s, j, a.tec)); yo.tecs.push(a.tec);
      break;
    }
    case 'edad': {
      const f = faltaEdad(s, j);
      if (f) falla(f);
      pagar(precioEdad(s, j)); yo.edad++;
      nota(s, j, `${yo.nombre} entra en la edad de ${EDADES[yo.edad].n}.`, null, null, true);
      break;
    }
    case 'cambiar': {
      const n = cambio(s, j);
      if (!tieneMercado(s, j)) falla('Hace falta un mercado.');
      if (!hueco(a.de) || !hueco(a.a) || a.de === a.a) falla('Ese cambio no vale.');
      pagar({ [a.de]: n }); yo.rec[a.a]++;
      break;
    }
    case 'regalo': {
      const otro = s.jugadores[a.a];
      saber('comercio');
      if (!otro || a.a === j || !otro.vivo || !hueco(a.que) || !Number.isInteger(a.n) || a.n < 1) falla('Ese regalo no vale.');
      pagar({ [a.que]: a.n }); otro.rec[a.que] += a.n;
      nota(s, j, `${yo.nombre} regala ${a.n} de ${RECURSOS[a.que].n} a ${otro.nombre}.`, null, null, true);
      break;
    }
    case 'mejora': {
      const c = ciudadDe(s, a.c);
      if (!c || c.dueno !== j || !c.elegir) falla('Esa ciudad no tiene nada que elegir.');
      if (!mejoras(c).includes(a.que)) falla('Esa mejora no está disponible.');
      if (a.que === 'coloso') { if (unidadEn(s, c.x, c.y)) falla('Saca antes la unidad que hay en la ciudad.'); nueva(s, j, 'coloso', c.x, c.y, null); c.coloso = 1; }
      else if (a.que === 'gremio') c.gremios++;
      else if (a.que === 'granero') c.graneros++;
      else if (a.que === 'muralla') c.muralla = 1;
      else { c.radio = 2; reclamar(s, c); }
      c.elegir--;
      break;
    }
    case 'fin': pasar(s); break;
    default: falla('No entiendo esa acción.');
  }
  if (!s.fin) puntuar(s);
}

/** Lo que puede ver el jugador j (o todo, con j < 0 o al terminar). */
export function vista(s, j) {
  const todo = j < 0 || !!s.fin, v = todo ? null : s.jugadores[j].visto, ver = (x, y) => todo || v[y * s.n + x] === '1';
  return {
    v: s.v, n: s.n, modo: s.modo, limite: s.limite, tipo: s.tipo, ronda: s.ronda, turno: s.turno, fin: s.fin, yo: j,
    mapa: s.mapa.map((c, i) => todo || v[i] === '1' ? c : null),
    ciudades: s.ciudades.filter(c => ver(c.x, c.y)),
    unidades: s.unidades.filter(u => ver(u.x, u.y)),
    jugadores: s.jugadores.map((p, i) => ({
      u: p.u, nombre: p.nombre, tribu: p.tribu, bot: p.bot, vivo: p.vivo, puntos: p.puntos, edad: p.edad, reliq: p.reliq, mar: p.mar, ciudades: s.ciudades.filter(c => c.dueno === i).length,
      ...(todo || i === j ? { rec: p.rec, tecs: p.tecs, visto: todo ? '1'.repeat(s.n * s.n) : p.visto, renta: renta(s, i) } : { tecs: [], visto: '' })
    })),
    registro: s.registro.filter(e => e.g || e.j === j || (e.x != null && ver(e.x, e.y)))
  };
}
