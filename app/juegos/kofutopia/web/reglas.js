/* Reglas de Kofutopia. Las usa el servidor, que es quien manda, y también la página,
   para enseñar qué se puede hacer antes de pedirlo. Todo son funciones sobre el estado. */

export class Regla extends Error {}
const falla = m => { throw new Regla(m); };

/* ---------- catálogo ---------- */
export const TRIBUS = {
  brezo: { nombre: 'Brezo', color: '#b0578d', tec: 'recoleccion', lema: 'Recolectores de las colinas. Empiezan sabiendo recoger fruta.' },
  cumbre: { nombre: 'Cumbre', color: '#5f7f9c', tec: 'escalada', lema: 'Gente de montaña. Empiezan sabiendo cruzar los montes.' },
  ribera: { nombre: 'Ribera', color: '#2f7fc1', tec: 'pesca', lema: 'Pescadores de la costa. Empiezan sabiendo pescar.' },
  fronda: { nombre: 'Fronda', color: '#3d8b4f', tec: 'caza', lema: 'Cazadores del bosque. Empiezan sabiendo cazar.' },
  estepa: { nombre: 'Estepa', color: '#c98a2b', tec: 'monta', lema: 'Jinetes de la llanura. Empiezan con un jinete.' },
  yunque: { nombre: 'Yunque', color: '#b8442f', tec: 'escudos', lema: 'Herreros tozudos. Empiezan sabiendo hacer escudos.' },
  senda: { nombre: 'Senda', color: '#7a5cc2', tec: null, lema: 'Caminantes. Sin técnica, pero con dos lanceros y más oro.' },
  candil: { nombre: 'Candil', color: '#1f9c93', tec: null, lema: 'Estudiosos. Sin técnica, pero todas les cuestan menos.' }
};

export const TECS = {
  recoleccion: { n: 'Recolección', nivel: 1, de: null, da: 'Recoger fruta' },
  labranza: { n: 'Labranza', nivel: 2, de: 'recoleccion', da: 'Granjas en los cultivos' },
  molinos: { n: 'Molinos', nivel: 3, de: 'labranza', da: 'Molino: crece por cada granja vecina' },
  caza: { n: 'Caza', nivel: 1, de: null, da: 'Cazar en el bosque' },
  arqueria: { n: 'Arquería', nivel: 2, de: 'caza', da: 'Arquero. Defensa en el bosque' },
  ingenios: { n: 'Ingenios', nivel: 3, de: 'arqueria', da: 'Catapulta' },
  tala: { n: 'Tala', nivel: 2, de: 'caza', da: 'Aserraderos y talar bosque' },
  escalada: { n: 'Escalada', nivel: 1, de: null, da: 'Subir a los montes y defenderse en ellos' },
  mineria: { n: 'Minería', nivel: 2, de: 'escalada', da: 'Minas en el mineral' },
  forja: { n: 'Forja', nivel: 3, de: 'mineria', da: 'Espadachín. Fragua: crece por cada mina vecina' },
  pesca: { n: 'Pesca', nivel: 1, de: null, da: 'Pescar' },
  navegacion: { n: 'Navegación', nivel: 2, de: 'pesca', da: 'Puertos: las tropas embarcan en ellos' },
  velas: { n: 'Velas', nivel: 3, de: 'navegacion', da: 'Mar abierto y barcos más rápidos' },
  corso: { n: 'Corso', nivel: 3, de: 'navegacion', da: 'Barcos de guerra: más ataque y alcance' },
  monta: { n: 'Monta', nivel: 1, de: null, da: 'Jinete' },
  caminos: { n: 'Caminos', nivel: 2, de: 'monta', da: 'Caminos: se anda el doble por ellos' },
  ordenes: { n: 'Órdenes', nivel: 3, de: 'caminos', da: 'Caballero' },
  escudos: { n: 'Escudos', nivel: 1, de: null, da: 'Escudero' },
  ritos: { n: 'Ritos', nivel: 2, de: 'escudos', da: 'Chamán y templos' }
};

