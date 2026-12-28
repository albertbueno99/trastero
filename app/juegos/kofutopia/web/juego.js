/* Kofutopia: la pantalla. Las reglas (reglas.js) son las mismas que usa el servidor;
   aquí solo se enseña qué se puede hacer y se le pide al servidor que lo haga.
   El mapa lo dibuja tablero.js en 3D; si el aparato no puede, se dibuja plano aquí mismo. */
'use strict';
let yo = null; // comun.js lo usa
const J = 'kofutopia', VER = document.currentScript.dataset.v;
let R = null, T3 = null;  // las reglas y el tablero 3D
let P = null, s = null;   // la partida abierta y lo que veo de ella
let sel = null, selU = null, ir = new Map(), blancos = [], ocupado = false, pendiente = false, abierto = null, finVisto = null, marcas = 0;
const cam = { x: 5, y: 5, z: 1 }, efectos = [];

const EMO = { fruta: '🍎', cultivo: '🌾', caza: '🦌', mineral: '💎', pesca: '🐟' };
const TERRENO = { l: 'Llano', b: 'Bosque', m: 'Monte', a: 'Agua', p: 'Mar abierto' };
const RECURSO = { fruta: 'fruta', cultivo: 'tierra de cultivo', caza: 'caza', mineral: 'mineral', pesca: 'pesca' };
const col = j => j >= 0 ? R.TRIBUS[s.jugadores[j].tribu].color : '#8a8f98';
const miTurno = () => s && s.yo >= 0 && !s.fin && s.turno === s.yo;
const yoJ = () => s.jugadores[s.yo];
const cuesta = coste => Object.entries(coste).map(([k, v]) => v + R.RECURSOS[k].e).join(' ') || 'Gratis';
const como = p => p.modo === 'puntos' ? `Por puntos, ${p.limite} rondas` : p.modo === 'maravilla' ? 'Maravilla' : 'Conquista';

/* ---------- pantallas de lista, nueva y sala ---------- */
const pant = $('#pant'), juego = $('#juego');
function ver(cual) { juego.hidden = cual !== 'juego'; pant.hidden = cual === 'juego'; document.body.dataset.pant = cual; }
const cabecera = (titulo, atras) => `<header class="cab"><a href="${atras || '/'}" ${atras ? `data-ir="${atras}"` : ''} class="atras" aria-label="Volver">←</a><h1>${h(titulo)}</h1><span class="yo">${avatar(yo)}</span></header>`;
const chapa = j => `<span class="chapa${j.vivo === 0 ? ' caido' : ''}" style="--c:${R.TRIBUS[j.tribu].color}">${j.bot ? '🤖 ' : ''}${h(j.nombre)}</span>`;

async function pintarLista() {
  const { partidas } = await leer(`/${J}/partidas`);
  const tocan = partidas.filter(p => p.toca);
  document.title = (tocan.length ? '● Te toca · ' : '') + 'Kofutopia';
  const tarjeta = p => `<a class="tarjeta${p.toca ? ' toca' : ''}" href="/${J}/partida/${p.id}" data-ir="/${J}/partida/${p.id}">
    <b>${h(p.nombre)}</b>
    <span class="estado">${p.estado === 'sala' ? 'Esperando jugadores' : p.estado === 'fin' ? `Ganó ${h(p.ganador)}` : p.toca ? `¡Te toca! · ronda ${p.ronda}${p.modo === 'puntos' ? ' de ' + p.limite : ''}` : `Ronda ${p.ronda}${p.modo === 'puntos' ? ' de ' + p.limite : ''} · turno de ${h(p.turnoDe)}`}</span>
    <span class="chapas">${p.jugadores.map(chapa).join('')}</span></a>`;
  const grupo = (t, v) => v.length ? `<h2>${t}</h2><div class="tarjetas">${v.map(tarjeta).join('')}</div>` : '';
  const curso = partidas.filter(p => p.estado === 'curso' && !p.toca);
  pon(pant, cabecera('Kofutopia') + `<div class="cuerpo">
    <div class="fila"><button type="button" class="bt pri grande" data-ir="/${J}/nueva">Nueva partida</button><button type="button" class="bt" data-do="ayuda">Cómo se juega</button></div>
    <div id="campana"></div>
    ${grupo('Te toca', tocan)}${grupo('Salas abiertas', partidas.filter(p => p.estado === 'sala'))}${grupo('En marcha', curso.filter(p => p.dentro))}${grupo('De otros', curso.filter(p => !p.dentro))}${grupo('Terminadas', partidas.filter(p => p.estado === 'fin'))}
    ${partidas.length ? '' : '<p class="vacio">Todavía no hay partidas. Crea una y añade amigos o máquinas.</p>'}</div>`);
  campana();
}

const nuevaP = { modo: 'puntos', limite: 45, tam: 0, mapa: 'continente', tribu: null };
const tribus = (elegida, cogidas = []) => `<div class="tribus">${Object.entries(R.TRIBUS).map(([id, t]) => `<button type="button" class="tribu${elegida === id ? ' si' : ''}" style="--c:${t.color}" data-tribu="${id}" ${cogidas.includes(id) ? 'disabled' : ''}><canvas data-retrato="${id}" width="360" height="270" aria-hidden="true"></canvas><b>${t.nombre}</b><span>${t.lema}</span><small>${t.tec ? 'Empieza sabiendo ' + R.TECS[t.tec].n : 'Empieza sin técnica'}</small></button>`).join('')}</div>`;
const opcion = (grupo, valor, texto, act) => `<button type="button" class="op${act ? ' si' : ''}" data-op="${grupo}" data-valor="${valor}">${texto}</button>`;
const NOTA_MODO = { puntos: 'Gana quien tenga más puntos al acabar las rondas.', conquista: 'Gana quien quede en pie. Si nadie cae en 80 rondas, deciden los puntos.', maravilla: 'Gana quien levante una Maravilla y la conserve cinco turnos. Si nadie lo logra en 70 rondas, deciden los puntos.' };
const NOTA_MAPA = { continente: 'Tierra grande con costas y mares alrededor.', tierra: 'Casi todo tierra: los vecinos están a pie.', islas: 'Mucha agua: hacen falta puertos y barcos.' };
function pintarNueva() {
  const n = nuevaP;
  pon(pant, cabecera('Nueva partida', `/${J}`) + `<div class="cuerpo">
    <label class="campo">Nombre<input id="n-nombre" maxlength="40" placeholder="Partida de ${h(yo.nombre)}" value="${h($('#n-nombre')?.value || '')}"></label>
    <h2>Cómo se gana</h2>
    <div class="ops">${Object.entries(R.MODOS).map(([k, t]) => opcion('modo', k, t, n.modo === k)).join('')}</div>
    <p class="nota">${NOTA_MODO[n.modo]}</p>
    ${n.modo === 'puntos' ? `<div class="ops">${[30, 45, 60].map(v => opcion('limite', v, v + ' rondas', n.limite === v)).join('')}</div>` : ''}
    <h2>Mapa</h2>
    <div class="ops">${Object.entries(R.MAPAS).map(([k, t]) => opcion('mapa', k, t, n.mapa === k)).join('')}</div>
    <p class="nota">${NOTA_MAPA[n.mapa]}</p>
    <div class="ops">${opcion('tam', -1, 'Pequeño', n.tam === -1)}${opcion('tam', 0, 'Normal', n.tam === 0)}${opcion('tam', 1, 'Grande', n.tam === 1)}</div>
    <h2>Tu tribu</h2>${tribus(n.tribu)}
    <button type="button" class="bt pri grande" data-do="crear">Crear partida</button></div>`);
}

