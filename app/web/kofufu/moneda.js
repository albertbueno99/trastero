/* Lanzamiento de moneda: sólido rígido en 3D sobre la pantalla, vista desde arriba.
   Quién gana se decide ANTES, al 50 %. La física se simula entera y después se
   estampa la cara ganadora en el lado que ha quedado arriba: el vuelo, los botes
   y el sitio donde cae son de verdad, y nunca hay que forzar el resultado. */
(function (raiz) {
  'use strict';
  var H = 0.085, G = 32, DT = 1 / 600, N = 32, REST = 0.42, MU = 0.32, IA = 0.5, ID = 0.25 + H * H / 3, CAM = 15;
  var RIM = [];
  for (var k = 0; k < N; k++) { var an = k / N * Math.PI * 2; RIM.push([Math.cos(an), Math.sin(an), H], [Math.cos(an), Math.sin(an), -H]); }

  function azar(s) { s = (s >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function mat(q) {
    var w = q[0], x = q[1], y = q[2], z = q[3];
    return [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)];
  }

  /* zona: mitad de ancho, y mínima y máxima donde puede estar la moneda, en radios */
  function simular(semilla, zona) {
    var r = azar(semilla), i, it;
    var p = [(r() - .5) * zona.x * .5, zona.y0 + .4, 1.2];
    var destino = [(r() - .5) * 1.5 * zona.x, zona.y0 + (zona.y1 - zona.y0) * (.25 + r() * .6)];
    var vz = 18.5 + r() * 3, aire = 2 * vz / G;
    var v = [(destino[0] - p[0]) / (aire * 1.35), (destino[1] - p[1]) / (aire * 1.35), vz];
    var a = r() * 6.2832, b = (r() - .5) * .5;
    var q = [Math.cos(a / 2), 0, 0, Math.sin(a / 2)];
    var giro = 19 + r() * 12, dir = Math.atan2(v[1], v[0]) + Math.PI / 2 + (r() - .5) * .9;
    var w = [Math.cos(dir) * giro, Math.sin(dir) * giro, b * 12];
    var R = mat(q), L = [0, 0, 0], cuadros = [], golpes = [], t = 0, quieta = 0, primero = 0, recorrido = 0, pico = 0, tp = 0;

    function aL() { var n = [R[2], R[5], R[8]], wn = w[0] * n[0] + w[1] * n[1] + w[2] * n[2]; for (var j = 0; j < 3; j++) L[j] = ID * w[j] + (IA - ID) * wn * n[j]; }
    function aW() { var n = [R[2], R[5], R[8]], ln = L[0] * n[0] + L[1] * n[1] + L[2] * n[2]; for (var j = 0; j < 3; j++) w[j] = L[j] / ID + (1 / IA - 1 / ID) * ln * n[j]; }
    aL();

    for (var paso = 0; paso < 600 * 7; paso++) {
      t += DT; v[2] -= G * DT; aW();
      var C = [], hondo = 0;
      for (i = 0; i < RIM.length; i++) {
        var e = RIM[i], rz = R[6] * e[0] + R[7] * e[1] + R[8] * e[2];
        if (p[2] + rz < 0) {
          var rx = R[0] * e[0] + R[1] * e[1] + R[2] * e[2], ry = R[3] * e[0] + R[4] * e[1] + R[5] * e[2];
          var un = v[2] + w[0] * ry - w[1] * rx;
          C.push({ r: [rx, ry, rz], meta: un < -.9 ? -REST * un : 0, n: 0, tx: 0, ty: 0 });
          hondo = Math.max(hondo, -(p[2] + rz));
        }
      }
      var suma = 0;
      if (C.length) {
        for (it = 0; it < 6; it++) for (i = 0; i < C.length; i++) {
          var c = C[i], x = c.r;
          var ux = v[0] + w[1] * x[2] - w[2] * x[1], uy = v[1] + w[2] * x[0] - w[0] * x[2], uz = v[2] + w[0] * x[1] - w[1] * x[0];
          // masa efectiva aproximada con la inercia menor: estable y suficiente aquí
          var rr = x[0] * x[0] + x[1] * x[1], jn = (c.meta - uz) / (1 + rr / ID);
          var ant = c.n; c.n = Math.max(0, ant + jn); jn = c.n - ant;
          var kt = 1 + (x[2] * x[2] + 1) / ID, jx = -ux / kt * 1.6, jy = -uy / kt * 1.6, ax = c.tx + jx, ay = c.ty + jy, m = Math.hypot(ax, ay), lim = MU * c.n;
          if (m > lim) { ax *= lim / (m || 1); ay *= lim / (m || 1); }
          jx = ax - c.tx; jy = ay - c.ty; c.tx = ax; c.ty = ay;
          v[0] += jx; v[1] += jy; v[2] += jn;
          L[0] += x[1] * jn - x[2] * jy; L[1] += x[2] * jx - x[0] * jn; L[2] += x[0] * jy - x[1] * jx;
          aW();
        }
        for (i = 0; i < C.length; i++) suma += C[i].n;
        p[2] += hondo * .25;
        var f = 1 - 1.15 * DT; L[0] *= f; L[1] *= f; L[2] *= 1 - 1.8 * DT; v[0] *= 1 - .35 * DT; v[1] *= 1 - .35 * DT;
        aW(); if (!primero) primero = t;
      }
      // golpes audibles: picos de impulso separados al menos 28 ms
      var fuerza = suma - G * DT * 2;
      if (fuerza > .12) {
        if (t - tp > .028) { golpes.push({ t: t, f: fuerza }); tp = t; pico = fuerza; }
        else if (fuerza > pico) { golpes[golpes.length - 1].f = pico = fuerza; }
      }
      for (i = 0; i < 3; i++) p[i] += v[i] * DT;
      var q0 = q[0], q1 = q[1], q2 = q[2], q3 = q[3], hh = DT / 2;
      q[0] += hh * (-w[0] * q1 - w[1] * q2 - w[2] * q3); q[1] += hh * (w[0] * q0 + w[1] * q3 - w[2] * q2);
      q[2] += hh * (w[1] * q0 + w[2] * q1 - w[0] * q3); q[3] += hh * (w[2] * q0 + w[0] * q2 - w[1] * q1);
      var nn = Math.hypot(q[0], q[1], q[2], q[3]); for (i = 0; i < 4; i++) q[i] /= nn;
      R = mat(q);
      if (primero) recorrido += Math.hypot(v[0], v[1]) * DT;
      if (Math.abs(p[0]) > zona.x || p[1] > zona.y1 || p[1] < zona.y0 - .01) return null;
      if (paso % 5 === 0) cuadros.push(p[0], p[1], p[2], R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]);
      if (Math.hypot(v[0], v[1], v[2]) < .12 && Math.hypot(w[0], w[1], w[2]) < .35 && Math.abs(R[8]) > .999) { if (++quieta > 60) return { cuadros: cuadros, golpes: golpes, dur: t, primero: primero, recorrido: recorrido, arriba: R[8] > 0 ? 1 : -1 }; }
      else quieta = 0;
    }
    return null; // de canto o demasiado larga
  }

  function elegir(zona, semilla) {
    var mejor = null, nota = -1, validos = 0;
    for (var i = 0; i < 90 && validos < 7; i++) {
      var s = simular(semilla + i * 7919, zona);
      if (!s || s.dur > 6.2) continue;
      validos++;
      var n = Math.min(s.recorrido, 5) - Math.abs(s.dur - 4) * .8; // mejor si rueda un poco
      if (n > nota || !mejor) { nota = n; mejor = s; }
    }
    return mejor;
  }

  /* ---------- dibujo ---------- */
  function cara(imagen, o) {
    var T = 560, c = document.createElement('canvas'), x = c.getContext('2d'), m = T / 2, i;
    c.width = c.height = T;
    x.fillStyle = o.tinta; x.beginPath(); x.arc(m, m, m, 0, 7); x.fill();
    x.fillStyle = o.color; x.beginPath(); x.arc(m, m, m - 9, 0, 7); x.fill();
    x.save(); x.beginPath(); x.arc(m, m, m * .68, 0, 7); x.clip();
    var e = Math.max(T * .7 / imagen.height, T * .7 / imagen.width) * 1.02, w = imagen.width * e, h = imagen.height * e;
    x.drawImage(imagen, m - w / 2, m - h / 2, w, h); x.restore();
    x.strokeStyle = o.tinta; x.lineWidth = 9; x.beginPath(); x.arc(m, m, m * .69, 0, 7); x.stroke();
    // título en arco, dos veces si cabe
    var txt = o.titulo.toUpperCase(), cuerpo = 50;
    x.fillStyle = o.sobre; x.textAlign = 'center'; x.textBaseline = 'middle';
    function ancho(s) { x.font = s + 'px Anton, Impact, sans-serif'; return x.measureText(txt).width + txt.length * 3; }
    while (ancho(cuerpo) > m * .84 * 2.7 && cuerpo > 22) cuerpo -= 2;
    function arco(giro) {
      var tot = ancho(cuerpo), a = giro - tot / (m * .84) / 2;
      for (i = 0; i < txt.length; i++) {
        var an = (x.measureText(txt[i]).width + 3) / (m * .84); a += an / 2;
        x.save(); x.translate(m, m); x.rotate(a); x.fillText(txt[i], 0, -m * .835); x.restore(); a += an / 2;
      }
    }
    arco(0); if (ancho(cuerpo) < m * .84 * 2.75) arco(Math.PI);
    return c;
  }

  function Moneda(lienzo, o) {
    var x = lienzo.getContext('2d'), W = lienzo.clientWidth, A = lienzo.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    lienzo.width = W * dpr; lienzo.height = A * dpr;
    var U = Math.max(58, Math.min(W, A) * .15), cx = W / 2, cy = A / 2;
    // zona de juego: la moneda acaba siempre a la vista y sin tapar el pie
    var zona = { x: W / 2 / U - 1.15, y1: A / 2 / U - 1.25 - o.arriba / U, y0: -(A / 2 / U) + 1.15 + o.abajo / U };
    var sim = elegir(zona, o.semilla || Math.floor(Math.random() * 1e9)), raf = 0, parada = false;
    if (!sim) { zona.y0 -= .6; zona.x += .5; sim = elegir(zona, 12345); }
    if (!sim) { o.alAcabar(); return { parar: function () {} }; }
    var Q = sim.cuadros, n = Q.length / 12, f = (n - 1) * 12;
    // textura girada para que el título acabe legible, con una ligera inclinación natural
    var ladeo = (Math.random() - .5) * .42, s = sim.arriba, fin = Math.atan2(Q[f + 4], Q[f + 3]);
    var girG = ladeo - fin, girP = Math.random() * 6;
    var gana = cara(o.gana.img, o.gana), pierde = cara(o.pierde.img, o.pierde);

    // la cámara mira desde encima del punto de salida: al subir, la moneda se abre hacia el centro
    var ojo = zona.y0 - .5;
    function proy(a, b, c) { var e = CAM / (CAM - c); return [cx + a * e * U, cy - (ojo + (b - ojo) * e) * U, e * U]; }
    function dibujar(i) {
      i = Math.max(0, Math.min(n - 1, i)) * 12;
      var P = [Q[i], Q[i + 1], Q[i + 2]], X = [Q[i + 3], Q[i + 4], Q[i + 5]], Y = [Q[i + 6], Q[i + 7], Q[i + 8]], Z = [Q[i + 9], Q[i + 10], Q[i + 11]], j;
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, A);
      // sombra proyectada en la mesa: más lejos y más blanda cuanto más alta
      var capas = 7, alto = Math.max(0, P[2]);
      for (j = 0; j < capas; j++) {
        var g = 1 + (j / capas - .35) * Math.min(.9, alto * .14), sx = P[0] + P[2] * .34, sy = P[1] - P[2] * .42;
        x.setTransform(dpr, 0, 0, dpr, 0, 0); x.transform((X[0] + X[2] * .34) * U * g, -(X[1] - X[2] * .42) * U * g, (Y[0] + Y[2] * .34) * U * g, -(Y[1] - Y[2] * .42) * U * g, cx + sx * U, cy - sy * U);
        x.fillStyle = 'rgba(0,0,0,' + (.5 / capas / (1 + alto * .12) * 1.5) + ')'; x.beginPath(); x.arc(0, 0, 1.03, 0, 7); x.fill();
      }
      // qué cara mira a la cámara
      var ver = Z[0] * -P[0] + Z[1] * (ojo - P[1]) + Z[2] * (CAM - P[2]) > 0 ? 1 : -1;
      var c0 = proy(P[0] - Z[0] * H * ver, P[1] - Z[1] * H * ver, P[2] - Z[2] * H * ver), c1 = proy(P[0] + Z[0] * H * ver, P[1] + Z[1] * H * ver, P[2] + Z[2] * H * ver);
      function disco(px, py, e) { x.setTransform(dpr, 0, 0, dpr, 0, 0); x.transform(X[0] * e, -X[1] * e, Y[0] * e, -Y[1] * e, px, py); }
      var pasos = Math.max(2, Math.ceil(Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) * 1.5));
      var arribaEsGana = ver === s, lejos = arribaEsGana ? o.pierde.color : o.gana.color, cerca = arribaEsGana ? o.gana.color : o.pierde.color;
      for (j = 0; j < pasos; j++) {
        var u = j / pasos; disco(c0[0] + (c1[0] - c0[0]) * u, c0[1] + (c1[1] - c0[1]) * u, c0[2] + (c1[2] - c0[2]) * u);
        x.fillStyle = u < .12 || Math.abs(u - .5) < .07 ? o.gana.tinta : u < .5 ? lejos : cerca; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill();
      }
      // canto visto de perfil: garantiza un grosor mínimo
      disco(c1[0], c1[1], c1[2]);
      x.save(); x.beginPath(); x.arc(0, 0, 1, 0, 7); x.clip();
      // base de la imagen: derecha = X, arriba = normal × X
      x.transform(1, 0, 0, ver, 0, 0); // por debajo, "arriba" es -Y
      x.rotate(arribaEsGana ? girG : girP);
      x.scale(1, -1); x.drawImage(arribaEsGana ? gana : pierde, -1, -1, 2, 2); x.restore();
      // luz: oscurece al inclinarse y destella al pasar por el reflejo
      var luz = (Z[0] * -.36 + Z[1] * .44 + Z[2] * .82) * ver;
      disco(c1[0], c1[1], c1[2]); x.beginPath(); x.arc(0, 0, 1, 0, 7);
      if (luz < .82) { x.fillStyle = 'rgba(0,0,0,' + Math.min(.55, (.82 - luz) * .6) + ')'; x.fill(); }
      else if (luz > .93) { x.fillStyle = 'rgba(255,255,255,' + (luz - .93) * 6 + ')'; x.fill(); }
    }
    var dondeY = .5 - Q[f + 1] * U / A; // altura final en la pantalla, de 0 a 1
    if (o.directo) { dibujar(o.cuadro != null ? o.cuadro : n - 1); o.alAcabar(dondeY); return { parar: function () { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, lienzo.width, lienzo.height); } }; }
    var t0 = performance.now(), g = 0;
    o.alLanzar();
    (function bucle(ahora) {
      if (parada) return;
      var t = (ahora - t0) / 1000;
      while (g < sim.golpes.length && sim.golpes[g].t <= t) o.alGolpear(sim.golpes[g].f, g++);
      dibujar(Math.floor(t * 120));
      if (t < sim.dur) raf = requestAnimationFrame(bucle); else o.alAcabar(dondeY);
    })(t0);
    return { parar: function () { parada = true; cancelAnimationFrame(raf); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, lienzo.width, lienzo.height); } };
  }

  if (typeof module !== 'undefined') module.exports = { simular: simular, elegir: elegir };
  else raiz.Moneda = Moneda;
})(this);
