/* El sitio: menú de juegos y todo lo de las cuentas, que son las mismas para todos los juegos. */
'use strict';
let yo = null, dudas = 0, turno = 0, instalable = null;
const app = $('#app'), SITIO = document.body.dataset.sitio;
const titulo = t => { document.title = t ? t + ' · ' + SITIO : SITIO; };
const guardado = { lee(k) { try { return localStorage.getItem(k); } catch { return null; } }, pon(k, v) { try { localStorage.setItem(k, v); } catch { /* modo privado */ } } };

/* Los juegos del menú. Para añadir uno: su carpeta en web/, su zona en el servidor y una entrada aquí. */
const JUEGOS = [
  { id: 'kofufu', autor: 'Kofu', nombre: 'Kofufu', lema: 'Torneos de canciones y vídeos, a votación entre todos.', portada: '<span><i>Ko</i><i>fu</i><i>fu</i></span>', estado: estadoKofufu },
  { id: 'pokemon', autor: 'Kofu', nombre: 'Equipos Pokémon', lema: 'Tu equipo en cada juego, en una tabla para compartir.', portada: '<span><i></i>Equipos</span>', estado: estadoPokemon }
];
async function estadoPokemon() {
  const r = await leer('/pokemon'), n = Object.keys(r.juegos).length, otros = r.grupo.filter(g => g.id !== yo.id).length;
  return [n ? cuantas(n, 'juego en tu tabla', 'juegos en tu tabla') : 'Aún no has puesto ningún equipo', otros && cuantas(otros, 'tabla del grupo', 'tablas del grupo')].filter(Boolean).join(' · ');
}
async function estadoKofufu() {
  const { partidas: p } = await leer('/partidas'), n = e => p.filter(x => x.estado === e).length;
  return [n('juego') && cuantas(n('juego'), 'partida en juego', 'partidas en juego'), n('abierta') && `${n('abierta')} recogiendo canciones`].filter(Boolean).join(' · ') || (p.length ? cuantas(p.length, 'partida terminada', 'partidas terminadas') : 'Ninguna partida todavía');
}

/* ---------- navegación ---------- */
const RUTAS = [
  [/^\/$/, vMenu, 1], [/^\/entrar$/, vEntrar, 0], [/^\/alta\/([\w-]+)$/, vAlta, 0], [/^\/invitacion\/([\w-]+)$/, vInvitacion, 0], [/^\/clave\/([\w-]+)$/, vClave, 0],
  [/^\/perfil$/, vPerfil, 1], [/^\/admin$/, vAdmin, 2]
];
const delSitio = u => RUTAS.some(r => r[0].test(new URL(u, location.href).pathname));
/** Dentro del sitio se cambia de vista; a un juego se va cargando su página. */
function ir(u, reemplaza) {
  if (!delSitio(u)) return reemplaza ? location.replace(u) : location.assign(u);
  history[reemplaza ? 'replaceState' : 'pushState'](null, '', u); return pintar();
}
async function pintar() {
  const mio = ++turno; $$('dialog').forEach(d => d.close());
  const via = location.pathname, r = RUTAS.find(x => x[0].test(via));
  if (/^\/partida\//.test(via)) return location.replace('/kofufu' + via); // enlaces de cuando Kofufu estaba en la raíz
  if (!r) return vNada('Esta página no existe', 'Puede que el enlace esté incompleto.');
  if (r[2] && !yo) return ir('/entrar?a=' + encodeURIComponent(via), true);
  if (r[2] === 2 && !yo.admin) return ir('/', true);
  try { await r[1](() => mio === turno, ...via.match(r[0]).slice(1)); }
  catch (e) { if (mio === turno) vNada('No se puede abrir', e.message); }
}
addEventListener('popstate', pintar);
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="/"]');
  if (a && !a.target && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0 && delSitio(a.href)) { e.preventDefault(); ir(a.getAttribute('href')); return; }
  const c = e.target.closest('[data-copiar]'); if (c) copiar(c.dataset.copiar);
});