function pintarSala() {
  const d = P.sala, mia = d.plazas.find(j => j.u === yo.id), jefe = P.creador === yo.id || yo.admin;
  document.title = 'Kofutopia';
  pon(pant, cabecera(P.nombre, `/${J}`) + `<div class="cuerpo">
    <p class="nota">${como(d)}. Mapa ${R.MAPAS[d.mapa || 'continente'].toLowerCase()} ${['pequeño', 'normal', 'grande'][d.tam + 1]}. Pasa el enlace de esta página a quien quieras que entre.</p>
    <h2>Jugadores (${d.plazas.length} de 8)</h2>
    <ul class="plazas">${d.plazas.map((j, i) => `<li style="--c:${R.TRIBUS[j.tribu].color}"><i></i><b>${j.bot ? '🤖 ' : ''}${h(j.nombre)}</b><span>${R.TRIBUS[j.tribu].nombre}</span>${jefe && j.u !== P.creador ? `<button type="button" class="bt mini" data-quitar="${i}">Quitar</button>` : ''}</li>`).join('')}</ul>
    <h2>${mia ? 'Cambiar de tribu' : 'Elige tribu para entrar'}</h2>
    ${tribus(mia?.tribu, d.plazas.filter(j => j !== mia).map(j => j.tribu))}
    <div class="fila">
      ${jefe ? `<button type="button" class="bt" data-sala="bot" ${d.plazas.length >= 8 ? 'disabled' : ''}>Añadir máquina</button><button type="button" class="bt pri" data-sala="empezar" ${d.plazas.length < 2 ? 'disabled' : ''}>Empezar</button>` : ''}
      ${mia && P.creador !== yo.id ? '<button type="button" class="bt" data-sala="salir">Salirme</button>' : ''}
      ${jefe ? '<button type="button" class="bt peligro" data-do="borrar">Borrar partida</button>' : ''}
    </div>
    ${jefe ? '' : '<p class="nota">La partida empieza cuando quiera quien la creó.</p>'}</div>`);
}

/** Pinta la muestra en 3D de cada tribu en los selectores (si el aparato puede). */
function retratos() { for (const c of $$('canvas[data-retrato]')) { if (T3) T3.retrato(c, c.dataset.retrato).catch(() => { c.hidden = true; }); else c.hidden = true; } }
new MutationObserver(() => { if ($('canvas[data-retrato]:not([data-ok])')) { $$('canvas[data-retrato]').forEach(c => c.dataset.ok = 1); retratos(); } }).observe(pant, { childList: true, subtree: true });

/* ---------- avisos de turno en el móvil ---------- */
const puedeAvisos = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const miSW = async () => {
  const r = await navigator.serviceWorker.register(`/${J}/sw.js`, { scope: `/${J}/` });
  if (!r.active) await new Promise(ok => { const w = r.installing || r.waiting; w.addEventListener('statechange', () => w.state === 'activated' && ok()); });
  return r;
};
async function campana() {
  const el = $('#campana'); if (!el) return;
  if (!puedeAvisos) return pon(el, `<p class="nota">🔔 Para que el móvil te avise cuando te toque: en iPhone, pulsa Compartir → «Añadir a pantalla de inicio» y abre el Trastero desde ese icono. En Android, usa Chrome.</p>`);
  let sus = null;
  try { const r = await navigator.serviceWorker.getRegistration(`/${J}/`); sus = r && await r.pushManager.getSubscription(); } catch { /* sin permiso todavía */ }
  pon(el, sus && Notification.permission === 'granted'
    ? `<p class="nota">🔔 Este aparato te avisa cuando te toca. <button type="button" class="enlace" data-do="sinAvisos">Quitar avisos</button></p>`
    : `<button type="button" class="bt ancho" data-do="conAvisos">🔔 Avisarme en este aparato cuando me toque</button>`);
}
const acciones = {
  async conAvisos() {
    if (await Notification.requestPermission() !== 'granted') return aviso('Has bloqueado los avisos. Se cambian en los ajustes del navegador.', true);
    const { clave } = await leer(`/${J}/aviso/clave`), r = await miSW();
    const sus = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(clave.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)) });
    await enviar(`/${J}/aviso/alta`, { extremo: sus.endpoint });
    aviso('Hecho: te avisaré cuando te toque.'); campana();
  },
  async sinAvisos() {
    const r = await navigator.serviceWorker.getRegistration(`/${J}/`), sus = r && await r.pushManager.getSubscription();
    if (sus) { await enviar(`/${J}/aviso/baja`, { extremo: sus.endpoint }); await sus.unsubscribe(); }
    $('#campana')._html = null; campana();
  },
  async crear() {
    if (!nuevaP.tribu) return aviso('Elige una tribu.', true);
    const { id } = await enviar(`/${J}/partidas`, { ...nuevaP, nombre: $('#n-nombre').value });
    nuevaP.tribu = null; navegar(`/${J}/partida/${id}`);
  },
  async borrar() {
    if (!await confirmar('Borrar partida', 'Se pierde para todos y no se puede recuperar.', 'Borrar')) return;
    await enviar(`/${J}/partida/${P.id}/borrar`); abierto?.d.close(); navegar(`/${J}`);
  },
  ayuda() {
    dialogo('Cómo se juega', `<div class="texto">
      <p><b>Tu turno.</b> Mueve tus tropas, gasta tus recursos y pulsa «Terminar turno». Los demás juegan cuando pueden; si activas los avisos, el móvil te dice cuándo te toca.</p>
      <p><b>Recursos.</b> 🍖 comida, 🪵 madera, 🪨 piedra y 🪙 oro. Entran al empezar tu turno: algo dan las ciudades y el resto, los edificios que pongas en tu territorio. Toca los recursos de arriba para ver el detalle, cambiarlos o regalarlos.</p>
      <p><b>Edificios.</b> Toca una casilla de tu territorio: huertos, granjas, cotos y pesquerías dan comida; aserraderos, madera; canteras, piedra; minas, puertos y mercados, oro. Las torres disparan solas. Lo que pisa un rival no produce, y además puede saquearlo.</p>
      <p><b>Aldeanos.</b> No luchan: trabajan. Déjalos en un bosque (madera), un monte (piedra), mineral (oro) o fruta, caza y cultivo (comida) y cada turno traen 2. Dentro de uno de tus edificios, lo hacen rendir el doble. También montan campamentos en tierra libre pegada a tu territorio para ganar sitio donde construir.</p>
      <p><b>Ciudades.</b> Los colonos (desde la edad de Villa) fundan ciudades nuevas. Amplíalas con comida: cada nivel da más oro, más tropas y una mejora a elegir. Para quedarte con una aldea o una ciudad ajena, entra con una tropa y, en tu turno siguiente, pulsa «Tomar». Quien se queda sin ciudades, cae.</p>
      <p><b>Técnicas y edades.</b> Las técnicas abren edificios y tropas. Con dos de tu edad puedes pasar a la siguiente (Aldea, Villa, Reino, Imperio), que abre técnicas mejores.</p>
      <p><b>Tropas.</b> Toca una tropa y luego un punto blanco para moverla o un aro rojo para atacar (verás el daño antes). Lanceros ganan a caballería, caballería a arqueros y catapultas, arqueros a infantería. Quien no hace nada en su turno se cura. Con tres bajas, una tropa se hace veterana.</p>
      <p><b>Terreno.</b> El bosque y el monte frenan. Al monte solo se sube con Escalada. Para cruzar el agua hace falta un puerto. Las ruinas y las reliquias dan premios.</p>
      <p><b>Mapa.</b> Arrastra para moverte y pellizca para acercar o alejar.</p></div>`);
  },
  tecnicas() { hoja('Técnicas y edades', htmlTecnicas); },
  gente() { hoja('Jugadores', htmlGente); },
  recursos() { if (s?.yo >= 0) hoja('Recursos', htmlRecursos); },
  cronica() { hoja('Crónica', () => `<ul class="cronica">${[...s.registro].reverse().map(e => `<li><i style="background:${col(e.j)}"></i>${h(e.txt)} <small>ronda ${e.r}</small></li>`).join('') || '<li>Todavía no ha pasado nada que hayas visto.</li>'}</ul>`); },
  siguiente() {
    const v = conAlgo(); if (!v.length) return;
    const u = v[(v.findIndex(q => q.id === selU) + 1) % v.length];
    elegir(u.x, u.y, true); centrar(u.x, u.y);
  },
  async fin() {
    if (!miTurno()) return;
    if (s.ciudades.some(c => c.dueno === s.yo && c.elegir) && !await confirmar('Terminar turno', 'Tienes una ciudad con una mejora por elegir.', 'Terminar igualmente')) return;
    accion({ t: 'fin' });
  },
  async dejar() {
    if (!await confirmar('Dejar la partida', 'Tu tribu la llevará la máquina y ya no podrás volver.', 'Dejarla')) return;
    await enviar(`/${J}/partida/${P.id}/dejar`); abierto?.d.close(); navegar(`/${J}`);
  }
};

