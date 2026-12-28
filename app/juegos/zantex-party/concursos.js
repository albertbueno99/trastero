/* Los concursos que crea la gente y sus imágenes.
   Un concurso es una lista de pruebas; de momento solo hay una, el tablero. Se guarda por piezas
   (una casilla, una categoría...) porque el sitio no deja mandar más de 20 KB de una vez;
   por lo mismo, las imágenes llegan en trozos de texto en base64. */
const MAX = { lado: 8, texto: 400, respuesta: 150, categoria: 40, nombre: 60, valor: 100000, concursos: 50, trozo: 19000, imagen: 2.8e6, porPersona: 60e6 };
const TIPOS = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const HORA = 36e5;

const casilla = (valor, texto = '', respuesta = '') => ({ valor, texto, respuesta, imagen: null });
const deEjemplo = (nombre, ...ps) => ({ nombre, casillas: ps.map(([t, r], i) => casilla((i + 1) * 100, t, r)) });
const EJEMPLO = { id: 0, autor: null, nombre: 'Concurso de ejemplo', compartido: 1, datos: { restar: true, pruebas: [{ tipo: 'tablero', categorias: [
  deEjemplo('Cine', ['Película de Pixar en la que los juguetes cobran vida cuando nadie los mira.', 'Toy Story'], ['Dirigió «Volver», «Todo sobre mi madre» y «Dolor y gloria».', 'Pedro Almodóvar'], ['Película surcoreana que en 2020 ganó el Óscar a la mejor película.', 'Parásitos']),
  deEjemplo('Videojuegos', ['Personaje de Nintendo con gorra roja que apareció por primera vez en «Donkey Kong».', 'Mario'], ['Juego de encajar piezas que caen, creado por Alekséi Pázhitnov en 1984.', 'Tetris'], ['Reino en el que transcurren muchos de los juegos de «The Legend of Zelda».', 'Hyrule']),
  deEjemplo('Geografía', ['Río que pasa por Zaragoza y desemboca en el Mediterráneo.', 'El Ebro'], ['Capital de Australia.', 'Canberra'], ['El lago más profundo del mundo.', 'El Baikal']),
  deEjemplo('Música', ['Grupo de Liverpool formado por John, Paul, George y Ringo.', 'The Beatles'], ['Cantante de «Malamente» y «Despechá».', 'Rosalía'], ['Compositor de «Las cuatro estaciones».', 'Antonio Vivaldi'])
] }] } };

export const llena = c => !!(c.texto || c.imagen);
const todas = datos => datos.pruebas.flatMap(p => p.categorias.flatMap(c => c.casillas));
export const imagenesDe = categorias => categorias.flatMap(c => c.casillas).map(c => c.imagen).filter(Boolean);

