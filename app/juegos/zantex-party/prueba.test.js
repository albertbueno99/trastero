// Las reglas del juego sin navegador: node --test juegos/zantex-party/prueba.test.js (desde app/)
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { abrirJuego } from '../../servidor/bd.js';
import montar from './servidor.js';

class Fallo extends Error { constructor(estado, texto) { super(texto); this.estado = estado; } }
const dir = mkdtempSync(join(tmpdir(), 'zantex-')), gente = { 1: 'Pre', 2: 'Ana', 3: 'Zoe' };
const bd = abrirJuego(dir, 'zantex-party'); let con = [1, 2, 3], rutas;
const arrancar = () => { rutas = []; montar({ bd, Fallo, emitir() {}, conectados: () => con, usuario: id => gente[id] ? { id, nombre: gente[id] } : null, ruta: (m, p, n, f) => rutas.push([m, new RegExp('^' + p.replace(':n', '(\\d+)') + '$'), f]) }); };
arrancar(); after(() => { bd.cerrar(); rmSync(dir, { recursive: true, force: true }); });
const pide = (m, id, u, d = {}) => { for (const [m2, re, f] of rutas) { const ok = m === m2 && u.match(re); if (ok) return f({ yo: { id, nombre: gente[id] }, d }, ...ok.slice(1).map(Number)); } throw new Error('sin ruta ' + u); };
const ve = (id, u = '/estado') => pide('GET', id, u), haz = (id, u, d) => pide('POST', id, u, d), falla = (e, f) => assert.throws(f, x => x.estado === e);
const puntos = () => Object.fromEntries(ve(1).jugadores.map(j => [j.usuario.nombre, j.puntos]));
let id, img;

