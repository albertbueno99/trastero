// Reglas de una partida. Todo lo secreto se filtra aquí: quién puso cada canción,
// qué canciones faltan por salir y hacia dónde va una votación abierta.
import { randomInt } from 'node:crypto';
import { sortear, emparejar, tamano, nombreRonda, barajar } from './torneo.js';

export class Fallo extends Error { constructor(estado, texto, extra) { super(texto); this.estado = estado; this.extra = extra; } }

export function crearJuego(bd, avisar) {
  const ahora = () => Date.now();
  const relojes = new Map();
  const partida = id => { const p = bd.uno('SELECT * FROM partidas WHERE id = ?', id); if (!p) throw new Fallo(404, 'Esta partida no existe.'); return p; };
  const totalRondas = id => bd.uno('SELECT MAX(ronda) + 1 AS n FROM cruces WHERE partida = ?', id).n || 0;
  const activos = id => bd.todos('SELECT usuario FROM jugadores WHERE partida = ? AND activo = 1', id).map(x => x.usuario);

  function empezar(id) {
    bd.junto(() => {
      const p = partida(id); if (p.estado !== 'abierta') throw new Fallo(409, 'La partida ya ha empezado.');
      if (bd.uno("SELECT COUNT(*) AS n FROM canciones WHERE partida = ? AND estado = 'duda'", id).n) throw new Fallo(409, 'Quedan canciones con dudas. Resuélvelas antes de empezar.');
      const cs = bd.todos("SELECT id, usuario, origen FROM canciones WHERE partida = ? AND estado = 'ok' AND bolsa = 0", id);
      if (cs.length < 2) throw new Fallo(409, 'Hacen falta al menos 2 canciones para empezar, sin contar la bolsa.');
      // los huecos del cuadro se llenan con canciones de la bolsa, al azar; las demás se quedan fuera
      const reserva = barajar(bd.todos("SELECT id, usuario, origen FROM canciones WHERE partida = ? AND estado = 'ok' AND bolsa = 1", id)).slice(0, tamano(cs.length) - cs.length);
      for (const c of reserva) { bd.haz('UPDATE canciones SET bolsa = 2 WHERE id = ?', c.id); cs.push(c); }
      const primera = sortear(cs), rondas = Math.log2(tamano(cs.length));
      for (let r = 0; r < rondas; r++) for (let k = 0; k < 2 ** (rondas - r - 1); k++) {
        const [a, b] = r === 0 ? primera[k] : [null, null];
        bd.haz('INSERT INTO cruces (partida, ronda, pos, a, b, gana, directa) VALUES (?, ?, ?, ?, ?, ?, ?)', id, r, k, a, b, r === 0 && b === null ? a : null, r === 0 && b === null ? 1 : 0);
      }
      bd.haz("UPDATE partidas SET estado = 'juego' WHERE id = ?", id);
      abrirSiguiente(id);
    });
    avisar(id);
  }
  const pendiente = id => bd.uno('SELECT * FROM cruces WHERE partida = ? AND gana IS NULL ORDER BY ronda, pos LIMIT 1', id);
  /** Al acabar una ronda, la siguiente se sortea de nuevo entre las que han pasado (las directas también). */
  function sortearRonda(id, ronda) {
    if (bd.uno('SELECT 1 FROM cruces WHERE partida = ? AND ronda = ? AND gana IS NULL', id, ronda)) return;
    const sig = bd.todos('SELECT id, gana FROM cruces WHERE partida = ? AND ronda = ? ORDER BY pos', id, ronda + 1);
    if (!sig.length || sig.some(c => c.gana)) return;
    const pasan = bd.todos('SELECT x.id, x.usuario, x.origen FROM cruces c JOIN canciones x ON x.id = c.gana WHERE c.partida = ? AND c.ronda = ?', id, ronda);
    emparejar(pasan).forEach(([a, b], i) => bd.haz('UPDATE cruces SET a = ?, b = ? WHERE id = ?', a, b, sig[i].id));
  }
  function abrirSiguiente(id) {
    const c = pendiente(id);
    bd.haz('UPDATE canciones SET sonada = 1 WHERE id IN (?, ?)', c.a, c.b);
    bd.haz("UPDATE partidas SET fase = 'votando', cruce = ?, jugada = ? WHERE id = ?", c.id, ahora(), id);
  }
  // Solo se puede apostar en cruces cuyas dos canciones ya han sonado: si no, sería spoiler.
  const apostables = (id, ronda) => bd.todos('SELECT c.* FROM cruces c JOIN canciones x ON x.id = c.a JOIN canciones y ON y.id = c.b WHERE c.partida = ? AND c.ronda = ? AND x.sonada = 1 AND y.sonada = 1 ORDER BY c.pos', id, ronda);

  function siguiente(id) {
    bd.junto(() => {
      const p = partida(id);
      if (p.estado !== 'juego' || !['resultado', 'porra'].includes(p.fase)) throw new Fallo(409, 'Todavía no toca pasar al siguiente cruce.');
      const ult = bd.uno('SELECT ronda FROM cruces WHERE id = ?', p.cruce);
      if (p.fase === 'resultado') sortearRonda(id, ult.ronda);
      const c = pendiente(id);
      if (!c) { bd.haz("UPDATE partidas SET estado = 'fin', fase = NULL, cruce = NULL WHERE id = ?", id); return; }
      if (p.fase === 'resultado' && c.ronda > ult.ronda && apostables(id, c.ronda).length) bd.haz("UPDATE partidas SET fase = 'porra' WHERE id = ?", id);
      else abrirSiguiente(id);
    });
    avisar(id);
  }

  function votar(id, usuario, cruce, lado) {
    const p = partida(id);
    if (p.fase !== 'votando' || p.cruce !== cruce) throw new Fallo(409, 'Esta votación ya se ha cerrado.');
    bd.haz('UPDATE jugadores SET activo = 1 WHERE partida = ? AND usuario = ?', id, usuario);
    bd.haz('INSERT INTO votos VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET lado = excluded.lado', cruce, usuario, lado);
    if (!comprobar(id)) avisar(id);
  }
  /** El voto doble: uno por jugador y partida. Se gasta en el cruce abierto, antes o después de votar, y no se puede retirar. */
  function doblar(id, usuario, cruce) {
    bd.junto(() => {
      const p = partida(id);
      if (p.fase !== 'votando' || p.cruce !== cruce) throw new Fallo(409, 'Esta votación ya se ha cerrado.');
      if (!bd.uno('SELECT 1 FROM jugadores WHERE partida = ? AND usuario = ?', id, usuario)) throw new Fallo(403, 'No estás en esta partida.');
      if (bd.uno('SELECT 1 FROM dobles WHERE partida = ? AND usuario = ?', id, usuario)) throw new Fallo(409, 'Ya has gastado tu voto doble en esta partida.');
      bd.haz('INSERT INTO dobles VALUES (?, ?, ?)', id, usuario, cruce);
    });
    avisar(id);
  }
  /** Cierra la votación si ya no falta nadie. */
  function comprobar(id) {
    const p = partida(id); if (p.fase !== 'votando') return false;
    const act = activos(id), han = new Set(bd.todos('SELECT usuario FROM votos WHERE cruce = ?', p.cruce).map(v => v.usuario));
    if (!han.size || !act.every(u => han.has(u))) return false;
    cerrar(id); return true;
  }
  function cerrar(id) {
    bd.junto(() => {
      const p = partida(id); if (p.fase !== 'votando') throw new Fallo(409, 'No hay ninguna votación abierta.');
      const c = bd.uno('SELECT * FROM cruces WHERE id = ?', p.cruce);
      // quien dobló y al final no votó recupera su voto doble
      bd.haz('DELETE FROM dobles WHERE cruce = ? AND usuario NOT IN (SELECT usuario FROM votos WHERE cruce = ?)', c.id, c.id);
      const v = bd.todos('SELECT v.lado, EXISTS (SELECT 1 FROM dobles d WHERE d.cruce = v.cruce AND d.usuario = v.usuario) AS doble FROM votos v WHERE v.cruce = ?', c.id);
      const peso = k => v.reduce((n, x) => n + (x.lado === k ? 1 + x.doble : 0), 0), a = peso('a'), b = peso('b');
      const lado = a === b ? (randomInt(2) ? 'a' : 'b') : a > b ? 'a' : 'b';
      bd.haz('UPDATE cruces SET gana = ?, moneda = ? WHERE id = ?', c[lado], a === b ? randomInt(1, 1e9) : null, c.id);
      bd.haz("UPDATE partidas SET fase = 'revelando' WHERE id = ?", id);
    });
    avisar(id); vigilar(id);
  }
  // Los móviles no saben el resultado hasta que la pantalla compartida termina de contarlo.
  function vigilar(id, ms = 30000) { clearTimeout(relojes.get(id)); relojes.set(id, setTimeout(() => { try { revelado(id); } catch {} }, ms)); relojes.get(id).unref?.(); }
  function revelado(id) {
    clearTimeout(relojes.get(id)); relojes.delete(id);
    if (bd.haz("UPDATE partidas SET fase = 'resultado' WHERE id = ? AND fase = 'revelando'", id).changes) avisar(id);
  }
  function repetir(id) {
    bd.junto(() => {
      const p = partida(id); if (p.fase !== 'resultado') throw new Fallo(409, 'Solo se puede repetir la votación que acaba de terminar.');
      const c = bd.uno('SELECT * FROM cruces WHERE id = ?', p.cruce);
      bd.haz('UPDATE cruces SET gana = NULL, moneda = NULL WHERE id = ?', c.id);
      bd.haz('DELETE FROM votos WHERE cruce = ?', c.id);
      bd.haz('DELETE FROM dobles WHERE cruce = ?', c.id); // al repetir, los votos dobles de este cruce se devuelven
      bd.haz("UPDATE partidas SET fase = 'votando' WHERE id = ?", id);
    });
    avisar(id);
  }
  function apostar(id, usuario, cruce, lado) {
    const p = partida(id); if (p.fase !== 'porra') throw new Fallo(409, 'La porra de esta ronda ya se ha cerrado.');
    const c = pendiente(id); if (!apostables(id, c.ronda).some(x => x.id === cruce)) throw new Fallo(400, 'En ese cruce no se puede apostar.');
    bd.haz('UPDATE jugadores SET activo = 1 WHERE partida = ? AND usuario = ?', id, usuario);
    bd.haz('INSERT INTO porras VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET lado = excluded.lado', cruce, usuario, lado);
    avisar(id);
  }

  /** Lo que puede ver este usuario, ni más ni menos. */
  function ver(id, yo, conectados) {
    const p = partida(id), esAdmin = !!yo.admin, act = p.cruce;
    const cs = new Map(bd.todos('SELECT * FROM canciones WHERE partida = ?', id).map(c => [c.id, c]));
    const cr = bd.todos('SELECT * FROM cruces WHERE partida = ? ORDER BY ronda, pos', id), rondas = cr.length ? cr.at(-1).ronda + 1 : 0;
    const votos = bd.todos('SELECT v.* FROM votos v JOIN cruces c ON c.id = v.cruce WHERE c.partida = ?', id);
    const dobles = bd.todos('SELECT usuario, cruce FROM dobles WHERE partida = ?', id), doblo = (c, u) => dobles.some(d => d.cruce === c && d.usuario === u);
    const oculto = c => c.id === act && (p.fase === 'votando' || p.fase === 'revelando'); // resultado aún no público
    const eliminadas = new Set(), porCruce = new Map();
    for (const v of votos) (porCruce.get(v.cruce) || porCruce.set(v.cruce, []).get(v.cruce)).push(v);
    for (const c of cr) if (c.gana && c.b && !c.directa && !oculto(c)) eliminadas.add(c.gana === c.a ? c.b : c.a);
    const campeona = p.estado === 'fin' ? cr.at(-1).gana : null; if (campeona) eliminadas.add(campeona);
    const canciones = {};
    for (const c of cs.values()) if (c.sonada) canciones[c.id] = { id: c.id, video: c.video, titulo: c.titulo, origen: c.origen, tapar: !!c.tapar, ...(eliminadas.has(c.id) ? { de: c.usuario } : {}) };
    const slot = (c, k) => { const x = c[k]; if (c.directa && k === 'b') return { t: 'directa' }; if (!x) return { t: 'espera' }; return cs.get(x).sonada ? { t: 'cancion', c: x } : { t: 'oculta' }; };
    const recuento = c => { const v = porCruce.get(c.id) || [], l = k => v.filter(x => x.lado === k).map(x => x.usuario); const a = l('a'), b = l('b'), d = [...a, ...b].filter(u => doblo(c.id, u)), n = x => x.length + x.filter(u => d.includes(u)).length; return { gana: c.gana === c.a ? 'a' : 'b', moneda: c.moneda, votos: { a, b }, dobles: d, n: { a: n(a), b: n(b) } }; };
    const cruces = cr.map(c => {
      // la ronda siguiente no se sortea hasta que acaba esta: sus huecos no chivan nada
      return { id: c.id, ronda: c.ronda, pos: c.pos, a: slot(c, 'a'), b: slot(c, 'b'), ...(c.directa ? { directa: true } : {}), ...(c.gana && !c.directa && !oculto(c) ? recuento(c) : {}) };
    });
    const ronda = c => ({ ronda: c.ronda, nombre: nombreRonda(c.ronda, rondas), num: cr.filter(x => x.ronda === c.ronda && !x.directa && x.pos <= c.pos).length, de: cr.filter(x => x.ronda === c.ronda && !x.directa).length });

    let actual = null, porra = null;
    const cAct = cr.find(c => c.id === act), han = new Set((porCruce.get(act) || []).map(v => v.usuario));
    if (p.estado === 'juego' && cAct && p.fase !== 'porra') {
      actual = { id: act, a: cAct.a, b: cAct.b, ...ronda(cAct), miVoto: (porCruce.get(act) || []).find(v => v.usuario === yo.id)?.lado || null,
        // de los votos dobles en juego solo se sabe cuántos hay; quién y a qué canción, cuando se cuente
        dobles: dobles.filter(d => d.cruce === act).length, miDoble: doblo(act, yo.id) ? 'aqui' : dobles.some(d => d.usuario === yo.id) ? 'gastado' : 'libre' };
      if (p.fase === 'resultado' || (p.fase === 'revelando' && esAdmin)) actual.resultado = recuento(cAct);
      if (p.fase === 'resultado') actual.ultimo = !cr.some(c => !c.gana);
    }
    const apuestas = bd.todos('SELECT q.* FROM porras q JOIN cruces c ON c.id = q.cruce WHERE c.partida = ?', id), puntos = new Map();
    for (const q of apuestas) { const c = cr.find(x => x.id === q.cruce); if (c.gana && !oculto(c) && c[q.lado] === c.gana) puntos.set(q.usuario, (puntos.get(q.usuario) || 0) + 2 ** (c.ronda - 1)); }
    let aposta = [];
    if (p.fase === 'porra') {
      const c = cr.find(x => !x.gana); aposta = apostables(id, c.ronda);
      porra = { ...ronda(c), cruces: aposta.map(x => ({ id: x.id, a: x.a, b: x.b, mia: apuestas.find(q => q.cruce === x.id && q.usuario === yo.id)?.lado || null })) };
    }
    if (actual) actual.miPorra = apuestas.find(q => q.cruce === act && q.usuario === yo.id)?.lado || null;
    if (actual?.resultado && p.fase === 'resultado') actual.porra = { a: apuestas.filter(q => q.cruce === act && q.lado === 'a').map(q => q.usuario), b: apuestas.filter(q => q.cruce === act && q.lado === 'b').map(q => q.usuario) };

    const buenas = [...cs.values()].filter(c => c.estado === 'ok' && c.bolsa !== 1), abierta = p.estado === 'abierta';
    const enBolsa = [...cs.values()].filter(c => c.estado === 'ok' && c.bolsa === 1);
    const jugadores = bd.todos('SELECT u.id, u.nombre, u.foto, j.activo, j.listo FROM jugadores j JOIN usuarios u ON u.id = j.usuario WHERE j.partida = ? ORDER BY u.nombre COLLATE NOCASE', id).map(j => ({
      id: j.id, nombre: j.nombre, foto: j.foto, activo: !!j.activo, listo: !!j.listo, conectado: conectados.has(j.id),
      puestas: [...cs.values()].filter(c => c.usuario === j.id && c.estado !== 'repetida' && c.bolsa !== 1).length, enBolsa: [...cs.values()].filter(c => c.usuario === j.id && c.estado !== 'repetida' && c.bolsa === 1).length, votado: han.has(j.id), puntos: puntos.get(j.id) || 0,
      apostado: aposta.length > 0 && aposta.every(x => apuestas.some(q => q.cruce === x.id && q.usuario === j.id))
    }));
    const n = buenas.length, huecos = n > 1 ? tamano(n) - n : 0, entran = abierta ? Math.min(huecos, enBolsa.length) : buenas.filter(c => c.bolsa === 2).length, jugados = cr.filter(c => c.gana && !c.directa && !oculto(c)).length;
    return {
      id: p.id, titulo: p.titulo, etiqueta: p.etiqueta, portada: p.portada, estado: p.estado, fase: p.fase, jugadores, canciones, cruces, actual, porra, campeona, rondas,
      nombres: Array.from({ length: rondas }, (_, r) => nombreRonda(r, rondas)), hayPorra: apuestas.length > 0,
      total: n, tam: n > 1 ? tamano(n) : 0, directas: abierta ? huecos - entran : huecos, bolsa: enBolsa.length, entran, jugados, porJugar: Math.max(0, n + (abierta ? entran : 0) - 1),
      mias: [...cs.values()].filter(c => c.usuario === yo.id).map(c => ({ id: c.id, video: c.video, titulo: c.titulo, origen: c.origen, tapar: !!c.tapar, estado: c.estado, bolsa: c.bolsa })),
      ...(esAdmin ? { dudas: [...cs.values()].filter(c => c.estado === 'duda').map(c => { const o = cs.get(c.duda), f = x => x && { id: x.id, video: x.video, titulo: x.titulo, origen: x.origen, yt: x.yt, duracion: x.duracion }; return { nueva: f(c), otra: f(o) }; }) } : {})
    };
  }
  for (const p of bd.todos("SELECT id FROM partidas WHERE fase = 'revelando'")) vigilar(p.id, 5000);
  return { partida, empezar, siguiente, votar, doblar, comprobar, cerrar, revelado, repetir, apostar, ver, vigilar, totalRondas };
}
