import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const envolver = bd => {
  const hechas = new Map(), q = s => { let p = hechas.get(s); if (!p) hechas.set(s, p = bd.prepare(s)); return p; };
  return {
    uno: (s, ...a) => q(s).get(...a), todos: (s, ...a) => q(s).all(...a), haz: (s, ...a) => q(s).run(...a),
    junto(f) { bd.exec('BEGIN IMMEDIATE'); try { const r = f(); bd.exec('COMMIT'); return r; } catch (e) { bd.exec('ROLLBACK'); throw e; } },
    cerrar: () => bd.close()
  };
};
/** La base de datos de un juego añadido: un archivo suyo, aparte de las cuentas. */
export function abrirJuego(dir, id) {
  mkdirSync(join(dir, 'juegos'), { recursive: true });
  const bd = new DatabaseSync(join(dir, 'juegos', id + '.db'));
  bd.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 4000; CREATE TABLE IF NOT EXISTS _guardado (usuario INTEGER PRIMARY KEY, datos TEXT NOT NULL, cambiado INTEGER NOT NULL);');
  return { ...envolver(bd), crear: sql => bd.exec(sql) };
}
export function abrir(dir) {
  mkdirSync(join(dir, 'fotos'), { recursive: true });
  const bd = new DatabaseSync(join(dir, 'kofufu.db'));
  bd.exec(`
    PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000;
    CREATE TABLE IF NOT EXISTS usuarios (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, llave TEXT NOT NULL UNIQUE, clave TEXT NOT NULL, admin INTEGER NOT NULL DEFAULT 0, foto TEXT, creado INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sesiones (huella TEXT PRIMARY KEY, usuario INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, caduca INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS recuperaciones (huella TEXT PRIMARY KEY, usuario INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, caduca INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS partidas (id INTEGER PRIMARY KEY, titulo TEXT NOT NULL, etiqueta TEXT NOT NULL, portada TEXT, estado TEXT NOT NULL DEFAULT 'abierta', fase TEXT, cruce INTEGER, creada INTEGER NOT NULL, jugada INTEGER);
    CREATE TABLE IF NOT EXISTS invitaciones (codigo TEXT PRIMARY KEY, partida INTEGER REFERENCES partidas ON DELETE CASCADE, nota TEXT, usos INTEGER NOT NULL DEFAULT 0, maximo INTEGER, caduca INTEGER NOT NULL, creada INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS jugadores (partida INTEGER NOT NULL REFERENCES partidas ON DELETE CASCADE, usuario INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, activo INTEGER NOT NULL DEFAULT 1, listo INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (partida, usuario));
    CREATE TABLE IF NOT EXISTS canciones (id INTEGER PRIMARY KEY, partida INTEGER NOT NULL REFERENCES partidas ON DELETE CASCADE, usuario INTEGER NOT NULL REFERENCES usuarios, video TEXT NOT NULL, titulo TEXT NOT NULL, origen TEXT NOT NULL, yt TEXT, duracion INTEGER, tapar INTEGER NOT NULL DEFAULT 0, estado TEXT NOT NULL DEFAULT 'ok', duda INTEGER, sonada INTEGER NOT NULL DEFAULT 0, creada INTEGER NOT NULL, bolsa INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX IF NOT EXISTS canciones_partida ON canciones (partida);
    CREATE TABLE IF NOT EXISTS cruces (id INTEGER PRIMARY KEY, partida INTEGER NOT NULL REFERENCES partidas ON DELETE CASCADE, ronda INTEGER NOT NULL, pos INTEGER NOT NULL, a INTEGER, b INTEGER, gana INTEGER, moneda INTEGER, directa INTEGER NOT NULL DEFAULT 0, UNIQUE (partida, ronda, pos));
    CREATE TABLE IF NOT EXISTS votos (cruce INTEGER NOT NULL REFERENCES cruces ON DELETE CASCADE, usuario INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, lado TEXT NOT NULL, PRIMARY KEY (cruce, usuario));
    CREATE TABLE IF NOT EXISTS pokemon_tablas (usuario INTEGER PRIMARY KEY REFERENCES usuarios ON DELETE CASCADE, datos TEXT NOT NULL, cambiada INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS dobles (partida INTEGER NOT NULL REFERENCES partidas ON DELETE CASCADE, usuario INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, cruce INTEGER NOT NULL REFERENCES cruces ON DELETE CASCADE, PRIMARY KEY (partida, usuario));
    CREATE TABLE IF NOT EXISTS porras (cruce INTEGER NOT NULL REFERENCES cruces ON DELETE CASCADE, usuario INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, lado TEXT NOT NULL, PRIMARY KEY (cruce, usuario));
  `);
  // bolsa: 0 es de la lista, 1 está en la bolsa de reserva, 2 salió de la bolsa para llenar el cuadro
  if (!bd.prepare('PRAGMA table_info(canciones)').all().some(c => c.name === 'bolsa')) bd.exec('ALTER TABLE canciones ADD COLUMN bolsa INTEGER NOT NULL DEFAULT 0');
  const hechas = new Map();
  const q = s => { let p = hechas.get(s); if (!p) hechas.set(s, p = bd.prepare(s)); return p; };
  return {
    uno: (s, ...a) => q(s).get(...a), todos: (s, ...a) => q(s).all(...a), haz: (s, ...a) => q(s).run(...a),
    junto(f) { bd.exec('BEGIN IMMEDIATE'); try { const r = f(); bd.exec('COMMIT'); return r; } catch (e) { bd.exec('ROLLBACK'); throw e; } },
    cerrar: () => bd.close()
  };
}
