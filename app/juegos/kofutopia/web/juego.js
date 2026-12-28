/* Kofutopia: la pantalla. Las reglas (reglas.js) son las mismas que usa el servidor;
   aquí solo se enseña qué se puede hacer y se le pide al servidor que lo haga. */
'use strict';
let yo = null; // comun.js lo usa
const J = 'kofutopia', VER = document.currentScript.dataset.v;
let R = null;            // las reglas
let P = null, s = null;  // la partida abierta y lo que veo de ella
let sel = null, selU = null, ir = new Map(), blancos = [], ocupado = false, pendiente = false, abierto = null, finVisto = null;
const cam = { x: 5, y: 5, z: 1 }, efectos = [];

const EMO = { fruta: '🍎', cultivo: '🌾', caza: '🦌', mineral: '💎', pesca: '🐟', granja: '🚜', mina: '⛏️', aserradero: '🪓', puerto: '⚓', molino: '🥖', fragua: '🔥', templo: '🏛️' };
const TERRENO = { l: 'Llano', b: 'Bosque', m: 'Monte', a: 'Agua', p: 'Mar abierto' };
const RECURSO = { fruta: 'fruta', cultivo: 'tierra de cultivo', caza: 'caza', mineral: 'mineral', pesca: 'pesca' };
const col = j => j >= 0 ? R.TRIBUS[s.jugadores[j].tribu].color : '#8a8f98';
const miTurno = () => s && s.yo >= 0 && !s.fin && s.turno === s.yo;
const yoJ = () => s.jugadores[s.yo];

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
    <span class="estado">${p.estado === 'sala' ? 'Esperando jugadores' : p.estado === 'fin' ? `Ganó ${h(p.ganador)}` : p.toca ? '¡Te toca!' : `Ronda ${p.ronda}${p.modo === 'puntos' ? ' de ' + p.limite : ''} · turno de ${h(p.turnoDe)}`}</span>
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

const nuevaP = { modo: 'puntos', limite: 30, tam: 0, tribu: null };
const tribus = (elegida, cogidas = []) => `<div class="tribus">${Object.entries(R.TRIBUS).map(([id, t]) => `<button type="button" class="tribu${elegida === id ? ' si' : ''}" style="--c:${t.color}" data-tribu="${id}" ${cogidas.includes(id) ? 'disabled' : ''}><b>${t.nombre}</b><span>${t.lema}</span></button>`).join('')}</div>`;
const opcion = (grupo, valor, texto, act) => `<button type="button" class="op${act ? ' si' : ''}" data-op="${grupo}" data-valor="${valor}">${texto}</button>`;
function pintarNueva() {
  const n = nuevaP;
  pon(pant, cabecera('Nueva partida', `/${J}`) + `<div class="cuerpo">
    <label class="campo">Nombre<input id="n-nombre" maxlength="40" placeholder="Partida de ${h(yo.nombre)}" value="${h($('#n-nombre')?.value || '')}"></label>
    <h2>Cómo se gana</h2>
    <div class="ops">${opcion('modo', 'puntos', 'Por puntos', n.modo === 'puntos')}${opcion('modo', 'conquista', 'Conquista', n.modo === 'conquista')}</div>
    <p class="nota">${n.modo === 'puntos' ? 'Gana quien tenga más puntos al acabar las rondas.' : 'Gana quien quede en pie. Si nadie cae en 60 rondas, deciden los puntos.'}</p>
    ${n.modo === 'puntos' ? `<div class="ops">${[20, 30, 40].map(v => opcion('limite', v, v + ' rondas', n.limite === v)).join('')}</div>` : ''}
    <h2>Mapa</h2>
    <div class="ops">${opcion('tam', -1, 'Pequeño', n.tam === -1)}${opcion('tam', 0, 'Normal', n.tam === 0)}${opcion('tam', 1, 'Grande', n.tam === 1)}</div>
    <h2>Tu tribu</h2>${tribus(n.tribu)}
    <button type="button" class="bt pri grande" data-do="crear">Crear partida</button></div>`);
}

