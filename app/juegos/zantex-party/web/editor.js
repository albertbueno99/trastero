/* El editor de concursos: #concursos es la lista y #concurso-7 edita uno. Cada cambio se guarda al momento.
   Comparte con juego.js: JUEGO, yo, imagen(), imagenes y avisar(). */
'use strict';
let ed = null; // el concurso que se está editando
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
    if (id) { ed = r; pintarConcurso(); } else { ed = null; pintarLista(r.concursos); }
  } catch (x) { if (location.hash === donde) caja.innerHTML = `<p>${h(x.message)}</p><a class="enlace" href="#concursos">Ir a mis concursos</a>`; }
}

/* ---------- la lista ---------- */
function pintarLista(todos) {
  const mios = todos.filter(c => c.mio), otros = todos.filter(c => !c.mio);
  const fila = c => `<li><div><b>${h(c.nombre)}</b><small>${c.llenas} de ${cuantas(c.casillas, 'casilla', 'casillas')}${c.mio ? c.compartido ? ' · compartido' : '' : c.autor ? ' · de ' + h(c.autor) : ''}</small></div>
    ${c.mio ? `<a class="btn sec" href="#concurso-${c.id}">Editar</a>` : ''}<button type="button" class="sec" data-e="duplicar" data-id="${c.id}">Duplicar</button>${c.mio ? `<button type="button" class="leve" data-e="borrar" data-id="${c.id}" data-nombre="${h(c.nombre)}">Borrar</button>` : ''}</li>`;
  $('#editor').innerHTML = `<div class="barra"><a class="enlace" href="#">${Dib.atras}Volver al juego</a><button type="button" data-e="crear">Crear concurso</button></div>
    <h1>Mis concursos</h1>${mios.length ? `<ul class="lista">${mios.map(fila).join('')}</ul>` : '<p class="nota">Todavía no tienes ninguno. Crea uno desde cero o duplica el de ejemplo y cámbialo.</p>'}
    <h2>De otros</h2><ul class="lista">${otros.map(fila).join('')}</ul>`;
}

/* ---------- un concurso ---------- */
const celda = x => `<b>${x.valor}</b><span>${x.texto || x.imagen ? (x.imagen && x.texto ? 'Con imagen: ' : '') + h(x.texto || 'Solo imagen') : 'Vacía'}</span>${(x.texto || x.imagen) && !x.respuesta ? '<small>Falta la respuesta</small>' : ''}`;
function pintarCeldas() {
  $$('.cel', $('#editor')).forEach(b => { const x = ed.categorias[b.dataset.c].casillas[b.dataset.f]; b.innerHTML = celda(x); b.classList.toggle('vacia', !x.texto && !x.imagen); });
}
function pintarConcurso() {
  const cs = ed.categorias, filas = cs[0].casillas.length;
  const paso = (que, n, texto) => `<div class="paso"><span>${texto}</span><div class="cuenta"><button type="button" class="sec" data-e="tamano" data-que="${que}" data-mas="-1" aria-label="Quitar: ${texto}"${n <= 1 ? ' disabled' : ''}>${Dib.menos}</button><b>${n}</b><button type="button" class="sec" data-e="tamano" data-que="${que}" data-mas="1" aria-label="Añadir: ${texto}"${n >= LADO ? ' disabled' : ''}>${Dib.mas}</button></div></div>`;
  $('#editor').innerHTML = `<div class="barra"><a class="enlace" href="#concursos">${Dib.atras}Mis concursos</a><span class="nota" id="guardado" role="status">Se guarda solo</span></div>
    <input class="nombre" data-g="nombre" maxlength="60" value="${h(ed.nombre)}" aria-label="Nombre del concurso">
    <div class="opciones"><label class="marca-op"><input type="checkbox" data-g="restar"${ed.restar ? ' checked' : ''}>Fallar resta puntos</label>
      <label class="marca-op"><input type="checkbox" data-g="compartido"${ed.compartido ? ' checked' : ''}>Compartir para que otros lo presenten o copien</label>
      ${paso('categorias', cs.length, 'Categorías')}${paso('filas', filas, 'Filas')}</div>
    <p class="nota">Toca una casilla para escribir su pista. Las vacías no se juegan.</p>
    <div class="desliza"><div class="rejilla" style="--n:${cs.length}"><small>Puntos</small>${cs.map((c, i) => `<input data-g="categoria" data-c="${i}" maxlength="40" placeholder="Categoría ${i + 1}" value="${h(c.nombre)}" aria-label="Nombre de la categoría ${i + 1}">`).join('')}
      ${cs[0].casillas.map((x, f) => `<input type="number" inputmode="numeric" min="0" max="100000" data-g="fila" data-f="${f}" value="${x.valor}" aria-label="Puntos de la fila ${f + 1}">${cs.map((_, c) => `<button type="button" class="cel" data-e="casilla" data-c="${c}" data-f="${f}"></button>`).join('')}`).join('')}</div></div>`;
  pintarCeldas();
}

