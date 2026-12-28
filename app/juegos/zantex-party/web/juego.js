/* La página: pide el estado cada vez que el servidor avisa de un cambio y lo pinta.
   Con #pantalla se ve como en la tele: sin mandos y sin chivar la respuesta. */
'use strict';
const JUEGO = 'zantex-party';
let yo = null, e = null;
const boton = (accion, texto, clase = '', datos = '') => `<button type="button" class="${clase}" data-a="${accion}" ${datos}>${texto}</button>`;
const nombre = id => h(e.jugadores.find(j => j.usuario.id === id)?.usuario.nombre || 'Alguien');

function escena(presento) {
  if (!e.pista) {
    const filas = e.valores.map((v, f) => e.categorias.map((c, i) => {
      const n = i * e.valores.length + f, hecha = e.hechas.includes(n);
      return `<button type="button" data-a="elegir" data-n="${n}" aria-label="${h(c)}, ${v}${hecha ? ', ya jugada' : ''}" class="${hecha ? 'hecha' : ''}"${hecha || !presento ? ' disabled' : ''}>${v}</button>`;
    }).join('')).join('');
    return `<div class="tablero">${e.categorias.map(c => `<div class="cat">${h(c)}</div>`).join('')}${filas}</div>`;
  }
  const estado = { leyendo: 'Atentos…', abierta: '¡Pulsad!', turno: `Responde ${nombre(e.turno)}`, resuelta: e.acierto ? `¡Punto para ${nombre(e.acierto)}!` : 'Nadie ha acertado' }[e.fase];
  const respuesta = e.fase === 'resuelta' || presento ? `<p class="res">${h(e.pista.respuesta)}</p>` : '';
  return `<div class="pista"><p class="de">${h(e.pista.categoria)} · ${e.pista.valor}</p><p class="txt">${h(e.pista.texto)}</p>${respuesta}<p class="estado">${estado}</p></div>`;
}

function mando(presento, juego) {
  if (presento) {
    const fin = e.hechas.length === e.categorias.length * e.valores.length;
    return {
      tablero: `<p>${fin ? '¡Tablero terminado!' : e.jugadores.length ? 'Presentas tú: elige una casilla.' : 'Presentas tú. Espera a que se una alguien.'}</p>${boton('reiniciar', 'Partida nueva', 'sec')}<a href="#pantalla" target="_blank" rel="noopener">Abrir la pantalla para la tele</a>`,
      leyendo: `<p>Lee la pista en alto. La respuesta solo la ves tú.</p>${boton('abrir', 'Abrir pulsadores')}${boton('resolver', 'Enseñar respuesta', 'sec')}`,
      abierta: `<p>Pulsadores abiertos.</p>${boton('resolver', 'Nadie la sabe', 'sec')}`,
      turno: `<p>Responde <b>${nombre(e.turno)}</b></p>${boton('juzgar', 'Acierto', 'bien', 'data-bien="1"')}${boton('juzgar', 'Fallo', 'mal', 'data-bien="0"')}`,
      resuelta: boton('volver', 'Volver al tablero')
    }[e.fase];
  }
  const relevo = e.presentador && e.presente ? '' : boton('presentar', e.presentador ? 'Relevar a quien presenta' : 'Presentar', 'sec');
  if (!juego) return `<p>${e.presentador ? `Presenta ${h(e.presentador.nombre)}.` : 'Falta alguien que presente.'}</p>${boton('unirse', 'Unirme a jugar')}${relevo}`;
  const mio = e.turno === yo.id, puede = e.fase === 'abierta' && !juego.fallado;
  const texto = mio ? '¡Responde!' : puede ? 'PULSA' : juego.fallado ? 'Has fallado' : { turno: 'Se te han adelantado', leyendo: 'Espera…' }[e.fase] || 'Pulsador';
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
  pon($('#mando'), tele ? '' : mando(presento, e.jugadores.find(j => j.usuario.id === yo.id)));
  const ficha = (u, clase, dato) => `<li class="${clase}"><button type="button" data-j="${u.id}" data-panel="${u.id}"${participo() ? '' : ' disabled'} title="Emotes">${avatar(u)}<span>${h(u.nombre)}</span>${dato}</button></li>`;
  pon($('#marcador'), (e.presentador ? ficha(e.presentador, e.presente ? 'pres' : 'pres fuera', '<small>presenta</small>') : '') + [...e.jugadores].sort((a, b) => b.puntos - a.puntos).map(j => ficha(j.usuario, `${j.usuario.id === e.turno ? 'turno' : ''} ${j.fallado ? 'fallado' : ''} ${j.conectado ? '' : 'fuera'}`, `<b class="${j.puntos < 0 ? 'neg' : ''}">${j.puntos}</b>`)).join(''));
  pintarPanel();
}

async function refrescar() {
  try { const n = await leer(`/${JUEGO}/estado`); if (!e || n.version >= e.version) { /* que el panel no tape el pulsador */ if (n.fase === 'abierta' && e?.fase !== 'abierta') para = null; e = n; pintar(); } } catch (x) { aviso(x.message, true); }
}

async function hacer(b) {
  const a = b.dataset.a, datos = a === 'elegir' ? { n: +b.dataset.n } : a === 'juzgar' ? { bien: b.dataset.bien === '1' } : {};
  if (a === 'reiniciar' && !confirm('¿Empezar de cero? Se borran los puntos y los jugadores.')) return;
  try { await enviar(`/${JUEGO}/${a}`, datos); } catch (x) { aviso(x.message, true); }
  refrescar();
}

(async () => {
  try { yo = (await leer('/yo')).yo; } catch (x) { return aviso(x.message, true); }
  if (!yo) return location.replace('/entrar?a=' + encodeURIComponent(location.pathname));
  $('#quien').textContent = yo.nombre; $('#emotes').innerHTML = I.emote;
  document.addEventListener('click', ev => {
    if (!e) return;
    const b = ev.target.closest('button, a');
    if (b?.hash === '#pantalla') hayTele = true;
    if (b?.id === 'emotes') return abrirPanel(para === null ? yo.id : null);
    if (b?.dataset.emote) return mandarEmote(b.dataset.emote);
    if (b && 'panel' in b.dataset) return abrirPanel(+b.dataset.panel || null);
    if (para !== null && !$('#panel').contains(ev.target)) abrirPanel(null);
  });
  document.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (b && !b.classList.contains('pulsador')) hacer(b); });
  // el pulsador salta al tocar, sin esperar a levantar el dedo; en el ordenador vale también el espacio
  document.addEventListener('pointerdown', ev => { const b = ev.target.closest('.pulsador:enabled'); if (b) hacer(b); });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && para !== null) return abrirPanel(null); if (ev.target.closest?.('#panel')) return; const b = $('.pulsador:enabled'); if (b && !ev.repeat && (ev.code === 'Space' || (ev.key === 'Enter' && ev.target === b))) { ev.preventDefault(); hacer(b); } });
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
