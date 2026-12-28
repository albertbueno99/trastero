/* La página: pide el estado cada vez que el servidor avisa de un cambio y lo pinta.
   Con #pantalla se ve como en la tele: sin mandos y sin chivar la respuesta. */
'use strict';
const JUEGO = 'zantex-party';
let yo = null, e = null;
const Dib = {
  menos: svg('<path d="M5 12h14"/>'), mas: svg('<path d="M12 5v14M5 12h14"/>'), atras: svg('<path d="M14.500 6l-6 6 6 6"/>'), sigue: svg('<path d="M9.500 6l6 6-6 6"/>'),
  puntos: svg('<g fill="currentColor" stroke="none"><circle cx="5.500" cy="12" r="1.800"/><circle cx="12" cy="12" r="1.800"/><circle cx="18.500" cy="12" r="1.800"/></g>'),
  lapiz: svg('<path d="M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19z"/>'), tele: svg('<rect x="3" y="5" width="18" height="12" rx="1.500"/><path d="M8.500 20.500h7"/>'), nueva: svg('<path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.500 3.500v4h-4"/>'),
  salir: svg('<path d="M14 4H5.500v16H14M10.500 12h10M17 8.500l3.500 3.500-3.500 3.500"/>'), sol: svg('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M18.400 5.600L17 7M7 17l-1.400 1.400"/>'), luna: svg('<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z"/>')
};
const boton = (accion, texto, clase = '', datos = '') => `<button type="button" class="${clase}" data-a="${accion}" ${datos}>${texto}</button>`;
const jugador = id => e.jugadores.find(j => j.usuario.id === id);
const nombre = id => h(jugador(id)?.usuario.nombre || 'Alguien');
const conCara = id => jugador(id) ? avatar(jugador(id).usuario) : '';
const enEditor = () => location.hash.startsWith('#concurso');
/** Como aviso(), pero se ve también por encima de un diálogo abierto. */
function avisar(texto, malo) { const t = $('#toast'); if (t.showPopover) { if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); } aviso(texto, malo); }

function final() {
  const max = Math.max(...e.jugadores.map(j => j.puntos)), ganan = e.jugadores.filter(j => j.puntos === max);
  return `<div class="pista final"><p class="de">Final</p><div class="caras">${ganan.map(j => avatar(j.usuario)).join('')}</div>
    <p class="txt">${ganan.length > 1 ? 'Empate entre ' : 'Gana '}${h(lista(ganan.map(j => j.usuario.nombre)))}</p><p class="res">${max} puntos</p></div>`;
}

/* ---------- imágenes: llegan por la API y se guardan para no pedirlas dos veces ---------- */
const imagenes = new Map(); // id → dirección, null (en camino) o false (ha fallado)
async function traerImagen(id) {
  const { tipo, datos } = await leer(`/${JUEGO}/imagen/${id}`);
  return URL.createObjectURL(new Blob([Uint8Array.from(atob(datos), c => c.charCodeAt(0))], { type: tipo }));
}
function imagen(id, alListo = pintar) {
  const u = imagenes.get(id);
  if (u) return `<img class="foto" src="${u}" alt="Imagen de la pista">`;
  if (u === false) return '<p class="cargando">La imagen no se ha podido cargar.</p>';
  if (u === undefined) {
    imagenes.set(id, null);
    traerImagen(id).then(x => imagenes.set(id, x), () => { imagenes.set(id, false); setTimeout(() => imagenes.delete(id), 4000); }).then(() => alListo());
  }
  return '<p class="cargando">Cargando imagen…</p>';
}