function pintarSala() {
  const d = P.sala, mia = d.plazas.find(j => j.u === yo.id), jefe = P.creador === yo.id || yo.admin;
  document.title = 'Kofutopia';
  pon(pant, cabecera(P.nombre, `/${J}`) + `<div class="cuerpo">
    <p class="nota">${d.modo === 'puntos' ? `Por puntos, ${d.limite} rondas.` : 'Conquista.'} Mapa ${['pequeño', 'normal', 'grande'][d.tam + 1]}. Pasa el enlace de esta página a quien quieras que entre.</p>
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
      <p><b>Tu turno.</b> Mueve tus tropas, gasta el oro y pulsa «Terminar turno». Los demás juegan cuando pueden; si activas los avisos, el móvil te dice cuándo te toca.</p>
      <p><b>Oro.</b> Cada ciudad da oro al empezar tu turno: tanto como su nivel, uno más si es capital y uno más por mercado.</p>
      <p><b>Crecer.</b> Toca una casilla de tu territorio para recoger fruta, cazar, poner granjas, minas… Cada cosa da habitantes; al llenarse, la ciudad sube de nivel y eliges una mejora.</p>
      <p><b>Técnicas.</b> Abren recursos, tropas y edificios nuevos. Cuestan más cuantas más ciudades tengas.</p>
      <p><b>Tropas.</b> Toca una ciudad tuya para entrenar. Toca una tropa y luego un punto blanco para moverla o un aro rojo para atacar (verás el daño antes). Quien no hace nada en su turno se cura.</p>
      <p><b>Ciudades y aldeas.</b> Para quedarte con una, entra con una tropa y, en tu turno siguiente, pulsa «Tomar». Quien se queda sin ciudades, cae.</p>
      <p><b>Terreno.</b> El bosque y el monte frenan. Al monte solo se sube con Escalada. Para cruzar el agua hace falta un puerto.</p>
      <p><b>Mapa.</b> Arrastra para moverte y pellizca para acercar o alejar.</p></div>`);
  },
  tecnicas() { hoja('Técnicas', htmlTecnicas); },
  gente() { hoja('Jugadores', htmlGente); },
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
  const d = dialogo(titulo, `<div class="hoja">${pinta()}</div>`);
  abierto = { d, pinta }; d.addEventListener('close', () => { if (abierto?.d === d) abierto = null; });
}
function htmlTecnicas() {
  if (s.yo < 0) return '<p>Solo mirando: no llevas ninguna tribu.</p>';
  const p = yoJ(), rama = (t, hondo) => {
    const T = R.TECS[t], mia = p.tecs.includes(t), abre = !T.de || p.tecs.includes(T.de), pr = R.precio(s, s.yo, t);
    return `<li class="tec${mia ? ' mia' : ''}" style="--h:${hondo}"><div><b>${T.n}</b><span>${T.da}</span></div>${mia ? '<em>✓</em>' : abre ? `<button type="button" class="bt mini pri" data-a='${JSON.stringify({ t: 'tecnica', tec: t })}' ${miTurno() && p.oro >= pr ? '' : 'disabled'}>${pr} 🪙</button>` : `<em>🔒 ${pr}</em>`}</li>` + Object.keys(R.TECS).filter(q => R.TECS[q].de === t).map(q => rama(q, hondo + 1)).join('');
  };
  return `<p class="nota">Tienes ${p.oro} 🪙. Cada ciudad nueva las encarece.</p><ul class="tecs">${Object.keys(R.TECS).filter(t => !R.TECS[t].de).map(t => rama(t, 0)).join('')}</ul>`;
}
function htmlGente() {
  const orden = [...s.jugadores.keys()].sort((a, b) => s.jugadores[b].vivo - s.jugadores[a].vivo || s.jugadores[b].puntos - s.jugadores[a].puntos), jefe = P.creador === yo.id || yo.admin;
  return `<ol class="gente">${orden.map(i => { const j = s.jugadores[i]; return `<li class="${j.vivo ? '' : 'caido'}" style="--c:${R.TRIBUS[j.tribu].color}"><i></i><div><b>${j.bot ? '🤖 ' : ''}${h(j.nombre)}${i === s.turno && !s.fin ? ' ⏳' : ''}</b><span>${R.TRIBUS[j.tribu].nombre} · ${cuantas(j.ciudades, 'ciudad', 'ciudades')}${j.vivo ? '' : ' · ha caído'}</span></div><em>${j.puntos}</em>${jefe && !j.bot && j.u !== yo.id && !s.fin ? `<button type="button" class="bt mini" data-relevar="${i}">Relevar</button>` : ''}</li>`; }).join('')}</ol>
    <p class="nota">${s.fin ? 'Partida terminada.' : `Ronda ${s.ronda}${s.modo === 'puntos' ? ' de ' + s.limite : ' (conquista)'}.`}${jefe && !s.fin ? ' «Relevar» pasa a la máquina la tribu de quien no aparece.' : ''}</p>
    <div class="fila"><button type="button" class="bt" data-do="cronica">Crónica</button><button type="button" class="bt" data-do="ayuda">Cómo se juega</button>${s.yo >= 0 && !s.fin ? '<button type="button" class="bt peligro" data-do="dejar">Dejar la partida</button>' : ''}${jefe ? '<button type="button" class="bt peligro" data-do="borrar">Borrar</button>' : ''}</div>`;
}

