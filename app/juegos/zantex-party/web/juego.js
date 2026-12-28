/* La página: pide el estado cada vez que el servidor avisa de un cambio y lo pinta.
   Con #pantalla se ve como en la tele: sin mandos y sin chivar la respuesta. */
'use strict';
const JUEGO = 'zantex-party';
let yo = null, e = null;
const boton = (accion, texto, clase = '', datos = '') => `<button type="button" class="${clase}" data-a="${accion}" ${datos}>${texto}</button>`;
const jugador = id => e.jugadores.find(j => j.usuario.id === id);
const nombre = id => h(jugador(id)?.usuario.nombre || 'Alguien');
const conCara = id => jugador(id) ? avatar(jugador(id).usuario) : '';
const terminado = d => !d.pista && d.hechas.length === d.categorias.length * d.valores.length;

function final() {
  const max = Math.max(...e.jugadores.map(j => j.puntos)), ganan = e.jugadores.filter(j => j.puntos === max);
  return `<div class="pista final"><p class="de">Fin de la partida</p><div class="caras">${ganan.map(j => avatar(j.usuario)).join('')}</div>
    <p class="txt">${ganan.length > 1 ? 'Empate entre ' : '¡Gana '}${h(lista(ganan.map(j => j.usuario.nombre)))}${ganan.length > 1 ? '' : '!'}</p><p class="res">${max} puntos</p></div>`;
}

function escena(presento) {
  if (terminado(e) && e.jugadores.length) return final();
  if (!e.pista) {
    const filas = e.valores.map((v, f) => e.categorias.map((c, i) => {
      const n = i * e.valores.length + f, hecha = e.hechas.includes(n);
      return `<button type="button" data-a="elegir" data-n="${n}" aria-label="${h(c)}, ${v}${hecha ? ', ya jugada' : ''}" class="${hecha ? 'hecha' : ''}"${hecha || !presento ? ' disabled' : ''}>${v}</button>`;
    }).join('')).join('');
    return `<div class="tablero">${e.categorias.map(c => `<div class="cat">${h(c)}</div>`).join('')}${filas}</div>`;
  }
  const estado = { leyendo: 'Atentos…', abierta: '¡Pulsad!', turno: `${conCara(e.turno)} Responde ${nombre(e.turno)}`, resuelta: e.acierto ? `${conCara(e.acierto)} ¡Acierta ${nombre(e.acierto)}!` : 'Nadie ha acertado' }[e.fase];
  const respuesta = e.fase === 'resuelta' || presento ? `<p class="res">${h(e.pista.respuesta)}</p>` : '';
  return `<div class="pista ${e.fase}"><p class="de">${h(e.pista.categoria)} · ${e.pista.valor}</p><p class="txt">${h(e.pista.texto)}</p>${respuesta}<p class="estado">${estado}</p></div>`;
}

function mando(presento, juego) {
  if (presento) {
    return {
      tablero: `<p>${terminado(e) ? '¡Tablero terminado!' : e.jugadores.length ? 'Presentas tú: elige una casilla.' : 'Presentas tú. Espera a que se una alguien.'}</p><a class="btn sec" href="#pantalla" target="_blank" rel="noopener">Abrir pantalla para la tele</a>${boton('reiniciar', 'Partida nueva', terminado(e) ? '' : 'sec')}${boton('salir', 'Dejar de presentar', 'leve')}`,
      leyendo: `<p>Lee la pista en alto. La respuesta solo la ves tú.</p>${boton('abrir', 'Abrir pulsadores')}${boton('resolver', 'Enseñar respuesta', 'sec')}`,
      abierta: `<p>Pulsadores abiertos.</p>${boton('resolver', 'Nadie la sabe', 'sec')}`,
      turno: `<p>Responde <b>${nombre(e.turno)}</b></p>${boton('juzgar', 'Acierto', 'bien', 'data-bien="1"')}${boton('juzgar', 'Fallo', 'mal', 'data-bien="0"')}`,
      resuelta: boton('volver', 'Volver al tablero')
    }[e.fase];
  }
  const relevo = e.presentador && e.presente ? '' : boton('presentar', e.presentador ? 'Relevar a quien presenta' : 'Presentar', 'sec');
  if (!juego) return `<p><b>${e.presentador ? `Presenta ${h(e.presentador.nombre)}` : 'Falta alguien que presente'}</b><br>Quien presenta elige la casilla y lee la pista. Los demás pulsan para responder.</p>${boton('unirse', 'Unirme a jugar')}${relevo}`;
  if (e.fase === 'tablero') return `<p>${terminado(e) ? '¡Buena partida!' : !e.presentador ? 'Falta alguien que presente.' : `Ya estás dentro. ${h(e.presentador.nombre)} elige casilla.`}</p>${relevo}${boton('salir', 'Salir de la partida', 'leve')}`;
  const mio = e.turno === yo.id, puede = e.fase === 'abierta' && !juego.fallado;
  const texto = mio ? '¡Responde!' : puede ? 'PULSA' : juego.fallado ? 'Has fallado' : { turno: 'Se te han adelantado', leyendo: 'Espera…' }[e.fase] || (e.acierto === yo.id ? '¡Bien!' : 'Resuelta');
  return `<button type="button" class="pulsador${mio ? ' mio' : ''}" data-a="pulsar"${puede ? '' : ' disabled'}>${texto}</button>${relevo}`;
}

