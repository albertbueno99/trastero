/* La página: pide el estado cada vez que el servidor avisa de un cambio y lo pinta.
   Con #pantalla se ve como en la tele: sin mandos y sin chivar la respuesta. */
'use strict';
const JUEGO = 'jeopardy';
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

function pintar() {
  if (!e) return;
  const tele = location.hash === '#pantalla', presento = !tele && e.presentador?.id === yo.id;
  pon($('#escena'), escena(presento));
  pon($('#mando'), tele ? '' : mando(presento, e.jugadores.find(j => j.usuario.id === yo.id)));
  pon($('#marcador'), [...e.jugadores].sort((a, b) => b.puntos - a.puntos).map(j => `<li class="${j.usuario.id === e.turno ? 'turno' : ''} ${j.fallado ? 'fallado' : ''} ${j.conectado ? '' : 'fuera'}">${avatar(j.usuario)}<span>${h(j.usuario.nombre)}</span><b class="${j.puntos < 0 ? 'neg' : ''}">${j.puntos}</b></li>`).join(''));
}

async function refrescar() {
  try { const n = await leer(`/${JUEGO}/estado`); if (!e || n.version >= e.version) { e = n; pintar(); } } catch (x) { aviso(x.message, true); }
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
  $('#quien').textContent = yo.nombre;
  document.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (b && !b.classList.contains('pulsador')) hacer(b); });
  // el pulsador salta al tocar, sin esperar a levantar el dedo; en el ordenador vale también el espacio
  document.addEventListener('pointerdown', ev => { const b = ev.target.closest('.pulsador:enabled'); if (b) hacer(b); });
  document.addEventListener('keydown', ev => { const b = $('.pulsador:enabled'); if (b && !ev.repeat && (ev.code === 'Space' || (ev.key === 'Enter' && ev.target === b))) { ev.preventDefault(); hacer(b); } });
  addEventListener('hashchange', pintar);
  const canal = new EventSource(`/api/${JUEGO}/eventos`);
  canal.onopen = canal.onmessage = refrescar;
  setInterval(refrescar, 10000); // para enterarse de quién se ha desconectado
})();