const marca = `<span class="marca"><i aria-hidden="true"></i>${h(SITIO)}</span>`;
function cabecera() {
  const en = p => location.pathname === p ? ' aria-current="page"' : '';
  return `<header class="cab"><a href="/" aria-label="${h(SITIO)}, ir al menú">${marca}</a><span class="cab-d">${yo.admin ? `<a class="cab-a" href="/admin"${en('/admin')}>Admin${dudas ? `<i>${dudas}</i>` : ''}</a>` : ''}<a class="cab-yo" href="/perfil"${en('/perfil')} aria-label="Tu perfil">${avatar(yo)}<b>${h(yo.nombre)}</b></a></span></header>`;
}
function marco(clase, html, cab) { document.body.dataset.p = clase; app.innerHTML = (cab ?? cabecera()) + html; scrollTo(0, 0); }
function vNada(t, p) { titulo(t); marco('puerta', `<main class="puerta"><div class="tarjeta"><h1>${h(t)}</h1><p>${h(p)}</p><a class="btn pri" href="/">Ir al menú</a></div></main>`, yo ? undefined : ''); }

/* ---------- menú ---------- */
async function vMenu(vale) {
  titulo('');
  // los juegos que han añadido otros: cada carpeta de juegos/ trae su ficha
  let mas = []; try { mas = (await leer('/juegos')).juegos; } catch { /* el menú sale igual sin ellos */ }
  if (!vale()) return;
  marco('menu', `<main>${avisoInstalar()}<div class="saludo"><h1>Hola, ${h(yo.nombre)}</h1><p>¿A qué jugamos?</p></div>
    <div class="juegos">${JUEGOS.map(j => j.pronto
    ? `<div class="juego pronto"><div class="juego-c">Pronto</div><div class="juego-t"><b>${j.nombre}</b><p>${j.lema}</p><p class="juego-e">En preparación</p></div></div>`
    : `<a class="juego" href="/${j.id}"><div class="juego-c c-${j.id}">${j.portada}</div><div class="juego-t"><b>${j.nombre}</b><p>${j.lema}</p><p class="juego-e" data-estado="${j.id}"></p>${j.autor ? `<p class="juego-a">De ${h(j.autor)}</p>` : ''}</div></a>`).join('')}${mas.map(j => `<a class="juego" href="/${j.id}"><div class="juego-c c-mas" style="background:${h(j.color)};color:${h(j.tinta)}">${j.portada ? `<img src="${h(j.portada)}" alt="">` : `<span>${h(j.nombre)}</span>`}</div><div class="juego-t"><b>${h(j.nombre)}</b><p>${h(j.lema)}</p>${j.autor ? `<p class="juego-a">De ${h(j.autor)}</p>` : ''}</div></a>`).join('')}</div></main>`);
  prepararInstalar();
  for (const j of JUEGOS) if (j.estado) j.estado().then(t => { const p = $(`[data-estado="${j.id}"]`); if (p && vale()) p.textContent = t; }, () => {});
}

/* instalar como aplicación */
const instalada = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalable = e; });
addEventListener('appinstalled', () => { instalable = null; $('.instalar')?.remove(); });
function avisoInstalar() {
  if (instalada || guardado.lee('sitio-noinstalar') || !matchMedia('(pointer: coarse)').matches) return '';
  return `<div class="instalar"><img src="/iconos/192.png" alt="" width="52" height="52"><p><b>${h(SITIO)} en tu móvil</b><span>Instálala y entra sin abrir el navegador.</span></p><button type="button" class="btn pri" data-instalar>Instalar</button><button type="button" class="quitar" data-noinstalar aria-label="No mostrar más">${I.x}</button></div>`;
}
function prepararInstalar() {
  const b = $('[data-instalar]'); if (!b) return;
  b.onclick = async () => {
    if (instalable) { instalable.prompt(); const r = await instalable.userChoice; instalable = null; if (r.outcome === 'accepted') $('.instalar')?.remove(); return; }
    const ios = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
    dialogo('Instalar ' + SITIO, ios ? '<ol class="pasos"><li>Abre esta página en Safari.</li><li>Pulsa Compartir, el cuadrado con la flecha hacia arriba.</li><li>Elige «Añadir a pantalla de inicio».</li></ol>' : '<ol class="pasos"><li>Abre el menú del navegador, los tres puntos.</li><li>Elige «Instalar aplicación» o «Añadir a pantalla de inicio».</li></ol>');
  };
  $('[data-noinstalar]').onclick = () => { guardado.pon('sitio-noinstalar', '1'); $('.instalar').remove(); };
}

