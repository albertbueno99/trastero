/* El editor de concursos: #concursos es la lista y #concurso-7 edita uno. Cada cambio se guarda al momento.
   Comparte con juego.js: JUEGO, yo, imagen(), imagenes y avisar(). */
'use strict';
let ed = null, np = 0; // el concurso que se está editando y cuál de sus pruebas se ve
const PRUEBAS = { tablero: 'Tablero', pregunta: 'Pregunta extra', final: 'Final' }, MAX_PRUEBAS = 8;
const tituloDe = p => p.nombre || PRUEBAS[p.tipo], vaciaP = x => !x.texto && !x.imagen;
const LADO = 8, GIF_MAX = 2e6;
const deConcurso = (id, camino, datos) => enviar(`/${JUEGO}/concurso/${id}${camino}`, datos);
/** Guarda una pieza; devuelve si ha ido bien. */
async function guardar(camino, datos) {
  try { await deConcurso(ed.id, camino, datos); const g = $('#guardado'); if (g) g.textContent = 'Guardado'; return true; } catch (x) { avisar(x.message, true); return false; }
}

async function verEditor() {
  const caja = $('#editor'), donde = location.hash, id = +(donde.match(/^#concurso-(\d+)$/) || [])[1];
  caja._html = null; caja.innerHTML = '<p class="nota">Cargando…</p>';
  try {
    const r = await leer(id ? `/${JUEGO}/concurso/${id}` : `/${JUEGO}/concursos`); if (location.hash !== donde) return;
    if (id) { if (ed?.id !== id) np = 0; ed = r; np = Math.min(np, ed.pruebas.length - 1); pintarConcurso(); } else { ed = null; pintarLista(r.concursos); }
  } catch (x) { if (location.hash === donde) caja.innerHTML = `<p>${h(x.message)}</p><a class="enlace" href="#concursos">Ir a mis concursos</a>`; }
}

/* ---------- la lista ---------- */
function pintarLista(todos) {
  const mios = todos.filter(c => c.mio), otros = todos.filter(c => !c.mio);
  const fila = c => `<li><div><b>${h(c.nombre)}</b><small>${cuantas(c.pruebas, 'prueba', 'pruebas')} · ${c.llenas} de ${cuantas(c.casillas, 'pista', 'pistas')}${c.mio ? c.compartido ? ' · compartido' : '' : c.autor ? ' · de ' + h(c.autor) : ''}</small></div>
    ${c.mio ? `<a class="btn sec" href="#concurso-${c.id}">Editar</a>` : ''}<button type="button" class="sec" data-e="duplicar" data-id="${c.id}">Duplicar</button>${c.mio ? `<button type="button" class="leve" data-e="borrar" data-id="${c.id}" data-nombre="${h(c.nombre)}">Borrar</button>` : ''}</li>`;
  $('#editor').innerHTML = `<div class="barra"><a class="enlace" href="#">${Dib.atras}Volver al juego</a><button type="button" data-e="crear">Crear concurso</button></div>
    <h1>Mis concursos</h1>${mios.length ? `<ul class="lista">${mios.map(fila).join('')}</ul>` : '<p class="nota">Ninguno todavía</p>'}
    <h2>De otros</h2><ul class="lista">${otros.map(fila).join('')}</ul>`;
}

/* ---------- un concurso ---------- */
const celda = x => `<b>${x.valor}</b><span>${x.texto || x.imagen ? (x.imagen && x.texto ? 'Con imagen: ' : '') + h(x.texto || 'Solo imagen') : 'Vacía'}</span>${(x.texto || x.imagen) && !x.respuesta ? '<small>Falta la respuesta</small>' : ''}`;
function pintarCeldas() {
  $$('.cel', $('#editor')).forEach(b => { const x = ed.pruebas[np].categorias[b.dataset.c].casillas[b.dataset.f]; b.innerHTML = celda(x); b.classList.toggle('vacia', vaciaP(x)); });
}
function pintarConcurso() {
  const p = ed.pruebas[np], n = ed.pruebas.length;
  $('#editor').innerHTML = `<div class="barra"><a class="enlace" href="#concursos">${Dib.atras}Mis concursos</a><span class="nota" id="guardado" role="status"></span></div>
    <input class="nombre" data-g="nombre" maxlength="60" value="${h(ed.nombre)}" aria-label="Nombre del concurso">
    <div class="opciones"><label class="marca-op"><input type="checkbox" data-g="restar"${ed.restar ? ' checked' : ''}>Fallar resta puntos</label>
      <label class="marca-op"><input type="checkbox" data-g="compartido"${ed.compartido ? ' checked' : ''}>Compartir con todos</label></div>
    <nav class="pruebas" aria-label="Pruebas del concurso">${ed.pruebas.map((q, i) => `<button type="button" class="sec" data-e="ver" data-p="${i}"${i === np ? ' aria-current="true"' : ''}><small>${i + 1}</small>${h(tituloDe(q))}</button>`).join('')}${n < MAX_PRUEBAS ? `<button type="button" class="leve" data-e="anadir">${Dib.mas}Añadir prueba</button>` : ''}</nav>
    <section class="prueba" aria-label="${h(tituloDe(p))}">
      <div class="barra"><input class="titulo" data-g="prueba" maxlength="40" value="${h(p.nombre)}" placeholder="${p.tipo === 'final' ? 'Tema de la final' : PRUEBAS[p.tipo]}" aria-label="${p.tipo === 'final' ? 'Tema de la final' : 'Nombre de la prueba'}">
        ${n > 1 ? `<div class="fila-b"><button type="button" class="sec cuadro" data-e="mover" data-mas="-1" aria-label="Mover antes" title="Mover antes"${np ? '' : ' disabled'}>${Dib.atras}</button><button type="button" class="sec cuadro" data-e="mover" data-mas="1" aria-label="Mover después" title="Mover después"${np < n - 1 ? '' : ' disabled'}>${Dib.sigue}</button><button type="button" class="leve" data-e="quitar">Borrar prueba</button></div>` : ''}</div>
      ${p.tipo === 'tablero' ? htmlTablero(p.categorias) : htmlPregunta(p)}</section>`;
  if (p.tipo === 'tablero') pintarCeldas(); else pintarPregunta();
}
const htmlPregunta = p => `<button type="button" class="suelta" data-e="pregunta"></button>
  <label class="valor"><span>${p.tipo === 'final' ? 'Todos pueden apostar al menos' : 'Puntos'}</span><input type="number" inputmode="numeric" min="0" max="100000" data-g="valor" value="${p.valor}"></label>`;
function pintarPregunta() {
  const p = ed.pruebas[np], b = $('.suelta', $('#editor')); if (!b) return;
  b.classList.toggle('vacia', vaciaP(p));
  b.innerHTML = vaciaP(p) ? 'Escribir la pista' : `${p.imagen ? imagen(p.imagen, pintarPregunta) : ''}${p.texto ? `<span class="txt">${h(p.texto)}</span>` : ''}<span class="res">${p.respuesta ? h(p.respuesta) : 'Falta la respuesta'}</span>`;
}
function htmlTablero(cs) {
  const filas = cs[0].casillas.length;
  const paso = (que, n, texto) => `<div class="paso"><span>${texto}</span><div class="cuenta"><button type="button" class="sec" data-e="tamano" data-que="${que}" data-mas="-1" aria-label="Quitar: ${texto}"${n <= 1 ? ' disabled' : ''}>${Dib.menos}</button><b>${n}</b><button type="button" class="sec" data-e="tamano" data-que="${que}" data-mas="1" aria-label="Añadir: ${texto}"${n >= LADO ? ' disabled' : ''}>${Dib.mas}</button></div></div>`;
  return `<div class="opciones">${paso('categorias', cs.length, 'Categorías')}${paso('filas', filas, 'Filas')}</div>
    <div class="desliza"><div class="rejilla" style="--n:${cs.length}"><small>Puntos</small>${cs.map((c, i) => `<input data-g="categoria" data-c="${i}" maxlength="40" placeholder="Categoría ${i + 1}" value="${h(c.nombre)}" aria-label="Nombre de la categoría ${i + 1}">`).join('')}
      ${cs[0].casillas.map((x, f) => `<input type="number" inputmode="numeric" min="0" max="100000" data-g="fila" data-f="${f}" value="${x.valor}" aria-label="Puntos de la fila ${f + 1}">${cs.map((_, c) => `<button type="button" class="cel" data-e="casilla" data-c="${c}" data-f="${f}"></button>`).join('')}`).join('')}</div></div>`;
}
/** Vuelve a pedir el concurso y enseña la prueba n. Las dos cosas cambian a la vez, para no escribir en la que no es. */
const recargar = async (n = np) => { const id = ed.id, r = await leer(`/${JUEGO}/concurso/${id}`); if (ed?.id !== id) return; ed = r; np = Math.max(0, Math.min(n, ed.pruebas.length - 1)); pintarConcurso(); };

async function cambiarTamano(que, mas) {
  const cs = ed.pruebas[np].categorias, t = { categorias: cs.length, filas: cs[0].casillas.length }; t[que] += mas;
  const fuera = cs.flatMap((c, i) => c.casillas.filter((x, f) => (i >= t.categorias || f >= t.filas) && !vaciaP(x))).length;
  if (fuera && !await confirmar(que === 'filas' ? 'Quitar la última fila' : 'Quitar la última categoría', `Se ${fuera === 1 ? 'borrará 1 pista' : `borrarán ${fuera} pistas`} que ya has escrito.`, 'Quitar')) return;
  if (await guardar('/tamano', { p: np, ...t })) await recargar();
}
function anadirPrueba() {
  const d = dialogo('Añadir prueba', `<div class="tipos">${[['tablero', 'Tablero'], ['pregunta', 'Pregunta extra'], ['final', 'Final con apuesta']].map(([t, que]) => `<button type="button" class="ficha" data-tipo="${t}"><b>${que}</b>${Dib.sigue}</button>`).join('')}</div>`);
  d.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-tipo]'); if (!b || b._ocupado) return; b._ocupado = true;
    try { const { p } = await deConcurso(ed.id, '/prueba/nueva', { tipo: b.dataset.tipo }); await recargar(p); d.close(); } catch (x) { avisar(x.message, true); } finally { b._ocupado = false; }
  });
}
async function quitarPrueba() {
  const p = ed.pruebas[np], n = (p.tipo === 'tablero' ? p.categorias.flatMap(c => c.casillas) : [p]).filter(x => !vaciaP(x)).length;
  if (n && !await confirmar('Borrar prueba', `«${tituloDe(p)}» se borrará con ${n === 1 ? 'su pista' : `sus ${n} pistas`}.`, 'Borrar')) return;
  if (await guardar('/prueba/borrar', { p: np })) await recargar(np - 1);
}

