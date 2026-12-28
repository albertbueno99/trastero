/* Reglas de Kofutopia: partidas enteras entre máquinas y los casos que más duelen si fallan. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { crear, aplicar, vista, alcanzables, objetivos, choque, renta, dist, vecinas, puedeAcampar, trabajo, puedeFundar, Regla, TRIBUS, UNIDADES, cas, ciudadEn, unidadEn } from '../juegos/kofutopia/web/reglas.js';
import { turnoBot } from '../juegos/kofutopia/bot.js';

const plazas = k => Object.keys(TRIBUS).slice(0, k).map((t, i) => ({ u: i + 1, nombre: 'J' + (i + 1), tribu: t, bot: 1 }));
function sana(s) {
  const sitios = new Set();
  for (const u of s.unidades) {
    const k = u.x + ',' + u.y, c = cas(s, u.x, u.y);
    assert.ok(!sitios.has(k), 'dos unidades en la misma casilla'); sitios.add(k);
    assert.ok(u.vida > 0 && u.vida <= UNIDADES[u.tipo].vida + 5, 'vida fuera de rango');
    assert.equal(!!u.mar, c.t === 'a' || c.t === 'p', 'embarcada donde no toca');
    assert.ok(s.jugadores[u.j].vivo, 'unidad de un jugador caído');
  }
  for (const p of s.jugadores) for (const k of 'cmpo') assert.ok(p.rec[k] >= 0 && Number.isInteger(p.rec[k]), 'recursos raros');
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
  for (const [k, semilla, modo, mapa] of [[2, 3, 'puntos', 'continente'], [4, 11, 'puntos', 'tierra'], [8, 5, 'puntos', 'islas'], [3, 9, 'conquista', 'continente'], [6, 21, 'maravilla', 'tierra']]) {
    const s = crear({ semilla, modo, mapa, limite: modo === 'puntos' ? 30 : 60 }, plazas(k));
    let turnos = 0;
    while (!s.fin) { turnoBot(s, s.turno); sana(s); assert.ok(++turnos < 2000, 'la partida no acaba'); }
    assert.ok(s.jugadores[s.fin.ganador].vivo);
    assert.ok(s.ciudades.some(c => c.dueno >= 0 && !c.cap), 'nadie ha tomado ni una aldea');
    assert.ok(s.jugadores.some(p => p.tecs.length > 2 && p.edad > 1), 'nadie ha aprendido nada');
    assert.ok(s.mapa.some(c => c.e), 'nadie ha construido nada');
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
  assert.equal(v.jugadores[1].rec, undefined);
  assert.equal(v.rng, undefined);
  for (const u of v.unidades) assert.ok(v.mapa[u.y * v.n + u.x]);
  for (const c of v.ciudades) assert.ok(v.mapa[c.y * v.n + c.x]);
  assert.ok(vista(s, -1).mapa.every(c => c));
});

test('pelear, tomar una ciudad y eliminar a quien se queda sin ninguna', () => {
  const s = crear({ semilla: 2 }, plazas(2)), j = s.turno, r = 1 - j;
  s.unidades = s.unidades.filter(u => u.tipo !== 'aldeano');
  const mia = s.unidades.find(u => u.j === j), suya = s.unidades.find(u => u.j === r), cap = s.ciudades.find(c => c.dueno === r);
  // se coloca al atacante junto a la capital rival
  const hueco = vecinas(cap.x, cap.y).find(([x, y]) => !['a', 'p', 'm'].includes(cas(s, x, y).t) && !unidadEn(s, x, y));
  Object.assign(mia, { x: hueco[0], y: hueco[1], tipo: 'coloso', vida: 40 });
  s.jugadores[j].visto = '1'.repeat(s.n * s.n);
  assert.equal(objetivos(s, mia).length, 1);
  const antes = choque(s, mia, suya);
  aplicar(s, j, { t: 'atacar', u: mia.id, x: suya.x, y: suya.y });
  if (!antes.mata) { assert.equal(suya.vida, UNIDADES[suya.tipo].vida - antes.dano); mia.vida = 40; aplicar(s, j, { t: 'fin' }); aplicar(s, r, { t: 'fin' }); aplicar(s, j, { t: 'atacar', u: mia.id, x: suya.x, y: suya.y }); }
  assert.ok(!s.unidades.includes(suya));
  assert.deepEqual([mia.x, mia.y], [cap.x, cap.y], 'ocupa la casilla del caído');
  assert.throws(() => aplicar(s, j, { t: 'tomar', u: mia.id }), Regla, 'no se toma el mismo turno en que se llega');
  aplicar(s, j, { t: 'fin' }); aplicar(s, r, { t: 'fin' });
  aplicar(s, j, { t: 'tomar', u: mia.id });
  assert.equal(ciudadEn(s, cap.x, cap.y).dueno, j);
  assert.equal(s.jugadores[r].vivo, 0);
  assert.equal(s.fin.ganador, j);
});

test('edades, edificios, torres, saqueo y colonos', () => {
  const s = crear({ semilla: 6, mapa: 'tierra' }, plazas(2)), j = s.turno, r = 1 - j, yo = s.jugadores[j];
  const cap = s.ciudades.find(c => c.dueno === j), mia = s.unidades.find(u => u.j === j);
  // aldeanos: empiezan dos, trabajan donde están y montan campamentos en tierra libre junto al territorio
  const peon = s.unidades.find(u => u.j === j && u.tipo === 'aldeano'), otro = s.unidades.filter(u => u.j === j && u.tipo === 'aldeano')[1];
  assert.ok(peon && otro, 'se empieza con dos aldeanos');
  const idx = f => { const i = s.mapa.findIndex((c, k) => f(c, k % s.n, Math.floor(k / s.n))); return [i % s.n, Math.floor(i / s.n)]; };
  const [bx, by] = idx(c => c.t === 'b' && c.o == null && !c.r), base = renta(s, j);
  Object.assign(otro, { x: 0, y: 0 }); Object.assign(peon, { x: bx, y: by });
  const sin = renta(s, j); Object.assign(peon, { x: 0, y: 1 });
  assert.equal(sin.m - renta(s, j).m, 2, 'un aldeano en el bosque trae 2 de madera');
  const [lx, ly] = idx((c, x, y) => c.o == null && !c.ci && !c.ru && c.t === 'l' && !unidadEn(s, x, y) && s.mapa.some((q, k) => q.o === j && dist(k % s.n, Math.floor(k / s.n), x, y) === 2));
  Object.assign(peon, { x: lx, y: ly, atq: 0, mov: 0 }); yo.rec.m = 50;
  assert.equal(typeof puedeAcampar(vista(s, j), peon), 'boolean', 'también con el mapa a medio descubrir');
  aplicar(s, j, { t: 'acampar', u: peon.id });
  assert.equal(cas(s, lx, ly).e, 'campamento'); assert.equal(cas(s, lx, ly).o, j);
  s.unidades = s.unidades.filter(u => u.tipo !== 'aldeano');
  Object.assign(yo.rec, { c: 200, m: 200, p: 200, o: 200 });
  assert.throws(() => aplicar(s, j, { t: 'tecnica', tec: 'comercio' }), Regla, 'técnica de otra edad');
  yo.tecs = ['recoleccion', 'caza'];
  aplicar(s, j, { t: 'edad' });
  assert.equal(yo.edad, 2);
  aplicar(s, j, { t: 'tecnica', tec: 'escudos' }); aplicar(s, j, { t: 'tecnica', tec: 'albanileria' });
  // un huerto da comida; una torre dispara sola al rival que tiene cerca
  const fruta = s.mapa.findIndex(c => c.o === j && c.r === 'fruta'), antes = renta(s, j).c;
  aplicar(s, j, { t: 'obra', que: 'huerto', x: fruta % s.n, y: Math.floor(fruta / s.n) });
  assert.equal(renta(s, j).c, antes + (yo.tribu === 'brezo' ? 2 : 1), 'el huerto da comida (doble a Brezo)');
  const solar = s.mapa.findIndex(c => c.o === j && c.t === 'l' && !c.r && !c.ci && !c.e && !unidadEn(s, 0, 0));
  aplicar(s, j, { t: 'obra', que: 'torre', x: solar % s.n, y: Math.floor(solar / s.n) });
  const rival = s.unidades.find(u => u.j === r);
  Object.assign(rival, { x: fruta % s.n, y: Math.floor(fruta / s.n) });
  assert.equal(renta(s, j).c, antes, 'lo que pisa un rival no produce');
  aplicar(s, j, { t: 'crecer', c: cap.id }); assert.equal(cap.nivel, 2); aplicar(s, j, { t: 'mejora', c: cap.id, que: 'granero' });
  aplicar(s, j, { t: 'fin' });
  aplicar(s, r, { t: 'saquear', u: rival.id });
  assert.equal(s.mapa[fruta].e, undefined);
  aplicar(s, r, { t: 'fin' });
  assert.ok(rival.vida < UNIDADES[rival.tipo].vida || !s.unidades.includes(rival), 'la torre no ha disparado');
  // colonos
  Object.assign(mia, { x: cap.x + (cas(s, cap.x + 1, cap.y).t === 'l' ? 1 : -1) });
  if (unidadEn(s, cap.x, cap.y)) s.unidades = s.unidades.filter(u => u.x !== cap.x || u.y !== cap.y);
  aplicar(s, j, { t: 'entrenar', c: cap.id, tipo: 'colono' });
  const col = s.unidades.at(-1), libre = s.mapa.findIndex((c, i) => c.t === 'l' && !c.ci && c.o == null && !unidadEn(s, i % s.n, Math.floor(i / s.n)) && s.ciudades.every(q => dist(q.x, q.y, i % s.n, Math.floor(i / s.n)) >= 3));
  assert.throws(() => aplicar(s, j, { t: 'fundar', u: col.id }), Regla);
  Object.assign(col, { x: libre % s.n, y: Math.floor(libre / s.n), atq: 0 });
  const n = s.ciudades.length;
  aplicar(s, j, { t: 'fundar', u: col.id });
  assert.equal(s.ciudades.length, n + 1);
  assert.equal(s.mapa[libre].o, j);
  sana(s);
});