/* ---------- diálogos que se repintan cuando cambia la partida ---------- */
function hoja(titulo, pinta) {
  abierto?.d.close();
  const d = dialogo(titulo, `<div class="hoja">${pinta()}</div>`);
  abierto = { d, pinta }; d.addEventListener('close', () => { if (abierto?.d === d) abierto = null; });
}
function htmlTecnicas() {
  if (s.yo < 0) return '<p>Solo mirando: no llevas ninguna tribu.</p>';
  const p = yoJ(), mio = miTurno(), falta = R.faltaEdad(s, s.yo), pe = R.precioEdad(s, s.yo);
  const fila = t => {
    const T = R.TECS[t], mia = p.tecs.includes(t), abre = T.edad <= p.edad && (!T.de || p.tecs.includes(T.de)), pr = R.precio(s, s.yo, t);
    return `<li class="tec${mia ? ' mia' : ''}"><div><b>${T.n}</b><span>${T.da}${T.de && !mia ? ` · pide ${R.TECS[T.de].n}` : ''}</span></div>${mia ? '<em>✓</em>' : abre ? `<button type="button" class="bt mini pri" data-a='${JSON.stringify({ t: 'tecnica', tec: t })}' ${mio && R.llega(p, pr) ? '' : 'disabled'}>${cuesta(pr)}</button>` : `<em>🔒 ${cuesta(pr)}</em>`}</li>`;
  };
  return `<div class="edad"><div><b>Edad: ${R.EDADES[p.edad].n}</b><span>${p.edad >= 4 ? 'La última.' : falta || `Puedes pasar a ${R.EDADES[p.edad + 1].n}.`}</span></div>${pe ? `<button type="button" class="bt mini pri" data-a='{"t":"edad"}' ${mio && !falta && R.llega(p, pe) ? '' : 'disabled'}>${R.EDADES[p.edad + 1].n} · ${cuesta(pe)}</button>` : ''}</div>
    <p class="nota">Las técnicas cuestan más cuantas más ciudades tengas.</p>
    ${[1, 2, 3, 4].map(e => `<h3 class="${e > p.edad ? 'lejos' : ''}">${R.EDADES[e].n}</h3><ul class="tecs">${Object.keys(R.TECS).filter(t => R.TECS[t].edad === e).map(fila).join('')}</ul>`).join('')}`;
}
function htmlGente() {
  const orden = [...s.jugadores.keys()].sort((a, b) => s.jugadores[b].vivo - s.jugadores[a].vivo || s.jugadores[b].puntos - s.jugadores[a].puntos), jefe = P.creador === yo.id || yo.admin;
  return `<ol class="gente">${orden.map(i => { const j = s.jugadores[i]; return `<li class="${j.vivo ? '' : 'caido'}" style="--c:${R.TRIBUS[j.tribu].color}"><i></i><div><b>${j.bot ? '🤖 ' : ''}${h(j.nombre)}${i === s.turno && !s.fin ? ' ⏳' : ''}</b><span>${R.TRIBUS[j.tribu].nombre} · ${R.EDADES[j.edad].n} · ${cuantas(j.ciudades, 'ciudad', 'ciudades')}${j.reliq ? ' · ' + cuantas(j.reliq, 'reliquia', 'reliquias') : ''}${s.modo === 'maravilla' && j.mar ? ` · Maravilla ${j.mar}/5` : ''}${j.vivo ? '' : ' · ha caído'}</span></div><em>${j.puntos}</em>${jefe && !j.bot && j.u !== yo.id && !s.fin ? `<button type="button" class="bt mini" data-relevar="${i}">Relevar</button>` : ''}</li>`; }).join('')}</ol>
    <p class="nota">${s.fin ? 'Partida terminada.' : `Ronda ${s.ronda}${s.modo === 'puntos' ? ' de ' + s.limite : ''}. ${como(s)}.`}${jefe && !s.fin ? ' «Relevar» pasa a la máquina la tribu de quien no aparece.' : ''}</p>
    <div class="fila"><button type="button" class="bt" data-do="cronica">Crónica</button><button type="button" class="bt" data-do="ayuda">Cómo se juega</button>${s.yo >= 0 && !s.fin ? '<button type="button" class="bt peligro" data-do="dejar">Dejar la partida</button>' : ''}${jefe ? '<button type="button" class="bt peligro" data-do="borrar">Borrar</button>' : ''}</div>`;
}
const trato = { de: 'c', a: 'o', quien: null, que: 'o' };
function htmlRecursos() {
  const p = yoJ(), mio = miTurno(), n = R.cambio(s, s.yo), otros = s.jugadores.map((j, i) => [j, i]).filter(([j, i]) => i !== s.yo && j.vivo);
  if (trato.quien == null || !otros.some(([, i]) => i === trato.quien)) trato.quien = otros[0]?.[1];
  const elige = (grupo, act) => `<div class="ops chicas">${Object.entries(R.RECURSOS).map(([k, r]) => `<button type="button" class="op${act === k ? ' si' : ''}" data-trato="${grupo}" data-valor="${k}">${r.e}</button>`).join('')}</div>`;
  return `<ul class="recs">${Object.entries(R.RECURSOS).map(([k, r]) => `<li><span>${r.e}</span><b>${p.rec[k]}</b><em>+${p.renta[k]} por turno</em><small>${r.n}</small></li>`).join('')}</ul>
    <h3>Cambiar</h3>${R.tieneMercado(s, s.yo) ? `<p class="nota">En tus mercados, ${n} de una cosa por 1 de otra.</p><div class="trato">${elige('de', trato.de)}<span>→</span>${elige('a', trato.a)}</div><button type="button" class="bt ancho" data-a='${JSON.stringify({ t: 'cambiar', de: trato.de, a: trato.a })}' ${mio && trato.de !== trato.a && p.rec[trato.de] >= n ? '' : 'disabled'}>Cambiar ${n}${R.RECURSOS[trato.de].e} por 1${R.RECURSOS[trato.a].e}</button>` : '<p class="nota">Hace falta un mercado (técnica Comercio).</p>'}
    <h3>Regalar</h3>${p.tecs.includes('comercio') && otros.length ? `<div class="ops">${otros.map(([j, i]) => `<button type="button" class="op${trato.quien === i ? ' si' : ''}" data-trato="quien" data-valor="${i}">${h(j.nombre)}</button>`).join('')}</div>${elige('que', trato.que)}<div class="fila">${[1, 5].map(c => `<button type="button" class="bt" data-a='${JSON.stringify({ t: 'regalo', a: trato.quien, que: trato.que, n: c })}' ${mio && p.rec[trato.que] >= c ? '' : 'disabled'}>Dar ${c}${R.RECURSOS[trato.que].e}</button>`).join('')}</div>` : '<p class="nota">Con la técnica Comercio puedes dar recursos a otros jugadores: para pagar favores, comprar la paz o ayudar a un aliado.</p>'}`;
}