/* ---------- elegir concurso ---------- */
let concursos = null;
async function traerConcursos() { try { concursos = (await leer(`/${JUEGO}/concursos`)).concursos; } catch (x) { avisar(x.message, true); } pintar(); }
function eleccion(presento) {
  if (!presento) return `<div class="espera"><p>${e.presentador ? h(e.presentador.nombre) + ' está eligiendo el concurso' : 'Falta alguien que presente'}</p></div>`;
  return `<div class="elige"><h1>¿Qué concurso jugamos?</h1><div class="fichas">${(concursos || []).map(c => `<button type="button" class="ficha" data-a="preparar" data-id="${c.id}"${c.llenas ? '' : ' disabled'}><b>${h(c.nombre)}</b><small>${c.llenas ? cuantas(c.llenas, 'pista', 'pistas') : 'Aún sin pistas'}${c.mio ? '' : c.autor ? ' · de ' + h(c.autor) : ''}</small>${Dib.sigue}</button>`).join('')}</div></div>`;
}

function escena(presento) {
  if (e.fase === 'eleccion') return eleccion(presento);
  if (e.terminado && e.jugadores.length) return final();
  if (!e.pista) {
    const cs = e.concurso.categorias, filas = cs[0].casillas.length;
    return `<div class="tablero" style="--n:${cs.length};--f:${filas}">${cs.map(c => `<div class="cat">${h(c.nombre)}</div>`).join('')}${cs[0].casillas.map((_, f) => cs.map((c, i) => {
      const x = c.casillas[f];
      return `<button type="button" data-a="elegir" data-n="${i * filas + f}" aria-label="${h(c.nombre)}, ${x.valor}${x.libre ? '' : ', no disponible'}" class="${x.libre ? '' : 'hecha'}"${x.libre && presento ? '' : ' disabled'}>${x.valor}</button>`;
    }).join('')).join('')}</div>`;
  }
  const estado = { leyendo: 'Escuchad la pista', abierta: 'Pulsadores abiertos', turno: `${conCara(e.turno)} Responde ${nombre(e.turno)}`, resuelta: e.acierto ? `${conCara(e.acierto)} Acierta ${nombre(e.acierto)}` : 'Nadie ha acertado' }[e.fase];
  const respuesta = e.fase === 'resuelta' && e.pista.respuesta ? `<p class="res">${h(e.pista.respuesta)}</p>` : '';
  return `<div class="pista ${e.fase}${e.pista.imagen ? ' con-foto' : ''}"><div class="dentro"><p class="de">${e.pista.categoria ? h(e.pista.categoria) + ' · ' : ''}${e.pista.valor}</p>${e.pista.imagen ? imagen(e.pista.imagen) : ''}${e.pista.texto ? `<p class="txt">${h(e.pista.texto)}</p>` : ''}${respuesta}</div><p class="estado">${estado}</p></div>`;
}

