/* Kofufu: navegación, cuentas, partidas, canciones, cuadro y administración. */
'use strict';
let yo = null, sitio = '', dudas = 0, limpiezas = [], turno = 0, instalable = null, con = null;
const app = $('#app');
const alSalir = f => limpiezas.push(f);
const titulo = t => { document.title = t ? t + ' · Kofufu' : 'Kofufu'; };
const guardado = { lee(k) { try { return localStorage.getItem(k); } catch { return null; } }, pon(k, v) { try { localStorage.setItem(k, v); } catch { /* modo privado */ } } };

/* ---------- navegación ---------- */
const RUTAS = [
  [/^\/kofufu\/?$/, vInicio, 1], [/^\/kofufu\/emotes$/, vEmotes, 2], [/^\/kofufu\/partida\/(\d+)(?:\/(canciones|pantalla|votar|cuadro|final))?$/, vPartida, 1]
];
// las cuentas son del sitio, no de Kofufu
const aEntrar = () => location.replace('/entrar?a=' + encodeURIComponent(location.pathname));
function ir(u, reemplaza) { history[reemplaza ? 'replaceState' : 'pushState'](null, '', u); return pintar(); }
async function pintar() {
  const mio = ++turno; limpiezas.splice(0).forEach(f => f());
  $$('dialog').forEach(d => d.close());
  const r = RUTAS.find(x => x[0].test(location.pathname));
  if (!r || !r[2] || !/^\/kofufu\/partida\//.test(location.pathname)) desconectar();
  if (!r) return vNada('Esta página no existe', 'Puede que el enlace esté incompleto.');
  if (r[2] && !yo) return aEntrar();
  if (r[2] === 2 && !yo.admin) return ir('/kofufu', true);
  try { await r[1](() => mio === turno, ...location.pathname.match(r[0]).slice(1)); }
  catch (e) { if (mio === turno) vNada('No se puede abrir', e.message); }
}
addEventListener('popstate', pintar);
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="/kofufu"]'); // lo demás (menú, perfil) es otra página
  if (a && !a.target && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) { e.preventDefault(); ir(a.getAttribute('href')); return; }
  const c = e.target.closest('[data-copiar]'); if (c) copiar(c.dataset.copiar);
  const s = e.target.closest('[data-sonido]'); if (s) { const on = Sonido.alternar(); s.innerHTML = on ? I.sonido : I.mudo; s.setAttribute('aria-pressed', on); }
});

const logo = '<span>Ko</span><span>fu</span><span>fu</span>';
function cabecera(nombre = '', tabs = [], extra = '') {
  return `<header class="cab"><a class="cab-m" href="/" aria-label="Volver al menú${sitio ? ' de ' + h(sitio) : ''}" title="Menú">${I.menu}</a><a class="logo" href="/kofufu" aria-label="Kofufu, ir a tus partidas">${logo}</a>${nombre ? `<p class="cab-t">${h(nombre)}</p>` : ''}${tabs.length ? `<nav class="tabs" aria-label="Partida">${tabs.map(t => `<a href="${t[0]}"${t[2] ? ' aria-current="page"' : ''}>${t[1]}</a>`).join('')}</nav>` : ''}
    <span class="cab-d">${extra}<button type="button" class="sonido" data-sonido aria-pressed="${Sonido.activo()}" aria-label="Sonido">${Sonido.activo() ? I.sonido : I.mudo}</button><a class="cab-yo" href="/perfil" aria-label="Tu perfil">${avatar(yo)}<b>${h(yo.nombre)}</b></a></span></header>`;
}
function marco(clase, html, cab) { document.body.dataset.p = clase; app.innerHTML = (cab ?? cabecera()) + html; scrollTo(0, 0); }
function vNada(t, p) { titulo(t); marco('puerta', `<main class="puerta"><h1>${h(t)}</h1><p>${h(p)}</p><a class="btn pri" href="/kofufu">Ir a tus partidas</a></main>`, yo ? undefined : ''); }

async function identidad() { const r = await leer('/yo'); yo = r.yo; sitio = r.sitio || ''; }

