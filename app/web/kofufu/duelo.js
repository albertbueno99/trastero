/* Las pantallas del directo: la que se comparte, la de votar, la porra y la final. */
'use strict';

/* ---------- reproductor de YouTube ---------- */
let ytListo;
function cargarYT() {
  return ytListo ||= new Promise((ok, mal) => {
    window.onYouTubeIframeAPIReady = () => ok(window.YT);
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { ytListo = null; s.remove(); mal(new Error('No se puede cargar YouTube. Revisa la conexión o si algún bloqueador lo impide.')); };
    document.head.append(s);
  });
}
async function crearVideo(sitio, video, avisos, controles) {
  const YT = await cargarYT(), div = document.createElement('div');
  if (!sitio.isConnected) return null;
  sitio.prepend(div);
  return new YT.Player(div, {
    videoId: video, width: '100%', height: '100%',
    playerVars: { controls: controles ? 1 : 0, rel: 0, playsinline: 1, iv_load_policy: 3, disablekb: controles ? 0 : 1, fs: 0, origin: location.origin },
    events: avisos
  });
}

const jugadorDe = (e, id) => e.jugadores.find(j => j.id === id) || { id, nombre: '¿?', foto: null };
const destino = e => { const a = e.actual; return a.ultimo || a.ronda === e.rondas - 1 ? null : e.nombres[a.ronda + 1].toLowerCase(); };
const fraseGana = (e, c, moneda) => { const d = destino(e); return `${c.titulo} ${moneda ? 'gana a cara o cruz y ' : ''}${d ? 'pasa a ' + d : 'gana la partida'}.`; };
const marcos = e => [e.canciones[e.actual.a], e.canciones[e.actual.b]];

function fichaJug(j, e, extra) { // extra: texto de estado y clase ya decididos
  const [v, st] = extra;
  return `data-j="${j.id}" data-v="${v}">${avatar(j)}<b>${h(j.nombre)}</b><span class="st">${st}</span>`;
}
function estadoJug(j, e, hecho, urge) {
  if (!j.activo) return ['fuera', 'No está'];
  if (j[hecho]) return ['si', hecho === 'votado' ? 'Ha votado' : 'Hecha'];
  if (urge) return ['urge', hecho === 'votado' ? '¡Vota ya!' : 'Falta'];
  return ['no', j.conectado ? 'Pensando' : 'Sin conexión'];
}

/** Iconos de los jugadores en el móvil: tocar uno abre los emotes contra él (o los tuyos). */
function iconosJug(ul, e, hecho, urge) {
  ul.style.setProperty('--n', e.jugadores.length);
  for (const j of e.jugadores) {
    let li = $(`[data-li="${j.id}"]`, ul); if (!li) { li = document.createElement('li'); li.dataset.li = j.id; ul.append(li); }
    const html = `${avatar(j)}<b>${h(j.nombre)}</b><span class="st">${estadoJug(j, e, hecho, urge)[1]}</span>`;
    let b = $('button', li); if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'jug'; b.dataset.para = b.dataset.j = j.id; b.title = j.id === yo.id ? 'Tus emotes' : 'Emotes contra ' + j.nombre; li.append(b); }
    b.dataset.v = estadoJug(j, e, hecho, urge)[0]; pon(b, html);
  }
}

/* ---------- voto doble ---------- */
const fraseDobles = n => n === 1 ? 'Hay un voto doble en juego' : `Hay ${n} votos dobles en juego`;
const caraVoto = (e, r, u) => { const j = jugadorDe(e, u), d = r.dobles.includes(u); return `<span${d ? ' class="x2"' : ''} title="${h(j.nombre)}${d ? ', con voto doble' : ''}">${avatar(j)}${d ? '<i>×2</i>' : ''}</span>`; };
/** Toda la mesa se entera de que alguien ha gastado su voto doble; ni quién ni a qué canción. */
function fxDoble(suena) {
  $('.doble-fx')?.remove();
  const d = document.createElement('div'); d.className = 'doble-fx'; d.setAttribute('role', 'status');
  const chispas = Array.from({ length: 28 }, (_, i) => `<i style="--g:${(i / 28 * 360 + Math.random() * 12).toFixed(1)}deg;--l:${(26 + Math.random() * 40).toFixed(1)}vmax;--d:${(Math.random() * .3).toFixed(2)}s;--w:${(5 + Math.random() * 9).toFixed(1)}px"></i>`).join('');
  d.innerHTML = `<div class="dfx-luz"></div><div class="dfx-rayos"></div><div class="dfx-ch" aria-hidden="true">${chispas}</div><div class="dfx-c"><b class="dfx-x" aria-hidden="true"><span>×</span>2</b><strong>¡Voto doble!</strong><p>Alguien acaba de gastar el suyo en este cruce.<br>Nadie sabe quién ni a qué canción.</p></div>`;
  document.body.append(d);
  const due = $('.duelo'); if (due) { due.classList.remove('dfx-t'); void due.offsetWidth; due.classList.add('dfx-t'); }
  if (suena) Sonido.doble();
  if (navigator.vibrate) navigator.vibrate([70, 50, 70, 50, 240]);
  setTimeout(() => d.remove(), 3700);
}

