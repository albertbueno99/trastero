import test from 'node:test';
import assert from 'node:assert/strict';
import { comparar, proponer, idVideo, mismoOrigen } from '../servidor/duplicados.js';
import { sortear, emparejar, tamano } from '../servidor/torneo.js';

test('rondas siguientes: parejas al azar que no cruzan a la misma persona si se puede evitar', () => {
  const cs = Array.from({ length: 16 }, (_, i) => ({ id: i + 1, usuario: i < 8 ? 1 : 2 + i % 4, origen: 'Juego ' + i })), de = new Map(cs.map(c => [c.id, c.usuario]));
  const vistas = new Set();
  for (let v = 0; v < 30; v++) { const r = emparejar(cs); assert.deepEqual(r.flat().sort((a, b) => a - b), cs.map(c => c.id)); for (const [a, b] of r) assert.notEqual(de.get(a), de.get(b)); vistas.add(JSON.stringify(r)); }
  assert.ok(vistas.size > 20, 'cada sorteo sale distinto');
  // si una persona tiene más de la mitad, se cruza consigo misma lo justo
  const r = emparejar(cs.map(c => ({ ...c, usuario: c.id <= 10 ? 1 : c.id })));
  assert.equal(r.filter(([a, b]) => a <= 10 && b <= 10).length, 2);
  assert.deepEqual(emparejar([{ id: 1, usuario: 1, origen: 'A' }, { id: 2, usuario: 1, origen: 'A' }]).flat().sort(), [1, 2]);
});

