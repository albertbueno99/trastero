/* Equipos Pokémon: marcas los juegos que has jugado, pones tu equipo en cada uno
   y sale una tabla que se descarga como imagen. Los datos vienen de datos.json
   (lo genera herramientas/pokemon_datos.py) y las imágenes, de los sprites de PokéAPI. */
'use strict';
let yo = null, D = null, turno = 0;
const app = $('#app'), SITIO = document.body.dataset.sitio;
const IMG = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';
const sprite = n => `${IMG}${n}.png`, grande = p => `${IMG}other/home/${p.s ? 'shiny/' : ''}${p.m || p.f || p.n}.png`;
const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const ESTRELLA = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6.200 6.600.800-4.900 4.600 1.300 6.600L12 17.400l-5.900 3.300 1.300-6.600L2.500 9.500l6.600-.800z" fill="currentColor" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/></svg>';
const sinTildes = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const num = n => 'N.º ' + String(n).padStart(4, '0');
const nombre = n => D.pk[n - 1];
/** Nombre de lo que hay en un hueco, contando su forma o su megaevolución. */
const nom = p => p.m || p.f ? D.formas[p.m || p.f][1] : nombre(p.n);
let deEspecie = null;
/** Formas de esa especie que existen en ese juego: las fijas (combate = false) o las megas y Gigamax. */
function formasDe(n, j, combate) {
  if (!deEspecie) { deEspecie = {}; for (const [id, f] of Object.entries(D.formas)) (deEspecie[f[0]] ||= []).push(+id); }
  return (deEspecie[n] || []).filter(id => !!D.formas[id][3] === combate && D.formas[id][2].includes(j.grupo));
}
const tipoMega = id => { const t = D.formas[id][1]; return t.includes('Gigamax') ? 'Gigamax' : t.startsWith('Mega-') ? 'Mega' : t.startsWith('Ultra') ? 'Ultra' : 'Primigenio'; };
const juego = id => D.juegos.find(j => j.id === id);
const titulo = t => { document.title = t ? t + ' · Equipos Pokémon' : 'Equipos Pokémon'; };

/* ---------- datos ---------- */
const listas = {}, fichas = {};
/** Los Pokémon que existen en ese juego, por número. */
function enJuego(j) {
  return listas[j.grupo] ||= D.grupos[j.grupo].split(',').flatMap(t => { const [a, b = a] = t.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); });
}
let claves = null;
const clavesDe = n => (claves ||= D.pk.map((x, i) => [sinTildes(x), sinTildes(D.en[i + 1] || '')]))[n - 1];

/* ---------- navegación ---------- */
const RUTAS = [[/^\/pokemon\/?$/, vEditor], [/^\/pokemon\/tabla$/, v => vTabla(v, yo.id)], [/^\/pokemon\/de\/(\d+)$/, (v, id) => vTabla(v, +id)]];
function ir(u, reemplaza) { history[reemplaza ? 'replaceState' : 'pushState'](null, '', u); return pintar(); }
async function pintar() {
  const mio = ++turno; $$('dialog').forEach(d => d.close());
  const r = RUTAS.find(x => x[0].test(location.pathname));
  if (!r) return vNada('Esta página no existe', 'Puede que el enlace esté incompleto.');
  try { await r[1](() => mio === turno, ...location.pathname.match(r[0]).slice(1)); }
  catch (e) { if (mio === turno) vNada('No se puede abrir', e.message); }
}
addEventListener('popstate', pintar);
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="/pokemon"]');
  if (a && !a.target && !a.download && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) { e.preventDefault(); ir(a.getAttribute('href')); }
});
const cabecera = (extra = '') => `<header class="cab"><a class="cab-m" href="/" aria-label="Volver al menú de ${h(SITIO)}" title="Menú">${I.menu}</a><a class="marca" href="/pokemon"><i aria-hidden="true"></i>Equipos Pokémon</a><span class="cab-d">${extra}<a href="/perfil" aria-label="Tu perfil">${avatar(yo)}</a></span></header>`;
function vNada(t, p) { titulo(t); app.innerHTML = `${cabecera()}<main><section class="vacia"><h1>${h(t)}</h1><p>${h(p)}</p><a class="btn pri" href="/pokemon">Ir a tus equipos</a></section></main>`; }