export const UNIDADES = {
  lancero: { n: 'Lancero', e: '🗡️', vida: 10, atq: 2, def: 2, mov: 1, alc: 1, coste: 2, tec: null },
  arquero: { n: 'Arquero', e: '🏹', vida: 10, atq: 2, def: 1, mov: 1, alc: 2, coste: 3, tec: 'arqueria' },
  jinete: { n: 'Jinete', e: '🐎', vida: 10, atq: 2, def: 1, mov: 2, alc: 1, coste: 3, tec: 'monta', agil: true, nota: 'Puede moverse después de atacar.' },
  escudero: { n: 'Escudero', e: '🛡️', vida: 15, atq: 1, def: 3, mov: 1, alc: 1, coste: 3, tec: 'escudos' },
  espadachin: { n: 'Espadachín', e: '⚔️', vida: 15, atq: 3, def: 3, mov: 1, alc: 1, coste: 5, tec: 'forja' },
  catapulta: { n: 'Catapulta', e: '☄️', vida: 10, atq: 4, def: 0, mov: 1, alc: 3, coste: 8, tec: 'ingenios' },
  caballero: { n: 'Caballero', e: '🏇', vida: 15, atq: 4, def: 1, mov: 3, alc: 1, coste: 8, tec: 'ordenes', carga: true, nota: 'Si mata, puede atacar otra vez.' },
  chaman: { n: 'Chamán', e: '🔮', vida: 10, atq: 0, def: 1, mov: 1, alc: 1, coste: 5, tec: 'ritos', cura: true, nota: 'Cura a los aliados de al lado.' },
  coloso: { n: 'Coloso', e: '🗿', vida: 40, atq: 5, def: 4, mov: 1, alc: 1, coste: 0, tec: '-' }
};

export const OBRAS = {
  recoger: { n: 'Recoger fruta', tec: 'recoleccion', coste: 2, pob: 1 },
  cazar: { n: 'Cazar', tec: 'caza', coste: 2, pob: 1 },
  pescar: { n: 'Pescar', tec: 'pesca', coste: 2, pob: 1 },
  granja: { n: 'Granja', tec: 'labranza', coste: 5, pob: 2 },
  mina: { n: 'Mina', tec: 'mineria', coste: 5, pob: 2 },
  aserradero: { n: 'Aserradero', tec: 'tala', coste: 3, pob: 1 },
  talar: { n: 'Talar el bosque', tec: 'tala', coste: 0, pob: 0, da: '+1 de oro y queda llano' },
  puerto: { n: 'Puerto', tec: 'navegacion', coste: 7, pob: 1 },
  molino: { n: 'Molino', tec: 'molinos', coste: 5, pob: 0, da: '+1 habitante por granja vecina' },
  fragua: { n: 'Fragua', tec: 'forja', coste: 5, pob: 0, da: '+1 habitante por mina vecina' },
  templo: { n: 'Templo', tec: 'ritos', coste: 10, pob: 2, da: '+2 habitantes y 60 puntos' },
  camino: { n: 'Camino', tec: 'caminos', coste: 1, pob: 0, da: 'Se anda el doble' }
};

export const MEJORAS = {
  mercado: { n: 'Mercado', da: '+1 de oro cada turno' },
  muralla: { n: 'Muralla', da: 'Quien defienda la ciudad aguanta mucho más' },
  ensanche: { n: 'Ensanche', da: 'El territorio de la ciudad crece una casilla' },
  coloso: { n: 'Coloso', da: 'Aparece una unidad enorme en la ciudad (una vez por ciudad)' }
};

/* ---------- utilidades ---------- */
const VEC = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
export const dentro = (s, x, y) => x >= 0 && y >= 0 && x < s.n && y < s.n;
export const cas = (s, x, y) => dentro(s, x, y) ? s.mapa[y * s.n + x] : null;
export const dist = (a, b, c, d) => Math.max(Math.abs(a - c), Math.abs(b - d));
export const unidadEn = (s, x, y) => s.unidades.find(u => u.x === x && u.y === y);
export const ciudadEn = (s, x, y) => s.ciudades.find(c => c.x === x && c.y === y);
export const ciudadDe = (s, id) => s.ciudades.find(c => c.id === id);
export const tiene = (s, j, t) => s.jugadores[j].tecs.includes(t);
export const ve = (s, j, x, y) => s.jugadores[j].visto[y * s.n + x] === '1';
const esAgua = c => c.t === 'a' || c.t === 'p';

