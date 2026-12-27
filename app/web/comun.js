/* Piezas compartidas por todas las pantallas. */
'use strict';
const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const h = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mmss = s => { s = Math.max(0, Math.floor(s || 0)); const m = Math.floor(s / 60); return (m >= 60 ? Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
const cuantas = (n, una, varias) => n + ' ' + (n === 1 ? una : varias);
const lista = v => v.length < 2 ? v.join('') : v.slice(0, -1).join(', ') + (/^h?i(?!e)/i.test(v.at(-1)) ? ' e ' : ' y ') + v.at(-1);
/** Cambia el contenido solo si es distinto: no se pierde el foco con cada aviso del servidor. */
function pon(el, html) { if (el && el._html !== html) { el._html = html; el.innerHTML = html; return true; } return false; }

/* ---------- servidor ---------- */
async function api(metodo, ruta, datos) {
  const o = { method: metodo, headers: { 'X-Kofufu': '1' } };
  if (datos instanceof Blob) o.body = datos;
  else if (metodo !== 'GET') { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(datos || {}); }
  let r, j = {};
  try { r = await fetch('/api' + ruta, o); } catch { throw new Error('No hay conexión. Revisa tu internet y prueba otra vez.'); }
  try { j = await r.json(); } catch { /* respuesta que no es nuestra */ }
  if (!r.ok) {
    if (r.status === 401 && yo) { yo = null; location.assign('/entrar?a=' + encodeURIComponent(location.pathname)); }
    throw Object.assign(new Error(j.error || 'El servidor no responde ahora mismo. Prueba en unos segundos.'), { motivo: j.motivo, estado: r.status });
  }
  return j;
}
const leer = ruta => api('GET', ruta), enviar = (ruta, datos) => api('POST', ruta, datos);

/** Bloquea el botón mientras trabaja y enseña el error si lo hay. */
async function conBoton(b, f) {
  if (b.disabled) return;
  b.disabled = true; b.setAttribute('aria-busy', 'true');
  try { return await f(); } catch (e) { aviso(e.message, true); } finally { b.disabled = false; b.removeAttribute('aria-busy'); }
}

/* ---------- avisos y diálogos ---------- */
let relojAviso;
function aviso(texto, malo) {
  const t = $('#toast'); clearTimeout(relojAviso);
  t.textContent = texto; t.dataset.malo = malo ? 1 : 0; t.classList.add('ver');
  relojAviso = setTimeout(() => t.classList.remove('ver'), malo ? 6000 : 3200);
}
function dialogo(titulo, html) {
  const d = document.createElement('dialog');
  d.className = 'dialogo'; d.setAttribute('aria-label', titulo);
  d.innerHTML = `<div class="dia"><header><h2>${h(titulo)}</h2><button type="button" class="quitar" data-cerrar aria-label="Cerrar">${I.x}</button></header>${html}</div>`;
  document.body.append(d); d.showModal();
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-cerrar]')) d.close(); });
  d.addEventListener('close', () => d.remove());
  return d;
}
function confirmar(titulo, texto, si) {
  return new Promise(ok => {
    const d = dialogo(titulo, `<p>${h(texto)}</p><div class="dia-b"><button type="button" class="btn sec" data-cerrar>Cancelar</button><button type="button" class="btn pri" data-si>${h(si)}</button></div>`);
    let r = false;
    $('[data-si]', d).onclick = () => { r = true; d.close(); };
    d.addEventListener('close', () => ok(r));
  });
}
const enlaceHTML = (url, id) => `<div class="campo"><input id="${id}" readonly value="${h(url)}" aria-label="Enlace"><button type="button" class="btn pri" data-copiar="${id}">${I.copiar}Copiar</button></div>`;
async function copiar(id) {
  const c = $('#' + id); c.focus(); c.select();
  try { await navigator.clipboard.writeText(c.value); } catch { document.execCommand('copy'); }
  aviso('Enlace copiado.');
}

/* ---------- imágenes ---------- */
async function encoger(archivo, w, al) {
  let b;
  try { b = await createImageBitmap(archivo); } catch { throw new Error('No se puede leer esa imagen. Prueba con una JPG o PNG.'); }
  const c = document.createElement('canvas'), e = Math.max(w / b.width, al / b.height);
  c.width = w; c.height = al;
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  x.drawImage(b, (w - b.width * e) / 2, (al - b.height * e) / 2, b.width * e, b.height * e);
  return new Promise(r => c.toBlob(r, 'image/jpeg', .88));
}
const azar = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const TINTAS = [['#3d1f7a', '#8d5cf0', '#ffa02e'], ['#8a3b00', '#ffa02e', '#f7f0ff'], ['#191036', '#5c3bb0', '#c3a2ff'], ['#7a1f5c', '#ff5470', '#ffd9a8'], ['#14403a', '#3fa98c', '#f7f0ff']];
const hechas = {};
/** Dibujo propio para partidas sin portada y canciones tapadas. */
function lamina(n) {
  if (hechas[n]) return hechas[n];
  const w = 640, al = 360, c = document.createElement('canvas'), x = c.getContext('2d'), r = azar(n * 7919 + 13), col = TINTAS[n % TINTAS.length];
  c.width = w; c.height = al;
  const g = x.createLinearGradient(0, 0, w * .4, al); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]); x.fillStyle = g; x.fillRect(0, 0, w, al);
  if (n % 3 === 0) {
    const cx = w * (.3 + r() * .4), cy = al * .58;
    for (let i = 0; i < 22; i++) { const a = i / 22 * 6.2832, b = (i + 1) / 22 * 6.2832; x.fillStyle = i % 2 ? col[0] : col[1]; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * 800, cy + Math.sin(a) * 800); x.lineTo(cx + Math.cos(b) * 800, cy + Math.sin(b) * 800); x.fill(); }
    x.fillStyle = col[2]; x.beginPath(); for (let i = 0; i < 24; i++) { const q = i % 2 ? 58 : 104; x.lineTo(cx + Math.cos(i / 24 * 6.2832) * q, cy + Math.sin(i / 24 * 6.2832) * q); } x.fill();
  } else if (n % 3 === 1) {
    for (let i = 0; i < 7; i++) { x.fillStyle = i % 2 ? col[1] : col[2]; x.globalAlpha = .18 + i * .08; x.beginPath(); x.moveTo(0, al); for (let p = 0; p <= w; p += 8) x.lineTo(p, 80 + i * 42 + Math.sin(p / (60 + i * 9) + i * 1.7 + n) * (26 - i)); x.lineTo(w, al); x.fill(); }
  } else for (let i = 10; i > 0; i--) { x.fillStyle = col[i % 3]; x.beginPath(); x.arc(w * .62, al * .5, i * 30, 0, 7); x.fill(); }
  return (hechas[n] = c.toDataURL('image/jpeg', .85));
}
const portadaDe = p => p.portada ? '/fotos/' + p.portada : lamina(p.id);
const mini = v => `https://i.ytimg.com/vi/${v}/hqdefault.jpg`;
/** Cambia la miniatura por la grande cuando YouTube la tiene. */
function mejorar(el, video) { const i = new Image(); i.onload = () => { if (i.naturalWidth > 480) el.style.setProperty('--img', `url(${i.src})`); }; i.src = `https://i.ytimg.com/vi/${video}/hq720.jpg`; }
const imagenDe = c => c.tapar ? lamina(c.id) : mini(c.video);
const lam = url => `<div class="lam" style="--img:url(${url})"></div>`;

