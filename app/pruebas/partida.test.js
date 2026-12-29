// Una partida completa contra el servidor de verdad, con un YouTube de mentira.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, existsSync, rmSync, cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url)), P = 34171, B = `http://127.0.0.1:${P}`;
const dir = mkdtempSync(join(tmpdir(), 'kofufu-')); let srv, yt;
const espera = ms => new Promise(r => setTimeout(r, ms));
const vid = n => ('video' + String(n).padStart(6, '0')).slice(0, 11);

class Cliente {
  galleta = '';
  async pide(m, u, d, cab = {}) {
    const r = await fetch(B + '/api' + u, { method: m, headers: { 'x-kofufu': '1', cookie: this.galleta, ...cab }, body: d === undefined ? undefined : d instanceof Uint8Array ? d : JSON.stringify(d) });
    const g = r.headers.get('set-cookie'); if (g) this.galleta = g.split(';')[0];
    return { e: r.status, ...(await r.json()) };
  }
  get(u) { return this.pide('GET', u); }
  async post(u, d = {}) { const r = await this.pide('POST', u, d); assert.equal(r.e, 200, u + ' → ' + r.error); return r; }
  mal(u, d = {}) { return this.pide('POST', u, d); }
}
// juegos añadidos de prueba: la plantilla con otro nombre, y dos carpetas que no deben cargarse
const jdir = join(dir, 'juegos-de-prueba');
cpSync(join(AQUI, '..', 'juegos', '_plantilla'), join(jdir, 'contador'), { recursive: true });
for (const f of ['web/index.html', 'web/juego.js']) writeFileSync(join(jdir, 'contador', f), readFileSync(join(jdir, 'contador', f), 'utf8').replaceAll('plantilla', 'contador'));
writeFileSync(join(jdir, 'contador', 'web', 'portada.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
mkdirSync(join(jdir, 'roto')); writeFileSync(join(jdir, 'roto', 'juego.json'), '{ esto no es json');
cpSync(join(jdir, 'contador'), join(jdir, 'kofufu'), { recursive: true }); cpSync(join(jdir, 'contador'), join(jdir, '_oculto'), { recursive: true });
async function arrancar() {
  srv = spawn(process.execPath, [join(AQUI, '..', 'servidor', 'index.js')], { env: { ...process.env, DATOS: dir, JUEGOS: jdir, PUERTO: P, ESCUCHA: '127.0.0.1', OEMBED: 'http://127.0.0.1:34172/o', NODE_NO_WARNINGS: '1' }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise(r => srv.stdout.on('data', d => /puerto/.test(d) && r()));
}
const parar = () => new Promise(r => { srv.on('exit', r); srv.kill(); });
before(async () => {
  yt = createServer((q, s) => { const id = new URL(new URL(q.url, 'http://x').searchParams.get('url')).searchParams.get('v'); if (id.startsWith('bloq')) { s.writeHead(401); return s.end(); } if (id.startsWith('nada')) { s.writeHead(404); return s.end(); } s.end(JSON.stringify({ title: 'Vídeo ' + id, author_name: 'Canal' })); }).listen(34172);
  await arrancar();
});
after(async () => { await parar(); yt.close(); rmSync(dir, { recursive: true, force: true }); });

const admin = new Cliente(), J = [admin]; let id;

test('alta del administrador con el enlace de un solo uso', async () => {
  const cod = readFileSync(join(dir, 'primer-acceso.txt'), 'utf8').match(/alta\/([\w-]+)/)[1];
  assert.equal((await new Cliente().mal('/alta', { codigo: 'x', nombre: 'Malo', clave: '123456' })).e, 403);
  assert.equal((await admin.mal('/alta', { codigo: cod, nombre: 'Jefe', clave: '123' })).e, 400, 'contraseña corta');
  await admin.post('/alta', { codigo: cod, nombre: 'Jefe', clave: 'secreto1' });
  assert.equal((await admin.get('/yo')).yo.admin, true);
  assert.ok(!existsSync(join(dir, 'primer-acceso.txt')));
  assert.equal((await new Cliente().mal('/alta', { codigo: cod, nombre: 'Otro', clave: 'secreto1' })).e, 403);
});
test('invitaciones y registro', async () => {
  id = (await admin.post('/partidas', { titulo: 'Bandas sonoras', etiqueta: 'Juego' })).id;
  const { codigo } = await admin.get(`/partidas/${id}/invitacion`);
  for (let i = 1; i < 6; i++) { const c = new Cliente(); assert.equal((await c.post(`/invitacion/${codigo}/registro`, { nombre: 'Jugador ' + i, clave: 'secreto' + i })).partida, id); J.push(c); }
  assert.equal((await new Cliente().mal(`/invitacion/${codigo}/registro`, { nombre: 'JUGADOR 1', clave: 'secreto' })).e, 409, 'nombre repetido');
  const una = (await admin.post('/admin/invitaciones', {})).codigo;
  const dos = await Promise.all([1, 2].map(i => new Cliente().mal(`/invitacion/${una}/registro`, { nombre: 'Suelto ' + i, clave: 'secreto' })));
  assert.deepEqual(dos.map(r => r.e).sort(), [200, 410], 'un solo uso aunque lleguen a la vez');
});
test('permisos', async () => {
  const fuera = new Cliente(); assert.equal((await fuera.get(`/partidas/${id}`)).e, 401);
  const una = (await admin.post('/admin/invitaciones', {})).codigo; await fuera.post(`/invitacion/${una}/registro`, { nombre: 'Ajeno', clave: 'secreto' });
  assert.equal((await fuera.get(`/partidas/${id}`)).e, 403);
  for (const u of [`/partidas/${id}/empezar`, '/partidas', '/admin/invitaciones', `/partidas/${id}/borrar`, `/admin/usuarios/1/clave`]) assert.equal((await J[1].mal(u)).e, 403, u);
  assert.equal((await J[1].pide('POST', `/partidas/${id}/listo`, {}, { origin: 'https://mala.com' })).e, 403, 'otra web');
  assert.equal((await J[1].pide('POST', `/partidas/${id}/listo`, {}, { 'x-kofufu': '0' })).e, 403);
});
test('canciones: añadir, repetidas, bloqueadas y dudas', async () => {
  const pon = (k, v, titulo, origen, o = {}) => J[k].mal(`/partidas/${id}/canciones`, { video: v, titulo, origen, ...o });
  assert.equal((await pon(1, vid(900), 'City of Tears', 'Hollow Knight')).estado, 'ok');
  assert.equal((await J[2].mal(`/partidas/${id}/mirar`, { enlace: 'https://youtu.be/' + vid(900) })).motivo, 'video');
  assert.equal((await pon(2, vid(901), 'City of Tears (Piano Cover)', 'Hollow Knight')).motivo, 'version');
  assert.equal((await J[2].mal(`/partidas/${id}/mirar`, { enlace: 'https://youtu.be/bloqueado12' })).motivo, 'bloqueado');
  assert.equal((await J[2].mal(`/partidas/${id}/mirar`, { enlace: 'https://youtu.be/nadadenada1' })).motivo, 'noexiste');
  assert.equal((await pon(2, vid(902), 'City of Tears', 'Hollow Knight', { esOtra: true })).estado, 'duda', 'quien la pone insiste: decide el administrador');
  const v = await admin.get(`/partidas/${id}`); assert.equal(v.dudas.length, 1); assert.ok(!JSON.stringify(v.dudas).includes('usuario'), 'no dice quién');
  assert.equal((await J[1].get(`/partidas/${id}`)).dudas, undefined);
  assert.equal((await admin.mal(`/partidas/${id}/empezar`)).e, 409, 'no empieza con dudas');
  await admin.post(`/partidas/${id}/dudas/${v.dudas[0].nueva.id}`, { cambia: 'nueva' });
  const m = (await J[2].get(`/partidas/${id}`)).mias; assert.equal(m[0].estado, 'repetida');
  await J[2].post(`/partidas/${id}/canciones/${m[0].id}/quitar`);
  assert.equal((await J[3].mal(`/partidas/${id}/canciones/${(await J[1].get(`/partidas/${id}`)).mias[0].id}/quitar`)).e, 404, 'no se quita la de otro');
});

const NOMBRES = 'Aurora Bosque Cometa Dragón Eclipse Faro Gaviota Huracán Isla Jardín Koala Luciérnaga Marea Nube Océano Pantano'.split(' ');
test('partida entera: secretos, empates, porra y final', async () => {
  for (let i = 0; i < 16; i++) await J[i % 6].post(`/partidas/${id}/canciones`, { video: vid(i), titulo: NOMBRES[i], origen: ['Zelda', 'Sonic', 'Doom', 'Halo', 'Portal'][i % 5] });
  const ids = {}; for (const [k, j] of J.entries()) ids[k] = (await j.get('/yo')).yo.id;
  await admin.post(`/partidas/${id}/empezar`); // 17 canciones: cuadro de 32, 15 directas
  let v = await J[1].get(`/partidas/${id}`);
  assert.deepEqual([v.tam, v.directas, v.actual.num, v.actual.de, v.actual.nombre], [32, 15, 1, 1, 'Dieciseisavos']);
  assert.equal(v.cruces.filter(c => c.directa).length, 15);
  let empates = 0, porras = 0, vueltas = 0;
  while (v.estado === 'juego') {
    assert.ok(++vueltas < 60);
    if (v.fase === 'porra') {
      porras++; for (const c of v.porra.cruces) { assert.ok(v.canciones[c.a] && v.canciones[c.b], 'solo se apuesta por canciones ya oídas'); await J[1].post(`/partidas/${id}/porra`, { cruce: c.id, lado: 'a' }); }
      assert.ok((await J[2].get(`/partidas/${id}`)).porra.cruces.every(c => c.mia === null), 'la porra es secreta');
      await admin.post(`/partidas/${id}/siguiente`); v = await J[1].get(`/partidas/${id}`); continue;
    }
    const c = v.actual, oidas = new Set(v.cruces.flatMap(x => [x.a, x.b]).filter(s => s.t === 'cancion').map(s => s.c));
    assert.equal(Object.keys(v.canciones).length, oidas.size);
    const empate = vueltas % 3 === 0;
    for (let k = 0; k < 5; k++) await J[k].post(`/partidas/${id}/votar`, { cruce: c.id, lado: (empate ? k < 3 : k < 4) ? 'a' : 'b' });
    const medio = await admin.get(`/partidas/${id}`), txt = JSON.stringify(medio);
    assert.equal(medio.fase, 'votando'); assert.ok(!medio.actual.resultado && !/"votos"/.test(JSON.stringify(medio.cruces.find(x => x.id === c.id))), 'nadie ve hacia dónde van');
    assert.equal(medio.canciones[c.a].de, undefined, 'ni de quién es'); assert.equal(medio.jugadores.filter(j => j.votado).length, 5);
    await J[5].post(`/partidas/${id}/votar`, { cruce: c.id, lado: 'b' });
    const tapado = await J[1].get(`/partidas/${id}`);
    if (tapado.fase === 'revelando') { assert.equal(tapado.actual.resultado, undefined, 'el móvil espera a la pantalla'); assert.ok(!tapado.cruces.find(x => x.id === c.id).gana); }
    assert.ok((await admin.get(`/partidas/${id}`)).actual.resultado);
    await admin.post(`/partidas/${id}/revelado`);
    v = await J[1].get(`/partidas/${id}`); const r = v.actual.resultado;
    if (empate) { assert.ok(r.moneda); assert.deepEqual([r.votos.a.length, r.votos.b.length], [3, 3]); empates++; } else { assert.equal(r.gana, 'a'); assert.equal(r.moneda, null); }
    const cae = r.gana === 'a' ? c.b : c.a; assert.ok(v.canciones[cae].de); assert.equal(v.canciones[r.gana === 'a' ? c.a : c.b].de, undefined);
    assert.equal((await J[1].mal(`/partidas/${id}/votar`, { cruce: c.id, lado: 'a' })).e, 409, 'ya cerrada');
    await admin.post(`/partidas/${id}/siguiente`); v = await J[1].get(`/partidas/${id}`);
  }
  assert.equal(v.estado, 'fin'); assert.equal(v.jugados, 16); assert.ok(v.canciones[v.campeona].de); assert.ok(empates > 2); assert.equal(porras, 3);
  assert.ok(v.jugadores.some(j => j.puntos > 0)); assert.ok(v.jugadores.filter(j => j.id !== ids[1]).every(j => j.puntos === 0));
});
test('ausentes, cierre a mano, repetir votación y reinicio', async () => {
  const p = (await admin.post('/partidas', { titulo: 'Corta', etiqueta: 'Anime' })).id, { codigo } = await admin.get(`/partidas/${p}/invitacion`);
  for (const k of [1, 2]) await J[k].post(`/invitacion/${codigo}/aceptar`);
  for (let i = 0; i < 4; i++) await J[i % 3].post(`/partidas/${p}/canciones`, { video: vid(100 + i), titulo: NOMBRES[i], origen: 'Serie ' + 'ABCD'[i] });
  await admin.post(`/partidas/${p}/empezar`); let v = await admin.get(`/partidas/${p}`); const c = v.actual.id;
  await admin.post(`/partidas/${p}/votar`, { cruce: c, lado: 'a' }); await J[1].post(`/partidas/${p}/votar`, { cruce: c, lado: 'a' });
  const u2 = (await J[2].get('/yo')).yo.id; await admin.post(`/partidas/${p}/jugador/${u2}`, { activo: false });
  assert.notEqual((v = await admin.get(`/partidas/${p}`)).fase, 'votando', 'al quitar al ausente se cierra sola');
  await admin.post(`/partidas/${p}/revelado`); await admin.post(`/partidas/${p}/repetir`);
  v = await admin.get(`/partidas/${p}`); assert.equal(v.fase, 'votando'); assert.equal(v.actual.id, c); assert.ok(v.jugadores.every(j => !j.votado)); assert.ok(v.cruces.filter(x => x.ronda === 1).every(x => x.a.t === 'espera'));
  await J[2].post(`/partidas/${p}/votar`, { cruce: c, lado: 'b' });
  await parar(); await arrancar();
  v = await admin.get(`/partidas/${p}`); assert.equal(v.actual.id, c); assert.equal(v.jugadores.filter(j => j.votado).length, 1, 'sigue donde estaba');
  await admin.post(`/partidas/${p}/cerrar`); await admin.post(`/partidas/${p}/revelado`); assert.equal((await admin.get(`/partidas/${p}`)).actual.resultado.gana, 'b');
});
test('voto doble: uno por jugador, secreto hasta el recuento y decide el cruce', async () => {
  const p = (await admin.post('/partidas', { titulo: 'Doble', etiqueta: 'Anime' })).id, { codigo } = await admin.get(`/partidas/${p}/invitacion`);
  for (const k of [1, 2]) await J[k].post(`/invitacion/${codigo}/aceptar`);
  for (let i = 0; i < 4; i++) await J[i % 3].post(`/partidas/${p}/canciones`, { video: vid(200 + i), titulo: NOMBRES[i], origen: 'Saga ' + 'ABCD'[i] });
  await admin.post(`/partidas/${p}/empezar`); let v = await J[1].get(`/partidas/${p}`); const c = v.actual.id, u1 = (await J[1].get('/yo')).yo.id;
  assert.deepEqual([v.actual.dobles, v.actual.miDoble], [0, 'libre']);
  await J[1].post(`/partidas/${p}/doble`, { cruce: c });
  assert.equal((await J[1].mal(`/partidas/${p}/doble`, { cruce: c })).e, 409, 'solo uno');
  v = await J[2].get(`/partidas/${p}`); assert.deepEqual([v.actual.dobles, v.actual.miDoble], [1, 'libre'], 'los demás solo saben que hay uno');
  assert.ok(!JSON.stringify(v).includes('"aqui"') && v.actual.resultado === undefined);
  assert.equal((await J[1].get(`/partidas/${p}`)).actual.miDoble, 'aqui');
  await J[1].post(`/partidas/${p}/votar`, { cruce: c, lado: 'b' }); await admin.post(`/partidas/${p}/votar`, { cruce: c, lado: 'a' }); await J[2].post(`/partidas/${p}/votar`, { cruce: c, lado: 'a' });
  await admin.post(`/partidas/${p}/revelado`); v = await J[2].get(`/partidas/${p}`); let r = v.actual.resultado;
  assert.deepEqual([r.n, r.dobles, !!r.moneda], [{ a: 2, b: 2 }, [u1], true], 'dos contra uno doble: empate y moneda');
  // al repetir se devuelve; si dobla y no vota, también
  await admin.post(`/partidas/${p}/repetir`); assert.equal((await J[1].get(`/partidas/${p}`)).actual.miDoble, 'libre');
  await J[1].post(`/partidas/${p}/doble`, { cruce: c }); await admin.post(`/partidas/${p}/votar`, { cruce: c, lado: 'a' });
  await admin.post(`/partidas/${p}/cerrar`); await admin.post(`/partidas/${p}/revelado`); await admin.post(`/partidas/${p}/siguiente`);
  v = await J[1].get(`/partidas/${p}`); assert.deepEqual([v.actual.dobles, v.actual.miDoble], [0, 'libre']); const c2 = v.actual.id;
  await J[1].post(`/partidas/${p}/votar`, { cruce: c2, lado: 'b' }); await J[1].post(`/partidas/${p}/doble`, { cruce: c2 });
  await admin.post(`/partidas/${p}/votar`, { cruce: c2, lado: 'a' }); await J[2].post(`/partidas/${p}/votar`, { cruce: c2, lado: 'b' });
  await admin.post(`/partidas/${p}/revelado`); await admin.post(`/partidas/${p}/siguiente`);
  v = await J[1].get(`/partidas/${p}`); if (v.fase === 'porra') { await admin.post(`/partidas/${p}/siguiente`); v = await J[1].get(`/partidas/${p}`); }
  r = v.cruces.find(x => x.id === c2);
  assert.deepEqual([r.gana, r.n, r.moneda], ['b', { a: 1, b: 3 }, null]); assert.equal(v.actual.miDoble, 'gastado');
  assert.equal((await J[1].mal(`/partidas/${p}/doble`, { cruce: v.actual.id })).e, 409, 'ya gastado');
});
test('tiempo real: cada uno recibe su propia vista', async () => {
  const r = await fetch(`${B}/api/partidas/${id}/eventos`, { headers: { cookie: J[1].galleta } }), l = r.body.getReader(); let t = '';
  while (!/data: .*\n\n/.test(t)) t += new TextDecoder().decode((await l.read()).value);
  assert.equal(JSON.parse(t.match(/data: (.*)\n/)[1]).id, id); await l.cancel();
});
test('emotes: llegan a todos, con espera y solo entre jugadores de la partida', async () => {
  const r = await fetch(`${B}/api/partidas/${id}/eventos`, { headers: { cookie: J[2].galleta } }), l = r.body.getReader(), yo1 = (await J[1].get('/yo')).yo.id, yo2 = (await J[2].get('/yo')).yo.id; let t = '';
  await J[1].post(`/partidas/${id}/emote`, { tipo: 'disparo', a: yo2 });
  while (!/event: emote\ndata: .*\n\n/.test(t)) t += new TextDecoder().decode((await l.read()).value); await l.cancel();
  assert.deepEqual(JSON.parse(t.match(/event: emote\ndata: (.*)/)[1]), { tipo: 'disparo', de: yo1, a: yo2 });
  assert.equal((await J[1].mal(`/partidas/${id}/emote`, { tipo: 'tiro' })).e, 429, 'demasiado seguido');
  assert.equal((await J[2].mal(`/partidas/${id}/emote`, { tipo: 'nada' })).e, 400);
  assert.equal((await J[2].mal(`/partidas/${id}/emote`, { tipo: 'beso', a: yo2 })).e, 400, 'a uno mismo');
  assert.equal((await J[2].mal(`/partidas/${id}/emote`, { tipo: 'beso', a: 9999 })).e, 400, 'a quien no juega');
  await J[2].post(`/partidas/${id}/emote`, { tipo: 'tiro' });
  await J[3].post(`/partidas/${id}/emote`, { tipo: 'bandera', pais: 'fr' });
  assert.equal((await J[4].mal(`/partidas/${id}/emote`, { tipo: 'bandera', pais: '<b>' })).e, 400, 'la bandera es solo un código');
  await J[4].post(`/partidas/${id}/emote`, { tipo: 'yunque', a: yo2 });
});
test('bolsa: llena los huecos del cuadro al azar y el resto no juega', async () => {
  const juega = async (lista, bolsa) => {
    const p = (await admin.post('/partidas', { titulo: 'Con bolsa', etiqueta: 'Juego' })).id; let n = 0;
    const pon = (k, o) => admin.post(`/partidas/${p}/canciones`, { video: vid(5000 + p * 100 + n), titulo: `Pieza ${p} ${'abcdefghijklmnopqrstuvwxyz'[n]}${'qwertyuiopasdfghjklzxcvbnm'[n++]} ${k}`, origen: 'Juego ' + n, ...o });
    for (let i = 0; i < lista; i++) await pon('lista'); const b = []; for (let i = 0; i < bolsa; i++) b.push((await pon('bolsa', { bolsa: true })).id);
    return { p, b };
  };
  let { p, b } = await juega(5, 6), v = await admin.get(`/partidas/${p}`);
  assert.deepEqual([v.total, v.tam, v.bolsa, v.entran, v.directas, v.porJugar], [5, 8, 6, 3, 0, 7]);
  await admin.post(`/partidas/${p}/canciones/${b[0]}/bolsa`, { bolsa: false }); v = await admin.get(`/partidas/${p}`);
  assert.deepEqual([v.total, v.bolsa, v.entran, v.jugadores[0].puestas + v.jugadores[0].enBolsa], [6, 5, 2, 11]);
  assert.equal((await J[1].mal(`/partidas/${p}/canciones/${b[1]}/bolsa`, { bolsa: false })).e, 403, 'quien no juega no toca nada');
  await admin.post(`/partidas/${p}/empezar`); v = await admin.get(`/partidas/${p}`);
  assert.deepEqual([v.total, v.tam, v.entran, v.directas, v.cruces.filter(c => c.directa).length], [8, 8, 2, 0, 0]);
  assert.deepEqual(v.mias.map(c => c.bolsa).sort(), [0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 2]);
  assert.equal((await admin.mal(`/partidas/${p}/canciones/${b[1]}/bolsa`, { bolsa: false })).e, 409, 'ya empezada');
  ({ p, b } = await juega(5, 1)); v = await admin.get(`/partidas/${p}`);
  assert.deepEqual([v.entran, v.directas], [1, 2]);
  await admin.post(`/partidas/${p}/empezar`); v = await admin.get(`/partidas/${p}`);
  assert.deepEqual([v.total, v.entran, v.directas, v.cruces.filter(c => c.directa).length], [6, 1, 2, 2]);
  ({ p } = await juega(1, 4)); assert.equal((await admin.mal(`/partidas/${p}/empezar`)).e, 409, 'la bolsa sola no basta');
});
test('páginas: el sitio en la raíz y cada juego en su carpeta', async () => {
  const pag = async u => { const r = await fetch(B + u); return { e: r.status, t: await r.text(), csp: r.headers.get('content-security-policy') }; };
  for (const u of ['/', '/entrar', '/admin', '/invitacion/abc', '/otra-cosa']) { const r = await pag(u); assert.match(r.t, /\/sitio\.js\?v=[0-9a-f]{8}/, u); assert.doesNotMatch(r.t, /kofufu\/app\.js|\{\{/, u); assert.ok(r.csp); }
  for (const u of ['/kofufu', '/kofufu/', `/kofufu/partida/${id}/votar`]) { const r = await pag(u); assert.match(r.t, /\/kofufu\/app\.js\?v=[0-9a-f]{8}/, u); assert.match(r.t, /\/comun\.js\?v=/, u); assert.doesNotMatch(r.t, /sitio\.js/, u); }
  assert.match((await pag('/kofufuria')).t, /sitio\.js/, 'solo el prefijo exacto');
  for (const u of ['/sitio.js', '/sitio.css', '/comun.js', '/kofufu/app.js', '/kofufu/base.css', '/iconos/192.png']) assert.equal((await pag(u)).e, 200, u);
  for (const u of ['/app.js', '/kofufu/nada.js', '/kofufu/../../servidor/index.js', '/kofufu/index.html.js']) assert.equal((await pag(u)).e, 404, u);
  assert.equal(JSON.parse((await pag('/manifest.webmanifest')).t).name, 'El Trastero');
  assert.equal((await admin.get('/yo')).sitio, 'El Trastero');
});
test('equipos Pokémon: cada uno guarda su tabla y solo con Pokémon de cada juego', async () => {
  assert.equal((await new Cliente().get('/pokemon')).e, 401);
  assert.deepEqual((await J[1].get('/pokemon')).juegos, {});
  const pika = { n: 25, s: 1 };
  await J[1].post('/pokemon', { juegos: { espada: [pika, null, { n: 890 }], rojo: [{ n: 1 }, { n: 151, s: false }] } });
  const mia = await J[1].get('/pokemon');
  assert.deepEqual(Object.keys(mia.juegos), ['rojo', 'espada'], 'en el orden de los juegos');
  assert.deepEqual(mia.juegos.espada, [{ n: 25, s: 1 }, null, { n: 890, s: 0 }, null, null, null]);
  for (const [juegos, que] of [[{ rojo: [{ n: 152 }] }, 'Chikorita no existe en Rojo'], [{ espada: [{ n: 1024 }] }, 'ni Terapagos en Espada'], [{ 'leyendas-arceus': [{ n: 1 }] }, 'ni Bulbasaur en Arceus'],
    [{ nada: [] }, 'juego inventado'], [{ rojo: Array(7).fill(null) }, 'siete'], [{ rojo: [{ n: '25' }] }, 'número como texto'], [[], 'lista']]) assert.equal((await J[1].mal('/pokemon', { juegos })).e, 400, que);
  assert.deepEqual((await J[1].get('/pokemon')).juegos, mia.juegos, 'un envío rechazado no cambia nada');
  // formas: las fijas van en f y las megas o Gigamax en m, y solo donde existen
  await J[1].post('/pokemon', { juegos: { sol: [{ n: 26, f: 10100 }], x: [{ n: 6, m: 10034, s: 1 }], espada: [{ n: 6, m: 10196 }, { n: 52, f: 10161 }], 'blanco-2': [{ n: 646, f: 10022 }] } });
  const conF = (await J[1].get('/pokemon')).juegos;
  assert.deepEqual([conF.sol[0], conF.x[0], conF.espada[0], conF['blanco-2'][0]], [{ n: 26, s: 0, f: 10100 }, { n: 6, s: 1, m: 10034 }, { n: 6, s: 0, m: 10196 }, { n: 646, s: 0, f: 10022 }]);
  for (const [juegos, que] of [[{ rojo: [{ n: 26, f: 10100 }] }, 'Raichu de Alola en Rojo'], [{ blanco: [{ n: 646, f: 10022 }] }, 'Kyurem Negro en Blanco 1'], [{ espada: [{ n: 6, m: 10034 }] }, 'mega en Espada'],
    [{ x: [{ n: 6, f: 10034 }] }, 'mega como forma fija'], [{ sol: [{ n: 26, m: 10100 }] }, 'forma fija como mega'], [{ sol: [{ n: 25, f: 10100 }] }, 'forma de otra especie'], [{ x: [{ n: 6, m: 1 }] }, 'forma inventada']]) assert.equal((await J[1].mal('/pokemon', { juegos })).e, 400, que);
  await J[1].post('/pokemon', { juegos: mia.juegos });
  const yo1 = (await J[1].get('/yo')).yo.id, otro = await J[2].get('/pokemon');
  assert.deepEqual(otro.juegos, {}); assert.deepEqual(otro.grupo.map(g => [g.id, g.juegos]), [[yo1, 2]]);
  assert.deepEqual((await J[2].get('/pokemon/' + yo1)).juegos, mia.juegos); assert.equal((await J[2].get('/pokemon/99999')).e, 404);
  await J[1].post('/pokemon', { juegos: {} }); assert.deepEqual((await J[2].get('/pokemon')).grupo, []);
  const p = await fetch(B + '/pokemon/de/3'); assert.match(await p.text(), /\/pokemon\/pokemon\.js\?v=/); assert.match(p.headers.get('content-security-policy'), /raw\.githubusercontent\.com/);
  assert.equal((await fetch(B + '/pokemon/datos.json')).status, 200);
});
test('juegos añadidos: carpeta, guardado, rutas propias y avisos', async () => {
  assert.deepEqual((await J[1].get('/juegos')).juegos.map(j => [j.id, j.nombre, j.autor]), [['contador', 'Mi juego', 'Tu nombre']], 'ni el roto, ni el que pisa a Kofufu, ni el oculto');
  const { portada } = (await J[1].get('/juegos')).juegos[0]; assert.match(portada, /^\/contador\/portada\.svg\?v=\w+$/); assert.equal((await fetch(B + portada)).headers.get('content-type'), 'image/svg+xml');
  const p = await fetch(B + '/contador/sala'); assert.match(await p.text(), /\/contador\/juego\.js\?v=\w+/);
  assert.equal((await fetch(B + '/contador/juego.css')).status, 200); assert.equal((await fetch(B + '/contador/../servidor.js')).status, 404);
  assert.equal((await fetch(B + '/contador/servidor.js')).status, 404); assert.match(await (await fetch(B + '/kofufu')).text(), /\/kofufu\/app\.js/);
  assert.equal((await new Cliente().get('/contador/guardado')).e, 401);
  assert.equal((await J[1].get('/contador/guardado')).datos, null);
  await J[1].post('/contador/guardado', { datos: { nivel: 3, cosas: ['a'] } }); await J[2].post('/contador/guardado', { datos: 7 });
  assert.deepEqual((await J[1].get('/contador/guardado')).datos, { nivel: 3, cosas: ['a'] });
  const todos = (await J[3].get('/contador/guardado/todos')).todos; assert.deepEqual(todos.map(t => t.datos), [7, { nivel: 3, cosas: ['a'] }]); assert.equal(todos[0].usuario.nombre, 'Jugador 2'); assert.equal(todos[0].usuario.clave, undefined);
  await J[2].post('/contador/comun', { datos: 'hola' }); assert.equal((await J[1].get('/contador/comun')).datos, 'hola');
  // la ruta propia y el aviso en vivo
  const r = await fetch(B + '/api/contador/eventos', { headers: { cookie: J[3].galleta } }), lector = r.body.getReader(); await lector.read();
  assert.equal((await J[1].post('/contador/pulsar')).n, 1); assert.equal((await J[1].post('/contador/pulsar')).n, 2); await J[2].post('/contador/pulsar');
  assert.equal((await J[3].get('/contador/total')).total, 3); assert.equal((await J[1].mal('/contador/pulsar', { trampa: 1 })).error, 'Así no vale.');
  assert.match(new TextDecoder().decode((await lector.read()).value), /"quien":\d+/); await lector.cancel();
  assert.equal((await fetch(B + '/api/contador/eventos')).status, 401); assert.equal((await J[1].get('/roto/guardado')).e, 404);
  assert.equal((await fetch(B + '/api/contador/pulsar', { method: 'POST', headers: { cookie: J[1].galleta } })).status, 403, 'sin la cabecera del sitio no se escribe');
});
test('contraseña olvidada, freno de intentos e imágenes', async () => {
  const u = (await J[4].get('/yo')).yo.id, { codigo } = await admin.post(`/admin/usuarios/${u}/clave`), n = new Cliente();
  assert.equal((await n.get('/clave/' + codigo)).nombre, 'Jugador 4'); await n.post('/clave/' + codigo, { clave: 'nueva123' });
  assert.equal((await J[4].get('/yo')).yo, null, 'cierra las sesiones viejas'); assert.equal((await n.mal('/clave/' + codigo, { clave: 'nueva123' })).e, 404);
  await new Cliente().post('/entrar', { nombre: ' jugador 4 ', clave: 'nueva123' });
  let e; for (let i = 0; i < 11; i++) e = (await new Cliente().mal('/entrar', { nombre: 'Jefe', clave: 'no' + i })).e; assert.equal(e, 429);
  assert.equal((await J[1].pide('POST', '/perfil/foto', new TextEncoder().encode('<svg onload=alert(1)>'))).e, 400);
  const { foto } = await J[1].pide('POST', '/perfil/foto', new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3])); assert.equal((await fetch(B + '/fotos/' + foto)).headers.get('content-type'), 'image/jpeg');
  for (const m of ['/fotos/..%2fkofufu.db', '/fotos/../kofufu.db', '/..%2f..%2fservidor/index.js', '/kofufu.db']) assert.notEqual((await fetch(B + m)).status, 200, m);
});
