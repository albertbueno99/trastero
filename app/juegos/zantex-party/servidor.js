/* Zantex Party, concurso de preguntas: una sola sala en memoria. Las reglas y la respuesta secreta viven aquí;
   la página solo pinta lo que le toca ver a cada uno. Si el servidor se reinicia, se empieza de cero. */
const VALORES = [100, 200, 300];
const TABLERO = [
  ['Cine', [
    ['Película de Pixar en la que los juguetes cobran vida cuando nadie los mira.', 'Toy Story'],
    ['Dirigió «Volver», «Todo sobre mi madre» y «Dolor y gloria».', 'Pedro Almodóvar'],
    ['Película surcoreana que en 2020 ganó el Óscar a la mejor película.', 'Parásitos']]],
  ['Videojuegos', [
    ['Personaje de Nintendo con gorra roja que apareció por primera vez en «Donkey Kong».', 'Mario'],
    ['Juego de encajar piezas que caen, creado por Alekséi Pázhitnov en 1984.', 'Tetris'],
    ['Reino en el que transcurren muchos de los juegos de «The Legend of Zelda».', 'Hyrule']]],
  ['Geografía', [
    ['Río que pasa por Zaragoza y desemboca en el Mediterráneo.', 'El Ebro'],
    ['Capital de Australia.', 'Canberra'],
    ['El lago más profundo del mundo.', 'El Baikal']]],
  ['Música', [
    ['Grupo de Liverpool formado por John, Paul, George y Ringo.', 'The Beatles'],
    ['Cantante de «Malamente» y «Despechá».', 'Rosalía'],
    ['Compositor de «Las cuatro estaciones».', 'Antonio Vivaldi']]]
];
// los mismos emotes que Kofufu: los dibuja /kofufu/emotes.js
const EMOTES = { propios: ['corazones', 'tiro', 'llorar', 'risa', 'fuego', 'fiesta'], contra: ['disparo', 'tomate', 'bofetada', 'bomba', 'beso', 'corona'] };
const ESPERA_EMOTE = 1500;
const PISTAS = TABLERO.flatMap(([categoria, ps]) => ps.map(([texto, respuesta], i) => ({ categoria, texto, respuesta, valor: VALORES[i] })));

export default function ({ ruta, emitir, conectados, usuario, Fallo }) {
  // fase: tablero → leyendo → abierta ⇄ turno → resuelta → tablero
  const nueva = () => ({ presentador: null, puntos: new Map(), hechas: new Set(), fase: 'tablero', pista: null, turno: null, fallado: new Set(), acierto: null });
  let s = nueva(), version = Date.now(); // la versión sirve para que la página descarte respuestas viejas

  const cambio = () => { version++; emitir({ version }); return { ok: true }; };
  const manda = yo => { if (s.presentador !== yo.id) throw new Fallo(403, 'Eso solo lo hace quien presenta.'); };
  const enFase = (...f) => { if (!f.includes(s.fase)) throw new Fallo(409, 'Ahora no toca eso.'); };

  ruta('GET', '/estado', 1, ({ yo }) => {
    const p = s.pista === null ? null : PISTAS[s.pista], con = conectados();
    return {
      version, fase: s.fase, valores: VALORES, categorias: TABLERO.map(t => t[0]), hechas: [...s.hechas],
      presentador: s.presentador && usuario(s.presentador), presente: con.includes(s.presentador),
      jugadores: [...s.puntos].map(([id, puntos]) => ({ usuario: usuario(id), puntos, conectado: con.includes(id), fallado: s.fallado.has(id) })).filter(j => j.usuario),
      turno: s.turno, acierto: s.acierto,
      pista: p && { categoria: p.categoria, valor: p.valor, texto: p.texto, ...(s.fase === 'resuelta' || yo.id === s.presentador ? { respuesta: p.respuesta } : {}) }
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
  ruta('POST', '/elegir', 1, ({ yo, d }) => {
    manda(yo); enFase('tablero');
    if (!Number.isInteger(d.n) || !PISTAS[d.n] || s.hechas.has(d.n)) throw new Fallo(400, 'Esa casilla no se puede abrir.');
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
    const id = s.turno, valor = PISTAS[s.pista].valor;
    s.puntos.set(id, s.puntos.get(id) + (d.bien ? valor : -valor)); s.turno = null;
    if (d.bien) { s.acierto = id; s.fase = 'resuelta'; }
    else { s.fallado.add(id); s.fase = [...s.puntos.keys()].every(j => s.fallado.has(j)) ? 'resuelta' : 'abierta'; }
    return cambio();
  });
  ruta('POST', '/resolver', 1, ({ yo }) => { manda(yo); enFase('leyendo', 'abierta'); s.fase = 'resuelta'; return cambio(); });
  ruta('POST', '/volver', 1, ({ yo }) => { manda(yo); enFase('resuelta'); s.hechas.add(s.pista); s.pista = s.acierto = null; s.fallado.clear(); s.fase = 'tablero'; return cambio(); });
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
  ruta('POST', '/reiniciar', 1, ({ yo }) => {
    // sigue la misma gente, a cero; quien ya no está conectado se queda fuera
    manda(yo); const con = conectados(), siguen = [...s.puntos.keys()].filter(id => con.includes(id));
    s = nueva(); s.presentador = yo.id; for (const id of siguen) s.puntos.set(id, 0);
    return cambio();
  });
  ruta('POST', '/salir', 1, ({ yo }) => {
    if (s.presentador === yo.id) s.presentador = null;
    s.puntos.delete(yo.id); s.fallado.delete(yo.id);
    if (s.turno === yo.id) { s.turno = null; s.fase = 'abierta'; }
    return cambio();
  });
}
