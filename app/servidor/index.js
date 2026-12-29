import { createServer } from 'node:http';
import { readFileSync, readdirSync, statSync, writeFileSync, unlinkSync, existsSync, createReadStream } from 'node:fs';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { abrir, abrirJuego } from './bd.js';
import { crearJuego, Fallo } from './juego.js';
import { cifrar, coincide, codigo, huella, llave, freno } from './cuentas.js';
import { buscar, idVideo, proponer } from './duplicados.js';

const AQUI = dirname(fileURLToPath(import.meta.url)), PUB = join(AQUI, '..', 'web');
const DATOS = process.env.DATOS || join(AQUI, '..', '..', 'data');
const JUEGOS = process.env.JUEGOS || join(AQUI, '..', 'juegos');
const PUERTO = +(process.env.PUERTO || 3017), ESCUCHA = process.env.ESCUCHA || '0.0.0.0';
const URL_PUB = (process.env.URL_PUBLICA || `http://localhost:${PUERTO}`).replace(/\/$/, '');
const SITIO = (process.env.NOMBRE_SITIO || 'El Trastero').replace(/[<>&"{}\\]/g, '').slice(0, 30);
const OEMBED = process.env.OEMBED || 'https://www.youtube.com/oembed';
const DIA = 864e5, SESION = 180 * DIA;
const bd = abrir(DATOS);

/* ---------- primer acceso ---------- */
const ARCHIVO = join(DATOS, 'primer-acceso.txt');
let codigoInicial = null;
if (!bd.uno('SELECT 1 FROM usuarios WHERE admin = 1')) {
  codigoInicial = existsSync(ARCHIVO) ? (readFileSync(ARCHIVO, 'utf8').match(/alta\/([\w-]+)/) || [])[1] : null;
  if (!codigoInicial) {
    codigoInicial = codigo();
    writeFileSync(ARCHIVO, `Abre este enlace para crear tu cuenta de administrador (solo sirve una vez):\n${URL_PUB}/alta/${codigoInicial}\n`, { mode: 0o644 });
  }
  console.log('Aún no hay administrador. Enlace de alta en data/primer-acceso.txt');
}

/* ---------- tiempo real ---------- */
const canales = new Map(); // partida → Set de { res, yo, pantalla }
const conectados = id => new Set([...(canales.get(id) || [])].map(c => c.yo.id));
const pendientes = new Map();
function avisar(id) { // agrupa avisos muy seguidos
  if (pendientes.has(id)) return;
  pendientes.set(id, setTimeout(() => {
    pendientes.delete(id);
    const con = conectados(id);
    for (const c of canales.get(id) || []) {
      try { c.res.write(`data: ${JSON.stringify(juego.ver(id, c.yo, con))}\n\n`); } catch { c.res.end(); }
    }
  }, 15));
}
const juego = crearJuego(bd, id => {
  avisar(id);
  // sin pantalla compartida abierta no hay nada que esperar para enseñar el resultado
  const p = bd.uno('SELECT fase FROM partidas WHERE id = ?', id);
  if (p?.fase === 'revelando' && ![...(canales.get(id) || [])].some(c => c.pantalla)) setTimeout(() => juego.vigilar(id, 1500), 0);
});
setInterval(() => { for (const s of canales.values()) for (const c of s) c.res.write(': sigo\n\n'); }, 20000).unref();

/* ---------- utilidades ---------- */
function texto(v, min, max, que) {
  const s = String(v ?? '').replace(/[\u0000-\u001f\u007f​-‏‪-‮]/g, '').replace(/\s+/g, ' ').trim();
  if (s.length < min) throw new Fallo(400, min > 1 ? `${que}: al menos ${min} caracteres.` : `Falta rellenar: ${que.toLowerCase()}.`);
  if (s.length > max) throw new Fallo(400, `${que}: como mucho ${max} caracteres.`);
  return s;
}
function clave(v) {
  const s = String(v ?? '');
  if (s.length < 6) throw new Fallo(400, 'La contraseña necesita al menos 6 caracteres.');
  if (s.length > 200) throw new Fallo(400, 'Esa contraseña es demasiado larga.');
  return s;
}
const lado = v => { if (v !== 'a' && v !== 'b') throw new Fallo(400, 'Voto no válido.'); return v; };
async function cuerpo(req, max) {
  const t = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > max) throw new Fallo(413, 'El archivo es demasiado grande.'); t.push(c); }
  return Buffer.concat(t);
}
const galletas = req => Object.fromEntries((req.headers.cookie || '').split(/;\s*/).map(x => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)]; }));
const publico = u => ({ id: u.id, nombre: u.nombre, foto: u.foto, admin: !!u.admin });
function quien(req) {
  const t = galletas(req).kofufu; if (!t) return null;
  const h = huella(t), s = bd.uno('SELECT s.caduca, u.* FROM sesiones s JOIN usuarios u ON u.id = s.usuario WHERE s.huella = ?', h);
  if (!s || s.caduca < Date.now()) return null;
  return s;
}
function sesion(x, usuario) {
  const t = codigo(32);
  bd.haz('DELETE FROM sesiones WHERE caduca < ?', Date.now());
  bd.haz('INSERT INTO sesiones VALUES (?, ?, ?)', huella(t), usuario, Date.now() + SESION);
  x.res.setHeader('Set-Cookie', `kofufu=${t}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESION / 1000}${x.seguro ? '; Secure' : ''}`);
}
function guardarImagen(b) {
  const tipo = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'jpg'
    : b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? 'png'
      : b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : null;
  if (!tipo) throw new Fallo(400, 'Ese archivo no es una imagen JPG, PNG o WebP.');
  const n = codigo(12) + '.' + tipo;
  writeFileSync(join(DATOS, 'fotos', n), b);
  return n;
}
const borrarImagen = n => { if (n) try { unlinkSync(join(DATOS, 'fotos', n)); } catch { /* ya no estaba */ } };
async function youtube(id) { // datos públicos del vídeo; no necesita clave
  try {
    const r = await fetch(`${OEMBED}?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + id)}`, { signal: AbortSignal.timeout(6000) });
    if (r.status === 401 || r.status === 403) return { fallo: 'bloqueado' };
    if (r.status === 400 || r.status === 404) return { fallo: 'noexiste' };
    if (!r.ok) return {};
    const j = await r.json();
    return { titulo: String(j.title || '').slice(0, 200), autor: String(j.author_name || '').slice(0, 100) };
  } catch { return {}; }
}
function invitacion(c) {
  const i = bd.uno('SELECT i.*, p.titulo FROM invitaciones i LEFT JOIN partidas p ON p.id = i.partida WHERE codigo = ?', c);
  if (!i || i.caduca < Date.now()) throw new Fallo(404, 'Esta invitación no existe o ha caducado. Pide otra.');
  return i;
}
const quedaUso = i => i.maximo === null || i.usos < i.maximo;
function entrarPartida(partida, usuario) { if (bd.haz('INSERT OR IGNORE INTO jugadores (partida, usuario) VALUES (?, ?)', partida, usuario).changes) avisar(partida); }
function crearInvitacion(partida, maximo, nota, dias = 30) {
  const c = codigo(12);
  bd.haz('INSERT INTO invitaciones (codigo, partida, nota, maximo, caduca, creada) VALUES (?, ?, ?, ?, ?, ?)', c, partida, nota, maximo, Date.now() + dias * DIA, Date.now());
  return c;
}
const frenoClave = freno(10, 10 * 60e3), frenoAlta = freno(30, 60 * 60e3);
async function nuevoUsuario(d, admin) {
  const nombre = texto(d.nombre, 2, 20, 'Nombre'), h = await cifrar(clave(d.clave));
  try { return Number(bd.haz('INSERT INTO usuarios (nombre, llave, clave, admin, creado) VALUES (?, ?, ?, ?, ?)', nombre, llave(nombre), h, admin ? 1 : 0, Date.now()).lastInsertRowid); }
  catch (e) { if (/UNIQUE/.test(e.message)) throw new Fallo(409, 'Ese nombre ya está cogido. Prueba con otro.'); throw e; }
}