/* ---------- puerta: entrar, registrarse, contraseña ---------- */
const fotoHTML = `<label class="pon-foto"><span class="pf">${I.foto}</span><span><b>Tu foto</b><small>Opcional. Así te reconocen los demás.</small></span><input type="file" accept="image/*" name="foto"></label>`;
function puerta(html, alEnviar) {
  marco('puerta', `<main class="puerta">${marca}<div class="tarjeta">${html}</div></main>`, '');
  const f = $('form', app); if (!f) return;
  const foto = f.foto; if (foto) foto.onchange = () => { if (foto.files[0]) $('.pf', f).innerHTML = `<img alt="" src="${URL.createObjectURL(foto.files[0])}">`; };
  f.onsubmit = async ev => {
    ev.preventDefault(); const b = $('.btn', f), m = $('.mal', f); m.textContent = ''; b.disabled = true;
    try { await alEnviar(f); } catch (e) { m.textContent = e.message; b.disabled = false; }
  };
}
const campoNombre = '<label>Nombre<input name="nombre" required minlength="2" maxlength="20" autocomplete="username" autocapitalize="words" spellcheck="false"></label>';
const campoClave = (t = 'Contraseña', ac = 'new-password', n = 'clave') => `<label>${t}<input name="${n}" type="password" required ${ac === 'new-password' ? 'minlength="6"' : ''} maxlength="200" autocomplete="${ac}">${ac === 'new-password' ? '<small>Al menos 6 caracteres.</small>' : ''}</label>`;
async function identidad() { const r = await leer('/yo'); yo = r.yo; dudas = r.dudas; }
async function trasAlta(f, destino) {
  if (f.foto?.files[0]) try { await enviar('/perfil/foto', await encoger(f.foto.files[0], 256, 256)); } catch (e) { aviso('Tu cuenta está lista, pero la foto no se ha podido guardar. ' + e.message, true); }
  await identidad(); ir(destino, true);
}
function vEntrar() {
  const a = new URLSearchParams(location.search).get('a'), destino = a && /^\/(?![/\\])/.test(a) ? a : '/';
  if (yo) return ir(destino, true);
  titulo('Entrar');
  puerta(`<h1>Entra con tu cuenta</h1><form class="formu">${campoNombre}${campoClave('Contraseña', 'current-password')}<p class="mal" role="alert"></p><button class="btn pri ancho">Entrar</button></form><p class="sub">Se entra con invitación. Si no tienes cuenta, o no recuerdas la contraseña, pide un enlace a quien organiza.</p>`,
    async f => { await enviar('/entrar', { nombre: f.nombre.value, clave: f.clave.value }); await identidad(); ir(destino, true); });
}
function vAlta(v, codigo) {
  titulo('Crear administrador');
  puerta(`<h1>Tu cuenta de administrador</h1><p>Con ella invitas a los demás y organizas las partidas. También juegas.</p><form class="formu">${campoNombre}${campoClave()}${fotoHTML}<p class="mal" role="alert"></p><button class="btn pri ancho">Crear cuenta</button></form>`,
    async f => { await enviar('/alta', { codigo, nombre: f.nombre.value, clave: f.clave.value }); await trasAlta(f, '/'); });
}
async function vInvitacion(vale, codigo) {
  const i = await leer('/invitacion/' + codigo); if (!vale()) return;
  const a = i.partida ? '/kofufu/partida/' + i.partida : '/';
  titulo('Invitación');
  if (yo) {
    if (!i.partida) return ir('/', true);
    await enviar(`/invitacion/${codigo}/aceptar`); return ir(a, true);
  }
  if (!i.alta) return ir('/entrar?a=' + encodeURIComponent(location.pathname), true);
  puerta(`<h1>${i.titulo ? h(i.titulo) : 'Te han invitado'}</h1><p>${i.titulo ? 'Te han invitado a esta partida de Kofufu. Crea tu cuenta y pon tus canciones.' : 'Crea tu cuenta para entrar.'}</p><form class="formu">${campoNombre}${campoClave()}${fotoHTML}<p class="mal" role="alert"></p><button class="btn pri ancho">Crear cuenta</button></form><p class="sub">¿Ya tienes cuenta? <a class="enlace" href="/entrar?a=${encodeURIComponent(location.pathname)}">Entra con ella</a></p>`,
    async f => { await enviar(`/invitacion/${codigo}/registro`, { nombre: f.nombre.value, clave: f.clave.value }); await trasAlta(f, a); });
}
async function vClave(vale, codigo) {
  const r = await leer('/clave/' + codigo); if (!vale()) return; titulo('Contraseña nueva');
  puerta(`<h1>Hola, ${h(r.nombre)}</h1><p>Elige una contraseña nueva.</p><form class="formu"><input type="text" name="nombre" value="${h(r.nombre)}" autocomplete="username" hidden>${campoClave('Contraseña nueva')}<p class="mal" role="alert"></p><button class="btn pri ancho">Guardar y entrar</button></form>`,
    async f => { await enviar('/clave/' + codigo, { clave: f.clave.value }); await identidad(); ir('/', true); });
}