/** Para el indeciso: una moneda con las dos canciones elige su voto. Solo la ve quien la tira. */
function fxMoneda(A, B, l) {
  $('.moneda-fx')?.remove();
  const d = document.createElement('div'), c = l === 'a' ? A : B; d.className = 'moneda-fx ' + l;
  d.innerHTML = `<div class="mfx-m" style="--fin:${l === 'a' ? 2160 : 2340}deg"><i class="a" style="background-image:url(${imagenDe(A)})"></i><i class="b" style="background-image:url(${imagenDe(B)})"></i></div><strong>${h(c.titulo)}</strong><p>Lo ha decidido la moneda. Puedes cambiarlo si no te convence.</p>`;
  document.body.append(d); Sonido.lanzar();
  setTimeout(() => d.remove(), quieto ? 2200 : 3300);
  return new Promise(ok => setTimeout(() => { Sonido.golpe(9); ok(); }, quieto ? 100 : 1450));
}

/* ---------- pantalla compartida ---------- */
function vistaPantalla(main, inicial) {
  let clave = '', parte = null;
  function actualizar(e) {
    const k = e.fase === 'porra' ? 'porra' : e.actual ? `${e.actual.id}.${e.actual.a}.${e.canciones[e.actual.a].video}.${e.canciones[e.actual.b].video}` : '';
    if (k !== clave) { parte?.parar(); clave = k; main.innerHTML = ''; parte = !k ? null : k === 'porra' ? porraPantalla(main, e) : dueloPantalla(main, e); }
    parte?.actualizar(e);
  }
  actualizar(inicial);
  return { actualizar, parar: () => parte?.parar() };
}