/* ---------- la partida ---------- */
const conAlgo = () => miTurno() ? s.unidades.filter(u => u.j === s.yo && (R.alcanzables(s, u).size || R.objetivos(s, u).length || R.puedeTomar(s, u) || R.puedeFundar(s, u) || (!u.mov && !u.atq && R.cas(s, u.x, u.y).ru))) : [];

function poner(v, antes, deRepaso, vuelve) {
  const eraMio = antes ? antes.yo >= 0 && !antes.fin && antes.turno === antes.yo : null;
  s = v; P.v = v;
  if (antes) for (const u of antes.unidades) { // qué ha cambiado a la vista
    const d = s.unidades.find(o => o.id === u.id);
    if (!d) { if (s.mapa[u.y * s.n + u.x]) efectos.push({ x: u.x, y: u.y, txt: '☠', t: performance.now() }); }
    else if (d.vida < u.vida) efectos.push({ x: d.x, y: d.y, txt: '−' + (u.vida - d.vida), t: performance.now() });
    else if (d.vida > u.vida) efectos.push({ x: d.x, y: d.y, txt: '+' + (d.vida - u.vida), bien: 1, t: performance.now() });
  }
  if (selU != null) { const u = s.unidades.find(o => o.id === selU && o.j === s.yo); if (u && miTurno()) sel = { x: u.x, y: u.y }; else selU = null; }
  calcular(); barra(); ficha(); avisos(); pintar();
  if (abierto) $('.hoja', abierto.d).innerHTML = abierto.pinta();
  if (!deRepaso && miTurno() && (eraMio !== true || vuelve)) { const p = yoJ(), nuevas = antes ? s.registro.filter(e => e.j !== s.yo && !antes.registro.some(o => o.r === e.r && o.txt === e.txt)).slice(-2) : []; anunciar('¡Tu turno!', `Ronda ${s.ronda}${s.modo === 'puntos' ? ' de ' + s.limite : ''}${s.ronda === 1 ? '<br><small>Lleva a tus aldeanos a un bosque o a la fruta y mira abajo qué puedes hacer.</small>' : ''}${s.ronda > 1 ? ' · cobras ' + Object.entries(R.RECURSOS).filter(([k]) => p.renta[k]).map(([k, r]) => '+' + p.renta[k] + r.e).join(' ') : ''}${nuevas.map(e => '<br><small>' + h(e.txt) + '</small>').join('')}`, nuevas.length ? 2600 : 1700, 'mio'); }
  if (s.fin && finVisto !== P.id) { finVisto = P.id; hoja(s.fin.ganador === s.yo ? '¡Has ganado!' : `Gana ${s.jugadores[s.fin.ganador].nombre}`, htmlGente); }
}
/* ---------- que se note de quién es el turno ---------- */
const espera = ms => new Promise(ok => setTimeout(ok, ms));
let viendo = null, saltar = false;
async function anunciar(titulo, texto, ms = 1700, clase = '') {
  const el = $('#anuncio');
  el.className = 'anuncio ' + clase; el.innerHTML = `<b>${h(titulo)}</b>${texto ? `<span>${texto}</span>` : ''}`; el.hidden = false;
  void el.offsetWidth; el.classList.add('ver');
  await espera(ms); el.classList.remove('ver'); await espera(220); el.hidden = true;
}
/** Enseña deprisa lo que ha hecho cada máquina (lo que yo alcanzo a ver), con botón para saltarlo. */
async function repasar(pasos, antes) {
  saltar = false; let previo = antes;
  for (const p of pasos) {
    if (saltar) break;
    viendo = p.v.jugadores[p.j]; viendo.j = p.j;
    const cambia = p.v.unidades.find(u => u.j === p.j && !previo.unidades.some(o => o.id === u.id && o.x === u.x && o.y === u.y));
    poner(p.v, previo, true); previo = p.v;
    for (let i = 0; i < (cambia ? 11 : 5) && !saltar; i++) await espera(100);
  }
  viendo = null; s = previo;
}
acciones.saltar = () => { saltar = true; };
/** Lo que queda por hacer este turno, para que nadie se pierda: [{ txt, ir }] */
function porHacer() {
  if (!miTurno()) return [];
  const p = yoJ(), v = [], mias = s.unidades.filter(u => u.j === s.yo);
  if (s.ronda <= 2) v.push({ txt: '❓ Cómo se juega', ir: acciones.ayuda });
  const elegir1 = s.ciudades.find(c => c.dueno === s.yo && c.elegir);
  if (elegir1) v.push({ txt: `🎁 ${elegir1.nombre}: elige mejora`, ir: () => { selU = null; sel = { x: elegir1.x, y: elegir1.y }; calcular(); ficha(); centrar(elegir1.x, elegir1.y); } });
  const parados = mias.filter(u => u.tipo === 'aldeano' && !u.mar && !R.trabajo(s, u) && !(R.cas(s, u.x, u.y).e && R.cas(s, u.x, u.y).o === s.yo));
  if (parados.length) v.push({ txt: `🧑‍🌾 ${cuantas(parados.length, 'aldeano sin trabajo', 'aldeanos sin trabajo')}`, ir: () => { const u = parados[0]; elegir(u.x, u.y, true); centrar(u.x, u.y); } });
  const tropas = conAlgo().filter(u => u.tipo !== 'aldeano');
  if (tropas.length) v.push({ txt: `⚔️ ${cuantas(tropas.length, 'tropa por mover', 'tropas por mover')}`, ir: () => { const u = tropas[(tropas.findIndex(q => q.id === selU) + 1) % tropas.length]; elegir(u.x, u.y, true); centrar(u.x, u.y); } });
  const pe = R.precioEdad(s, s.yo);
  if (pe && !R.faltaEdad(s, s.yo) && R.llega(p, pe)) v.push({ txt: `🏛️ Puedes pasar a ${R.EDADES[p.edad + 1].n}`, ir: acciones.tecnicas });
  else if (Object.keys(R.TECS).some(t => !p.tecs.includes(t) && R.TECS[t].edad <= p.edad && (!R.TECS[t].de || p.tecs.includes(R.TECS[t].de)) && R.llega(p, R.precio(s, s.yo, t)))) v.push({ txt: '📜 Puedes aprender una técnica', ir: acciones.tecnicas });
  const crece = s.ciudades.find(c => c.dueno === s.yo && c.nivel < 8 && !c.elegir && R.llega(p, R.precioCrecer(c)));
  if (crece) v.push({ txt: `🏘️ ${crece.nombre} puede crecer`, ir: () => { selU = null; sel = { x: crece.x, y: crece.y }; calcular(); ficha(); centrar(crece.x, crece.y); } });
  const vacia = s.ciudades.find(c => c.dueno === s.yo && !R.unidadEn(s, c.x, c.y) && (R.tropas(s, c) < R.cupo(s, c) || R.civiles(s, c) < R.cupoCivil(c)) && p.rec.c >= 3);
  if (vacia) v.push({ txt: `🛠️ ${vacia.nombre} puede entrenar`, ir: () => { selU = null; sel = { x: vacia.x, y: vacia.y }; calcular(); ficha(); centrar(vacia.x, vacia.y); } });
  return v;
}
let tareas = [], activas = new Set();
function avisos() {
  const el = $('#avisos'); tareas = porHacer();
  el.hidden = !miTurno() || !!sel || !!viendo;
  if (!el.hidden) pon(el, tareas.length ? tareas.map((t, i) => `<button type="button" class="chip" data-tarea="${i}">${h(t.txt)}</button>`).join('') : '<span class="chip hecho">✓ Nada pendiente: puedes terminar el turno</span>');
}
function calcular() {
  const u = selU != null && s.unidades.find(o => o.id === selU);
  ir = u && miTurno() ? R.alcanzables(s, u) : new Map();
  blancos = u && miTurno() ? R.objetivos(s, u).map(o => ({ o, r: R.choque(s, u, o) })) : [];
  activas = new Set(viendo ? [] : conAlgo().map(q => q.id));
  marcas++;
}
function barra() {
  const p = s.yo >= 0 ? yoJ() : null;
  $('#b-nombre').textContent = P.nombre;
  $('#b-ronda').textContent = (s.fin ? 'Terminada' : `Ronda ${s.ronda}${s.modo === 'puntos' ? '/' + s.limite : ''}`) + (p ? ` · ⭐ ${p.puntos} · ${R.EDADES[p.edad].n}` : ' · 👁 mirando');
  pon($('#b-rec'), p ? Object.entries(R.RECURSOS).map(([k, r]) => `<span>${r.e}<b>${p.rec[k]}</b><small>+${p.renta[k]}</small></span>`).join('') : '');
  $('#b-rec').hidden = !p;
  const mio = miTurno() && !viendo, q = conAlgo().length, t = s.jugadores[s.turno];
  $('#fin').hidden = !mio; $('#sig').hidden = !mio || !q; $('#sig-t').textContent = `Siguiente (${q})`;
  $('#fin').classList.toggle('listo', mio && !q);
  if (viendo) { pon($('#cartel'), `Juega <b style="color:${col(viendo.j)}">${h(viendo.nombre)}</b> <button type="button" class="bt mini" data-do="saltar">Saltar ⏭</button>`); $('#cartel').hidden = false; return; }
  pon($('#cartel'), s.fin ? `Ha ganado <b>${h(s.jugadores[s.fin.ganador].nombre)}</b>` : mio ? '' : `Turno de <b style="color:${col(s.turno)}">${h(t.nombre)}</b>${s.yo >= 0 ? '. Te avisaré cuando te toque.' : ''}`);
  $('#cartel').hidden = !s.fin && mio;
  document.title = (mio ? '● Te toca · ' : '') + P.nombre + ' · Kofutopia';
}