/* ---------- inicio ---------- */
const caritas = js => `<span class="caritas" role="img" aria-label="${h(lista(js.map(j => j.nombre)))}">${js.slice(0, 7).map(avatar).join('')}</span>`;
const hace = t => { const d = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return d === 0 ? 'hoy' : d === 1 ? 'ayer' : d < 7 ? 'el ' + new Date(t).toLocaleDateString('es', { weekday: 'long' }) : 'el ' + new Date(t).toLocaleDateString('es', { day: 'numeric', month: 'long' }); };
const movil = matchMedia('(max-width: 1000px)');
function tarjeta(p) {
  const dir = `/kofufu/partida/${p.id}`, r = p.ronda;
  if (p.estado === 'juego') return { e: 'En juego', t: `${r.nombre}${r.de > 1 && r.a ? `, cruce ${r.num} de ${r.de}` : ''}. Jugasteis ${hace(p.jugada)}.`, b: yo.admin && !movil.matches ? 'Continuar partida' : 'Entrar a votar', dir };
  if (p.estado === 'fin') return { e: 'Terminada', t: `Ganó ${p.campeona}`, b: 'Ver resultado', dir };
  return { e: 'Recogiendo canciones', t: p.repetidas ? `Tienes ${cuantas(p.repetidas, 'canción repetida', 'canciones repetidas')} que cambiar` : `${cuantas(p.total, 'canción', 'canciones')}, ${p.mias ? cuantas(p.mias, 'tuya', 'tuyas') : 'ninguna tuya'}`, b: 'Poner canciones', dir: dir + '/canciones' };
}
async function vInicio(vale) {
  titulo('');
  const { partidas } = await leer('/partidas'); if (!vale()) return;
  const orden = { juego: 0, abierta: 1, fin: 2 }; partidas.sort((a, b) => orden[a.estado] - orden[b.estado]);
  const [p, ...resto] = partidas, t = p && tarjeta(p);
  marco('inicio', `<main class="inicio"><div class="ini-cab"><h1>Tus partidas</h1>${yo.admin && p ? `<button class="btn sec" type="button" data-nueva>${I.mas}Nueva partida</button>` : ''}</div>
    ${p ? `<article class="destacada">${lam(portadaDe(p))}<div class="info"><p class="estado" data-e="${p.estado}">${t.e}</p><h2>${h(p.titulo)}</h2><p class="sub">${h(t.t)}</p>${p.estado === 'juego' ? `<div class="prog" role="img" aria-label="${p.jugados} de ${p.porJugar} cruces jugados"><i style="width:${p.jugados / p.porJugar * 100}%"></i></div>` : ''}<div class="fila">${caritas(p.jugadores)}<a class="btn pri" href="${t.dir}">${p.estado === 'juego' ? I.play : ''}${t.b}</a></div></div></article>`
    : `<section class="vacio"><h2>${yo.admin ? 'Crea la primera' : 'Todavía no estás en ninguna'}</h2><p>${yo.admin ? 'Ponle un título y una portada, y pasa el enlace al grupo para que cada uno ponga sus canciones.' : 'Abre el enlace de invitación que te han pasado y aparecerá aquí.'}</p>${yo.admin ? `<button class="btn pri" type="button" data-nueva>${I.mas}Nueva partida</button>` : ''}</section>`}
    ${resto.length ? `<section class="partidas" aria-label="Más partidas">${resto.map(p => { const t = tarjeta(p); return `<article class="partida">${lam(portadaDe(p))}<div class="info"><p class="estado" data-e="${p.estado}">${t.e}</p><h3>${h(p.titulo)}</h3><p class="sub">${h(t.t)}</p><div class="fila">${caritas(p.jugadores)}<a class="btn sec" href="${t.dir}">${t.b}</a></div></div></article>`; }).join('')}</section>` : ''}</main>`);
  $$('[data-nueva]').forEach(b => { b.onclick = () => editarPartida(); });
}

/* crear y editar partida */
const ETIQUETAS = ['Juego', 'Anime', 'Serie', 'Película', 'Artista', 'Personaje'];
function editarPartida(p) {
  const d = dialogo(p ? 'Ajustes de la partida' : 'Nueva partida', `<form class="formu"><label>Título<input name="titulo" required maxlength="60" value="${h(p?.titulo)}" placeholder="Bandas sonoras de videojuegos" autocomplete="off"></label>
    <label>¿De qué viene cada vídeo?<input name="etiqueta" required maxlength="20" value="${h(p?.etiqueta || 'Juego')}" list="etiquetas" autocomplete="off"><datalist id="etiquetas">${ETIQUETAS.map(x => `<option value="${x}">`).join('')}</datalist><small>Se pregunta al poner cada canción y sirve para no enfrentar dos del mismo.</small></label>
    <label class="pon-portada">${p ? lam(portadaDe(p)) : `<span class="hueca">${I.foto}<b>Portada</b><small>Opcional</small></span>`}<input type="file" accept="image/*" name="foto"></label>
    <p class="mal" role="alert"></p><button class="btn pri ancho">${p ? 'Guardar' : 'Crear partida'}</button></form>${p ? '<button type="button" class="btn sec ancho borrar">Borrar la partida</button>' : ''}`);
  const f = $('form', d);
  f.foto.onchange = () => { const a = f.foto.files[0]; if (!a) return; const l = $('.pon-portada', d); $('.lam, .hueca', l).outerHTML = lam(URL.createObjectURL(a)); };
  f.onsubmit = async ev => {
    ev.preventDefault(); const b = $('.btn', f); b.disabled = true;
    try {
      const datos = { titulo: f.titulo.value, etiqueta: f.etiqueta.value }, foto = f.foto.files[0] && await encoger(f.foto.files[0], 1280, 720);
      const id = p ? p.id : (await enviar('/partidas', datos)).id;
      if (p) await enviar(`/partidas/${id}/editar`, datos);
      if (foto) await enviar(`/partidas/${id}/portada`, foto).catch(e => aviso('La portada no se ha podido guardar. ' + e.message, true));
      d.close(); if (!p) ir(`/kofufu/partida/${id}/canciones`);
    } catch (e) { $('.mal', f).textContent = e.message; b.disabled = false; }
  };
  const bo = $('.borrar', d); if (bo) bo.onclick = async () => { if (await confirmar(`¿Borrar «${p.titulo}»?`, 'Se borran sus canciones, votos y resultados para todos. No se puede deshacer.', 'Borrar')) conBoton(bo, () => enviar(`/partidas/${p.id}/borrar`)); };
}