/* ---------- la partida ---------- */
const conAlgo = () => miTurno() ? s.unidades.filter(u => u.j === s.yo && (R.alcanzables(s, u).size || R.objetivos(s, u).length || R.puedeTomar(s, u) || (!u.mov && !u.atq && R.cas(s, u.x, u.y).ru))) : [];

function poner(v, antes) {
  s = v; P.v = v;
  if (antes) for (const u of antes.unidades) { // qué ha cambiado a la vista
    const d = s.unidades.find(o => o.id === u.id);
    if (!d) { if (s.mapa[u.y * s.n + u.x]) efectos.push({ x: u.x, y: u.y, txt: '☠', t: performance.now() }); }
    else if (d.vida < u.vida) efectos.push({ x: d.x, y: d.y, txt: '−' + (u.vida - d.vida), t: performance.now() });
    else if (d.vida > u.vida) efectos.push({ x: d.x, y: d.y, txt: '+' + (d.vida - u.vida), bien: 1, t: performance.now() });
  }
  if (selU != null) { const u = s.unidades.find(o => o.id === selU && o.j === s.yo); if (u && miTurno()) sel = { x: u.x, y: u.y }; else selU = null; }
  calcular(); barra(); ficha(); pintar();
  if (abierto) $('.hoja', abierto.d).innerHTML = abierto.pinta();
  if (s.fin && finVisto !== P.id) { finVisto = P.id; hoja(s.fin.ganador === s.yo ? '¡Has ganado!' : `Gana ${s.jugadores[s.fin.ganador].nombre}`, htmlGente); }
}
function calcular() {
  const u = selU != null && s.unidades.find(o => o.id === selU);
  ir = u && miTurno() ? R.alcanzables(s, u) : new Map();
  blancos = u && miTurno() ? R.objetivos(s, u).map(o => ({ o, r: R.choque(s, u, o) })) : [];
}
function barra() {
  $('#b-nombre').textContent = P.nombre;
  $('#b-ronda').textContent = s.fin ? 'Terminada' : `Ronda ${s.ronda}${s.modo === 'puntos' ? '/' + s.limite : ''}`;
  const p = s.yo >= 0 ? yoJ() : null;
  $('#b-oro').textContent = p ? `🪙 ${p.oro} (+${p.renta})` : '👁 Mirando';
  $('#b-puntos').textContent = p ? `⭐ ${p.puntos}` : '';
  const mio = miTurno(), q = conAlgo().length, t = s.jugadores[s.turno];
  $('#fin').hidden = !mio; $('#sig').hidden = !mio || !q; $('#sig-t').textContent = `Siguiente (${q})`;
  $('#fin').classList.toggle('listo', mio && !q);
  pon($('#cartel'), s.fin ? `Ha ganado <b>${h(s.jugadores[s.fin.ganador].nombre)}</b>` : mio ? '' : `Turno de <b style="color:${col(s.turno)}">${h(t.nombre)}</b>${s.yo >= 0 ? '. Te avisaré cuando te toque.' : ''}`);
  $('#cartel').hidden = !s.fin && mio;
  document.title = (mio ? '● Te toca · ' : '') + P.nombre + ' · Kofutopia';
}