async function cambiarTamano(que, mas) {
  const cs = ed.categorias, t = { categorias: cs.length, filas: cs[0].casillas.length }; t[que] += mas;
  const fuera = cs.flatMap((c, i) => c.casillas.filter((x, f) => (i >= t.categorias || f >= t.filas) && (x.texto || x.imagen))).length;
  if (fuera && !await confirmar(que === 'filas' ? 'Quitar la última fila' : 'Quitar la última categoría', `Se ${fuera === 1 ? 'borrará 1 pista' : `borrarán ${fuera} pistas`} que ya has escrito.`, 'Quitar')) return;
  if (await guardar('/tamano', t)) { ed = await leer(`/${JUEGO}/concurso/${ed.id}`); pintarConcurso(); }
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

/* ---------- una casilla ---------- */
function abrirCasilla(c, f, borrador) {
  const concurso = ed, antes = ed.categorias[c].casillas[f], b = borrador || { ...antes };
  const d = dialogo(`${ed.categorias[c].nombre || 'Categoría ' + (c + 1)} · ${b.valor}`, `<form>
      <label>Pista<textarea name="texto" maxlength="400" placeholder="Lo que se lee en pantalla">${h(b.texto)}</textarea></label>
      <div class="subida"></div>
      <div class="fila-b"><button type="button" class="sec" data-imagen>Elegir imagen</button><button type="button" class="leve" data-quitar>Quitar imagen</button><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden></div>
      <label>Respuesta<input name="respuesta" maxlength="150" autocomplete="off" value="${h(b.respuesta)}" placeholder="Solo la ve quien presenta, hasta resolver"></label>
      <label>Puntos<input name="valor" type="number" inputmode="numeric" min="0" max="100000" step="1" required value="${b.valor}"></label>
      <div class="dia-b"><button type="button" class="sec" data-siguiente>Siguiente casilla</button><button type="submit">Listo</button></div></form>`);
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
  $('[data-siguiente]', d).onclick = () => { if (form.reportValidity()) { sigue = true; d.close(); } };
  // se guarda se cierre como se cierre: con el botón, con Escape o tocando fuera
  d.addEventListener('close', async () => {
    if (subida) { avisar('Terminando de subir la imagen…'); await subida; }
    const valor = Number(form.valor.value), nueva = { texto: form.texto.value.trim(), respuesta: form.respuesta.value.trim(), imagen: b.imagen, valor: form.valor.value !== '' && Number.isInteger(valor) && valor >= 0 && valor <= 100000 ? valor : antes.valor };
    if (['texto', 'respuesta', 'imagen', 'valor'].some(k => nueva[k] !== antes[k])) {
      try { await deConcurso(concurso.id, '/casilla', { c, f, ...nueva }); } catch (x) { avisar('No se ha guardado. ' + x.message, true); if (ed === concurso) abrirCasilla(c, f, nueva); return; }
      concurso.categorias[c].casillas[f] = nueva; if (ed !== concurso) return;
      pintarCeldas(); $('#guardado').textContent = 'Guardado';
    }
    if (ed !== concurso) return;
    const filas = ed.categorias[0].casillas.length, n = c * filas + f + 1;
    if (sigue && n < filas * ed.categorias.length) abrirCasilla(Math.floor(n / filas), n % filas); else $(`.cel[data-c="${c}"][data-f="${f}"]`)?.focus();
  });
  foto(); form.texto.focus();
}

/* ---------- lo que se toca ---------- */
$('#editor').addEventListener('click', async ev => {
  const b = ev.target.closest('[data-e]'); if (!b || b._ocupado) return;
  const { e: que, id } = b.dataset; b._ocupado = true;
  try {
    if (que === 'crear') location.hash = 'concurso-' + (await enviar(`/${JUEGO}/concursos`, { nombre: 'Mi concurso' })).id;
    else if (que === 'duplicar') { location.hash = 'concurso-' + (await deConcurso(id, '/duplicar')).id; avisar('Ya tienes tu copia: cámbiala como quieras.'); }
    else if (que === 'borrar') { if (await confirmar('Borrar concurso', `«${b.dataset.nombre}» se borrará con todas sus pistas e imágenes. No se puede recuperar.`, 'Borrar')) { await deConcurso(id, '/borrar'); verEditor(); } }
    else if (que === 'tamano') await cambiarTamano(b.dataset.que, +b.dataset.mas);
    else if (que === 'casilla') abrirCasilla(+b.dataset.c, +b.dataset.f);
  } catch (x) { avisar(x.message, true); } finally { b._ocupado = false; }
});
$('#editor').addEventListener('change', async ev => {
  const i = ev.target, g = i.dataset.g, cs = ed?.categorias; if (!g) return;
  if (g === 'restar' || g === 'compartido') { if (await guardar('/ajustes', { [g]: i.checked })) ed[g] = i.checked; else i.checked = ed[g]; }
  else if (g === 'nombre') { const v = i.value.trim(); if (await guardar('/ajustes', { nombre: v })) ed.nombre = v; else i.value = ed.nombre; }
  else if (g === 'categoria') { const v = i.value.trim(), c = +i.dataset.c; if (await guardar('/categoria', { c, nombre: v })) cs[c].nombre = v; }
  else if (g === 'fila') { const f = +i.dataset.f, v = i.value === '' ? NaN : Number(i.value); if (await guardar('/fila', { f, valor: v })) { for (const c of cs) c.casillas[f].valor = v; pintarCeldas(); } else i.value = cs[0].casillas[f].valor; }
});