function dueloPantalla(main, e0) {
  let e = e0, local = 'votando', primera = true, vivo = true, tictac = 0, raf = 0, moneda = null, contados = 0, dob = 0;
  const esperas = new Set(), luego = (f, ms) => { const t = setTimeout(() => { esperas.delete(t); if (vivo) f(); }, ms); esperas.add(t); };
  const [A, B] = marcos(e), C = { a: A, b: B }, rep = {};

  const lado = (l, c) => `<article class="lado ${l}${c.tapar ? ' sinvideo' : ''}" data-l="${l}">
    <div class="video"><div class="lam" style="--img:url(${mini(c.video)})"></div><div class="solo" aria-hidden="true">${'<i></i>'.repeat(17)}</div>
      <button type="button" class="gordo" data-play="${l}" aria-label="Reproducir ${h(c.titulo)}">${I.play}</button>
      <div class="roto" hidden><p>YouTube no deja reproducir este vídeo aquí.</p><div><a class="btn sec" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${c.video}">Abrir en YouTube</a><button type="button" class="btn pri" data-cambiar="${c.id}">Poner otro enlace</button></div></div>
      <div class="votantes"></div><p class="autor"></p></div>
    <div class="mandos"><button type="button" class="mini" data-play="${l}" aria-label="Reproducir o pausar ${h(c.titulo)}">${I.play}</button><input type="range" min="0" max="100" value="0" step="0.1" aria-label="Posición de ${h(c.titulo)}" data-barra="${l}"><span class="tiempo">0:00</span>
      <label class="vol" title="Volumen">${I.sonido}<input type="range" min="0" max="100" value="80" aria-label="Volumen de ${h(c.titulo)}" data-vol="${l}" style="--p:80%"></label>
      <button type="button" class="mini ver" data-ver="${l}" aria-pressed="${c.tapar}">${I.ojo}<span>${c.tapar ? 'Ver vídeo' : 'Solo audio'}</span></button></div>
    <div class="ficha"><h2>${h(c.titulo)}</h2><p>${h(c.origen)}</p></div>
    <div class="res"><div class="barra"><i></i></div><b class="num">0</b></div></article>`;
  main.innerHTML = `<div class="duelo es-pantalla" data-fase="votando"><div class="due-cab"><h1>${h(e.actual.nombre)}</h1><p class="cruce-n">${e.actual.de > 1 ? `Cruce ${e.actual.num} de ${e.actual.de}` : 'El último cruce'}</p><p class="hay-doble" hidden></p></div>
    <ul class="jugadores" style="--n:${e.jugadores.length}"></ul>
    <div class="ring">${lado('a', A)}<div class="vs" aria-hidden="true"><span class="vs-t">VS</span></div>${lado('b', B)}</div>
    <canvas class="mesa" aria-hidden="true"></canvas><p class="sale" aria-hidden="true"></p>
    <footer class="pie"><p class="msg" role="status"></p><button type="button" class="btn sec pie-c" data-cerrar-voto hidden>Cerrar votación</button><div class="pie-b"><button type="button" class="btn sec" data-repetir>Repetir votación</button><button type="button" class="btn pri" data-sig></button></div></footer></div>`;
  const due = $('.duelo', main), L = l => $('.lado.' + l, main), msg = t => { const m = $('.msg', due); if (m.textContent !== t) m.textContent = t; };
  const fase = f => { local = f; due.dataset.fase = f; };
  const n = () => e.jugadores.filter(j => j.activo).length;

  /* reproductores */
  for (const l of ['a', 'b']) {
    const s = L(l); mejorar($('.lam', s), C[l].video);
    crearVideo($('.video', s), C[l].video, {
      onReady: ev => { if (vivo) { ev.target.setVolume(+$('[data-vol]', s).value); rep[l].listo = true; if (rep[l].pendiente) ev.target.playVideo(); } },
      onStateChange: ev => {
        const suena = ev.data === 1;
        s.classList.toggle('suena', suena); $('.mini[data-play]', s).innerHTML = suena ? I.pausa : I.play;
        if (suena) { s.classList.add('empezada'); rep[l].pendiente = false; const o = rep[l === 'a' ? 'b' : 'a']; if (o?.listo) o.yt.pauseVideo(); }
      },
      onError: () => { $('.roto', s).hidden = false; }
    }).then(p => { if (p) { if (!vivo) return p.destroy(); rep[l].yt = p; } }, er => { $('.roto p', s).textContent = er.message; $('.roto', s).hidden = false; });
    rep[l] = { yt: null, listo: false, pendiente: false, arrastra: false };
  }
  const pausar = () => { for (const l of ['a', 'b']) { rep[l].pendiente = false; if (rep[l].listo) rep[l].yt.pauseVideo(); } };
  const pintarBarra = (r, p) => r.style.setProperty('--p', p + '%');
  const reloj = setInterval(() => {
    for (const l of ['a', 'b']) {
      const p = rep[l]; if (!p.listo || p.arrastra) continue;
      const d = p.yt.getDuration?.() || 0, t = p.yt.getCurrentTime?.() || 0, r = $('[data-barra]', L(l));
      if (d) { r.max = d; r.value = t; pintarBarra(r, t / d * 100); $('.tiempo', L(l)).textContent = mmss(t) + ' / ' + mmss(d); }
    }
  }, 250);
  due.addEventListener('input', ev => {
    const s = ev.target.dataset;
    if (s.barra) { rep[s.barra].arrastra = true; pintarBarra(ev.target, ev.target.value / ev.target.max * 100); $('.tiempo', L(s.barra)).textContent = mmss(ev.target.value) + ' / ' + mmss(ev.target.max); }
    if (s.vol) { pintarBarra(ev.target, ev.target.value); if (rep[s.vol].listo) rep[s.vol].yt.setVolume(+ev.target.value); }
  });
  due.addEventListener('change', ev => { const l = ev.target.dataset.barra; if (l) { if (rep[l].listo) rep[l].yt.seekTo(+ev.target.value, true); setTimeout(() => { rep[l].arrastra = false; }, 400); } });

  due.addEventListener('click', async ev => {
    const b = ev.target.closest('button'); if (!b) return; const s = b.dataset;
    if (s.play) {
      const p = rep[s.play];
      if (!p.listo) { p.pendiente = true; return; }
      if (p.yt.getPlayerState() === 1) p.yt.pauseVideo(); else p.yt.playVideo();
    } else if (s.ver) {
      const on = L(s.ver).classList.toggle('sinvideo'); b.setAttribute('aria-pressed', on); $('span', b).textContent = on ? 'Ver vídeo' : 'Solo audio';
    } else if (s.cambiar) cambiarEnlace(e.id, +s.cambiar);
    else if (s.jug) {
      const j = jugadorDe(e, +s.jug);
      if (!j.activo) return conBoton(b, () => enviar(`/partidas/${e.id}/jugador/${j.id}`, { activo: true }));
      if (await confirmar(`¿${j.nombre} no está?`, 'No se esperará su voto. Vuelve a contar en cuanto vote.', 'No está')) enviar(`/partidas/${e.id}/jugador/${j.id}`, { activo: false }).catch(x => aviso(x.message, true));
    } else if ('cerrarVoto' in s) {
      const f = e.jugadores.filter(j => j.activo && !j.votado).map(j => j.nombre);
      if (await confirmar('¿Cerrar la votación?', `${f.length === 1 ? 'Falta' : 'Faltan'} ${lista(f)}. Se contará sin ${f.length === 1 ? 'su voto' : 'sus votos'}.`, 'Cerrar votación')) enviar(`/partidas/${e.id}/cerrar`).catch(x => aviso(x.message, true));
    } else if ('repetir' in s) {
      if (await confirmar('¿Repetir esta votación?', 'Se borran los votos de este cruce y se vuelve a votar.', 'Repetir votación')) enviar(`/partidas/${e.id}/repetir`).catch(x => aviso(x.message, true));
    } else if ('sig' in s) conBoton(b, () => enviar(`/partidas/${e.id}/siguiente`));
  });

  /* votación y recuento */
  function cifras(va, vb, tot) {
    due.style.setProperty('--va', va / tot); due.style.setProperty('--vb', vb / tot);
    $('.a .num', due).textContent = Math.floor(va + .02); $('.b .num', due).textContent = Math.floor(vb + .02);
  }
  function jugadores() {
    const faltan = e.jugadores.filter(j => j.activo && !j.votado), urge = e.fase === 'votando' && faltan.length === 1 && n() > 1;
    const ul = $('.jugadores', due); ul.style.setProperty('--n', e.jugadores.length);
    for (const j of e.jugadores) {
      let li = $(`[data-li="${j.id}"]`, ul); if (!li) { li = document.createElement('li'); li.dataset.li = j.id; ul.append(li); }
      pon(li, `<button type="button" class="jug" data-jug="${j.id}" ${fichaJug(j, e, estadoJug(j, e, 'votado', urge))}</button>`);
    }
    return { faltan, urge };
  }
  function votacion() {
    const { faltan, urge } = jugadores(), han = e.jugadores.filter(j => j.votado).length;
    if (!primera && han > contados) Sonido.voto(han - 1);
    contados = han;
    fase(urge ? 'urge' : 'votando');
    msg(urge ? `¡${faltan[0].nombre}, solo faltas tú!` : 'Votad desde el móvil. Nadie ve a quién hasta el final.');
    $('.pie-c', due).hidden = !han;
    if (urge && !tictac) { let par = 0; tictac = setInterval(() => Sonido.prisa(par++ % 2), 500); }
    if (!urge) { clearInterval(tictac); tictac = 0; }
  }
  function limpio() {
    for (const t of esperas) clearTimeout(t); esperas.clear(); cancelAnimationFrame(raf); moneda?.parar(); moneda = null;
    delete due.dataset.gana; cifras(0, 0, 1); $$('.votantes', due).forEach(v => { v.innerHTML = ''; }); $$('.autor', due).forEach(v => { v.innerHTML = ''; v.hidden = true; });
    $('.mesa', due).classList.remove('puesta'); $('.sale', due).className = 'sale';
  }
  function cerrada() {
    clearInterval(tictac); tictac = 0; pausar(); jugadores(); $('.pie-c', due).hidden = true;
    fase('cuenta'); msg('Votación cerrada'); Sonido.campana(2); luego(contar, quieto ? 50 : 1100);
  }
  function contar() {
    const r = e.actual.resultado, a = r.n.a, b = r.n.b, tot = a + b, min = Math.min(a, b), T1 = 1500, T2 = 900, T3 = 1000;
    fase('recuento'); msg('Contando votos'); Sonido.redoble(2.4);
    if (quieto) { cifras(a, b, tot); return contado(r); }
    const t0 = performance.now();
    (function paso(t) {
      if (!vivo) return;
      const s = Math.max(0, t - t0); let va, vb;
      if (s < T1) { let k = s / T1; k = k * k * (3 - 2 * k); va = min * Math.min(1, k + .06 * Math.sin(s / 90)); vb = min * Math.min(1, k + .06 * Math.cos(s / 90)); }
      else if (s < T1 + T2) va = vb = min;
      else { let z = Math.min(1, (s - T1 - T2) / T3); z = 1 - (1 - z) ** 3; va = min + (a - min) * z; vb = min + (b - min) * z; }
      cifras(Math.max(0, va), Math.max(0, vb), tot);
      if (s < T1 + T2 + (a === b ? 0 : T3)) raf = requestAnimationFrame(paso); else { cifras(a, b, tot); contado(r); }
    })(t0);
  }
  function votantes(r) { for (const l of ['a', 'b']) $(`.${l} .votantes`, due).innerHTML = r.votos[l].map(u => caraVoto(e, r, u)).join(''); }
  function contado(r) {
    votantes(r);
    if (!r.moneda) return luego(() => fin(true), quieto ? 0 : 500);
    fase('empate'); msg(`¡Empate a ${r.n.a}! Que decida la moneda.`); Sonido.empate();
    luego(() => lanzar(r), quieto ? 50 : 1300);
  }
  const cargar = u => new Promise(ok => { const m = new Image(); m.onload = () => ok(m); m.onerror = () => { if (u.startsWith('data:')) return ok(m); cargar(lamina(3)).then(ok); }; m.src = u; });
  async function lanzar(r) {
    const g = r.gana, p = g === 'a' ? 'b' : 'a', cs = getComputedStyle(document.documentElement), t = x => cs.getPropertyValue('--' + x).trim();
    const [mg, mp] = await Promise.all([cargar(imagenDe(C[g])), cargar(imagenDe(C[p])), document.fonts.load('40px Anton').catch(() => {})]);
    if (!vivo || local !== 'empate') return;
    fase('sorteo'); msg('La moneda está en el aire');
    const mesa = $('.mesa', due); mesa.classList.add('puesta');
    const cara = (l, m) => ({ img: m, titulo: C[l].titulo.length > 34 ? C[l].titulo.slice(0, 33) + '…' : C[l].titulo, color: t(l), sobre: t(l + '-t'), tinta: '#190a3a' });
    moneda = Moneda(mesa, {
      gana: cara(g, mg), pierde: cara(p, mp), arriba: 70, abajo: 90, semilla: r.moneda, directo: quieto,
      alLanzar: () => Sonido.lanzar(),
      alGolpear: f => { Sonido.golpe(f); if (f > 3) { due.style.setProperty('--f', Math.min(1, f / 14)); due.classList.remove('golpe'); void due.offsetWidth; due.classList.add('golpe'); } },
      alAcabar: y => {
        const s = $('.sale', due); s.style.top = y > .5 ? '26%' : '74%'; msg(`Ha salido ${C[g].titulo}.`);
        luego(() => { s.textContent = `¡${C[g].titulo}!`; s.classList.add('ya', g); Sonido.campana(1); }, quieto ? 0 : 450);
        luego(() => { s.classList.remove('ya'); moneda?.parar(); mesa.classList.remove('puesta'); fin(true); }, 2500);
      }
    });
  }
  function fin(nuevo) {
    const r = e.actual.resultado, g = r.gana;
    due.dataset.gana = g; fase('fin'); if (nuevo) Sonido.gana();
    remate();
    if (e.fase === 'revelando') enviar(`/partidas/${e.id}/revelado`).catch(() => {});
  }
  /** Lo que solo se sabe cuando el servidor da por enseñado el resultado. */
  function remate() {
    const r = e.actual.resultado, g = r.gana, p = g === 'a' ? 'b' : 'a', d = destino(e), de = e.canciones[C[p].id].de;
    const ag = $(`.${g} .autor`, due), ap = $(`.${p} .autor`, due);
    pon(ag, `<span>${r.moneda ? 'Pasa por la moneda' : d ? 'Pasa a ' + d : 'Gana la partida'}</span>`); ag.hidden = false;
    if (de) { const j = jugadorDe(e, de); pon(ap, `${avatar(j)}<span>La puso <b>${h(j.nombre)}</b></span>`); ap.hidden = false; }
    const ac = e.actual.porra?.[g] || [];
    msg(fraseGana(e, C[g], r.moneda) + (r.dobles.length ? ` Voto doble de ${lista(r.dobles.map(u => jugadorDe(e, u).nombre))}.` : '') + (ac.length ? ` ${ac.length === 1 ? 'Acertó' : 'Acertaron'} la porra: ${lista(ac.map(u => jugadorDe(e, u).nombre))}.` : ''));
    $('[data-sig]', due).textContent = e.actual.ultimo ? 'Ver la ganadora' : 'Siguiente cruce';
    $('.pie-b', due).classList.toggle('espera', e.fase !== 'resultado');
  }

  function actualizar(nuevo) {
    e = nuevo;
    const nd = e.actual.dobles || 0, chip = $('.hay-doble', due);
    if (!primera && nd > dob) fxDoble(true);
    dob = nd; chip.hidden = !nd; if (nd) chip.textContent = fraseDobles(nd);
    if (e.fase === 'votando') { if (!['votando', 'urge'].includes(local)) { limpio(); contados = 0; } votacion(); }
    else if (e.fase === 'revelando') { if (['votando', 'urge'].includes(local)) { const han = e.jugadores.filter(j => j.votado).length; if (!primera && han > contados) Sonido.voto(han - 1); cerrada(); } }
    else if (e.fase === 'resultado') {
      if (['votando', 'urge'].includes(local)) { const r = e.actual.resultado; clearInterval(tictac); tictac = 0; pausar(); $('.pie-c', due).hidden = true; jugadores(); cifras(r.n.a, r.n.b, r.n.a + r.n.b); votantes(r); fin(false); }
      else if (local === 'fin') { jugadores(); remate(); }
    }
    primera = false;
  }
  return {
    actualizar,
    parar() { vivo = false; clearInterval(reloj); clearInterval(tictac); cancelAnimationFrame(raf); moneda?.parar(); for (const t of esperas) clearTimeout(t); for (const l of ['a', 'b']) try { rep[l].yt?.destroy(); } catch { /* ya no está */ } }
  };
}
function cambiarEnlace(id, cancion) {
  const d = dialogo('Poner otro enlace', `<form class="formu"><label>Enlace de YouTube<input name="enlace" required autocomplete="off" placeholder="https://youtu.be/…"></label><p class="sub">La canción sigue siendo la misma: solo cambia el vídeo.</p><button class="btn pri ancho">Cambiar vídeo</button></form>`);
  $('form', d).onsubmit = ev => { ev.preventDefault(); conBoton($('form .btn', d), async () => { await enviar(`/partidas/${id}/canciones/${cancion}/enlace`, { enlace: ev.target.enlace.value }); d.close(); }); };
}