/** La barra de abajo: a un lado qué pasa y al otro qué se puede hacer. Lo que se usa poco está en las opciones. */
const barra = (texto, ...botones) => (texto ? `<div class="dice">${texto}</div>` : '') + (botones.some(Boolean) ? `<div class="acciones">${botones.join('')}</div>` : '');
function mando(presento, juego) {
  if (presento) {
    const puntos = e.jugadores.length ? '<button type="button" class="sec" id="puntos">Puntos</button>' : '';
    const chuleta = `<small>Respuesta (solo la ves tú)</small><b>${h(e.pista?.respuesta || 'Sin escribir')}</b>`;
    return {
      eleccion: () => barra('', '<a class="btn sec" href="#concursos">Crear o editar concursos</a>', '<a class="btn sec" href="#pantalla" target="_blank" rel="noopener">Abrir pantalla para la tele</a>'),
      tablero: () => barra(e.terminado ? 'Tablero terminado' : e.jugadores.length ? 'Elige una casilla' : 'Esperando a que se una alguien', puntos, e.terminado ? boton('reiniciar', 'Partida nueva') : ''),
      leyendo: () => barra(chuleta, puntos, boton('resolver', 'Enseñar respuesta', 'sec'), boton('abrir', 'Abrir pulsadores')),
      abierta: () => barra(chuleta, puntos, boton('resolver', 'Nadie la sabe', 'sec')),
      turno: () => barra(chuleta, boton('juzgar', 'Fallo', 'mal', 'data-bien="0"'), boton('juzgar', 'Acierto', 'bien', 'data-bien="1"')),
      resuelta: () => barra('', puntos, boton('volver', 'Volver al tablero'))
    }[e.fase]();
  }
  const relevo = e.presentador && e.presente ? '' : boton('presentar', e.presentador ? 'Relevar a quien presenta' : 'Presentar', 'sec');
  if (!juego) return barra(`<b>${e.presentador ? `Presenta ${h(e.presentador.nombre)}` : 'Falta alguien que presente'}</b><small>Quien presenta elige la casilla y lee la pista. Los demás pulsan para responder.</small>`, relevo, boton('unirse', 'Unirme a jugar'));
  if (e.fase === 'tablero' || e.fase === 'eleccion') return barra(e.terminado ? 'Tablero terminado' : !e.presentador ? 'Falta alguien que presente' : e.fase === 'eleccion' ? 'Estás dentro. Enseguida empezamos.' : `Estás dentro. ${h(e.presentador.nombre)} elige casilla.`, relevo);
  const mio = e.turno === yo.id, puede = e.fase === 'abierta' && !juego.fallado;
  const texto = mio ? 'Responde' : puede ? 'Pulsa' : juego.fallado ? 'Has fallado' : { turno: 'Se te han adelantado', leyendo: 'Espera' }[e.fase] || (e.acierto === yo.id ? 'Has acertado' : 'Resuelta');
  return `<button type="button" class="pulsador${mio ? ' mio' : ''}" data-a="pulsar"${puede ? '' : ' disabled'}>${texto}</button>${barra('', relevo)}`;
}

/* ---------- opciones: lo que no hace falta tener siempre a la vista ---------- */
function pintarOpciones() {
  const presento = !!e && !enTele() && e.presentador?.id === yo.id, dentro = !!e && !enTele() && (presento || jugador(yo.id)), pausa = e && ['tablero', 'eleccion'].includes(e.fase), oscuro = Tema.actual() === 'oscuro';
  const foco = $('#opciones').contains(document.activeElement) && document.activeElement.id;
  pon($('#opciones'), `${enTele() ? '' : `<a href="#concursos">${Dib.lapiz}Mis concursos</a>`}${presento ? `<a href="#pantalla" target="_blank" rel="noopener">${Dib.tele}Pantalla para la tele</a>` : ''}${presento && e.fase === 'tablero' ? boton('reiniciar', Dib.nueva + 'Partida nueva') : ''}
    <button type="button" id="tema">${oscuro ? Dib.sol : Dib.luna}${oscuro ? 'Modo claro' : 'Modo oscuro'}</button><button type="button" id="sonido">${Sonido.activo() ? I.sonido : I.mudo}${Sonido.activo() ? 'Silenciar' : 'Activar sonido'}</button>
    ${dentro && pausa ? boton('salir', Dib.salir + (presento ? 'Dejar de presentar' : 'Salir de la partida')) : ''}`);
  if (foco) $('#' + foco).focus();
}
function abrirOpciones(si) { $('#opciones').hidden = !si; $('#mas').setAttribute('aria-expanded', si); if (si && para !== null) abrirPanel(null); }