let n = 0;
const c = (titulo, origen, o = {}) => ({ video: 'v' + n++, titulo, origen, ...o });
const casos = [
  ['misma', c('City of Tears', 'Hollow Knight'), c('City Of Tears (OST)', 'hollow knight')],
  ['misma', c('Megalovania', 'Undertale'), c('MEGALOVANIA - Metal Cover', 'Undertale')],
  ['misma', c('One-Winged Angel', 'Final Fantasy VII'), c('One Winged Angel (Orchestral)', 'FFVII')],
  ['misma', c('One-Winged Angel', 'Final Fantasy VII'), c('One Winged Angel', 'Final Fantasy 7')],
  ['misma', c('Last Surprise', 'Persona 5'), c('Last Suprise', 'Persona 5 Royal')],
  ['misma', c('Snake Eater', 'Metal Gear Solid 3'), c('Snake Eater', 'MGS3')],
  ['misma', c('Ángel Cruel', 'Evangelion'), c('Angel cruel (en directo)', 'Neon Genesis Evangelion')],
  ['duda', c('Simple and Clean', 'Kingdom Hearts'), c('Simple & Clean', 'Utada Hikaru')],
  ['duda', c('City of Tears', 'Hollow Knight'), c('City of Tears Rainy Night', 'Hollow Knight')],
  ['distinta', c('Main Theme', 'Skyrim'), c('Main Theme', 'Halo')],
  ['distinta', c('Boss Battle 1', 'Chrono Trigger'), c('Boss Battle 2', 'Chrono Trigger')],
  ['distinta', c('Megalovania', 'Undertale'), c('Hopes and Dreams', 'Undertale')],
  ['distinta', c('Beneath the Mask', 'Persona 5'), c('Last Surprise', 'Persona 5')],
  ['distinta', c('Still Alive', 'Portal', { duracion: 176 }), c('Still Alive', "Mirror's Edge", { duracion: 272 })],
  ['distinta', c('Aurora: el tema del último jefe en la torre', 'Zelda'), c('Faro: el tema del último jefe en la torre', 'Zelda')],
  ['distinta', c('Hyrule Field Morning', 'Zelda'), c('Hyrule Field Night', 'Zelda')],
  ['misma', c('Onewinged Angel', 'Final Fantasy VII'), c('One-Winged Angel', 'Final Fantasy VII')],
  ['distinta', c('Opening 1', 'Naruto'), c('Opening 1', 'Bleach')],
  ['distinta', c('Opening 1', 'Naruto'), c('Opening 2', 'Naruto')],
  ['distinta', c('Tornado de Fuego', 'Inazuma Eleven'), c('Tornado Dragón', 'Inazuma Eleven')]
];
for (const [r, a, b] of casos) test(`${r}: ${a.titulo} (${a.origen}) / ${b.titulo} (${b.origen})`, () => {
  assert.equal(comparar(a, b).r, r); assert.equal(comparar(b, a).r, r, 'al revés');
});
test('otra versión se explica como versión', () => assert.equal(comparar(c('Megalovania piano', 'Undertale'), c('Megalovania', 'Undertale')).motivo, 'version'));
test('mismo vídeo', () => assert.deepEqual(comparar({ video: 'x', titulo: 'a' }, { video: 'x', titulo: 'b' }), { r: 'misma', motivo: 'video' }));
test('juegos numerados distintos', () => assert.ok(mismoOrigen('Persona 4', 'Persona 5') < .5));
test('enlaces', () => {
  for (const u of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3', 'youtu.be/dQw4w9WgXcQ?si=a', 'https://music.youtube.com/watch?v=dQw4w9WgXcQ', 'https://youtube.com/shorts/dQw4w9WgXcQ', 'https://m.youtube.com/watch?list=a&v=dQw4w9WgXcQ']) assert.equal(idVideo(u), 'dQw4w9WgXcQ', u);
  for (const u of ['', 'hola', 'https://evil.com/watch?v=dQw4w9WgXcQ', 'https://youtube.com/playlist?list=PL1', 'javascript:alert(1)']) assert.equal(idVideo(u), null, u);
});
test('propuesta de título y juego', () => {
  assert.deepEqual(proponer('Hollow Knight OST - City of Tears'), { titulo: 'City of Tears', origen: 'Hollow Knight' });
  assert.deepEqual(proponer('City of Tears - Hollow Knight Original Soundtrack'), { titulo: 'City of Tears', origen: 'Hollow Knight' });
  assert.deepEqual(proponer('Persona 5 - Last Surprise (Official Audio)'), { titulo: 'Last Surprise', origen: 'Persona 5' });
  assert.equal(proponer('Megalovania').titulo, 'Megalovania');
});
test('cuadro: tamaños y huecos de 2 a 70 canciones', () => {
  for (let k = 2; k <= 70; k++) {
    const cs = Array.from({ length: k }, (_, i) => ({ id: i + 1, usuario: i % 6, origen: 'juego ' + (i % 9) }));
    const r = sortear(cs), ids = r.flat().filter(x => x !== null);
    assert.equal(r.length, tamano(k) / 2); assert.equal(new Set(ids).size, k); assert.equal(ids.length, k);
    assert.ok(r.every(p => p[0] !== null));
  }
});
test('cuadro: nadie contra sí mismo, y juegos separados si se puede', () => {
  for (let v = 0; v < 15; v++) {
    const reparto = [8, 4, 6, 5, 7, 3], cs = []; let id = 1;
    reparto.forEach((m, u) => { for (let i = 0; i < m; i++) cs.push({ id: id++, usuario: u, origen: ['Persona 5', 'Undertale', 'Zelda', 'Sonic', 'Portal', 'Skyrim', 'Halo', 'Doom'][(i * 3 + u) % 8] }); });
    const de = new Map(cs.map(x => [x.id, x]));
    for (const [a, b] of sortear(cs)) if (b) { assert.notEqual(de.get(a).usuario, de.get(b).usuario); assert.notEqual(de.get(a).origen, de.get(b).origen); }
  }
});
test('cuadro: si hay que elegir, prima no repetir persona', () => {
  const cs = [1, 2, 3, 4].map(i => ({ id: i, usuario: i < 3 ? 'x' : 'y', origen: 'Sonic' }));
  for (let v = 0; v < 10; v++) for (const [a, b] of sortear(cs)) assert.notEqual(a < 3, b < 3);
});