const faltan = coste => { const p = yoJ(), f = Object.entries(coste).filter(([k, v]) => p.rec[k] < v).map(([k, v]) => (v - p.rec[k]) + R.RECURSOS[k].e).join(' '); return f ? `Te faltan ${f}` : ''; };
const boton = (a, txt, sub, des, cls = '') => `<button type="button" class="acc ${cls}" data-a='${h(JSON.stringify(a))}' ${des ? 'disabled' : ''}><b>${txt}</b>${sub ? `<span>${sub}</span>` : ''}</button>`;
function ficha() {
  avisos();
  const el = $('#ficha');
  if (!sel) { el.hidden = true; return; }
  const c = R.cas(s, sel.x, sel.y), mio = miTurno(), p = s.yo >= 0 ? yoJ() : null, llega = coste => !!p && R.llega(p, coste);
  if (!c) { el.hidden = false; pon(el, cierre() + '<h3>Sin explorar</h3><p>Acerca una tropa para ver qué hay.</p>'); return asomar(); }
  const u = R.unidadEn(s, sel.x, sel.y), ci = c.ci && R.ciudadEn(s, sel.x, sel.y);
  let t = cierre();
  if (s.yo >= 0 && !mio && !s.fin) t += '<p class="pista">⏳ No es tu turno: ahora solo puedes mirar.</p>';
  if (u && (selU === u.id || u.j !== s.yo)) {
    const U = R.UNIDADES[u.tipo], f = R.fuerza(s, u), suya = u.j === s.yo;
    t += `<h3><i class="punto" style="background:${col(u.j)}"></i>${U.e} ${U.n}${u.vet ? ' veterano' : ''}${u.mar ? ' (embarcado)' : ''} <small>de ${h(s.jugadores[u.j].nombre)}</small></h3>
      <p class="datos"><span>❤️ ${u.vida}/${R.tope(u)}</span><span>⚔️ ${f.atq}</span><span>🛡️ ${f.def}${R.amparo(s, u) > 1 ? '+' : ''}</span><span>👣 ${f.mov}</span><span>🎯 ${f.alc}</span></p>${U.nota ? `<p>${U.nota}</p>` : ''}`;
    if (u.tipo === 'aldeano') { const tr = R.trabajo(s, u), ob = c.e && c.o === u.j; t += `<p class="pista">${tr ? 'Trabajando aquí: +' + cuesta(tr) + ' por turno.' : ob ? `Trabaja en ${R.OBRAS[c.e].n.toLowerCase()}: rinde el doble.` : 'Aquí no saca nada: llévalo a un bosque, un monte, fruta, caza, cultivo o a uno de tus edificios.'}</p>`; }
    if (suya && mio) {
      const b = [], aqui = R.ciudadEn(s, u.x, u.y);
      if (aqui && aqui.dueno !== s.yo) b.push(boton({ t: 'tomar', u: u.id }, '🚩 Tomar', R.puedeTomar(s, u) ? 'Quedarte con ella' : 'El turno que viene', !R.puedeTomar(s, u), 'pri'));
      if (c.ru) b.push(boton({ t: 'ruina', u: u.id }, '🏺 Explorar ruinas', '', false, 'pri'));
      if (c.e && c.o != null && c.o !== s.yo) b.push(boton({ t: 'saquear', u: u.id }, '🔥 Saquear', 'Lo destruye y da 3🪙', !R.puedeSaquear(s, u), 'pri'));
      if (u.tipo === 'aldeano') b.push(boton({ t: 'acampar', u: u.id }, '⛺ Campamento', R.puedeAcampar(s, u) ? `${cuesta(R.OBRAS.campamento.coste)} · amplía tu territorio` : 'En tierra libre junto a tu territorio', !R.puedeAcampar(s, u) || !llega(R.OBRAS.campamento.coste)));
      if (U.funda) b.push(boton({ t: 'fundar', u: u.id }, '🏠 Fundar ciudad', R.puedeFundar(s, u) ? 'Aquí mismo' : u.atq ? 'El turno que viene' : 'Lejos de otras ciudades', !R.puedeFundar(s, u), 'pri'));
      if (f.cura) b.push(boton({ t: 'curar', u: u.id }, '✨ Curar', 'A los de al lado', !R.puedeCurar(s, u)));
      t += `<p class="pista">${ir.size || blancos.length ? 'Toca un punto blanco para mover' + (blancos.length ? ' o un aro rojo para atacar.' : '.') : (u.tipo === 'aldeano' && R.puedeAcampar(s, u) ? 'Ya se ha movido. Aún puede montar un campamento.' : u.tipo === 'aldeano' ? 'Ya se ha movido este turno. Trabajará donde está.' : 'No puede hacer más este turno.')}</p>${b.length ? `<div class="accs">${b.join('')}</div>` : ''}`;
    }
    if (suya) t += `<p class="enlaces">${ci || c.o === s.yo ? `<button type="button" class="enlace" data-do="alterna">Ver ${ci ? 'la ciudad' : 'la casilla'}</button>` : ''}${mio ? `<button type="button" class="enlace gris" data-disolver="${u.id}">Licenciar tropa</button>` : ''}</p>`;
  } else if (ci) {
    const mia = ci.dueno === s.yo;
    t += `<h3><i class="punto" style="background:${col(ci.dueno)}"></i>${ci.cap ? '★ ' : ''}${h(ci.nombre)} <small>${ci.dueno < 0 ? 'aldea sin dueño' : 'de ' + h(s.jugadores[ci.dueno].nombre)}</small></h3>`;
    if (ci.dueno < 0) t += '<p>Entra con una tropa y tómala en tu turno siguiente.</p>';
    else t += `<p class="datos"><span>Nivel ${ci.nivel}</span><span>🪙 +${ci.nivel + ci.cap + ci.gremios}</span><span>🍖 +${1 + ci.graneros}</span><span>🗡️ ${R.tropas(s, ci)}/${R.cupo(s, ci)}</span><span>🧑‍🌾 ${R.civiles(s, ci)}/${R.cupoCivil(ci)}</span>${ci.muralla ? '<span>🧱 Muralla</span>' : ''}</p>`;
    if (mia && ci.elegir) t += `<p class="pista">¡Ha crecido! Elige una mejora:</p><div class="accs">${R.mejoras(ci).map(m => boton({ t: 'mejora', c: ci.id, que: m }, R.MEJORAS[m].n, R.MEJORAS[m].da, !mio, 'pri')).join('')}</div>`;
    if (mia) {
      const sitio = R.salida(s, ci), lleno = R.tropas(s, ci) >= R.cupo(s, ci), llenoC = R.civiles(s, ci) >= R.cupoCivil(ci), pc = R.precioCrecer(ci);
      if (ci.nivel < 8) t += `<div class="accs">${boton({ t: 'crecer', c: ci.id }, `🏘️ Ampliar a nivel ${ci.nivel + 1}`, faltan(pc) || `${cuesta(pc)} · más oro, tropas y una mejora`, !mio || !llega(pc), 'pri ancha')}</div>`;
      t += `<p class="pista">${!sitio ? 'No hay sitio para nadie más: despeja la ciudad o sus alrededores.' : u ? 'Entrenar (saldrá en la casilla de al lado):' : lleno && llenoC ? 'No puede mantener más gente hasta que crezca.' : 'Entrenar:'}</p><div class="accs">${R.reclutables(s, s.yo).sort((m, n) => !!(m.falta || m.edad) - !!(n.falta || n.edad)).map(r => { const U = R.UNIDADES[r.tipo]; return boton({ t: 'entrenar', c: ci.id, tipo: r.tipo }, `${U.e} ${U.n}`, r.falta ? `🔒 Falta la técnica ${R.TECS[r.falta].n}` : r.edad ? `🔒 Edad de ${R.EDADES[r.edad].n}` : (mio && faltan(r.coste)) || `${cuesta(r.coste)} · ⚔️${U.atq} 🛡️${U.def} 👣${U.mov}`, !mio || !!r.falta || !!r.edad || !sitio || (U.civil ? llenoC : lleno) || !llega(r.coste)); }).join('')}</div>`;
    }
  } else {
    t += `<h3>${c.e ? R.OBRAS[c.e].e + ' ' + R.OBRAS[c.e].n + ' · ' : ''}${TERRENO[c.t]}${c.r ? ' con ' + RECURSO[c.r] : ''}${c.ru ? ' · ruinas' : ''}${c.rq ? ' · reliquia' : ''}${c.c ? ' · camino' : ''}</h3>`;
    if (c.e) t += `<p>${R.OBRAS[c.e].da}.${c.o != null && c.o !== s.yo ? ` De ${h(s.jugadores[c.o].nombre)}: se puede saquear.` : ''}</p>`;
    if (c.rq) t += '<p>Quien la recoja con una tropa gana 1🪙 cada turno.</p>';
    const o = s.yo >= 0 ? R.obras(s, s.yo, sel.x, sel.y).filter(q => !(q.falta && ['camino', 'torre', 'mercado', 'cuartel', 'molino', 'templo', 'maravilla'].includes(q.que))) : [];
    if (o.length) t += `<div class="accs">${o.map(q => { const O = R.OBRAS[q.que]; return boton({ t: 'obra', que: q.que, x: sel.x, y: sel.y }, `${O.e} ${O.n}`, q.falta ? `🔒 Falta la técnica ${R.TECS[q.falta].n}` : (mio && faltan(q.coste)) || `${cuesta(q.coste)} · ${O.da}`, !mio || !!q.falta || !llega(q.coste), 'pri'); }).join('')}</div>`;
    else if (!c.e) t += `<p>${c.o === s.yo ? 'Aquí no hay nada que hacer ahora.' : c.o != null ? `Territorio de ${h(s.jugadores[c.o].nombre)}.` : 'Fuera de tu territorio.'}</p>`;
  }
  el.hidden = false; pon(el, t); asomar();
}
/** Que la ficha no tape lo que se acaba de tocar. */
function asomar() {
  const E = escala(), al = lienzo.clientHeight, libre = al - $('#ficha').offsetHeight - 24, py = al / 2 + (sel.y + 1 - cam.y) * E.y;
  if (innerWidth < 760 && py > libre) { cam.y += (py - libre) / E.y; pintar(); }
  else if (innerWidth >= 760) { const tapa = $('#ficha').offsetWidth + 40 + E.x / 2, px = lienzo.clientWidth / 2 + (sel.x + .75 - cam.x) * E.x; if (px < tapa) { cam.x -= (tapa - px) / E.x; pintar(); } }
}
const cierre = () => '<button type="button" class="cerrar" data-do="soltar" aria-label="Cerrar">×</button>';
acciones.soltar = () => { sel = null; selU = null; calcular(); ficha(); pintar(); };
acciones.alterna = () => { selU = null; calcular(); ficha(); pintar(); };