/* ---------- rutas ----------
   nivel: 0 cualquiera, 1 con cuenta, 2 jugador de esa partida, 3 administrador */
const R = [];
function ruta(m, p, nivel, f, o = {}) {
  R.push({ m, re: new RegExp('^/api' + p.replace(/:n\w*/g, '(\\d+)').replace(/:c/g, '([\\w-]+)') + '$'), letras: p.includes(':c'), nivel, f, ...o });
}

ruta('GET', '/yo', 0, x => ({
  sitio: SITIO,
  yo: x.yo && publico(x.yo),
  dudas: x.yo?.admin ? bd.uno("SELECT COUNT(*) AS n FROM canciones c JOIN partidas p ON p.id = c.partida WHERE c.estado = 'duda' AND p.estado = 'abierta'").n : 0
}));
ruta('POST', '/entrar', 0, async x => {
  const k = llave(String(x.d.nombre || '')).slice(0, 60), ip = x.ip + '|' + k;
  if (!frenoClave.pasa(ip)) throw new Fallo(429, 'Demasiados intentos. Espera 10 minutos.');
  const u = bd.uno('SELECT * FROM usuarios WHERE llave = ?', k);
  if (!await coincide(String(x.d.clave ?? '').slice(0, 200), u?.clave)) { frenoClave.falla(ip); throw new Fallo(401, 'El nombre o la contraseña no son correctos.'); }
  frenoClave.limpia(ip); sesion(x, u.id);
  return { yo: publico(u) };
});
ruta('POST', '/salir', 1, x => {
  bd.haz('DELETE FROM sesiones WHERE huella = ?', huella(galletas(x.req).kofufu));
  x.res.setHeader('Set-Cookie', 'kofufu=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
  return {};
});
ruta('POST', '/alta', 0, async x => {
  if (!frenoAlta.pasa(x.ip)) throw new Fallo(429, 'Demasiados intentos. Espera un rato.');
  if (!codigoInicial || huella(x.d.codigo) !== huella(codigoInicial)) { frenoAlta.falla(x.ip); throw new Fallo(403, 'Este enlace de alta no vale o ya se ha usado.'); }
  const guardado = codigoInicial; codigoInicial = null;
  let id;
  try { id = await nuevoUsuario(x.d, true); } catch (e) { codigoInicial = guardado; throw e; }
  try { unlinkSync(ARCHIVO); } catch { /* da igual: el código ya no vale */ }
  sesion(x, id);
  return {};
});
ruta('GET', '/invitacion/:c', 0, (x, c) => {
  if (!frenoAlta.pasa(x.ip)) throw new Fallo(429, 'Demasiados intentos. Espera un rato.');
  let i; try { i = invitacion(c); } catch (e) { frenoAlta.falla(x.ip); throw e; }
  return { partida: i.partida, titulo: i.titulo, alta: quedaUso(i) };
});
ruta('POST', '/invitacion/:c/aceptar', 1, (x, c) => {
  const i = invitacion(c);
  if (i.partida && !bd.uno('SELECT 1 FROM jugadores WHERE partida = ? AND usuario = ?', i.partida, x.yo.id)) {
    if (!bd.haz('UPDATE invitaciones SET usos = usos + 1 WHERE codigo = ? AND (maximo IS NULL OR usos < maximo)', c).changes) throw new Fallo(410, 'Esta invitación ya se ha usado.');
    entrarPartida(i.partida, x.yo.id);
  }
  return { partida: i.partida };
});
ruta('POST', '/invitacion/:c/registro', 0, async (x, c) => {
  const i = invitacion(c);
  texto(x.d.nombre, 2, 20, 'Nombre'); clave(x.d.clave);
  // se reserva el uso antes de cifrar: dos altas a la vez no comparten una invitación de un solo uso
  if (!bd.haz('UPDATE invitaciones SET usos = usos + 1 WHERE codigo = ? AND (maximo IS NULL OR usos < maximo)', c).changes) throw new Fallo(410, 'Esta invitación ya se ha usado. Pide otra.');
  let id;
  try { id = await nuevoUsuario(x.d, false); } catch (e) { bd.haz('UPDATE invitaciones SET usos = usos - 1 WHERE codigo = ?', c); throw e; }
  if (i.partida) entrarPartida(i.partida, id);
  sesion(x, id);
  return { partida: i.partida };
});
function recuperacion(c) {
  const r = bd.uno('SELECT r.*, u.nombre FROM recuperaciones r JOIN usuarios u ON u.id = r.usuario WHERE huella = ?', huella(c));
  if (!r || r.caduca < Date.now()) throw new Fallo(404, 'Este enlace no vale o ha caducado. Pide otro.');
  return r;
}
ruta('GET', '/clave/:c', 0, (x, c) => ({ nombre: recuperacion(c).nombre }));
ruta('POST', '/clave/:c', 0, async (x, c) => {
  const r = recuperacion(c), h = await cifrar(clave(x.d.clave));
  if (!bd.haz('DELETE FROM recuperaciones WHERE huella = ?', r.huella).changes) throw new Fallo(410, 'Este enlace ya se ha usado.');
  bd.haz('UPDATE usuarios SET clave = ? WHERE id = ?', h, r.usuario);
  bd.haz('DELETE FROM sesiones WHERE usuario = ?', r.usuario);
  sesion(x, r.usuario);
  return {};
});
ruta('POST', '/perfil/clave', 1, async x => {
  const k = 'c' + x.yo.id; if (!frenoClave.pasa(k)) throw new Fallo(429, 'Demasiados intentos. Espera 10 minutos.');
  if (!await coincide(String(x.d.actual ?? '').slice(0, 200), x.yo.clave)) { frenoClave.falla(k); throw new Fallo(400, 'La contraseña actual no es correcta.'); }
  bd.haz('UPDATE usuarios SET clave = ? WHERE id = ?', await cifrar(clave(x.d.nueva)), x.yo.id);
  bd.haz('DELETE FROM sesiones WHERE usuario = ?', x.yo.id);
  sesion(x, x.yo.id);
  return {};
});
ruta('POST', '/perfil/foto', 1, x => {
  const f = guardarImagen(x.b); borrarImagen(x.yo.foto);
  bd.haz('UPDATE usuarios SET foto = ? WHERE id = ?', f, x.yo.id);
  for (const j of bd.todos('SELECT partida FROM jugadores WHERE usuario = ?', x.yo.id)) avisar(j.partida);
  return { foto: f };
}, { imagen: true });

/* partidas */
ruta('GET', '/partidas', 1, x => ({
  partidas: bd.todos('SELECT p.* FROM partidas p JOIN jugadores j ON j.partida = p.id WHERE j.usuario = ? ORDER BY COALESCE(p.jugada, p.creada) DESC', x.yo.id).map(p => {
    const v = juego.ver(p.id, x.yo, new Set());
    return {
      id: p.id, titulo: p.titulo, portada: p.portada, estado: p.estado, total: v.total, mias: v.mias.length, jugados: v.jugados, porJugar: v.porJugar,
      jugada: p.jugada, ronda: v.actual || v.porra, campeona: v.campeona ? v.canciones[v.campeona].titulo : null,
      repetidas: v.mias.filter(c => c.estado === 'repetida').length, jugadores: v.jugadores.map(j => ({ id: j.id, nombre: j.nombre, foto: j.foto }))
    };
  })
}));
ruta('POST', '/partidas', 3, x => {
  const t = texto(x.d.titulo, 1, 60, 'Título'), e = texto(x.d.etiqueta || 'Juego', 1, 20, 'De qué es');
  return bd.junto(() => {
    const id = Number(bd.haz('INSERT INTO partidas (titulo, etiqueta, creada) VALUES (?, ?, ?)', t, e, Date.now()).lastInsertRowid);
    bd.haz('INSERT INTO jugadores (partida, usuario) VALUES (?, ?)', id, x.yo.id);
    crearInvitacion(id, null, null);
    return { id };
  });
});
ruta('POST', '/partidas/:n/portada', 3, (x, id) => {
  const p = juego.partida(id), f = guardarImagen(x.b); borrarImagen(p.portada);
  bd.haz('UPDATE partidas SET portada = ? WHERE id = ?', f, id); avisar(id);
  return { portada: f };
}, { imagen: true });
ruta('POST', '/partidas/:n/editar', 3, (x, id) => {
  juego.partida(id);
  bd.haz('UPDATE partidas SET titulo = ?, etiqueta = ? WHERE id = ?', texto(x.d.titulo, 1, 60, 'Título'), texto(x.d.etiqueta, 1, 20, 'De qué es'), id);
  avisar(id); return {};
});
ruta('POST', '/partidas/:n/borrar', 3, (x, id) => {
  const p = juego.partida(id);
  bd.haz('DELETE FROM partidas WHERE id = ?', id); borrarImagen(p.portada);
  for (const c of canales.get(id) || []) { c.res.write('event: borrada\ndata: 1\n\n'); c.res.end(); }
  return {};
});
ruta('GET', '/partidas/:n', 2, (x, id) => juego.ver(id, x.yo, conectados(id)));
ruta('GET', '/partidas/:n/invitacion', 3, (x, id) => {
  juego.partida(id);
  const i = bd.uno('SELECT codigo FROM invitaciones WHERE partida = ? AND maximo IS NULL AND caduca > ? ORDER BY creada DESC LIMIT 1', id, Date.now());
  return { codigo: i?.codigo || crearInvitacion(id, null, null) };
});
ruta('POST', '/partidas/:n/invitacion', 3, (x, id) => {
  juego.partida(id);
  bd.haz('DELETE FROM invitaciones WHERE partida = ? AND maximo IS NULL', id);
  return { codigo: crearInvitacion(id, null, null) };
});
ruta('POST', '/partidas/:n/jugador/:nu', 3, (x, id, u) => {
  bd.haz('UPDATE jugadores SET activo = ? WHERE partida = ? AND usuario = ?', x.d.activo ? 1 : 0, id, u);
  if (!juego.comprobar(id)) avisar(id);
  return {};
});
ruta('POST', '/partidas/:n/listo', 2, (x, id) => {
  bd.haz('UPDATE jugadores SET listo = ? WHERE partida = ? AND usuario = ?', x.d.listo ? 1 : 0, id, x.yo.id);
  avisar(id); return {};
});

/* canciones */
function abierta(id) { const p = juego.partida(id); if (p.estado !== 'abierta') throw new Fallo(409, 'La partida ya ha empezado y no admite cambios en las canciones.'); return p; }
const puestas = (id, salvo = 0) => bd.todos("SELECT * FROM canciones WHERE partida = ? AND estado != 'repetida' AND id != ?", id, salvo);
const BLOQUEADO = 'Este vídeo solo se puede ver en YouTube: su autor no deja reproducirlo en otras webs. Busca otra subida de la misma canción.';
const NO_EXISTE = 'Ese vídeo no existe o es privado. Revisa el enlace.';
const REPETIDA = {
  video: 'Este vídeo ya está en la partida. Prueba con otra canción.',
  version: 'Ya hay otra versión de esta canción en la partida, y cada canción entra una sola vez.',
  cancion: 'Esta canción ya está en la partida con otro vídeo.'
};
function revisar(y) { if (y.fallo) throw new Fallo(422, y.fallo === 'bloqueado' ? BLOQUEADO : NO_EXISTE, { motivo: y.fallo }); }

ruta('POST', '/partidas/:n/mirar', 2, async (x, id) => {
  abierta(id);
  const v = idVideo(x.d.enlace); if (!v) throw new Fallo(400, 'Eso no parece un enlace a un vídeo de YouTube.');
  if (puestas(id).some(c => c.video === v)) throw new Fallo(409, REPETIDA.video, { motivo: 'video' });
  const y = await youtube(v); revisar(y);
  return { video: v, yt: y.titulo || '', autor: y.autor || '', ...proponer(y.titulo || '') };
});
ruta('POST', '/partidas/:n/canciones', 2, async (x, id) => {
  abierta(id);
  const v = idVideo(x.d.video); if (!v) throw new Fallo(400, 'Falta el enlace del vídeo.');
  const y = await youtube(v); revisar(y);
  const p = abierta(id); // por si ha empezado mientras se preguntaba a YouTube
  const n = {
    video: v, titulo: texto(x.d.titulo, 1, 100, 'Título'), origen: texto(x.d.origen, 1, 60, p.etiqueta),
    yt: y.titulo || String(x.d.yt || '').slice(0, 200), duracion: Math.min(36000, Math.max(0, Math.round(+x.d.duracion || 0))) || null
  };
  const d = buscar(n, puestas(id));
  if (d.r === 'misma' && (d.motivo === 'video' || !x.d.esOtra)) throw new Fallo(409, REPETIDA[d.motivo], { motivo: d.motivo });
  const estado = d.r === 'distinta' ? 'ok' : 'duda';
  if (!bd.uno('SELECT 1 FROM jugadores WHERE partida = ? AND usuario = ?', id, x.yo.id)) entrarPartida(id, x.yo.id);
  const c = Number(bd.haz('INSERT INTO canciones (partida, usuario, video, titulo, origen, yt, duracion, tapar, estado, duda, creada, bolsa) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    id, x.yo.id, n.video, n.titulo, n.origen, n.yt, n.duracion, x.d.tapar ? 1 : 0, estado, d.con?.id ?? null, Date.now(), x.d.bolsa ? 1 : 0).lastInsertRowid);
  bd.haz('UPDATE jugadores SET listo = 0 WHERE partida = ? AND usuario = ?', id, x.yo.id);
  avisar(id);
  return { id: c, estado };
});
ruta('POST', '/partidas/:n/canciones/:nc/tapar', 2, (x, id, c) => {
  bd.haz('UPDATE canciones SET tapar = ? WHERE id = ? AND partida = ? AND usuario = ?', x.d.tapar ? 1 : 0, c, id, x.yo.id);
  avisar(id); return {};
});
ruta('POST', '/partidas/:n/canciones/:nc/bolsa', 2, (x, id, c) => {
  abierta(id);
  if (!bd.haz("UPDATE canciones SET bolsa = ? WHERE id = ? AND partida = ? AND usuario = ? AND estado != 'repetida'", x.d.bolsa ? 1 : 0, c, id, x.yo.id).changes) throw new Fallo(404, 'Esa canción no es tuya o ya no está.');
  avisar(id); return {};
});
ruta('POST', '/partidas/:n/canciones/:nc/quitar', 2, (x, id, c) => {
  abierta(id);
  if (!bd.uno('SELECT 1 FROM canciones WHERE id = ? AND partida = ? AND usuario = ?', c, id, x.yo.id)) throw new Fallo(404, 'Esa canción no es tuya o ya no está.');
  bd.junto(() => { bd.haz('DELETE FROM canciones WHERE id = ?', c); repasar(id); });
  avisar(id); return {};
});
/** Si desaparece una de las dos canciones en duda, la otra se compara de nuevo. */
function repasar(id) {
  for (const s of bd.todos("SELECT * FROM canciones WHERE partida = ? AND estado = 'duda'", id)) {
    if (bd.uno("SELECT 1 FROM canciones WHERE id = ? AND estado != 'repetida'", s.duda)) continue;
    const d = buscar(s, puestas(id, s.id).filter(c => c.id < s.id));
    bd.haz('UPDATE canciones SET estado = ?, duda = ? WHERE id = ?', d.r === 'distinta' ? 'ok' : 'duda', d.con?.id ?? null, s.id);
  }
}
ruta('POST', '/partidas/:n/dudas/:nc', 3, (x, id, c) => {
  abierta(id);
  const s = bd.uno("SELECT * FROM canciones WHERE id = ? AND partida = ? AND estado = 'duda'", c, id); if (!s) throw new Fallo(409, 'Esa duda ya está resuelta.');
  const fuera = { nueva: s.id, otra: s.duda }[x.d.cambia];
  if (!x.d.distintas && !fuera) throw new Fallo(400, 'Indica qué canción se cambia.');
  bd.junto(() => {
    bd.haz("UPDATE canciones SET estado = 'ok', duda = NULL WHERE id = ?", s.id);
    if (!x.d.distintas) {
      bd.haz("UPDATE canciones SET estado = 'repetida', duda = NULL WHERE id = ?", fuera);
      bd.haz('UPDATE jugadores SET listo = 0 WHERE partida = ? AND usuario = (SELECT usuario FROM canciones WHERE id = ?)', id, fuera);
    }
    repasar(id);
  });
  avisar(id); return {};
});
// Para cuando un vídeo desaparece de YouTube a mitad de torneo.
ruta('POST', '/partidas/:n/canciones/:nc/enlace', 3, async (x, id, c) => {
  const v = idVideo(x.d.enlace); if (!v) throw new Fallo(400, 'Eso no parece un enlace a un vídeo de YouTube.');
  revisar(await youtube(v));
  if (!bd.haz('UPDATE canciones SET video = ? WHERE id = ? AND partida = ? AND sonada = 1', v, c, id).changes) throw new Fallo(404, 'Esa canción no está en juego.');
  avisar(id); return {};
});

/* juego */
ruta('POST', '/partidas/:n/empezar', 3, (x, id) => { juego.empezar(id); return {}; });
ruta('POST', '/partidas/:n/votar', 2, (x, id) => { juego.votar(id, x.yo.id, +x.d.cruce, lado(x.d.lado)); return {}; });
ruta('POST', '/partidas/:n/doble', 2, (x, id) => { juego.doblar(id, x.yo.id, +x.d.cruce); return {}; });
ruta('POST', '/partidas/:n/cerrar', 3, (x, id) => { juego.cerrar(id); return {}; });
ruta('POST', '/partidas/:n/revelado', 3, (x, id) => { juego.revelado(id); return {}; });
ruta('POST', '/partidas/:n/siguiente', 3, (x, id) => { juego.siguiente(id); return {}; });
ruta('POST', '/partidas/:n/repetir', 3, (x, id) => { juego.repetir(id); return {}; });
ruta('POST', '/partidas/:n/porra', 2, (x, id) => { juego.apostar(id, x.yo.id, +x.d.cruce, lado(x.d.lado)); return {}; });

/* emotes: no se guardan, solo se reparten a quien está mirando la partida */
const EMOTES = { propios: ['corazones', 'tiro', 'llorar', 'risa', 'fuego', 'fiesta', 'bandera', 'dormir'], contra: ['disparo', 'tomate', 'bofetada', 'bomba', 'beso', 'corona', 'yunque', 'aplauso'] };
const ESPERA_EMOTE = 1500, ultimoEmote = new Map();
ruta('POST', '/partidas/:n/emote', 2, (x, id) => {
  const tipo = String(x.d.tipo), propio = EMOTES.propios.includes(tipo), a = propio ? null : +x.d.a, de = x.yo.id;
  const juega = u => Number.isInteger(u) && !!bd.uno('SELECT 1 FROM jugadores WHERE partida = ? AND usuario = ?', id, u);
  if (!propio && !EMOTES.contra.includes(tipo)) throw new Fallo(400, 'Ese emote no existe.');
  // la bandera lleva el país; qué países hay lo sabe la página, aquí solo se mira que sea un código
  const pais = tipo === 'bandera' ? String(x.d.pais ?? 'es') : null; if (pais !== null && !/^[a-z]{2,10}$/.test(pais)) throw new Fallo(400, 'Esa bandera no existe.');
  if (!juega(de)) throw new Fallo(403, 'No estás en esta partida.');
  if (!propio && (a === de || !juega(a))) throw new Fallo(400, 'Elige a otro jugador de la partida.');
  if (Date.now() - (ultimoEmote.get(de) || 0) < ESPERA_EMOTE) throw new Fallo(429, 'Espera un momento antes de mandar otro.');
  ultimoEmote.set(de, Date.now());
  for (const c of canales.get(id) || []) c.res.write(`event: emote\ndata: ${JSON.stringify({ tipo, de, a, ...(pais ? { pais } : {}) })}\n\n`);
  return {};
});

/* equipos Pokémon: una tabla por usuario, con el equipo de cada juego que ha jugado */
const POKE = JSON.parse(readFileSync(join(PUB, 'pokemon', 'datos.json'), 'utf8'));
const enJuego = new Map(POKE.juegos.map(j => [j.id, new Set(POKE.grupos[j.grupo].split(',').flatMap(t => { const [a, b = a] = t.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); }))]));
const tablaDe = u => { const t = bd.uno('SELECT datos FROM pokemon_tablas WHERE usuario = ?', u); return t ? JSON.parse(t.datos) : {}; };
// quien quiera el logo de un juego deja su PNG en web/pokemon/logos con el id del juego como nombre
const logos = () => { try { return readdirSync(join(PUB, 'pokemon', 'logos')).filter(f => /^[\w-]+\.png$/.test(f)).map(f => f.slice(0, -4)); } catch { return []; } };
ruta('GET', '/pokemon', 1, x => ({
  juegos: tablaDe(x.yo.id), logos: logos(),
  grupo: bd.todos('SELECT u.id, u.nombre, u.foto, t.datos, t.cambiada FROM pokemon_tablas t JOIN usuarios u ON u.id = t.usuario ORDER BY t.cambiada DESC')
    .map(t => ({ id: t.id, nombre: t.nombre, foto: t.foto, cambiada: t.cambiada, juegos: Object.keys(JSON.parse(t.datos)).length })).filter(t => t.juegos)
}));
ruta('GET', '/pokemon/:n', 1, (x, u) => {
  const q = bd.uno('SELECT * FROM usuarios WHERE id = ?', u); if (!q) throw new Fallo(404, 'Ese usuario no existe.');
  return { usuario: publico(q), juegos: tablaDe(u), logos: logos() };
});
ruta('POST', '/pokemon', 1, x => {
  const e = x.d.juegos, limpio = {};
  if (!e || typeof e !== 'object' || Array.isArray(e)) throw new Fallo(400, 'Tabla mal formada.');
  for (const j of POKE.juegos) { // en el orden de los juegos, y solo los que existen
    if (!Object.hasOwn(e, j.id)) continue;
    const v = e[j.id]; if (!Array.isArray(v) || v.length > 6) throw new Fallo(400, `${j.nombre}: el equipo es de 6 como mucho.`);
    limpio[j.id] = Array.from({ length: 6 }, (_, i) => {
      const p = v[i]; if (p == null) return null;
      if (!Number.isInteger(p.n) || !enJuego.get(j.id).has(p.n)) throw new Fallo(400, `${j.nombre}: ${POKE.pk[p.n - 1] || 'ese Pokémon'} no está en ese juego.`);
      const o = { n: p.n, s: p.s ? 1 : 0 };
      // f: forma fija (regional, Kyurem Negro...); m: cambio en combate (mega, Gigamax). Las dos han de ser de esa especie y de ese juego.
      for (const [k, combate] of [['f', false], ['m', true]]) {
        if (p[k] == null) continue;
        const fo = POKE.formas[p[k]];
        if (!Number.isInteger(p[k]) || !fo || fo[0] !== p.n || !fo[2].includes(j.grupo) || !!fo[3] !== combate || (combate && p.f)) throw new Fallo(400, `${j.nombre}: ${fo ? fo[1] : 'esa forma'} no está en ese juego.`);
        o[k] = p[k];
      }
      return o;
    });
  }
  if (Object.keys(e).some(k => !Object.hasOwn(limpio, k))) throw new Fallo(400, 'Hay un juego que no existe.');
  bd.haz('INSERT INTO pokemon_tablas VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET datos = excluded.datos, cambiada = excluded.cambiada', x.yo.id, JSON.stringify(limpio), Date.now());
  return {};
});

/* ---------- juegos añadidos ----------
   Cada carpeta de juegos/ es un juego: juego.json (su ficha para el menú), web/ (su página) y,
   si quiere, servidor.js (sus rutas). Tiene su propia base de datos y un guardado ya hecho.
   La guía para quien los escribe está en JUEGOS.md. */
const RESERVADOS = new Set(['api', 'fotos', 'iconos', 'entrar', 'alta', 'invitacion', 'clave', 'perfil', 'admin', 'partida', 'juegos', 'kofufu', 'pokemon']);
const anadidos = new Map(), oyentes = new Map(); // id → ficha; id → Set de { res, yo }
const corto = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
const color = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
for (const id of existsSync(JUEGOS) ? readdirSync(JUEGOS).sort() : []) {
  if (id.startsWith('_') || id.startsWith('.') || !statSync(join(JUEGOS, id)).isDirectory()) continue;
  try {
    if (!/^[a-z][a-z0-9-]{1,30}$/.test(id) || RESERVADOS.has(id) || existsSync(join(PUB, id))) throw new Error('ese nombre de carpeta no vale (minúsculas, números y guiones, y que no esté ya cogido)');
    const f = JSON.parse(readFileSync(join(JUEGOS, id, 'juego.json'), 'utf8'));
    if (!existsSync(join(JUEGOS, id, 'web', 'index.html'))) throw new Error('falta web/index.html');
    const ficha = { id, nombre: corto(f.nombre, 40) || id, lema: corto(f.lema, 120), autor: corto(f.autor, 40), color: color(f.color, '#3a3f58'), tinta: color(f.tinta, '#ffffff') };
    // portada opcional para el menú: web/portada.svg (o webp, png, jpg)
    const portada = ['svg', 'webp', 'png', 'jpg'].map(x => 'portada.' + x).find(x => existsSync(join(JUEGOS, id, 'web', x)));
    if (portada) ficha.portada = `/${id}/${portada}?v=${Math.trunc(statSync(join(JUEGOS, id, 'web', portada)).mtimeMs).toString(36)}`;
    const suya = abrirJuego(DATOS, id), rutas = [];
    oyentes.set(id, new Set());
    if (existsSync(join(JUEGOS, id, 'servidor.js'))) {
      const m = await import(pathToFileURL(join(JUEGOS, id, 'servidor.js')).href);
      if (typeof m.default !== 'function') throw new Error('servidor.js tiene que exportar una función por defecto');
      await m.default({
        bd: suya, Fallo,
        /** nivel: 0 cualquiera, 1 con cuenta, 3 administrador. La función recibe ({ yo, d }, ...números de la ruta). */
        ruta(m2, p2, nivel, fn) {
          if (!['GET', 'POST'].includes(m2) || !/^\/[\w/:-]*$/.test(p2) || ![0, 1, 3].includes(nivel) || typeof fn !== 'function') throw new Error(`ruta mal declarada: ${m2} ${p2}`);
          rutas.push([m2, `/${id}${p2}`, nivel, (x, ...a) => fn({ yo: x.yo ? publico(x.yo) : null, d: x.d }, ...a)]);
        },
        usuario: n => { const u = bd.uno('SELECT * FROM usuarios WHERE id = ?', n); return u ? publico(u) : null; },
        usuarios: () => bd.todos('SELECT * FROM usuarios ORDER BY nombre').map(publico),
        /** Manda un aviso a quien tenga el juego abierto; con una lista de ids, solo a esos usuarios. */
        emitir(datos, a) { const t = `data: ${JSON.stringify(datos)}\n\n`; for (const c of oyentes.get(id)) if (!a || a.includes(c.yo.id)) try { c.res.write(t); } catch { c.res.end(); } },
        conectados: () => [...new Set([...oyentes.get(id)].map(c => c.yo.id))]
      });
    }
    // guardado ya hecho: lo de cada uno, lo de todos y un cajón común
    const lee = u => { const g = suya.uno('SELECT datos FROM _guardado WHERE usuario = ?', u); return g ? JSON.parse(g.datos) : null; };
    const pon = (u, d) => suya.haz('INSERT INTO _guardado VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET datos = excluded.datos, cambiado = excluded.cambiado', u, JSON.stringify(d ?? null), Date.now());
    rutas.push(['GET', `/${id}/guardado`, 1, x => ({ datos: lee(x.yo.id) })], ['POST', `/${id}/guardado`, 1, x => { pon(x.yo.id, x.d.datos); return {}; }],
      ['GET', `/${id}/guardado/todos`, 1, () => { const us = new Map(bd.todos('SELECT * FROM usuarios').map(u => [u.id, publico(u)])); return { todos: suya.todos('SELECT * FROM _guardado WHERE usuario > 0 ORDER BY cambiado DESC').filter(g => us.has(g.usuario)).map(g => ({ usuario: us.get(g.usuario), datos: JSON.parse(g.datos), cambiado: g.cambiado })) }; }],
      ['GET', `/${id}/comun`, 1, () => ({ datos: lee(0) })], ['POST', `/${id}/comun`, 1, x => { pon(0, x.d.datos); return {}; }]);
    for (const a of rutas) ruta(...a);
    anadidos.set(id, ficha);
  } catch (e) { oyentes.delete(id); console.error(`El juego «${id}» no se ha cargado: ${e.message}`); }
}
ruta('GET', '/juegos', 1, () => ({ juegos: [...anadidos.values()] }));
setInterval(() => { for (const s of oyentes.values()) for (const c of s) c.res.write(': sigo\n\n'); }, 20000).unref();

/* administración */
ruta('GET', '/admin', 3, () => ({
  usuarios: bd.todos('SELECT id, nombre, foto, admin, (SELECT COUNT(*) FROM jugadores j WHERE j.usuario = u.id) AS partidas FROM usuarios u ORDER BY nombre COLLATE NOCASE'),
  invitaciones: bd.todos('SELECT i.codigo, i.nota, i.usos, i.maximo, i.caduca, p.titulo FROM invitaciones i LEFT JOIN partidas p ON p.id = i.partida WHERE i.caduca > ? AND (i.maximo IS NULL OR i.usos < i.maximo) ORDER BY i.creada DESC', Date.now()),
  partidas: bd.todos("SELECT id, titulo FROM partidas WHERE estado != 'fin' ORDER BY creada DESC"),
  dudas: bd.todos("SELECT p.id, p.titulo, COUNT(*) AS n FROM canciones c JOIN partidas p ON p.id = c.partida WHERE c.estado = 'duda' AND p.estado = 'abierta' GROUP BY p.id")
}));
ruta('POST', '/admin/invitaciones', 3, x => ({ codigo: crearInvitacion(x.d.partida ? juego.partida(+x.d.partida).id : null, 1, x.d.nota ? texto(x.d.nota, 1, 40, 'Nota') : null) }));
ruta('POST', '/admin/invitaciones/:c/anular', 3, (x, c) => { bd.haz('DELETE FROM invitaciones WHERE codigo = ?', c); return {}; });
ruta('POST', '/admin/usuarios/:n/clave', 3, (x, u) => {
  if (!bd.uno('SELECT 1 FROM usuarios WHERE id = ?', u)) throw new Fallo(404, 'Ese usuario no existe.');
  const c = codigo();
  bd.haz('DELETE FROM recuperaciones WHERE usuario = ?', u);
  bd.haz('INSERT INTO recuperaciones VALUES (?, ?, ?)', huella(c), u, Date.now() + 2 * DIA);
  return { codigo: c };
});

/* ---------- archivos ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.gif': 'image/gif', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8' };
// La página lleva la huella de los archivos: Cloudflare los guarda 4 horas en el navegador
// y así cada cambio se ve al recargar.
// Cada zona tiene su página y su estilo: la raíz es el sitio (menú y cuentas) y cada juego, su carpeta.
const ZONAS = ['kofufu', 'pokemon'];
const zonaDe = via => [...ZONAS, ...anadidos.keys()].find(z => via === '/' + z || via.startsWith('/' + z + '/')) || '';
let cache = { sello: '', v: '', html: {} };
function version() {
  const de = (raiz, pre) => readdirSync(raiz, { recursive: true }).map(String).filter(f => /\.(js|css|html|json)$/.test(f)).sort().map(f => [pre + f, join(raiz, f)]);
  const fs = [...de(PUB, ''), ...[...anadidos.keys()].flatMap(id => de(join(JUEGOS, id, 'web'), id + '/'))];
  const sello = fs.map(([n, f]) => { const s = statSync(f); return n + s.mtimeMs + s.size; }).join();
  if (sello !== cache.sello) {
    const h = createHash('sha1'); for (const [, f] of fs) h.update(readFileSync(f));
    cache = { sello, v: h.digest('hex').slice(0, 8), html: {} };
  }
  return cache.v;
}
const rellenar = t => t.replaceAll('{{v}}', version()).replaceAll('{{sitio}}', SITIO);
function pagina(zona) { version(); return cache.html[zona] ??= rellenar(readFileSync(anadidos.has(zona) ? join(JUEGOS, zona, 'web', 'index.html') : join(PUB, zona, 'index.html'), 'utf8')); }
const CSP = "default-src 'self'; script-src 'self' https://www.youtube.com; frame-src https://www.youtube.com https://www.youtube-nocookie.com; img-src 'self' data: blob: https://i.ytimg.com https://raw.githubusercontent.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
function fin(res, estado, o = { error: 'No encontrado.' }) {
  if (res.headersSent) return res.end();
  res.writeHead(estado, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(o));
}
function archivo(req, res, via) {
  let f = null, cc = 'no-cache';
  if (/^\/fotos\/[\w-]+\.(jpg|png|webp)$/.test(via)) { f = join(DATOS, via); cc = 'private, max-age=31536000, immutable'; }
  else if (/^(\/[\w-]+)*\/[\w-]+\.(js|css|png|webmanifest|json)$/.test(via)) f = normalize(join(PUB, via));
  const suyo = via.match(/^\/([\w-]+)((?:\/[\w-]+)*\/[\w-]+\.(js|css|png|jpg|webp|gif|svg|json|mp3|ogg|wav|woff2|wasm|txt))$/);
  if (suyo && anadidos.has(suyo[1])) f = normalize(join(JUEGOS, suyo[1], 'web', suyo[2]));
  if (via === '/manifest.webmanifest') { res.writeHead(200, { 'Content-Type': MIME['.webmanifest'], 'Cache-Control': 'no-cache' }); return res.end(rellenar(readFileSync(f, 'utf8'))); }
  if (f && existsSync(f)) {
    res.writeHead(200, { 'Content-Type': MIME[extname(f)], 'Cache-Control': cc, 'Content-Length': statSync(f).size });
    return req.method === 'HEAD' ? res.end() : createReadStream(f).pipe(res);
  }
  if (extname(via) && via !== '/index.html') return fin(res, 404);
  res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-cache', 'Content-Security-Policy': CSP });
  res.end(req.method === 'HEAD' ? undefined : pagina(zonaDe(via)));
}

/* ---------- servidor ---------- */
const jugador = (id, yo) => yo.admin || bd.uno('SELECT 1 FROM jugadores WHERE partida = ? AND usuario = ?', id, yo.id);
const casa = new URL(URL_PUB).host;
function propia(req) { // las escrituras solo se aceptan desde la propia web
  if (req.headers['x-kofufu'] !== '1') return false;
  if (!req.headers.origin) return true;
  try { const h = new URL(req.headers.origin).host; return h === req.headers.host || h === casa; } catch { return false; }
}
function eventos(req, res, x, id) {
  if (!x.yo) return fin(res, 401, { error: 'Entra con tu cuenta.' });
  juego.partida(id);
  if (!jugador(id, x.yo)) return fin(res, 403, { error: 'No estás en esta partida.' });
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' });
  const c = { res, yo: x.yo, pantalla: !!x.yo.admin && req.url.endsWith('?pantalla') };
  if (!canales.has(id)) canales.set(id, new Set());
  canales.get(id).add(c);
  res.write('retry: 2000\n\n'); avisar(id);
  req.on('close', () => { const s = canales.get(id); s?.delete(c); if (s && !s.size) canales.delete(id); else avisar(id); });
}
const servidor = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Robots-Tag', 'noindex');
  try {
    let via; try { via = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return fin(res, 400, { error: 'Dirección no válida.' }); }
    if (!via.startsWith('/api/')) return ['GET', 'HEAD'].includes(req.method) ? archivo(req, res, via) : fin(res, 405);
    const x = { req, res, yo: quien(req), ip: req.headers['cf-connecting-ip'] || req.socket.remoteAddress, seguro: URL_PUB.startsWith('https:') };
    const ev = via.match(/^\/api\/partidas\/(\d+)\/eventos$/);
    if (ev && req.method === 'GET') return eventos(req, res, x, +ev[1]);
    const evj = via.match(/^\/api\/([\w-]+)\/eventos$/);
    if (evj && req.method === 'GET' && oyentes.has(evj[1])) { // el canal de avisos de un juego añadido
      if (!x.yo) return fin(res, 401, { error: 'Entra con tu cuenta.' });
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' });
      const c = { res, yo: x.yo }, s = oyentes.get(evj[1]); s.add(c); res.write('retry: 2000\n\n');
      return req.on('close', () => s.delete(c));
    }
    let r, ok; for (const c of R) if (c.m === req.method && (ok = via.match(c.re))) { r = c; break; }
    if (!r) return fin(res, 404);
    const args = ok.slice(1).map(a => r.letras ? a : +a);
    if (req.method !== 'GET' && !propia(req)) throw new Fallo(403, 'Petición no permitida.');
    if (r.nivel >= 1 && !x.yo) throw new Fallo(401, 'Entra con tu cuenta.');
    if (r.nivel === 2 && !jugador(args[0], x.yo)) throw new Fallo(403, 'No estás en esta partida.');
    if (r.nivel === 3 && !x.yo.admin) throw new Fallo(403, 'Esto solo lo puede hacer el administrador.');
    if (req.method === 'POST') {
      if (r.imagen) x.b = await cuerpo(req, 3e6);
      else {
        const b = await cuerpo(req, 2e4);
        try { x.d = b.length ? JSON.parse(b) : {}; } catch { throw new Fallo(400, 'Petición mal formada.'); }
        if (!x.d || typeof x.d !== 'object') throw new Fallo(400, 'Petición mal formada.');
      }
    }
    fin(res, 200, await r.f(x, ...args));
  } catch (e) {
    if (e instanceof Fallo) return fin(res, e.estado, { error: e.message, ...e.extra });
    console.error(new Date().toISOString(), req.method, req.url.split('?')[0], e);
    fin(res, 500, { error: 'Algo ha fallado en el servidor. Prueba otra vez.' });
  }
});
servidor.listen(PUERTO, ESCUCHA, () => console.log(`${SITIO} en el puerto ${PUERTO}${anadidos.size ? ', con ' + [...anadidos.keys()].join(', ') : ''}`));
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { for (const c of canales.values()) for (const k of c) k.res.end(); for (const c of oyentes.values()) for (const k of c) k.res.end(); servidor.close(); bd.cerrar(); process.exit(0); });