/* ---------- perfil ---------- */
function vPerfil() {
  titulo('Tu perfil');
  marco('perfil', `<main><h1>${h(yo.nombre)}</h1><div class="cajas"><section class="caja"><h2>Tu foto</h2><div class="foto-g">${avatar(yo)}</div><label class="btn pri ancho">${I.foto}Cambiar foto<input type="file" accept="image/*" id="foto" class="oculto"></label><p class="sub">Es la misma en todos los juegos.</p></section>
    <section class="caja"><h2>Contraseña</h2><form class="formu"><input type="text" name="nombre" value="${h(yo.nombre)}" autocomplete="username" hidden>${campoClave('La de ahora', 'current-password', 'actual')}${campoClave('La nueva', 'new-password', 'nueva')}<p class="mal" role="alert"></p><button class="btn sec ancho">Cambiar contraseña</button></form></section></div><div class="fila-b"><button type="button" class="btn sec" id="salir">Cerrar sesión</button></div></main>`);
  $('#foto').onchange = async ev => { const a = ev.target.files[0]; if (!a) return; try { yo.foto = (await enviar('/perfil/foto', await encoger(a, 256, 256))).foto; vPerfil(); aviso('Foto cambiada.'); } catch (e) { aviso(e.message, true); } };
  const f = $('form', app); f.onsubmit = async ev => { ev.preventDefault(); const b = $('.btn', f), m = $('.mal', f); m.textContent = ''; b.disabled = true; try { await enviar('/perfil/clave', { actual: f.actual.value, nueva: f.nueva.value }); f.reset(); aviso('Contraseña cambiada.'); } catch (e) { m.textContent = e.message; } b.disabled = false; };
  $('#salir').onclick = ev => conBoton(ev.currentTarget, async () => { await enviar('/salir'); yo = null; ir('/entrar'); });
}