function elegir(x, y, unidad) {
  const u = R.unidadEn(s, x, y), antes = sel && sel.x === x && sel.y === y;
  sel = { x, y };
  selU = u && u.j === s.yo && (unidad || !antes || selU == null) ? u.id : null;
  calcular(); ficha(); pintar();
}
function toque(x, y) {
  if (!R.dentro(s, x, y)) return acciones.soltar();
  if (selU != null && miTurno() && !ocupado) {
    if (ir.has(y * s.n + x)) return accion({ t: 'mover', u: selU, x, y });
    if (blancos.some(b => b.o.x === x && b.o.y === y)) return accion({ t: 'atacar', u: selU, x, y });
  }
  elegir(x, y);
}
async function accion(a) {
  if (ocupado) return;
  ocupado = true;
  try {
    const antes = s; let r;
    try { r = await enviar(`/${J}/partida/${P.id}/accion`, { a }); } catch (e) { aviso(e.message, true); return; }
    const fin = a.t === 'fin';
    if (fin) { sel = null; selU = null; ficha(); if (!r.v.fin) await anunciar('Turno terminado', '', 600); }
    let previo = antes;
    if (r.pasos?.length) { await repasar(r.pasos, antes); previo = s; }
    poner(r.v, previo, false, fin);
  } catch (e) { console.error(e); aviso('Algo ha fallado al pintar. Recarga la página.', true); }
  finally { ocupado = false; if (pendiente) { pendiente = false; recargar(); } }
}
async function recargar() {
  if (ocupado) { pendiente = true; return; }
  const id = P.id;
  let r; try { r = await leer(`/${J}/partida/${id}`); } catch (e) { if (e.estado === 404 && P?.id === id) { aviso('La partida se ha borrado.', true); navegar(`/${J}`); } return; }
  if (!P || P.id !== id) return;
  if (r.estado === 'sala') { P = r; return pintarSala(); }
  const antes = P.v ? s : null; P = r;
  if (!antes) abrirJuego(); else poner(r.v, antes);
}
function abrirJuego() {
  ver('juego'); s = P.v; sel = null; selU = null; efectos.length = 0;
  const mia = s.ciudades.find(c => c.dueno === s.yo && c.cap) || s.ciudades.find(c => c.dueno === s.yo) || { x: s.n / 2, y: s.n / 2 };
  cam.z = T3 ? 1 : Math.min(1.25, Math.max(.6, lienzo.clientWidth / (7.5 * 64))); cam.x = mia.x + .5; cam.y = mia.y + .5;
  poner(s, null);
}