/** enUso(): las imágenes de la partida en marcha, que no se pueden borrar. enPantalla(): la que se está viendo. */
export function abrirConcursos({ ruta, bd, usuario, Fallo, enUso, enPantalla }) {
  bd.crear(`
    CREATE TABLE IF NOT EXISTS concursos (id INTEGER PRIMARY KEY, autor INTEGER NOT NULL, nombre TEXT NOT NULL, compartido INTEGER NOT NULL DEFAULT 0, datos TEXT NOT NULL, cambiado INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS imagenes (id INTEGER PRIMARY KEY, concurso INTEGER NOT NULL, autor INTEGER NOT NULL, tipo TEXT NOT NULL, trozos INTEGER NOT NULL, tam INTEGER NOT NULL, creada INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS trozos (imagen INTEGER NOT NULL, i INTEGER NOT NULL, datos TEXT NOT NULL, PRIMARY KEY (imagen, i));
  `);
  const abierto = c => c && { ...c, datos: JSON.parse(c.datos) };
  const busca = id => id === 0 ? EJEMPLO : abierto(bd.uno('SELECT * FROM concursos WHERE id = ?', id));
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
  /** Borra las imágenes que ya no usa nadie. Las recién subidas se respetan: puede que aún no estén puestas. */
  function limpiar() {
    const usadas = new Set(enUso()); for (const c of bd.todos('SELECT datos FROM concursos')) for (const x of todas(JSON.parse(c.datos))) if (x.imagen) usadas.add(x.imagen);
    for (const i of bd.todos('SELECT id FROM imagenes WHERE creada < ?', Date.now() - HORA)) if (!usadas.has(i.id)) quita(i.id);
  }
  limpiar();

  ruta('GET', '/concursos', 1, ({ yo }) => {
    const ficha = c => { const t = todas(c.datos); return { id: c.id, nombre: c.nombre, compartido: !!c.compartido, mio: c.autor === yo.id, autor: c.autor ? usuario(c.autor)?.nombre || 'Alguien' : null, casillas: t.length, llenas: t.filter(llena).length }; };
    return { concursos: [...bd.todos('SELECT * FROM concursos WHERE autor = ? OR compartido = 1 ORDER BY autor = ? DESC, cambiado DESC', yo.id, yo.id).map(abierto), EJEMPLO].map(ficha) };
  });
  ruta('POST', '/concursos', 1, ({ yo, d }) => {
    const vacia = () => ({ nombre: '', casillas: [100, 200, 300, 400, 500].map(v => casilla(v)) });
    return { id: crea(yo, texto(d.nombre, MAX.nombre) || 'Concurso sin nombre', { restar: true, pruebas: [{ tipo: 'tablero', categorias: Array.from({ length: 5 }, vacia) }] }) };
  });
  ruta('GET', '/concurso/:n', 1, ({ yo }, id) => { const c = mio(yo, id); return { id, nombre: c.nombre, compartido: !!c.compartido, restar: c.datos.restar, categorias: c.datos.pruebas[0].categorias }; });
  ruta('POST', '/concurso/:n/duplicar', 1, ({ yo }, id) => bd.junto(() => {
    const c = visible(yo, id), datos = structuredClone(c.datos), nuevo = crea(yo, texto('Copia de ' + c.nombre, MAX.nombre), datos);
    for (const x of todas(datos)) if (x.imagen) {
      const i = bd.uno('SELECT * FROM imagenes WHERE id = ?', x.imagen); if (!i) { x.imagen = null; continue; }
      if (ocupa(yo) + i.tam > MAX.porPersona) throw new Fallo(409, 'No te queda sitio para más imágenes. Borra algún concurso.');
      x.imagen = Number(bd.haz('INSERT INTO imagenes (concurso, autor, tipo, trozos, tam, creada) VALUES (?, ?, ?, ?, ?, ?)', nuevo, yo.id, i.tipo, i.trozos, i.tam, Date.now()).lastInsertRowid);
      bd.haz('INSERT INTO trozos SELECT ?, i, datos FROM trozos WHERE imagen = ?', x.imagen, i.id);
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
  const edita = (camino, f) => ruta('POST', '/concurso/:n' + camino, 1, ({ yo, d }, id) => { const c = mio(yo, id); f(c, d, c.datos.pruebas[0].categorias); guarda(c); return { ok: true }; });
  edita('/ajustes', (c, d) => {
    if ('nombre' in d) { const n = texto(d.nombre, MAX.nombre); if (!n) throw new Fallo(400, 'El concurso necesita un nombre.'); c.nombre = n; }
    if ('compartido' in d) c.compartido = !!d.compartido;
    if ('restar' in d) c.datos.restar = !!d.restar;
  });
  edita('/tamano', (c, d, cs) => {
    const n = entero(d.categorias, 1, MAX.lado, 'Las categorías'), f = entero(d.filas, 1, MAX.lado, 'Las filas');
    const valores = Array.from({ length: f }, (_, i) => cs[0].casillas[i]?.valor ?? (i + 1) * 100);
    cs.length = Math.min(cs.length, n); while (cs.length < n) cs.push({ nombre: '', casillas: [] });
    for (const k of cs) { k.casillas.length = Math.min(k.casillas.length, f); while (k.casillas.length < f) k.casillas.push(casilla(valores[k.casillas.length])); }
  });
  edita('/categoria', (c, d, cs) => { cs[entero(d.c, 0, cs.length - 1, 'La categoría')].nombre = texto(d.nombre, MAX.categoria); });
  edita('/fila', (c, d, cs) => { const f = entero(d.f, 0, cs[0].casillas.length - 1, 'La fila'), v = entero(d.valor, 0, MAX.valor, 'El valor'); for (const k of cs) k.casillas[f].valor = v; });
  edita('/casilla', (c, d, cs) => {
    const k = cs[entero(d.c, 0, cs.length - 1, 'La categoría')], f = entero(d.f, 0, k.casillas.length - 1, 'La fila'), imagen = d.imagen ?? null;
    if (imagen !== null) { const i = Number.isInteger(imagen) && bd.uno('SELECT * FROM imagenes WHERE id = ? AND concurso = ?', imagen, c.id); if (!i || !entera(i)) throw new Fallo(400, 'La imagen no ha llegado entera. Súbela otra vez.'); }
    k.casillas[f] = { valor: entero(d.valor, 0, MAX.valor, 'El valor'), texto: texto(d.texto, MAX.texto), respuesta: texto(d.respuesta, MAX.respuesta), imagen };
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
  // solo la ve quien la subió, o todos mientras está en pantalla: así nadie la adelanta
  ruta('GET', '/imagen/:n', 1, ({ yo }, id) => {
    const i = bd.uno('SELECT * FROM imagenes WHERE id = ?', id);
    if (!i || !entera(i) || (i.autor !== yo.id && enPantalla() !== id)) throw new Fallo(404, 'Esa imagen no está disponible.');
    return { tipo: i.tipo, datos: bd.todos('SELECT datos FROM trozos WHERE imagen = ? ORDER BY i', id).map(t => t.datos).join('') };
  });

  /** Una copia del concurso para jugarla: si luego lo editan, la partida en marcha no cambia. */
  return (yo, id) => {
    const c = visible(yo, id), categorias = structuredClone(c.datos.pruebas[0].categorias);
    if (!todas(c.datos).some(llena)) throw new Fallo(409, 'Ese concurso todavía no tiene ninguna pista.');
    return { id, nombre: c.nombre, restar: c.datos.restar, categorias };
  };
}