/* ---------- editor ---------- */
async function vEditor(vale) {
  const r = await leer('/pokemon'); if (!vale()) return;
  const mios = r.juegos, logos = new Set(r.logos); let reloj = 0, pendiente = false, guardando = false;
  titulo('');
  app.innerHTML = `${cabecera('<span class="estado" role="status"></span>')}<main>
    <div class="arriba"><div><h1>Tus equipos</h1><p>Marca los juegos que has jugado y pon el equipo que llevaste en cada uno. Se guarda solo.</p></div><div class="fila-b"><a class="btn pri" href="/pokemon/tabla">Ver mi tabla</a></div></div>
    <div id="gens"></div>
    ${r.grupo.some(g => g.id !== yo.id) ? `<section class="gen"><h2>Las tablas del grupo</h2><div class="grupo">${r.grupo.filter(g => g.id !== yo.id).map(g => `<a href="/pokemon/de/${g.id}">${avatar(g)}<span>${h(g.nombre)}<small>${cuantas(g.juegos, 'juego', 'juegos')}</small></span></a>`).join('')}</div></section>` : ''}</main>`;
  const estado = (t, mal) => { const e = $('.estado'); if (!e) return; e.textContent = t; if (mal) e.dataset.mal = 1; else delete e.dataset.mal; };

  function guardar() {
    pendiente = true; estado('Guardando'); clearTimeout(reloj);
    reloj = setTimeout(async function manda() {
      if (guardando) return; guardando = true; pendiente = false;
      try { await enviar('/pokemon', { juegos: mios }); if (!pendiente) estado('Guardado'); }
      catch (e) { estado('No se ha guardado', true); aviso('No se ha podido guardar. ' + e.message, true); }
      guardando = false; if (pendiente) manda();
    }, 500);
  }
  // que no se pierda el último cambio al cerrar o cambiar de página
  const alIrse = () => { if (pendiente) fetch('/api/pokemon', { method: 'POST', keepalive: true, headers: { 'X-Kofufu': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ juegos: mios }) }).catch(() => {}); };
  addEventListener('pagehide', alIrse); const quita = () => removeEventListener('pagehide', alIrse);
  const antes = turno, vigila = setInterval(() => { if (turno !== antes) { clearInterval(vigila); quita(); clearTimeout(reloj); if (pendiente) enviar('/pokemon', { juegos: mios }).catch(() => {}); } }, 300);

  const sello = j => `<div class="sello" style="--c:${j.color};--t:${j.tinta}">${logos.has(j.id) ? `<img src="/pokemon/logos/${j.id}.png" alt="Pokémon ${h(j.nombre)}">` : `<small>Pokémon</small>${h(j.nombre)}`}</div>`;
  function hueco(j, p, i) {
    if (!p) return `<li class="hueco vacio"><button type="button" class="pon" data-k="p-${j.id}-${i}" data-pon="${i}" aria-label="Elegir Pokémon, hueco ${i + 1}">${I.mas}<small>Elegir</small></button></li>`;
    const megas = p.f ? [] : formasDe(p.n, j, true), t = megas.length ? tipoMega(megas[0]) : '';
    return `<li class="hueco" data-s="${p.s}"${p.m ? ' data-m="1"' : ''}><button type="button" class="pon" data-k="p-${j.id}-${i}" data-pon="${i}" aria-label="Cambiar ${h(nom(p))}${p.s ? ' variocolor' : ''}, hueco ${i + 1}"><img src="${grande(p)}" alt="" loading="lazy" width="88" height="88"><b>${h(nom(p))}</b><small>${p.s ? 'Variocolor' : num(p.n)}</small></button>
      <button type="button" class="vario" data-k="v-${j.id}-${i}" data-vario="${i}" aria-pressed="${!!p.s}" aria-label="${h(nom(p))} es variocolor" title="Variocolor">${ESTRELLA}</button><button type="button" class="fuera" data-k="f-${j.id}-${i}" data-fuera="${i}" aria-label="Quitar ${h(nom(p))}" title="Quitar">${I.x}</button>
      ${megas.length ? `<button type="button" class="mega" data-k="m-${j.id}-${i}" data-mega="${i}" aria-pressed="${!!p.m}" aria-label="${p.m ? `Quitar ${t} a ${h(nombre(p.n))}` : `${h(nombre(p.n))} ${t === 'Mega' ? 'megaevoluciona' : 'usa ' + t}`}${megas.length > 1 ? '. Pulsa otra vez para cambiar de forma' : ''}">${t}${p.m && megas.length > 1 ? ' ' + (megas.indexOf(p.m) + 1) + '/' + megas.length : ''}</button>` : ''}</li>`;
  }
  function pinta() {
    const foco = document.activeElement?.dataset?.k;
    pon($('#gens'), D.gens.map((region, g) => {
      const js = D.juegos.filter(j => j.gen === g + 1); if (!js.length) return '';
      return `<section class="gen"><div class="gen-t"><h2>Generación ${ROMANOS[g]}</h2><span>${h(region)}</span></div>
        <div class="chips" role="group" aria-label="Juegos de la generación ${ROMANOS[g]}">${js.map(j => `<button type="button" class="chip" data-k="c-${j.id}" data-juego="${j.id}" aria-pressed="${j.id in mios}" style="--c:${j.color};--t:${j.tinta}">${h(j.nombre)}</button>`).join('')}</div>
        ${js.filter(j => j.id in mios).map(j => `<article class="equipo" data-de="${j.id}" aria-label="Equipo de ${h(j.nombre)}">${sello(j)}<ol class="huecos">${mios[j.id].map((p, i) => hueco(j, p, i)).join('')}</ol></article>`).join('')}</section>`;
    }).join(''));
    if (foco) $(`[data-k="${foco}"]`)?.focus();
  }
  $('#gens').style.cssText = 'display:grid;gap:22px';
  $('#gens').onclick = async ev => {
    const b = ev.target.closest('button'); if (!b) return; const s = b.dataset;
    if (s.juego) {
      const j = juego(s.juego);
      if (!(j.id in mios)) mios[j.id] = Array(6).fill(null);
      else { if (mios[j.id].some(Boolean) && !await confirmar(`¿Quitar ${j.nombre}?`, 'Se borra el equipo que habías puesto en este juego.', 'Quitar')) return; delete mios[j.id]; }
      // el servidor guarda los juegos en su orden; aquí se pintan por generación, así que da igual el de las claves
    } else {
      const j = juego(b.closest('[data-de]').dataset.de), eq = mios[j.id];
      if (s.pon) return elegir(j, +s.pon);
      if (s.vario) eq[+s.vario].s = eq[+s.vario].s ? 0 : 1;
      else if (s.mega) { // sin mega, la primera, la segunda... y otra vez sin mega
        const p = eq[+s.mega], ms = formasDe(p.n, j, true), sig = ms[ms.indexOf(p.m) + 1];
        if (sig) p.m = sig; else delete p.m;
      }
      else if (s.fuera) { eq[+s.fuera] = null; b.dataset.k = `p-${j.id}-${s.fuera}`; }
    }
    pinta(); guardar();
  };

  /** El buscador: solo ofrece los Pokémon que existen en ese juego. */
  function elegir(j, i) {
    const eq = mios[j.id];
    // cada especie del juego y, detrás, sus formas fijas (de Alola, Kyurem Negro, Rotom Lavado...)
    const todos = fichas[j.grupo] ||= enJuego(j).flatMap(n => [{ n, f: 0, t: nombre(n), c: clavesDe(n) }, ...formasDe(n, j, false).map(f => ({ n, f, t: D.formas[f][1], c: [...clavesDe(n), sinTildes(D.formas[f][1])] }))]);
    const d = dialogo('', `<div class="busca"><input type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Nombre o número" aria-label="Buscar Pokémon en ${h(j.nombre)}"></div><p class="sub" role="status"></p><div class="res"></div>`);
    const campo = $('input', d), res = $('.res', d), cuenta = $('.sub', d), tit = $('h2', d);
    d.setAttribute('aria-label', 'Elegir Pokémon');
    function lista() {
      const q = sinTildes(campo.value), n = /^\d+$/.test(campo.value.trim()) ? +campo.value : 0;
      let v = !q ? todos : todos.filter(x => x.n === n || x.c.some(k => k.includes(q)));
      if (q) v = [...v].sort((a, b) => (b.n === n) - (a.n === n) || b.c.some(k => k.startsWith(q)) - a.c.some(k => k.startsWith(q)) || a.n - b.n || a.f - b.f);
      const corta = v.slice(0, 90), ya = new Set(eq.filter((p, k) => p && k !== i).map(p => p.n + '-' + (p.f || 0)));
      tit.textContent = `${j.nombre}: hueco ${i + 1} de 6`;
      cuenta.textContent = !v.length ? '' : q ? `${cuantas(v.length, 'resultado', 'resultados')}${v.length > 90 ? '. Sigue escribiendo para afinar.' : ''}` : `${enJuego(j).length} Pokémon en este juego. Escribe para buscar.`;
      res.innerHTML = corta.length ? corta.map(x => `<button type="button" data-n="${x.n}" data-f="${x.f}"${ya.has(x.n + '-' + x.f) ? ' disabled title="Ya está en este equipo"' : ''}><img src="${sprite(x.f || x.n)}" alt="" loading="lazy" width="72" height="72">${h(x.t)}<small>${num(x.n)}</small></button>`).join('') : `<p class="nada">Ningún Pokémon de ${h(j.nombre)} se llama así.</p>`;
      res.scrollTop = 0;
    }
    function pone(n, f) {
      const antes = eq[i], igual = antes?.n === n && (antes.f || 0) === f;
      eq[i] = { n, s: igual ? antes.s : 0, ...(f ? { f } : {}), ...(igual && antes.m ? { m: antes.m } : {}) }; pinta(); guardar();
      const sig = eq.findIndex(p => !p);
      if (sig < 0) return d.close();
      i = sig; campo.value = ''; lista(); if (!matchMedia('(pointer: coarse)').matches) campo.focus();
    }
    campo.oninput = lista;
    campo.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); const b = $('button:not(:disabled)', res); if (b && campo.value.trim()) pone(+b.dataset.n, +b.dataset.f); } };
    res.onclick = ev => { const b = ev.target.closest('button[data-n]'); if (b) pone(+b.dataset.n, +b.dataset.f); };
    d.addEventListener('close', () => $(`[data-k="p-${j.id}-${i}"]`)?.focus());
    lista(); if (!matchMedia('(pointer: coarse)').matches) campo.focus();
  }
  pinta(); estado('');
}