/* ---------- administración ---------- */
async function vAdmin(vale) {
  const a = await leer('/admin'); if (!vale()) return; titulo('Administración');
  dudas = a.dudas.reduce((s, d) => s + d.n, 0);
  const faltan = t => { const d = Math.ceil((t - Date.now()) / 864e5); return d === 1 ? 'caduca mañana' : `caduca en ${d} días`; };
  marco('admin', `<main><h1>Administración</h1>
    ${a.dudas.length ? `<section class="caja atento"><h2>Kofufu: dudas por resolver</h2>${a.dudas.map(d => `<p class="linea"><span><b>${h(d.titulo)}</b><small>${cuantas(d.n, 'canción en duda', 'canciones en duda')}</small></span><a class="btn pri" href="/kofufu/partida/${d.id}/canciones">Resolver</a></p>`).join('')}</section>` : ''}
    <div class="cajas"><section class="caja"><h2>Invitar a alguien</h2><form class="formu" id="nueva-inv"><label>¿Para quién?<input name="nota" maxlength="40" autocomplete="off" placeholder="Solo lo ves tú"></label><label>¿Entra ya en una partida de Kofufu?<select name="partida"><option value="">No, solo crea su cuenta</option>${a.partidas.map(p => `<option value="${p.id}">${h(p.titulo)}</option>`).join('')}</select></label><button class="btn pri ancho">Crear invitación</button><p class="sub">Vale para una persona, y su cuenta sirve para todos los juegos.</p></form>
      ${a.invitaciones.length ? `<h3>Invitaciones abiertas</h3><ul class="lineas">${a.invitaciones.map(i => `<li class="linea"><span><b>${h(i.nota || (i.maximo === null ? 'Enlace del grupo' : 'Sin nombre'))}</b><small>${h(i.titulo || 'Sin partida')}, ${i.maximo === null ? cuantas(i.usos, 'uso', 'usos') + ', ' : ''}${faltan(i.caduca)}</small></span><button type="button" class="mini" data-verinv="${i.codigo}">${I.copiar}Enlace</button><button type="button" class="quitar" data-anular="${i.codigo}" aria-label="Anular invitación de ${h(i.nota || i.titulo || 'sin nombre')}">${I.x}</button></li>`).join('')}</ul>` : ''}</section>
    <section class="caja"><h2>Usuarios <span class="sub">${a.usuarios.length}</span></h2><ul class="lineas">${a.usuarios.map(u => `<li class="linea">${avatar(u)}<span><b>${h(u.nombre)}</b><small>${u.admin ? 'Administrador' : cuantas(u.partidas, 'partida de Kofufu', 'partidas de Kofufu')}</small></span><button type="button" class="mini" data-clave="${u.id}">Contraseña nueva</button></li>`).join('')}</ul></section></div>
    <section class="caja"><h2>Kofufu</h2><div class="fila-b"><a class="btn sec" href="/kofufu/emotes">Probar emotes y voto doble</a></div></section></main>`);
  const ensenar = (t, p, url) => dialogo(t, `<p>${p}</p>${enlaceHTML(url, 'enl')}`);
  $('#nueva-inv').onsubmit = ev => { ev.preventDefault(); const f = ev.target; conBoton($('.btn', f), async () => { const r = await enviar('/admin/invitaciones', { nota: f.nota.value, partida: f.partida.value }), n = f.nota.value; await vAdmin(vale); ensenar('Invitación creada', `Pásale este enlace${n ? ' a ' + h(n) : ''}. Vale una vez y caduca en 30 días.`, `${location.origin}/invitacion/${r.codigo}`); }); };
  $('main', app).onclick = async ev => {
    const b = ev.target.closest('button'); if (!b) return; const s = b.dataset;
    if (s.verinv) ensenar('Enlace de invitación', 'Cópialo y pásalo por donde quieras.', `${location.origin}/invitacion/${s.verinv}`);
    else if (s.anular) { if (await confirmar('¿Anular esta invitación?', 'El enlace dejará de funcionar. Quien ya la haya usado no pierde su cuenta.', 'Anular')) conBoton(b, async () => { await enviar(`/admin/invitaciones/${s.anular}/anular`); await vAdmin(vale); }); }
    else if (s.clave) { const u = a.usuarios.find(x => x.id === +s.clave); conBoton(b, async () => { const r = await enviar(`/admin/usuarios/${u.id}/clave`); ensenar('Contraseña nueva', `Pásale este enlace a ${h(u.nombre)} para que elija otra. Vale una vez y caduca en 2 días.`, `${location.origin}/clave/${r.codigo}`); }); }
  };
}

/* ---------- arranque ---------- */
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
(async function arrancar() {
  try { await identidad(); } catch (e) { document.body.dataset.p = 'puerta'; app.innerHTML = `<main class="puerta">${marca}<div class="tarjeta"><h1>Sin conexión</h1><p>${h(e.message)}</p><button type="button" class="btn pri">Probar otra vez</button></div></main>`; $('button', app).onclick = () => location.reload(); return; }
  pintar();
})();