const AV = [['#ffa02e', '#3a1c00'], ['#c3a2ff', '#230f52'], ['#58c7a0', '#0d3326'], ['#ff7f93', '#4a0716'], ['#6aa5f8', '#0f2747'], ['#f3dc6b', '#3b3000'], ['#f58a5b', '#451a08'], ['#e3d6ff', '#2c1659']];
const BOCAS = ['M20 39q10 9 20 0', 'M22 41h16', 'M22 38q8 12 16 0z', 'M24 42q6-6 12 0', 'M20 38q10 11 20 0z', 'M26 41a4 4 0 1 0 8 0a4 4 0 1 0-8 0'];
const GORROS = ['<path d="M8 20Q30-6 52 20z"/>', '<path d="M12 25h16v8H12zM32 25h16v8H32z" opacity=".9"/>', '<circle cx="12" cy="10" r="9"/><circle cx="48" cy="10" r="9"/>', '<path d="M10 16l10-14 10 10L40 2l10 14z"/>', '<path d="M6 60V22Q30-12 54 22v38h-8V26H14v34z"/>', '<path d="M4 18h52v6H4zM14 18Q30-4 46 18z"/>'];
/** Foto del jugador o, si no tiene, una cara dibujada que siempre es la misma. */
function avatar(u) {
  if (u.foto) return `<img class="av" src="/fotos/${h(u.foto)}" alt="" width="40" height="40">`;
  const c = AV[u.id % 8], b = BOCAS[(u.id * 5) % 6], g = (u.id + Math.floor(u.id / 6)) % 6, lleno = b.endsWith('z');
  return `<svg class="av" viewBox="0 0 60 60" aria-hidden="true"><rect width="60" height="60" fill="${c[0]}"/><g fill="${c[1]}">${GORROS[g]}${g === 1 ? '' : '<circle cx="22" cy="29" r="3.2"/><circle cx="38" cy="29" r="3.2"/>'}</g><path d="${b}" fill="${lleno ? c[1] : 'none'}" stroke="${c[1]}" stroke-width="3" stroke-linecap="round"/></svg>`;
}

const svg = (d, o = '') => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" ${o}>${d}</svg>`;
const I = {
  play: svg('<path d="M7 4.5v15l13-7.5z" fill="currentColor" stroke="none"/>'),
  pausa: svg('<path d="M6 4.500h4.400v15H6zM13.600 4.500H18v15h-4.400z" fill="currentColor" stroke="none"/>'),
  ojo: svg('<path d="M3 12s3.4-6 9-6 9 6 9 6-3.4 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.6"/><path class="tacha" d="M4 20L20 4"/>'),
  mas: svg('<path d="M12 5v14M5 12h14"/>', 'stroke-width="2.6"'),
  ok: svg('<path d="M5 12.5l4.600 4.600L19 7.500"/>'),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  sonido: svg('<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" stroke="none"/><path d="M16 9q2.400 3 0 6M18.600 6.500q4.600 5.500 0 11"/>'),
  mudo: svg('<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" stroke="none"/><path d="M16.500 9.500l5 5M21.500 9.500l-5 5"/>'),
  candado: svg('<path d="M8 11V8a4 4 0 0 1 8 0v3"/><rect x="5" y="11" width="14" height="9" rx="1" fill="currentColor" stroke="none"/>'),
  copiar: svg('<path d="M9 9h10v11H9zM15 9V4H5v11h4"/>'),
  ajustes: svg('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.600"/><circle cx="8" cy="17" r="2.600"/>'),
  emote: svg('<circle cx="12" cy="12" r="9"/><path d="M8 14q4 4.500 8 0"/><path d="M8.800 9.200v.6M15.200 9.200v.6" stroke-width="2.800"/>'),
  menu: svg('<path d="M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.500 13.500H20V20h-6.500z" fill="currentColor" stroke="none"/>'),
  foto: svg('<path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3.200"/>')
};