const boton = (a, txt, sub, des, cls = '') => `<button type="button" class="acc ${cls}" data-a='${h(JSON.stringify(a))}' ${des ? 'disabled' : ''}><b>${txt}</b>${sub ? `<span>${sub}</span>` : ''}</button>`;
function ficha() {
  const el = $('#ficha');
  if (!sel) { el.hidden = true; return; }
  const c = R.cas(s, sel.x, sel.y), mio = miTurno(), oro = s.yo >= 0 ? yoJ().oro : 0;
  if (!c) { el.hidden = false; return void pon(el, cierre() + '<h3>Sin explorar</h3><p>Acerca una tropa para ver qué hay.</p>'); }
  const u = R.unidadEn(s, sel.x, sel.y), ci = c.ci && R.ciudadEn(s, sel.x, sel.y);
  let t = cierre();
  if (u && (selU === u.id || u.j !== s.yo)) {
    const U = R.UNIDADES[u.tipo], f = R.fuerza(s, u), suya = u.j === s.yo;
    t += `<h3><i class="punto" style="background:${col(u.j)}"></i>${U.e} ${U.n}${u.mar ? ' (embarcado)' : ''} <small>de ${h(s.jugadores[u.j].nombre)}</small></h3>
      <p class="datos"><span>❤️ ${u.vida}/${U.vida}</span><span>⚔️ ${f.atq}</span><span>🛡️ ${f.def}${R.amparo(s, u) > 1 ? '+' : ''}</span><span>👣 ${f.mov}</span><span>🎯 ${f.alc}</span></p>${U.nota ? `<p>${U.nota}</p>` : ''}`;
    if (suya && mio) {
      const b = [];
      if (R.ciudadEn(s, u.x, u.y) && R.ciudadEn(s, u.x, u.y).dueno !== s.yo) b.push(boton({ t: 'tomar', u: u.id }, '🚩 Tomar', R.puedeTomar(s, u) ? 'Quedarte con ella' : 'El turno que viene', !R.puedeTomar(s, u), 'pri'));
      if (c.ru) b.push(boton({ t: 'ruina', u: u.id }, '🏺 Explorar ruinas', '', false, 'pri'));
      if (R.fuerza(s, u).cura) b.push(boton({ t: 'curar', u: u.id }, '✨ Curar', 'A los de al lado', !R.puedeCurar(s, u)));
      t += `<p class="pista">${ir.size || blancos.length ? 'Toca un punto blanco para mover' + (blancos.length ? ' o un aro rojo para atacar.' : '.') : u.mov && u.atq ? 'Ya ha hecho todo por este turno.' : 'No puede hacer más este turno.'}</p><div class="accs">${b.join('')}</div>`;
    }
    if (suya) t += `<p class="enlaces">${ci || c.o === s.yo ? `<button type="button" class="enlace" data-do="alterna">Ver ${ci ? 'la ciudad' : 'la casilla'}</button>` : ''}${mio ? `<button type="button" class="enlace gris" data-disolver="${u.id}">Licenciar tropa</button>` : ''}</p>`;
  } else if (ci) {
    const mia = ci.dueno === s.yo;
    t += `<h3><i class="punto" style="background:${col(ci.dueno)}"></i>${ci.cap ? '★ ' : ''}${h(ci.nombre)} <small>${ci.dueno < 0 ? 'aldea sin dueño' : 'de ' + h(s.jugadores[ci.dueno].nombre)}</small></h3>`;
    if (ci.dueno < 0) t += '<p>Entra con una tropa y tómala en tu turno siguiente.</p>';
    else t += `<p class="datos"><span>Nivel ${ci.nivel}</span><span>👥 ${ci.pob}/${ci.nivel + 1}</span><span>🪙 +${ci.nivel + ci.cap + ci.mercados}</span><span>🗡️ ${R.tropas(s, ci)}/${ci.nivel + 1}</span>${ci.muralla ? '<span>🧱 Muralla</span>' : ''}</p>`;
    if (mia && ci.elegir) t += `<p class="pista">¡Ha crecido! Elige una mejora:</p><div class="accs">${R.mejoras(ci).map(m => boton({ t: 'mejora', c: ci.id, que: m }, R.MEJORAS[m].n, R.MEJORAS[m].da, !mio, 'pri')).join('')}</div>`;
    if (mia) {
      const lleno = R.tropas(s, ci) >= ci.nivel + 1;
      t += `<p class="pista">${u ? 'Para entrenar, saca antes la tropa que hay dentro.' : lleno ? 'No puede mantener más tropas hasta que crezca.' : 'Entrenar:'}</p><div class="accs">${R.reclutables(s, s.yo).sort((m, n) => !!m.falta - !!n.falta).map(r => { const U = R.UNIDADES[r.tipo]; return boton({ t: 'entrenar', c: ci.id, tipo: r.tipo }, `${U.e} ${U.n}`, r.falta ? `🔒 ${R.TECS[r.falta].n}` : `${r.coste} 🪙 · ⚔️${U.atq} 🛡️${U.def} 👣${U.mov}`, !mio || !!r.falta || !!u || lleno || oro < r.coste); }).join('')}</div>`;
    }
  } else {
    t += `<h3>${TERRENO[c.t]}${c.r ? ' con ' + RECURSO[c.r] : ''}${c.e ? ' · ' + R.OBRAS[c.e].n : ''}${c.ru ? ' · ruinas' : ''}${c.c ? ' · camino' : ''}</h3>`;
    const o = s.yo >= 0 ? R.obras(s, s.yo, sel.x, sel.y).filter(q => !(q.falta && q.que === 'camino')) : [];
    if (o.length) t += `<div class="accs">${o.map(q => { const O = R.OBRAS[q.que]; return boton({ t: 'obra', que: q.que, x: sel.x, y: sel.y }, `${EMO[q.que] || ''} ${O.n}`, q.falta ? `🔒 ${R.TECS[q.falta].n}` : `${q.coste} 🪙 · ${O.da || '+' + O.pob + ' 👥'}`, !mio || !!q.falta || oro < q.coste, 'pri'); }).join('')}</div>`;
    else t += `<p>${c.o === s.yo ? 'Aquí no hay nada que hacer ahora.' : c.o != null ? `Territorio de ${h(s.jugadores[c.o].nombre)}.` : 'Fuera de tu territorio.'}</p>`;
  }
  el.hidden = false; pon(el, t); asomar();
}
/** Que la ficha no tape lo que se acaba de tocar. */
function asomar() {
  const T = 64 * cam.z, al = lienzo.clientHeight, libre = al - $('#ficha').offsetHeight - 16, py = al / 2 + (sel.y + 1 - cam.y) * T;
  if (innerWidth < 760 && py > libre) { cam.y += (py - libre) / T; pintar(); }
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
    const antes = s, r = await enviar(`/${J}/partida/${P.id}/accion`, { a });
    if (a.t === 'fin') { sel = null; selU = null; }
    poner(r.v, antes);
  } catch (e) { aviso(e.message, true); }
  ocupado = false;
  if (pendiente) { pendiente = false; recargar(); }
}
async function recargar() {
  if (ocupado) { pendiente = true; return; }
  const id = P.id;
  let r; try { r = await leer(`/${J}/partida/${id}`); } catch (e) { if (e.estado === 404 && P?.id === id) { aviso('La partida se ha borrado.', true); navegar(`/${J}`); } return; }
  if (!P || P.id !== id) return;
  if (r.estado === 'sala') { P = r; return pintarSala(); }
  const antes = P.v ? s : null; P = r;
  if (!antes) { abrirJuego(); } else poner(r.v, antes);
}
function abrirJuego() {
  ver('juego'); s = P.v; sel = null; selU = null; efectos.length = 0;
  const mia = s.ciudades.find(c => c.dueno === s.yo && c.cap) || s.ciudades.find(c => c.dueno === s.yo) || { x: s.n / 2, y: s.n / 2 };
  medir(); cam.z = Math.min(1.25, Math.max(.6, lienzo.clientWidth / (7.5 * 64))); cam.x = mia.x + .5; cam.y = mia.y + .5;
  poner(s, null);
}