/* ---------- partida: conexión en directo ---------- */
function desconectar() { if (con) { clearTimeout(con.reloj); con.es?.close(); con = null; } $('#corte').hidden = true; }
function conectar(id, pantalla) {
  if (con && con.id === id && con.pantalla === pantalla) return;
  desconectar(); const c = con = { id, pantalla, estado: null, oye: null, es: null, reloj: 0 };
  (function abrir() {
    if (con !== c) return;
    c.es?.close(); c.es = new EventSource(`/api/partidas/${id}/eventos${pantalla ? '?pantalla' : ''}`);
    c.es.onmessage = m => { clearTimeout(c.mal); $('#corte').hidden = true; c.estado = JSON.parse(m.data); c.oye?.(c.estado); };
    c.es.addEventListener('emote', m => {
      const o = JSON.parse(m.data); if (!c.estado) return;
      // suena donde se comparte pantalla; el móvil solo vibra si va contra ti
      Emotes.lanzar(o, c.estado.jugadores, { suena: yo.admin && !movil.matches });
      if (o.a === yo.id && navigator.vibrate) navigator.vibrate([40, 50, 90]);
    });
    c.es.addEventListener('borrada', () => { desconectar(); aviso('Esta partida se ha borrado.'); ir('/kofufu', true); });
    c.es.onerror = () => {
      clearTimeout(c.mal); c.mal = setTimeout(() => { if (con === c) $('#corte').hidden = false; }, 2500);
      if (c.es.readyState === 2) { clearTimeout(c.reloj); c.reloj = setTimeout(abrir, 3000); }
    };
    c.abrir = abrir;
  })();
}
// al volver al móvil después de tenerlo bloqueado, la conexión suele estar muerta
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (con) con.abrir(); despierto(); } });
let bloqueo = null;
async function despierto() { // que no se apague la pantalla mientras se vota
  const toca = ['votar', 'pantalla'].includes(document.body.dataset.p);
  try { if (toca && (!bloqueo || bloqueo.released)) bloqueo = await navigator.wakeLock?.request('screen'); else if (!toca && bloqueo) { await bloqueo.release(); bloqueo = null; } } catch { /* sin permiso o sin batería */ }
}

const VISTAS = { canciones: vistaCanciones, pantalla: vistaPantalla, votar: vistaVotar, cuadro: vistaCuadro, final: vistaFinal };
const porDefecto = e => e.estado === 'abierta' ? 'canciones' : e.estado === 'fin' ? 'final' : yo.admin && !movil.matches ? 'pantalla' : 'votar';
function cabal(e, tab) { // qué pestañas tienen sentido ahora
  const t = [['canciones', 'Canciones']];
  if (e.estado === 'juego') { if (yo.admin) t.push(['pantalla', 'Pantalla']); t.push(['votar', 'Votar']); }
  if (e.estado === 'fin') t.unshift(['final', 'Final']);
  if (e.estado !== 'abierta') t.push(['cuadro', 'Cuadro']);
  return { hay: t.map(x => x[0]), html: cabecera(e.titulo, t.length > 1 ? t.map(x => [`/kofufu/partida/${e.id}/${x[0]}`, x[1], x[0] === tab]) : [], (e.estado === 'abierta' ? '' : `<button type="button" class="sonido emo-cab" data-emotes aria-expanded="false" aria-label="Emotes" title="Emotes">${I.emote}</button>`) + (yo.admin ? `<button type="button" class="sonido" data-ajustes aria-label="Ajustes de la partida">${I.ajustes}</button>` : '')) };
}
async function vPartida(vale, id, tab) {
  id = +id; conectar(id, tab === 'pantalla' && yo.admin);
  let e = con.estado; if (!e) { e = await leer('/partidas/' + id); if (!vale()) return; if (con) con.estado ||= e; }
  if (!tab || !cabal(e).hay.includes(tab)) return ir(`/kofufu/partida/${id}/${porDefecto(e)}`, true);
  titulo(e.titulo); document.body.dataset.p = tab; scrollTo(0, 0);
  app.innerHTML = `<div id="cab"></div><main class="m-${tab}"></main>${e.estado === 'abierta' ? '' : `<button type="button" class="emo-fab" data-emotes aria-expanded="false" aria-label="Emotes">${I.emote}</button>`}`;
  app.onclick = ev => {
    const b = ev.target.closest('[data-emotes], [data-para], [data-tiro]'); if (!b) return; const de = () => con?.estado;
    if ('tiro' in b.dataset) { b.hidden = true; Emotes.mandarSolo(de, 'tiro'); }
    else if (b.dataset.para) Emotes.abrir(de, +b.dataset.para);
    else if (Emotes.abierto()) Emotes.cerrar(); else Emotes.abrir(de);
  };
  alSalir(() => { app.onclick = null; Emotes.cerrar(); });
  const cab = $('#cab'), ajustes = () => { const b = $('[data-ajustes]', cab); if (b) b.onclick = () => editarPartida(con.estado); };
  pon(cab, cabal(e, tab).html); ajustes();
  const v = VISTAS[tab]($('main', app), e); let antes = e.estado;
  alSalir(() => { if (con) con.oye = null; v.parar(); });
  con.oye = n => {
    if (yo.admin && n.dudas) { const ya = dudas; dudas = Math.max(0, dudas + n.dudas.length - (con.dudas ?? n.dudas.length)); con.dudas = n.dudas.length; if (ya !== dudas) cab._html = null; }
    if (n.estado !== antes) {
      const salta = n.estado === 'juego' && tab === 'canciones' || n.estado === 'fin' && tab !== 'cuadro';
      antes = n.estado; if (salta) { despuesDelDuelo = tab === 'pantalla'; return ir(`/kofufu/partida/${id}/${porDefecto(n)}`, true); }
    }
    if (pon(cab, cabal(n, tab).html)) ajustes();
    v.actualizar(n);
  };
  if (con.estado !== e) con.oye(con.estado);
  despierto(); alSalir(() => setTimeout(despierto, 0));
}

