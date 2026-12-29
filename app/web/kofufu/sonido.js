/* Sonidos de Kofufu, sintetizados: sin archivos que descargar.
   La pantalla compartida suena entera; el móvil solo confirma tu propio voto,
   para que no haya seis móviles pitando a la vez en la llamada. */
(function () {
  'use strict';
  var ctx, salida, ruido, activo = true;
  try { activo = localStorage.getItem('kofufu-sonido') !== 'no'; } catch (e) {}

  function listo() {
    if (!activo) return false;
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      ctx = new AC();
      var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(ctx.destination);
      salida = ctx.createGain(); salida.gain.value = .8; salida.connect(comp);
      ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      var d = ruido.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // sala pequeña
      var ir = ctx.createBuffer(2, ctx.sampleRate * .7, ctx.sampleRate);
      for (var c = 0; c < 2; c++) { var b = ir.getChannelData(c); for (i = 0; i < b.length; i++) b[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / b.length, 4); }
      var eco = ctx.createConvolver(); eco.buffer = ir; var ge = ctx.createGain(); ge.gain.value = .22; salida.connect(eco); eco.connect(ge); ge.connect(comp);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx.state !== 'closed';
  }
  function tono(f, vol, dur, o) {
    o = o || {}; var t = ctx.currentTime + (o.en || 0), os = ctx.createOscillator(), g = ctx.createGain();
    os.type = o.tipo || 'sine'; os.frequency.setValueAtTime(f, t); if (o.a) os.frequency.exponentialRampToValueAtTime(o.a, t + (o.ta || dur));
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + (o.sube || .003)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    os.connect(g); g.connect(salida); os.start(t); os.stop(t + dur + .02);
  }
  function soplo(f, vol, dur, o) {
    o = o || {}; var t = ctx.currentTime + (o.en || 0), s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = ruido; s.loop = true; fl.type = o.tipo || 'bandpass'; fl.frequency.setValueAtTime(f, t); if (o.a) fl.frequency.exponentialRampToValueAtTime(o.a, t + dur); fl.Q.value = o.q || 1;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + (o.sube || .002)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(salida); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
  }
  function metal(vol, dur, base) { [1, 1.52, 2.31, 3.07, 4.18].forEach(function (p, i) { tono(base * p * (1 + (Math.random() - .5) * .012), vol / (1 + i * .7), dur / (1 + i * .35)); }); }
  function campana(en) { [520, 783, 1170, 1568, 2210].forEach(function (f, i) { tono(f, .2 / (1 + i * .6), 1.5 / (1 + i * .3), { en: en }); }); soplo(3500, .16, .04, { en: en }); }

  // emotes: cortos y algo más bajos que lo demás, porque pueden caer encima de una canción
  var E = {
    sale: function () { tono(320, .16, .12, { a: 720 }); },
    vuelve: function () { tono(620, .1, .12, { a: 300 }); },
    tiembla: function () { for (var i = 0; i < 6; i++) tono(i % 2 ? 210 : 190, .08, .07, { tipo: 'triangle', en: i * .08 }); },
    pum: function () { soplo(2400, .75, .16, { tipo: 'lowpass', a: 240 }); tono(150, .7, .18, { a: 42 }); soplo(5200, .25, .03); },
    cae: function () { tono(900, .12, .5, { a: 170, tipo: 'triangle', en: .05 }); tono(95, .4, .12, { a: 50, en: .5 }); },
    lanza: function () { soplo(500, .22, .3, { a: 2200, sube: .12 }); },
    plof: function () { soplo(620, .7, .2, { tipo: 'lowpass', a: 160 }); tono(240, .3, .14, { a: 70 }); soplo(1700, .16, .16, { en: .05, a: 500 }); },
    zas: function () { soplo(2900, .8, .07, { q: .5 }); soplo(900, .45, .05, { tipo: 'lowpass' }); tono(700, .1, .6, { a: 1500, tipo: 'triangle', en: .08 }); },
    mecha: function () { soplo(5200, .12, .65, { sube: .05, q: .6 }); for (var i = 0; i < 4; i++) tono(1250, .08, .04, { tipo: 'square', en: i * .16 }); },
    bum: function () { soplo(900, .95, .8, { tipo: 'lowpass', a: 60 }); tono(110, .8, .6, { a: 30 }); soplo(3000, .3, .1); },
    beso: function () { tono(520, .2, .09, { a: 1500 }); soplo(3200, .3, .04, { en: .09 }); tono(1050, .12, .3, { tipo: 'triangle', en: .12, a: 1400 }); },
    brillo: function () { [1047, 1319, 1568, 2093].forEach(function (f, i) { tono(f, .11, .4, { tipo: 'triangle', en: i * .07 }); }); },
    corazones: function () { [523, 659, 784, 1047].forEach(function (f, i) { tono(f, .13, .3, { en: i * .11 }); }); },
    llanto: function () { for (var i = 0; i < 4; i++) tono(780 - i * 50, .12, .36, { tipo: 'triangle', a: 430 - i * 30, en: i * .4, sube: .05 }); },
    risa: function () { for (var i = 0; i < 8; i++) tono(430 - i * 14, .16, .11, { tipo: 'sawtooth', a: 300 - i * 8, en: i * .17, sube: .01 }); },
    fuego: function () { soplo(400, .5, 1.5, { tipo: 'lowpass', a: 900, sube: .25 }); for (var i = 0; i < 9; i++) soplo(3800, .18, .02, { en: .15 + i * .14 + Math.random() * .08 }); },
    bandera: function () { [392, 523, 659, 784, 659, 784].forEach(function (f, i) { tono(f, .11, i > 4 ? .7 : .2, { tipo: 'sawtooth', en: i * .14, sube: .01 }); tono(f / 2, .1, i > 4 ? .7 : .2, { tipo: 'triangle', en: i * .14 }); }); for (var i = 0; i < 5; i++) soplo(500, .16, .22, { a: 1400, en: .2 + i * .5, sube: .1 }); },
    ronquido: function () { for (var i = 0; i < 3; i++) { soplo(170, .5, .55, { tipo: 'lowpass', a: 430, en: i * .85, sube: .35 }); tono(86, .16, .5, { tipo: 'sawtooth', a: 70, en: i * .85, sube: .3 }); tono(950, .05, .3, { a: 1500, en: i * .85 + .52, sube: .12 }); } },
    clonc: function () { metal(.4, 1, 480); tono(92, .85, .22, { a: 40 }); soplo(600, .7, .07, { tipo: 'lowpass' }); },
    aplauso: function () { for (var i = 0; i < 10; i++) { soplo(1700 + Math.random() * 500, .5, .04, { en: i * .2, q: .6 }); soplo(900, .32, .03, { tipo: 'lowpass', en: i * .2 }); } },
    fiesta: function () { soplo(2600, .5, .08); tono(250, .3, .1, { a: 600 }); tono(466, .14, .5, { tipo: 'sawtooth', a: 494, en: .12, sube: .03 }); tono(587, .1, .5, { tipo: 'sawtooth', a: 622, en: .12, sube: .03 }); }
  };

  var S = {
    activo: function () { return activo; },
    alternar: function () { activo = !activo; try { localStorage.setItem('kofufu-sonido', activo ? 'si' : 'no'); } catch (e) {} if (activo && listo()) S.voto(2); else if (ctx) ctx.suspend(); return activo; },
    // sello de caucho: cada voto suena un poco más agudo que el anterior
    voto: function (n) { if (!listo()) return; soplo(900, .5, .06, { tipo: 'lowpass' }); tono(170, .55, .13, { a: 62 }); tono(392 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16][Math.min(n, 7)] / 12), .16, .28, { tipo: 'triangle', en: .03 }); },
    miVoto: function () { if (!listo()) return; soplo(900, .4, .06, { tipo: 'lowpass' }); tono(160, .5, .12, { a: 60 }); tono(587, .14, .16, { tipo: 'triangle', en: .03 }); tono(880, .14, .3, { tipo: 'triangle', en: .11 }); if (navigator.vibrate) navigator.vibrate(30); },
    prisa: function (par) { if (!listo()) return; tono(par ? 1150 : 860, .12, .05, { tipo: 'square' }); soplo(2600, .18, .03); },
    campana: function (veces) { if (!listo()) return; for (var i = 0; i < veces; i++) campana(i * .24); },
    redoble: function (dur) { if (!listo()) return; for (var t = 0, i = 0; t < dur; t += .046, i++) soplo(i % 2 ? 1500 : 1250, .05 + .13 * t / dur, .06, { en: t, q: .7 }); },
    empate: function () { if (!listo()) return; tono(196, .3, .5, { tipo: 'sawtooth', a: 185 }); tono(277, .24, .5, { tipo: 'sawtooth', a: 262 }); soplo(300, .5, .25, { tipo: 'lowpass' }); },
    lanzar: function () { if (!listo()) return; metal(.2, 1.1, 2350); soplo(1800, .1, 1.1, { a: 500, sube: .25 }); },
    golpe: function (f) { if (!listo()) return; var v = Math.min(1, Math.pow(f / 14, .6)); metal(.22 * v, .12 + .5 * v, 1900 + Math.random() * 260); if (v > .25) { tono(120, .6 * v, .14, { a: 52 }); soplo(700, .5 * v, .05, { tipo: 'lowpass' }); } },
    // voto doble: carga, trueno y dos golpes de metal, el segundo más agudo
    doble: function () { if (!listo()) return; soplo(300, .35, .5, { a: 4200, sube: .35 }); tono(110, .28, .5, { a: 880, tipo: 'sawtooth', sube: .35 }); soplo(900, .95, .9, { tipo: 'lowpass', a: 60, en: .5 }); tono(98, .8, .7, { a: 30, en: .5 }); [0, .24].forEach(function (d, k) { [392, 587, 784, 1175].forEach(function (f) { tono(f * (k ? 1.335 : 1), .13, .7, { tipo: 'sawtooth', en: .52 + d, sube: .01 }); }); campana(.52 + d); }); soplo(1400, .12, 1.4, { sube: .3, q: .4, en: .9 }); },
    gana: function () { if (!listo()) return; campana(0); campana(.2); campana(.4); [392, 494, 587, 784].forEach(function (n, i) { tono(n, .13, .5, { tipo: 'sawtooth', en: .1 + i * .09, sube: .01 }); }); soplo(1400, .13, 1.6, { sube: .35, q: .4, en: .25 }); },
    emote: function (que) { if (E[que] && listo()) E[que](); }
  };
  // el navegador solo deja sonar después de tocar la página
  ['pointerdown', 'keydown'].forEach(function (e) { addEventListener(e, function () { if (activo) listo(); }, { passive: true }); });
  window.Sonido = S;
})();
