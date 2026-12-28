/* Kofutopia: partidas por turnos. El servidor guarda el estado, aplica las reglas y mueve a las máquinas. */
import { generateKeyPairSync, createPrivateKey, sign } from 'node:crypto';
import { crear, aplicar, vista, Regla, TRIBUS, MAPAS, VERSION } from './web/reglas.js';
import { turnoBot } from './bot.js';

const MODOS = { puntos: [30, 45, 60], conquista: [80], maravilla: [70] };
const b64 = b => Buffer.from(b).toString('base64url');

export default function ({ ruta, bd, emitir, conectados, Fallo }) {
  bd.crear(`CREATE TABLE IF NOT EXISTS partidas (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL, estado TEXT NOT NULL, creador INTEGER NOT NULL, creada INTEGER NOT NULL, cambiada INTEGER NOT NULL, datos TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS avisos (extremo TEXT PRIMARY KEY, usuario INTEGER NOT NULL, creada INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS ajustes (clave TEXT PRIMARY KEY, valor TEXT NOT NULL);`);

  /* ---------- avisos al móvil cuando te toca (Web Push sin contenido: la página pregunta luego qué pasa) ---------- */
  let llaves = bd.uno("SELECT valor FROM ajustes WHERE clave = 'vapid'");
  if (!llaves) {
    const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    bd.haz("INSERT INTO ajustes VALUES ('vapid', ?)", JSON.stringify(privateKey.export({ format: 'jwk' })));
    llaves = bd.uno("SELECT valor FROM ajustes WHERE clave = 'vapid'");
  }
  const jwk = JSON.parse(llaves.valor), privada = createPrivateKey({ key: jwk, format: 'jwk' });
  const publica = b64(Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, 'base64url'), Buffer.from(jwk.y, 'base64url')]));
  const SERVICIOS = /(^|\.)(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
  const extremoBueno = e => { try { const u = new URL(e); return u.protocol === 'https:' && SERVICIOS.test(u.hostname) && e.length < 1000; } catch { return false; } };
  async function avisar(usuario) {
    for (const { extremo } of bd.todos('SELECT extremo FROM avisos WHERE usuario = ?', usuario)) {
      try {
        const cab = b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' })) + '.' + b64(JSON.stringify({ aud: new URL(extremo).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: process.env.URL_PUBLICA || 'https://localhost' }));
        const firma = b64(sign('sha256', Buffer.from(cab), { key: privada, dsaEncoding: 'ieee-p1363' }));
        const r = await fetch(extremo, { method: 'POST', headers: { TTL: '86400', Urgency: 'high', Authorization: `vapid t=${cab}.${firma}, k=${publica}` }, signal: AbortSignal.timeout(8000), redirect: 'error' });
        if (r.status === 404 || r.status === 410) bd.haz('DELETE FROM avisos WHERE extremo = ?', extremo);
      } catch { /* sin red o servicio caído: ya le llegará el siguiente */ }
    }
  }
  ruta('GET', '/aviso/clave', 1, ({ yo }) => ({ clave: publica, activos: bd.todos('SELECT extremo FROM avisos WHERE usuario = ?', yo.id).map(a => a.extremo) }));
  ruta('POST', '/aviso/alta', 1, ({ yo, d }) => {
    if (typeof d.extremo !== 'string' || !extremoBueno(d.extremo)) throw new Fallo(400, 'Este navegador no sirve para los avisos.');
    bd.haz('INSERT INTO avisos VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET usuario = excluded.usuario', d.extremo, yo.id, Date.now());
    const mios = bd.todos('SELECT extremo FROM avisos WHERE usuario = ? ORDER BY creada DESC', yo.id);
    for (const a of mios.slice(8)) bd.haz('DELETE FROM avisos WHERE extremo = ?', a.extremo);
    return {};
  });
  ruta('POST', '/aviso/baja', 1, ({ yo, d }) => { bd.haz('DELETE FROM avisos WHERE extremo = ? AND usuario = ?', String(d.extremo || ''), yo.id); return {}; });

  /* ---------- partidas ---------- */
  // las partidas empezadas con reglas anteriores no se pueden seguir: se quitan
  for (const p of bd.todos("SELECT id, datos FROM partidas WHERE estado != 'sala'")) if (JSON.parse(p.datos).v !== VERSION) bd.haz('DELETE FROM partidas WHERE id = ?', p.id);
  const limpio = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
  const dame = id => {
    const p = bd.uno('SELECT * FROM partidas WHERE id = ?', id);
    if (!p) throw new Fallo(404, 'Esa partida no existe.');
    return { ...p, datos: JSON.parse(p.datos) };
  };
  const guarda = (p, avisa = true) => {
    bd.haz('UPDATE partidas SET estado = ?, datos = ?, cambiada = ? WHERE id = ?', p.estado, JSON.stringify(p.datos), Date.now(), p.id);
    if (avisa) emitir({ p: p.id });
  };
  const leToca = p => { const j = p.estado === 'curso' ? p.datos.jugadores[p.datos.turno] : null; return j && !j.bot ? j.u : null; };
  /** Mueve a las máquinas hasta que le toque a una persona, y la avisa si no está mirando. */
  /** mira: jugador que acaba de jugar; se le guarda lo que ve tras el turno de cada máquina, para enseñárselo. */
  function seguir(p, antes, mira = -1) {
    const s = p.datos, pasos = [];
    for (let i = 0; i < 4000 && !s.fin && s.jugadores[s.turno].bot; i++) { const b = s.turno; turnoBot(s, b); if (mira >= 0 && pasos.length < 8) pasos.push({ j: b, v: vista(s, mira) }); }
    if (s.fin) p.estado = 'fin';
    guarda(p);
    const ahora = leToca(p);
    if (ahora && ahora !== antes && !conectados().includes(ahora)) avisar(ahora);
    return pasos;
  }
  const resumen = (p, yo) => {
    const d = p.datos, sala = p.estado === 'sala', js = sala ? d.plazas : d.jugadores;
    return {
      id: p.id, nombre: p.nombre, estado: p.estado, creador: p.creador, cambiada: p.cambiada, modo: d.modo, limite: d.limite, mapa: sala ? d.mapa : d.tipo,
      jugadores: js.map(j => ({ u: j.u, nombre: j.nombre, tribu: j.tribu, bot: j.bot ? 1 : 0, vivo: sala ? 1 : j.vivo })),
      dentro: js.some(j => j.u === yo.id && !j.bot), toca: leToca(p) === yo.id,
      ronda: sala ? 0 : d.ronda, turnoDe: sala || d.fin ? null : d.jugadores[d.turno].nombre, ganador: d.fin ? d.jugadores[d.fin.ganador].nombre : null
    };
  };

  ruta('GET', '/partidas', 1, ({ yo }) => {
    const todas = bd.todos("SELECT * FROM partidas ORDER BY cambiada DESC LIMIT 200").map(p => ({ ...p, datos: JSON.parse(p.datos) }));
    let fin = 0;
    return { partidas: todas.filter(p => p.estado !== 'fin' || fin++ < 8).map(p => resumen(p, yo)) };
  });

  ruta('POST', '/partidas', 1, ({ yo, d }) => {
    const modo = MODOS[d.modo] ? d.modo : 'puntos', limite = MODOS[modo].includes(d.limite) ? d.limite : MODOS[modo].at(-2) ?? MODOS[modo][0];
    if (!TRIBUS[d.tribu]) throw new Fallo(400, 'Elige una tribu.');
    if (bd.uno("SELECT COUNT(*) AS n FROM partidas WHERE creador = ? AND estado != 'fin'", yo.id).n >= 6) throw new Fallo(400, 'Ya tienes muchas partidas abiertas. Termina o borra alguna.');
    const datos = { modo, limite, tam: [-1, 0, 1].includes(d.tam) ? d.tam : 0, mapa: MAPAS[d.mapa] ? d.mapa : 'continente', plazas: [{ u: yo.id, nombre: yo.nombre, tribu: d.tribu, bot: 0 }] };
    const r = bd.haz('INSERT INTO partidas (nombre, estado, creador, creada, cambiada, datos) VALUES (?, ?, ?, ?, ?, ?)', limpio(d.nombre, 40) || `Partida de ${yo.nombre}`, 'sala', yo.id, Date.now(), Date.now(), JSON.stringify(datos));
    emitir({ p: Number(r.lastInsertRowid) });
    return { id: Number(r.lastInsertRowid) };
  });

  ruta('GET', '/partida/:n', 1, ({ yo }, id) => {
    const p = dame(id), base = { id: p.id, nombre: p.nombre, estado: p.estado, creador: p.creador };
    if (p.estado === 'sala') return { ...base, sala: p.datos };
    return { ...base, v: vista(p.datos, p.datos.jugadores.findIndex(j => j.u === yo.id && !j.bot)) };
  });

  const enSala = id => { const p = dame(id); if (p.estado !== 'sala') throw new Fallo(400, 'La partida ya ha empezado.'); return p; };
  const libre = (p, tribu, salvo) => { if (!TRIBUS[tribu]) throw new Fallo(400, 'Elige una tribu.'); if (p.datos.plazas.some(j => j.tribu === tribu && j !== salvo)) throw new Fallo(400, 'Esa tribu ya está cogida.'); };
  const soloCreador = (p, yo) => { if (p.creador !== yo.id && !yo.admin) throw new Fallo(403, 'Eso solo puede hacerlo quien creó la partida.'); };

  ruta('POST', '/partida/:n/unirse', 1, ({ yo, d }, id) => {
    const p = enSala(id), mia = p.datos.plazas.find(j => j.u === yo.id);
    libre(p, d.tribu, mia);
    if (mia) mia.tribu = d.tribu;
    else { if (p.datos.plazas.length >= 8) throw new Fallo(400, 'La partida está llena.'); p.datos.plazas.push({ u: yo.id, nombre: yo.nombre, tribu: d.tribu, bot: 0 }); }
    guarda(p); return {};
  });
  ruta('POST', '/partida/:n/salir', 1, ({ yo }, id) => {
    const p = enSala(id);
    if (p.creador === yo.id) throw new Fallo(400, 'Es tu partida: si no la quieres, bórrala.');
    p.datos.plazas = p.datos.plazas.filter(j => j.u !== yo.id);
    guarda(p); return {};
  });
  ruta('POST', '/partida/:n/bot', 1, ({ yo }, id) => {
    const p = enSala(id); soloCreador(p, yo);
    const t = Object.keys(TRIBUS).find(q => !p.datos.plazas.some(j => j.tribu === q));
    if (!t || p.datos.plazas.length >= 8) throw new Fallo(400, 'La partida está llena.');
    p.datos.plazas.push({ u: null, nombre: 'Máquina ' + TRIBUS[t].nombre, tribu: t, bot: 1 });
    guarda(p); return {};
  });
  ruta('POST', '/partida/:n/quitar', 1, ({ yo, d }, id) => {
    const p = enSala(id); soloCreador(p, yo);
    const j = p.datos.plazas[d.i];
    if (!j || j.u === p.creador) throw new Fallo(400, 'A ese no se le puede quitar.');
    p.datos.plazas.splice(d.i, 1);
    guarda(p); return {};
  });
  ruta('POST', '/partida/:n/empezar', 1, ({ yo }, id) => {
    const p = enSala(id); soloCreador(p, yo);
    if (p.datos.plazas.length < 2) throw new Fallo(400, 'Hace falta al menos otro jugador o una máquina.');
    try { p.datos = crear({ modo: p.datos.modo, limite: p.datos.limite, tam: p.datos.tam, mapa: p.datos.mapa, semilla: (Date.now() ^ (p.id * 2654435761)) | 0 }, p.datos.plazas); }
    catch (e) { throw new Fallo(500, e.message); }
    p.estado = 'curso';
    seguir(p, yo.id); return {};
  });

  ruta('POST', '/partida/:n/accion', 1, ({ yo, d }, id) => {
    const p = dame(id);
    if (p.estado !== 'curso') throw new Fallo(400, p.estado === 'fin' ? 'La partida ha terminado.' : 'La partida no ha empezado.');
    const s = p.datos, j = s.jugadores.findIndex(q => q.u === yo.id && !q.bot);
    if (j < 0) throw new Fallo(403, 'No juegas en esta partida.');
    try { aplicar(s, j, d.a); } catch (e) { if (e instanceof Regla) throw new Fallo(400, e.message); throw e; }
    let pasos = [];
    if (s.fin || s.turno !== j) pasos = seguir(p, yo.id, j); else guarda(p);
    return { v: vista(s, j), pasos };
  });

  /** Dejar la partida (o relevar a quien no aparece): su tribu pasa a llevarla la máquina. */
  function relevar(p, j) {
    const s = p.datos, antes = leToca(p);
    s.jugadores[j].bot = 1; s.jugadores[j].nombre += ' (máquina)';
    if (!s.jugadores.some(q => !q.bot && q.vivo)) { p.estado = 'fin'; s.fin = { motivo: 'abandono', ganador: [...s.jugadores.keys()].sort((a, b) => s.jugadores[b].puntos - s.jugadores[a].puntos)[0], orden: [...s.jugadores.keys()].sort((a, b) => s.jugadores[b].puntos - s.jugadores[a].puntos) }; return guarda(p); }
    seguir(p, antes);
  }
  ruta('POST', '/partida/:n/dejar', 1, ({ yo }, id) => {
    const p = dame(id), j = p.estado === 'curso' ? p.datos.jugadores.findIndex(q => q.u === yo.id && !q.bot) : -1;
    if (j < 0) throw new Fallo(400, 'No estás jugando esta partida.');
    relevar(p, j); return {};
  });
  ruta('POST', '/partida/:n/relevar', 1, ({ yo, d }, id) => {
    const p = dame(id); soloCreador(p, yo);
    if (p.estado !== 'curso' || !p.datos.jugadores[d.j] || p.datos.jugadores[d.j].bot) throw new Fallo(400, 'A ese no se le puede relevar.');
    relevar(p, d.j); return {};
  });
  ruta('POST', '/partida/:n/borrar', 1, ({ yo }, id) => {
    const p = dame(id); soloCreador(p, yo);
    bd.haz('DELETE FROM partidas WHERE id = ?', p.id);
    emitir({ p: p.id }); return {};
  });
}