function tirar(s) {
  let t = s.rng = (s.rng + 0x6D2B79F5) | 0;
  t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
function descubrir(s, j, x, y, r) {
  const a = s.jugadores[j].visto.split('');
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dentro(s, x + dx, y + dy)) a[(y + dy) * s.n + x + dx] = '1';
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
const SIL3 = ['a', 'e', 'o', 'ar', 'en', 'ia', 'ona', 'edo', 'ales', 'osa', 'illa', 'ete', 'ún', 'az'];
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

function terreno(s, k) {
  const n = s.n, r1 = ruido(s, 4), r2 = ruido(s, 2), r3 = ruido(s, 3), r4 = ruido(s, 2.5);
  const alto = [], roca = [], hoja = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const b = Math.max(Math.abs(x - (n - 1) / 2), Math.abs(y - (n - 1) / 2)) / ((n - 1) / 2);
    alto.push(.65 * r1(x, y) + .35 * r2(x, y) - .3 * b ** 3); roca.push(r3(x, y)); hoja.push(r4(x, y));
  }
  const mar = corte(alto, .26), monte = corte(roca, .84), bosque = corte(hoja, .6);
  s.mapa = alto.map((a, i) => ({ t: a < mar ? 'p' : roca[i] > monte ? 'm' : hoja[i] > bosque ? 'b' : 'l' }));
  // capitales: lo más separadas posible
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
    for (const [dx, dy] of VEC) { const c = cas(s, x + dx, y + dy), k = (y + dy) * n + x + dx; if (c && (c.t === 'l' || c.t === 'b') && !visto.has(k)) { visto.add(k); cola.push([x + dx, y + dy]); } }
  }
  return cap.every(([x, y]) => visto.has(y * n + x));
}
function barajar(s, v) { for (let i = v.length - 1; i > 0; i--) { const k = Math.floor(tirar(s) * (i + 1)); [v[i], v[k]] = [v[k], v[i]]; } return v; }
function fundar(s, x, y, dueno, cap) {
  const c = { id: s.ciudades.length, x, y, nombre: bautizar(s), dueno, nivel: 1, pob: 0, cap: cap ? 1 : 0, mercados: 0, muralla: 0, radio: 1, elegir: 0 };
  s.ciudades.push(c);
  Object.assign(cas(s, x, y), { t: 'l', ci: 1, r: undefined, ru: undefined });
  return c;
}
function reclamar(s, c) {
  for (let dy = -c.radio; dy <= c.radio; dy++) for (let dx = -c.radio; dx <= c.radio; dx++) {
    const q = cas(s, c.x + dx, c.y + dy);
    if (q && q.d == null && (!q.ci || (!dx && !dy))) { q.d = c.id; q.o = c.dueno; }
  }
  if (c.dueno >= 0) descubrir(s, c.dueno, c.x, c.y, c.radio + 1);
}