/* ---------- puntos a mano ---------- */
let puntos = null; // el diálogo, si está abierto
function abrirPuntos() {
  puntos = dialogo('Puntos', `<label class="cuanto">Cantidad <input type="number" inputmode="numeric" min="1" max="100000" step="1" value="${e.pista?.valor || 100}"></label>
    <ul class="ajuste"></ul>
    <div class="pasar"><span>De</span><select aria-label="Quitar puntos a"></select><span>a</span><select aria-label="Dar puntos a"></select><button type="button" class="sec" data-pasar>Pasar</button></div>
    <button type="button" class="leve" data-deshacer></button>`);
  puntos.addEventListener('close', () => { puntos = null; });
  puntos.addEventListener('click', async ev => {
    const b = ev.target.closest('button'); if (!b || b._ocupado) return;
    const cuanto = Number($('input', puntos).value), [de, a] = $$('select', puntos).map(x => +x.value);
    const pide = b.dataset.suma ? ['puntos', { a: +b.dataset.id, cuanto: cuanto * b.dataset.suma }] : 'pasar' in b.dataset ? ['pasar', { de, a, cuanto }] : 'deshacer' in b.dataset ? ['deshacer', {}] : null;
    if (!pide) return;
    if (pide[0] !== 'deshacer' && !(Number.isInteger(cuanto) && cuanto > 0)) return avisar('Pon una cantidad de puntos entera y mayor que cero.', true);
    b._ocupado = true;
    try { await enviar(`/${JUEGO}/${pide[0]}`, pide[1]); } catch (x) { avisar(x.message, true); } finally { b._ocupado = false; }
    refrescar();
  });
  pintarPuntos();
}
function pintarPuntos() {
  if (!puntos) return;
  if (e.presentador?.id !== yo.id) return puntos.close();
  pon($('.ajuste', puntos), e.jugadores.map(j => `<li>${avatar(j.usuario)}<span>${h(j.usuario.nombre)}</span><b class="${j.puntos < 0 ? 'neg' : ''}">${j.puntos}</b><button type="button" class="sec cuadro" data-suma="-1" data-id="${j.usuario.id}" aria-label="Quitar puntos a ${h(j.usuario.nombre)}">${Dib.menos}</button><button type="button" class="sec cuadro" data-suma="1" data-id="${j.usuario.id}" aria-label="Dar puntos a ${h(j.usuario.nombre)}">${Dib.mas}</button></li>`).join(''));
  const op = e.jugadores.map(j => `<option value="${j.usuario.id}">${h(j.usuario.nombre)}</option>`).join('');
  $$('select', puntos).forEach((s, i) => { const v = s.value; if (pon(s, op)) { s.value = v; if (!s.value) s.selectedIndex = Math.min(i, s.options.length - 1); } });
  $('.pasar', puntos).hidden = e.jugadores.length < 2;
  const d = $('[data-deshacer]', puntos); d.hidden = !e.ultimo; d.textContent = 'Deshacer: ' + e.ultimo;
}

/* ---------- emotes: las animaciones son de Kofufu; aquí van el panel y el envío ---------- */
let para = null, hasta = 0, hayTele = false; // para: a quién apunta el panel (null = cerrado)
const enTele = () => location.hash === '#pantalla';
const gente = () => [...(e.presentador ? [e.presentador] : []), ...e.jugadores.map(j => j.usuario)];
const participo = () => !!e && !enTele() && gente().some(u => u.id === yo.id);
// suena la pantalla de la tele y, si no la ha abierto, el ordenador de quien presenta; los móviles no
const suena = () => enTele() || (e.presentador?.id === yo.id && !hayTele && innerWidth > 700);

function pintarPanel() {
  if (para !== null && (!participo() || !gente().some(u => u.id === para))) para = null;
  $('#emotes').hidden = !participo(); $('#emotes').setAttribute('aria-expanded', para !== null);
  $('#panel').hidden = para === null;
  if (para === null) return;
  const mio = para === yo.id, todos = gente().sort((a, b) => (b.id === yo.id) - (a.id === yo.id));
  pon($('#panel'), `<header><h2>${mio ? 'Tú solo' : 'Contra ' + h(todos.find(u => u.id === para).nombre)}</h2><button type="button" class="sec" data-panel="" aria-label="Cerrar emotes">${I.x}</button></header>
    <div class="para" role="group" aria-label="A quién">${todos.map(u => `<button type="button" class="sec" data-panel="${u.id}" aria-pressed="${u.id === para}">${avatar(u)}<span>${u.id === yo.id ? 'Yo' : h(u.nombre)}</span></button>`).join('')}</div>
    <div class="emos">${Emotes.botones(mio ? Emotes.PROPIOS : Emotes.CONTRA)}</div>`);
}
function abrirPanel(id) { para = id; pintarPanel(); }
async function mandarEmote(tipo) {
  if (Date.now() < hasta) return avisar('Espera un momento antes de mandar otro.');
  hasta = Date.now() + 1600;
  const a = para === yo.id ? null : para;
  abrirPanel(null); // se cierra para que se vea la animación
  try { await enviar(`/${JUEGO}/emote`, { tipo, a }); } catch (x) { avisar(x.message, true); }
}