/* ---------- subir imágenes ---------- */
const aTexto = blob => new Promise((ok, mal) => { const l = new FileReader(); l.onload = () => ok(l.result.slice(l.result.indexOf(',') + 1)); l.onerror = () => mal(new Error('No se puede leer esa imagen.')); l.readAsDataURL(blob); });
/** Encoge la imagen a un tamaño razonable. Los GIF van tal cual, para no perder la animación. */
async function prepararImagen(archivo) {
  if (archivo.type === 'image/gif') { if (archivo.size > GIF_MAX) throw new Error('Ese GIF pesa demasiado: el máximo son 2 MB.'); return archivo; }
  let b; try { b = await createImageBitmap(archivo); } catch { throw new Error('No se puede leer esa imagen. Prueba con una JPG, PNG, WebP o GIF.'); }
  for (const [lado, calidad] of [[1280, .82], [1000, .7], [800, .6]]) {
    const k = Math.min(1, lado / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height);
    const r = await new Promise(ok => c.toBlob(ok, 'image/jpeg', calidad)); if (r.size < 350e3 || lado === 800) return r;
  }
}
async function subirImagen(concurso, archivo, avance) {
  const blob = await prepararImagen(archivo), datos = await aTexto(blob);
  const { id, trozo } = await deConcurso(concurso, '/imagen', { tipo: blob.type, tam: datos.length });
  const n = Math.ceil(datos.length / trozo); let sig = 0, hechos = 0;
  const obrero = async () => {
    while (sig < n) {
      const i = sig++, d = { i, datos: datos.slice(i * trozo, (i + 1) * trozo) };
      for (let vez = 0; ; vez++) try { await enviar(`/${JUEGO}/imagen/${id}/trozo`, d); break; } catch (x) { if (vez === 2) throw x; await new Promise(r => setTimeout(r, 600)); }
      avance(Math.round(++hechos / n * 100));
    }
  };
  await Promise.all([obrero(), obrero(), obrero(), obrero()]);
  imagenes.set(id, URL.createObjectURL(blob)); return id;
}

