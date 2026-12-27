/* Ejemplo mínimo: un contador por persona, la clasificación y avisos en vivo.
   Cambia 'plantilla' por el nombre de tu carpeta. */
'use strict';
const JUEGO = 'plantilla';
let yo = null; // comun.js lo usa para mandarte a /entrar si la sesión caduca

async function pintar() {
  const { todos } = await leer(`/${JUEGO}/guardado/todos`); // lo guardado por cada usuario
  const filas = todos.map(t => ({ u: t.usuario, n: t.datos?.pulsaciones || 0 })).sort((a, b) => b.n - a.n);
  $('#mios').textContent = filas.find(f => f.u.id === yo.id)?.n || 0;
  $('#total').textContent = (await leer(`/${JUEGO}/total`)).total; // una ruta propia, de servidor.js
  // h() escapa el texto: úsalo siempre que metas en la página algo escrito por otra persona
  $('#lista').innerHTML = filas.map(f => `<li>${avatar(f.u)}${h(f.u.nombre)}<b>${f.n}</b></li>`).join('');
}

(async () => {
  yo = (await leer('/yo')).yo;
  if (!yo) return location.replace('/entrar?a=' + encodeURIComponent(location.pathname));
  $('#yo').innerHTML = avatar(yo) + h(yo.nombre);
  $('#pulsar').onclick = async () => {
    try { await enviar(`/${JUEGO}/pulsar`); } catch (e) { $('#aviso').textContent = e.message; }
  };
  // avisos en vivo: llega lo que servidor.js mande con emitir()
  new EventSource(`/api/${JUEGO}/eventos`).onmessage = () => pintar();
  pintar();
})();