/** plazas: [{ u, nombre, tribu, bot }]. Devuelve el estado inicial de la partida. */
export function crear({ modo = 'puntos', limite = 30, tam = 0, semilla = 1 }, plazas) {
  const k = plazas.length, n = Math.max(9, [0, 0, 11, 13, 15, 16, 17, 18, 19][k] + tam * 2);
  let s, cap;
  for (let i = 0; i < 60 && !cap; i++) {
    s = { v: 1, n, rng: (semilla + i * 7919) | 0, modo, limite, ronda: 1, turno: 0, sig: 1, mapa: [], ciudades: [], unidades: [], jugadores: [], registro: [], fin: null };
    cap = terreno(s, k);
    if (cap) {
      for (const [x, y] of cap) { // alrededor de cada capital: tierra y algo que recoger
        const v = barajar(s, VEC.map(([dx, dy]) => cas(s, x + dx, y + dy)));
        [['l', 'fruta'], ['l', 'fruta'], ['b', 'caza'], ['l', 'cultivo'], ['m', 'mineral'], ['a', 'pesca'], ['l'], ['b']].forEach(([t, r], q) => { v[q].t = t; v[q].r = r; });
        cas(s, x, y).t = 'l';
      }
      if (i < 50 && !unidas(s, cap)) cap = null;
    }
  }
  if (!cap) falla('No ha salido un mapa jugable. Prueba otra vez.');
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { // la costa es agua baja
    const c = cas(s, x, y);
    if (c.t === 'p' && VEC.some(([dx, dy]) => { const q = cas(s, x + dx, y + dy); return q && !esAgua(q); })) c.t = 'a';
  }
  const orden = barajar(s, plazas.map((p, i) => i));
  s.jugadores = orden.map(i => {
    const p = plazas[i], T = TRIBUS[p.tribu];
    return { u: p.u ?? null, nombre: p.nombre, tribu: p.tribu, bot: p.bot ? 1 : 0, oro: p.tribu === 'senda' ? 8 : 5, tecs: T.tec ? [T.tec] : [], visto: '0'.repeat(n * n), vivo: 1, puntos: 0, bajas: 0 };
  });
  s.jugadores.forEach((p, j) => {
    const [x, y] = cap[j], c = fundar(s, x, y, j, true);
    reclamar(s, c); descubrir(s, j, x, y, 2);
    nueva(s, j, p.tribu === 'estepa' ? 'jinete' : 'lancero', x, y, c.id, false);
    if (p.tribu === 'senda') { const [dx, dy] = VEC.find(([a, b]) => !esAgua(cas(s, x + a, y + b)) && cas(s, x + a, y + b).t !== 'm'); nueva(s, j, 'lancero', x + dx, y + dy, c.id, false); }
  });
  // aldeas sin dueño
  const tierra = []; s.mapa.forEach((c, i) => { if (!esAgua(c)) tierra.push([i % n, Math.floor(i / n)]); });
  const aldeas = Math.max(2, Math.round(tierra.length / 14) - k);
  for (const [x, y] of barajar(s, tierra.filter(([x, y]) => x > 0 && y > 0 && x < n - 1 && y < n - 1))) {
    if (s.ciudades.length >= k + aldeas) break;
    if (s.ciudades.every(c => dist(c.x, c.y, x, y) >= 3)) fundar(s, x, y, -1, false);
  }
  // recursos y ruinas
  s.mapa.forEach((c, i) => {
    if (c.ci || c.r || c.d != null) return;
    const q = tirar(s);
    if (c.t === 'l') c.r = q < .16 ? 'fruta' : q < .32 ? 'cultivo' : undefined;
    else if (c.t === 'b') c.r = q < .35 ? 'caza' : undefined;
    else if (c.t === 'm') c.r = q < .45 ? 'mineral' : undefined;
    else if (c.t === 'a') c.r = q < .3 ? 'pesca' : undefined;
  });
  let ruinas = Math.max(2, k);
  for (const [x, y] of barajar(s, tierra)) {
    const c = cas(s, x, y);
    if (!ruinas) break;
    if (!c.ci && !c.r && c.t !== 'm' && c.d == null && s.ciudades.every(o => dist(o.x, o.y, x, y) >= 2)) { c.ru = 1; ruinas--; }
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
/** Qué pasaría si a ataca a d: daño que hace, daño que recibe de vuelta y si alguien cae. */
export function choque(s, a, d) {
  const fa = fuerza(s, a), fd = fuerza(s, d);
  const dano = golpe(fa.atq, a.vida, UNIDADES[a.tipo].vida, fd.def, amparo(s, d)), mata = dano >= d.vida;
  let contra = 0;
  if (!mata && dist(a.x, a.y, d.x, d.y) <= fd.alc) contra = Math.round(golpe(fd.atq, d.vida - dano, UNIDADES[d.tipo].vida, fa.def, amparo(s, a)) * .7);
  return { dano, mata, contra, muere: contra >= a.vida };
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
/** Casillas a las que puede ir esta unidad ahora: Map de índice → { x, y }. */
export function alcanzables(s, u) {
  const sal = new Map();
  if (u.mov) return sal;
  const n = s.n, m = fuerza(s, u).mov, mejor = new Map([[u.y * n + u.x, m]]), cola = [[u.x, u.y, m]];
  const rivales = s.unidades.filter(o => o.j !== u.j && ve(s, u.j, o.x, o.y));
  while (cola.length) {
    const [x, y, r] = cola.shift();
    if (r <= 0 || mejor.get(y * n + x) > r) continue;
    for (const [dx, dy] of VEC) {
      const a = x + dx, b = y + dy, c = cas(s, a, b), k = b * n + a;
      if (!c || !ve(s, u.j, a, b)) continue;
      const o = unidadEn(s, a, b);
      if (o && o.j !== u.j) continue;
      const p = paso(s, u, x, y, a, b);
      if (!p) continue;
      let q = p[1] ? 0 : Math.max(0, r - p[0]);
      if (rivales.some(e => dist(e.x, e.y, a, b) <= 1)) q = 0;
      if (!mejor.has(k) || q > mejor.get(k)) { mejor.set(k, q); cola.push([a, b, q]); if (!o) sal.set(k, { x: a, y: b }); }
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
export const puedeCurar = (s, u) => !!fuerza(s, u).cura && !u.atq && s.unidades.some(o => o.j === u.j && o !== u && dist(o.x, o.y, u.x, u.y) <= 1 && o.vida < UNIDADES[o.tipo].vida);

export function precio(s, j, t) {
  const c = s.ciudades.filter(q => q.dueno === j).length;
  return TECS[t].nivel * (c + (s.jugadores[j].tribu === 'candil' ? 2 : 3));
}
export const renta = (s, j) => s.ciudades.filter(c => c.dueno === j && !s.unidades.some(u => u.x === c.x && u.y === c.y && u.j !== j)).reduce((t, c) => t + c.nivel + c.cap + c.mercados, 0);
export const tropas = (s, c) => s.unidades.filter(u => u.casa === c.id).length;

function cabe(s, j, x, y, que) {
  const c = cas(s, x, y);
  if (!c || c.ci) return false;
  if (que === 'camino') return (c.t === 'l' || c.t === 'b') && !c.c && (c.o == null || c.o === j) && ve(s, j, x, y);
  if (c.o !== j) return false;
  const unico = () => c.t === 'l' && !c.e && !c.r && !c.ru && !s.mapa.some(q => q && q.d === c.d && q.e === que);
  switch (que) {
    case 'recoger': return c.r === 'fruta';
    case 'cazar': return c.r === 'caza';
    case 'pescar': return c.r === 'pesca';
    case 'granja': return c.r === 'cultivo' && !c.e;
    case 'mina': return c.r === 'mineral' && !c.e;
    case 'aserradero': return c.t === 'b' && !c.e && !c.r;
    case 'talar': return c.t === 'b' && !c.e;
    case 'puerto': return c.t === 'a' && !c.e;
    case 'molino': case 'fragua': case 'templo': return unico();
  }
  return false;
}
/** Lo que se puede hacer en una casilla: [{ que, coste, falta }] (falta: técnica que no se tiene). */
export function obras(s, j, x, y) {
  return Object.keys(OBRAS).filter(q => cabe(s, j, x, y, q)).map(q => ({ que: q, coste: OBRAS[q].coste, falta: tiene(s, j, OBRAS[q].tec) ? null : OBRAS[q].tec }));
}
export function reclutables(s, j) {
  return Object.keys(UNIDADES).filter(t => t !== 'coloso').map(t => ({ tipo: t, coste: UNIDADES[t].coste, falta: !UNIDADES[t].tec || tiene(s, j, UNIDADES[t].tec) ? null : UNIDADES[t].tec }));
}
export const mejoras = c => ['mercado', ...(c.muralla ? [] : ['muralla']), ...(c.radio < 2 ? ['ensanche'] : []), ...(c.nivel >= 4 && !c.coloso ? ['coloso'] : [])];

export function puntuar(s) {
  s.jugadores.forEach((p, j) => {
    p.puntos = s.ciudades.filter(c => c.dueno === j).reduce((t, c) => t + 80 + 40 * c.nivel, 0)
      + p.tecs.reduce((t, q) => t + 30 * TECS[q].nivel, 0)
      + 3 * (p.visto.split('1').length - 1)
      + s.unidades.filter(u => u.j === j).reduce((t, u) => t + (5 * UNIDADES[u.tipo].coste || 50), 0)
      + 60 * s.mapa.filter(c => c.e === 'templo' && c.o === j).length + 10 * p.bajas;
  });
}

/* ---------- acciones ---------- */
function crecer(s, c, n) {
  c.pob += n;
  while (c.pob >= c.nivel + 1) { c.pob -= c.nivel + 1; c.nivel++; c.elegir++; }
}
function acabar(s, motivo) {
  puntuar(s);
  const orden = s.jugadores.map((p, i) => i).sort((a, b) => (s.jugadores[b].vivo - s.jugadores[a].vivo) || (s.jugadores[b].puntos - s.jugadores[a].puntos));
  s.fin = { motivo, ganador: orden[0], orden };
  nota(s, orden[0], `${nombreDe(s, orden[0])} gana la partida.`, null, null, true);
}
function eliminar(s, j, por) {
  s.jugadores[j].vivo = 0;
  s.unidades = s.unidades.filter(u => u.j !== j);
  nota(s, por, `${nombreDe(s, j)} se queda sin ciudades y cae.`, null, null, true);
  if (s.jugadores.filter(p => p.vivo).length < 2) acabar(s, 'conquista');
}
function empezarTurno(s) {
  const j = s.turno;
  for (const u of s.unidades) if (u.j === j) { u.mov = 0; u.atq = 0; }
  if (s.ronda > 1) s.jugadores[j].oro += renta(s, j);
}
function pasar(s) {
  const j = s.turno, N = s.jugadores.length;
  for (const u of s.unidades) if (u.j === j && !u.mov && !u.atq) u.vida = Math.min(UNIDADES[u.tipo].vida, u.vida + (cas(s, u.x, u.y).o === j ? 4 : 2));
  let k = j;
  do { k++; if (k >= N) { k = 0; s.ronda++; } } while (!s.jugadores[k].vivo);
  s.turno = k;
  if (s.ronda > s.limite) return acabar(s, 'puntos');
  empezarTurno(s);
}
const mia = (s, j, id) => s.unidades.find(u => u.id === id && u.j === j) || falla('Esa unidad no es tuya.');

/** Aplica una acción del jugador j. Cambia el estado, o lanza Regla con el motivo. */
export function aplicar(s, j, a) {
  if (s.fin) falla('La partida ha terminado.');
  if (s.turno !== j) falla('No es tu turno.');
  const yo = s.jugadores[j], pagar = n => { if (yo.oro < n) falla('No te llega el oro.'); yo.oro -= n; };
  const saber = t => { if (t && !tiene(s, j, t)) falla(`Te falta la técnica ${TECS[t]?.n || ''}.`); };
  switch (a?.t) {
    case 'mover': {
      const u = mia(s, j, a.u), d = alcanzables(s, u).get(a.y * s.n + a.x);
      if (!Number.isInteger(a.x) || !Number.isInteger(a.y) || !d) falla('No puede llegar ahí.');
      u.x = a.x; u.y = a.y; u.mov = 1;
      const c = cas(s, u.x, u.y);
      if (esAgua(c) !== !!u.mar) { u.mar = esAgua(c) ? 1 : 0; u.atq = 1; }
      if (!u.mar) delete u.mar;
      descubrir(s, j, u.x, u.y, c.t === 'm' ? 2 : 1);
      break;
    }
    case 'atacar': {
      const u = mia(s, j, a.u), d = objetivos(s, u).find(o => o.x === a.x && o.y === a.y);
      if (!d) falla('No puede atacar ahí.');
      const r = choque(s, u, d), cuerpo = dist(u.x, u.y, d.x, d.y) <= 1;
      d.vida -= r.dano; u.atq = 1;
      if (!fuerza(s, u).agil) u.mov = 1;
      if (r.mata) {
        s.unidades = s.unidades.filter(o => o !== d); yo.bajas++;
        nota(s, j, `${nombreDe(s, j)} acaba con un ${UNIDADES[d.tipo].n.toLowerCase()} de ${nombreDe(s, d.j)}.`, d.x, d.y);
        if (fuerza(s, u).carga) u.atq = 0;
        if (cuerpo && esAgua(cas(s, d.x, d.y)) === !!u.mar && (cas(s, d.x, d.y).t !== 'm' || tiene(s, j, 'escalada'))) { u.x = d.x; u.y = d.y; descubrir(s, j, u.x, u.y, 1); }
      } else {
        u.vida -= r.contra;
        if (u.vida <= 0) { s.unidades = s.unidades.filter(o => o !== u); s.jugadores[d.j].bajas++; nota(s, d.j, `Un ${UNIDADES[u.tipo].n.toLowerCase()} de ${nombreDe(s, j)} cae al atacar.`, d.x, d.y); }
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
    case 'curar': {
      const u = mia(s, j, a.u);
      if (!puedeCurar(s, u)) falla('No hay a quién curar.');
      for (const o of s.unidades) if (o.j === j && o !== u && dist(o.x, o.y, u.x, u.y) <= 1) o.vida = Math.min(UNIDADES[o.tipo].vida, o.vida + 4);
      u.atq = 1; u.mov = 1;
      break;
    }
    case 'ruina': {
      const u = mia(s, j, a.u), c = cas(s, u.x, u.y);
      if (!c.ru) falla('Aquí no hay ruinas.');
      delete c.ru; u.mov = 1; u.atq = 1;
      const q = tirar(s), mi = s.ciudades.filter(o => o.dueno === j).sort((m, n) => dist(m.x, m.y, u.x, u.y) - dist(n.x, n.y, u.x, u.y))[0];
      if (q < .4 || !mi) { yo.oro += 6; nota(s, j, `${yo.nombre} encuentra 6 de oro en unas ruinas.`, u.x, u.y); }
      else if (q < .75) { crecer(s, mi, 2); nota(s, j, `Unos colonos de las ruinas se van a ${mi.nombre}.`, u.x, u.y); }
      else { descubrir(s, j, u.x, u.y, 4); u.vida = UNIDADES[u.tipo].vida; nota(s, j, `${yo.nombre} encuentra un mapa antiguo en unas ruinas.`, u.x, u.y); }
      break;
    }
    case 'disolver': { const u = mia(s, j, a.u); s.unidades = s.unidades.filter(o => o !== u); break; }
    case 'entrenar': {
      const c = ciudadDe(s, a.c), U = UNIDADES[a.tipo];
      if (!c || c.dueno !== j) falla('Esa ciudad no es tuya.');
      if (!U || a.tipo === 'coloso') falla('Esa unidad no existe.');
      saber(U.tec);
      if (unidadEn(s, c.x, c.y)) falla('La ciudad está ocupada: mueve antes la unidad que hay dentro.');
      if (tropas(s, c) >= c.nivel + 1) falla('La ciudad no puede mantener más tropas hasta que crezca.');
      pagar(U.coste); nueva(s, j, a.tipo, c.x, c.y, c.id);
      break;
    }
    case 'obra': {
      const O = OBRAS[a.que];
      if (!O || !Number.isInteger(a.x) || !Number.isInteger(a.y) || !cabe(s, j, a.x, a.y, a.que)) falla('Eso no se puede hacer en esa casilla.');
      saber(O.tec); pagar(O.coste);
      const c = cas(s, a.x, a.y), ci = ciudadDe(s, c.d), junto = e => VEC.filter(([dx, dy]) => { const q = cas(s, a.x + dx, a.y + dy); return q && q.e === e && q.o === j; }).length;
      let pob = O.pob;
      if (a.que === 'camino') c.c = 1;
      else if (a.que === 'talar') { c.t = 'l'; delete c.r; yo.oro++; }
      else if (['recoger', 'cazar', 'pescar'].includes(a.que)) delete c.r;
      else {
        c.e = a.que; delete c.r;
        pob += { granja: junto('molino'), mina: junto('fragua'), molino: junto('granja'), fragua: junto('mina') }[a.que] || 0;
      }
      if (pob && ci) crecer(s, ci, pob);
      break;
    }
    case 'tecnica': {
      const T = TECS[a.tec];
      if (!T) falla('Esa técnica no existe.');
      if (tiene(s, j, a.tec)) falla('Ya la tienes.');
      if (T.de) saber(T.de);
      pagar(precio(s, j, a.tec)); yo.tecs.push(a.tec);
      break;
    }
    case 'mejora': {
      const c = ciudadDe(s, a.c);
      if (!c || c.dueno !== j || !c.elegir) falla('Esa ciudad no tiene nada que elegir.');
      if (!mejoras(c).includes(a.que)) falla('Esa mejora no está disponible.');
      if (a.que === 'coloso') { if (unidadEn(s, c.x, c.y)) falla('Saca antes la unidad que hay en la ciudad.'); nueva(s, j, 'coloso', c.x, c.y, null); c.coloso = 1; }
      else if (a.que === 'mercado') c.mercados++;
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
    n: s.n, modo: s.modo, limite: s.limite, ronda: s.ronda, turno: s.turno, fin: s.fin, yo: j,
    mapa: s.mapa.map((c, i) => todo || v[i] === '1' ? c : null),
    ciudades: s.ciudades.filter(c => ver(c.x, c.y)),
    unidades: s.unidades.filter(u => ver(u.x, u.y)),
    jugadores: s.jugadores.map((p, i) => ({
      u: p.u, nombre: p.nombre, tribu: p.tribu, bot: p.bot, vivo: p.vivo, puntos: p.puntos, ciudades: s.ciudades.filter(c => c.dueno === i).length,
      ...(todo || i === j ? { oro: p.oro, tecs: p.tecs, visto: todo ? '1'.repeat(s.n * s.n) : p.visto, renta: renta(s, i) } : { tecs: [], visto: '' })
    })),
    registro: s.registro.filter(e => e.g || e.j === j || (e.x != null && ver(e.x, e.y)))
  };
}