/* ---------- escribir una pista: de una casilla, de una pregunta suelta o de la final ---------- */
/** antes: los datos que hay; sale(nueva, sigue): qué hacer al cerrar, con lo escrito o null si no ha cambiado. */
function abrirPista(titulo, antes, { borrador, siguiente = false, conValor = true, guardarla, sale }) {
  const concurso = ed, b = borrador || { ...antes };
  const d = dialogo(titulo, `<form>
      <label>Pista<textarea name="texto" maxlength="400">${h(b.texto)}</textarea></label>
      <div class="subida"></div>
      <div class="fila-b"><button type="button" class="sec" data-imagen>Elegir imagen</button><button type="button" class="leve" data-quitar>Quitar imagen</button><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden></div>
      <label>Respuesta<input name="respuesta" maxlength="150" autocomplete="off" value="${h(b.respuesta)}"></label>
      <label${conValor ? '' : ' hidden'}>Puntos<input name="valor" type="number" inputmode="numeric" min="0" max="100000" step="1" required value="${b.valor}"></label>
      <div class="dia-b">${siguiente ? '<button type="button" class="sec" data-siguiente>Siguiente casilla</button>' : ''}<button type="submit">Listo</button></div></form>`);
  d.classList.add('ancha');
  const form = $('form', d), archivo = $('[type="file"]', d); let subida = null, sigue = false;
  const foto = () => { $('.subida', d).innerHTML = b.imagen ? imagen(b.imagen, foto) : ''; $('[data-quitar]', d).hidden = !b.imagen; $('[data-imagen]', d).textContent = b.imagen ? 'Cambiar imagen' : 'Elegir imagen'; };
  const subir = a => {
    if (!a || subida) return;
    $('.subida', d).innerHTML = '<p class="cargando">Preparando imagen…</p>'; $('[data-imagen]', d).disabled = true;
    subida = subirImagen(concurso.id, a, n => { const p = $('.cargando', d); if (p) p.textContent = `Subiendo imagen: ${n} %`; }).then(id => { b.imagen = id; }, x => avisar(x.message, true)).then(() => { subida = null; $('[data-imagen]', d).disabled = false; foto(); });
  };
  $('[data-imagen]', d).onclick = () => archivo.click(); archivo.onchange = () => { subir(archivo.files[0]); archivo.value = ''; };
  $('[data-quitar]', d).onclick = () => { b.imagen = null; foto(); };
  d.addEventListener('paste', ev => { const a = [...ev.clipboardData.files].find(x => x.type.startsWith('image/')); if (a) { ev.preventDefault(); subir(a); } });
  form.onsubmit = ev => { ev.preventDefault(); d.close(); };
  if (siguiente) $('[data-siguiente]', d).onclick = () => { if (form.reportValidity()) { sigue = true; d.close(); } };
  // se guarda se cierre como se cierre: con el botón, con Escape o tocando fuera
  d.addEventListener('close', async () => {
    if (subida) { avisar('Terminando de subir la imagen…'); await subida; }
    const valor = Number(form.valor.value), nueva = { texto: form.texto.value.trim(), respuesta: form.respuesta.value.trim(), imagen: b.imagen, valor: form.valor.value !== '' && Number.isInteger(valor) && valor >= 0 && valor <= 100000 ? valor : antes.valor };
    if (['texto', 'respuesta', 'imagen', 'valor'].some(k => nueva[k] !== antes[k])) {
      try { await guardarla(nueva); } catch (x) { avisar('No se ha guardado. ' + x.message, true); if (ed === concurso) abrirPista(titulo, antes, { borrador: nueva, siguiente, conValor, guardarla, sale }); return; }
      Object.assign(antes, nueva); if (ed === concurso) $('#guardado').textContent = 'Guardado';
    }
    if (ed === concurso) sale(sigue);
  });
  foto(); form.texto.focus();
}
function abrirCasilla(c, f) {
  const p = np, id = ed.id, cs = ed.pruebas[p].categorias, filas = cs[0].casillas.length, x = cs[c].casillas[f];
  abrirPista(`${cs[c].nombre || 'Categoría ' + (c + 1)} · ${x.valor}`, x, {
    siguiente: true, guardarla: nueva => deConcurso(id, '/casilla', { p, c, f, ...nueva }),
    sale(sigue) {
      if (np !== p) return; pintarCeldas();
      const n = c * filas + f + 1; if (sigue && n < filas * cs.length) abrirCasilla(Math.floor(n / filas), n % filas); else $(`.cel[data-c="${c}"][data-f="${f}"]`)?.focus();
    }
  });
}
function abrirPregunta() {
  const p = np, id = ed.id, x = ed.pruebas[p];
  abrirPista(tituloDe(x), x, { conValor: false, guardarla: nueva => deConcurso(id, '/pregunta', { p, ...nueva }), sale() { if (np === p) { pintarPregunta(); $('.suelta')?.focus(); } } });
}