test('un concurso se edita por piezas y solo lo toca su autor', () => {
  id = haz(1, '/concursos', { nombre: ' Mío ' }).id; const u = `/concurso/${id}`;
  assert.equal(ve(1, u).nombre, 'Mío'); assert.equal(ve(1, u).categorias.length, 5);
  falla(404, () => ve(2, u)); falla(404, () => haz(2, u + '/casilla', { c: 0, f: 0, valor: 1 })); falla(404, () => haz(1, '/concurso/0/ajustes', { nombre: 'x' }));
  haz(1, u + '/tamano', { categorias: 2, filas: 2 }); haz(1, u + '/fila', { f: 1, valor: 250 }); haz(1, u + '/categoria', { c: 0, nombre: 'Banderas' });
  haz(1, u + '/casilla', { c: 0, f: 0, valor: 50, texto: 'P', respuesta: 'R' });
  haz(1, u + '/tamano', { categorias: 3, filas: 3 }); const c = ve(1, u).categorias;
  assert.deepEqual(c[0].casillas[0], { valor: 50, texto: 'P', respuesta: 'R', imagen: null }); assert.deepEqual(c[2].casillas.map(x => x.valor), [50, 250, 300]);
  for (const d of [{ c: 9, f: 0, valor: 1 }, { c: 0, f: 0, valor: -1 }, { c: 0, f: 0, valor: 1.5 }, { c: 0, f: 0, valor: 1, imagen: 99 }]) falla(400, () => haz(1, u + '/casilla', d));
  falla(400, () => haz(1, u + '/tamano', { categorias: 9, filas: 1 }));
});
test('las imágenes llegan a trozos y no se adelantan', () => {
  const datos = Buffer.alloc(30000, 7).toString('base64'), r = haz(1, `/concurso/${id}/imagen`, { tipo: 'image/jpeg', tam: datos.length }); img = r.id;
  const trozo = i => datos.slice(i * r.trozo, (i + 1) * r.trozo), pon = () => haz(1, `/concurso/${id}/casilla`, { c: 1, f: 1, valor: 250, texto: '', respuesta: 'Foto', imagen: img });
  haz(1, `/imagen/${img}/trozo`, { i: 0, datos: trozo(0) }); falla(400, pon); falla(404, () => haz(2, `/imagen/${img}/trozo`, { i: 1, datos: trozo(1) }));
  falla(400, () => haz(1, `/imagen/${img}/trozo`, { i: 1, datos: '<b>' }));
  for (let i = 1; i * r.trozo < datos.length; i++) haz(1, `/imagen/${img}/trozo`, { i, datos: trozo(i) });
  pon(); assert.equal(ve(1, `/imagen/${img}`).datos, datos); falla(404, () => ve(2, `/imagen/${img}`));
  falla(400, () => haz(1, `/concurso/${id}/imagen`, { tipo: 'image/svg+xml', tam: 10 })); falla(400, () => haz(1, `/concurso/${id}/imagen`, { tipo: 'image/gif', tam: 9e6 }));
});
test('compartir y duplicar', () => {
  falla(404, () => haz(2, `/concurso/${id}/duplicar`)); haz(1, `/concurso/${id}/ajustes`, { compartido: true });
  const copia = haz(2, `/concurso/${id}/duplicar`).id, x = ve(2, `/concurso/${copia}`).categorias[1].casillas[1];
  assert.notEqual(x.imagen, img); assert.equal(ve(2, `/imagen/${x.imagen}`).datos, ve(1, `/imagen/${img}`).datos);
  haz(2, `/concurso/${copia}/borrar`); falla(404, () => ve(2, `/imagen/${x.imagen}`)); assert.ok(ve(1, `/imagen/${img}`));
  assert.ok(haz(2, '/concurso/0/duplicar').id, 'el de ejemplo también');
});
test('partida: elegir concurso, casillas vacías, imagen en pantalla y secreto', () => {
  haz(1, '/presentar'); haz(2, '/unirse'); haz(3, '/unirse'); falla(409, () => haz(1, '/elegir', { n: 0 })); falla(403, () => haz(2, '/preparar', { concurso: id }));
  falla(409, () => haz(1, '/preparar', { concurso: haz(1, '/concursos', {}).id })); haz(1, '/preparar', { concurso: id });
  falla(400, () => haz(1, '/elegir', { n: 1 })); haz(1, '/elegir', { n: 4 });
  assert.equal(ve(2).pista.respuesta, undefined); assert.equal(ve(1).pista.respuesta, 'Foto'); assert.ok(ve(2, `/imagen/${img}`).datos);
  haz(1, '/abrir'); assert.ok(haz(2, '/pulsar').ok); assert.equal(haz(3, '/pulsar').ok, false); haz(1, '/juzgar', { bien: false }); haz(3, '/pulsar'); haz(1, '/juzgar', { bien: true });
  assert.deepEqual(puntos(), { Ana: -250, Zoe: 250 }); haz(1, '/volver'); falla(404, () => ve(2, `/imagen/${img}`));
});
test('puntos a mano, pasar y deshacer', () => {
  falla(403, () => haz(2, '/puntos', { a: 2, cuanto: 5 })); haz(1, '/puntos', { a: 2, cuanto: 300 }); haz(1, '/pasar', { de: 3, a: 2, cuanto: 100 });
  assert.deepEqual(puntos(), { Ana: 150, Zoe: 150 }); assert.equal(ve(1).ultimo, 'Zoe −100, Ana +100'); assert.equal('ultimo' in ve(2), false);
  haz(1, '/deshacer'); assert.deepEqual(puntos(), { Ana: 50, Zoe: 250 });
  for (const d of [{ a: 1, cuanto: 5 }, { a: 2, cuanto: 0 }, { a: 2, cuanto: 1.5 }]) falla(400, () => haz(1, '/puntos', d));
  falla(400, () => haz(1, '/pasar', { de: 2, a: 2, cuanto: 5 })); falla(400, () => haz(1, '/pasar', { de: 2, a: 3, cuanto: -5 }));
});
test('la partida sobrevive a un reinicio y a que borren el concurso', () => {
  haz(1, `/concurso/${id}/ajustes`, { restar: false }); haz(1, `/concurso/${id}/borrar`); arrancar();
  assert.deepEqual(puntos(), { Ana: 50, Zoe: 250 }); assert.equal(ve(2).concurso.categorias[1].casillas[1].libre, false);
  haz(1, '/elegir', { n: 0 }); haz(1, '/resolver'); haz(1, '/volver'); assert.equal(ve(1).terminado, true);
  con = [1, 2]; haz(1, '/reiniciar'); assert.deepEqual(puntos(), { Ana: 0 }); assert.equal(ve(1).fase, 'eleccion');
});
test('sin restar, fallar no quita puntos', () => {
  const d = haz(1, '/concurso/0/duplicar').id; haz(1, `/concurso/${d}/ajustes`, { restar: false }); haz(1, '/preparar', { concurso: d });
  haz(1, '/elegir', { n: 0 }); haz(1, '/abrir'); haz(2, '/pulsar'); haz(1, '/juzgar', { bien: false }); assert.deepEqual(puntos(), { Ana: 0 }); assert.equal(ve(2).fase, 'resuelta');
});
