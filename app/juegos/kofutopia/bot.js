/* Rivales manejados por la máquina. Juegan con las mismas reglas y viendo lo mismo que vería una persona. */
import { aplicar, alcanzables, objetivos, choque, obras, reclutables, mejoras, precio, precioEdad, precioCrecer, faltaEdad, llega, renta, cupo, tropas, tieneMercado, puedeTomar, puedeSaquear, puedeFundar, puedeAcampar, trabajo, civiles, cupoCivil, cas, dist, ve, tiene, unidadEn, ciudadEn, TECS, UNIDADES } from './web/reglas.js';

const PAR = [[-1, -1], [0, -1], [-1, 0], [1, 0], [-1, 1], [0, 1]], IMPAR = [[0, -1], [1, -1], [-1, 0], [1, 0], [0, 1], [1, 1]], vec = y => y & 1 ? IMPAR : PAR;
const GUSTO = ['caballero', 'espadachin', 'catapulta', 'jinete', 'arquero', 'escudero', 'lancero'];

/** Pasos por tierra desde (x, y) a cada casilla que el jugador conoce y puede pisar. */
function pasos(s, j, x, y) {
  const n = s.n, d = new Map([[y * n + x, 0]]), cola = [[x, y]], monte = tiene(s, j, 'escalada');
  while (cola.length) {
    const [a, b] = cola.shift(), p = d.get(b * n + a);
    for (const [dx, dy] of vec(b)) {
      const c = cas(s, a + dx, b + dy), k = (b + dy) * n + a + dx;
      if (!c || d.has(k) || !ve(s, j, a + dx, b + dy) || c.t === 'a' || c.t === 'p' || (c.t === 'm' && !monte)) continue;
      d.set(k, p + 1); cola.push([a + dx, b + dy]);
    }
  }
  return d;
}