/* ---------- lo que se toca ---------- */
$('#editor').addEventListener('click', async ev => {
  const b = ev.target.closest('[data-e]'); if (!b || b._ocupado) return;
  const { e: que, id } = b.dataset; b._ocupado = true;
  try {
    if (que === 'crear') location.hash = 'concurso-' + (await enviar(`/${JUEGO}/concursos`, { nombre: 'Mi concurso' })).id;
    else if (que === 'duplicar') { location.hash = 'concurso-' + (await deConcurso(id, '/duplicar')).id; avisar('Concurso duplicado'); }
    else if (que === 'borrar') { if (await confirmar('Borrar concurso', `«${b.dataset.nombre}» se borrará con todas sus pistas e imágenes. No se puede recuperar.`, 'Borrar')) { await deConcurso(id, '/borrar'); verEditor(); } }
    else if (que === 'tamano') await cambiarTamano(b.dataset.que, +b.dataset.mas);
    else if (que === 'ver') { np = +b.dataset.p; pintarConcurso(); $(`[data-e="ver"][data-p="${np}"]`).focus(); }
    else if (que === 'anadir') anadirPrueba();
    else if (que === 'quitar') await quitarPrueba();
    else if (que === 'mover') { const a = np + +b.dataset.mas; if (await guardar('/prueba/mover', { p: np, a })) await recargar(a); }
    else if (que === 'pregunta') abrirPregunta();
    else if (que === 'casilla') abrirCasilla(+b.dataset.c, +b.dataset.f);
  } catch (x) { avisar(x.message, true); } finally { b._ocupado = false; }
});
$('#editor').addEventListener('change', async ev => {
  const i = ev.target, g = i.dataset.g; if (!g || !ed) return;
  const p = np, q = ed.pruebas[p], cs = q.categorias, entero = i.value === '' ? NaN : Number(i.value);
  if (g === 'restar' || g === 'compartido') { if (await guardar('/ajustes', { [g]: i.checked })) ed[g] = i.checked; else i.checked = ed[g]; }
  else if (g === 'nombre') { const v = i.value.trim(); if (await guardar('/ajustes', { nombre: v })) ed.nombre = v; else i.value = ed.nombre; }
  else if (g === 'categoria') { const v = i.value.trim(), c = +i.dataset.c; if (await guardar('/categoria', { p, c, nombre: v })) cs[c].nombre = v; }
  else if (g === 'fila') { const f = +i.dataset.f, v = entero; if (await guardar('/fila', { p, f, valor: v })) { for (const c of cs) c.casillas[f].valor = v; pintarCeldas(); } else i.value = cs[0].casillas[f].valor; }
  else if (g === 'prueba') { const v = i.value.trim(); if (await guardar('/prueba/nombre', { p, nombre: v })) { q.nombre = v; const b = $(`[data-e="ver"][data-p="${p}"]`); if (b) b.lastChild.textContent = tituloDe(q); } }
  else if (g === 'valor') { if (await guardar('/pregunta', { p, texto: q.texto, respuesta: q.respuesta, imagen: q.imagen, valor: entero })) q.valor = entero; else i.value = q.valor; }
});