/* ---------- canciones ---------- */
function vistaCanciones(main, inicial) {
  let e = inicial, vista = null, previa = null;
  const abierta = () => e.estado === 'abierta';
  main.innerHTML = `<div class="canc"><section class="canc-izq"><h1>${abierta() ? 'Pon tus canciones' : 'Tus canciones'}</h1><p class="sub">${abierta() ? 'Solo tú ves las tuyas. Pon las que quieras.' : 'La lista ya está cerrada.'}</p>
    <div id="dudas"></div>
    ${abierta() ? `<form class="anadir" id="buscar"><label for="enlace">Enlace de YouTube</label><div class="campo"><input id="enlace" inputmode="url" placeholder="Pega aquí el enlace" autocomplete="off" required><button class="btn pri">Comprobar</button></div></form><div id="respuesta" role="status"></div>` : ''}
    <h2>Las tuyas <span id="n-mias"></span></h2><ul class="mias" id="mias"></ul><div id="mi-bolsa"></div></section><aside class="canc-der" id="grupo"></aside></div>`;
  const resp = $('#respuesta', main), campo = $('#enlace', main);
  const caja = (tipo, t, p, mas = '') => { quitarPrevia(); resp.innerHTML = `<div class="aviso" data-t="${tipo}"><b>${h(t)}</b><p>${h(p)}</p>${mas}</div>`; };
  const TIT = { video: 'Este vídeo ya está puesto', version: 'Ya hay otra versión', cancion: 'Ya está puesta', bloqueado: 'No se puede reproducir aquí', noexiste: 'No encuentro ese vídeo' };
  function quitarPrevia() { try { previa?.destroy(); } catch { /* ya no está */ } previa = null; vista = null; }

  async function buscar() {
    const b = $('#buscar .btn', main); if (!campo.value.trim() || b.disabled) return;
    b.disabled = true; b.textContent = 'Comprobando';
    try { vista = await enviar(`/partidas/${e.id}/mirar`, { enlace: campo.value }); ficha(); }
    catch (x) { caja('no', TIT[x.motivo] || 'No se ha podido comprobar', x.message); }
    b.disabled = false; b.textContent = 'Comprobar';
  }
  function ficha() {
    const v = vista; quitarPrevia(); vista = v;
    const origenes = [...new Set(e.mias.map(c => c.origen))];
    resp.innerHTML = `<form class="aviso nueva" data-t="ok"><div class="previa"><div class="video"></div></div><div class="formu"><label>Título<input name="titulo" required maxlength="100" value="${h(v.titulo)}" autocomplete="off"></label><label>${h(e.etiqueta)}<input name="origen" required maxlength="60" value="${h(v.origen)}" list="origenes" autocomplete="off"><datalist id="origenes">${origenes.map(o => `<option value="${h(o)}">`).join('')}</datalist></label>
      <label class="check"><input type="checkbox" name="tapar"><span>Tapar el vídeo: solo se oirá</span></label><label class="check"><input type="checkbox" name="bolsa"><span>A la bolsa: solo juega si faltan canciones para llenar el cuadro</span></label><p class="mal" role="alert"></p><div class="nueva-b"><button type="button" class="btn sec" data-no>Cancelar</button><button class="btn pri">${I.mas}Añadir</button></div></div></form>`;
    const f = $('form', resp), mal = $('.mal', f); let bloqueado = false;
    $('[data-no]', f).onclick = () => { quitarPrevia(); resp.innerHTML = ''; campo.value = ''; campo.focus(); };
    crearVideo($('.video', f), v.video, { onError: ev => { if ([100, 101, 150].includes(ev.data)) { bloqueado = true; caja('no', TIT.bloqueado, 'Este vídeo solo se puede ver en YouTube. Busca otra subida de la misma canción.'); } } }, true).then(p => { if (p && vista === v && !bloqueado) previa = p; else p?.destroy?.(); }, () => {});
    f.onsubmit = ev => { ev.preventDefault(); guardar(f, false); };
    const falta = !v.origen ? f.origen : null; if (falta && !movil.matches) falta.focus();
    async function guardar(f, esOtra) {
      const b = $('.nueva-b .pri', f); b.disabled = true; mal.textContent = '';
      let dur = 0; try { dur = previa?.getDuration?.() || 0; } catch { /* sin datos */ }
      const t = f.titulo.value.trim();
      try {
        const r = await enviar(`/partidas/${e.id}/canciones`, { video: v.video, yt: v.yt, titulo: t, origen: f.origen.value, tapar: f.tapar.checked, bolsa: f.bolsa.checked, duracion: dur, esOtra });
        campo.value = ''; Sonido.miVoto();
        if (r.estado === 'duda') caja('duda', 'Puede que ya esté puesta', 'La guardamos en espera y el administrador lo mira. Verás aquí abajo si entra.');
        else caja('ok', (f.bolsa.checked ? 'Añadida a la bolsa: ' : 'Añadida: ') + t, 'Pega otro enlace cuando quieras.');
        if (!movil.matches) campo.focus();
      } catch (x) {
        b.disabled = false;
        if (x.motivo === 'version' || x.motivo === 'cancion') {
          mal.innerHTML = `${h(x.message)} <button type="button" class="enlace">Es otra canción: que lo mire el administrador</button>`;
          $('button', mal).onclick = () => guardar(f, true);
        } else mal.textContent = x.message;
      }
    }
  }
  if (campo) {
    $('#buscar', main).onsubmit = ev => { ev.preventDefault(); buscar(); };
    campo.addEventListener('paste', () => setTimeout(() => { if (/youtu\.?be/.test(campo.value)) buscar(); }, 0));
  }

  main.addEventListener('click', async ev => {
    const b = ev.target.closest('button'); if (!b) return; const s = b.dataset, u = `/partidas/${e.id}`;
    if (s.quitar) { const c = e.mias.find(x => x.id === +s.quitar); if (c.estado === 'repetida' || await confirmar(`¿Quitar «${c.titulo}»?`, 'Podrás volver a ponerla mientras la lista siga abierta.', 'Quitar')) conBoton(b, () => enviar(`${u}/canciones/${c.id}/quitar`)); }
    else if (s.oir) oir(e.mias.find(x => x.id === +s.oir));
    else if (s.bolsa) { const c = e.mias.find(x => x.id === +s.bolsa); conBoton(b, () => enviar(`${u}/canciones/${c.id}/bolsa`, { bolsa: !c.bolsa })); }
    else if (s.tapar) { const c = e.mias.find(x => x.id === +s.tapar); conBoton(b, () => enviar(`${u}/canciones/${c.id}/tapar`, { tapar: !c.tapar })); }
    else if ('listo' in s) conBoton(b, () => enviar(`${u}/listo`, { listo: s.listo === '1' }));
    else if ('invitar' in s) conBoton(b, invitar);
    else if ('empezar' in s) {
      const f = e.jugadores.filter(j => !j.listo).map(j => j.nombre);
      if (await confirmar('¿Cerrar la lista y empezar?', `${cuantas(e.total, 'canción', 'canciones')}. Al empezar se sortea el cuadro y nadie puede añadir más.${e.entran ? ` ${e.entran === 1 ? 'Entra una canción' : `Entran ${e.entran} canciones`} de la bolsa, al azar.` : ''}${f.length ? ` Aún no ${f.length === 1 ? 'ha dicho que esté lista' : 'han dicho que estén listas'}: ${lista(f)}.` : ''}`, 'Empezar')) { conBoton(b, () => enviar(`${u}/empezar`)); }
    } else if (s.duda) conBoton(b, () => enviar(`${u}/dudas/${s.duda}`, s.r === 'distintas' ? { distintas: true } : { cambia: s.r }));
  });
  async function invitar() {
    const { codigo } = await leer(`/partidas/${e.id}/invitacion`), url = `${location.origin}/invitacion/${codigo}`;
    const d = dialogo('Invita al grupo', `<p>Pasa este enlace. Quien lo abra entra en la partida y, si no tiene cuenta, se la crea.</p>${enlaceHTML(url, 'inv')}${navigator.share ? '<button type="button" class="btn sec ancho" data-compartir>Compartir</button>' : ''}<button type="button" class="enlace" data-otro>Anular este enlace y crear otro</button>`);
    const c = $('[data-compartir]', d); if (c) c.onclick = () => navigator.share({ title: 'Kofufu: ' + e.titulo, url: $('#inv', d).value }).catch(() => {});
    $('[data-otro]', d).onclick = ev => conBoton(ev.currentTarget, async () => { const r = await enviar(`/partidas/${e.id}/invitacion`); $('#inv', d).value = `${location.origin}/invitacion/${r.codigo}`; aviso('Enlace nuevo. El anterior ya no vale.'); });
  }
  function cuadroTxt() {
    const pasan = e.directas ? `${e.directas === 1 ? 'una pasa directa' : e.directas + ' pasan directas'} a la segunda ronda` : '', n = e.entran;
    if (!abierta()) return `Cuadro de ${e.tam}${n ? `, con ${cuantas(n, 'canción', 'canciones')} de la bolsa` : ''}${pasan ? `: ${pasan}.` : n ? '.' : ', completo.'}`;
    const faltan = e.tam - e.total, bolsa = e.bolsa ? ` En la bolsa hay ${e.bolsa}` : '';
    if (!faltan) return `Cuadro de ${e.tam}, completo.${bolsa ? bolsa + ': ahora no hace falta ninguna.' : ''}`;
    if (!e.bolsa) return `Cuadro de ${e.tam}: ${pasan}.`;
    return `Cuadro de ${e.tam}: ${faltan === 1 ? 'falta una' : 'faltan ' + faltan}.${bolsa}: ${n < e.bolsa ? `${n === 1 ? 'entrará una' : 'entrarán ' + n}, al azar.` : `${n === 1 ? 'entra' : 'entran todas'}${pasan ? ` y ${pasan}` : ''}.`}`;
  }
  function oir(c) {
    const d = dialogo(c.titulo, `<p class="sub">${h(c.origen)}</p><div class="video oir-v"></div><p class="mal" role="alert"></p>`); d.classList.add('ancha');
    const mal = t => { $('.mal', d).textContent = t; };
    crearVideo($('.video', d), c.video, { onReady: ev => ev.target.playVideo(), onError: () => mal('YouTube no deja reproducir este vídeo aquí.') }, true)
      .then(p => { if (!p) return; if (d.isConnected) d.addEventListener('close', () => { try { p.destroy(); } catch { /* ya no está */ } }); else p.destroy(); }, x => mal(x.message));
  }
  const opcion = (c, t) => `<div class="du"><a href="https://www.youtube.com/watch?v=${h(c.video)}" target="_blank" rel="noopener" aria-label="Abrir ${h(c.titulo)} en YouTube">${lam(mini(c.video))}</a><div><small>${t}</small><b>${h(c.titulo)}</b><p>${h(c.origen)}${c.duracion ? ', ' + mmss(c.duracion) : ''}</p></div></div>`;
  function actualizar(n) {
    e = n;
    const fila = c => `<li class="mia" data-e="${c.estado}"><button type="button" class="oir" data-oir="${c.id}" aria-label="Escuchar ${h(c.titulo)}" title="Escuchar">${lam(mini(c.video))}${I.play}</button><div><b>${h(c.titulo)}</b><p>${h(c.origen)}</p>${c.estado === 'duda' ? '<p class="nota">En espera: el administrador mira si ya está.</p>' : c.estado === 'repetida' ? '<p class="nota mala">Ya estaba puesta. Quítala y pon otra.</p>' : abierta() ? '' : c.bolsa === 2 ? '<p class="nota">Salió de la bolsa: juega.</p>' : c.bolsa === 1 ? '<p class="nota">No hizo falta: no juega.</p>' : ''}</div>${abierta() && c.estado !== 'repetida' ? `<button type="button" class="mini ver" data-tapar="${c.id}" aria-pressed="${c.tapar}" title="Tapar el vídeo: solo se oirá">${I.ojo}<span>${c.tapar ? 'Solo audio' : 'Se ve el vídeo'}</span></button><button type="button" class="mini cambia" data-bolsa="${c.id}">${c.bolsa ? 'Pasar a mi lista' : 'Pasar a la bolsa'}</button>` : ''}${abierta() ? `<button type="button" class="quitar" data-quitar="${c.id}" aria-label="Quitar ${h(c.titulo)}">${I.x}</button>` : ''}</li>`;
    const lista1 = e.mias.filter(c => c.bolsa !== 1), reserva = e.mias.filter(c => c.bolsa === 1);
    $('#n-mias', main).textContent = lista1.length || '';
    pon($('#mias', main), lista1.length ? lista1.map(fila).join('') : `<li class="nada">${abierta() ? 'Todavía no has puesto ninguna. Pega un enlace arriba para empezar.' : 'No pusiste ninguna en esta partida.'}</li>`);
    pon($('#mi-bolsa', main), abierta() || reserva.length ? `<h2>Tu bolsa <span>${reserva.length || ''}</span></h2><p class="sub">${abierta() ? 'Canciones de reserva. Si al empezar faltan canciones para llenar el cuadro, se sacan al azar de la bolsa de todos. Las que no hagan falta no juegan.' : 'Las que se quedaron en la reserva.'}</p><ul class="mias">${reserva.length ? reserva.map(fila).join('') : '<li class="nada">No tienes ninguna en la bolsa. Marca «A la bolsa» al añadir una canción, o pasa aquí una de tu lista.</li>'}</ul>` : '');
    const mio = e.jugadores.find(j => j.id === yo.id), solo = e.jugadores.length === 1;
    pon($('#grupo', main), `<h2>El grupo</h2><ul class="grupo">${e.jugadores.map(j => `<li>${avatar(j)}<b>${h(j.nombre)}${j.id === yo.id ? ' (tú)' : ''}</b><span>${cuantas(j.puestas, 'canción', 'canciones')}${j.enBolsa ? `, ${j.enBolsa} en la bolsa` : ''}</span>${abierta() ? `<em data-l="${j.listo ? 1 : 0}">${j.listo ? 'Listo' : 'Poniendo'}</em>` : ''}</li>`).join('')}</ul>
      ${yo.admin && abierta() ? `<button type="button" class="btn ${solo ? 'pri' : 'sec'} ancho" data-invitar>${I.mas}Invitar al grupo</button>` : ''}
      <div class="total"><strong>${e.total}</strong><p>${e.total === 1 ? 'canción.' : 'canciones.'} ${e.tam ? cuadroTxt() : ''}</p></div>
      ${abierta() && mio && mio.puestas ? (mio.listo ? `<button type="button" class="btn sec ancho" data-listo="0">Quiero poner más</button>` : `<button type="button" class="btn ${yo.admin ? 'sec' : 'pri'} ancho" data-listo="1">${I.ok}Ya he terminado</button>`) : ''}
      ${yo.admin && abierta() && e.total > 1 ? `<button type="button" class="btn pri ancho" data-empezar${e.dudas.length ? ' disabled' : ''}>Empezar la partida</button>${e.dudas.length ? '<p class="sub">Resuelve antes las dudas.</p>' : ''}` : ''}`);
    if (yo.admin) pon($('#dudas', main), abierta() && e.dudas.length ? `<section class="dudas"><h2>¿Son la misma?</h2><p class="sub">Se parecen mucho. Ábrelas para escucharlas y decide.</p>${e.dudas.map(d => `<article class="duda">${opcion(d.otra, 'Ya estaba')}${opcion(d.nueva, 'La nueva')}<div class="duda-b"><button type="button" class="btn pri" data-duda="${d.nueva.id}" data-r="distintas">Son distintas</button><button type="button" class="btn sec" data-duda="${d.nueva.id}" data-r="nueva">La misma: cambiar la nueva</button><button type="button" class="btn sec" data-duda="${d.nueva.id}" data-r="otra">La misma: cambiar la que estaba</button></div></article>`).join('')}</section>` : '');
  }
  actualizar(inicial);
  return { actualizar, parar: quitarPrevia };
}