/* ---------- el mapa ---------- */
const lienzo = $('#lienzo');
const FUENTE = 'system-ui, "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
let pedido = false, g = null;
const escala = () => T3 ? T3.escala(cam) : { x: 64 * cam.z, y: 64 * cam.z };
function pintar() { if (!pedido) { pedido = true; requestAnimationFrame(dibujar); } }
const semilla = (x, y) => (Math.imul(x + 11, 73856093) ^ Math.imul(y + 7, 19349663)) >>> 0;
function centrar(x, y) { cam.x = x + .5; cam.y = y + .5; pintar(); }

function dibujar() {
  pedido = false;
  if (!s || juego.hidden) return;
  cam.x = Math.min(s.n, Math.max(0, cam.x)); cam.y = Math.min(s.n, Math.max(0, cam.y));
  if (T3) return T3.pinta({ id: P.id, s, cam, sel, ir, blancos, efectos, miTurno: miTurno(), marcas, activas });
  plano();
}
/** El mapa en plano, para aparatos sin 3D. */
function plano() {
  g ??= lienzo.getContext('2d');
  const k = devicePixelRatio || 1, w = lienzo.clientWidth, al = lienzo.clientHeight, T = 64 * cam.z, n = s.n;
  if (lienzo.width !== Math.round(w * k) || lienzo.height !== Math.round(al * k)) { lienzo.width = Math.round(w * k); lienzo.height = Math.round(al * k); }
  const ox = w / 2 - cam.x * T, oy = al / 2 - cam.y * T, des = y => (y & 1) * T / 2;
  g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = '#2b1d14'; g.fillRect(0, 0, w, al);
  const x0 = Math.max(0, Math.floor(-ox / T)), x1 = Math.min(n - 1, Math.floor((w - ox) / T)), y0 = Math.max(0, Math.floor(-oy / T)), y1 = Math.min(n - 1, Math.floor((al - oy) / T));
  const emo = (e, cx, cy, tam) => { g.font = `${tam}px ${FUENTE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(e, cx, cy); };
  const tri = (ax, ay, bx, by, cx, cy, color) => { g.fillStyle = color; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(cx, cy); g.fill(); };
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = s.mapa[y * n + x], px = ox + x * T + des(y), py = oy + y * T, r = semilla(x, y);
    if (!c) { g.fillStyle = (x + y) % 2 ? '#2c3945' : '#313f4c'; g.fillRect(px, py, T + .5, T + .5); continue; }
    g.fillStyle = { l: ['#b9cf7a', '#b2c972', '#c0d583'], b: ['#93bb6c', '#8cb565', '#9ac173'], m: ['#cbbea2', '#c2b598', '#d2c6ab'], a: ['#86cde0', '#7fc8dc', '#8dd2e4'], p: ['#559fc6', '#4f99c0', '#5ba5cb'] }[c.t][r % 3];
    g.fillRect(px, py, T + .5, T + .5);
    if (c.t === 'b') for (let i = 0; i < 3; i++) { const tx = px + T * [.26, .7, .46][i], ty = py + T * [.5, .46, .82][i], a = T * .17; tri(tx, ty - a * 1.9, tx - a, ty, tx + a, ty, i === 2 ? '#2f7a45' : '#3a8a50'); }
    else if (c.t === 'm') { tri(px + T * .34, py + T * .22, px + T * .06, py + T * .8, px + T * .62, py + T * .8, '#8c8273'); tri(px + T * .66, py + T * .36, px + T * .4, py + T * .84, px + T * .94, py + T * .84, '#7a7163'); }
    g.strokeStyle = 'rgba(0,0,0,.1)'; g.lineWidth = 1; g.strokeRect(px + .5, py + .5, T, T);
    if (c.o != null) { g.fillStyle = col(c.o); g.globalAlpha = .2; g.fillRect(px, py, T, T); g.globalAlpha = 1; }
    const cx = px + T / 2, cy = py + T / 2;
    if (c.c) { g.fillStyle = '#a07a4a'; g.fillRect(px + T * .1, cy - T * .06, T * .8, T * .12); }
    if (c.ru) emo('🏺', cx, cy, T * .42);
    if (c.rq) emo('✨', cx, cy, T * .42);
    if (c.e) { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(cx, cy, T * .3, 0, 7); g.fill(); emo(R.OBRAS[c.e].e, cx, cy + T * .02, T * .36); }
    else if (c.r) emo(EMO[c.r], cx + T * .2, cy + T * .2, T * .3);
  }
  for (const c of s.ciudades) {
    const px = ox + c.x * T + des(c.y), py = oy + c.y * T;
    emo(c.muralla ? '🏰' : '🏘️', px + T / 2, py + T * .45, T * .6);
    const txt = (c.cap ? '★ ' : '') + c.nombre + (c.dueno >= 0 ? ' ' + c.nivel : ''); g.font = `600 ${Math.max(10, T * .18)}px ${FUENTE}`;
    const tw = g.measureText(txt).width + T * .16, ty = py + T * .9;
    g.fillStyle = col(c.dueno); g.beginPath(); g.roundRect(px + T / 2 - tw / 2, ty - T * .13, tw, T * .26, T * .13); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, px + T / 2, ty + 1);
  }
  for (const p of ir.values()) { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(ox + (p.x + .5) * T + des(p.y), oy + (p.y + .5) * T, T * .13, 0, 7); g.fill(); }
  for (const u of s.unidades) {
    const U = R.UNIDADES[u.tipo], cx = ox + (u.x + .5) * T + des(u.y), cy = oy + (u.y + .5) * T, r = T * .3;
    g.fillStyle = col(u.j); g.strokeStyle = u.id === selU ? '#ffd166' : '#fff'; g.lineWidth = Math.max(2, T * .05);
    g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.stroke(); emo(u.mar ? '⛵' : U.e, cx, cy + 1, r * 1.15);
    g.font = `700 ${Math.max(9, T * .17)}px ${FUENTE}`; g.fillStyle = 'rgba(16,22,34,.9)'; g.beginPath(); g.roundRect(cx + r * .35, cy + r * .35, T * .3, T * .22, T * .08); g.fill();
    g.fillStyle = '#fff'; g.fillText(u.vida, cx + r * .35 + T * .15, cy + r * .35 + T * .12);
  }
  for (const { o, r } of blancos) {
    const cx = ox + (o.x + .5) * T + des(o.y), cy = oy + (o.y + .5) * T;
    g.strokeStyle = '#ff4d4d'; g.lineWidth = Math.max(3, T * .07); g.beginPath(); g.arc(cx, cy, T * .4, 0, 7); g.stroke();
    g.font = `700 ${Math.max(11, T * .2)}px ${FUENTE}`; g.fillStyle = '#c4332b'; g.fillText(r.mata ? '☠' : '−' + r.dano, cx, cy - T * .55);
  }
  if (sel) { g.strokeStyle = '#ffd166'; g.lineWidth = 3; g.strokeRect(ox + sel.x * T + des(sel.y) + 2, oy + sel.y * T + 2, T - 4, T - 4); }
  efectos.length = 0;
}

/* arrastrar, pellizcar y tocar */
const dedos = new Map(); let gesto = null;
const casillaEn = e => { if (T3) return T3.casilla(e.clientX, e.clientY); const b = lienzo.getBoundingClientRect(), T = 64 * cam.z, y = Math.floor(cam.y + (e.clientY - b.top - b.height / 2) / T); return [Math.floor(cam.x + (e.clientX - b.left - b.width / 2) / T - (y & 1) / 2), y]; };
lienzo.addEventListener('pointerdown', e => {
  lienzo.setPointerCapture(e.pointerId); dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const v = [...dedos.values()];
  gesto = v.length === 1 ? { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, movido: false } : { dos: Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y), z: cam.z, movido: true };
});
lienzo.addEventListener('pointermove', e => {
  if (!dedos.has(e.pointerId) || !gesto) return;
  dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const v = [...dedos.values()];
  if (v.length >= 2 && gesto.dos) acercar(Math.min(2.2, Math.max(.35, gesto.z * Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y) / gesto.dos)), (v[0].x + v[1].x) / 2, (v[0].y + v[1].y) / 2);
  else if (v.length === 1 && !gesto.dos) {
    const dx = e.clientX - gesto.x, dy = e.clientY - gesto.y;
    if (Math.hypot(dx, dy) > 8) gesto.movido = true;
    if (gesto.movido) { const E = escala(); cam.x = gesto.cx - dx / E.x; cam.y = gesto.cy - dy / E.y; }
  }
  pintar();
});
const suelta = e => {
  if (!dedos.has(e.pointerId)) return;
  dedos.delete(e.pointerId);
  if (!dedos.size) { if (gesto && !gesto.movido && e.type === 'pointerup') toque(...casillaEn(e)); gesto = null; }
  else if (gesto) { const q = [...dedos.values()][0]; gesto = { dos: 0, movido: true, x: q.x, y: q.y, cx: cam.x, cy: cam.y }; } // queda un dedo tras pellizcar: no cuenta como toque
};
lienzo.addEventListener('pointerup', suelta); lienzo.addEventListener('pointercancel', suelta);
/** Cambia el zoom dejando quieto lo que hay bajo ese punto de la pantalla. */
function acercar(z, px, py) {
  const b = lienzo.getBoundingClientRect(), dx = px - b.left - b.width / 2, dy = py - b.top - b.height / 2, A = escala();
  cam.z = z; const B = escala();
  cam.x += dx / A.x - dx / B.x; cam.y += dy / A.y - dy / B.y;
}
lienzo.addEventListener('wheel', e => { e.preventDefault(); acercar(Math.min(2.2, Math.max(.35, cam.z * (e.deltaY < 0 ? 1.12 : .89))), e.clientX, e.clientY); pintar(); }, { passive: false });
for (const g of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(g, e => e.preventDefault()); // que iOS no amplíe la página entera
addEventListener('resize', pintar);

/* ---------- pulsaciones ---------- */
document.addEventListener('click', async e => {
  const q = sel => e.target.closest(sel);
  let b;
  if ((b = q('[data-ir]'))) { e.preventDefault(); abierto?.d.close(); return navegar(b.dataset.ir); }
  if ((b = q('[data-a]'))) return accion(JSON.parse(b.dataset.a));
  if ((b = q('[data-do]'))) return conBoton(b, () => acciones[b.dataset.do]());
  if ((b = q('[data-tarea]'))) return tareas[+b.dataset.tarea]?.ir();
  if ((b = q('[data-trato]'))) { trato[b.dataset.trato] = b.dataset.trato === 'quien' ? +b.dataset.valor : b.dataset.valor; if (abierto) $('.hoja', abierto.d).innerHTML = abierto.pinta(); return; }
  if ((b = q('[data-disolver]'))) { if (await confirmar('Licenciar tropa', 'Desaparece para siempre y no devuelve nada.', 'Licenciar')) accion({ t: 'disolver', u: +b.dataset.disolver }); return; }
  if ((b = q('[data-op]'))) { nuevaP[b.dataset.op] = isNaN(+b.dataset.valor) ? b.dataset.valor : +b.dataset.valor; if (nuevaP.modo !== 'puntos') nuevaP.limite = 0; else if (![30, 45, 60].includes(nuevaP.limite)) nuevaP.limite = 45; return pintarNueva(); }
  if ((b = q('[data-tribu]'))) {
    if (!P) { nuevaP.tribu = b.dataset.tribu; return pintarNueva(); }
    return conBoton(b, async () => { await enviar(`/${J}/partida/${P.id}/unirse`, { tribu: b.dataset.tribu }); await recargar(); });
  }
  if ((b = q('[data-sala]'))) return conBoton(b, async () => { await enviar(`/${J}/partida/${P.id}/${b.dataset.sala}`); await recargar(); });
  if ((b = q('[data-quitar]'))) return conBoton(b, async () => { await enviar(`/${J}/partida/${P.id}/quitar`, { i: +b.dataset.quitar }); await recargar(); });
  if ((b = q('[data-relevar]'))) { if (await confirmar('Relevar', 'Su tribu la llevará la máquina y esa persona ya no podrá volver a esta partida.', 'Relevar')) conBoton(b, () => enviar(`/${J}/partida/${P.id}/relevar`, { j: +b.dataset.relevar })); }
});

/* ---------- direcciones ---------- */
async function mostrar() {
  const m = location.pathname.match(/^\/kofutopia(?:\/(nueva)|\/partida\/(\d+))?\/?$/);
  P = null; s = null; abierto?.d.close();
  try {
    if (m?.[2]) {
      P = await leer(`/${J}/partida/${m[2]}`);
      if (P.estado === 'sala') { ver('sala'); pant._html = null; pintarSala(); } else abrirJuego();
    } else if (m?.[1]) { ver('nueva'); pintarNueva(); }
    else { ver('lista'); await pintarLista(); }
  } catch (e) { ver('lista'); pon(pant, cabecera('Kofutopia', `/${J}`) + `<div class="cuerpo"><p class="vacio">${h(e.message)}</p></div>`); }
}
function navegar(a) { if (a !== location.pathname) history.pushState(null, '', a); mostrar(); }
addEventListener('popstate', mostrar);

(async () => {
  yo = (await leer('/yo')).yo;
  if (!yo) return location.replace('/entrar?a=' + encodeURIComponent(location.pathname));
  R = await import(`/${J}/reglas.js?v=${VER}`);
  try { T3 = (await import(`/${J}/tablero.js?v=${VER}`)).crearTablero(lienzo, R); } catch (e) { console.warn('Sin tablero 3D:', e.message); }
  await mostrar();
  let reloj;
  new EventSource(`/api/${J}/eventos`).onmessage = e => {
    const d = JSON.parse(e.data);
    clearTimeout(reloj);
    reloj = setTimeout(() => { if (P && P.id === d.p) recargar(); else if (!P && document.body.dataset.pant === 'lista') pintarLista(); }, 150);
  };
  navigator.serviceWorker?.addEventListener('message', e => { if (e.data?.ir) navegar(e.data.ir); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (P) recargar(); else if (document.body.dataset.pant === 'lista') pintarLista(); } });
})();