export function turnoBot(s, j) {
  const yo = s.jugadores[j], n = s.n;
  const haz = a => { try { aplicar(s, j, a); return true; } catch { return false; } };
  const mias = () => s.ciudades.filter(c => c.dueno === j);
  const elegir = () => { for (const c of mias()) while (c.elegir && !s.fin) { const m = mejoras(c); if (!haz({ t: 'mejora', c: c.id, que: c.radio < 2 ? 'ensanche' : m.includes('coloso') && !unidadEn(s, c.x, c.y) ? 'coloso' : c.nivel === 4 && !c.muralla ? 'muralla' : yo.rec.c < yo.rec.o ? 'granero' : 'gremio' })) break; } };
  const pegar = u => {
    let mejor = null, nota = 0;
    for (const o of objetivos(s, u)) { const r = choque(s, u, o), v = r.mata ? 100 + UNIDADES[o.tipo].coste : r.muere ? -100 : r.dano - r.contra * .8 + (ciudadEn(s, u.x, u.y) ? 2 : 0); if (v > nota) { nota = v; mejor = o; } }
    return mejor ? haz({ t: 'atacar', u: u.id, x: mejor.x, y: mejor.y }) : false;
  };

  elegir();
  // tropas
  const reparto = new Map();
  for (const id of s.unidades.filter(u => u.j === j).map(u => u.id)) {
    if (s.fin) return;
    const u = s.unidades.find(o => o.id === id);
    if (!u) continue;
    if (u.tipo === 'aldeano') { // a trabajar: la mejor casilla que tenga a mano; si está en la linde y sobra madera, acampa
      const vale = (x, y) => { const c = cas(s, x, y), t = trabajo(s, { ...u, x, y }); return t ? 2 : c.e && c.o === j && c.e !== 'torre' && c.e !== 'campamento' && c.e !== 'cuartel' && c.e !== 'templo' && c.e !== 'maravilla' ? 1.5 : 0; };
      if (s.ronda > 5 && s.jugadores[j].rec.m >= 9 && puedeAcampar(s, u) && haz({ t: 'acampar', u: u.id })) continue;
      let sitio = null, nota = vale(u.x, u.y) + .1;
      for (const p of alcanzables(s, u).values()) { const c = cas(s, p.x, p.y); if (c.t === 'a' || c.t === 'p') continue; const v = vale(p.x, p.y) + (s.ronda > 5 && c.o == null ? .3 : 0); if (v > nota) { nota = v; sitio = p; } }
      if (!sitio && !vale(u.x, u.y)) sitio = [...alcanzables(s, u).values()].filter(p => { const c = cas(s, p.x, p.y); return c.t !== 'a' && c.t !== 'p'; })[(u.id + s.ronda) % 3];
      if (sitio) haz({ t: 'mover', u: u.id, x: sitio.x, y: sitio.y });
      continue;
    }
    if (u.tipo === 'colono') { // busca sitio libre y funda
      if (puedeFundar(s, u) && haz({ t: 'fundar', u: u.id })) continue;
      let sitio = null, nota = -1;
      for (const p of alcanzables(s, u).values()) { const c = cas(s, p.x, p.y); if (c.t === 'a' || c.t === 'p') continue; const d = Math.min(...s.ciudades.map(q => dist(q.x, q.y, p.x, p.y))) + (c.o == null ? .5 : 0); if (d > nota) { nota = d; sitio = p; } }
      if (sitio) haz({ t: 'mover', u: u.id, x: sitio.x, y: sitio.y });
      continue;
    }
    if (puedeTomar(s, u) && haz({ t: 'tomar', u: u.id })) continue;
    if (cas(s, u.x, u.y).ru && haz({ t: 'ruina', u: u.id })) continue;
    if (puedeSaquear(s, u) && haz({ t: 'saquear', u: u.id })) continue;
    pegar(u);
    if (!s.unidades.includes(u) || u.mov) continue;
    const aqui = ciudadEn(s, u.x, u.y);
    if (aqui && aqui.dueno !== j) continue; // espera al turno siguiente para tomarla
    const rival = s.unidades.filter(o => o.j !== j && ve(s, j, o.x, o.y));
    if (aqui && rival.some(o => dist(o.x, o.y, u.x, u.y) <= 3)) continue; // defiende su ciudad
    const ir = alcanzables(s, u);
    if (!ir.size || u.mar) continue;
    // destinos por orden de ganas: ciudades ajenas, ruinas, rivales cerca de casa, y explorar
    const metas = [];
    for (const c of s.ciudades) if (c.dueno !== j && ve(s, j, c.x, c.y)) metas.push([c.x, c.y, c.dueno < 0 ? 0 : 2, 'c' + c.id]);
    s.mapa.forEach((c, i) => { if ((c.ru || c.rq) && yo.visto[i] === '1') metas.push([i % n, Math.floor(i / n), 1, 'r' + i]); });
    for (const o of rival) if (mias().some(c => dist(c.x, c.y, o.x, o.y) <= 3)) metas.push([o.x, o.y, -1, 'u' + o.id]);
    let mejor = null, coste = 1e9;
    for (const [x, y, pena, clave] of metas) {
      if ((reparto.get(clave) || 0) >= 2) continue;
      const d = pasos(s, j, x, y), aq = d.get(u.y * n + u.x);
      if (aq == null) continue;
      if (aq + pena * 2 < coste) { coste = aq + pena * 2; mejor = { d, clave }; }
    }
    if (!mejor) { // a descubrir mapa: la casilla conocida más cercana que toque niebla
      const d = pasos(s, j, u.x, u.y); let bx = null, bd = 1e9;
      for (const [k, p] of d) { const x = k % n, y = Math.floor(k / n); if (p < bd && p > 0 && vec(y).some(([dx, dy]) => cas(s, x + dx, y + dy) && !ve(s, j, x + dx, y + dy))) { bd = p; bx = [x, y]; } }
      if (bx) mejor = { d: pasos(s, j, bx[0], bx[1]), clave: 'x' };
    }
    if (!mejor) continue;
    reparto.set(mejor.clave, (reparto.get(mejor.clave) || 0) + 1);
    let sitio = null, sd = mejor.d.get(u.y * n + u.x);
    for (const [k, p] of ir) { const q = mejor.d.get(k); if (q != null && q < sd) { sd = q; sitio = p; } }
    if (sitio && haz({ t: 'mover', u: u.id, x: sitio.x, y: sitio.y })) pegar(u);
  }
  if (s.fin) return;

  // economía: edificios que rinden, crecer, tropa, saber y cambiar de edad
  const rec = yo.rec, VALE = { huerto: 2, coto: 2, pesqueria: 3.2, granja: 3.2, aserradero: 3, cantera: 2, mina: 3.4, puerto: 1.4, mercado: 3, cuartel: 1, molino: 2, torre: .6, templo: 1.2, maravilla: 50, talar: 0, camino: 0 };
  const construir = () => {
    for (let k = 0; k < 12; k++) {
      let mejor = null, nota = 0;
      s.mapa.forEach((c, i) => {
        if (c.o !== j) return;
        for (const o of obras(s, j, i % n, Math.floor(i / n))) {
          if (o.falta || !llega(yo, o.coste) || !VALE[o.que]) continue;
          let v = VALE[o.que] / (1 + Object.values(o.coste).reduce((a, b) => a + b, 0) * .25);
          if (o.que === 'aserradero' && renta(s, j).m < 4) v *= 2;
          if (o.que === 'cantera' && renta(s, j).p < 2 && yo.edad >= 2) v *= 2.5;
          if (o.que === 'torre' && !s.unidades.some(u => u.j !== j && dist(u.x, u.y, i % n, Math.floor(i / n)) <= 4)) continue;
          if (v > nota) { nota = v; mejor = { t: 'obra', que: o.que, x: i % n, y: Math.floor(i / n) }; }
        }
      });
      if (!mejor || !haz(mejor)) break;
    }
  };
  const crecer = () => { for (const c of mias().sort((a, b) => a.nivel - b.nivel)) if (c.nivel < 8 && llega(yo, precioCrecer(c)) && rec.c - precioCrecer(c).c >= 3) haz({ t: 'crecer', c: c.id }); elegir(); };
  const reclutar = tope => {
    for (const c of mias()) {
      if (s.unidades.filter(u => u.j === j).length >= tope || unidadEn(s, c.x, c.y) || tropas(s, c) >= cupo(s, c)) continue;
      if (civiles(s, c) < Math.min(cupoCivil(c), 4) && rec.c >= 5 && haz({ t: 'entrenar', c: c.id, tipo: 'aldeano' })) continue;
      if (yo.edad >= 2 && mias().length < 5 && rec.c >= 14 && !s.unidades.some(u => u.j === j && u.tipo === 'colono') && haz({ t: 'entrenar', c: c.id, tipo: 'colono' })) continue;
      const r = reclutables(s, j), t = GUSTO.find(g => r.some(q => q.tipo === g && !q.falta && llega(yo, q.coste)));
      if (t) haz({ t: 'entrenar', c: c.id, tipo: t });
    }
  };
  const aprender = () => {
    let mejor = null, nota = 0;
    for (const [t, T] of Object.entries(TECS)) {
      if (tiene(s, j, t) || T.edad > yo.edad || (T.de && !tiene(s, j, T.de)) || !llega(yo, precio(s, j, t))) continue;
      let v = ['arqueria', 'forja', 'monta', 'ordenes', 'escudos', 'ingenios', 'tala', 'arquitectura'].includes(t) ? 2 : ['velas', 'corso', 'navegacion', 'caminos', 'ritos', 'banca'].includes(t) ? .3 : 1;
      s.mapa.forEach((c, i) => { if (c.o === j && obras(s, j, i % n, Math.floor(i / n)).some(o => o.falta === t && VALE[o.que])) v += 1; });
      if (faltaEdad(s, j) && T.edad === yo.edad) v += 1.5;
      if (v > nota) { nota = v; mejor = t; }
    }
    return mejor ? haz({ t: 'tecnica', tec: mejor }) : false;
  };
  const cambiar = () => { // con mercado, lo que sobra se cambia por lo que falta
    if (!tieneMercado(s, j)) return;
    const orden = ['c', 'm', 'p', 'o'].sort((a, b) => rec[a] - rec[b]), pobre = orden[0], rico = orden[3];
    for (let k = 0; k < 6 && rec[rico] > 20 && rec[pobre] < 6; k++) if (!haz({ t: 'cambiar', de: rico, a: pobre })) break;
  };
  const tropa = s.unidades.filter(u => u.j === j).length;
  if (tropa < mias().length + 1) reclutar(mias().length + 1);
  construir();
  if (!faltaEdad(s, j) && llega(yo, precioEdad(s, j))) haz({ t: 'edad' });
  crecer();
  reclutar(mias().length + 2);
  if (aprender()) construir();
  reclutar(mias().length * 2 + 2);
  cambiar(); elegir();
  if (!s.fin) aplicar(s, j, { t: 'fin' });
}