/* ---------- la tabla ---------- */
async function vTabla(vale, id) {
  const r = await leer('/pokemon/' + id); if (!vale()) return;
  const mia = id === yo.id, u = r.usuario, js = D.juegos.filter(j => r.juegos[j.id]?.some(Boolean));
  titulo(mia ? 'Mi tabla' : 'Tabla de ' + u.nombre);
  if (!js.length) { app.innerHTML = `${cabecera()}<main><section class="vacia"><h1>${mia ? 'Todavía no hay tabla' : h(u.nombre) + ' aún no tiene tabla'}</h1><p>${mia ? 'Marca algún juego y pon al menos un Pokémon para verla.' : 'Cuando ponga algún equipo aparecerá aquí.'}</p><a class="btn pri" href="/pokemon">${mia ? 'Poner mis equipos' : 'Volver'}</a></section></main>`; return; }
  app.innerHTML = `${cabecera()}<main><div class="arriba"><div><h1>${mia ? 'Tu tabla' : 'Tabla de ' + h(u.nombre)}</h1><p>${cuantas(js.length, 'juego', 'juegos')}. Descárgala para compartirla donde quieras.</p></div>
    <div class="fila-b"><a class="btn sec" href="/pokemon">${mia ? 'Editar equipos' : 'Mis equipos'}</a><button type="button" class="btn pri" data-bajar disabled>Descargar imagen</button></div></div>
    <div class="lienzo"><p class="cargando" role="status">Dibujando la tabla</p></div></main>`;
  let lienzo;
  try { lienzo = await dibujar(u, r.juegos, js, new Set(r.logos)); } catch (e) { if (vale()) $('.cargando').textContent = 'No se ha podido dibujar la tabla. ' + e.message; return; }
  if (!vale()) return;
  lienzo.setAttribute('role', 'img'); lienzo.setAttribute('aria-label', `Equipos de ${u.nombre}: ${js.map(j => `${j.nombre}: ${r.juegos[j.id].filter(Boolean).map(p => nom(p) + (p.s ? ' variocolor' : '')).join(', ')}`).join('. ')}`);
  $('.lienzo').replaceChildren(lienzo);
  const b = $('[data-bajar]'), archivo = `equipos-pokemon-${sinTildes(u.nombre) || 'tabla'}.png`; b.disabled = false;
  b.onclick = () => conBoton(b, async () => {
    const blob = await new Promise((ok, mal) => { try { lienzo.toBlob(x => x ? ok(x) : mal(new Error('El navegador no ha podido crear la imagen.')), 'image/png'); } catch { mal(new Error('El navegador no deja guardar la imagen.')); } });
    const f = new File([blob], archivo, { type: 'image/png' });
    // en el móvil, compartir deja guardarla en la galería o mandarla directamente
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = archivo; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });
}