/* ---------- porra ---------- */
function porraPantalla(main, e0) {
  let e = e0;
  main.innerHTML = `<div class="porra"><div class="due-cab"><h1>La porra</h1><p class="cruce-n">${h(e.porra.nombre)}</p></div><ul class="jugadores"></ul>
    <p class="porra-t">Elige en tu móvil quién gana cada cruce. Es secreto hasta que se juegue.</p>
    <ul class="apuestas">${e.porra.cruces.map(c => `<li class="apuesta">${['a', 'b'].map(l => { const k = e.canciones[c[l]]; return `<div class="opcion ${l}">${lam(imagenDe(k))}<b>${h(k.titulo)}</b></div>`; }).join('<i class="vs">VS</i>')}</li>`).join('')}</ul>
    <footer class="pie"><p class="msg" role="status"></p><button type="button" class="btn pri" data-sig>${e.porra.de > 1 ? 'Empezar ' + h(e.porra.nombre.toLowerCase()) : 'Empezar la final'}</button></footer></div>`;
  $('[data-sig]', main).onclick = async ev => {
    const b = ev.currentTarget, f = e.jugadores.filter(j => j.activo && j.conectado && !j.apostado).map(j => j.nombre);
    if (f.length && !await confirmar('¿Empezar ya?', `${f.length === 1 ? 'Aún no ha terminado su porra' : 'Aún no han terminado su porra'}: ${lista(f)}.`, 'Empezar')) return;
    conBoton(b, () => enviar(`/partidas/${e.id}/siguiente`));
  };
  let antes = null;
  return {
    parar() {},
    actualizar(n) {
      e = n; const ul = $('.jugadores', main), han = e.jugadores.filter(j => j.apostado).length, act = e.jugadores.filter(j => j.activo);
      ul.style.setProperty('--n', e.jugadores.length);
      pon(ul, e.jugadores.map(j => `<li class="jug" ${fichaJug(j, e, estadoJug(j, e, 'apostado', false))}</li>`).join(''));
      if (antes !== null && han > antes) Sonido.voto(han - 1); antes = han;
      $('.msg', main).textContent = act.every(j => j.apostado) ? 'Todas las porras están hechas.' : `${han} de ${act.length} porras hechas.`;
    }
  };
}

