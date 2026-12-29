// Reparto del cuadro: potencia de 2 siguiente, huecos repartidos y cruces que
// evitan, por este orden, misma persona y mismo origen (juego, anime...).
import { randomInt } from 'node:crypto';
import { mismoOrigen } from './duplicados.js';

export const tamano = n => { let t = 2; while (t < n) t *= 2; return t; };
export function nombreRonda(ronda, total) {
  const quedan = total - ronda;
  return ['Final', 'Semifinales', 'Cuartos', 'Octavos', 'Dieciseisavos', 'Treintaidosavos'][quedan - 1] || `Ronda ${ronda + 1}`;
}
export function barajar(v) { v = [...v]; for (let i = v.length - 1; i > 0; i--) { const j = randomInt(i + 1); [v[i], v[j]] = [v[j], v[i]]; } return v; }

// Orden clásico de cabezas de serie: reparte los huecos por todo el cuadro.
function orden(n) { let o = [0]; while (o.length < n) { const t = o.length * 2; o = o.flatMap(x => [x, t - 1 - x]); } return o; }

/** Las que han pasado de ronda se vuelven a sortear: parejas al azar que evitan, por este orden, misma persona y mismo origen.
    canciones: [{id, usuario, origen}], en número par → [[a, b], ...] */
export function emparejar(canciones) {
  const jefes = [], grupo = new Map();
  for (const c of canciones) { let g = c.origen ? jefes.findIndex(o => mismoOrigen(o, c.origen) >= .84) : -1; if (g < 0) { g = jefes.length; jefes.push(c.origen || '\0' + c.id); } grupo.set(c.id, g); }
  const choque = (x, y) => (x.usuario === y.usuario ? 1000 : 0) + (grupo.get(x.id) === grupo.get(y.id) ? 1 : 0);
  const coste = P => { let t = 0; for (let i = 0; i < P.length; i += 2) t += choque(P[i], P[i + 1]); return t; };
  let mejor = null, minimo = Infinity;
  for (let v = 0; v < 60 && minimo > 0; v++) {
    const P = barajar(canciones); let c = coste(P);
    // se deshacen los cruces malos cambiando de pareja mientras mejore
    for (let sigue = true; sigue && c > 0;) {
      sigue = false;
      for (let i = 0; i < P.length && c > 0; i++) for (let j = i + 1; j < P.length; j++) {
        if (i >> 1 === j >> 1) continue;
        const antes = choque(P[i], P[i ^ 1]) + choque(P[j], P[j ^ 1]); if (!antes) continue;
        [P[i], P[j]] = [P[j], P[i]];
        const d = choque(P[i], P[i ^ 1]) + choque(P[j], P[j ^ 1]) - antes;
        if (d < 0) { c += d; sigue = true; } else [P[i], P[j]] = [P[j], P[i]];
      }
    }
    if (c < minimo) { minimo = c; mejor = P; }
  }
  const R = []; for (let i = 0; i < mejor.length; i += 2) R.push([mejor[i].id, mejor[i + 1].id]);
  return R;
}

/** canciones: [{id, usuario, origen}] → [[a, b|null], ...] de la primera ronda */
export function sortear(canciones) {
  const n = canciones.length, tam = tamano(n), partidos = tam / 2, libres = tam - n;
  // quién pasa directo: una por persona en cada vuelta
  const porPersona = new Map();
  for (const c of barajar(canciones)) (porPersona.get(c.usuario) || porPersona.set(c.usuario, []).get(c.usuario)).push(c);
  const turnos = barajar([...porPersona.values()]), cola = [];
  while (cola.length < n) for (const t of turnos) if (t.length) cola.push(t.pop());
  const directas = cola.slice(0, libres), resto = barajar(cola.slice(libres));

  const puesto = orden(partidos), hueco = new Array(partidos).fill(false);
  for (let i = 0; i < partidos; i++) if (puesto[i] < libres) hueco[i] = true;
  const P = new Array(tam).fill(null);
  for (let i = 0; i < partidos; i++) if (hueco[i]) P[i * 2] = directas.pop(); else { P[i * 2] = resto.pop(); P[i * 2 + 1] = resto.pop(); }

  // grupos de origen ya calculados: el coste se evalúa miles de veces
  const grupo = new Map(), jefes = [];
  for (const c of canciones) { let g = c.origen ? jefes.findIndex(o => mismoOrigen(o, c.origen) >= .84) : -1; if (g < 0) { g = jefes.length; jefes.push(c.origen || '\0' + c.id); } grupo.set(c.id, g); }
  const choque = (x, y, per, ori) => !x || !y ? 0 : (x.usuario === y.usuario ? per : 0) + (grupo.get(x.id) === grupo.get(y.id) ? ori : 0);
  const coste = k => { // bloque de 4: primera ronda y posibles cruces de la segunda
    const b = k * 4, [p, q, r, s] = [P[b], P[b + 1], P[b + 2], P[b + 3]];
    return choque(p, q, 1e7, 1e5) + choque(r, s, 1e7, 1e5) + choque(p, r, 100, 1) + choque(p, s, 100, 1) + choque(q, r, 100, 1) + choque(q, s, 100, 1);
  };
  const ocupados = P.map((x, i) => x ? i : -1).filter(i => i >= 0), bloques = Math.ceil(tam / 4);
  let total = 0; for (let k = 0; k < bloques; k++) total += coste(k);
  let mejor = total, foto = [...P];
  const vueltas = Math.min(60000, 4000 + n * 600);
  for (let v = 0; v < vueltas && mejor > 0; v++) {
    const i = ocupados[Math.floor(Math.random() * ocupados.length)], j = ocupados[Math.floor(Math.random() * ocupados.length)];
    if (i === j) continue;
    // quién pasa directo solo cambia si hace falta para deshacer un cruce malo
    if (!P[i ^ 1] !== !P[j ^ 1] && choque(P[i], P[i ^ 1], 1, 1) + choque(P[j], P[j ^ 1], 1, 1) === 0) continue;
    const a = i >> 2, b = j >> 2, antes = coste(a) + (a === b ? 0 : coste(b));
    [P[i], P[j]] = [P[j], P[i]];
    const d = coste(a) + (a === b ? 0 : coste(b)) - antes;
    if (d <= 0 || Math.random() < Math.exp(-d / (400 * (1 - v / vueltas) + .01))) { total += d; if (total < mejor) { mejor = total; foto = [...P]; } }
    else [P[i], P[j]] = [P[j], P[i]];
  }
  const R = []; for (let i = 0; i < tam; i += 2) R.push([foto[i].id, foto[i + 1]?.id ?? null]);
  return R;
}