/* ---------- emotes: las animaciones son de Kofufu; aquí van el panel y el envío ---------- */
let para = null, hasta = 0, hayTele = false; // para: a quién apunta el panel (null = cerrado)
const enTele = () => location.hash === '#pantalla';
const gente = () => [...(e.presentador ? [e.presentador] : []), ...e.jugadores.map(j => j.usuario)];
const participo = () => !enTele() && gente().some(u => u.id === yo.id);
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
  if (Date.now() < hasta) return aviso('Espera un momento antes de mandar otro.');
  hasta = Date.now() + 1600;
  const a = para === yo.id ? null : para;
  abrirPanel(null); // se cierra para que se vea la animación
  try { await enviar(`/${JUEGO}/emote`, { tipo, a }); } catch (x) { aviso(x.message, true); }
}

function pintar() {
  if (!e) return;
  const tele = enTele(), presento = !tele && e.presentador?.id === yo.id;
  pon($('#escena'), escena(presento));
  pon($('#mando'), tele ? (document.fullscreenElement || !document.documentElement.requestFullscreen ? '' : '<button type="button" class="sec" id="completa">Pantalla completa</button>') : mando(presento, jugador(yo.id)));
  $('#mando').classList.toggle('entrada', !tele && !participo());
  const ficha = (u, clase, dato) => `<li class="${clase}"><button type="button" data-j="${u.id}" data-panel="${u.id}"${participo() ? '' : ' disabled'} title="Emotes">${avatar(u)}<span>${h(u.nombre)}</span>${dato}</button></li>`;
  pon($('#marcador'), (e.presentador ? ficha(e.presentador, e.presente ? 'pres' : 'pres fuera', '<small>presenta</small>') : '') + [...e.jugadores].sort((a, b) => b.puntos - a.puntos).map(j => ficha(j.usuario, `${j.usuario.id === e.turno ? 'turno' : ''} ${j.fallado ? 'fallado' : ''} ${j.conectado ? '' : 'fuera'}`, `<b class="${j.puntos < 0 ? 'neg' : ''}">${j.puntos}</b>`)).join(''));
  pintarPanel();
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
  else if (terminado(ahora)) Sonido.campana(3);
}

async function refrescar() {
  try { const n = await leer(`/${JUEGO}/estado`); if (!e || n.version >= e.version) { /* que el panel no tape el pulsador */ if (n.fase === 'abierta' && e?.fase !== 'abierta') para = null; const antes = e; e = n; pintar(); sonar(antes, n); } } catch (x) { aviso(x.message, true); }
}

async function hacer(b) {
  const a = b.dataset.a, datos = a === 'elegir' ? { n: +b.dataset.n } : a === 'juzgar' ? { bien: b.dataset.bien === '1' } : {};
  if (b._ocupado) return; // un doble toque no cuenta dos veces
  if (a === 'reiniciar' && e.hechas.length && !terminado(e) && !await confirmar('Partida nueva', 'El tablero y los puntos vuelven a cero. Sigue la misma gente.', 'Empezar de cero')) return;
  if (a === 'salir' && jugador(yo.id)?.puntos && !await confirmar('Salir de la partida', 'Perderás tus puntos.', 'Salir')) return;
  b._ocupado = true;
  try { await enviar(`/${JUEGO}/${a}`, datos); } catch (x) { aviso(x.message, true); } finally { b._ocupado = false; }
  refrescar();
}

(async () => {
  try { yo = (await leer('/yo')).yo; } catch (x) { return aviso(x.message, true); }
  if (!yo) return location.replace('/entrar?a=' + encodeURIComponent(location.pathname));
  $('#quien').innerHTML = `${avatar(yo)}<b>${h(yo.nombre)}</b>`; $('#emotes').innerHTML = I.emote; $('#menu').innerHTML = I.menu;
  const pintarSonido = () => { $('#sonido').innerHTML = Sonido.activo() ? I.sonido : I.mudo; $('#sonido').setAttribute('aria-pressed', Sonido.activo()); };
  pintarSonido(); $('#sonido').onclick = () => { Sonido.alternar(); pintarSonido(); };
  document.addEventListener('fullscreenchange', pintar);
  document.addEventListener('click', ev => {
    if (!e) return;
    const b = ev.target.closest('button, a');
    if (b?.hash === '#pantalla') hayTele = true;
    if (b?.id === 'completa') return document.documentElement.requestFullscreen().catch(() => {});
    if (b?.id === 'emotes') return abrirPanel(para === null ? yo.id : null);
    if (b?.dataset.emote) return mandarEmote(b.dataset.emote);
    if (b && 'panel' in b.dataset) return abrirPanel(+b.dataset.panel || null);
    if (para !== null && !$('#panel').contains(ev.target)) abrirPanel(null);
  });
  document.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (b && !b.classList.contains('pulsador')) hacer(b); });
  // el pulsador salta al tocar, sin esperar a levantar el dedo; en el ordenador vale también el espacio
  document.addEventListener('pointerdown', ev => { const b = ev.target.closest('.pulsador:enabled'); if (b) hacer(b); });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && para !== null) return abrirPanel(null); if (ev.target.closest?.('#panel, .cab, dialog')) return; const b = $('.pulsador:enabled'); if (b && !ev.repeat && (ev.code === 'Space' || (ev.key === 'Enter' && ev.target === b))) { ev.preventDefault(); hacer(b); } });
  addEventListener('hashchange', pintar);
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