/* ---------- votar, desde el móvil ---------- */
function vistaVotar(main, inicial) {
  let clave = null, e = inicial, mio = null, dob = null, tirando = false;
  async function votarA(l) {
    const antes = mio; mio = l; marcar(); Sonido.miVoto();
    try { await enviar(`/partidas/${e.id}/votar`, { cruce: e.actual.id, lado: mio }); } catch (x) { mio = antes; marcar(); aviso(x.message, true); }
  }
  function montar() {
    if (e.fase === 'porra') {
      main.innerHTML = `<div class="porra es-mia"><div class="due-cab"><h1>Tu porra</h1><p class="cruce-n">${h(e.porra.nombre)}</p></div><ul class="jugadores"></ul><p class="porra-t">¿Quién gana cada cruce? Nadie ve lo que eliges. Esto no es tu voto.</p><ul class="apuestas"></ul><p class="msg" role="status"></p></div>`;
      return;
    }
    const [A, B] = marcos(e);
    const lado = (l, c) => `<button type="button" class="lado ${l}" data-votar="${l}" aria-pressed="false"><div class="video">${lam(imagenDe(c))}<div class="votantes"></div><p class="autor" hidden></p></div><div class="ficha"><h2>${h(c.titulo)}</h2><p>${h(c.origen)}</p></div><span class="marca">${I.ok}<span>Tu voto</span></span><div class="res"><b class="num"></b></div></button>`;
    main.innerHTML = `<div class="duelo es-voto" data-fase="votando"><div class="due-cab"><h1>¿Con cuál te quedas?</h1><p class="cruce-n">${h(e.actual.nombre)}${e.actual.de > 1 ? `, cruce ${e.actual.num} de ${e.actual.de}` : ''}</p><p class="hay-doble" hidden></p></div><ul class="jugadores"></ul>
      <div class="ring">${lado('a', A)}<div class="vs" aria-hidden="true"><span class="vs-t">VS</span></div>${lado('b', B)}</div><footer class="pie"><p class="msg" role="status"></p><button type="button" class="btn sec azar" data-azar hidden>Tirar moneda</button><button type="button" class="btn doble" data-doble hidden></button><button type="button" class="btn sec" data-tiro hidden>Pegarme un tiro</button></footer></div>`;
  }
  main.addEventListener('click', async ev => {
    const v = ev.target.closest('[data-votar]'), p = ev.target.closest('[data-apuesta]'), d = ev.target.closest('[data-doble]');
    if (d && e.fase === 'votando' && e.actual.miDoble === 'libre') {
      const cruce = e.actual.id;
      if (await confirmar('¿Gastar tu voto doble aquí?', 'Tu voto en este cruce valdrá por dos. Solo tienes uno en toda la partida y no se puede retirar. Todos verán que alguien lo ha usado, pero no quién ni a qué canción hasta que se cuenten los votos.', 'Gastar voto doble')) conBoton(d, () => enviar(`/partidas/${e.id}/doble`, { cruce }));
      return;
    }
    if (ev.target.closest('[data-azar]') && e.fase === 'votando' && !tirando) {
      const cruce = e.actual.id, l = crypto.getRandomValues(new Uint8Array(1))[0] & 1 ? 'a' : 'b';
      tirando = true; try { await fxMoneda(...marcos(e), l); } finally { tirando = false; }
      if (e.fase === 'votando' && e.actual?.id === cruce) votarA(l);
      return;
    }
    if (v && e.fase === 'votando' && !tirando) votarA(v.dataset.votar);
    if (p) {
      const c = e.porra?.cruces.find(x => x.id === +p.dataset.apuesta); if (!c) return;
      const antes = c.mia; c.mia = p.dataset.l; apuestas();
      try { await enviar(`/partidas/${e.id}/porra`, { cruce: c.id, lado: c.mia }); } catch (x) { c.mia = antes; apuestas(); aviso(x.message, true); }
    }
  });
  const marcar = () => $$('[data-votar]', main).forEach(b => b.setAttribute('aria-pressed', b.dataset.votar === mio));
  function apuestas() {
    iconosJug($('.jugadores', main), e, 'apostado', false);
    const cs = e.porra.cruces, f = cs.filter(c => !c.mia).length, ul = $('.apuestas', main);
    if (!ul.children.length) ul.innerHTML = cs.map(c => `<li class="apuesta">${['a', 'b'].map(l => { const k = e.canciones[c[l]]; return `<button type="button" class="opcion ${l}" data-apuesta="${c.id}" data-l="${l}">${lam(imagenDe(k))}<b>${h(k.titulo)}</b></button>`; }).join('<i class="vs" aria-hidden="true">VS</i>')}</li>`).join('');
    $$('[data-apuesta]', ul).forEach(b => b.setAttribute('aria-pressed', cs.find(c => c.id === +b.dataset.apuesta).mia === b.dataset.l));
    $('.msg', main).textContent = f ? `Te ${f === 1 ? 'queda' : 'quedan'} ${cuantas(f, 'cruce', 'cruces')}.` : 'Porra completa. Puedes cambiarla hasta que empiece la ronda.';
  }
  function actualizar(n) {
    e = n;
    const k = e.fase === 'porra' ? 'porra' : e.actual ? String(e.actual.id) : '';
    if (k !== clave) { if (clave !== null && navigator.vibrate) navigator.vibrate(60); clave = k; mio = null; dob = null; montar(); }
    if (e.fase === 'porra') return apuestas();
    const due = $('.duelo', main), a = e.actual, r = a.resultado && e.fase === 'resultado' ? a.resultado : null, faltan = e.jugadores.filter(j => j.activo && !j.votado), urge = e.fase === 'votando' && faltan.length === 1 && e.jugadores.filter(j => j.activo).length > 1;
    iconosJug($('.jugadores', due), e, 'votado', urge);
    mio = a.miVoto; marcar();
    const nd = a.dobles || 0, chip = $('.hay-doble', due), bd = $('[data-doble]', due), aqui = a.miDoble === 'aqui';
    if (dob !== null && nd > dob) fxDoble(aqui); // en el móvil solo suena el de quien lo ha gastado
    dob = nd; chip.hidden = !nd; if (nd) chip.textContent = fraseDobles(nd);
    $('[data-azar]', due).hidden = e.fase !== 'votando' || !!mio;
    bd.hidden = !(aqui || (a.miDoble === 'libre' && e.fase === 'votando')); bd.dataset.e = a.miDoble;
    pon(bd, aqui ? '<b>×2</b><span>Tu voto vale doble en este cruce</span>' : '<b>×2</b><span>Voto doble</span>');
    due.dataset.fase = r ? 'fin' : e.fase === 'revelando' ? 'cuenta' : urge ? 'urge' : 'votando';
    $$('[data-votar]', due).forEach(b => { b.disabled = e.fase !== 'votando'; });
    $('[data-tiro]', due).hidden = !r || e.canciones[r.gana === 'a' ? a.b : a.a].de !== yo.id;
    const m = $('.msg', due), porra = a.miPorra ? ` En tu porra gana ${e.canciones[a[a.miPorra]].titulo}.` : '';
    if (r) {
      const [A, B] = marcos(e), C = { a: A, b: B }, p = r.gana === 'a' ? 'b' : 'a', de = e.canciones[C[p].id].de;
      due.dataset.gana = r.gana;
      for (const l of ['a', 'b']) { $(`.${l} .num`, due).textContent = r.n[l]; pon($(`.${l} .votantes`, due), r.votos[l].map(u => caraVoto(e, r, u)).join('')); }
      const d = destino(e); pon($(`.${r.gana} .autor`, due), `<span>${r.moneda ? 'Pasa por la moneda' : d ? 'Pasa a ' + d : 'Gana la partida'}</span>`);
      if (de) pon($(`.${p} .autor`, due), `${avatar(jugadorDe(e, de))}<span>La puso <b>${h(jugadorDe(e, de).nombre)}</b></span>`);
      $$('.autor', due).forEach(x => { x.hidden = !x.innerHTML; });
      m.textContent = (a.miPorra ? (a.miPorra === r.gana ? '¡Has acertado la porra! ' : 'Has fallado la porra. ') : '') + 'El siguiente cruce aparecerá aquí solo.';
    } else {
      delete due.dataset.gana; $$('.num', due).forEach(x => { x.textContent = ''; }); $$('.votantes', due).forEach(x => pon(x, '')); $$('.autor', due).forEach(x => { x.hidden = true; });
      m.textContent = e.fase === 'revelando' ? 'Votación cerrada. Mira la pantalla: están contando.' : mio ? 'Voto guardado. Puedes cambiarlo hasta que voten todos.' : urge && faltan[0].id === yo.id ? 'Solo faltas tú. ¡Vota ya!' : 'Toca una canción para votar.' + porra;
    }
  }
  actualizar(inicial);
  return { actualizar, parar() {} };
}