function pintar() {
  const edita = enEditor();
  for (const s of ['#escena', '#mando', '#marcador']) $(s).hidden = edita;
  $('#editor').hidden = !edita;
  document.body.classList.toggle('tele', enTele());
  if (!e) return;
  if (edita) { pintarOpciones(); pon($('#mando'), ''); pintarPanel(); pintarPuntos(); return; } // sin pulsador escondido mientras se escribe
  if (e.fase === 'eleccion' && e.presentador?.id === yo.id && !enTele() && !concursos) traerConcursos();
  const tele = enTele(), presento = !tele && e.presentador?.id === yo.id;
  pon($('#escena'), escena(presento));
  pon($('#mando'), tele ? (document.fullscreenElement || !document.documentElement.requestFullscreen ? '' : '<div class="acciones"><button type="button" class="sec" id="completa">Pantalla completa</button></div>') : mando(presento, jugador(yo.id)));
  $('#mando').classList.toggle('entrada', !tele && !participo());
  const ficha = (u, clase, dato) => `<li class="${clase}"><button type="button" data-j="${u.id}" data-panel="${u.id}"${participo() ? '' : ' disabled'} title="Emotes">${avatar(u)}${clase.startsWith('pres') ? `<div><span>${h(u.nombre)}</span>${dato}</div>` : `<span>${h(u.nombre)}</span>${dato}`}</button></li>`;
  pon($('#marcador'), (e.presentador ? ficha(e.presentador, e.presente ? 'pres' : 'pres fuera', '<small>presenta</small>') : '') + [...e.jugadores].sort((a, b) => b.puntos - a.puntos).map(j => ficha(j.usuario, `${j.usuario.id === e.turno ? 'turno' : ''} ${j.fallado ? 'fallado' : ''} ${j.conectado ? '' : 'fuera'}`, `<b class="${j.puntos < 0 ? 'neg' : ''}">${j.puntos}</b>`)).join(''));
  pintarPanel(); pintarPuntos(); pintarOpciones();
}

/* cada cambio de fase suena en la tele o en casa de quien presenta; a los demás, solo su propio pulsador */
function sonar(antes, ahora) {
  if (!antes || antes.fase === ahora.fase && antes.turno === ahora.turno) return;
  const mio = ahora.turno === yo.id && antes.turno !== yo.id;
  if (!suena()) { if (mio) Sonido.miVoto(); else if (ahora.fase === 'abierta' && jugador(yo.id) && navigator.vibrate) navigator.vibrate(40); return; }
  if (ahora.fase === 'leyendo') Sonido.emote('brillo');
  else if (ahora.fase === 'turno') Sonido.voto(4);
  else if (ahora.fase === 'resuelta' && ahora.acierto) Sonido.gana();
  else if (antes.fase === 'turno') Sonido.empate();
  else if (ahora.fase === 'abierta') Sonido.campana(1);
  else if (ahora.terminado) Sonido.campana(3);
}

async function refrescar() {
  try { const n = await leer(`/${JUEGO}/estado`); if (!e || n.version >= e.version) { /* que el panel no tape el pulsador */ if (n.fase === 'abierta' && e?.fase !== 'abierta') para = null; const antes = e; e = n; pintar(); sonar(antes, n); } } catch (x) { avisar(x.message, true); }
}

