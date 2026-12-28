/* Rivales manejados por la máquina. Juegan con las mismas reglas y viendo lo mismo que vería una persona. */
import { aplicar, alcanzables, objetivos, choque, obras, reclutables, mejoras, precio, tropas, puedeTomar, cas, dist, ve, tiene, unidadEn, ciudadEn, TECS, OBRAS, UNIDADES } from './web/reglas.js';

const VEC = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
const GUSTO = ['caballero', 'espadachin', 'catapulta', 'jinete', 'arquero', 'escudero', 'lancero'];

/** Pasos por tierra desde (x, y) a cada casilla que el jugador conoce y puede pisar. */
function pasos(s, j, x, y) {
  const n = s.n, d = new Map([[y * n + x, 0]]), cola = [[x, y]], monte = tiene(s, j, 'escalada');
  while (cola.length) {
    const [a, b] = cola.shift(), p = d.get(b * n + a);
    for (const [dx, dy] of VEC) {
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
  const elegir = () => { for (const c of mias()) while (c.elegir && !s.fin) { const m = mejoras(c); if (!haz({ t: 'mejora', c: c.id, que: c.radio < 2 && c.nivel >= 2 ? 'ensanche' : m.includes('coloso') && !unidadEn(s, c.x, c.y) ? 'coloso' : c.nivel === 3 && !c.muralla ? 'muralla' : 'mercado' })) break; } };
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
    if (puedeTomar(s, u) && haz({ t: 'tomar', u: u.id })) continue;
    if (cas(s, u.x, u.y).ru && haz({ t: 'ruina', u: u.id })) continue;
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
    s.mapa.forEach((c, i) => { if (c.ru && yo.visto[i] === '1') metas.push([i % n, Math.floor(i / n), 1, 'r' + i]); });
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
      for (const [k, p] of d) { const x = k % n, y = Math.floor(k / n); if (p < bd && p > 0 && VEC.some(([dx, dy]) => cas(s, x + dx, y + dy) && !ve(s, j, x + dx, y + dy))) { bd = p; bx = [x, y]; } }
      if (bx) mejor = { d: pasos(s, j, bx[0], bx[1]), clave: 'x' };
    }
    if (!mejor) continue;
    reparto.set(mejor.clave, (reparto.get(mejor.clave) || 0) + 1);
    let sitio = null, sd = mejor.d.get(u.y * n + u.x);
    for (const [k, p] of ir) { const q = mejor.d.get(k); if (q != null && q < sd) { sd = q; sitio = p; } }
    if (sitio && haz({ t: 'mover', u: u.id, x: sitio.x, y: sitio.y })) pegar(u);
  }
  if (s.fin) return;

  // economía: primero lo que hace crecer, luego tropa, luego saber
  const crecerTodo = () => {
    const ops = [];
    s.mapa.forEach((c, i) => { if (c.o === j) for (const o of obras(s, j, i % n, Math.floor(i / n))) if (!o.falta && OBRAS[o.que].pob) ops.push({ ...o, x: i % n, y: Math.floor(i / n) }); });
    ops.sort((a, b) => OBRAS[b.que].pob / b.coste - OBRAS[a.que].pob / a.coste);
    for (const o of ops) if (yo.oro >= o.coste) haz({ t: 'obra', que: o.que, x: o.x, y: o.y });
  };
  const reclutar = tope => {
    for (const c of mias()) {
      if (s.unidades.filter(u => u.j === j).length >= tope || unidadEn(s, c.x, c.y) || tropas(s, c) >= c.nivel + 1) continue;
      const r = reclutables(s, j), t = GUSTO.find(g => r.some(q => q.tipo === g && !q.falta && q.coste <= yo.oro));
      if (t) haz({ t: 'entrenar', c: c.id, tipo: t });
    }
  };
  const aprender = () => {
    let mejor = null, nota = 0;
    for (const [t, T] of Object.entries(TECS)) {
      if (tiene(s, j, t) || (T.de && !tiene(s, j, T.de)) || precio(s, j, t) > yo.oro) continue;
      let v = ['arqueria', 'forja', 'monta', 'ordenes', 'escudos', 'ingenios'].includes(t) ? 2 : ['velas', 'corso', 'navegacion', 'caminos', 'ritos', 'molinos'].includes(t) ? .2 : 1;
      s.mapa.forEach((c, i) => { if (c.o === j && obras(s, j, i % n, Math.floor(i / n)).some(o => o.falta === t && OBRAS[o.que].pob)) v += 1.5; });
      v /= T.nivel;
      if (v > nota) { nota = v; mejor = t; }
    }
    return mejor ? haz({ t: 'tecnica', tec: mejor }) : false;
  };
  crecerTodo(); elegir();
  reclutar(mias().length + 2);
  if (aprender()) crecerTodo();
  reclutar(mias().length * 2 + 2);
  elegir();
  if (!s.fin) aplicar(s, j, { t: 'fin' });
}
