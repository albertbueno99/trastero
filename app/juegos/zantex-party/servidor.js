/* Zantex Party, concurso de preguntas con una sola sala. Las reglas y la respuesta secreta viven aquí;
   la página solo pinta lo que le toca ver a cada uno. La partida se guarda en cada cambio,
   así que sobrevive a un reinicio del servidor. */
import { abrirConcursos, imagenesDe, llena } from './concursos.js';

// los mismos emotes que Kofufu: los dibuja /kofufu/emotes.js
const EMOTES = { propios: ['corazones', 'tiro', 'llorar', 'risa', 'fuego', 'fiesta'], contra: ['disparo', 'tomate', 'bofetada', 'bomba', 'beso', 'corona'] };
const ESPERA_EMOTE = 1500, MAX_AJUSTE = 100000;

export default function ({ ruta, bd, emitir, conectados, usuario, Fallo }) {
  // fase: eleccion → tablero → leyendo → abierta ⇄ turno → resuelta → tablero
  const nueva = () => ({ presentador: null, concurso: null, puntos: new Map(), hechas: new Set(), fase: 'eleccion', pista: null, turno: null, fallado: new Set(), acierto: null, historial: [] });
  bd.crear('CREATE TABLE IF NOT EXISTS sala (id INTEGER PRIMARY KEY, datos TEXT NOT NULL)');
  function recuperar() {
    try { const d = JSON.parse(bd.uno('SELECT datos FROM sala WHERE id = 1').datos); return { ...nueva(), ...d, puntos: new Map(d.puntos), hechas: new Set(d.hechas), fallado: new Set(d.fallado) }; } catch { return nueva(); }
  }
  let s = recuperar(), version = Date.now(); // la versión sirve para que la página descarte respuestas viejas

  // las casillas van numeradas por columnas: n = categoría × filas + fila
  const filas = () => s.concurso.categorias[0].casillas.length;
  const casilla = n => s.concurso.categorias[Math.floor(n / filas())]?.casillas[n % filas()];
  const terminado = () => s.fase === 'tablero' && s.concurso.categorias.every((c, i) => c.casillas.every((x, f) => !llena(x) || s.hechas.has(i * filas() + f)));

  const preparar = abrirConcursos({ ruta, bd, usuario, Fallo, enUso: () => s.concurso ? imagenesDe(s.concurso.categorias) : [], enPantalla: () => s.pista === null ? null : casilla(s.pista).imagen });

  const cambio = () => {
    version++;
    bd.haz('INSERT INTO sala VALUES (1, ?) ON CONFLICT DO UPDATE SET datos = excluded.datos', JSON.stringify({ ...s, puntos: [...s.puntos], hechas: [...s.hechas], fallado: [...s.fallado] }));
    emitir({ version }); return { ok: true };
  };
  const manda = yo => { if (s.presentador !== yo.id) throw new Fallo(403, 'Eso solo lo hace quien presenta.'); };
  const enFase = (...f) => { if (!f.includes(s.fase)) throw new Fallo(409, 'Ahora no toca eso.'); };
  const signo = n => (n < 0 ? '−' : '+') + Math.abs(n);
  /** Todo cambio de puntos pasa por aquí, para que se pueda deshacer. cambios: [[id, cuánto], ...] */
  function sumar(...cambios) {
    for (const [id, n] of cambios) s.puntos.set(id, s.puntos.get(id) + n);
    s.historial.push({ cambios, texto: cambios.map(([id, n]) => `${usuario(id)?.nombre || 'Alguien'} ${signo(n)}`).join(', ') });
    if (s.historial.length > 30) s.historial.shift();
  }

  ruta('GET', '/estado', 1, ({ yo }) => {
    const con = conectados(), k = s.concurso, x = s.pista === null ? null : casilla(s.pista), presento = yo.id === s.presentador;
    return {
      version, fase: s.fase, terminado: terminado(),
      concurso: k && { nombre: k.nombre, restar: k.restar, categorias: k.categorias.map((c, i) => ({ nombre: c.nombre, casillas: c.casillas.map((y, f) => ({ valor: y.valor, libre: llena(y) && !s.hechas.has(i * filas() + f) })) })) },
      hechas: s.hechas.size,
      presentador: s.presentador && usuario(s.presentador), presente: con.includes(s.presentador),
      jugadores: [...s.puntos].map(([id, puntos]) => ({ usuario: usuario(id), puntos, conectado: con.includes(id), fallado: s.fallado.has(id) })).filter(j => j.usuario),
      turno: s.turno, acierto: s.acierto,
      pista: x && { categoria: k.categorias[Math.floor(s.pista / filas())].nombre, valor: x.valor, texto: x.texto, imagen: x.imagen, ...(s.fase === 'resuelta' || presento ? { respuesta: x.respuesta } : {}) },
      ...(presento ? { ultimo: s.historial.at(-1)?.texto || null } : {})
    };
  });

  ruta('POST', '/presentar', 1, ({ yo }) => {
    // si quien presenta se ha ido, otro puede coger el relevo sin perder los puntos
    if (s.presentador && s.presentador !== yo.id && conectados().includes(s.presentador)) throw new Fallo(409, 'Ya hay alguien presentando.');
    s.presentador = yo.id; s.puntos.delete(yo.id);
    if (s.turno === yo.id) { s.turno = null; s.fase = 'abierta'; }
    return cambio();
  });
  ruta('POST', '/unirse', 1, ({ yo }) => {
    if (s.presentador === yo.id) throw new Fallo(409, 'Estás presentando.');
    if (!s.puntos.has(yo.id)) s.puntos.set(yo.id, 0);
    return cambio();
  });
  ruta('POST', '/salir', 1, ({ yo }) => {
    if (s.presentador === yo.id) s.presentador = null;
    s.puntos.delete(yo.id); s.fallado.delete(yo.id);
    if (s.turno === yo.id) { s.turno = null; s.fase = 'abierta'; }
    return cambio();
  });

  ruta('POST', '/preparar', 1, ({ yo, d }) => { manda(yo); enFase('eleccion'); s.concurso = preparar(yo, d.concurso); s.fase = 'tablero'; return cambio(); });
  ruta('POST', '/elegir', 1, ({ yo, d }) => {
    manda(yo); enFase('tablero');
    const x = Number.isInteger(d.n) && d.n >= 0 && casilla(d.n);
    if (!x || !llena(x) || s.hechas.has(d.n)) throw new Fallo(400, 'Esa casilla no se puede abrir.');
    s.pista = d.n; s.fase = 'leyendo'; s.fallado.clear(); s.turno = s.acierto = null;
    return cambio();
  });
  ruta('POST', '/abrir', 1, ({ yo }) => { manda(yo); enFase('leyendo'); s.fase = 'abierta'; return cambio(); });
  ruta('POST', '/pulsar', 1, ({ yo }) => {
    // gana la primera petición que llega: Node las atiende de una en una
    if (!s.puntos.has(yo.id)) throw new Fallo(403, 'Únete primero a la partida.');
    if (s.fase !== 'abierta' || s.fallado.has(yo.id)) return { ok: false };
    s.turno = yo.id; s.fase = 'turno';
    return cambio();
  });
  ruta('POST', '/juzgar', 1, ({ yo, d }) => {
    manda(yo); enFase('turno');
    if (typeof d.bien !== 'boolean') throw new Fallo(400, 'Falta decir si ha acertado.');
    const id = s.turno, { valor } = casilla(s.pista); s.turno = null;
    if (d.bien) { sumar([id, valor]); s.acierto = id; s.fase = 'resuelta'; }
    else { if (s.concurso.restar) sumar([id, -valor]); s.fallado.add(id); s.fase = [...s.puntos.keys()].every(j => s.fallado.has(j)) ? 'resuelta' : 'abierta'; }
    return cambio();
  });
  ruta('POST', '/resolver', 1, ({ yo }) => { manda(yo); enFase('leyendo', 'abierta'); s.fase = 'resuelta'; return cambio(); });
  ruta('POST', '/volver', 1, ({ yo }) => { manda(yo); enFase('resuelta'); s.hechas.add(s.pista); s.pista = s.acierto = null; s.fallado.clear(); s.fase = 'tablero'; return cambio(); });
  ruta('POST', '/reiniciar', 1, ({ yo }) => {
    // sigue la misma gente, a cero; quien ya no está conectado se queda fuera
    manda(yo); const con = conectados(), siguen = [...s.puntos.keys()].filter(id => con.includes(id));
    s = nueva(); s.presentador = yo.id; for (const id of siguen) s.puntos.set(id, 0);
    return cambio();
  });

  /* ---------- puntos a mano ---------- */
  const juega = id => { if (!s.puntos.has(id)) throw new Fallo(400, 'Elige a alguien que esté jugando.'); return id; };
  const cantidad = (n, min) => { if (!Number.isInteger(n) || n === 0 || n < min || n > MAX_AJUSTE) throw new Fallo(400, 'Esa cantidad de puntos no vale.'); return n; };
  ruta('POST', '/puntos', 1, ({ yo, d }) => { manda(yo); sumar([juega(d.a), cantidad(d.cuanto, -MAX_AJUSTE)]); return cambio(); });
  ruta('POST', '/pasar', 1, ({ yo, d }) => {
    manda(yo); if (juega(d.de) === juega(d.a)) throw new Fallo(400, 'Elige a dos personas distintas.');
    const n = cantidad(d.cuanto, 1); sumar([d.de, -n], [d.a, n]); return cambio();
  });
  ruta('POST', '/deshacer', 1, ({ yo }) => {
    manda(yo); const h = s.historial.pop(); if (!h) throw new Fallo(409, 'No hay nada que deshacer.');
    for (const [id, n] of h.cambios) if (s.puntos.has(id)) s.puntos.set(id, s.puntos.get(id) - n);
    return cambio();
  });

  // emotes: no se guardan, solo se reparten a quien tenga el juego abierto
  const ultimo = new Map(), participa = id => id === s.presentador || s.puntos.has(id);
  ruta('POST', '/emote', 1, ({ yo, d }) => {
    const propio = EMOTES.propios.includes(d.tipo), a = propio ? null : d.a;
    if (!propio && !EMOTES.contra.includes(d.tipo)) throw new Fallo(400, 'Ese emote no existe.');
    if (!participa(yo.id)) throw new Fallo(403, 'Únete primero a la partida.');
    if (!propio && (a === yo.id || !participa(a))) throw new Fallo(400, 'Elige a otra persona de la partida.');
    if (Date.now() - (ultimo.get(yo.id) || 0) < ESPERA_EMOTE) throw new Fallo(429, 'Espera un momento antes de mandar otro.');
    ultimo.set(yo.id, Date.now());
    emitir({ emote: { tipo: d.tipo, de: yo.id, a } });
    return { ok: true };
  });
}