const carga = (src, fuera) => new Promise(ok => { const m = new Image(); if (fuera) m.crossOrigin = 'anonymous'; m.onload = () => ok(m); m.onerror = () => ok(null); m.src = src; });
/** Pinta la tabla en un lienzo: una fila por juego, agrupadas por generación. */
async function dibujar(u, equipos, js, logos) {
  const W = 1600, M = 48, CAB = 190, BANDA = 78, FILA = 208, SEP = 12, PIE = 84, SELLO = 300, CEL = (W - M * 2 - SELLO - 16) / 6;
  const gens = [...new Set(js.map(j => j.gen))], H = CAB + gens.length * BANDA + js.length * (FILA + SEP) + PIE;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const svgAv = () => 'data:image/svg+xml,' + encodeURIComponent(avatar(u).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" '));
  const [, foto, ...resto] = await Promise.all([
    Promise.all(['800 40px Archivo', '600 20px Archivo'].map(f => document.fonts.load(f).catch(() => {}))),
    carga(u.foto ? '/fotos/' + u.foto : svgAv()),
    ...js.flatMap(j => [logos.has(j.id) ? carga(`/pokemon/logos/${j.id}.png`) : null, ...equipos[j.id].map(p => p ? carga(grande(p), true) : null)])
  ]);
  const fuente = (peso, t, ancho) => { x.font = `${peso} ${t}px Archivo, Arial, sans-serif`; try { x.fontStretch = ancho ? 'expanded' : 'normal'; } catch { /* sin estirar */ } };
  const caja = (px, py, an, al, r) => { x.beginPath(); x.roundRect(px, py, an, al, r); };
  /** Texto centrado que encoge hasta caber, en una o dos líneas. */
  function cabe(t, cx, cy, an, peso, tam, ancho, lineas = 1) {
    let v = [t];
    for (let s = tam; s >= 12; s -= 1) {
      fuente(peso, s, ancho); v = [t];
      if (x.measureText(t).width <= an) break;
      const p = t.split(' ');
      if (lineas > 1 && p.length > 1) { let mejor = null; for (let k = 1; k < p.length; k++) { const a = p.slice(0, k).join(' '), b = p.slice(k).join(' '), m = Math.max(x.measureText(a).width, x.measureText(b).width); if (!mejor || m < mejor.m) mejor = { m, v: [a, b] }; } if (mejor.m <= an) { v = mejor.v; break; } }
    }
    const alto = parseInt(x.font.match(/(\d+)px/)[1]) * 1.12; x.textAlign = 'center'; x.textBaseline = 'middle';
    v.forEach((l, k) => x.fillText(l, cx, cy + (k - (v.length - 1) / 2) * alto));
  }
  function estrella(cx, cy, r) { x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * .45 : r; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); }

  x.fillStyle = '#12151f'; x.fillRect(0, 0, W, H);
  // cabecera
  const total = js.flatMap(j => equipos[j.id].filter(Boolean)), varios = total.filter(p => p.s).length;
  if (foto) { x.save(); x.beginPath(); x.arc(M + 56, 96, 56, 0, 7); x.clip(); const e = Math.max(112 / foto.width, 112 / foto.height); x.drawImage(foto, M + 56 - foto.width * e / 2, 96 - foto.height * e / 2, foto.width * e, foto.height * e); x.restore(); x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.arc(M + 56, 96, 56, 0, 7); x.stroke(); }
  x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; fuente(800, 58, true);
  let tit = 'Equipos Pokémon de ' + u.nombre; while (x.measureText(tit).width > W - M * 2 - 150 && parseInt(x.font.match(/(\d+)px/)[1]) > 30) fuente(800, parseInt(x.font.match(/(\d+)px/)[1]) - 2, true);
  x.fillText(tit, M + 140, 96);
  x.fillStyle = '#aab3c5'; fuente(500, 26);
  x.fillText([cuantas(js.length, 'juego', 'juegos'), `${total.length} Pokémon`, varios ? cuantas(varios, 'variocolor', 'variocolor') : ''].filter(Boolean).join('  ·  '), M + 142, 138);

  let y = CAB, k = 0;
  for (const g of gens) {
    x.fillStyle = '#e3350d'; caja(M, y + 22, 8, 36, 4); x.fill();
    x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'middle'; fuente(800, 32, true); const t = 'GENERACIÓN ' + ROMANOS[g - 1]; x.fillText(t, M + 24, y + 41);
    const an = x.measureText(t).width; x.fillStyle = '#8e98ad'; fuente(600, 24); x.fillText(D.gens[g - 1], M + 24 + an + 18, y + 42);
    y += BANDA;
    for (const j of js.filter(q => q.gen === g)) {
      const logo = resto[k++];
      x.fillStyle = '#1c2130'; caja(M, y, W - M * 2, FILA, 22); x.fill();
      if (logo) { const e = Math.min((SELLO - 40) / logo.width, (FILA - 40) / logo.height); x.drawImage(logo, M + SELLO / 2 - logo.width * e / 2, y + FILA / 2 - logo.height * e / 2, logo.width * e, logo.height * e); }
      else {
        x.fillStyle = j.color; caja(M + 14, y + 14, SELLO - 28, FILA - 28, 16); x.fill();
        x.fillStyle = j.tinta; x.globalAlpha = .78; cabe('POKÉMON', M + SELLO / 2, y + 52, SELLO - 60, 700, 19, true); x.globalAlpha = 1;
        cabe(j.nombre, M + SELLO / 2, y + FILA / 2 + 14, SELLO - 64, 800, 40, true, 2);
      }
      equipos[j.id].forEach((p, i) => {
        const img = resto[k++], cx = M + SELLO + 16 + CEL * i + CEL / 2, cy = y + 82;
        if (!p) { x.strokeStyle = '#353c4f'; x.lineWidth = 3; x.setLineDash([9, 9]); x.beginPath(); x.arc(cx, cy + 8, 46, 0, 7); x.stroke(); x.setLineDash([]); return; }
        if (p.s) { const gr = x.createRadialGradient(cx, cy, 10, cx, cy, 104); gr.addColorStop(0, 'rgba(255, 205, 70, .42)'); gr.addColorStop(1, 'rgba(255, 205, 70, 0)'); x.fillStyle = gr; x.fillRect(cx - CEL / 2, y, CEL, FILA); }
        if (img) { const e = Math.min(140 / img.width, 140 / img.height); x.drawImage(img, cx - img.width * e / 2, cy - img.height * e / 2, img.width * e, img.height * e); }
        x.fillStyle = p.s ? '#ffd65c' : '#fff'; cabe(nom(p), cx, y + FILA - 31, CEL - 14, 700, nom(p).length > 16 ? 19 : 23, false, 2);
        if (p.s) { x.fillStyle = '#ffd65c'; estrella(cx + 64, y + 30, 15); x.fill(); }
      });
      y += FILA + SEP;
    }
  }
  x.fillStyle = '#6f7a90'; fuente(600, 22); x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(SITIO, M, H - PIE / 2 + 4);
  x.textAlign = 'right'; x.fillText('Hecho en ' + location.host, W - M, H - PIE / 2 + 4);
  return c;
}

/* ---------- arranque ---------- */
(async function arrancar() {
  try {
    const [r, d] = await Promise.all([leer('/yo'), fetch('/pokemon/datos.json?v=' + document.body.dataset.v).then(x => { if (!x.ok) throw new Error('No se han podido cargar los datos de los juegos.'); return x.json(); })]);
    if (!r.yo) return location.replace('/entrar?a=' + encodeURIComponent(location.pathname));
    yo = r.yo; D = d;
  } catch (e) { app.innerHTML = `<main><section class="vacia"><h1>Sin conexión</h1><p>${h(e.message)}</p><button type="button" class="btn pri">Probar otra vez</button></section></main>`; $('button', app).onclick = () => location.reload(); return; }
  pintar();
})();