/* ---------- final ---------- */
function vistaFinal(main, inicial) {
  let visto = null;
  function actualizar(e) {
    if (!e.campeona || !pon(main, finalHTML(e))) return;
    if (!visto) { visto = true; if (despuesDelDuelo) { Sonido.gana(); despuesDelDuelo = false; } }
    mejorar($('.gan-v .lam', main), e.canciones[e.campeona].video);
    $('[data-oir]', main).onclick = ev => { const s = $('.gan-v', main); ev.currentTarget.remove(); $('.lam', s).remove(); crearVideo(s, e.canciones[e.campeona].video, { onReady: x => x.target.playVideo() }, true).catch(x => aviso(x.message, true)); };
  }
  actualizar(inicial);
  return { actualizar, parar() {} };
}
function finalHTML(e) {
  const c = e.canciones[e.campeona], j = jugadorDe(e, c.de), final = e.cruces.at(-1);
  const ranking = e.hayPorra ? [...e.jugadores].sort((a, b) => b.puntos - a.puntos) : [], mejor = ranking[0]?.puntos;
  const lejos = {}; for (const x of e.cruces) for (const s of [x.a, x.b]) if (s.t === 'cancion') { const u = e.canciones[s.c].de; lejos[u] = Math.max(lejos[u] ?? 0, x.ronda); }
  return `<div class="final"><section class="gan"><div class="gan-v">${lam(mini(c.video))}<button type="button" class="gordo" data-oir aria-label="Escuchar ${h(c.titulo)}">${I.play}</button></div>
    <div class="gan-t"><p class="gan-k">La ganadora</p><h1>${h(c.titulo)}</h1><p class="sub">${h(c.origen)}</p><p class="gan-de" data-j="${j.id}">${avatar(j)}<span>La puso <b>${h(j.nombre)}</b></span></p><p class="sub">Ganó la final ${final.moneda ? `a cara o cruz, tras empatar a ${final.n.a}` : `por ${Math.max(final.n.a, final.n.b)} a ${Math.min(final.n.a, final.n.b)}`}.</p><a class="btn pri" href="/kofufu/partida/${e.id}/cuadro">Ver el cuadro entero</a></div></section>
    <div class="tablas">${ranking.length ? `<section><h2>La porra</h2><ol class="tabla">${ranking.map(x => `<li data-j="${x.id}"${x.puntos === mejor && mejor ? ' class="uno"' : ''}>${avatar(x)}<b>${h(x.nombre)}</b><span>${cuantas(x.puntos, 'punto', 'puntos')}</span></li>`).join('')}</ol><p class="sub">Cada ronda acertada vale el doble que la anterior.</p></section>` : ''}
    <section><h2>Hasta dónde llegó cada uno</h2><ol class="tabla">${e.jugadores.filter(x => x.id in lejos).sort((a, b) => (b.id === c.de) - (a.id === c.de) || lejos[b.id] - lejos[a.id]).map(x => `<li data-j="${x.id}"${x.id === c.de ? ' class="uno"' : ''}>${avatar(x)}<b>${h(x.nombre)}</b><span>${x.id === c.de ? 'Ganó' : h(e.nombres[lejos[x.id]])}</span></li>`).join('')}</ol></section></div></div>`;
}
let despuesDelDuelo = false;