async function hacer(b) {
  const a = b.dataset.a, datos = a === 'preparar' ? { concurso: +b.dataset.id } : a === 'elegir' ? { n: +b.dataset.n } : a === 'juzgar' ? { bien: b.dataset.bien === '1' } : {};
  if (b._ocupado) return; // un doble toque no cuenta dos veces
  if (a === 'reiniciar' && e.hechas && !e.terminado && !await confirmar('Partida nueva', 'Los puntos vuelven a cero y eliges otra vez el concurso. Sigue la misma gente.', 'Empezar de cero')) return;
  if (a === 'salir' && jugador(yo.id)?.puntos && !await confirmar('Salir de la partida', 'Perderás tus puntos.', 'Salir')) return;
  b._ocupado = true;
  try { await enviar(`/${JUEGO}/${a}`, datos); } catch (x) { avisar(x.message, true); } finally { b._ocupado = false; }
  refrescar();
}

(async () => {
  try { yo = (await leer('/yo')).yo; } catch (x) { return avisar(x.message, true); }
  if (!yo) return location.replace('/entrar?a=' + encodeURIComponent(location.pathname));
  $('#quien').innerHTML = `${avatar(yo)}<b>${h(yo.nombre)}</b>`; $('#emotes').innerHTML = I.emote; $('#menu').innerHTML = I.menu; $('#mas').innerHTML = Dib.puntos;
  Tema.alCambiar = pintarOpciones; pintarOpciones();
  document.addEventListener('fullscreenchange', pintar);
  document.addEventListener('click', ev => {
    if (!e) return;
    const b = ev.target.closest('button, a');
    if (b?.hash === '#pantalla') hayTele = true;
    if (b?.id === 'completa') return document.documentElement.requestFullscreen().catch(() => {});
    if (b?.id === 'mas') return abrirOpciones($('#opciones').hidden);
    if (b?.id === 'tema') return Tema.alternar();
    if (b?.id === 'sonido') { Sonido.alternar(); return pintarOpciones(); }
    if (!$('#opciones').hidden && (b || !$('#opciones').contains(ev.target))) abrirOpciones(false);
    if (b?.id === 'puntos') return abrirPuntos();
    if (b?.id === 'emotes') return abrirPanel(para === null ? yo.id : null);
    if (b?.dataset.emote) return mandarEmote(b.dataset.emote);
    if (b && 'panel' in b.dataset) return abrirPanel(+b.dataset.panel || null);
    if (para !== null && !$('#panel').contains(ev.target)) abrirPanel(null);
  });
  document.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (b && !b.classList.contains('pulsador')) hacer(b); });
  // el pulsador salta al tocar, sin esperar a levantar el dedo; en el ordenador vale también el espacio
  document.addEventListener('pointerdown', ev => { const b = ev.target.closest('.pulsador:enabled'); if (b) hacer(b); });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !$('#opciones').hidden) { abrirOpciones(false); return $('#mas').focus(); } if (ev.key === 'Escape' && para !== null) return abrirPanel(null); if (enEditor() || ev.target.closest?.('#panel, .cab, dialog')) return; const b = $('.pulsador:enabled'); if (b && !ev.repeat && (ev.code === 'Space' || (ev.key === 'Enter' && ev.target === b))) { ev.preventDefault(); hacer(b); } });
  const cambiaVista = () => { concursos = null; para = null; pintar(); if (enEditor()) verEditor(); scrollTo(0, 0); };
  addEventListener('hashchange', cambiaVista); if (enEditor()) cambiaVista();
  const canal = new EventSource(`/api/${JUEGO}/eventos`);
  canal.onopen = refrescar;
  canal.onmessage = m => {
    const d = JSON.parse(m.data); if (!d.emote) return refrescar();
    if (!e) return;
    Emotes.lanzar(d.emote, gente(), { suena: suena(), raiz: $('#marcador') });
    if (d.emote.a === yo.id && !enTele() && navigator.vibrate) navigator.vibrate(60);
  };
  setInterval(refrescar, 10000); // para enterarse de quién se ha desconectado
})();
