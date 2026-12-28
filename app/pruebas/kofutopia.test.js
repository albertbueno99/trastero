/* Reglas de Kofutopia: partidas enteras entre máquinas y los casos que más duelen si fallan. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { crear, aplicar, vista, alcanzables, objetivos, choque, Regla, TRIBUS, UNIDADES, cas, ciudadEn, unidadEn } from '../juegos/kofutopia/web/reglas.js';
import { turnoBot } from '../juegos/kofutopia/bot.js';

const plazas = k => Object.keys(TRIBUS).slice(0, k).map((t, i) => ({ u: i + 1, nombre: 'J' + (i + 1), tribu: t, bot: 1 }));
function sana(s) {
  const sitios = new Set();
  for (const u of s.unidades) {
    const k = u.x + ',' + u.y, c = cas(s, u.x, u.y);
    assert.ok(!sitios.has(k), 'dos unidades en la misma casilla'); sitios.add(k);
    assert.ok(u.vida > 0 && u.vida <= UNIDADES[u.tipo].vida, 'vida fuera de rango');
    assert.equal(!!u.mar, c.t === 'a' || c.t === 'p', 'embarcada donde no toca');
    assert.ok(s.jugadores[u.j].vivo, 'unidad de un jugador caído');
  }
  for (const p of s.jugadores) assert.ok(p.oro >= 0 && Number.isInteger(p.oro), 'oro raro');
  for (const c of s.ciudades) assert.ok(c.pob >= 0 && c.pob <= c.nivel, 'habitantes sin repartir');
}

test('el mapa sale jugable para cualquier número de jugadores', () => {
  for (let k = 2; k <= 8; k++) for (let semilla = 1; semilla <= 12; semilla++) {
    const s = crear({ semilla }, plazas(k));
    assert.equal(s.ciudades.filter(c => c.cap).length, k);
    assert.ok(s.ciudades.length > k, 'sin aldeas');
    for (const p of s.jugadores) assert.ok(p.visto.includes('1'));
    sana(s);
  }
});

test('las máquinas juegan partidas enteras sin romper nada', () => {
  for (const [k, semilla, modo] of [[2, 3, 'puntos'], [4, 11, 'puntos'], [8, 5, 'puntos'], [3, 9, 'conquista'], [6, 21, 'conquista']]) {
    const s = crear({ semilla, modo, limite: modo === 'puntos' ? 30 : 60 }, plazas(k));
    let turnos = 0;
    while (!s.fin) { turnoBot(s, s.turno); sana(s); assert.ok(++turnos < 2000, 'la partida no acaba'); }
    assert.ok(s.jugadores[s.fin.ganador].vivo);
    assert.ok(s.ciudades.some(c => c.dueno >= 0 && !c.cap), 'nadie ha tomado ni una aldea');
    assert.ok(s.jugadores.some(p => p.tecs.length > 2), 'nadie ha aprendido nada');
  }
});

test('nadie juega fuera de su turno ni hace lo que no puede', () => {
  const s = crear({ semilla: 4 }, plazas(2)), otro = 1 - s.turno, u = s.unidades.find(q => q.j === s.turno);
  assert.throws(() => aplicar(s, otro, { t: 'fin' }), Regla);
  assert.throws(() => aplicar(s, s.turno, { t: 'mover', u: u.id, x: u.x + 5, y: u.y }), Regla);
  assert.throws(() => aplicar(s, s.turno, { t: 'mover', u: s.unidades.find(q => q.j === otro).id, x: 0, y: 0 }), Regla);
  assert.throws(() => aplicar(s, s.turno, { t: 'entrenar', c: s.ciudades.find(c => c.dueno === s.turno).id, tipo: 'caballero' }), Regla);
  assert.throws(() => aplicar(s, s.turno, { t: 'tecnica', tec: 'forja' }), Regla);
  assert.throws(() => aplicar(s, s.turno, { t: 'inventada' }), Regla);
  const [d] = alcanzables(s, u).values();
  aplicar(s, s.turno, { t: 'mover', u: u.id, x: d.x, y: d.y });
  assert.throws(() => aplicar(s, s.turno, { t: 'mover', u: u.id, x: u.x, y: u.y }), Regla, 'no se mueve dos veces');
});

test('cada uno ve solo lo que ha descubierto', () => {
  const s = crear({ semilla: 8 }, plazas(4)), v = vista(s, 0);
  assert.ok(v.mapa.some(c => c === null) && v.mapa.some(c => c));
  assert.equal(v.jugadores[1].oro, undefined);
  assert.equal(v.rng, undefined);
  for (const u of v.unidades) assert.ok(v.mapa[u.y * v.n + u.x]);
  for (const c of v.ciudades) assert.ok(v.mapa[c.y * v.n + c.x]);
  assert.ok(vista(s, -1).mapa.every(c => c));
});

test('pelear, tomar una ciudad y eliminar a quien se queda sin ninguna', () => {
  const s = crear({ semilla: 2 }, plazas(2)), j = s.turno, r = 1 - j;
  const mia = s.unidades.find(u => u.j === j), suya = s.unidades.find(u => u.j === r), cap = s.ciudades.find(c => c.dueno === r);
  // se coloca al atacante junto a la capital rival
  const hueco = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([dx, dy]) => [cap.x + dx, cap.y + dy]).find(([x, y]) => !['a', 'p', 'm'].includes(cas(s, x, y).t) && !unidadEn(s, x, y));
  Object.assign(mia, { x: hueco[0], y: hueco[1], tipo: 'coloso', vida: 40 });
  s.jugadores[j].visto = '1'.repeat(s.n * s.n);
  assert.equal(objetivos(s, mia).length, 1);
  const antes = choque(s, mia, suya);
  aplicar(s, j, { t: 'atacar', u: mia.id, x: suya.x, y: suya.y });
  if (!antes.mata) { assert.equal(suya.vida, UNIDADES[suya.tipo].vida - antes.dano); aplicar(s, j, { t: 'fin' }); aplicar(s, r, { t: 'fin' }); aplicar(s, j, { t: 'atacar', u: mia.id, x: suya.x, y: suya.y }); }
  assert.ok(!s.unidades.includes(suya));
  assert.deepEqual([mia.x, mia.y], [cap.x, cap.y], 'ocupa la casilla del caído');
  assert.throws(() => aplicar(s, j, { t: 'tomar', u: mia.id }), Regla, 'no se toma el mismo turno en que se llega');
  aplicar(s, j, { t: 'fin' }); aplicar(s, r, { t: 'fin' });
  aplicar(s, j, { t: 'tomar', u: mia.id });
  assert.equal(ciudadEn(s, cap.x, cap.y).dueno, j);
  assert.equal(s.jugadores[r].vivo, 0);
  assert.equal(s.fin.ganador, j);
});