/* ---------- el mapa ---------- */
const lienzo = $('#lienzo'), g = lienzo.getContext('2d');
const FUENTE = 'system-ui, "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
let pedido = false;
function medir() { const k = devicePixelRatio || 1, w = lienzo.clientWidth, al = lienzo.clientHeight; if (lienzo.width !== Math.round(w * k) || lienzo.height !== Math.round(al * k)) { lienzo.width = Math.round(w * k); lienzo.height = Math.round(al * k); } }
function pintar() { if (!pedido) { pedido = true; requestAnimationFrame(dibujar); } }
const semilla = (x, y) => (Math.imul(x + 11, 73856093) ^ Math.imul(y + 7, 19349663)) >>> 0;
function centrar(x, y) { cam.x = x + .5; cam.y = y + .5; pintar(); }

function dibujar() {
  pedido = false;
  if (!s || juego.hidden) return;
  medir();
  const k = devicePixelRatio || 1, w = lienzo.clientWidth, al = lienzo.clientHeight, T = 64 * cam.z, n = s.n;
  cam.x = Math.min(n, Math.max(0, cam.x)); cam.y = Math.min(n, Math.max(0, cam.y));
  const ox = w / 2 - cam.x * T, oy = al / 2 - cam.y * T;
  g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = '#0d121c'; g.fillRect(0, 0, w, al);
  const x0 = Math.max(0, Math.floor(-ox / T)), x1 = Math.min(n - 1, Math.floor((w - ox) / T)), y0 = Math.max(0, Math.floor(-oy / T)), y1 = Math.min(n - 1, Math.floor((al - oy) / T));
  const emo = (e, cx, cy, tam) => { g.font = `${tam}px ${FUENTE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(e, cx, cy); };
  const tri = (ax, ay, bx, by, cx, cy, color) => { g.fillStyle = color; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(cx, cy); g.fill(); };
  // terreno
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = s.mapa[y * n + x], px = ox + x * T, py = oy + y * T, r = semilla(x, y);
    if (!c) { g.fillStyle = (x + y) % 2 ? '#1a2231' : '#1d2636'; g.fillRect(px, py, T + .5, T + .5); continue; }
    g.fillStyle = { l: ['#a9cf6b', '#a2c964', '#b0d473'], b: ['#7fb35a', '#78ad55', '#86b95f'], m: ['#c2b79f', '#b9ae97', '#c9bea6'], a: ['#69c3e0', '#63bedb', '#6fc7e3'], p: ['#3d8fc4', '#398abf', '#4194c8'] }[c.t][r % 3];
    g.fillRect(px, py, T + .5, T + .5);
    if (c.t === 'b') for (let i = 0; i < 3; i++) { const tx = px + T * [.26, .7, .46][i], ty = py + T * [.5, .46, .82][i], a = T * .17; tri(tx, ty - a * 1.9, tx - a, ty, tx + a, ty, i === 2 ? '#2f7a45' : '#3a8a50'); g.fillStyle = '#6b4a2b'; g.fillRect(tx - a * .14, ty, a * .28, a * .35); }
    else if (c.t === 'm') { tri(px + T * .34, py + T * .22, px + T * .06, py + T * .8, px + T * .62, py + T * .8, '#8c8273'); tri(px + T * .34, py + T * .22, px + T * .25, py + T * .41, px + T * .43, py + T * .41, '#f4f1ea'); tri(px + T * .66, py + T * .36, px + T * .4, py + T * .84, px + T * .94, py + T * .84, '#7a7163'); tri(px + T * .66, py + T * .36, px + T * .58, py + T * .51, px + T * .74, py + T * .51, '#f4f1ea'); }
    else if (c.t === 'a' || c.t === 'p') { g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = Math.max(1, T * .03); g.beginPath(); const wy = py + T * (.3 + (r % 5) * .1), wx = px + T * (.15 + (r % 3) * .12); g.moveTo(wx, wy); g.quadraticCurveTo(wx + T * .1, wy - T * .07, wx + T * .2, wy); g.quadraticCurveTo(wx + T * .3, wy + T * .07, wx + T * .4, wy); g.stroke(); }
    g.strokeStyle = 'rgba(0,0,0,.07)'; g.lineWidth = 1; g.strokeRect(px + .5, py + .5, T, T);
  }
  // territorios
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = s.mapa[y * n + x]; if (!c || c.o == null) continue;
    const px = ox + x * T, py = oy + y * T, color = col(c.o);
    g.fillStyle = color; g.globalAlpha = .13; g.fillRect(px, py, T, T); g.globalAlpha = 1;
    g.strokeStyle = color; g.lineWidth = Math.max(2, T * .06); g.beginPath();
    const otro = (a, b) => { const q = R.cas(s, a, b); return !q || q.d !== c.d; }, m = g.lineWidth / 2;
    if (otro(x, y - 1)) { g.moveTo(px, py + m); g.lineTo(px + T, py + m); } if (otro(x, y + 1)) { g.moveTo(px, py + T - m); g.lineTo(px + T, py + T - m); }
    if (otro(x - 1, y)) { g.moveTo(px + m, py); g.lineTo(px + m, py + T); } if (otro(x + 1, y)) { g.moveTo(px + T - m, py); g.lineTo(px + T - m, py + T); }
    g.stroke();
  }
  // caminos, recursos, edificios y ciudades
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = s.mapa[y * n + x]; if (!c) continue;
    const px = ox + x * T, py = oy + y * T, cx = px + T / 2, cy = py + T / 2;
    if (c.c) { g.strokeStyle = '#8a6a3c'; g.lineWidth = T * .12; g.lineCap = 'round'; g.beginPath(); let alguno = false; for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const q = R.cas(s, x + dx, y + dy); if (q && (q.c || q.ci)) { g.moveTo(cx, cy); g.lineTo(cx + dx * T / 2, cy + dy * T / 2); alguno = true; } } if (!alguno) { g.moveTo(cx - T * .15, cy); g.lineTo(cx + T * .15, cy); } g.stroke(); }
    if (c.ru) emo('🏺', cx, cy, T * .42);
    if (c.e) { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(cx, cy, T * .3, 0, 7); g.fill(); emo(EMO[c.e], cx, cy + T * .02, T * .36); }
    else if (c.r) emo(EMO[c.r], cx + T * .2, cy + T * .2, T * .3);
  }
  for (const c of s.ciudades) {
    if (c.x < x0 - 1 || c.x > x1 + 1 || c.y < y0 - 1 || c.y > y1 + 1) continue;
    const px = ox + c.x * T, py = oy + c.y * T, color = col(c.dueno), casas = c.dueno < 0 ? 2 : Math.min(5, c.nivel + 1);
    if (c.muralla) { g.strokeStyle = '#d8d2c4'; g.lineWidth = T * .08; g.strokeRect(px + T * .1, py + T * .12, T * .8, T * .6); }
    for (let i = 0; i < casas; i++) {
      const hx = px + T * ([.5, .28, .72, .38, .62][i]), hy = py + T * ([.5, .58, .58, .36, .36][i]), a = T * (i ? .13 : .17);
      g.fillStyle = '#f6ecd4'; g.fillRect(hx - a, hy - a * .4, a * 2, a * 1.3);
      tri(hx - a * 1.25, hy - a * .4, hx, hy - a * 1.5, hx + a * 1.25, hy - a * .4, color);
    }
    if (T > 30) {
      const txt = (c.cap ? '★ ' : '') + c.nombre + (c.dueno >= 0 ? ' ' + c.nivel : ''); g.font = `600 ${Math.max(10, T * .18)}px ${FUENTE}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const tw = g.measureText(txt).width + T * .16, ty = py + T * .9;
      g.fillStyle = 'rgba(16,22,34,.82)'; g.beginPath(); g.roundRect(px + T / 2 - tw / 2, ty - T * .13, tw, T * .26, T * .13); g.fill();
      g.fillStyle = c.elegir && c.dueno === s.yo ? '#ffd166' : '#fff'; g.fillText(txt, px + T / 2, ty + 1);
    }
  }
  // dónde puede ir y a quién puede atacar
  for (const p of ir.values()) { const cx = ox + (p.x + .5) * T, cy = oy + (p.y + .5) * T; g.fillStyle = 'rgba(255,255,255,.85)'; g.strokeStyle = 'rgba(16,22,34,.55)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, T * .13, 0, 7); g.fill(); g.stroke(); }
  // tropas
  for (const u of s.unidades) {
    if (u.x < x0 || u.x > x1 || u.y < y0 || u.y > y1) continue;
    const U = R.UNIDADES[u.tipo], enCiudad = s.mapa[u.y * n + u.x]?.ci, cx = ox + (u.x + .5) * T, cy = oy + (u.y + .5) * T - (enCiudad ? T * .12 : 0), r = T * (u.tipo === 'coloso' ? .36 : .3);
    const hecho = u.j === s.yo && miTurno() && u.mov && u.atq;
    g.globalAlpha = hecho ? .6 : 1;
    if (u.mar) { g.fillStyle = '#6b4a2b'; g.beginPath(); g.ellipse(cx, cy + r * .75, r * 1.25, r * .55, 0, 0, Math.PI); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(cx, cy + r * .95, r * .8, r * .25, 0, 0, 7); g.fill();
    g.fillStyle = col(u.j); g.strokeStyle = u.id === selU ? '#ffd166' : '#fff'; g.lineWidth = Math.max(2, T * (u.id === selU ? .07 : .045));
    g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.stroke();
    emo(u.mar ? '⛵' : U.e, cx, cy + 1, r * 1.15);
    const bajo = u.vida <= U.vida / 2; g.font = `700 ${Math.max(9, T * .17)}px ${FUENTE}`; const tw = Math.max(T * .26, g.measureText(u.vida).width + T * .1);
    g.fillStyle = bajo ? '#c4332b' : 'rgba(16,22,34,.9)'; g.beginPath(); g.roundRect(cx + r * .35, cy + r * .35, tw, T * .22, T * .08); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(u.vida, cx + r * .35 + tw / 2, cy + r * .35 + T * .12);
    g.globalAlpha = 1;
  }
  for (const { o, r } of blancos) {
    const cx = ox + (o.x + .5) * T, cy = oy + (o.y + .5) * T;
    g.strokeStyle = '#ff4d4d'; g.lineWidth = Math.max(3, T * .07); g.beginPath(); g.arc(cx, cy - (s.mapa[o.y * n + o.x]?.ci ? T * .12 : 0), T * .4, 0, 7); g.stroke();
    const txt = (r.mata ? '☠' : '−' + r.dano) + (r.contra ? ` ↩${r.contra}` : ''); g.font = `700 ${Math.max(11, T * .2)}px ${FUENTE}`; const tw = g.measureText(txt).width + T * .14;
    g.fillStyle = '#c4332b'; g.beginPath(); g.roundRect(cx - tw / 2, cy - T * .68, tw, T * .26, T * .08); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cx, cy - T * .55);
  }
  if (sel) { g.strokeStyle = '#ffd166'; g.lineWidth = 3; g.setLineDash([T * .2, T * .12]); g.strokeRect(ox + sel.x * T + 2, oy + sel.y * T + 2, T - 4, T - 4); g.setLineDash([]); }
  // números que suben al recibir daño o curarse
  const ahora = performance.now();
  for (let i = efectos.length - 1; i >= 0; i--) {
    const e = efectos[i], p = (ahora - e.t) / 1100; if (p >= 1) { efectos.splice(i, 1); continue; }
    g.globalAlpha = 1 - p * p; g.font = `800 ${T * .34}px ${FUENTE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = 'rgba(16,22,34,.9)'; g.fillStyle = e.bien ? '#7be08a' : '#ff6b5e';
    const cx = ox + (e.x + .5) * T, cy = oy + (e.y + .3) * T - p * T * .6; g.strokeText(e.txt, cx, cy); g.fillText(e.txt, cx, cy); g.globalAlpha = 1;
  }
  if (efectos.length) pintar();
}

/* arrastrar, pellizcar y tocar */
const dedos = new Map(); let gesto = null;
const casillaEn = e => { const b = lienzo.getBoundingClientRect(), T = 64 * cam.z; return [Math.floor(cam.x + (e.clientX - b.left - b.width / 2) / T), Math.floor(cam.y + (e.clientY - b.top - b.height / 2) / T)]; };
lienzo.addEventListener('pointerdown', e => {
  lienzo.setPointerCapture(e.pointerId); dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const v = [...dedos.values()];
  gesto = v.length === 1 ? { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, movido: false } : { dos: Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y), z: cam.z, movido: true };
});
lienzo.addEventListener('pointermove', e => {
  if (!dedos.has(e.pointerId) || !gesto) return;
  dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const v = [...dedos.values()];
  if (v.length >= 2 && gesto.dos) cam.z = Math.min(1.8, Math.max(.3, gesto.z * Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y) / gesto.dos));
  else if (v.length === 1 && !gesto.dos) {
    const dx = e.clientX - gesto.x, dy = e.clientY - gesto.y;
    if (Math.hypot(dx, dy) > 8) gesto.movido = true;
    if (gesto.movido) { cam.x = gesto.cx - dx / (64 * cam.z); cam.y = gesto.cy - dy / (64 * cam.z); }
  }
  pintar();
});
const suelta = e => {
  if (!dedos.has(e.pointerId)) return;
  dedos.delete(e.pointerId);
  if (!dedos.size) { if (gesto && !gesto.movido && e.type === 'pointerup') toque(...casillaEn(e)); gesto = null; }
  else if (gesto) gesto = { dos: 0, movido: true, x: 0, y: 0, cx: cam.x, cy: cam.y }; // queda un dedo tras pellizcar: no cuenta como toque
};
lienzo.addEventListener('pointerup', suelta); lienzo.addEventListener('pointercancel', suelta);
lienzo.addEventListener('wheel', e => { e.preventDefault(); cam.z = Math.min(1.8, Math.max(.3, cam.z * (e.deltaY < 0 ? 1.12 : .89))); pintar(); }, { passive: false });
addEventListener('resize', pintar);

/* ---------- pulsaciones ---------- */
document.addEventListener('click', async e => {
  const q = sel => e.target.closest(sel);
  let b;
  if ((b = q('[data-ir]'))) { e.preventDefault(); abierto?.d.close(); return navegar(b.dataset.ir); }
  if ((b = q('[data-a]'))) return accion(JSON.parse(b.dataset.a));
  if ((b = q('[data-do]'))) return conBoton(b, () => acciones[b.dataset.do]());
  if ((b = q('[data-disolver]'))) { if (await confirmar('Licenciar tropa', 'Desaparece para siempre y no devuelve nada.', 'Licenciar')) accion({ t: 'disolver', u: +b.dataset.disolver }); return; }
  if ((b = q('[data-op]'))) { nuevaP[b.dataset.op] = isNaN(+b.dataset.valor) ? b.dataset.valor : +b.dataset.valor; if (nuevaP.modo === 'conquista') nuevaP.limite = 60; else if (nuevaP.limite === 60) nuevaP.limite = 30; return pintarNueva(); }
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
