/* El editor de concursos: #concursos es la lista, #concurso-7 edita uno y #ver-7 enseña uno de otra persona.
   Cada cambio se guarda al momento.
   Comparte con juego.js: JUEGO, COMODINES, yo, imagen(), imagenes y avisar(); y con video.js, el reproductor. */
'use strict';
let ed = null, np = 0, visto = null; // el concurso que se está editando y cuál de sus pruebas se ve; visto: el que solo se mira
const PRUEBAS = { tablero: 'Tablero', pregunta: 'Pregunta extra', final: 'Final' }, MAX_PRUEBAS = 12, MAX_LAMINAS = 20;
const MODOS = { pulsador: 'Pulsador', escrito: 'Todos por escrito', cerca: 'Quien más se acerque', apuesta: 'Con apuesta', libre: 'Sin respuesta' };
const tituloDe = p => p.nombre || PRUEBAS[p.tipo], vaciaP = x => x.presenta ? !x.laminas.length : !x.texto && !x.imagen && !x.video;
const trozoDe = v => `<img class="foto" src="https://i.ytimg.com/vi/${v.id}/mqdefault.jpg" alt="Vídeo"><small class="trozo">${v.tapado ? I.sonido : Dib.video}${aTiempo(v.de)} – ${aTiempo(v.a)}</small>`;
/** Las pruebas que salen en el orden del concurso; las demás están en reserva. */
const enOrden = (c = ed) => c.pruebas.map((_, i) => i).filter(i => !c.pruebas[i].reserva);
let subiendo = false; // mientras suben varias diapositivas no se mueven las pruebas
const LADO = 8, GIF_MAX = 2e6;
const deConcurso = (id, camino, datos) => enviar(`/${JUEGO}/concurso/${id}${camino}`, datos);
/** Guarda una pieza; devuelve si ha ido bien. */
async function guardar(camino, datos) {
  try { await deConcurso(ed.id, camino, datos); const g = $('#guardado'); if (g) g.textContent = 'Guardado'; return true; } catch (x) { avisar(x.message, true); return false; }
}