/* ---------- cuadro ---------- */
function vistaCuadro(main, inicial) {
  let e = inicial, ronda = null;
  const hueco = (s, est, votos) => s.t !== 'cancion' ? `<div class="hueco" data-s="${s.t}"><span class="tit">${{ oculta: 'Canción oculta', espera: 'Por decidir', directa: 'Pasa directa' }[s.t]}</span>${s.t === 'oculta' ? I.candado : ''}</div>`
    : `<div class="hueco" data-s="${est}">${lam(imagenDe(e.canciones[s.c]))}<span class="tit">${h(e.canciones[s.c].titulo)}</span>${votos != null ? `<b class="vt">${votos}</b>` : ''}</div>`;
  function cruce(c) {
    if (c.directa) return `<div class="cruce directa">${hueco(c.a, 'listo')}${c.a.t === 'cancion' ? '<i class="cc">Directa</i>' : hueco(c.b)}</div>`;
    if (c.gana) return `<button type="button" class="cruce" data-e="hecho" data-cruce="${c.id}">${hueco(c.a, c.gana === 'a' ? 'gana' : 'cae', c.n.a)}${hueco(c.b, c.gana === 'b' ? 'gana' : 'cae', c.n.b)}${c.moneda ? '<i class="cc">Moneda</i>' : ''}</button>`;
    const ya = e.actual?.id === c.id;
    return `<div class="cruce"${ya ? ' data-e="ahora"' : ''}>${hueco(c.a, ya ? 'ahora' : 'listo')}${hueco(c.b, ya ? 'ahora' : 'listo')}${ya ? '<i class="cc">Ahora</i>' : ''}</div>`;
  }
  main.innerHTML = '<div class="cuadro"><div class="cua-cab"><h1>Cuadro</h1><p class="sub"></p></div><nav class="rondas" aria-label="Rondas"></nav><div class="llave"></div></div>';
  const llave = $('.llave', main);
  const marcar = () => $$('[data-ronda]', main).forEach(b => b.setAttribute('aria-pressed', +b.dataset.ronda === ronda));
  function saltar(r, suave) { ronda = r; marcar(); const s = $(`.ronda[data-n="${r}"]`, llave); llave.scrollTo({ left: s.offsetLeft - llave.offsetLeft, behavior: suave && !quieto ? 'smooth' : 'auto' }); }
  llave.addEventListener('scroll', () => { if (innerWidth > 700) return; const r = Math.round(llave.scrollLeft / llave.clientWidth); if (r !== ronda) { ronda = r; marcar(); } }, { passive: true });
  main.addEventListener('click', ev => {
    const r = ev.target.closest('[data-ronda]'), c = ev.target.closest('[data-cruce]');
    if (r) saltar(+r.dataset.ronda, true); if (c) detalle(e.cruces.find(x => x.id === +c.dataset.cruce));
  });
  function detalle(c) {
    const un = l => { const k = e.canciones[c[l].c]; return `<section class="det ${l}"${c.gana === l ? ' data-gana' : ''}><a href="https://www.youtube.com/watch?v=${k.video}" target="_blank" rel="noopener" aria-label="Abrir ${h(k.titulo)} en YouTube">${lam(imagenDe(k))}</a><div><h3>${h(k.titulo)}</h3><p>${h(k.origen)}${k.de ? `. La puso ${h(jugadorDe(e, k.de).nombre)}` : ''}</p><p class="det-v"><b>${c.n[l]}</b>${c.votos[l].map(u => caraVoto(e, c, u)).join('')}<span class="sub">${h(lista(c.votos[l].map(u => jugadorDe(e, u).nombre + (c.dobles.includes(u) ? ' (voto doble)' : ''))))}</span></p></div></section>`; };
    dialogo(e.nombres[c.ronda], un('a') + un('b') + (c.moneda ? '<p class="sub">Empataron y decidió la moneda.</p>' : ''));
  }
  function actualizar(n) {
    e = n; const primero = ronda === null;
    $('.cua-cab .sub', main).textContent = e.estado === 'fin' ? 'Toca un cruce para ver quién votó qué.' : `${e.jugados} de ${e.porJugar} cruces jugados. Cada ronda se sortea de nuevo entre las que pasan.`;
    pon($('.rondas', main), e.nombres.map((r, i) => `<button type="button" data-ronda="${i}">${r}</button>`).join(''));
    llave.style.setProperty('--rondas', e.rondas);
    pon(llave, e.nombres.map((r, i) => `<section class="ronda" data-n="${i}"${i === e.rondas - 1 ? ' data-ult' : ''}><h2>${r}</h2><div class="cruces">${e.cruces.filter(c => c.ronda === i).map(c => `<div class="nodo">${cruce(c)}</div>`).join('')}</div></section>`).join(''));
    if (primero) saltar(e.estado === 'fin' ? (innerWidth > 700 ? 0 : e.rondas - 1) : (e.actual || e.porra)?.ronda ?? 0); else marcar();
  }
  actualizar(inicial);
  return { actualizar, parar() {} };
}

