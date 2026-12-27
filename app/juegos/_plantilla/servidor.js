/* La parte de servidor de tu juego. Es opcional: si te basta con el guardado, borra este archivo.
   Recibe sus herramientas y declara sus rutas, que quedan en /api/<tu carpeta>/... */
export default function ({ ruta, bd, emitir, Fallo }) {
  // Tu base de datos es un archivo SQLite solo tuyo. Crea aquí tus tablas.
  bd.crear('CREATE TABLE IF NOT EXISTS pulsaciones (usuario INTEGER PRIMARY KEY, n INTEGER NOT NULL)');

  // ruta(método, camino, nivel, función). Nivel: 0 cualquiera, 1 con cuenta, 3 solo el administrador.
  ruta('GET', '/total', 1, () => ({ total: bd.uno('SELECT COALESCE(SUM(n), 0) AS t FROM pulsaciones').t }));

  // En un POST, lo que mande la página llega en d. Quien llama está en yo: { id, nombre, foto, admin }.
  ruta('POST', '/pulsar', 1, ({ yo, d }) => {
    if (d.trampa) throw new Fallo(400, 'Así no vale.'); // un error con mensaje para la página
    bd.haz('INSERT INTO pulsaciones VALUES (?, 1) ON CONFLICT DO UPDATE SET n = n + 1', yo.id);
    const n = bd.uno('SELECT n FROM pulsaciones WHERE usuario = ?', yo.id).n;
    // el guardado genérico vive en la tabla _guardado: usuario, datos (JSON) y cambiado
    bd.haz('INSERT INTO _guardado VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET datos = excluded.datos, cambiado = excluded.cambiado', yo.id, JSON.stringify({ pulsaciones: n }), Date.now());
    emitir({ quien: yo.id }); // avisa a todos los que tengan el juego abierto
    return { n };
  });
}
