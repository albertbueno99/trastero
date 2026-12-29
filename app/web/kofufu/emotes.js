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
    bandera: caja('<path d="M11 5v55" fill="none" stroke-width="5"/><path d="M11 9q12-6 24 0t24 0v26q-12 6-24 0t-24 0z" fill="#ffa02e"/><path d="M11 22q12-6 24 0t24 0" fill="none" stroke="#fff6c9" stroke-width="4"/>'),
    dormir: caja('<circle cx="27" cy="37" r="22" fill="#f3dc6b"/><path d="M13 35q4 4 8 0M29 35q4 4 8 0" fill="none" stroke-width="3.500"/><circle cx="25" cy="47" r="3.500" fill="#190a3a" stroke="none"/><path d="M44 6h14L44 22h14" fill="none" stroke="#c3a2ff" stroke-width="5"/>'),
    zeta: '<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="M14 12h36L14 52h36" stroke="#190a3a" stroke-width="15"/><path d="M14 12h36L14 52h36" stroke="#c3a2ff" stroke-width="8"/></svg>',
    yunque: caja('<path d="M2 18h58v10H45q-7 3-7 11h6l6 16H14l6-16h6q0-8-9-11h-5Q5 26 2 18z" fill="#9a90b8"/><path d="M10 23h44" fill="none" stroke="#fff" stroke-width="3"/>'),
    palmas: caja(`<g transform="translate(-3 12) scale(.62) rotate(-14 32 32)"><path d="M18 33V13a4 4 0 0 1 8 0V8a4 4 0 0 1 8 0v4a4 4 0 0 1 8 0v7a4 4 0 0 1 8 0v22c0 11-7 18-17 18-9 0-13-4-17-11L6 37c-3-6 4-9 7-5z" fill="#ffd9a8"/></g><g transform="translate(67 12) scale(-.62 .62) rotate(-14 32 32)"><path d="M18 33V13a4 4 0 0 1 8 0V8a4 4 0 0 1 8 0v4a4 4 0 0 1 8 0v7a4 4 0 0 1 8 0v22c0 11-7 18-17 18-9 0-13-4-17-11L6 37c-3-6 4-9 7-5z" fill="#ffd9a8"/></g><path d="M32 4v9M20 7l4 8M44 7l-4 8" fill="none" stroke="#f3dc6b" stroke-width="4"/>`),
    tiro: caja(`<path d="M60 20H25v12h15l3 7h6l-3 16h13l-2-18 4-5z" fill="#c3a2ff"/><path d="M41 39q-6 1-8-7" fill="none"/><path d="${estrella(8, 30, 14)}" fill="#ffa02e" transform="translate(-4 8) scale(.56)"/>`)
  };
  const PROPIOS = [['corazones', 'Corazones', D.corazon], ['tiro', 'Me pego un tiro', D.tiro], ['llorar', 'Llorar', D.llanto], ['risa', 'Reírme', D.risa], ['fuego', 'En llamas', D.llama], ['fiesta', 'Fiesta', D.fiesta], ['bandera', 'Bandera', D.bandera], ['dormir', 'Dormirme', D.dormir]];
  const CONTRA = [['disparo', 'Disparar', D.pistola], ['tomate', 'Tomatazo', D.tomate], ['bofetada', 'Bofetada', D.mano], ['bomba', 'Bomba', D.bomba], ['beso', 'Beso', D.labios], ['corona', 'Corona', D.corona], ['yunque', 'Yunque', D.yunque], ['aplauso', 'Aplaudir', D.palmas]];
  const dibujoDe = t => [...PROPIOS, ...CONTRA].find(x => x[0] === t)?.[2];
  const botones = v => v.map(([t, n, d]) => `<button type="button" class="emo" data-emote="${t}">${d}<span>${n}</span></button>`).join('');

  /* ---------- banderas: dibujadas aquí, porque los emojis de bandera no se ven en Windows ---------- */
  const fr = (dir, spec) => { const p = spec.split(' ').map(x => x.split('*')), tot = p.reduce((n, x) => n + +(x[1] || 1), 0); let o = 0; return p.map(([c, k = 1]) => { const a = o / tot, b = (o += +k) / tot; return dir === 'h' ? `<rect x="0" y="${(a * 40).toFixed(2)}" width="60" height="${((b - a) * 40 + .3).toFixed(2)}" fill="${c}"/>` : `<rect x="${(a * 60).toFixed(2)}" y="0" width="${((b - a) * 60 + .3).toFixed(2)}" height="40" fill="${c}"/>`; }).join(''); };
  const liso = c => `<rect width="60" height="40" fill="${c}"/>`, disco = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const astro = (x, y, r, c, hueco) => `<path d="${Array.from({ length: 10 }, (_, i) => { const a = i / 5 * Math.PI, q = i % 2 ? r * .42 : r; return (i ? 'L' : 'M') + (x + Math.sin(a) * q).toFixed(1) + ' ' + (y - Math.cos(a) * q).toFixed(1); }).join('')}z" ${hueco ? `fill="none" stroke="${c}" stroke-width="1.6"` : `fill="${c}"`}/>`;
  const nordica = (f, c, c2) => liso(f) + `<path d="M16 0h10v15h34v10H26v15H16V25H0V15h16z" fill="${c}"/>` + (c2 ? `<path d="M18.500 0h5v17.500H60v5H23.500V40h-5V22.500H0v-5h18.500z" fill="${c2}"/>` : '');
  const aspas = (c, g) => `<path d="M0 0l60 40M60 0L0 40" stroke="${c}" stroke-width="${g}"/>`, cruz = (c, g) => `<path d="M30 0v40M0 20h60" stroke="${c}" stroke-width="${g}"/>`;
  const SENYERA = fr('h', '#fcdd09 #da121a #fcdd09 #da121a #fcdd09 #da121a #fcdd09 #da121a #fcdd09');
  const pico = (c, an = 24) => `<path d="M0 0l${an} 20L0 40z" fill="${c}"/>`, caja2 = (x, y, an, al, c) => `<rect x="${x}" y="${y}" width="${an}" height="${al}" fill="${c}"/>`;
  const luna = (x, y, r, c) => `<path d="M${x + r * .45} ${y - r * .87}a${r} ${r} 0 1 0 0 ${r * 1.74}a${r * .9} ${r * .9} 0 1 1 0 ${-r * 1.74}z" fill="${c}"/>`;
  const UNION = `<g transform="scale(.5)">${liso('#012169') + aspas('#fff', 8) + aspas('#c8102e', 3) + cruz('#fff', 12) + cruz('#c8102e', 7)}</g>`;
  const BASE = [
    ['es', 'España', fr('h', '#c60b1e #ffc400*2 #c60b1e')], ['fr', 'Francia', fr('v', '#0055a4 #fff #ef4135')], ['it', 'Italia', fr('v', '#009246 #fff #ce2b37')], ['de', 'Alemania', fr('h', '#111 #dd0000 #ffce00')],
    ['pt', 'Portugal', fr('v', '#006600*2 #ff0000*3') + disco(24, 20, 6, '#ffe000')], ['gb', 'Reino Unido', liso('#012169') + aspas('#fff', 8) + aspas('#c8102e', 3) + cruz('#fff', 12) + cruz('#c8102e', 7)],
    ['us', 'EE. UU.', fr('h', '#b22234 #fff #b22234 #fff #b22234 #fff #b22234') + '<rect width="26" height="22.900" fill="#3c3b6e"/>' + [[6, 6], [13, 6], [20, 6], [9.500, 11.500], [16.500, 11.500], [6, 17], [13, 17], [20, 17]].map(([x, y]) => disco(x, y, 1.500, '#fff')).join('')],
    ['mx', 'México', fr('v', '#006847 #fff #ce1126') + disco(30, 20, 4, '#8a5a2b')], ['ar', 'Argentina', fr('h', '#74acdf #fff #74acdf') + disco(30, 20, 4, '#f6b40e')], ['co', 'Colombia', fr('h', '#fcd116*2 #003893 #ce1126')],
    ['ve', 'Venezuela', fr('h', '#ffcc00 #00247d #cf142b')], ['cl', 'Chile', fr('h', '#fff #d52b1e') + '<rect width="20" height="20" fill="#0039a6"/>' + astro(10, 10, 6, '#fff')], ['pe', 'Perú', fr('v', '#d91023 #fff #d91023')],
    ['br', 'Brasil', liso('#009c3b') + '<path d="M30 5l24 15-24 15L6 20z" fill="#ffdf00"/>' + disco(30, 20, 7.500, '#002776')], ['ie', 'Irlanda', fr('v', '#169b62 #fff #ff883e')], ['nl', 'Países Bajos', fr('h', '#ae1c28 #fff #21468b')],
    ['be', 'Bélgica', fr('v', '#111 #fae042 #ed2939')], ['ch', 'Suiza', liso('#d52b1e') + '<path d="M26 9h8v7h7v8h-7v7h-8v-7h-7v-8h7z" fill="#fff"/>'], ['se', 'Suecia', nordica('#006aa7', '#fecc00')], ['no', 'Noruega', nordica('#ba0c2f', '#fff', '#00205b')],
    ['dk', 'Dinamarca', nordica('#c8102e', '#fff')], ['fi', 'Finlandia', nordica('#fff', '#003580')], ['pl', 'Polonia', fr('h', '#fff #dc143c')], ['ua', 'Ucrania', fr('h', '#0057b7 #ffd700')], ['ro', 'Rumanía', fr('v', '#002b7f #fcd116 #ce1126')],
    ['ma', 'Marruecos', liso('#c1272d') + astro(30, 20, 9, '#006233', true)], ['jp', 'Japón', liso('#fff') + disco(30, 20, 11, '#bc002d')], ['cn', 'China', liso('#de2910') + astro(13, 12, 7, '#ffde00')],
    ['ca', 'Canadá', fr('v', '#f00 #fff*2 #f00') + '<path d="M30 7l3 7 6-2-2 7 6 2-7 5 1 5-7-2-7 2 1-5-7-5 6-2-2-7 6 2z" fill="#f00"/>'],
    ['an', 'Andalucía', fr('h', '#006633 #fff #006633')], ['as', 'Asturias', liso('#0066ff') + '<path d="M27 7h6v8h8v6h-8v13h-6V21h-8v-6h8z" fill="#ffcc00"/>'], ['ic', 'Canarias', fr('v', '#fff #0768a9 #ffcc00')], ['ct', 'Cataluña', SENYERA],
    ['pv', 'Euskadi', liso('#d52b1e') + aspas('#009b48', 5) + cruz('#fff', 5)], ['ga', 'Galicia', liso('#fff') + '<path d="M0 0l60 40" stroke="#0099cc" stroke-width="9"/>'], ['md', 'Madrid', liso('#c60b1e') + [[15, 14], [25, 14], [35, 14], [45, 14], [20, 26], [30, 26], [40, 26]].map(([x, y]) => astro(x, y, 4, '#fff')).join('')], ['va', 'Valencia', SENYERA + '<rect width="15" height="40" fill="#0f47af"/>'],
    ['pirata', 'Pirata', liso('#111') + '<path d="M15 9l30 24M45 9L15 33" stroke="#fff" stroke-width="4" stroke-linecap="round"/>' + disco(30, 18, 9, '#fff') + '<rect x="25" y="24" width="10" height="6" fill="#fff"/>' + disco(26.500, 18, 2.500, '#111') + disco(33.500, 18, 2.500, '#111')],
    ['arcoiris', 'Arcoíris', fr('h', '#e40303 #ff8c00 #ffed00 #008026 #004dff #750787')], ['meta', 'De cuadros', liso('#fff') + Array.from({ length: 24 }, (_, i) => (i % 6 + (i / 6 | 0)) % 2 ? '' : `<rect x="${i % 6 * 10}" y="${(i / 6 | 0) * 10}" width="10" height="10" fill="#111"/>`).join('')], ['blanca', 'Me rindo', liso('#fff')]
  ];
  const MAS = [
    ['il', 'Israel', liso('#fff') + caja2(0, 5, 60, 5, '#0038b8') + caja2(0, 30, 60, 5, '#0038b8') + '<path d="M30 13l6.060 10.500H23.940zM30 27l6.060-10.500H23.940z" fill="none" stroke="#0038b8" stroke-width="1.600"/>'],
    ['ps', 'Palestina', fr('h', '#111 #fff #007a3d') + pico('#ce1126', 22)], ['ru', 'Rusia', fr('h', '#fff #0039a6 #d52b1e')], ['at', 'Austria', fr('h', '#ed2939 #fff #ed2939')], ['hu', 'Hungría', fr('h', '#ce2939 #fff #477050')],
    ['bg', 'Bulgaria', fr('h', '#fff #00966e #d62612')], ['lt', 'Lituania', fr('h', '#fdb913 #006a44 #c1272d')], ['lv', 'Letonia', fr('h', '#9e3039*2 #fff #9e3039*2')], ['ee', 'Estonia', fr('h', '#0072ce #111 #fff')], ['lu', 'Luxemburgo', fr('h', '#ed2939 #fff #00a1de')],
    ['cz', 'Chequia', fr('h', '#fff #d7141a') + pico('#11457e', 28)], ['sk', 'Eslovaquia', fr('h', '#fff #0b4ea2 #ee1c25') + '<path d="M12 11h12v11q0 6-6 9-6-3-6-9z" fill="#ee1c25" stroke="#fff" stroke-width="1.500"/>'],
    ['si', 'Eslovenia', fr('h', '#fff #005da4 #ed1c24') + '<path d="M10 6h10v9q0 5-5 7-5-2-5-7z" fill="#005da4" stroke="#ed1c24"/>'], ['hr', 'Croacia', fr('h', '#f00 #fff #171796') + '<rect x="24" y="12" width="12" height="14" fill="#fff" stroke="#f00"/>' + caja2(24, 12, 4, 4.700, '#f00') + caja2(32, 12, 4, 4.700, '#f00') + caja2(28, 16.700, 4, 4.700, '#f00') + caja2(24, 21.300, 4, 4.700, '#f00') + caja2(32, 21.300, 4, 4.700, '#f00')],
    ['rs', 'Serbia', fr('h', '#c6363c #0c4076 #fff') + '<path d="M15 10h10v10q0 5-5 7-5-2-5-7z" fill="#c6363c" stroke="#fff"/>'],
    ['gr', 'Grecia', fr('h', '#0d5eaf #fff #0d5eaf #fff #0d5eaf #fff #0d5eaf #fff #0d5eaf') + caja2(0, 0, 22, 22.200, '#0d5eaf') + '<path d="M11 0v22.200M0 11.100h22" stroke="#fff" stroke-width="4.400"/>'],
    ['tr', 'Turquía', liso('#e30a17') + luna(22, 20, 9, '#fff') + astro(35, 20, 4.500, '#fff')], ['is', 'Islandia', nordica('#02529c', '#fff', '#dc1e35')], ['sco', 'Escocia', liso('#005eb8') + aspas('#fff', 6)], ['eng', 'Inglaterra', liso('#fff') + cruz('#ce1124', 7)],
    ['ad', 'Andorra', fr('v', '#10069f #fedd00 #d50032') + disco(30, 20, 4, '#c7a15a')], ['mc', 'Mónaco', fr('h', '#ce1126 #fff')], ['mt', 'Malta', fr('v', '#fff #cf142b')], ['am', 'Armenia', fr('h', '#d90012 #0033a0 #f2a800')],
    ['ge', 'Georgia', liso('#fff') + cruz('#f00', 6) + [[13, 9], [47, 9], [13, 31], [47, 31]].map(([x, y]) => `<path d="M${x - 3.500} ${y}h7M${x} ${y - 3.500}v7" stroke="#f00" stroke-width="2.200"/>`).join('')],
    ['ue', 'Unión Europea', liso('#003399') + Array.from({ length: 12 }, (_, i) => astro(30 + Math.sin(i / 6 * Math.PI) * 11, 20 - Math.cos(i / 6 * Math.PI) * 11, 2, '#fc0')).join('')],
    ['bo', 'Bolivia', fr('h', '#d52b1e #f9e300 #007934')], ['ec', 'Ecuador', fr('h', '#ffdd00*2 #034ea2 #ed1c24') + disco(30, 20, 4, '#8a5a2b')], ['py', 'Paraguay', fr('h', '#d52b1e #fff #0038a8') + disco(30, 20, 3.500, '#f6b40e')],
    ['uy', 'Uruguay', fr('h', '#fff #0038a8 #fff #0038a8 #fff #0038a8 #fff #0038a8 #fff') + caja2(0, 0, 22, 22.200, '#fff') + disco(11, 11, 6, '#fcd116')], ['cu', 'Cuba', fr('h', '#002a8f #fff #002a8f #fff #002a8f') + pico('#cf142b', 26) + astro(9, 20, 4.500, '#fff')],
    ['rd', 'Rep. Dominicana', caja2(0, 0, 30, 20, '#002d62') + caja2(30, 0, 30, 20, '#ce1126') + caja2(0, 20, 30, 20, '#ce1126') + caja2(30, 20, 30, 20, '#002d62') + cruz('#fff', 7)], ['pr', 'Puerto Rico', fr('h', '#ed0000 #fff #ed0000 #fff #ed0000') + pico('#0050f0', 26) + astro(9, 20, 4.500, '#fff')],
    ['cr', 'Costa Rica', fr('h', '#002b7f #fff #ce1126*2 #fff #002b7f')], ['pa', 'Panamá', liso('#fff') + caja2(30, 0, 30, 20, '#d21034') + caja2(0, 20, 30, 20, '#005293') + astro(15, 10, 4, '#005293') + astro(45, 30, 4, '#d21034')],
    ['hn', 'Honduras', fr('h', '#00bce4 #fff #00bce4') + [[22, 17], [38, 17], [30, 20], [22, 23], [38, 23]].map(([x, y]) => astro(x, y, 2, '#00bce4')).join('')], ['sv', 'El Salvador', fr('h', '#0f47af #fff #0f47af') + disco(30, 20, 3.500, '#c9a227')],
    ['ni', 'Nicaragua', fr('h', '#0067c6 #fff #0067c6') + '<path d="M30 16.500l4 6.500h-8z" fill="#c9a227"/>'], ['gt', 'Guatemala', fr('v', '#4997d0 #fff #4997d0') + disco(30, 20, 4, '#6c9a3c')], ['jm', 'Jamaica', liso('#009b3a') + '<path d="M0 0l30 20L0 40zM60 0L30 20l30 20z" fill="#111"/>' + aspas('#fed100', 6)],
    ['in', 'India', fr('h', '#ff9933 #fff #138808') + '<circle cx="30" cy="20" r="5" fill="none" stroke="#000080" stroke-width="1.500"/>'], ['pk', 'Pakistán', liso('#01411c') + caja2(0, 0, 15, 40, '#fff') + luna(35, 20, 9, '#fff') + astro(42, 14, 3, '#fff')],
    ['kr', 'Corea del Sur', liso('#fff') + disco(30, 20, 8, '#cd2e3a') + '<path d="M22 20a8 8 0 0 0 16 0a4 4 0 0 0-8 0a4 4 0 0 1-8 0z" fill="#0047a0"/><path d="M10 9l7-5M43 4l7 5M10 31l7 5M43 36l7-5" stroke="#111" stroke-width="3"/>'],
    ['id', 'Indonesia', fr('h', '#ce1126 #fff')], ['th', 'Tailandia', fr('h', '#a51931 #f4f5f8 #2d2a4a*2 #f4f5f8 #a51931')], ['vn', 'Vietnam', liso('#da251d') + astro(30, 20, 9, '#ff0')], ['ph', 'Filipinas', fr('h', '#0038a8 #ce1126') + pico('#fff', 26) + disco(9, 20, 3.500, '#fcd116')],
    ['au', 'Australia', liso('#00008b') + UNION + astro(15, 30, 5, '#fff') + [[45, 9], [52, 18], [45, 32], [39, 20]].map(([x, y]) => astro(x, y, 2.600, '#fff')).join('')], ['nz', 'Nueva Zelanda', liso('#00247d') + UNION + [[45, 9], [52, 17], [45, 31], [39, 19]].map(([x, y]) => astro(x, y, 3.600, '#fff') + astro(x, y, 2.200, '#cc142b')).join('')],
    ['sa', 'Arabia Saudí', liso('#006c35') + '<path d="M14 14h32M18 20h24" stroke="#fff" stroke-width="3"/><path d="M16 28h28" stroke="#fff" stroke-width="2"/>'], ['ae', 'Emiratos', fr('h', '#00732f #fff #111') + caja2(0, 0, 15, 40, '#f00')],
    ['eg', 'Egipto', fr('h', '#ce1126 #fff #111') + disco(30, 20, 3.500, '#c09300')], ['dz', 'Argelia', fr('v', '#006233 #fff') + luna(29, 20, 8, '#d21034') + astro(35, 20, 3.500, '#d21034')], ['tn', 'Túnez', liso('#e70013') + disco(30, 20, 10, '#fff') + luna(29, 20, 6, '#e70013') + astro(32.500, 20, 3, '#e70013')],
    ['sn', 'Senegal', fr('v', '#00853f #fdef42 #e31b23') + astro(30, 20, 5, '#00853f')], ['cm', 'Camerún', fr('v', '#007a5e #ce1126 #fcd116') + astro(30, 20, 5, '#fcd116')], ['gh', 'Ghana', fr('h', '#ce1126 #fcd116 #006b3f') + astro(30, 20, 6, '#111')], ['ng', 'Nigeria', fr('v', '#008751 #fff #008751')],
    ['za', 'Sudáfrica', fr('h', '#e03c31*13 #fff*3 #007749*8 #fff*3 #001489*13') + '<path d="M0 3l25 17L0 37z" fill="#007749"/><path d="M0 8l17 12L0 32z" fill="#ffb81c"/><path d="M0 11l13 9L0 29z" fill="#111"/>'],
    ['ke', 'Kenia', fr('h', '#111*6 #fff #b00*6 #fff #060*6') + '<ellipse cx="30" cy="20" rx="5" ry="10" fill="#b00" stroke="#111" stroke-width="2"/>'], ['et', 'Etiopía', fr('h', '#078930 #fcdd09 #da121a') + disco(30, 20, 8, '#0f47af') + astro(30, 20, 5, '#fcdd09', true)],
    ['ir', 'Irán', fr('h', '#239f40 #fff #da0000') + disco(30, 20, 3, '#da0000')], ['iq', 'Irak', fr('h', '#ce1126 #fff #111') + '<path d="M24 20h12" stroke="#007a3d" stroke-width="3"/>'], ['lb', 'Líbano', fr('h', '#ed1c24 #fff*2 #ed1c24') + '<path d="M30 12l9 13H21z" fill="#00a651"/>']
  ];
  const MASR = [
    ['ara', 'Aragón', SENYERA + '<rect x="6" y="12" width="12" height="15" fill="#fff" stroke="#111"/><path d="M12 12v15M6 19.500h12" stroke="#da121a" stroke-width="2"/>'], ['bal', 'Baleares', SENYERA + caja2(0, 0, 22, 20, '#5b2c83') + caja2(8, 7, 6, 7, '#fff')],
    ['cant', 'Cantabria', fr('h', '#fff #da121a')], ['clm', 'Castilla-La Mancha', fr('v', '#b5121b #fff')], ['cyl', 'Castilla y León', caja2(0, 0, 30, 20, '#c8102e') + caja2(30, 0, 30, 20, '#fff') + caja2(0, 20, 30, 20, '#fff') + caja2(30, 20, 30, 20, '#c8102e') + disco(15, 10, 4, '#ffcc00') + disco(45, 30, 4, '#ffcc00') + disco(45, 10, 4, '#7b3f9e') + disco(15, 30, 4, '#7b3f9e')],
    ['ext', 'Extremadura', fr('h', '#00ab39 #fff #111')], ['rio', 'La Rioja', fr('h', '#e30a17 #fff #00a650 #ffd700')], ['mur', 'Murcia', liso('#9b154a') + [[8, 8], [15, 8], [8, 15], [15, 15]].map(([x, y]) => disco(x, y, 2.500, '#ffd700')).join('') + [[45, 26], [52, 26], [48.500, 32]].map(([x, y]) => disco(x, y, 2.500, '#ffd700')).join('')],
    ['nav', 'Navarra', liso('#d50032') + disco(30, 20, 7, '#ffd700')]
  ];
  // España, luego países y comunidades por orden alfabético, y al final las de broma
  const REG = ['an', 'as', 'ic', 'ct', 'pv', 'ga', 'md', 'va'], BROMA = ['pirata', 'arcoiris', 'meta', 'blanca'], alfa = (a, b) => a[1].localeCompare(b[1], 'es');
  const PAISES = [BASE[0], ...[...BASE.slice(1).filter(x => !REG.includes(x[0]) && !BROMA.includes(x[0])), ...MAS].sort(alfa), ...[...BASE.filter(x => REG.includes(x[0])), ...MASR].sort(alfa), ...BASE.filter(x => BROMA.includes(x[0]))];
  const llano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const telaDe = p => `<svg viewBox="0 0 60 40" preserveAspectRatio="none" aria-hidden="true">${(PAISES.find(x => x[0] === p) || PAISES[0])[2]}<rect x="1" y="1" width="58" height="38" fill="none" stroke="${T}" stroke-width="2"/></svg>`;
  const miPais = () => { try { const p = localStorage.getItem('kofufu-bandera'); if (PAISES.some(x => x[0] === p)) return p; } catch { /* sin memoria */ } return 'es'; };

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
    async bandera(s, a, _, pais) {
      const t = s.t, n = 12, an2 = t * 1.26, al = an2 * 2 / 3, baja = Math.max(0, t * 1.85 - a.y), y = a.y + baja, px = a.x - t * .64;
      if (baja) an(a.el, { translate: ['0 0', `0 ${baja}px`] }, 200, { fill: 'forwards', easing: FRENO }); // que la bandera no se salga por arriba
      const g = s.pieza(`<svg viewBox="0 0 8 100" preserveAspectRatio="none"><rect x="1.500" y="1.500" width="5" height="97" fill="#ffd9a8" stroke="${T}" stroke-width="3"/></svg>`, px, y - t * .42, t * .1);
      g.style.top = y - t * 1.42 + 'px'; g.style.height = t * 2 + 'px';
      const tela = s.pieza(Array.from({ length: n }, (_, i) => `<i style="position:absolute;overflow:hidden;top:0;left:${i * an2 / n}px;width:${an2 / n + .6}px;height:${al}px"><b style="position:absolute;top:0;left:${-i * an2 / n}px;width:${an2}px;height:${al}px">${telaDe(pais)}</b></i>`).join(''), px, y, an2, 'emo-tela');
      tela.style.left = px + t * .04 + 'px'; tela.style.top = y - t * 1.38 + 'px'; tela.style.height = al + 'px';
      for (const x of [g, tela]) an(x, { translate: [`0 ${t * 1.2}px`, '0 0'], opacity: [0, 1] }, 280, { easing: REBOTE });
      [...tela.children].forEach((x, i) => { const k = t * .075 * (i + 1) / n; an(x, { translate: ['0 0', `0 ${k}px`, '0 0', `0 ${-k}px`, '0 0'] }, 640, { iterations: Infinity, delay: -i * 62 }); });
      s.son('bandera'); an(a.el, { rotate: ['-7deg', '7deg', '-7deg'], translate: [`0 ${baja}px`, `0 ${baja - 6}px`, `0 ${baja}px`] }, 520, { iterations: 5, delay: 200 });
      an(g, { rotate: ['-3deg', '3deg', '-3deg'] }, 520, { iterations: 5, delay: 200 }); an(tela, { rotate: ['-3deg', '3deg', '-3deg'] }, 520, { iterations: 5, delay: 200 }); g.style.transformOrigin = '50% 100%'; tela.style.transformOrigin = `0 ${t * 1.9}px`;
      s.chorro(14, D.chispa, a.x, y - t * .9, { vx: [-190, 190], vy: [-200, -30], g: 380, cada: 150, an: [9, 18], dur: [.8, 1.1] });
      await w(2800); for (const x of [g, tela]) an(x, { opacity: [1, 0], translate: ['0 0', `0 ${t * .5}px`] }, 200, { fill: 'forwards' }); await w(180);
    },
    async dormir(s, a) {
      const t = s.t; s.son('ronquido');
      an(a.el, { rotate: ['0deg', '-16deg', '-13deg', '-16deg', '-13deg', '-16deg'], translate: ['0 0', `0 ${t * .08}px`, `0 ${t * .04}px`, `0 ${t * .08}px`, `0 ${t * .04}px`, `0 ${t * .08}px`] }, 2700, { fill: 'forwards' });
      for (let i = 0; i < 5; i++) {
        const z = s.pieza(D.zeta, a.x + t * .5, a.y - t * .35, t * (.26 + i * .05));
        an(z, { translate: ['0 0', `${t * .45}px ${-t * .3}px`, `${t * .7}px ${-t * .62}px`, `${t * 1.15}px ${-t * .9}px`], rotate: ['-12deg', '12deg', '-8deg', '12deg'], scale: [.4, 1, 1.1, 1.25], opacity: [0, 1, 1, 0] }, 1300, { fill: 'forwards' }); await w(480);
      }
      await w(500); s.son('sale'); s.texto('¡Eh!', a.x + t * .9, a.y + t * .1, '#f3dc6b');
      an(a.el, { rotate: ['-16deg', '8deg', '0deg'], translate: [`0 ${t * .08}px`, `0 ${-t * .3}px`, '0 0'] }, 320, { easing: FRENO, fill: 'forwards' }); await w(650);
    },
    async yunque(s, a, b) {
      const t = s.t, l = Math.sign(b.x - a.x) || 1;
      an(a.el, { rotate: ['0deg', l * -14 + 'deg', l * -14 + 'deg', '0deg'] }, 1000); s.son('lanza');
      an(b.el, { translate: ['0 0', '-3px 0', '3px 0', '0 0'] }, 90, { iterations: 7 });
      const p = s.pieza(D.yunque, b.x, b.y - t * .62, t * 1.1, 'emo-peg');
      await an(p, { translate: [`0 ${-(b.y + t * 1.5)}px`, '0 0'] }, 420, { easing: CAIDA, fill: 'both', delay: 320 }).finished;
      s.son('clonc'); s.texto('¡Clonc!', b.x, b.y + t * .95, '#c3a2ff');
      an(b.el, [{ scale: '1 1', translate: '0 0' }, { scale: '1.45 .3', translate: `0 ${t * .35}px`, offset: .07 }, { scale: '1.45 .3', translate: `0 ${t * .35}px`, offset: .64 }, { scale: '.82 1.28', translate: `0 ${-t * .12}px`, offset: .78 }, { scale: '1.1 .9', translate: '0 0', offset: .9 }, { scale: '1 1', translate: '0 0' }], 2000);
      an(p, [{ translate: '0 0', rotate: '0deg' }, { translate: `0 ${t * .5}px`, offset: .06 }, { translate: `0 ${t * .5}px`, rotate: '0deg', offset: .52 }, { translate: `${l * t * .9}px ${t * .1}px`, rotate: l * 50 + 'deg', opacity: 1, offset: .76 }, { translate: `${l * t * 1.3}px ${t * 1.7}px`, rotate: l * 130 + 'deg', opacity: 0 }], 2000, { fill: 'forwards' });
      s.chorro(10, D.chispa, b.x, b.y + t * .3, { vx: [-280, 280], vy: [-240, -20], g: 800, an: [12, 22], dur: [.5, .9] });
      await w(2050); p.remove();
    },
    async aplauso(s, a, b) {
      const t = s.t, l = Math.sign(b.x - a.x) || 1, x = a.x + l * t * 1.05, y = a.y + t * .12;
      const m1 = s.pieza(D.mano, x - t * .17, y, t * .58, 'emo-peg'), m2 = s.pieza(D.mano, x + t * .17, y, t * .58, 'emo-peg'); m2.style.scale = '-1 1';
      for (const [m, k] of [[m1, -1], [m2, 1]]) an(m, { translate: [`${k * t * .24}px 0`, '0 0', `${k * t * .24}px 0`], rotate: [k * 22 + 'deg', '0deg', k * 22 + 'deg'] }, 200, { iterations: 10 });
      an(a.el, { translate: ['0 0', '0 -4px', '0 0'] }, 200, { iterations: 10 }); s.son('aplauso');
      an(b.el, { translate: ['0 0', `0 ${-t * .26}px`, '0 0'], rotate: ['0deg', l * -8 + 'deg', '0deg'] }, 500, { iterations: 4, easing: 'ease-out' });
      s.chorro(14, D.chispa, b.x, b.y - t * .2, { vx: [-200, 200], vy: [-230, -30], g: 420, cada: 120, an: [10, 20], dur: [.8, 1.1] });
      await w(350); s.texto('¡Bravo!', b.x, b.y + t * .92, '#f3dc6b'); await w(1650);
      for (const m of [m1, m2]) an(m, { opacity: [1, 0] }, 150, { fill: 'forwards' }); await w(150);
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
    cola.push({ tipo: o.tipo, quienes: a ? [de, a] : [de], suena, raiz, pais: o.tipo === 'bandera' ? String(o.pais || miPais()) : null }); sigue();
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
      if (quieto) { s.pieza(dibujoDe(x.tipo), as.at(-1).x, as.at(-1).y + s.t * .55, s.t * .6, 'emo-peg'); s.son({ tiro: 'pum', disparo: 'pum', bomba: 'bum', tomate: 'plof', bofetada: 'zas', llorar: 'llanto', corona: 'brillo', dormir: 'ronquido', yunque: 'clonc' }[x.tipo] || x.tipo); await w(1500); }
      else await HACE[x.tipo](s, a, b, x.pais);
      await s.sale(...as);
    } catch (e) { console.error(e); } finally {
      s.g.remove(); for (const q of as) q.icono?.classList.remove('emo-ido');
      ids.forEach(i => ocupados.delete(i)); sigue();
    }
  }

  /* ---------- panel para elegir ---------- */
  let panel = null, para = null, partida = null, hasta = 0, eligiendo = false;
  const cerrar = () => { const b = panel; panel = null; eligiendo = false; b?.remove(); $$('[data-emotes]').forEach(x => x.setAttribute('aria-expanded', 'false')); };
  function pintar() {
    const e = partida(), mio = para === yo.id, j = e.jugadores.find(x => x.id === para);
    panel.innerHTML = `<header><h2>${mio ? 'Tú solo' : 'Contra ' + h(j.nombre)}</h2><button type="button" class="quitar" data-emo-cerrar aria-label="Cerrar emotes">${I.x}</button></header>
      <div class="emo-para" role="group" aria-label="A quién">${[...e.jugadores].sort((x, y) => (y.id === yo.id) - (x.id === yo.id)).map(x => `<button type="button" data-emo-para="${x.id}" aria-pressed="${x.id === para}">${avatar(x)}<span>${x.id === yo.id ? 'Yo' : h(x.nombre)}</span></button>`).join('')}</div>
      ${mio && eligiendo ? `<input type="search" class="emo-busca" data-emo-busca placeholder="Buscar bandera" aria-label="Buscar bandera" autocomplete="off"><div class="emo-paises"><button type="button" class="emo-volver" data-emo-volver>${I.x}<span>Otra cosa</span></button>${[...PAISES].sort((x, y) => (y[0] === miPais()) - (x[0] === miPais())).map(([c, n]) => `<button type="button" data-emo-pais="${c}">${telaDe(c)}<span>${n}</span></button>`).join('')}</div>` : `<div class="emos">${botones(mio ? PROPIOS : CONTRA)}</div>`}`;
    frenar();
  }
  function frenar() { const q = hasta - Date.now(), g = panel && $('.emos, .emo-paises', panel); if (!g) return; g.classList.toggle('espera', q > 0); if (q > 0) setTimeout(frenar, q + 10); }
  function abrir(estado, quien) {
    if (!estado()?.jugadores.some(j => j.id === yo.id)) return aviso('Solo los jugadores de la partida pueden mandar emotes.');
    partida = estado; para = quien ?? yo.id; eligiendo = false;
    if (!panel) { panel = document.createElement('section'); panel.className = 'emo-panel'; panel.setAttribute('aria-label', 'Emotes'); document.body.append(panel); $$('[data-emotes]').forEach(x => x.setAttribute('aria-expanded', 'true')); }
    pintar();
  }
  async function mandar(tipo, a, pais) {
    if (Date.now() < hasta) return;
    hasta = Date.now() + 1600; frenar(); if (navigator.vibrate) navigator.vibrate(20);
    try { await enviar(`/partidas/${partida().id}/emote`, { tipo, a, ...(tipo === 'bandera' ? { pais: pais || miPais() } : {}) }); } catch (x) { if (x.estado !== 429) aviso(x.message, true); }
  }
  document.addEventListener('click', ev => {
    if (!panel) return; const b = ev.target.closest('button');
    if (!panel.contains(ev.target)) { if (!b?.matches('[data-emotes], [data-para]')) cerrar(); return; }
    if (!b) return;
    if ('emoCerrar' in b.dataset) { cerrar(); $$('[data-emotes]').find(x => x.offsetParent)?.focus(); }
    else if ('emoVolver' in b.dataset) { eligiendo = false; pintar(); }
    else if (b.dataset.emote === 'bandera') { eligiendo = true; pintar(); }
    else if (b.dataset.emoPais) { try { localStorage.setItem('kofufu-bandera', b.dataset.emoPais); } catch { /* sin memoria */ } mandar('bandera', null, b.dataset.emoPais); if (document.body.dataset.p === 'pantalla') cerrar(); }
    else if (b.dataset.emoPara) { para = +b.dataset.emoPara; eligiendo = false; pintar(); $(`[data-emo-para="${para}"]`, panel).focus(); }
    else if (b.dataset.emote) { mandar(b.dataset.emote, para === yo.id ? null : para); if (document.body.dataset.p === 'pantalla') cerrar(); }
  }, true);
  document.addEventListener('input', ev => { if (!ev.target.matches?.('[data-emo-busca]')) return; const q = llano(ev.target.value.trim()); for (const b of $$('[data-emo-pais]', ev.target.parentNode)) b.hidden = !!q && !llano(b.textContent).includes(q); });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && panel) { cerrar(); $$('[data-emotes]').find(x => x.offsetParent)?.focus(); } });

  return { lanzar, abrir, cerrar, abierto: () => !!panel, mandarSolo(estado, tipo) { partida = estado; return mandar(tipo, null); }, botones, PROPIOS, CONTRA, PAISES, telaDe, miPais };
})();