/* ---------- perfil ---------- */
/* ---------- probar emotes (solo el administrador; se llega desde la administración del sitio) ---------- */
async function vEmotes(vale) {
  const a = await leer('/admin'); if (!vale()) return; titulo("Probar emotes y voto doble");
  const otro = a.usuarios.find(u => u.id !== yo.id) || { id: yo.id + 1, nombre: 'Otro jugador', foto: null };
  marco('admin', `<main class="ajustes"><h1>Probar emotes y voto doble</h1><section class="caja" id="prueba-emotes"><p class="sub">Solo los ves y oyes tú: no se manda nada a nadie.</p>
      <div class="emo-escena"><div data-j="${yo.id}">${avatar(yo)}<b>${h(yo.nombre)}</b></div><div data-j="${otro.id}">${avatar(otro)}<b>${h(otro.nombre)}</b></div></div>
      <div class="emo-grupos"><div><h3>Uno solo</h3><div class="emos">${Emotes.botones(Emotes.PROPIOS)}</div></div><div><h3>Contra otro</h3><div class="emos">${Emotes.botones(Emotes.CONTRA)}</div></div></div>
      <h3>Banderas</h3><input type="search" class="emo-busca" data-emo-busca placeholder="Buscar bandera" aria-label="Buscar bandera" autocomplete="off"><div class="emo-paises">${Emotes.PAISES.map(([c, n]) => `<button type="button" data-emo-pais="${c}" aria-pressed="${c === Emotes.miPais()}">${Emotes.telaDe(c)}<span>${n}</span></button>`).join('')}</div></section>
      <section class="caja"><h2>Voto doble</h2><p class="sub">La animación que ve toda la mesa cuando alguien gasta el suyo. Aquí solo la ves y la oyes tú.</p><button type="button" class="btn doble" data-probar-doble><b>×2</b><span>Probar la animación</span></button></section></main>`);
  $('.ajustes').onclick = ev => {
    if (ev.target.closest('[data-probar-doble]')) return fxDoble(true);
    const pb = ev.target.closest('[data-emo-pais]'); if (pb) { for (const x of $$('[data-emo-pais]')) x.setAttribute('aria-pressed', x === pb); }
    const t = pb ? 'bandera' : ev.target.closest('[data-emote]')?.dataset.emote; if (!t) return;
    const raiz = $('.emo-escena'), r = raiz.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) raiz.scrollIntoView({ block: 'center' }); // en el móvil los botones quedan lejos de la escena
    Emotes.lanzar({ tipo: t, de: yo.id, a: Emotes.CONTRA.some(x => x[0] === t) ? otro.id : null, pais: $('[data-emo-pais][aria-pressed="true"]')?.dataset.emoPais }, [yo, otro], { suena: true, raiz });
  };
}

/* ---------- arranque ---------- */
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
(async function arrancar() {
  try { await identidad(); } catch (e) { document.body.dataset.p = 'puerta'; app.innerHTML = `<main class="puerta"><p class="logo grande">${logo}</p><h1>Sin conexión</h1><p>${h(e.message)}</p><button type="button" class="btn pri">Probar otra vez</button></main>`; $('button', app).onclick = () => location.reload(); return; }
  pintar();
})();