async function verEditor() {
  const caja = $('#editor'), donde = location.hash, [, mira, n] = donde.match(/^#(concurso|ver)-(\d+)$/) || [], id = +n;
  caja._html = null; caja.innerHTML = '<p class="nota">Cargando…</p>';
  try {
    if (mira === 'ver') { const r = await leer(`/${JUEGO}/concurso/${id}/ver`); if (location.hash !== donde) return; ed = null; if (visto?.id !== id) np = 0; visto = r; return pintarVer(); }
    const r = await leer(n ? `/${JUEGO}/concurso/${id}` : `/${JUEGO}/concursos`); if (location.hash !== donde) return;
    if (n) { if (ed?.id !== id) np = 0; ed = r; np = Math.min(np, ed.pruebas.length - 1); pintarConcurso(); } else { ed = null; pintarLista(r.concursos); }
  } catch (x) { if (location.hash === donde) caja.innerHTML = `<p>${h(x.message)}</p><a class="enlace" href="#concursos">Ir a mis concursos</a>`; }
}

/* ---------- la lista ---------- */
function pintarLista(todos) {
  const mios = todos.filter(c => c.mio), otros = todos.filter(c => !c.mio);
  const fila = c => `<li><div><b>${h(c.nombre)}</b><small>${cuantas(c.pruebas, 'prueba', 'pruebas')} · ${c.llenas} de ${cuantas(c.casillas, 'pista', 'pistas')}${c.mio ? c.compartido ? ' · compartido' : '' : c.autor ? ' · de ' + h(c.autor) : ''}</small></div>
    <button type="button" class="sec" data-e="jugar" data-id="${c.id}"${c.llenas ? '' : ' disabled'}>Jugar</button>${c.mio ? `<a class="btn leve" href="#concurso-${c.id}">Editar</a>` : `<a class="btn leve" href="#ver-${c.id}">Ver</a>`}<button type="button" class="leve" data-e="duplicar" data-id="${c.id}">Duplicar</button>${c.mio ? `<button type="button" class="leve" data-e="borrar" data-id="${c.id}" data-nombre="${h(c.nombre)}">Borrar</button>` : ''}</li>`;
  $('#editor').innerHTML = `<div class="barra"><a class="enlace" href="#${sala ? 'partida-' + sala : ''}">${Dib.atras}${sala ? 'Volver a la partida' : 'Partidas'}</a><button type="button" data-e="crear">Crear concurso</button></div>
    <h1>Mis concursos</h1>${mios.length ? `<ul class="lista">${mios.map(fila).join('')}</ul>` : '<p class="nota">Ninguno todavía</p>'}
    <h2>De otros</h2><ul class="lista">${otros.map(fila).join('')}</ul>`;
}

/* ---------- un concurso de otra persona, solo para mirarlo ---------- */
function pintarVer() {
  const { id, pruebas } = visto, p = pruebas[np], orden = enOrden(visto), ficha = (i, num) => `<button type="button" class="sec" data-e="ver" data-p="${i}"${i === np ? ' aria-current="true"' : ''}>${num ? `<small>${num}</small>` : ''}${h(tituloDe(pruebas[i]))}</button>`, reserva = pruebas.map((_, i) => i).filter(i => pruebas[i].reserva);
  for (const x of pruebas.flatMap(q => q.tipo === 'tablero' ? q.categorias.flatMap(c => c.casillas) : [q, ...q.laminas])) if (x.imagen) concursoDe.set(x.imagen, id);
  $('#editor').innerHTML = `<div class="barra"><a class="enlace" href="#concursos">${Dib.atras}Mis concursos</a><div class="fila-b"><button type="button" class="sec" data-e="duplicar" data-id="${id}">Duplicar</button><button type="button" data-e="jugar" data-id="${id}">Jugar</button></div></div>
    <h1>${h(visto.nombre)}</h1><nav class="pruebas" aria-label="Pruebas del concurso">${orden.map((i, k) => ficha(i, k + 1)).join('')}${reserva.length ? `<span class="nota">En reserva</span>${reserva.map(i => ficha(i)).join('')}` : ''}</nav>
    <section class="prueba" aria-label="${h(tituloDe(p))}">${p.tipo === 'tablero' ? `<div class="desliza"><div class="rejilla mira" style="--n:${p.categorias.length}">${p.categorias.map(c => `<div class="cat">${h(c.nombre)}</div>`).join('')}${p.categorias[0].casillas.map((_, f) => p.categorias.map((c, i) => `<button type="button" class="cel${vaciaP(c.casillas[f]) ? ' vacia' : ''}" data-e="mirar" data-c="${i}" data-f="${f}">${celda(c.casillas[f])}</button>`).join('')).join('')}</div></div>`
      : `<p class="nota">${MODOS[p.modo]}${p.modo === 'libre' ? '' : ' · ' + p.valor}</p>${p.presenta ? '<ol class="laminas"></ol>' : ''}<div class="suelta"></div>`}</section>`;
  if (p.tipo !== 'tablero') verPregunta();
}
const contenidoDe = (x, alListo) => `${x.video ? trozoDe(x.video) : x.imagen ? imagen(x.imagen, alListo) : ''}${x.texto ? `<span class="txt">${h(x.texto)}</span>` : ''}`;
function verPregunta() {
  const p = visto?.pruebas[np], b = $('.suelta', $('#editor')), ls = $('.laminas', $('#editor')); if (ed || !p || !b) return;
  if (ls) pon(ls, p.laminas.map(l => `<li><div class="lamina">${contenidoDe(l, verPregunta)}</div></li>`).join(''));
  pon(b, `${p.presenta ? '' : contenidoDe(p, verPregunta)}${p.respuesta ? `<span class="res">${h(p.respuesta)}</span>` : ''}`); b.hidden = !b.innerHTML;
}
function mirar(c, f) {
  const { nombre, casillas } = visto.pruebas[np].categorias[c], x = casillas[f], d = dialogo(`${nombre} · ${x.valor}`, '<div class="suelta"></div>');
  const ver = () => pon($('.suelta', d), `${contenidoDe(x, ver)}<span class="res">${h(x.respuesta)}</span>`); ver();
}

/* ---------- un concurso ---------- */
const celda = x => `<b>${x.valor}</b>${x.comodin ? `<small>${COMODINES[x.comodin]}</small>` : ''}<span>${vaciaP(x) ? 'Vacía' : (!x.texto ? '' : x.video ? 'Con vídeo: ' : x.imagen ? 'Con imagen: ' : '') + h(x.texto || (x.video ? x.video.tapado ? 'Solo sonido' : 'Solo vídeo' : 'Solo imagen'))}</span>${!vaciaP(x) && !x.respuesta ? '<small>Falta la respuesta</small>' : ''}`;
function pintarCeldas() {
  $$('.cel', $('#editor')).forEach(b => { const x = ed.pruebas[np].categorias[b.dataset.c].casillas[b.dataset.f]; b.innerHTML = celda(x); b.classList.toggle('vacia', vaciaP(x)); });
}
function pintarConcurso() {
  const p = ed.pruebas[np], n = ed.pruebas.length, orden = enOrden(), sitio = orden.indexOf(np);
  const ficha = (i, num) => `<button type="button" class="sec" data-e="ver" data-p="${i}"${i === np ? ' aria-current="true"' : ''}>${num ? `<small>${num}</small>` : ''}${h(tituloDe(ed.pruebas[i]))}</button>`, reserva = ed.pruebas.map((_, i) => i).filter(i => ed.pruebas[i].reserva);
  $('#editor').innerHTML = `<div class="barra"><a class="enlace" href="#concursos">${Dib.atras}Mis concursos</a><div class="fila-b"><span class="nota" id="guardado" role="status"></span><button type="button" data-e="jugar" data-id="${ed.id}">Jugar</button></div></div>
    <input class="nombre" data-g="nombre" maxlength="60" value="${h(ed.nombre)}" aria-label="Nombre del concurso">
    <div class="opciones"><label class="marca-op"><input type="checkbox" data-g="restar"${ed.restar ? ' checked' : ''}>Fallar resta puntos</label>
      <label class="marca-op"><input type="checkbox" data-g="compartido"${ed.compartido ? ' checked' : ''}>Compartir con todos</label>${selector('segundos', 'Tiempo para responder', { 0: 'Sin límite', 5: '5 segundos', 10: '10 segundos', 15: '15 segundos', 20: '20 segundos', 30: '30 segundos' }, String(ed.segundos))}</div>
    <nav class="pruebas" aria-label="Pruebas del concurso">${orden.map((i, k) => ficha(i, k + 1)).join('')}${reserva.length ? `<span class="nota">En reserva</span>${reserva.map(i => ficha(i)).join('')}` : ''}${n < MAX_PRUEBAS ? `<button type="button" class="leve" data-e="anadir">${Dib.mas}Añadir prueba</button>` : ''}</nav>
    <section class="prueba" aria-label="${h(tituloDe(p))}">
      <div class="barra"><input class="titulo" data-g="prueba" maxlength="40" value="${h(p.nombre)}" placeholder="${p.tipo === 'final' ? 'Tema de la final' : PRUEBAS[p.tipo]}" aria-label="${p.tipo === 'final' ? 'Tema de la final' : 'Nombre de la prueba'}">
        ${n > 1 ? `<div class="fila-b">${p.reserva ? '' : `<button type="button" class="sec cuadro" data-e="mover" data-mas="-1" aria-label="Mover antes" title="Mover antes"${sitio > 0 ? '' : ' disabled'}>${Dib.atras}</button><button type="button" class="sec cuadro" data-e="mover" data-mas="1" aria-label="Mover después" title="Mover después"${sitio < orden.length - 1 ? '' : ' disabled'}>${Dib.sigue}</button>`}<button type="button" class="leve" data-e="quitar">Borrar prueba</button></div>` : ''}</div>
      ${p.tipo === 'tablero' ? htmlTablero(p.categorias, p) : htmlPregunta(p)}</section>`;
  if (p.tipo === 'tablero') pintarCeldas(); else pintarPregunta();
}
const selector = (g, texto, ops, v) => `<label class="valor"><span>${texto}</span><select data-g="${g}">${Object.entries(ops).map(([k, t]) => `<option value="${k}"${k === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
const abreSolo = p => `<label class="marca-op"><input type="checkbox" data-g="directo"${p.directo ? ' checked' : ''}>Abrir pulsadores al mostrar la pista</label>`;
const htmlPregunta = p => `<div class="opciones">${selector('presenta', 'Se enseña', { 0: 'Una pista', 1: 'Una presentación' }, p.presenta ? '1' : '0')}${selector('modo', 'Se responde', MODOS, p.modo)}
    ${p.modo === 'libre' ? '' : `<label class="valor"><span>${p.modo === 'apuesta' ? 'Todos pueden apostar al menos' : 'Puntos'}</span><input type="number" inputmode="numeric" min="0" max="100000" data-g="valor" value="${p.valor}"></label>`}
    ${p.modo === 'pulsador' ? abreSolo(p) : ''}${p.tipo === 'final' ? '' : `<label class="marca-op"><input type="checkbox" data-g="reserva"${p.reserva ? ' checked' : ''}>En reserva</label>`}</div>
  ${p.presenta ? `<ol class="laminas"></ol><input type="file" id="varias" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden>
    <label class="valor contesta"><span>${p.modo === 'cerca' ? 'Respuesta, en número' : 'Respuesta'}</span><input data-g="respuesta" maxlength="150" autocomplete="off" value="${h(p.respuesta)}"></label>` : '<button type="button" class="suelta" data-e="pregunta"></button>'}`;
function pintarPregunta() {
  if (!ed || !ed.pruebas[np]) return;
  const p = ed.pruebas[np], b = $('.suelta', $('#editor')); if (p.presenta) return pintarLaminas(); if (!b) return;
  b.classList.toggle('vacia', vaciaP(p));
  b.innerHTML = vaciaP(p) ? 'Escribir la pista' : `${p.video ? trozoDe(p.video) : p.imagen ? imagen(p.imagen, pintarPregunta) : ''}${p.texto ? `<span class="txt">${h(p.texto)}</span>` : ''}<span class="res">${p.modo === 'cerca' && !/\d/.test(p.respuesta) ? 'La respuesta tiene que ser un número' : p.respuesta ? h(p.respuesta) : p.modo === 'libre' ? '' : 'Falta la respuesta'}</span>`;
}
function pintarLaminas() {
  const caja = $('.laminas', $('#editor')), ls = ed?.pruebas[np]?.laminas; if (!caja || !ls) return;
  pon(caja, ls.map((l, i) => `<li><button type="button" class="lamina" data-e="lamina" data-i="${i}" aria-label="Diapositiva ${i + 1}">${l.video ? trozoDe(l.video) : l.imagen ? imagen(l.imagen, pintarLaminas) : ''}${l.texto ? `<span>${h(l.texto)}</span>` : ''}</button>
    <div><button type="button" class="leve cuadro" data-e="pasar" data-i="${i}" data-mas="-1" aria-label="Mover antes la diapositiva ${i + 1}"${i ? '' : ' disabled'}>${Dib.atras}</button><small>${i + 1}</small><button type="button" class="leve cuadro" data-e="pasar" data-i="${i}" data-mas="1" aria-label="Mover después la diapositiva ${i + 1}"${i < ls.length - 1 ? '' : ' disabled'}>${Dib.sigue}</button></div></li>`).join('') +
    (ls.length < MAX_LAMINAS ? `<li class="nuevas"><button type="button" class="sec" data-e="imagenes"${subiendo ? ' disabled' : ''}>${subiendo || 'Añadir imágenes'}</button><button type="button" class="sec" data-e="texto">Añadir texto o vídeo</button></li>` : ''));
}
/** Sube varias imágenes de una vez: cada una es una diapositiva. */
async function subirLaminas(archivos) {
  const concurso = ed, p = np, ls = ed.pruebas[p].laminas, caben = [...archivos].slice(0, MAX_LAMINAS - ls.length); let mal = 0;
  if (!caben.length || subiendo) return;
  if (caben.length < archivos.length) avisar(`Solo caben ${MAX_LAMINAS} diapositivas.`, true);
  for (const [i, a] of caben.entries()) {
    const di = n => { subiendo = `Subiendo ${i + 1} de ${caben.length}: ${n} %`; if (ed === concurso && np === p) pintarLaminas(); }; di(0);
    try { const l = { texto: '', imagen: await subirImagen(concurso.id, a, di), video: null }; await deConcurso(concurso.id, '/lamina/nueva', { p, ...l }); ls.push(l); } catch (x) { mal++; avisar(x.message, true); }
  }
  subiendo = false; if (ed === concurso) { pintarLaminas(); $('#guardado').textContent = mal ? '' : 'Guardado'; }
}
function abrirLamina(i) {
  const p = np, id = ed.id, ls = ed.pruebas[p].laminas, nueva = i === ls.length;
  abrirPista(`Diapositiva ${i + 1}`, nueva ? { texto: '', imagen: null, video: null } : ls[i], {
    lamina: true, quitar: !nueva && (async () => { await deConcurso(id, '/lamina/borrar', { p, i }); ls.splice(i, 1); }),
    async guardarla(l) { await deConcurso(id, nueva ? '/lamina/nueva' : '/lamina/cambiar', { p, i, ...l }); if (nueva) ls.push(l); },
    sale() { if (np === p) { pintarLaminas(); $(`.lamina[data-i="${Math.min(i, ls.length - 1)}"]`)?.focus(); } }
  });
}
function htmlTablero(cs, p) {
  const filas = cs[0].casillas.length;
  const paso = (que, n, texto) => `<div class="paso"><span>${texto}</span><div class="cuenta"><button type="button" class="sec" data-e="tamano" data-que="${que}" data-mas="-1" aria-label="Quitar: ${texto}"${n <= 1 ? ' disabled' : ''}>${Dib.menos}</button><b>${n}</b><button type="button" class="sec" data-e="tamano" data-que="${que}" data-mas="1" aria-label="Añadir: ${texto}"${n >= LADO ? ' disabled' : ''}>${Dib.mas}</button></div></div>`;
  return `<div class="opciones">${paso('categorias', cs.length, 'Categorías')}${paso('filas', filas, 'Filas')}${abreSolo(p)}</div>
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
  const d = dialogo('Añadir prueba', `<div class="tipos">${[['tablero', 'Tablero'], ['pregunta', 'Pregunta extra'], ['final', 'Final']].map(([t, que]) => `<button type="button" class="ficha" data-tipo="${t}"><b>${que}</b>${Dib.sigue}</button>`).join('')}</div>`);
  d.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-tipo]'); if (!b || b._ocupado) return; b._ocupado = true;
    try { const { p } = await deConcurso(ed.id, '/prueba/nueva', { tipo: b.dataset.tipo }); await recargar(p); d.close(); } catch (x) { avisar(x.message, true); } finally { b._ocupado = false; }
  });
}
async function quitarPrueba() {
  const p = ed.pruebas[np], n = (p.tipo === 'tablero' ? p.categorias.flatMap(c => c.casillas) : [p]).filter(x => !vaciaP(x)).length;
  if (n && p.presenta ? !await confirmar('Borrar prueba', `«${tituloDe(p)}» se borrará con ${p.laminas.length === 1 ? 'su diapositiva' : `sus ${p.laminas.length} diapositivas`}.`, 'Borrar') : n && !await confirmar('Borrar prueba', `«${tituloDe(p)}» se borrará con ${n === 1 ? 'su pista' : `sus ${n} pistas`}.`, 'Borrar')) return;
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
function abrirPista(titulo, antes, { borrador, siguiente = false, conValor = true, lamina = false, quitar = null, guardarla, sale }) {
  const concurso = ed, b = borrador || { ...antes };
  const d = dialogo(titulo, `<form>
      <label>${lamina ? 'Texto' : 'Pista'}<textarea name="texto" maxlength="400">${h(b.texto)}</textarea></label>
      <div class="subida"></div>
      <div class="recorte" hidden><label>Enlace de YouTube<input name="enlace" inputmode="url" autocomplete="off" value="${b.video ? 'https://youtu.be/' + b.video.id : ''}"></label>
        <div class="visor" hidden></div>
        <div class="tiempos" hidden>${[['de', 'Empieza'], ['a', 'Acaba']].map(([k, t]) => `<div><label>${t}<input name="${k}" autocomplete="off" value="${b.video ? aTiempo(b.video[k]) : ''}"></label><button type="button" class="sec" data-ahora="${k}">Marcar aquí</button></div>`).join('')}<button type="button" class="sec" data-probar>Ver fragmento</button><label class="marca-op"><input type="checkbox" name="tapado"${b.video?.tapado ? ' checked' : ''}>Solo sonido</label></div></div>
      <div class="fila-b"><button type="button" class="sec" data-imagen>Elegir imagen</button><button type="button" class="sec" data-video>Vídeo de YouTube</button><button type="button" class="leve" data-quitar></button><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden></div>
      ${lamina ? '' : `<label>Respuesta<input name="respuesta" maxlength="150" autocomplete="off" value="${h(b.respuesta)}"></label>
      <label${conValor ? '' : ' hidden'}>Puntos<input name="valor" type="number" inputmode="numeric" min="0" max="100000" step="1" required value="${b.valor}"></label>
      ${conValor ? `<label>Comodín<select name="comodin"><option value="">Ninguno</option>${Object.entries(COMODINES).map(([k, t]) => `<option value="${k}"${k === b.comodin ? ' selected' : ''}>${t}</option>`).join('')}</select></label>` : ''}`}
      <div class="dia-b">${quitar ? '<button type="button" class="leve" data-borrar>Borrar diapositiva</button>' : ''}${siguiente ? '<button type="button" class="sec" data-siguiente>Siguiente casilla</button>' : ''}<button type="submit">Listo</button></div></form>`);
  d.classList.add('ancha');
  const form = $('form', d), archivo = $('[type="file"]', d); let subida = null, sigue = false, borrada = false, conVideo = !!b.video, visor = null, vez = 0;
  const foto = () => {
    $('.subida', d).innerHTML = b.imagen ? imagen(b.imagen, foto) : ''; $('.recorte', d).hidden = !conVideo;
    $('[data-imagen]', d).hidden = conVideo; $('[data-imagen]', d).textContent = b.imagen ? 'Cambiar imagen' : 'Elegir imagen'; $('[data-video]', d).hidden = conVideo || !!b.imagen;
    $('[data-quitar]', d).hidden = !conVideo && !b.imagen; $('[data-quitar]', d).textContent = conVideo ? 'Quitar vídeo' : 'Quitar imagen';
  };
  /* el fragmento: se ve el vídeo con sus controles y se marca dónde empieza y dónde acaba */
  const sinVisor = () => { vez++; visor?.quitar(); visor = null; $('.visor', d).hidden = $('.tiempos', d).hidden = true; };
  const verVideo = async nuevo => {
    sinVisor(); const mia = vez, caja = document.createElement('div'); $('.visor', d).replaceChildren(caja); $('.visor', d).hidden = $('.tiempos', d).hidden = false; caja.innerHTML = '<p class="cargando">Cargando vídeo…</p>';
    try {
      const r = await ponerVideo(caja, b.video, {
        alListo() { const n = visor?.largo(); if (nuevo && n && b.video && b.video.a > n) { b.video = { ...b.video, de: Math.min(b.video.de, Math.max(0, n - 1)), a: n }; for (const k of ['de', 'a']) form[k].value = aTiempo(b.video[k]); } },
        alFallar(texto) { if (mia !== vez) return; sinVisor(); b.video = null; form.enlace.value = ''; avisar(texto, true); }
      });
      if (mia === vez) visor = r; else r?.quitar();
    } catch (x) { if (mia === vez) { sinVisor(); avisar(x.message, true); } }
  };
  const alEnlace = () => {
    const t = form.enlace.value.trim(), v = t && leerEnlace(t); if (v && v.id === b.video?.id) return;
    if (!v) { if (t) avisar('Eso no parece un enlace a un vídeo de YouTube.', true); else { b.video = null; sinVisor(); } return; }
    b.video = { id: v.id, de: v.de, a: v.de + 15, tapado: form.tapado.checked }; for (const k of ['de', 'a']) form[k].value = aTiempo(b.video[k]); verVideo(true);
  };
  /** Pasa a b.video los tiempos escritos; si no valen, avisa y se quedan los que había. */
  const alTiempo = () => {
    if (!b.video) return false; const de = aSegundos(form.de.value), a = aSegundos(form.a.value), n = visor?.largo();
    const mal = de === null || a === null ? 'Escribe los tiempos como 1:05.' : a <= de ? 'El final tiene que ir después del inicio.' : n && a > n ? `El vídeo dura ${aTiempo(n)}.` : null;
    if (mal) { avisar(mal, true); return false; } b.video = { ...b.video, de, a }; return true;
  };
  $('[data-video]', d).onclick = () => { conVideo = true; foto(); form.enlace.focus(); };
  form.enlace.oninput = () => { if (leerEnlace(form.enlace.value)) alEnlace(); }; form.enlace.onchange = alEnlace;
  form.tapado.onchange = () => { if (b.video) b.video = { ...b.video, tapado: form.tapado.checked }; };
  $('[data-probar]', d).onclick = () => { if (alTiempo()) visor?.tramo(b.video.de, b.video.a); };
  for (const x of $$('[data-ahora]', d)) x.onclick = () => { if (!visor) return; visor.suelto(); const k = x.dataset.ahora, t = visor.momento(); form[k].value = aTiempo(t); if (k === 'de' && (aSegundos(form.a.value) ?? 0) <= t) form.a.value = aTiempo(Math.min(t + 15, visor.largo() || Infinity)); };
  const subir = a => {
    if (!a || subida || conVideo) return;
    $('.subida', d).innerHTML = '<p class="cargando">Preparando imagen…</p>'; $('[data-imagen]', d).disabled = true;
    subida = subirImagen(concurso.id, a, n => { const p = $('.cargando', d); if (p) p.textContent = `Subiendo imagen: ${n} %`; }).then(id => { b.imagen = id; }, x => avisar(x.message, true)).then(() => { subida = null; $('[data-imagen]', d).disabled = false; foto(); });
  };
  $('[data-imagen]', d).onclick = () => archivo.click(); archivo.onchange = () => { subir(archivo.files[0]); archivo.value = ''; };
  $('[data-quitar]', d).onclick = () => { if (conVideo) { conVideo = false; b.video = null; form.enlace.value = ''; sinVisor(); } else b.imagen = null; foto(); };
  d.addEventListener('paste', ev => { const a = [...ev.clipboardData.files].find(x => x.type.startsWith('image/')); if (a) { ev.preventDefault(); subir(a); } });
  form.onsubmit = ev => { ev.preventDefault(); d.close(); };
  if (siguiente) $('[data-siguiente]', d).onclick = () => { if (form.reportValidity()) { sigue = true; d.close(); } };
  if (quitar) $('[data-borrar]', d).onclick = async ev => { ev.target.disabled = true; try { await quitar(); borrada = true; d.close(); } catch (x) { avisar(x.message, true); ev.target.disabled = false; } };
  // se guarda se cierre como se cierre: con el botón, con Escape o tocando fuera
  d.addEventListener('close', async () => {
    if (subida) { avisar('Terminando de subir la imagen…'); await subida; }
    if (b.video && !borrada) alTiempo(); sinVisor();
    if (borrada) { if (ed === concurso) sale(false); return; }
    const nueva = { texto: form.texto.value.trim(), imagen: b.video ? null : b.imagen, video: b.video };
    if (!lamina) { const v = form.valor.value, valor = Number(v); Object.assign(nueva, { respuesta: form.respuesta.value.trim(), valor: v !== '' && Number.isInteger(valor) && valor >= 0 && valor <= 100000 ? valor : antes.valor }); if (conValor) nueva.comodin = form.comodin.value || null; }
    if (Object.keys(nueva).some(k => JSON.stringify(nueva[k]) !== JSON.stringify(antes[k]))) {
      try { await guardarla(nueva); } catch (x) { avisar('No se ha guardado. ' + x.message, true); if (ed === concurso) abrirPista(titulo, antes, { borrador: nueva, siguiente, conValor, lamina, quitar, guardarla, sale }); return; }
      Object.assign(antes, nueva); if (ed === concurso) $('#guardado').textContent = 'Guardado';
    }
    if (ed === concurso) sale(sigue);
  });
  foto(); if (b.video) verVideo(); form.texto.focus();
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
  const { e: que, id } = b.dataset; if (subiendo && ['anadir', 'quitar', 'mover'].includes(que)) return avisar('Espera a que terminen de subir las imágenes.'); b._ocupado = true;
  try {
    if (que === 'crear') location.hash = 'concurso-' + (await enviar(`/${JUEGO}/concursos`, { nombre: 'Mi concurso' })).id;
    else if (que === 'duplicar') { location.hash = 'concurso-' + (await deConcurso(id, '/duplicar')).id; avisar('Concurso duplicado'); }
    else if (que === 'borrar') { if (await confirmar('Borrar concurso', `«${b.dataset.nombre}» se borrará con todas sus pistas e imágenes. No se puede recuperar.`, 'Borrar')) { await deConcurso(id, '/borrar'); verEditor(); } }
    else if (que === 'tamano') await cambiarTamano(b.dataset.que, +b.dataset.mas);
    else if (que === 'jugar') await jugar(+id);
    else if (que === 'mirar') mirar(+b.dataset.c, +b.dataset.f);
    else if (que === 'ver') { np = +b.dataset.p; ed ? pintarConcurso() : pintarVer(); $(`[data-e="ver"][data-p="${np}"]`).focus(); }
    else if (que === 'anadir') anadirPrueba();
    else if (que === 'quitar') await quitarPrueba();
    else if (que === 'mover') { const o = enOrden(), a = o[o.indexOf(np) + +b.dataset.mas]; if (await guardar('/prueba/mover', { p: np, a })) await recargar(a); }
    else if (que === 'pregunta') abrirPregunta();
    else if (que === 'lamina') abrirLamina(+b.dataset.i);
    else if (que === 'texto') abrirLamina(ed.pruebas[np].laminas.length);
    else if (que === 'imagenes') $('#varias').click();
    else if (que === 'pasar') { const i = +b.dataset.i, a = i + +b.dataset.mas, ls = ed.pruebas[np].laminas; if (await guardar('/lamina/mover', { p: np, i, a })) { ls.splice(a, 0, ...ls.splice(i, 1)); pintarLaminas(); ($(`[data-e="pasar"][data-i="${a}"][data-mas="${b.dataset.mas}"]:enabled`) || $(`.lamina[data-i="${a}"]`))?.focus(); } }
    else if (que === 'casilla') abrirCasilla(+b.dataset.c, +b.dataset.f);
  } catch (x) { avisar(x.message, true); } finally { b._ocupado = false; }
});
$('#editor').addEventListener('change', async ev => {
  const i = ev.target, g = i.dataset.g; if (!ed) return;
  if (i.id === 'varias') { subirLaminas([...i.files]); i.value = ''; return; }
  if (!g) return;
  const p = np, q = ed.pruebas[p], cs = q.categorias, entero = i.value === '' ? NaN : Number(i.value);
  if (g === 'restar' || g === 'compartido') { if (await guardar('/ajustes', { [g]: i.checked })) ed[g] = i.checked; else i.checked = ed[g]; }
  else if (g === 'segundos') { if (await guardar('/ajustes', { segundos: entero })) ed.segundos = entero; else i.value = ed.segundos; }
  else if (g === 'nombre') { const v = i.value.trim(); if (await guardar('/ajustes', { nombre: v })) ed.nombre = v; else i.value = ed.nombre; }
  else if (g === 'categoria') { const v = i.value.trim(), c = +i.dataset.c; if (await guardar('/categoria', { p, c, nombre: v })) cs[c].nombre = v; }
  else if (g === 'fila') { const f = +i.dataset.f, v = entero; if (await guardar('/fila', { p, f, valor: v })) { for (const c of cs) c.casillas[f].valor = v; pintarCeldas(); } else i.value = cs[0].casillas[f].valor; }
  else if (g === 'prueba') { const v = i.value.trim(); if (await guardar('/prueba/nombre', { p, nombre: v })) { q.nombre = v; const b = $(`[data-e="ver"][data-p="${p}"]`); if (b) b.lastChild.textContent = tituloDe(q); } }
  else if (g === 'directo') { if (await guardar('/prueba/directo', { p, directo: i.checked })) q.directo = i.checked; else i.checked = q.directo; }
  else if (['modo', 'presenta', 'reserva'].includes(g)) {
    const v = g === 'modo' ? i.value : g === 'presenta' ? i.value === '1' : i.checked;
    if (await guardar('/prueba/modo', { p, [g]: v })) q[g] = v; if (np === p) { pintarConcurso(); $(`[data-g="${g}"]`, $('#editor'))?.focus(); }
  }
  else if (g === 'respuesta') { const v = i.value.trim(); if (await guardar('/pregunta', { p, valor: q.valor, texto: q.texto, imagen: q.imagen, video: q.video, respuesta: v })) q.respuesta = v; else i.value = q.respuesta; }
  else if (g === 'valor') { if (await guardar('/pregunta', { p, texto: q.texto, respuesta: q.respuesta, imagen: q.imagen, video: q.video, valor: entero })) q.valor = entero; else i.value = q.valor; }
});
