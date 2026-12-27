/* Emotes: la cara de un jugador sale de su icono, actúa y vuelve a su sitio.
   Los propios los hace uno solo; los de «contra» van de un jugador a otro.
   La lista de tipos es la misma que comprueba el servidor (EMOTES en index.js). */
'use strict';
const Emotes = (() => {
  const T = '#190a3a', caja = d => `<svg viewBox="0 0 64 64" aria-hidden="true" stroke="${T}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${d}</svg>`;
  const CORAZON = 'M32 56C9 39 5 27 10 17c5-9 17-8 22 2 5-10 17-11 22-2 5 10 1 22-22 39z';
  const estrella = (n, r1, r2) => Array.from({ length: n * 2 }, (_, i) => { const a = i / n * Math.PI, r = i % 2 ? r2 : r1; return (i ? 'L' : 'M') + (32 + Math.sin(a) * r).toFixed(1) + ' ' + (32 - Math.cos(a) * r).toFixed(1); }).join('') + 'z';
  const D = {
    corazon: caja(`<path d="${CORAZON}" fill="#ff5470"/><path d="M17 22q2-5 7-4" fill="none" stroke="#fff" stroke-width="4"/>`),
    pistola: caja('<path d="M6 17h44v14H31l-3 8h-7l3 17H8l3-20-5-6z" fill="#c3a2ff"/><path d="M50 15h9v18h-9z" fill="#ffa02e"/><path d="M14 24h24" fill="none"/><path d="M21 39q8 1 10-8" fill="none"/>'),
    fogonazo: caja(`<path d="${estrella(9, 30, 15)}" fill="#ffa02e"/><path d="${estrella(9, 17, 9)}" fill="#fff6c9" stroke="none"/>`),
    bala: '<svg viewBox="0 0 64 24" aria-hidden="true"><path d="M0 12h30" stroke="#fff6c9" stroke-width="6" stroke-linecap="round" opacity=".6"/><path d="M30 4h16q14 2 16 8-2 6-16 8H30z" fill="#ffa02e" stroke="#190a3a" stroke-width="3"/></svg>',
    tomate: caja('<path d="M32 16c18-8 28 4 26 19S45 58 32 58 7 50 6 35s8-27 26-19z" fill="#ff5470"/><path d="M32 18l-13-7 10-1 3-7 4 7 11 1z" fill="#58c7a0"/><path d="M14 31q2-7 8-8" fill="none" stroke="#fff" stroke-width="4"/>'),
    mancha: caja('<path d="M30 8c8-6 12 4 14 8s14-4 15 5-9 8-8 14 12 8 7 15-13 0-18 4-2 11-9 9-4-10-10-12S7 54 5 46s8-9 8-15S3 20 10 14s11 2 20-6z" fill="#ff5470"/><circle cx="25" cy="27" r="3" fill="#ffd9a8" stroke="none"/><circle cx="41" cy="33" r="3" fill="#ffd9a8" stroke="none"/><circle cx="28" cy="43" r="2.500" fill="#ffd9a8" stroke="none"/>'),
    mano: caja('<path d="M18 33V13a4 4 0 0 1 8 0V8a4 4 0 0 1 8 0v4a4 4 0 0 1 8 0v7a4 4 0 0 1 8 0v22c0 11-7 18-17 18-9 0-13-4-17-11L6 37c-3-6 4-9 7-5z" fill="#ffd9a8"/><path d="M26 13v16M34 12v17M42 18v12" fill="none"/>'),
    bomba: caja('<path d="M41 18q4-12 14-8" fill="none" stroke="#ffd9a8" stroke-width="5"/><circle cx="29" cy="38" r="21" fill="#3d2a6b"/><path d="M36 13l10 8-5 6-10-8z" fill="#8d5cf0"/><path d="M15 36q2-9 10-11" fill="none" stroke="#fff" stroke-width="4"/>'),
    chispa: caja(`<path d="${estrella(6, 30, 12)}" fill="#f3dc6b"/>`),
    labios: caja('<path d="M4 31C13 17 24 14 32 21c8-7 19-4 28 10-8 15-18 20-28 20S12 46 4 31z" fill="#ff5470"/><path d="M4 31c11 3 17 0 28 1s17 2 28-1" fill="none"/><path d="M19 23q4-3 8-1" fill="none" stroke="#fff" stroke-width="3.500"/>'),
    corona: caja('<path d="M7 50V18l13 12L32 9l12 21 13-12v32z" fill="#f3dc6b"/><path d="M7 41h50" fill="none"/><circle cx="32" cy="46" r="2.500" fill="#ff5470" stroke="none"/><circle cx="18" cy="46" r="2.500" fill="#c3a2ff" stroke="none"/><circle cx="46" cy="46" r="2.500" fill="#c3a2ff" stroke="none"/>'),
    gota: caja('<path d="M32 5c9 15 17 23 17 34a17 17 0 0 1-34 0C15 28 23 20 32 5z" fill="#6aa5f8"/><path d="M24 40q1 7 7 8" fill="none" stroke="#fff" stroke-width="4"/>'),
    llama: caja('<path d="M33 3c3 12 20 18 20 37 0 13-9 21-21 21S11 53 11 41c0-9 6-13 8-21 5 3 7 6 8 10 5-7 8-15 6-27z" fill="#ff7a3d"/><path d="M33 33c2 7 9 9 9 17 0 6-4 10-10 10s-10-4-10-10c0-5 3-7 4-11 2 1 3 2 4 4 2-3 3-6 3-10z" fill="#f3dc6b" stroke="none"/>'),
    humo: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 50a12 12 0 0 1-2-24 16 16 0 0 1 30-5 14 14 0 0 1 2 29z" fill="#e3d6ff"/></svg>',
    fantasma: caja('<path d="M10 58V28a22 22 0 0 1 44 0v30l-8-7-7 7-7-7-7 7-7-7z" fill="#f7f0ff"/><circle cx="24" cy="28" r="3.500" fill="#190a3a" stroke="none"/><circle cx="40" cy="28" r="3.500" fill="#190a3a" stroke="none"/><path d="M28 38a4 4 0 0 1 8 0z" fill="#190a3a" stroke="none"/>'),
    risa: caja('<circle cx="32" cy="32" r="26" fill="#f3dc6b"/><path d="M16 27l5-5 5 5M38 27l5-5 5 5" fill="none" stroke-width="4"/><path d="M17 35h30q-2 15-15 15T17 35z" fill="#ff5470"/>'),
    llanto: caja('<circle cx="32" cy="32" r="26" fill="#f3dc6b"/><path d="M17 26q5 4 9 0M38 26q5 4 9 0" fill="none" stroke-width="4"/><path d="M22 45q10-10 20 0" fill="none" stroke-width="4"/><path d="M15 32h8v25q-8-4-8-10zM41 32h8v15q0 6-8 10z" fill="#6aa5f8"/>'),
    fiesta: caja('<path d="M6 58l14-34 20 20z" fill="#ffa02e"/><path d="M14 40l10 10M20 24l20 20" fill="none"/><path d="M36 22q-2-9 6-14M44 28q8-6 14-1M40 25L54 10" fill="none" stroke="#c3a2ff" stroke-width="5"/><circle cx="28" cy="10" r="4" fill="#ff5470" stroke="none"/><circle cx="54" cy="42" r="4" fill="#58c7a0" stroke="none"/>'),
    tiro: caja(`<path d="M60 20H25v12h15l3 7h6l-3 16h13l-2-18 4-5z" fill="#c3a2ff"/><path d="M41 39q-6 1-8-7" fill="none"/><path d="${estrella(8, 30, 14)}" fill="#ffa02e" transform="translate(-4 8) scale(.56)"/>`)
  };
  const PROPIOS = [['corazones', 'Corazones', D.corazon], ['tiro', 'Me pego un tiro', D.tiro], ['llorar', 'Llorar', D.llanto], ['risa', 'Reírme', D.risa], ['fuego', 'En llamas', D.llama], ['fiesta', 'Fiesta', D.fiesta]];
  const CONTRA = [['disparo', 'Disparar', D.pistola], ['tomate', 'Tomatazo', D.tomate], ['bofetada', 'Bofetada', D.mano], ['bomba', 'Bomba', D.bomba], ['beso', 'Beso', D.labios], ['corona', 'Corona', D.corona]];
  const dibujoDe = t => [...PROPIOS, ...CONTRA].find(x => x[0] === t)?.[2];
  const botones = v => v.map(([t, n, d]) => `<button type="button" class="emo" data-emote="${t}">${d}<span>${n}</span></button>`).join('');

  /* ---------- escenario ---------- */
  const REBOTE = 'cubic-bezier(.2, 1.5, .5, 1)', CAIDA = 'cubic-bezier(.5, 0, .9, .6)', FRENO = 'cubic-bezier(.1, .8, .3, 1)';
  const w = ms => new Promise(ok => setTimeout(ok, ms)), rnd = (a, b) => a + Math.random() * (b - a);
  let capa = null;
  function escenario(raiz, suena) {
    if (!capa) { capa = document.createElement('div'); capa.className = 'emo-capa'; capa.setAttribute('aria-hidden', 'true'); document.body.append(capa); }
    const g = document.createElement('div'); capa.append(g);
    const W = innerWidth, H = innerHeight, t = W > 1000 ? 104 : W > 700 ? 88 : 72;
    const s = {
      t, g, son: q => { if (suena) Sonido.emote(q); },
      /** Pieza centrada en x, y. Se mueve con translate, rotate y scale por separado. */
      pieza(html, x, y, an, clase = '', delante = true) {
        const d = document.createElement('div'); d.className = 'emo-p ' + clase; d.innerHTML = html;
        d.style.cssText = `left:${x - an / 2}px;top:${y - an / 2}px;width:${an}px;height:${an}px`;
        if (delante) g.append(d); else g.prepend(d); return d;
      },
      texto(txt, x, y, color) {
        const d = document.createElement('b'); d.className = 'emo-t'; d.textContent = txt; d.style.cssText = `left:${x}px;top:${y}px;color:${color}`; g.append(d);
        an(d, { scale: [.2, 1.25, 1, 1], rotate: ['-12deg', '-6deg', '-6deg', '-6deg'], opacity: [1, 1, 1, 0] }, 900); return d;
      },
      /** Lanza n piezas con gravedad desde un punto. */
      chorro(n, dibujo, x, y, o = {}) {
        for (let i = 0; i < n; i++) {
          const a = typeof dibujo === 'function' ? dibujo(i) : dibujo, d = s.pieza(a, x, y, rnd(...(o.an || [18, 34])) * t / 72), vx = rnd(...o.vx), vy = rnd(...o.vy), gr = o.g ?? 900, dur = rnd(...(o.dur || [.9, 1.4])), giro = rnd(-1, 1) * (o.giro ?? 200), f = [];
          for (let k = 0; k <= 12; k++) { const q = k / 12 * dur; f.push({ translate: `${(vx * q).toFixed(1)}px ${(vy * q + gr * q * q / 2).toFixed(1)}px`, rotate: giro * q + 'deg', scale: k ? 1 + (o.crece || 0) * k / 12 : .3, opacity: k > 9 ? (12 - k) / 3 : 1 }); }
          an(d, f, dur * 1000, { delay: o.cada ? i * o.cada : rnd(0, o.suelto || 60), fill: 'both' });
        }
      },
      /** La cara del jugador, agrandada, saliendo de su icono. */
      actor(j) {
        // lo que tapa el panel del móvil no cuenta como visible
        const hoja = panel?.getBoundingClientRect(), fin = hoja && hoja.width >= W - 1 ? hoja.top : H;
        const icono = [...raiz.querySelectorAll(`[data-j="${+j.id}"] .av`)].find(x => { const r = x.getBoundingClientRect(); return r.width && r.top > -4 && r.bottom < fin + 4 && r.left > -4 && r.right < W + 4; });
        const r = icono?.getBoundingClientRect(), cx = r ? r.left + r.width / 2 : W / 2, cy = r ? r.top + r.height / 2 : fin / 2;
        return { j, icono, cx, cy, ini: r ? r.width / t : .1, x: Math.min(W - t * .8, Math.max(t * .8, cx)), y: r ? Math.min(H - t * .8, Math.max(t * .8, cy + t * .2)) : cy };
      },
      async entra(...as) {
        s.son('sale');
        for (const a of as) {
          a.el = s.pieza(avatar(a.j), a.x, a.y, t, 'emo-cara'); if (a.icono) a.icono.classList.add('emo-ido');
          an(a.el, { translate: [`${a.cx - a.x}px ${a.cy - a.y}px`, '0 0'], scale: [a.ini, 1] }, 300, { easing: REBOTE });
        }
        await w(320);
      },
      async sale(...as) {
        s.son('vuelve');
        for (const a of as) an(a.el, { translate: [getComputedStyle(a.el).translate, `${a.cx - a.x}px ${a.cy - a.y}px`], scale: [1, a.ini], rotate: [getComputedStyle(a.el).rotate, '0deg'] }, 240, { easing: 'ease-in', fill: 'forwards' });
        await w(235);
      },
      /** Cae tumbado, con los ojos en cruz y su fantasma yéndose. */
      async cae(a, lado) {
        a.el.classList.add('emo-ko'); a.el.insertAdjacentHTML('beforeend', `<svg class="emo-x" viewBox="0 0 60 60"><path d="M16 22l11 11M27 22L16 33M33 22l11 11M44 22L33 33"/></svg>`);
        s.son('cae');
        an(a.el, [{ translate: '0 0', rotate: '0deg', easing: FRENO }, { translate: `${lado * t * .3}px ${-t * .35}px`, rotate: lado * 60 + 'deg', offset: .35, easing: CAIDA }, { translate: `${lado * t * .45}px ${t * .5}px`, rotate: lado * 96 + 'deg', offset: .72 }, { translate: `${lado * t * .48}px ${t * .36}px`, rotate: lado * 90 + 'deg', offset: .86 }, { translate: `${lado * t * .5}px ${t * .5}px`, rotate: lado * 90 + 'deg' }], 720, { fill: 'forwards' });
        await w(760);
        const f = s.pieza(D.fantasma, a.x + lado * t * .5, a.y + t * .3, t * .62, 'emo-peg');
        an(f, { translate: ['0 0', `${t * .16}px ${-t * .4}px`, `${-t * .16}px ${-t * .85}px`, `${t * .1}px ${-t * 1.3}px`], scale: [.2, 1, 1, 1], opacity: [0, 1, 1, 0] }, 1100, { fill: 'forwards' });
        await w(900);
      },
      /** Tira una pieza de un jugador a otro en parábola. */
      async tira(dibujo, a, b, tam, dur, giro = 540, alto = t * .8) {
        const p = s.pieza(dibujo, a.x, a.y, tam, 'emo-peg'), dx = b.x - a.x, dy = b.y - a.y, f = [];
        for (let k = 0; k <= 12; k++) { const q = k / 12; f.push({ translate: `${dx * q}px ${dy * q - 4 * alto * q * (1 - q)}px`, rotate: giro * q * Math.sign(dx || 1) + 'deg', scale: Math.min(1, .3 + q * 3) }); }
        an(a.el, { translate: ['0 0', `${-Math.sign(dx) * t * .2}px 0`, `${Math.sign(dx) * t * .25}px 0`, '0 0'] }, 360);
        s.son('lanza'); await an(p, f, dur, { fill: 'forwards' }).finished; return p;
      }
    };
    return s;
  }
  function an(el, frames, duration, o = {}) { return el.animate(frames, { duration, easing: 'linear', ...o }); }
  const golpe = (a, l, t) => an(a.el, { translate: ['0 0', `${l * t * .35}px 0`, `${-l * t * .1}px 0`, '0 0'], rotate: ['0deg', l * 24 + 'deg', l * -8 + 'deg', '0deg'] }, 420, { easing: FRENO });
  const color = v => () => `<svg viewBox="0 0 64 64"><path d="${['M8 20h48v24H8z', 'M32 6l26 46H6z', 'M32 8a24 24 0 1 0 .1 0z'][Math.floor(rnd(0, 3))]}" fill="${v[Math.floor(rnd(0, v.length))]}"/></svg>`;

  /* ---------- qué hace cada uno ---------- */
  const HACE = {
    async corazones(s, a) {
      s.son('corazones'); an(a.el, { scale: [1, 1.18, 1, 1.18, 1, 1.12, 1] }, 1300);
      s.chorro(18, D.corazon, a.x, a.y, { vx: [-230, 230], vy: [-260, -40], g: 420, cada: 65, an: [20, 42], giro: 50, dur: [1.1, 1.5] }); await w(1900);
    },
    async tiro(s, a) {
      const l = a.x > innerWidth * .6 ? -1 : 1, p = s.pieza(D.pistola, a.x + l * s.t * .9, a.y, s.t * .74, 'emo-peg');
      p.style.rotate = l > 0 ? '180deg' : '0deg'; p.style.scale = l > 0 ? '1 -1' : '1 1';
      an(p, { opacity: [0, 1], translate: [`${l * s.t}px 0`, '0 0'] }, 220, { easing: FRENO });
      s.son('tiembla'); an(a.el, { translate: ['0 0', '-3px 0', '3px 0', '0 0'] }, 90, { iterations: 7 }); await w(650);
      s.son('pum'); const f = s.pieza(D.fogonazo, a.x + l * s.t * .52, a.y, s.t * .8); an(f, { scale: [.2, 1.2, .9], opacity: [1, 1, 0] }, 260, { fill: 'forwards' });
      s.texto('¡Pum!', a.x + l * s.t * .7, a.y + s.t * .8, '#ffa02e'); s.chorro(6, D.humo, a.x + l * s.t * .6, a.y, { vx: [-40, 40], vy: [-90, -30], g: -20, an: [14, 26], crece: 1, dur: [.7, 1.1] });
      an(p, { translate: ['0 0', `${l * s.t * .5}px ${-s.t * .4}px`, `${l * s.t * 1.1}px ${s.t * 1.8}px`], rotate: [p.style.rotate, parseFloat(p.style.rotate) + l * 200 + 'deg', parseFloat(p.style.rotate) + l * 480 + 'deg'], opacity: [1, 1, 0] }, 800, { fill: 'forwards' });
      await s.cae(a, -l);
    },
    async llorar(s, a) {
      s.son('llanto'); an(a.el, { translate: ['0 0', '0 4px', '0 0'], rotate: ['-5deg', '5deg', '-5deg'] }, 260, { iterations: 7 });
      for (const l of [-1, 1]) s.chorro(17, D.gota, a.x + l * s.t * .2, a.y - s.t * .05, { vx: l > 0 ? [90, 190] : [-190, -90], vy: [-230, -150], g: 900, cada: 85, an: [14, 24], giro: 0, dur: [.7, .9] });
      await w(2150);
    },
    async risa(s, a) {
      s.son('risa'); an(a.el, { rotate: ['0deg', '-14deg', '12deg', '0deg'], translate: ['0 0', '0 -9px', '0 3px', '0 0'] }, 340, { iterations: 5 });
      for (let i = 0; i < 6; i++) { const l = i % 2 ? 1 : -1; s.texto('JA', a.x + l * s.t * rnd(.75, 1.15), a.y + s.t * rnd(-.25, .75), ['#f3dc6b', '#c3a2ff', '#ffa02e'][i % 3]); await w(230); }
      await w(500);
    },
    async fuego(s, a) {
      s.son('fuego');
      for (const [x, y, q] of [[-.55, -.12, 1], [.55, -.12, 1], [0, -.62, 1.5], [-.32, -.4, 1.3], [.34, -.4, 1.3]]) { const f = s.pieza(D.llama, a.x + x * s.t, a.y + y * s.t, s.t * q, 'emo-llama', false); an(f, { scale: ['.2 0', '1 1.1'] }, 260, { easing: REBOTE }); an(f, { rotate: ['-5deg', '6deg', '-5deg'], translate: ['0 0', '0 -5px', '0 0'] }, rnd(210, 330), { iterations: 9 }); }
      an(a.el, { translate: ['0 0', '0 -6px', '0 0'], rotate: ['-4deg', '4deg', '-4deg'] }, 420, { iterations: 5 });
      s.chorro(16, D.chispa, a.x, a.y, { vx: [-120, 120], vy: [-240, -90], g: 60, cada: 100, an: [8, 16], dur: [.6, 1] });
      for (const [x, q] of [[-.34, .5], [.36, .55], [0, .42]]) { const f = s.pieza(D.llama, a.x + x * s.t, a.y + s.t * .42, s.t * q, 'emo-llama'); an(f, { scale: ['.2 0', '1 1'] }, 260, { easing: REBOTE }); an(f, { rotate: ['6deg', '-6deg', '6deg'] }, rnd(210, 330), { iterations: 9 }); }
      await w(1800); for (const f of s.g.querySelectorAll('.emo-llama')) an(f, { opacity: [1, 0], scale: ['1 1', '.7 .2'] }, 220, { fill: 'forwards' }); await w(200);
    },
    async fiesta(s, a) {
      s.son('fiesta'); an(a.el, { translate: ['0 0', `0 ${-s.t * .3}px`, '0 0'], rotate: ['0deg', '180deg', '360deg'] }, 520, { iterations: 3 });
      const c = color(['#ffa02e', '#c3a2ff', '#58c7a0', '#ff5470', '#f3dc6b', '#6aa5f8']);
      s.chorro(30, c, a.x, a.y, { vx: [-380, 380], vy: [-420, -60], g: 780, an: [9, 18], giro: 700, dur: [1.2, 1.8] }); await w(520);
      s.chorro(16, c, a.x, a.y, { vx: [-260, 260], vy: [-340, -60], g: 780, an: [9, 18], giro: 700, dur: [1, 1.4] }); await w(1250);
    },
    async disparo(s, a, b) {
      const dx = b.x - a.x, dy = b.y - a.y, l = Math.sign(dx) || 1, ang = Math.atan2(dy, dx), ux = Math.cos(ang), uy = Math.sin(ang), gr = ang * 180 / Math.PI;
      const p = s.pieza(D.pistola, a.x + ux * s.t * .8, a.y + uy * s.t * .8, s.t * .74, 'emo-peg'); p.style.rotate = gr + 'deg'; p.style.scale = l > 0 ? '1 1' : '1 -1';
      an(p, { rotate: [gr - l * 120 + 'deg', gr + l * 10 + 'deg', gr + 'deg'], opacity: [0, 1, 1] }, 300, { easing: FRENO });
      s.son('tiembla'); an(b.el, { translate: ['0 0', '-3px 0', '3px 0', '0 0'] }, 90, { iterations: 6 }); await w(560);
      s.son('pum'); const bx = a.x + ux * s.t * 1.25, by = a.y + uy * s.t * 1.25 - s.t * .12, f = s.pieza(D.fogonazo, bx, by, s.t * .62); an(f, { scale: [.2, 1.2, .9], opacity: [1, 1, 0] }, 220, { fill: 'forwards' });
      an(p, { translate: ['0 0', `${-ux * s.t * .3}px ${-uy * s.t * .3}px`, '0 0'], rotate: [gr + 'deg', gr - l * 34 + 'deg', gr + 'deg'] }, 420, { easing: FRENO });
      const d = Math.max(0, Math.hypot(b.x - bx, b.y - by) - s.t * .35), q = s.pieza(D.bala, bx, by, s.t * .42); q.style.rotate = gr + 'deg';
      await an(q, { translate: ['0 0', `${ux * d}px ${uy * d}px`] }, Math.max(90, d / 2.4), { fill: 'forwards' }).finished; q.remove();
      s.texto('¡Pum!', b.x, b.y + s.t * .85, '#ffa02e'); s.chorro(7, D.chispa, b.x - ux * s.t * .4, b.y, { vx: [-220, 220], vy: [-240, 30], g: 700, an: [12, 22], dur: [.5, .8] });
      s.chorro(6, D.humo, a.x + ux * s.t * 1.15, a.y, { vx: [-20, 20], vy: [-70, -30], g: -20, an: [12, 22], crece: 1, cada: 130, dur: [.7, 1] });
      await s.cae(b, l); an(p, { opacity: [1, 0] }, 150, { fill: 'forwards' });
    },
    async tomate(s, a, b) {
      const l = Math.sign(b.x - a.x) || 1, p = await s.tira(D.tomate, a, b, s.t * .5, 480); p.remove(); s.son('plof'); golpe(b, l, s.t);
      const m = s.pieza(D.mancha, b.x, b.y, s.t * 1.1); an(m, [{ scale: .2 }, { scale: 1.15, offset: .12 }, { scale: 1, offset: .2 }, { scale: 1, translate: '0 0', offset: .45 }, { scale: '.92 1.12', translate: `0 ${s.t * .35}px`, opacity: 1, offset: .85 }, { scale: '.9 1.15', translate: `0 ${s.t * .45}px`, opacity: 0 }], 1700, { fill: 'forwards' });
      s.chorro(12, color(['#ff5470', '#ff7f93', '#d93352']), b.x, b.y, { vx: [-260, 260], vy: [-260, 60], g: 900, an: [7, 15], dur: [.6, .9] }); await w(1650);
    },
    async bofetada(s, a, b) {
      const l = Math.sign(b.x - a.x) || 1, p = s.pieza(D.mano, b.x - l * s.t * .95, b.y, s.t * .95, 'emo-peg'); p.style.scale = l > 0 ? '-1 1' : '1 1';
      an(a.el, { translate: ['0 0', `${l * s.t * .25}px 0`, '0 0'] }, 500); s.son('lanza');
      an(p, [{ translate: `${a.x - b.x + l * s.t * .95}px 0`, rotate: '0deg', opacity: 0 }, { translate: `${-l * s.t * .35}px 0`, rotate: -l * 42 + 'deg', opacity: 1, offset: .55 }, { translate: `${-l * s.t * .45}px 0`, rotate: -l * 50 + 'deg', offset: .8, easing: CAIDA }, { translate: `${l * s.t * .75}px 0`, rotate: l * 38 + 'deg' }], 620, { fill: 'forwards' }); await w(570);
      s.son('zas'); s.texto('¡Zas!', b.x + l * s.t * .2, b.y + s.t * .9, '#c3a2ff'); an(p, { opacity: [1, 0] }, 200, { delay: 120, fill: 'forwards' });
      an(b.el, { translate: ['0 0', `${l * s.t * .45}px 0`, '0 0'], rotate: ['0deg', l * 720 + 'deg', l * 1080 + 'deg'] }, 1000, { easing: FRENO });
      s.chorro(8, D.chispa, b.x, b.y, { vx: [-220, 220], vy: [-260, -20], g: 800, an: [12, 22], dur: [.6, 1] }); await w(1000);
      an(b.el, { rotate: ['0deg', '8deg', '-8deg', '4deg', '0deg'] }, 500); await w(480);
    },
    async bomba(s, a, b) {
      const p = await s.tira(D.bomba, a, b, s.t * .6, 560, 360); s.son('mecha');
      an(p, { scale: [1, 1.18, 1] }, 160, { iterations: 4 }); s.chorro(8, D.chispa, b.x + s.t * .25, b.y - s.t * .25, { vx: [-60, 60], vy: [-110, -30], g: 200, cada: 75, an: [8, 14], dur: [.3, .5] });
      an(b.el, { translate: ['0 0', '-3px 0', '3px 0', '0 0'] }, 80, { iterations: 8 }); await w(660); p.remove();
      s.son('bum'); const f = s.pieza(D.fogonazo, b.x, b.y, s.t * 2.5); an(f, { scale: [.1, 1.15, 1], rotate: ['0deg', '14deg', '20deg'], opacity: [1, 1, 0] }, 480, { fill: 'forwards' });
      s.texto('¡Bum!', b.x, b.y + s.t * .9, '#ff5470'); b.el.classList.add('emo-negro');
      an(b.el, { translate: ['0 0', `0 ${-s.t * .9}px`, '0 0', `0 ${-s.t * .12}px`, '0 0'], rotate: ['0deg', '300deg', '360deg', '360deg', '360deg'] }, 900, { easing: 'ease-out' });
      s.chorro(14, D.humo, b.x, b.y, { vx: [-190, 190], vy: [-150, 60], g: -30, an: [26, 48], crece: .8, dur: [.8, 1.4] }); await w(1650); b.el.classList.remove('emo-negro');
    },
    async beso(s, a, b) {
      const dx = b.x - a.x, dy = b.y - a.y, l = Math.sign(dx) || 1, p = s.pieza(D.labios, a.x, a.y, s.t * .6, 'emo-peg'), f = [];
      for (let k = 0; k <= 14; k++) { const q = k / 14; f.push({ translate: `${dx * q}px ${dy * q + Math.sin(q * Math.PI * 2) * s.t * .3}px`, rotate: Math.sin(q * 9) * 14 + 'deg', scale: Math.min(1, .3 + q * 2.500) }); }
      an(a.el, { rotate: ['0deg', l * 16 + 'deg', '0deg'] }, 500); s.son('sale');
      const q = an(p, f, 850, { fill: 'forwards', easing: 'ease-in-out' });
      for (let i = 0; i < 4; i++) { await w(170); s.chorro(1, D.corazon, a.x + dx * (i + 1) / 5, a.y + dy * (i + 1) / 5, { vx: [-20, 20], vy: [-30, 10], g: 120, an: [14, 22], giro: 40, dur: [.6, .9] }); }
      await q.finished; s.son('beso'); b.el.classList.add('emo-rubor'); s.texto('¡Muac!', b.x, b.y + s.t * .88, '#ff7f93'); an(b.el, { scale: ['1 1', '1.25 .8', '.9 1.15', '1 1'] }, 450);
      s.chorro(12, D.corazon, b.x, b.y, { vx: [-210, 210], vy: [-250, -30], g: 480, an: [14, 30], giro: 60, dur: [.9, 1.3] }); await w(1350); p.remove(); b.el.classList.remove('emo-rubor');
    },
    async corona(s, a, b) {
      const arriba = { x: b.x, y: b.y - s.t * .62 }, p = await s.tira(D.corona, a, arriba, s.t * .72, 620, 360); s.son('brillo');
      an(p, { translate: [`${arriba.x - a.x}px ${arriba.y - a.y}px`, `${arriba.x - a.x}px ${arriba.y - a.y - 10}px`, `${arriba.x - a.x}px ${arriba.y - a.y}px`] }, 500, { fill: 'forwards', iterations: 3 });
      an(b.el, { translate: ['0 0', '0 -10px', '0 0'] }, 500, { iterations: 3 }); an(a.el, { rotate: ['0deg', '34deg', '34deg', '0deg'], translate: ['0 0', `0 ${s.t * .16}px`, `0 ${s.t * .16}px`, '0 0'] }, 1300);
      const rayos = s.pieza(D.fogonazo, b.x, b.y, s.t * 1.9, 'emo-halo', false); an(rayos, { rotate: ['0deg', '120deg'], opacity: [0, .9, .9, 0] }, 1600, { fill: 'both' });
      s.chorro(14, D.chispa, b.x, b.y - s.t * .3, { vx: [-200, 200], vy: [-220, -20], g: 420, cada: 70, an: [10, 22], dur: [.8, 1.1] }); await w(1550); p.remove();
    }
  };

  /* ---------- cola: nadie actúa en dos a la vez ---------- */
  const ocupados = new Set(), cola = [];
  function lanzar(o, jugadores, { suena = false, raiz = document } = {}) {
    const de = jugadores.find(j => j.id === o.de), a = o.a == null ? null : jugadores.find(j => j.id === o.a);
    if (!de || !Object.hasOwn(HACE, o.tipo) || CONTRA.some(x => x[0] === o.tipo) !== !!a || document.hidden || cola.length > 7) return;
    cola.push({ tipo: o.tipo, quienes: a ? [de, a] : [de], suena, raiz }); sigue();
  }
  function sigue() {
    const espera = new Set(ocupados);
    for (const x of [...cola]) {
      const ids = x.quienes.map(j => j.id), libre = !ids.some(i => espera.has(i)); ids.forEach(i => espera.add(i));
      if (libre) { cola.splice(cola.indexOf(x), 1); actuar(x, ids); }
    }
  }
  async function actuar(x, ids) {
    ids.forEach(i => ocupados.add(i));
    const s = escenario(x.raiz.isConnected === false ? document : x.raiz, x.suena), as = x.quienes.map(s.actor), [a, b] = as;
    try {
      if (b) { // que no se tapen si sus iconos están pegados
        const hueco = Math.min(s.t * 2.9, innerWidth - s.t * 1.6); if (b.x === a.x) b.x += .1;
        if (Math.abs(b.x - a.x) < hueco) { const l = Math.sign(b.x - a.x), m = Math.min(innerWidth - s.t * .8 - hueco / 2, Math.max(s.t * .8 + hueco / 2, (a.x + b.x) / 2)); a.x = m - l * hueco / 2; b.x = m + l * hueco / 2; }
      }
      await s.entra(...as);
      if (quieto) { s.pieza(dibujoDe(x.tipo), as.at(-1).x, as.at(-1).y + s.t * .55, s.t * .6, 'emo-peg'); s.son({ tiro: 'pum', disparo: 'pum', bomba: 'bum', tomate: 'plof', bofetada: 'zas', llorar: 'llanto', corona: 'brillo' }[x.tipo] || x.tipo); await w(1500); }
      else await HACE[x.tipo](s, a, b);
      await s.sale(...as);
    } catch (e) { console.error(e); } finally {
      s.g.remove(); for (const q of as) q.icono?.classList.remove('emo-ido');
      ids.forEach(i => ocupados.delete(i)); sigue();
    }
  }

  /* ---------- panel para elegir ---------- */
  let panel = null, para = null, partida = null, hasta = 0;
  const cerrar = () => { const b = panel; panel = null; b?.remove(); $$('[data-emotes]').forEach(x => x.setAttribute('aria-expanded', 'false')); };
  function pintar() {
    const e = partida(), mio = para === yo.id, j = e.jugadores.find(x => x.id === para);
    panel.innerHTML = `<header><h2>${mio ? 'Tú solo' : 'Contra ' + h(j.nombre)}</h2><button type="button" class="quitar" data-emo-cerrar aria-label="Cerrar emotes">${I.x}</button></header>
      <div class="emo-para" role="group" aria-label="A quién">${[...e.jugadores].sort((x, y) => (y.id === yo.id) - (x.id === yo.id)).map(x => `<button type="button" data-emo-para="${x.id}" aria-pressed="${x.id === para}">${avatar(x)}<span>${x.id === yo.id ? 'Yo' : h(x.nombre)}</span></button>`).join('')}</div>
      <div class="emos">${botones(mio ? PROPIOS : CONTRA)}</div>`;
    frenar();
  }
  function frenar() { const q = hasta - Date.now(), g = panel && $('.emos', panel); if (!g) return; g.classList.toggle('espera', q > 0); if (q > 0) setTimeout(frenar, q + 10); }
  function abrir(estado, quien) {
    if (!estado()?.jugadores.some(j => j.id === yo.id)) return aviso('Solo los jugadores de la partida pueden mandar emotes.');
    partida = estado; para = quien ?? yo.id;
    if (!panel) { panel = document.createElement('section'); panel.className = 'emo-panel'; panel.setAttribute('aria-label', 'Emotes'); document.body.append(panel); $$('[data-emotes]').forEach(x => x.setAttribute('aria-expanded', 'true')); }
    pintar();
  }
  async function mandar(tipo, a) {
    if (Date.now() < hasta) return;
    hasta = Date.now() + 1600; frenar(); if (navigator.vibrate) navigator.vibrate(20);
    try { await enviar(`/partidas/${partida().id}/emote`, { tipo, a }); } catch (x) { if (x.estado !== 429) aviso(x.message, true); }
  }
  document.addEventListener('click', ev => {
    if (!panel) return; const b = ev.target.closest('button');
    if (!panel.contains(ev.target)) { if (!b?.matches('[data-emotes], [data-para]')) cerrar(); return; }
    if (!b) return;
    if ('emoCerrar' in b.dataset) { cerrar(); $$('[data-emotes]').find(x => x.offsetParent)?.focus(); }
    else if (b.dataset.emoPara) { para = +b.dataset.emoPara; pintar(); $(`[data-emo-para="${para}"]`, panel).focus(); }
    else if (b.dataset.emote) { mandar(b.dataset.emote, para === yo.id ? null : para); if (document.body.dataset.p === 'pantalla') cerrar(); }
  }, true);
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && panel) { cerrar(); $$('[data-emotes]').find(x => x.offsetParent)?.focus(); } });

  return { lanzar, abrir, cerrar, abierto: () => !!panel, mandarSolo(estado, tipo) { partida = estado; return mandar(tipo, null); }, botones, PROPIOS, CONTRA };
})();
