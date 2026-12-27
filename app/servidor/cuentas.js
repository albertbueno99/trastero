import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';

const derivar = promisify(scrypt);
export const codigo = (n = 18) => randomBytes(n).toString('base64url');
export const huella = t => createHash('sha256').update(String(t)).digest('hex');
export async function cifrar(clave) {
  const sal = randomBytes(16);
  return sal.toString('hex') + ':' + (await derivar(clave, sal, 64)).toString('hex');
}
export async function coincide(clave, guardada) {
  // sin usuario también se calcula, para que no se note por el tiempo si el nombre existe
  const [sal, h] = (guardada || '00:' + '00'.repeat(64)).split(':');
  return timingSafeEqual(await derivar(String(clave), Buffer.from(sal, 'hex'), 64), Buffer.from(h, 'hex')) && !!guardada;
}
export const llave = nombre => nombre.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();

/** Freno a quien prueba contraseñas. */
export function freno(maximo, ventana) {
  const m = new Map();
  return {
    pasa(k) { const x = m.get(k); if (x && x.hasta < Date.now()) { m.delete(k); return true; } return !x || x.n < maximo; },
    falla(k) { if (m.size > 5000) m.clear(); const x = m.get(k) || { n: 0 }; x.n++; x.hasta = Date.now() + ventana; m.set(k, x); },
    limpia(k) { m.delete(k); }
  };
}
