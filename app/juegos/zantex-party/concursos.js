/* Los concursos que crea la gente y sus imágenes.
   Un concurso es una lista de pruebas: tableros, preguntas sueltas y finales. En las que no son tableros se elige
   qué se enseña (una pista o una presentación de diapositivas) y cómo se responde (MODOS). Las que están en reserva
   no salen en el orden: las lanza el host cuando quiere.
   Una pista o una diapositiva puede llevar una imagen o un fragmento de un vídeo de YouTube: { id, de, a, tapado }, en segundos;
   tapado: solo se oye hasta que se resuelve.
   Una casilla de un tablero puede esconder un comodín (COMODINES), que nadie ve hasta que se abre.
   Se guarda por piezas (una casilla, una categoría...) porque el sitio no deja mandar más de 20 KB de una vez;
   por lo mismo, las imágenes llegan en trozos de texto en base64. */
import { readFileSync } from 'node:fs';
import { EJEMPLOS } from './ejemplos.js';

const MAX = { lado: 8, texto: 400, respuesta: 150, categoria: 40, nombre: 60, valor: 100000, concursos: 50, pruebas: 12, laminas: 20, trozo: 19000, imagen: 2.8e6, porPersona: 60e6 };
const TIPOS = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const HORA = 36e5;
const SEGUNDOS = [0, 5, 10, 15, 20, 30]; // para responder después de pulsar; 0, sin límite
export const TITULO = { tablero: 'Tablero', pregunta: 'Pregunta extra', final: 'Final' };
const MODOS = ['pulsador', 'escrito', 'cerca', 'apuesta', 'libre'];
/** El número que hay escrito, o null: vale «1993», «1.500», «3,5» y también «26 episodios». */
export function numero(t) {
  const m = String(t ?? '').replace(/−/g, '-').match(/-?\d+(?:[.,]\d+)*/); if (!m) return null;
  const n = Number(/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(m[0]) ? m[0].replaceAll('.', '').replace(',', '.') : m[0].replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const COMODINES = ['doble', 'apuesta', 'robar', 'restar'];

const casilla = (valor, texto = '', respuesta = '') => ({ valor, texto, respuesta, imagen: null, video: null });
const lamina = texto => ({ texto, imagen: null, video: null });
/** Pone lo que falta en las pruebas guardadas antes de que hubiera modos y presentaciones.
    directo: los pulsadores se abren solos al salir la pista; en un tablero vale para todas sus casillas. */
export function completar(p) { p.directo = !!p.directo; for (const x of pistas(p).flatMap(x => [x, ...(x.laminas || [])])) x.video ??= null; if (p.tipo === 'tablero') for (const x of pistas(p)) x.comodin ??= null; return p.tipo === 'tablero' ? p : Object.assign(p, { modo: p.modo || (p.tipo === 'final' ? 'apuesta' : 'pulsador'), presenta: !!p.presenta, laminas: p.laminas || [], reserva: !!p.reserva }); }
const deEjemplo = (nombre, ...ps) => ({ nombre, casillas: ps.map(([t, r, comodin = null], i) => ({ ...casilla((i + 1) * 100, t, r), comodin })) });
const EJEMPLO = { id: 0, autor: null, nombre: 'Concurso de ejemplo', compartido: 1, datos: { restar: true, segundos: 10, pruebas: [{ tipo: 'tablero', nombre: '', categorias: [
  deEjemplo('Cine', ['Película de Pixar en la que los juguetes cobran vida cuando nadie los mira.', 'Toy Story'], ['Dirigió «Volver», «Todo sobre mi madre» y «Dolor y gloria».', 'Pedro Almodóvar', 'restar'], ['Película surcoreana que en 2020 ganó el Óscar a la mejor película.', 'Parásitos']),
  deEjemplo('Videojuegos', ['Personaje de Nintendo con gorra roja que apareció por primera vez en «Donkey Kong».', 'Mario'], ['Juego de encajar piezas que caen, creado por Alekséi Pázhitnov en 1984.', 'Tetris'], ['Reino en el que transcurren muchos de los juegos de «The Legend of Zelda».', 'Hyrule', 'doble']),
  deEjemplo('Geografía', ['Río que pasa por Zaragoza y desemboca en el Mediterráneo.', 'El Ebro'], ['Capital de Australia.', 'Canberra', 'apuesta'], ['El lago más profundo del mundo.', 'El Baikal']),
  deEjemplo('Música', ['Grupo de Liverpool formado por John, Paul, George y Ringo.', 'The Beatles'], ['Cantante de «Malamente» y «Despechá».', 'Rosalía'], ['Compositor de «Las cuatro estaciones».', 'Antonio Vivaldi', 'robar'])
] }, { tipo: 'pregunta', nombre: 'Adivina la película', ...casilla(500, '', 'Forrest Gump'), presenta: true, laminas: ['Se estrenó en 1994.', 'El protagonista cruza Estados Unidos corriendo.', 'Cuenta su vida sentado en un banco, con una caja de bombones.'].map(lamina) },
  { tipo: 'final', nombre: 'Ciencia', ...casilla(300, 'Elemento químico cuyo símbolo es la W.', 'El wolframio, también llamado tungsteno') },
  { tipo: 'pregunta', nombre: 'Desempate', ...casilla(200, 'Número de teclas de un piano.', '88'), modo: 'escrito', reserva: true }].map(completar) } };

/** Una prueba vacía. El segundo tablero vale el doble que el primero, y así. */
const prueba = (tipo, vez) => completar({ tipo, nombre: '', ...(tipo === 'tablero' ? { categorias: Array.from({ length: 5 }, () => ({ nombre: '', casillas: [1, 2, 3, 4, 5].map(n => casilla(n * 100 * vez)) })) } : casilla(500)) });

export const llena = c => c.presenta ? c.laminas.some(llena) : !!(c.texto || c.imagen || c.video);
// las preguntas sueltas y las finales guardan sus datos igual que una casilla; con apuesta, el valor es lo que puede apostar quien no tenga tanto
function pistas(p) { return p.tipo === 'tablero' ? p.categorias.flatMap(c => c.casillas) : [p]; }
const todas = datos => datos.pruebas.flatMap(pistas);
const conImagen = pruebas => pruebas.flatMap(pistas).flatMap(x => [x, ...(x.laminas || [])]).filter(x => x.imagen);
export const imagenesDe = pruebas => conImagen(pruebas).map(x => x.imagen);

/* Los concursos que vienen con el juego. Sus dibujos se sirven como las imágenes subidas, para que tampoco se puedan adelantar;
   sus números empiezan en mil millones para no chocar con los de la base de datos. */
const DIBUJOS = new Map(), dibujo = nombre => { const id = 1e9 + DIBUJOS.size + 1; DIBUJOS.set(id, { tipo: 'image/svg+xml', datos: readFileSync(new URL(`./dibujos/${nombre}.svg`, import.meta.url)).toString('base64') }); return id; };
const DE_SERIE = new Map([...EJEMPLOS.map(({ id, nombre, pruebas }) => {
  for (const x of conImagen(pruebas)) x.imagen = dibujo(x.imagen);
  return { id, autor: null, nombre, compartido: 1, datos: { restar: true, segundos: 10, pruebas: pruebas.map(completar) } };
}), EJEMPLO].map(c => [c.id, c]));

/** enUso(): las imágenes de las partidas en marcha, que no se pueden borrar. seVe(yo, id): si esa persona puede ver ahora esa imagen. */
export function abrirConcursos({ ruta, bd, usuario, Fallo, enUso, seVe }) {
  bd.crear(`
    CREATE TABLE IF NOT EXISTS concursos (id INTEGER PRIMARY KEY, autor INTEGER NOT NULL, nombre TEXT NOT NULL, compartido INTEGER NOT NULL DEFAULT 0, datos TEXT NOT NULL, cambiado INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS imagenes (id INTEGER PRIMARY KEY, concurso INTEGER NOT NULL, autor INTEGER NOT NULL, tipo TEXT NOT NULL, trozos INTEGER NOT NULL, tam INTEGER NOT NULL, creada INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS trozos (imagen INTEGER NOT NULL, i INTEGER NOT NULL, datos TEXT NOT NULL, PRIMARY KEY (imagen, i));
  `);
  const abierto = c => { if (!c) return c; const datos = JSON.parse(c.datos); datos.pruebas.forEach(completar); return { ...c, datos }; };
  const busca = id => DE_SERIE.get(id) || abierto(bd.uno('SELECT * FROM concursos WHERE id = ?', id));
  const mio = (yo, id) => { const c = busca(id); if (!c || c.autor !== yo.id) throw new Fallo(404, 'Ese concurso no existe o no es tuyo.'); return c; };
  const visible = (yo, id) => { const c = busca(id); if (!c || !(c.compartido || c.autor === yo.id)) throw new Fallo(404, 'Ese concurso no existe o no está compartido.'); return c; };
  const texto = (v, n) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f]/g, '').trim().slice(0, n);
  const entero = (v, min, max, que) => { if (!Number.isInteger(v) || v < min || v > max) throw new Fallo(400, `${que} tiene que ser un número entre ${min} y ${max}.`); return v; };
  const guarda = c => bd.haz('UPDATE concursos SET nombre = ?, compartido = ?, datos = ?, cambiado = ? WHERE id = ?', c.nombre, c.compartido ? 1 : 0, JSON.stringify(c.datos), Date.now(), c.id);
  const crea = (yo, nombre, datos) => {
    if (bd.uno('SELECT COUNT(*) AS n FROM concursos WHERE autor = ?', yo.id).n >= MAX.concursos) throw new Fallo(409, 'Tienes demasiados concursos. Borra alguno.');
    return Number(bd.haz('INSERT INTO concursos (autor, nombre, datos, cambiado) VALUES (?, ?, ?, ?)', yo.id, nombre, JSON.stringify(datos), Date.now()).lastInsertRowid);
  };

  const ocupa = yo => bd.uno('SELECT COALESCE(SUM(tam), 0) AS n FROM imagenes WHERE autor = ?', yo.id).n;
  const entera = i => bd.uno('SELECT COUNT(*) AS n FROM trozos WHERE imagen = ?', i.id).n === i.trozos;
  const quita = id => { bd.haz('DELETE FROM trozos WHERE imagen = ?', id); bd.haz('DELETE FROM imagenes WHERE id = ?', id); };
  const contenido = i => ({ tipo: i.tipo, datos: bd.todos('SELECT datos FROM trozos WHERE imagen = ? ORDER BY i', i.id).map(t => t.datos).join('') });
  /** Borra las imágenes que ya no usa nadie. Las recién subidas se respetan: puede que aún no estén puestas. */
  function limpiar() {
    const usadas = new Set(enUso()); for (const c of bd.todos('SELECT datos FROM concursos')) for (const i of imagenesDe(JSON.parse(c.datos).pruebas)) usadas.add(i);
    for (const i of bd.todos('SELECT id FROM imagenes WHERE creada < ?', Date.now() - HORA)) if (!usadas.has(i.id)) quita(i.id);
  }
  limpiar();

  ruta('GET', '/concursos', 1, ({ yo }) => {
    const ficha = c => { const t = todas(c.datos); return { id: c.id, nombre: c.nombre, compartido: !!c.compartido, mio: c.autor === yo.id, autor: c.autor ? usuario(c.autor)?.nombre || 'Alguien' : null, pruebas: c.datos.pruebas.length, casillas: t.length, llenas: t.filter(llena).length }; };
    return { concursos: [...bd.todos('SELECT * FROM concursos WHERE autor = ? OR compartido = 1 ORDER BY autor = ? DESC, cambiado DESC', yo.id, yo.id).map(abierto), ...DE_SERIE.values()].map(ficha) };
  });
  ruta('POST', '/concursos', 1, ({ yo, d }) => {
    return { id: crea(yo, texto(d.nombre, MAX.nombre) || 'Concurso sin nombre', { restar: true, pruebas: [prueba('tablero', 1)] }) };
  });
  ruta('GET', '/concurso/:n', 1, ({ yo }, id) => { const c = mio(yo, id); return { id, nombre: c.nombre, compartido: !!c.compartido, restar: c.datos.restar, segundos: c.datos.segundos || 0, pruebas: c.datos.pruebas }; });
  // los de serie y los compartidos se pueden mirar enteros, con sus respuestas
  ruta('GET', '/concurso/:n/ver', 1, ({ yo }, id) => { const c = visible(yo, id); return { id, nombre: c.nombre, pruebas: c.datos.pruebas }; });
  ruta('GET', '/concurso/:n/imagen/:n', 1, ({ yo }, id, imagen) => { if (!imagenesDe(visible(yo, id).datos.pruebas).includes(imagen)) throw new Fallo(404, 'Esa imagen no está disponible.'); return DIBUJOS.get(imagen) || contenido(bd.uno('SELECT * FROM imagenes WHERE id = ?', imagen)); });
  ruta('POST', '/concurso/:n/duplicar', 1, ({ yo }, id) => bd.junto(() => {
    const c = visible(yo, id), datos = structuredClone(c.datos), nuevo = crea(yo, texto('Copia de ' + c.nombre, MAX.nombre), datos);
    for (const x of conImagen(datos.pruebas)) {
      const s = DIBUJOS.get(x.imagen), i = s ? { tipo: s.tipo, tam: s.datos.length, trozos: Math.ceil(s.datos.length / MAX.trozo) } : bd.uno('SELECT * FROM imagenes WHERE id = ?', x.imagen); if (!i) { x.imagen = null; continue; }
      if (ocupa(yo) + i.tam > MAX.porPersona) throw new Fallo(409, 'No te queda sitio para más imágenes. Borra algún concurso.');
      x.imagen = Number(bd.haz('INSERT INTO imagenes (concurso, autor, tipo, trozos, tam, creada) VALUES (?, ?, ?, ?, ?, ?)', nuevo, yo.id, i.tipo, i.trozos, i.tam, Date.now()).lastInsertRowid);
      if (s) for (let k = 0; k < i.trozos; k++) bd.haz('INSERT INTO trozos VALUES (?, ?, ?)', x.imagen, k, s.datos.slice(k * MAX.trozo, (k + 1) * MAX.trozo));
      else bd.haz('INSERT INTO trozos SELECT ?, i, datos FROM trozos WHERE imagen = ?', x.imagen, i.id);
    }
    bd.haz('UPDATE concursos SET datos = ? WHERE id = ?', JSON.stringify(datos), nuevo);
    return { id: nuevo };
  }));
  ruta('POST', '/concurso/:n/borrar', 1, ({ yo }, id) => {
    mio(yo, id); const usadas = new Set(enUso());
    bd.junto(() => { bd.haz('DELETE FROM concursos WHERE id = ?', id); for (const i of bd.todos('SELECT id FROM imagenes WHERE concurso = ?', id)) if (!usadas.has(i.id)) quita(i.id); });
    return { ok: true };
  });

  /* ---------- editar, por piezas ---------- */
  const edita = (camino, f) => ruta('POST', '/concurso/:n' + camino, 1, ({ yo, d }, id) => { const c = mio(yo, id), r = f(c, d); guarda(c); return { ok: true, ...r }; });
  const laPrueba = (c, d, ...tipos) => { const p = c.datos.pruebas[entero(d.p, 0, c.datos.pruebas.length - 1, 'La prueba')]; if (tipos.length && !tipos.includes(p.tipo)) throw new Fallo(400, 'Esa prueba no es de ese tipo.'); return p; };
  const tablero = (camino, f) => edita(camino, (c, d) => f(c, d, laPrueba(c, d, 'tablero').categorias));
  const imagenDe = (c, d) => {
    const imagen = d.imagen ?? null; if (imagen === null) return null;
    const i = Number.isInteger(imagen) && bd.uno('SELECT * FROM imagenes WHERE id = ? AND concurso = ?', imagen, c.id); if (!i || !entera(i)) throw new Fallo(400, 'La imagen no ha llegado entera. Súbela otra vez.');
    return imagen;
  };
  const videoDe = d => {
    const v = d.video ?? null; if (v === null) return null;
    if (typeof v.id !== 'string' || !/^[\w-]{11}$/.test(v.id)) throw new Fallo(400, 'Eso no parece un vídeo de YouTube.');
    const de = entero(v.de, 0, 86399, 'El inicio del vídeo'), a = entero(v.a, 1, 86400, 'El final del vídeo'); if (a <= de) throw new Fallo(400, 'El vídeo tiene que acabar después de empezar.');
    return { id: v.id, de, a, tapado: !!v.tapado };
  };
  /** Lo que se ve: con vídeo no hay imagen. */
  const vista = (c, d) => { const video = videoDe(d); return { texto: texto(d.texto, MAX.texto), imagen: video ? null : imagenDe(c, d), video }; };
  const pista = (c, d) => ({ valor: entero(d.valor, 0, MAX.valor, 'El valor'), respuesta: texto(d.respuesta, MAX.respuesta), ...vista(c, d) });
  edita('/ajustes', (c, d) => {
    if ('nombre' in d) { const n = texto(d.nombre, MAX.nombre); if (!n) throw new Fallo(400, 'El concurso necesita un nombre.'); c.nombre = n; }
    if ('compartido' in d) c.compartido = !!d.compartido;
    if ('restar' in d) c.datos.restar = !!d.restar;
    if ('segundos' in d) { if (!SEGUNDOS.includes(d.segundos)) throw new Fallo(400, 'Ese tiempo no vale.'); c.datos.segundos = d.segundos; }
  });
  edita('/prueba/nueva', (c, d) => {
    const ps = c.datos.pruebas; if (!Object.hasOwn(TITULO, d.tipo)) throw new Fallo(400, 'Ese tipo de prueba no existe.');
    if (ps.length >= MAX.pruebas) throw new Fallo(409, `Un concurso puede tener ${MAX.pruebas} pruebas como mucho.`);
    const u = ps.findLastIndex(p => !p.reserva), i = d.tipo !== 'final' && ps[u]?.tipo === 'final' ? u : ps.length; // la final se queda al final
    ps.splice(i, 0, prueba(d.tipo, ps.filter(p => p.tipo === 'tablero').length + 1)); return { p: i };
  });
  edita('/prueba/nombre', (c, d) => { laPrueba(c, d).nombre = texto(d.nombre, MAX.categoria); });
  edita('/prueba/mover', (c, d) => { const p = laPrueba(c, d), a = entero(d.a, 0, c.datos.pruebas.length - 1, 'El sitio'); c.datos.pruebas.splice(d.p, 1); c.datos.pruebas.splice(a, 0, p); });
  edita('/prueba/borrar', (c, d) => { laPrueba(c, d); if (c.datos.pruebas.length === 1) throw new Fallo(409, 'El concurso necesita al menos una prueba.'); c.datos.pruebas.splice(d.p, 1); });
  edita('/prueba/directo', (c, d) => { laPrueba(c, d).directo = !!d.directo; });
  edita('/prueba/modo', (c, d) => {
    const p = laPrueba(c, d, 'pregunta', 'final');
    if ('modo' in d) { if (!MODOS.includes(d.modo)) throw new Fallo(400, 'Esa forma de responder no existe.'); p.modo = d.modo; }
    if ('presenta' in d) p.presenta = !!d.presenta;
    if ('reserva' in d) { if (p.tipo === 'final') throw new Fallo(400, 'La final no puede estar en reserva.'); p.reserva = !!d.reserva; }
  });
  /* las diapositivas de una presentación: texto, imagen o vídeo */
  const laminas = (camino, f) => edita('/lamina' + camino, (c, d) => f(laPrueba(c, d, 'pregunta', 'final').laminas, d, c));
  const cual = (ls, i) => entero(i, 0, ls.length - 1, 'La diapositiva');
  const deLamina = (c, d) => { const l = vista(c, d); if (!llena(l)) throw new Fallo(400, 'La diapositiva necesita un texto, una imagen o un vídeo.'); return l; };
  laminas('/nueva', (ls, d, c) => { if (ls.length >= MAX.laminas) throw new Fallo(409, `Una presentación puede tener ${MAX.laminas} diapositivas como mucho.`); ls.push(deLamina(c, d)); });
  laminas('/cambiar', (ls, d, c) => { ls[cual(ls, d.i)] = deLamina(c, d); });
  laminas('/mover', (ls, d) => { cual(ls, d.i); cual(ls, d.a); ls.splice(d.a, 0, ...ls.splice(d.i, 1)); });
  laminas('/borrar', (ls, d) => { ls.splice(cual(ls, d.i), 1); });
  edita('/pregunta', (c, d) => { Object.assign(laPrueba(c, d, 'pregunta', 'final'), pista(c, d)); });
  tablero('/tamano', (c, d, cs) => {
    const n = entero(d.categorias, 1, MAX.lado, 'Las categorías'), f = entero(d.filas, 1, MAX.lado, 'Las filas');
    const valores = cs[0].casillas.map(x => x.valor);
    while (valores.length < f) { const [a, b = 0] = valores.slice(-2).reverse(); valores.push(Math.min(MAX.valor, a + (a > b ? a - b : 100))); } // sigue la progresión: 200, 400… 600
    cs.length = Math.min(cs.length, n); while (cs.length < n) cs.push({ nombre: '', casillas: [] });
    for (const k of cs) { k.casillas.length = Math.min(k.casillas.length, f); while (k.casillas.length < f) k.casillas.push({ ...casilla(valores[k.casillas.length]), comodin: null }); }
  });
  tablero('/categoria', (c, d, cs) => { cs[entero(d.c, 0, cs.length - 1, 'La categoría')].nombre = texto(d.nombre, MAX.categoria); });
  tablero('/fila', (c, d, cs) => { const f = entero(d.f, 0, cs[0].casillas.length - 1, 'La fila'), v = entero(d.valor, 0, MAX.valor, 'El valor'); for (const k of cs) k.casillas[f].valor = v; });
  tablero('/casilla', (c, d, cs) => {
    const k = cs[entero(d.c, 0, cs.length - 1, 'La categoría')], f = entero(d.f, 0, k.casillas.length - 1, 'La fila');
    const comodin = d.comodin ?? null; if (comodin !== null && !COMODINES.includes(comodin)) throw new Fallo(400, 'Ese comodín no existe.');
    k.casillas[f] = { ...pista(c, d), comodin };
  });

  /* ---------- imágenes ---------- */
  ruta('POST', '/concurso/:n/imagen', 1, ({ yo, d }, id) => {
    mio(yo, id); limpiar();
    if (!TIPOS.includes(d.tipo)) throw new Fallo(400, 'Solo valen imágenes JPG, PNG, WebP o GIF.');
    if (!Number.isInteger(d.tam) || d.tam < 1 || d.tam > MAX.imagen) throw new Fallo(400, 'La imagen pesa demasiado.');
    if (ocupa(yo) + d.tam > MAX.porPersona) throw new Fallo(409, 'No te queda sitio para más imágenes. Borra algún concurso.');
    return { id: Number(bd.haz('INSERT INTO imagenes (concurso, autor, tipo, trozos, tam, creada) VALUES (?, ?, ?, ?, ?, ?)', id, yo.id, d.tipo, Math.ceil(d.tam / MAX.trozo), d.tam, Date.now()).lastInsertRowid), trozo: MAX.trozo };
  });
  ruta('POST', '/imagen/:n/trozo', 1, ({ yo, d }, id) => {
    const i = bd.uno('SELECT * FROM imagenes WHERE id = ? AND autor = ?', id, yo.id); if (!i) throw new Fallo(404, 'Esa imagen no existe.');
    entero(d.i, 0, i.trozos - 1, 'El trozo');
    const toca = d.i < i.trozos - 1 ? MAX.trozo : i.tam - MAX.trozo * (i.trozos - 1);
    if (typeof d.datos !== 'string' || d.datos.length !== toca || !/^[A-Za-z0-9+/]*={0,2}$/.test(d.datos)) throw new Fallo(400, 'La imagen ha llegado mal. Súbela otra vez.');
    bd.haz('INSERT OR IGNORE INTO trozos VALUES (?, ?, ?)', id, d.i, d.datos);
    return { ok: true };
  });
  // solo la ve quien la subió, el host que la está jugando, o todos mientras está en pantalla: así nadie la adelanta
  ruta('GET', '/imagen/:n', 1, ({ yo }, id) => {
    if (DIBUJOS.has(id) && seVe(yo.id, id)) return DIBUJOS.get(id);
    const i = bd.uno('SELECT * FROM imagenes WHERE id = ?', id);
    if (!i || !entera(i) || (i.autor !== yo.id && !seVe(yo.id, id))) throw new Fallo(404, 'Esa imagen no está disponible.');
    return contenido(i);
  });

  /** Una copia del concurso para jugarla: si luego lo editan, la partida en marcha no cambia. */
  return (yo, id) => {
    const c = visible(yo, id), pruebas = structuredClone(c.datos.pruebas).filter(p => pistas(p).some(llena)); // las vacías no se juegan
    if (!pruebas.length) throw new Fallo(409, 'Ese concurso todavía no tiene ninguna pista.');
    for (const p of pruebas) if (p.presenta) p.laminas = p.laminas.filter(llena);
    const [orden, reserva] = [false, true].map(r => pruebas.filter(p => !!p.reserva === r));
    if (!orden.length) throw new Fallo(409, 'Ese concurso solo tiene preguntas en reserva.');
    return { id, nombre: c.nombre, restar: c.datos.restar, segundos: c.datos.segundos || 0, pruebas: orden, reserva };
  };
}
