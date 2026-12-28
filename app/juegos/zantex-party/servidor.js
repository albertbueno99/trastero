/* Zantex Party, concurso de preguntas con una sola sala. Las reglas y la respuesta secreta viven aquí;
   la página solo pinta lo que le toca ver a cada uno. La partida se guarda en cada cambio,
   así que sobrevive a un reinicio del servidor. */
import { abrirConcursos, completar, imagenesDe, llena, numero, TITULO } from './concursos.js';

// los mismos emotes que Kofufu: los dibuja /kofufu/emotes.js
const EMOTES = { propios: ['corazones', 'tiro', 'llorar', 'risa', 'fuego', 'fiesta'], contra: ['disparo', 'tomate', 'bofetada', 'bomba', 'beso', 'corona'] };
const ESPERA_EMOTE = 1500, MAX_AJUSTE = 100000, MAX_RESPUESTA = 150;

export default function ({ ruta, bd, emitir, conectados, usuario, Fallo }) {
  /* fases. Al elegir concurso empieza la primera prueba y, tras la última, llega el fin.
     tablero:  tablero → leyendo → abierta ⇄ turno → resuelta → tablero
     Si la casilla esconde un comodín, sale antes que la pista:
     doble:         comodin → leyendo…  (vale el doble, para bien y para mal)
     apuesta:       comodin → apostando → turno → resuelta  (juega solo quien diga el host, y se lleva o pierde lo que apueste)
     robar, restar: comodin → leyendo… turno → blanco → resuelta  (quien acierta elige a quién se los quita)
     Las preguntas sueltas y la final, según cómo se respondan:
     pulsador: leyendo → abierta ⇄ turno → resuelta
     escrito:  respuestas → revelar (uno a uno, de menos a más puntos) → resuelta
     cerca:    respuestas → resuelta  (un número; gana solo quien más se acerque, y si empatan, todos)
     apuesta:  apuestas → respuestas → revelar → resuelta
     libre:    libre → resuelta (si hay respuesta que enseñar)
     Si la prueba es de pulsadores directos, se salta `leyendo`.
     Al pulsar empieza la cuenta atrás, si el concurso la tiene: `limite` es cuándo acaba. Solo avisa; quien decide es el host.
     Mientras se juega una pista, el host puede rectificar lo que ha juzgado: `pasos` guarda cómo estaba todo antes de cada juicio.
     Una pregunta en reserva se juega aparte: en `vuelta` queda guardado dónde estaba el concurso. */
  const nueva = () => ({ presentador: null, concurso: null, prueba: 0, puntos: new Map(), hechas: new Set(), fase: 'eleccion', pista: null, turno: null, fallado: new Set(), acierto: null, historial: [],
    lamina: 0, video: 0, visto: false, apuestas: new Map(), respuestas: new Map(), orden: [], veredictos: new Map(), destapado: false, comodin: null, golpe: null, limite: null, vuelta: null, usadas: new Set(), pasos: [], serie: 0 });
  bd.crear('CREATE TABLE IF NOT EXISTS sala (id INTEGER PRIMARY KEY, datos TEXT NOT NULL)');
  const MAPAS = ['puntos', 'apuestas', 'respuestas', 'veredictos'], CONJUNTOS = ['hechas', 'fallado', 'usadas'];
  // lo que es de la prueba en marcha, y no de toda la partida
  const DE_PRUEBA = ['fase', 'pista', 'turno', 'acierto', 'lamina', 'video', 'visto', 'orden', 'destapado', 'comodin', 'golpe', 'limite', 'hechas', 'fallado', 'apuestas', 'respuestas', 'veredictos'];
  const plano = (o, claves = Object.keys(o)) => Object.fromEntries(claves.map(k => [k, MAPAS.includes(k) || CONJUNTOS.includes(k) ? [...o[k]] : o[k]]));
  const vivo = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, MAPAS.includes(k) ? new Map(v) : CONJUNTOS.includes(k) ? new Set(v) : v]));
  function recuperar() {
    try {
      const r = { ...nueva(), ...vivo(JSON.parse(bd.uno('SELECT datos FROM sala WHERE id = 1').datos)) };
      if (r.concurso?.categorias) { r.concurso.pruebas = [{ tipo: 'tablero', nombre: '', categorias: r.concurso.categorias }]; delete r.concurso.categorias; } // partidas de cuando solo había un tablero
      if (r.concurso) { r.concurso.pruebas.forEach(completar); r.concurso.reserva ||= []; }
      return r;
    } catch { return nueva(); }
  }
  let s = recuperar(), version = Date.now(); // la versión sirve para que la página descarte respuestas viejas

  const prueba = () => (s.vuelta ? s.concurso.reserva[s.vuelta.n] : s.concurso?.pruebas[s.prueba]) || null, esTablero = () => prueba()?.tipo === 'tablero';
  const modo = () => esTablero() ? 'pulsador' : prueba()?.modo === 'cerca' && numero(prueba().respuesta) === null ? 'escrito' : prueba()?.modo; // sin un número al que acercarse, juzga el host
  const porEscrito = () => ['escrito', 'cerca', 'apuesta'].includes(modo());
  const titulo = p => p.nombre || TITULO[p.tipo];
  // las casillas van numeradas por columnas: n = categoría × filas + fila
  const filas = () => prueba().categorias[0].casillas.length;
  const casilla = n => prueba().categorias[Math.floor(n / filas())]?.casillas[n % filas()];
  /** La pista que se está jugando, sea de un tablero, suelta o de la final. */
  const actual = () => ['eleccion', 'tablero', 'comodin', 'apostando', 'apuestas', 'fin'].includes(s.fase) ? null : esTablero() ? casilla(s.pista) : prueba();
  const comodin = () => esTablero() && s.pista !== null ? s.comodin : null; // el de la casilla abierta
  /** Lo que se juega con la pista: lo que vale, el doble o lo apostado. */
  const valor = () => comodin() === 'apuesta' ? [...s.apuestas.values()][0] ?? null : actual().valor * (comodin() === 'doble' ? 2 : 1);
  /** A quién puede elegir quien acierta y cuánto le quita. Robar, solo lo que tenga; restar puede dejar en negativo. */
  const blancos = () => !['robar', 'restar'].includes(comodin()) ? [] : [...s.puntos].filter(([id]) => id !== s.acierto).map(([id, n]) => ({ id, n: comodin() === 'robar' ? Math.min(valor(), Math.max(0, n)) : valor() })).filter(b => b.n);
  /** El vídeo de la pista vuelve a estar sin poner. video: cuándo se puso, o 0 si está parado; visto: si se ha puesto alguna vez. */
  const sinVideo = () => { s.video = 0; s.visto = false; };
  /** Lo que se ve de ella: el texto y la imagen, o la diapositiva por la que va el host. */
  const enPantalla = () => { const x = actual(); return x?.presenta ? x.laminas[s.lamina] : x; };
  const terminado = () => s.fase === 'fin' || s.fase === 'tablero' && prueba().categorias.every((c, i) => c.casillas.every((x, f) => !llena(x) || s.hechas.has(i * filas() + f)));

  const enUso = () => s.concurso ? imagenesDe([...s.concurso.pruebas, ...s.concurso.reserva]) : [];
  const preparar = abrirConcursos({ ruta, bd, usuario, Fallo, enUso, seVe: (yo, id) => enPantalla()?.imagen === id || yo === s.presentador && enUso().includes(id) });

  const guardar = () => bd.haz('INSERT INTO sala VALUES (1, ?) ON CONFLICT DO UPDATE SET datos = excluded.datos', JSON.stringify(plano(s)));
  const cambio = () => { version++; guardar(); emitir({ version }); return { ok: true }; };
  const manda = yo => { if (s.presentador !== yo.id) throw new Fallo(403, 'Eso solo lo hace el host.'); };
  const enFase = (...f) => { if (!f.includes(s.fase)) throw new Fallo(409, 'Ahora no toca eso.'); };
  const signo = n => (n < 0 ? '−' : '+') + Math.abs(n);
  /** Todo cambio de puntos pasa por aquí, para que se pueda deshacer. cambios: [[id, cuánto], ...] */
  function sumar(...cambios) {
    for (const [id, n] of cambios) s.puntos.set(id, s.puntos.get(id) + n);
    s.historial.push({ n: ++s.serie, cambios, texto: cambios.map(([id, n]) => `${usuario(id)?.nombre || 'Alguien'} ${signo(n)}`).join(', ') });
    if (s.historial.length > 30) s.historial.shift();
  }

  /** Hace algo que se puede rectificar: guarda cómo estaba la prueba y qué puntos se mueven. */
  function juicio(hacer) {
    const antes = plano(s, DE_PRUEBA), desde = s.serie; hacer();
    s.pasos.push({ antes, puntos: s.historial.filter(h => h.n > desde).map(h => h.n) });
    return cambio();
  }
  const devolver = h => { for (const [id, n] of h.cambios) if (s.puntos.has(id)) s.puntos.set(id, s.puntos.get(id) - n); };

  const tope = id => Math.max(s.puntos.get(id), (esTablero() ? casilla(s.pista) : prueba()).valor); // nadie se queda sin poder apostar por ir perdiendo
  /** Lo que gana o pierde cada uno al destaparse. Sin apuesta, quien no contesta no pierde nada. */
  const premio = (id, bien) => modo() === 'apuesta' ? (s.apuestas.get(id) || 0) * (bien ? 1 : -1) : bien ? prueba().valor : modo() !== 'cerca' && s.concurso.restar && s.respuestas.get(id)?.texto ? -prueba().valor : 0;
  /** Lo que se puede ver cuando se responde por escrito: lo de cada uno es secreto hasta que le toca destaparse. */
  function verFinal(yo) {
    const visibles = s.orden.slice(0, s.fase === 'resuelta' ? undefined : s.veredictos.size + (s.destapado ? 0 : 1));
    return {
      ...(s.puntos.has(yo) ? { ...(modo() === 'apuesta' ? { tope: tope(yo), apuesta: s.apuestas.get(yo) ?? null } : {}), respuesta: s.respuestas.get(yo)?.texto || '', enviada: !!s.respuestas.get(yo)?.listo } : {}),
      quedan: s.orden.length - visibles.length,
      destapes: visibles.map(id => ({ id, respuesta: s.respuestas.get(id)?.texto || '', ...(s.veredictos.has(id) ? { bien: s.veredictos.get(id), puntos: premio(id, s.veredictos.get(id)) } : {}) }))
    };
  }

  ruta('GET', '/estado', 1, ({ yo }) => {
    const con = conectados(), k = s.concurso, p = prueba(), x = actual(), v = enPantalla(), presento = yo.id === s.presentador, sigue = s.vuelta ? null : k?.pruebas[s.prueba + 1];
    return {
      version, fase: s.fase, terminado: terminado(),
      concurso: k && { nombre: k.nombre, restar: k.restar, segundos: k.segundos || 0, pruebas: k.pruebas.length },
      prueba: p && { n: s.prueba + 1, tipo: p.tipo, modo: modo(), titulo: titulo(p), clase: TITULO[p.tipo], aparte: !!s.vuelta, sigue: sigue ? titulo(sigue) : null, ...(p.tipo === 'tablero' ? { categorias: p.categorias.map((c, i) => ({ nombre: c.nombre, casillas: c.casillas.map((y, f) => ({ valor: y.valor, libre: llena(y) && !s.hechas.has(i * filas() + f) })) })) } : {}) },
      hechas: s.hechas.size,
      presentador: s.presentador && usuario(s.presentador), presente: con.includes(s.presentador),
      jugadores: [...s.puntos].map(([id, puntos]) => ({ usuario: usuario(id), puntos, conectado: con.includes(id), fallado: s.fallado.has(id), listo: s.fase === 'apuestas' ? s.apuestas.has(id) : s.fase === 'respuestas' && !!s.respuestas.get(id)?.listo })).filter(j => j.usuario),
      turno: s.turno, acierto: s.acierto, queda: s.fase === 'turno' && s.limite ? Math.max(0, s.limite - Date.now()) : null, // en milisegundos, por si el reloj del móvil no va en hora
      comodin: comodin() && { tipo: comodin(), categoria: p.categorias[Math.floor(s.pista / filas())].nombre, valor: casilla(s.pista).valor, golpe: s.golpe, ...(s.fase === 'blanco' ? { blancos: blancos() } : {}), ...(s.fase === 'apostando' && s.turno === yo.id ? { tope: tope(yo.id) } : {}) },
      final: porEscrito() && s.fase !== 'fin' ? verFinal(yo.id) : null,
      pista: x && { categoria: esTablero() ? p.categorias[Math.floor(s.pista / filas())].nombre : titulo(p), valor: ['apuesta', 'libre'].includes(modo()) ? null : valor(), texto: v.texto, imagen: v.imagen, video: v.video && { n: s.video, largo: v.video.a - v.video.de, tapado: !!v.video.tapado, ...(presento || s.visto ? v.video : {}) }, ...(['blanco', 'resuelta'].includes(s.fase) || presento ? { respuesta: x.respuesta } : {}) },
      ...(presento ? {
        ultimo: s.historial.at(-1)?.texto || null, rectifica: s.pasos.length > 0, reserva: (k?.reserva || []).map((r, n) => ({ n, titulo: titulo(r), usada: s.usadas.has(n) })),
        lamina: x?.presenta ? { n: s.lamina, de: x.laminas.length, luego: x.laminas[s.lamina + 1]?.imagen ?? null } : null
      } : {})
    };
  });

  /** En qué momento sale una pista con pulsador: esperando a que el host abra, o ya abierta. */
  const alSalir = () => prueba().directo ? 'abierta' : 'leyendo';
  /** Deja lista la prueba que toca, desde el principio. */
  function arrancar() {
    Object.assign(s, vivo(plano(nueva(), DE_PRUEBA))); s.pasos = [];
    s.fase = esTablero() ? 'tablero' : { pulsador: alSalir(), escrito: 'respuestas', cerca: 'respuestas', apuesta: 'apuestas', libre: 'libre' }[modo()];
  }
  /** Empieza la prueba número i, o acaba el concurso si ya no quedan. */
  function empezar(i) {
    if (i < s.concurso.pruebas.length) { s.prueba = i; arrancar(); } else { arrancar(); s.fase = 'fin'; }
  }
  /** Alguien deja de jugar, porque se va o porque pasa a ser el host. */
  function fuera(id) {
    if (s.puntos.has(id)) s.pasos = []; // no se puede volver a cuando aún estaba
    s.puntos.delete(id); s.fallado.delete(id); s.apuestas.delete(id); s.respuestas.delete(id);
    if (s.turno === id) { s.fase = s.fase === 'apostando' ? 'comodin' : comodin() === 'apuesta' ? 'resuelta' : 'abierta'; s.turno = null; }
    if (s.fase === 'blanco' && (s.acierto === id || !blancos().length)) s.fase = 'resuelta';
    if (s.orden.includes(id)) {
      const tocaba = s.fase === 'revelar' && s.orden[s.veredictos.size - (s.destapado ? 1 : 0)] === id;
      s.orden = s.orden.filter(x => x !== id); s.veredictos.delete(id); if (tocaba) s.destapado = false;
      if (s.fase === 'revelar' && !s.destapado && s.veredictos.size >= s.orden.length) s.fase = 'resuelta';
    }
  }

  ruta('POST', '/presentar', 1, ({ yo }) => {
    // si quien presenta se ha ido, otro puede coger el relevo sin perder los puntos
    if (s.presentador && s.presentador !== yo.id && conectados().includes(s.presentador)) throw new Fallo(409, 'Ya hay un host.');
    s.presentador = yo.id; fuera(yo.id);
    return cambio();
  });
  ruta('POST', '/unirse', 1, ({ yo }) => {
    if (s.presentador === yo.id) throw new Fallo(409, 'Eres el host.');
    if (!s.puntos.has(yo.id)) s.puntos.set(yo.id, 0);
    return cambio();
  });
  ruta('POST', '/salir', 1, ({ yo }) => {
    if (s.presentador === yo.id) s.presentador = null;
    fuera(yo.id);
    return cambio();
  });

  ruta('POST', '/preparar', 1, ({ yo, d }) => { manda(yo); enFase('eleccion'); s.concurso = preparar(yo, d.concurso); empezar(0); return cambio(); });
  ruta('POST', '/siguiente', 1, ({ yo }) => { manda(yo); enFase(esTablero() ? 'tablero' : 'resuelta', 'libre'); if (s.vuelta) throw new Fallo(409, 'Ahora no toca eso.'); empezar(s.prueba + 1); return cambio(); });
  ruta('POST', '/aparte', 1, ({ yo, d }) => {
    // las que están en reserva se pueden repetir, por si se lanza una sin querer
    manda(yo); enFase('tablero', 'resuelta', 'fin'); if (s.vuelta) throw new Fallo(409, 'Termina antes la pregunta que está en marcha.');
    if (!Number.isInteger(d.n) || !s.concurso.reserva[d.n]) throw new Fallo(400, 'Esa pregunta no está en reserva.');
    s.vuelta = { n: d.n, ...plano(s, DE_PRUEBA) }; s.usadas.add(d.n); arrancar();
    return cambio();
  });
  ruta('POST', '/lamina', 1, ({ yo, d }) => {
    manda(yo); enFase('leyendo', 'abierta', 'turno', 'respuestas', 'libre', 'resuelta'); const x = actual();
    if (!x.presenta || !Number.isInteger(d.n) || !x.laminas[d.n]) throw new Fallo(400, 'Esa diapositiva no existe.');
    s.lamina = d.n; sinVideo(); return cambio();
  });
  ruta('POST', '/video', 1, ({ yo, d }) => {
    manda(yo); enFase('leyendo', 'abierta', 'respuestas', 'libre', 'resuelta', ...(comodin() === 'apuesta' ? ['turno'] : [])); // quien apuesta ya tiene el turno al salir la pista
    if (!enPantalla()?.video) throw new Fallo(400, 'Esa pista no tiene vídeo.');
    if (d.va) { s.video = Math.max(Date.now(), s.video + 1); s.visto = true; } else s.video = 0;
    return cambio();
  });
  ruta('POST', '/elegir', 1, ({ yo, d }) => {
    manda(yo); enFase('tablero');
    const x = Number.isInteger(d.n) && d.n >= 0 && casilla(d.n);
    if (!x || !llena(x) || s.hechas.has(d.n)) throw new Fallo(400, 'Esa casilla no se puede abrir.');
    s.pista = d.n; s.comodin = s.puntos.size ? x.comodin : null; s.fase = s.comodin ? 'comodin' : alSalir(); s.fallado.clear(); s.apuestas.clear(); s.turno = s.acierto = s.golpe = null; s.pasos = []; sinVideo();
    return cambio();
  });
  // el host pasa del comodín a la pista; si es de apuesta, dice antes quién la juega (o nadie, para elegir a otra persona)
  ruta('POST', '/comodin', 1, ({ yo, d }) => {
    manda(yo); enFase('comodin', 'apostando');
    if (comodin() !== 'apuesta') s.fase = alSalir();
    else { s.turno = d.a == null ? null : juega(d.a); s.fase = s.turno ? 'apostando' : 'comodin'; }
    return cambio();
  });
  // lo elige quien ha acertado o, si lo dice en voz alta, el host. Sin nadie, se pasa
  ruta('POST', '/blanco', 1, ({ yo, d }) => {
    enFase('blanco'); if (yo.id !== s.acierto && yo.id !== s.presentador) throw new Fallo(403, 'Lo elige quien ha acertado.');
    const b = d.a == null ? null : blancos().find(x => x.id === d.a); if (b === undefined) throw new Fallo(400, 'Elige a otra persona.');
    return juicio(() => { if (b) { sumar([b.id, -b.n], ...(comodin() === 'robar' ? [[s.acierto, b.n]] : [])); s.golpe = { a: b.id, n: b.n }; } s.fase = 'resuelta'; });
  });
  ruta('POST', '/abrir', 1, ({ yo }) => { manda(yo); enFase('leyendo'); s.fase = 'abierta'; return cambio(); });
  ruta('POST', '/pulsar', 1, ({ yo }) => {
    // gana la primera petición que llega: Node las atiende de una en una
    if (!s.puntos.has(yo.id)) throw new Fallo(403, 'Únete primero a la partida.');
    if (s.fase !== 'abierta' || s.fallado.has(yo.id)) return { ok: false };
    s.turno = yo.id; s.fase = 'turno'; s.video = 0; s.limite = s.concurso.segundos ? Date.now() + s.concurso.segundos * 1000 : null;
    return cambio();
  });
  ruta('POST', '/juzgar', 1, ({ yo, d }) => {
    manda(yo); enFase('turno');
    if (typeof d.bien !== 'boolean') throw new Fallo(400, 'Falta decir si ha acertado.');
    return juicio(() => {
      const id = s.turno, n = valor(), sola = comodin() === 'apuesta'; s.turno = null; if (sola) s.video = 0;
      if (d.bien) { if (n) sumar([id, n]); s.acierto = id; s.fase = blancos().length ? 'blanco' : 'resuelta'; }
      else { if (n && (sola || s.concurso.restar)) sumar([id, -n]); s.fallado.add(id); s.fase = sola || [...s.puntos.keys()].every(j => s.fallado.has(j)) ? 'resuelta' : 'abierta'; }
    });
  });
  // vuelve justo a antes del último juicio, con sus puntos; si mientras tanto ha pulsado otra persona, ya no cuenta
  ruta('POST', '/rectificar', 1, ({ yo }) => {
    manda(yo); const p = s.pasos.pop(); if (!p) throw new Fallo(409, 'No hay nada que rectificar.');
    for (const h of s.historial.filter(h => p.puntos.includes(h.n))) devolver(h);
    s.historial = s.historial.filter(h => !p.puntos.includes(h.n));
    Object.assign(s, vivo(p.antes), { video: 0, limite: null }); return cambio();
  });
  ruta('POST', '/resolver', 1, ({ yo }) => { manda(yo); enFase('leyendo', 'abierta', 'libre'); s.fase = 'resuelta'; return cambio(); });
  ruta('POST', '/volver', 1, ({ yo }) => {
    manda(yo);
    if (s.vuelta) { enFase('resuelta', 'libre'); const { n, ...antes } = s.vuelta; Object.assign(s, vivo(antes), { vuelta: null, pasos: [] }); return cambio(); }
    enFase('resuelta'); if (!esTablero()) throw new Fallo(409, 'Ahora no toca eso.');
    s.hechas.add(s.pista); s.pista = s.acierto = null; s.pasos = []; s.fallado.clear(); s.fase = 'tablero'; sinVideo();
    if (terminado() && s.prueba === s.concurso.pruebas.length - 1) s.fase = 'fin';
    return cambio();
  });
  ruta('POST', '/reiniciar', 1, ({ yo }) => {
    // sigue la misma gente, a cero; quien ya no está conectado se queda fuera
    manda(yo); const con = conectados(), siguen = [...s.puntos.keys()].filter(id => con.includes(id));
    s = nueva(); s.presentador = yo.id; for (const id of siguen) s.puntos.set(id, 0);
    return cambio();
  });

  /* ---------- por escrito: apuesta secreta, si la hay, respuesta y destape ---------- */
  const juego = yo => { if (!s.puntos.has(yo.id)) throw new Fallo(403, 'Únete primero a la partida.'); };
  ruta('POST', '/apostar', 1, ({ yo, d }) => {
    juego(yo); enFase('apuestas', 'apostando'); if (s.fase === 'apostando' && s.turno !== yo.id) throw new Fallo(403, 'No te toca apostar.');
    if (!Number.isInteger(d.cuanto) || d.cuanto < 0 || d.cuanto > tope(yo.id)) throw new Fallo(400, `Puedes apostar entre 0 y ${tope(yo.id)}.`);
    s.apuestas.set(yo.id, d.cuanto); if (s.fase === 'apostando') s.fase = 'turno'; return cambio();
  });
  ruta('POST', '/responder', 1, ({ yo, d }) => {
    juego(yo); enFase('respuestas');
    const antes = !!s.respuestas.get(yo.id)?.listo, listo = !!d.listo;
    if (modo() === 'cerca' && listo && numero(d.texto) === null) throw new Fallo(400, 'Escribe un número.');
    s.respuestas.set(yo.id, { texto: String(d.texto ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, MAX_RESPUESTA), listo });
    if (antes !== listo || listo) return cambio();
    guardar(); return { ok: true }; // un borrador: se guarda por si el host cierra antes, pero no hace falta avisar a nadie
  });
  ruta('POST', '/cerrar', 1, ({ yo }) => {
    manda(yo); enFase('apuestas', 'respuestas'); s.video = 0;
    if (s.fase === 'apuestas') s.fase = 'respuestas';
    else if (modo() === 'cerca') masCerca();
    else { s.orden = [...s.puntos].sort((a, b) => a[1] - b[1]).map(([id]) => id); s.destapado = false; s.fase = s.orden.length ? 'revelar' : 'resuelta'; }
    return cambio();
  });
  /** Ordena a la gente por lo cerca que se ha quedado y da los puntos. Quien no ha puesto un número va al final. */
  function masCerca() {
    const bueno = numero(prueba().respuesta), lejos = id => { const n = numero(s.respuestas.get(id)?.texto); return n === null ? Infinity : Math.abs(n - bueno); };
    s.orden = [...s.puntos.keys()].sort((a, b) => { const x = lejos(a), y = lejos(b); return x === y ? 0 : x - y; });
    const mejor = s.orden.length ? lejos(s.orden[0]) : Infinity, ganan = s.orden.filter(id => mejor !== Infinity && lejos(id) === mejor);
    s.veredictos = new Map(s.orden.map(id => [id, ganan.includes(id)])); s.destapado = false; s.fase = 'resuelta';
    if (ganan.length && prueba().valor) sumar(...ganan.map(id => [id, prueba().valor]));
  }
  ruta('POST', '/veredicto', 1, ({ yo, d }) => {
    manda(yo); enFase('revelar'); if (s.destapado) throw new Fallo(409, 'Ahora no toca eso.');
    if (typeof d.bien !== 'boolean') throw new Fallo(400, 'Falta decir si ha acertado.');
    return juicio(() => {
      const id = s.orden[s.veredictos.size]; s.apuestas.set(id, Math.min(s.apuestas.get(id) || 0, Math.max(0, tope(id)))); // por si le han quitado puntos después de apostar
      s.veredictos.set(id, d.bien); s.destapado = true; const n = premio(id, d.bien); if (n) sumar([id, n]);
    });
  });
  ruta('POST', '/destapar', 1, ({ yo }) => {
    manda(yo); enFase('revelar'); if (!s.destapado) throw new Fallo(409, 'Ahora no toca eso.');
    s.destapado = false; if (s.veredictos.size >= s.orden.length) s.fase = 'resuelta';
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
  // para quien se ha ido y no va a volver; quien está puede salir por su cuenta
  ruta('POST', '/quitar', 1, ({ yo, d }) => { manda(yo); if (conectados().includes(juega(d.a))) throw new Fallo(409, 'Esa persona sigue en la partida.'); fuera(d.a); return cambio(); });
  ruta('POST', '/deshacer', 1, ({ yo }) => {
    manda(yo); const h = s.historial.pop(); if (!h) throw new Fallo(409, 'No hay nada que deshacer.');
    devolver(h); return cambio();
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
