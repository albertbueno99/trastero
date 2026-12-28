/* El tablero de Kofutopia en 3D: una mesa de madera, losetas de cartón y miniaturas poligonales
   con su peana, como en un juego de mesa. Solo dibuja: las reglas y los toques los lleva juego.js. */
import * as T from './tres.js';

const ALTO = { p: .07, a: .09, l: .16, b: .16, m: .2 };
const TONO = { l: ['#b9cf7a', '#b2c972', '#c0d583'], b: ['#93bb6c', '#8cb565', '#9ac173'], m: ['#cbbea2', '#c2b598', '#d2c6ab'], a: ['#86cde0', '#7fc8dc', '#8dd2e4'], p: ['#559fc6', '#4f99c0', '#5ba5cb'] };
/** Relieve: cada loseta tiene su altura, en escalones suaves, para que el tablero no sea una tabla. */
const alto = (c, x, y) => { if (c.t === 'p') return .04; if (c.t === 'a') return .07; const v = (Math.sin(x * .55 + 1.3) + Math.cos(y * .5 + .5) + Math.sin((x + y) * .33 + 2)) / 3; return .17 + Math.max(0, Math.min(3, Math.round((v + .75) * 2))) * .085 + (c.t === 'm' ? .13 : 0); };
const TIERRA = ['#8a6a48', '#84643f', '#917150'], ROCA = ['#8d867a', '#878074', '#948d81'];
const SECO = ['#d6cf86', '#cfc87e', '#dcd590'], FRESCO = ['#a3c46a', '#9cbe63', '#aaca72'];
const PARED = '#f1e6cf', MADERA = '#8a5a33', PIEDRA = '#9aa0a6', PIEL = '#f0c9a0', METAL = '#cfd4db', HOJA = '#3f8a4d', OSCURO = '#3a332c', ORO = '#e8b923';
/* Hexágonos de punta arriba: las filas impares van media casilla a la derecha y las filas se aprietan. */
const FILA = Math.sqrt(3) / 2, wx = (x, y) => x + .5 + (y & 1 ? .5 : 0), wz = y => y * FILA + .5;
const TAM = .74;
const ELEV = 54 * Math.PI / 180, FOV = 34;

export function crearTablero(lienzo, R) {
  const prueba = document.createElement('canvas');
  if (!(prueba.getContext('webgl2') || prueba.getContext('webgl'))) throw new Error('sin WebGL');
  const rend = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  rend.shadowMap.enabled = true; rend.shadowMap.type = T.PCFSoftShadowMap;
  const escena = new T.Scene(); escena.background = new T.Color('#2b1d14');
  const camara = new T.PerspectiveCamera(FOV, 1, .5, 120);
  escena.add(new T.HemisphereLight(0xfff1d6, 0x4d3f33, 1.05));
  const sol = new T.DirectionalLight(0xfff2d8, 2.3);
  sol.castShadow = true; sol.shadow.mapSize.set(1536, 1536); sol.shadow.bias = -.0015; sol.shadow.normalBias = .02;
  Object.assign(sol.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 });
  sol.shadow.camera.updateProjectionMatrix();
  escena.add(sol, sol.target);

  /* piezas básicas, todas de tamaño 1 para escalarlas */
  const GEO = { caja: new T.BoxGeometry(1, 1, 1), cil: new T.CylinderGeometry(.5, .5, 1, 12), torso: new T.CylinderGeometry(.3, .5, 1, 8), cono4: new T.ConeGeometry(.5, 1, 4), cono: new T.ConeGeometry(.5, 1, 8), ico: new T.IcosahedronGeometry(.5, 0), octa: new T.OctahedronGeometry(.5, 0), hex: new T.CylinderGeometry(.5774, .5774, 1, 6), disco: new T.CircleGeometry(.5, 24), aro: new T.RingGeometry(.36, .47, 28) };
  const mates = new Map();
  const mat = c => { if (!mates.has(c)) mates.set(c, new T.MeshStandardMaterial({ color: c, flatShading: true, roughness: .82, metalness: c === METAL || c === ORO ? .35 : 0 })); return mates.get(c); };
  const blanco = new T.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: .85 });
  const aux = new T.Object3D(), color = new T.Color();

  /* ---------- modelos del paquete KayKit (CC0): llegan después y entonces se rehace el tablero ---------- */
  const MOD = {}, matTribu = new Map(), matFig = {}, ROPA = ['barbarian', 'knight', 'mage', 'rogue']; let atlas = null, api = null;
  const hsl = (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)), h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h / 6, s, l]; };
  const rgb = (h, s, l) => { const f = n => { const k = (n + h * 12) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
  /** La textura del paquete con lo azul (tejados, banderas) pasado al color de la tribu. */
  function matDe(tinta) {
    const k = tinta || '';
    if (!matTribu.has(k)) {
      const c = document.createElement('canvas'); c.width = atlas.width; c.height = atlas.height;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(atlas, 0, 0);
      if (tinta) {
        const d = x.getImageData(0, 0, c.width, c.height), v = d.data, n = parseInt(tinta.slice(1), 16), [th, ts, tl] = hsl((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255);
        for (let i = 0; i < v.length; i += 4) {
          const [h, s, l] = hsl(v[i] / 255, v[i + 1] / 255, v[i + 2] / 255);
          if (h > .5 && h < .72 && s > .22) { const [a, b, e] = rgb(th, Math.min(1, ts * (.6 + s * .6)), Math.min(.92, l * (.55 + tl))); v[i] = a * 255; v[i + 1] = b * 255; v[i + 2] = e * 255; }
        }
        x.putImageData(d, 0, 0);
      }
      const tx = new T.CanvasTexture(c); tx.flipY = false; tx.colorSpace = T.SRGBColorSpace;
      matTribu.set(k, new T.MeshStandardMaterial({ map: tx, roughness: .85 }));
    }
    return matTribu.get(k);
  }
  const listo = (async () => {
    const v = new URL(import.meta.url).search;
    const foto = n => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error('sin textura')); i.src = `/kofutopia/${n}.png` + v; });
    const [d, img, d2, ...fotos] = await Promise.all([fetch('/kofutopia/modelos.json' + v).then(q => q.json()), foto('kaykit'), fetch('/kofutopia/figuras.json' + v).then(q => q.json()), ...ROPA.map(n => foto('fig-' + n))]);
    ROPA.forEach((n, i) => { const tx = new T.Texture(fotos[i]); tx.flipY = false; tx.colorSpace = T.SRGBColorSpace; tx.needsUpdate = true; matFig[n] = new T.MeshStandardMaterial({ map: tx, roughness: .8 }); });
    for (const dd of [d, d2]) desempaqueta(dd);
    atlas = img;
    if (ultimo) { const e = ultimo; ultimo = null; firma = ''; api.pinta(e); }
  })();
  listo.catch(e => console.warn('Sin modelos:', e.message));
  function desempaqueta(d) {
    const bin = Uint8Array.from(atob(d.b), c => c.charCodeAt(0)).buffer;
    for (const [n, [V, I, o, x0, y0, z0, x1, y1, z1]] of Object.entries(d.m)) {
      const q = new Uint16Array(bin.slice(o, o + V * 6)), p = new Float32Array(V * 3), mn = [x0, y0, z0], mx = [x1, y1, z1], g = new T.BufferGeometry();
      for (let k = 0; k < p.length; k++) p[k] = mn[k % 3] + q[k] / 65535 * (mx[k % 3] - mn[k % 3]);
      g.setAttribute('position', new T.BufferAttribute(p, 3));
      g.setAttribute('normal', new T.BufferAttribute(new Int8Array(bin.slice(o + V * 6, o + V * 9)), 3, true));
      g.setAttribute('uv', new T.BufferAttribute(new Uint16Array(bin.slice(o + V * 9, o + V * 13)), 2, true));
      g.setIndex(new T.BufferAttribute(new Uint16Array(bin.slice(o + V * 13, o + V * 13 + I * 2)), 1));
      MOD[n] = { g, mn, mx, ancho: Math.max(x1 - x0, z1 - z0), tex: d.t?.[n] };
    }
  }

  /* ---------- lo que no se mueve: se dibuja por lotes ---------- */
  let fijo = null, firma = '';
  // pieza: [geometría, color, [sx, sy, sz], [x, y, z], giroY, giroZ]
  function lotes(piezas) {
    const g = new T.Group(), por = new Map();
    for (const p of piezas) { const k = p[0][0] === '@' ? p[0] + '|' + (p[1] || '') : p[0]; if (!por.has(k)) por.set(k, []); por.get(k).push(p); }
    for (const [k, v] of por) {
      const geo = v[0][0], pack = geo[0] === '@', m = pack ? new T.InstancedMesh(MOD[geo.slice(1)].g, matDe(v[0][1]), v.length) : new T.InstancedMesh(GEO[geo], blanco, v.length);
      v.forEach((p, i) => {
        aux.position.set(...p[3]); aux.scale.set(...p[2]); aux.rotation.set(0, p[4] || 0, p[5] || 0); aux.updateMatrix();
        m.setMatrixAt(i, aux.matrix); if (!pack) m.setColorAt(i, color.set(p[1])); else if (v.some(q => q[6])) m.setColorAt(i, color.set(p[6] || '#ffffff'));
      });
      m.castShadow = true; m.receiveShadow = true; g.add(m);
    }
    return g;
  }
  const azar = (x, y, k = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
  const casa = (P, x, y, z, a, tejado, g = 0) => { P.push(['caja', PARED, [a, a * .8, a], [x, y + a * .4, z], g], ['cono4', tejado, [a * 1.55, a * .7, a * 1.55], [x, y + a * 1.15, z], g + Math.PI / 4]); };

  /** Un modelo del paquete, con el ancho que debe ocupar en la casilla. */
  const M = (P, n, tinta, ancho, x, y, z, g = 0, alto = 1, tono) => { const k = ancho / MOD[n].ancho; P.push(['@' + n, tinta, [k, k * alto, k], [x, y, z], g, 0, tono]); };
  function edificio(P, que, x, h, z, tinta) {
    const c = (g, col, s, p, r, rz) => P.push([g, col, s, [x + p[0], h + p[1], z + p[2]], r, rz]);
    const m = (n, ancho, a = 0, b = 0, g = 0, col = tinta) => M(P, n, col, ancho * .8, x + a * .85, h, z + b * .85 - .04, g);
    if (atlas) switch (que) {
      case 'huerto': for (const [a, b] of [[-.24, -.24], [.22, -.16], [-.04, .2]]) { m('tree_single_B', .26, a, b, a * 9, null); c('octa', '#d8423b', [.07, .07, .07], [a + .08, .3, b + .08]); c('octa', '#d8423b', [.06, .06, .06], [a - .07, .25, b + .09]); } m('crate_A_big', .13, .28, .28, .4, null); return;
      case 'granja': m('building_grain', .9, 0, 0, 0, null); m('home_A', .26, -.27, -.3); return;
      case 'coto': m('tent', .36, -.16, -.16, .5, null); m('target', .2, .24, -.02, -.6, null); m('weaponrack', .2, .12, .28, .3, null); m('bucket_arrows', .1, -.2, .26, 0, null); return;
      case 'aserradero': m('lumbermill', .66, -.06, -.12); m('resource_lumber', .3, .22, .3, .3, null); return;
      case 'cantera': m('resource_stone', .36, .16, .12, .4, null); m('rock_single_C', .3, -.18, .22, 1, null); m('rock_single_D', .22, .3, -.2, 2, null); m('wheelbarrow', .13, -.26, -.1, .8, null); return;
      case 'mina': m('mine', .86, 0, -.04); return;
      case 'mercado': m('market', .84, 0, -.06); return;
      case 'cuartel': m('barracks', .76, 0, -.08); return;
      case 'molino': m('windmill', .64, 0, -.1); return;
      case 'torre': m('tower_A', .46, 0, -.12); return;
      case 'templo': m('church', .6, 0, -.1); return;
      case 'maravilla': m('castle', .84, 0, -.04); c('octa', ORO, [.14, .2, .14], [0, 1.82, -.04]); return;
      case 'campamento': m('tent', .4, -.08, -.1, .4); m('crate_A_big', .13, .26, .06, .5, null); m('barrel', .11, .2, .28, 0, null); m('flag_blue', .22, -.3, .24, 1.2); return;
      case 'pesqueria': m('barrel', .1, .22, .12, 0, null); m('crate_B_small', .09, -.3, .1, .3, null); break;
      case 'puerto': m('crate_A_big', .12, .08, .02, .3, null); m('barrel', .1, -.02, -.02, 0, null); break;
    }
    switch (que) {
      case 'campamento': c('cono', tinta, [.4, .32, .4], [0, .16, 0]); break;
      case 'huerto': for (const [a, b] of [[-.22, -.2], [.2, -.12], [-.05, .22]]) { c('cil', MADERA, [.05, .14, .05], [a, .07, b]); c('ico', '#5aa24f', [.24, .22, .24], [a, .22, b]); c('octa', '#d8423b', [.07, .07, .07], [a + .08, .26, b + .06]); } break;
      case 'granja': c('caja', '#e2c35a', [.78, .03, .78], [0, .015, 0]); for (const a of [-.24, -.08, .08, .24]) c('caja', '#cfa93f', [.7, .05, .06], [0, .04, a + .1]); casa(P, x - .22, h, z - .24, .2, '#a8452f'); break;
      case 'coto': c('cono', '#9c6b3c', [.36, .34, .36], [-.12, .17, -.1]); c('caja', OSCURO, [.08, .14, .02], [-.12, .07, .08]); for (const a of [-.3, -.1, .1, .3]) c('caja', MADERA, [.03, .12, .03], [a, .06, .3]); c('caja', MADERA, [.66, .025, .025], [0, .09, .3]); break;
      case 'pesqueria': c('caja', MADERA, [.5, .04, .16], [-.1, .1, .1]); for (const a of [-.3, .1]) c('cil', '#6e4526', [.04, .2, .04], [a, .04, .1]); c('caja', '#e9dcc0', [.3, .08, .13], [.2, .05, -.2], .5); c('cil', MADERA, [.02, .2, .02], [.2, .16, -.2]); break;
      case 'aserradero': casa(P, x - .2, h, z - .2, .22, tinta); for (const [a, b] of [[.12, .1], [.2, .1], [.16, .17]]) c('cil', '#a8703f', [.08, .4, .08], [a, b - .04, .15], 0, Math.PI / 2); break;
      case 'cantera': for (const [a, b, d, s] of [[-.18, 0, -.1, .26], [.1, 0, -.18, .2], [.02, 0, .14, .22], [-.1, .2, -.06, .16], [.24, 0, .1, .14]]) c('caja', s > .2 ? '#aeb4ba' : PIEDRA, [s, s * .8, s], [a, b + s * .4, d], a * 3); break;
      case 'mina': c('caja', OSCURO, [.3, .26, .22], [0, .13, -.1]); c('caja', MADERA, [.38, .05, .26], [0, .28, -.1]); for (const a of [-.17, .17]) c('caja', MADERA, [.05, .28, .05], [a, .14, .02]); c('octa', ORO, [.12, .12, .12], [.2, .08, .22]); c('octa', ORO, [.09, .09, .09], [.06, .06, .26]); break;
      case 'puerto': c('caja', MADERA, [.74, .05, .22], [0, .1, 0]); for (const a of [-.3, 0, .3]) c('cil', '#6e4526', [.05, .2, .05], [a, .03, .12]); casa(P, x - .22, h + .12, z - .04, .16, tinta); c('cil', MADERA, [.025, .4, .025], [.24, .3, 0]); c('caja', '#f4efe2', [.02, .22, .2], [.24, .36, .0]); break;
      case 'mercado': for (const [a, b] of [[-.22, -.16], [.22, -.16], [-.22, .16], [.22, .16]]) c('cil', MADERA, [.03, .3, .03], [a, .15, b]); c('caja', tinta, [.56, .05, .44], [0, .32, 0]); c('caja', '#f4efe2', [.56, .052, .12], [0, .321, 0]); c('caja', '#c98a2b', [.14, .1, .14], [-.1, .05, 0]); c('caja', '#a8452f', [.12, .08, .12], [.1, .04, .04]); break;
      case 'cuartel': c('cono', tinta, [.56, .42, .56], [0, .21, 0]); c('caja', OSCURO, [.1, .18, .03], [0, .09, .25]); c('cil', MADERA, [.025, .5, .025], [.3, .25, -.2]); c('caja', tinta, [.16, .09, .02], [.38, .45, -.2]); break;
      case 'molino': c('cil', PARED, [.28, .44, .28], [0, .22, 0]); c('cono', tinta, [.36, .2, .36], [0, .54, 0]); c('caja', '#e9dcc0', [.6, .07, .02], [0, .42, .17], 0, .5); c('caja', '#e9dcc0', [.6, .07, .02], [0, .42, .17], 0, .5 + Math.PI / 2); break;
      case 'torre': c('cil', PIEDRA, [.3, .62, .3], [0, .31, 0]); c('cil', '#b9bec4', [.38, .1, .38], [0, .66, 0]); c('cono', tinta, [.3, .2, .3], [0, .82, 0]); break;
      case 'templo': c('caja', PIEDRA, [.66, .08, .54], [0, .04, 0]); for (const [a, b] of [[-.24, -.18], [.24, -.18], [-.24, .18], [.24, .18], [0, .18], [0, -.18]]) c('cil', PARED, [.07, .3, .07], [a, .23, b]); c('caja', PARED, [.66, .06, .54], [0, .41, 0]); c('cono4', tinta, [.86, .16, .7], [0, .52, 0], Math.PI / 4); break;
      case 'maravilla': c('caja', '#e2cf9a', [.84, .16, .84], [0, .08, 0]); c('caja', '#d9c489', [.62, .16, .62], [0, .24, 0]); c('caja', '#e2cf9a', [.42, .16, .42], [0, .4, 0]); c('caja', '#d9c489', [.24, .14, .24], [0, .55, 0]); c('octa', ORO, [.2, .26, .2], [0, .76, 0]); break;
    }
  }
  function recurso(P, r, x, h, z) {
    const c = (g, col, s, p, ry, rz) => P.push([g, col, s, [x + p[0], h + p[1], z + p[2]], ry, rz]);
    if (atlas) {
      if (r === 'fruta') { M(P, 'tree_single_B', null, .26, x + .2, h, z + .2); c('octa', '#d8423b', [.07, .07, .07], [.28, .3, .28]); c('octa', '#d8423b', [.06, .06, .06], [.13, .26, .29]); return; }
      if (r === 'cultivo') { M(P, 'building_grain', null, .4, x + .2, h, z + .2); return; }
      if (r === 'mineral') { M(P, 'rock_single_C', null, .28, x + .2, h, z + .24, 1); c('octa', ORO, [.1, .13, .1], [.28, .14, .3]); c('octa', ORO, [.08, .1, .08], [.12, .1, .34]); return; }
      if (r === 'pesca') { M(P, 'waterlily_B', null, .16, x - .2, h, z + .1); M(P, 'waterlily_A', null, .12, x + .3, h, z - .2); }
      if (r === 'caza') M(P, 'tree_single_A_cut', null, .1, x + .05, h + .03, z + .32);
    }
    if (r === 'fruta') { c('ico', '#5aa24f', [.26, .2, .26], [.18, .1, .18]); c('octa', '#d8423b', [.08, .08, .08], [.26, .18, .2]); c('octa', '#d8423b', [.07, .07, .07], [.14, .2, .26]); }
    else if (r === 'cultivo') for (const a of [.06, .18, .3]) c('caja', '#e2c35a', [.3, .1, .05], [.18, .05, a]);
    else if (r === 'caza') { c('caja', '#9c6b3c', [.2, .1, .09], [.2, .13, .24]); c('caja', '#9c6b3c', [.07, .1, .07], [.31, .21, .24]); for (const a of [.13, .27]) c('caja', '#6e4526', [.03, .09, .03], [a, .045, .24]); }
    else if (r === 'pesca') { c('octa', '#dfe6ee', [.2, .05, .1], [.15, .03, .2], .6); c('octa', '#dfe6ee', [.16, .05, .08], [-.05, .03, .26], -.4); }
    else if (r === 'mineral') { c('octa', ORO, [.14, .18, .14], [.24, .1, .26]); c('octa', ORO, [.1, .12, .1], [.1, .07, .32]); }
  }

  /** Árboles, montes y detalles del terreno con los modelos del paquete. */
  function adorno(P, s, c, x, y, cx, cz, h) {
    const lleno = c.e || c.ci, q = azar(x, y, 3);
    if (c.t === 'b') (lleno ? [[-.3, -.3], [.3, -.3], [0, -.42]] : [[-.3, -.26], [.3, -.26], [0, -.4], [.4, .02], [-.4, .02], [.26, .3], [-.26, .3]]).forEach(([a, b], i) => {
      if (c.r && i > 4) return;
      const k = .2 + azar(x, y, i) * .08;
      M(P, i % 3 === 1 ? 'tree_single_B' : 'tree_single_A', null, k, cx + a + (azar(x, y, i + 9) - .5) * .06, h + .02, cz + b, azar(x, y, i + 5) * 6);
    });
    else if (c.t === 'm') { const n = ['mountain_A', 'mountain_B', 'mountain_C', 'mountain_A_grass'][Math.floor(q * 4)]; if (c.e) M(P, n, null, .4, cx - .24, h, cz - .26, x); else { M(P, n, null, .62, cx, h, cz - .14, Math.floor(q * 16) * 1.0472, .8); M(P, 'rock_single_C', null, .16, cx + .3, h, cz + .2, y); } }
    else if (c.t === 'l' && !lleno && !c.r && !c.ru && !c.c) {
      if (q < .07) M(P, 'rock_single_' + 'ABCD'[Math.floor(q * 57)], null, .16, cx + .26, h, cz - .26, x);
      else if (q < .14) M(P, 'tree_single_A', null, .2, cx - .28, h + .02, cz - .28, y);
      else if (q > .8) M(P, q > .9 ? 'hill_single_A' : 'hill_single_B', null, .46, cx - .08, h, cz - .18, x);
    } else if (c.t === 'a' && !lleno && !c.r) {
      if (q < .16) { M(P, 'waterlily_A', null, .13, cx - .22, h, cz + .2, x); M(P, 'waterlily_B', null, .16, cx + .12, h, cz + .3, y); }
      else if (q > .88) M(P, 'waterplant_B', null, .1, cx + .3, h, cz - .26, x);
      else if (q > .8) M(P, 'rock_single_A', null, .22, cx - .26, h, cz - .24, y);
    }
  }
  function montar(s) {
    fijo?.traverse(o => o.isInstancedMesh && o.dispose()); if (fijo) escena.remove(fijo);
    const P = [], n = s.n, tinta = j => j >= 0 ? R.TRIBUS[s.jugadores[j].tribu].color : '#8d8473';
    // la mesa y el marco del tablero
    const mx = n / 2 + .25, mz = (n - 1) * FILA / 2 + .5, fondo = n * FILA + .5;
    P.push(['caja', '#4a3120', [140, .2, 140], [mx, -.42, mz]], ['caja', '#7c5330', [n + 1.9, .3, fondo + 1.4], [mx, -.17, mz]], ['caja', '#1f2a33', [n + .9, .3, fondo + .4], [mx, -.14, mz]]);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const c = s.mapa[y * n + x], cx = wx(x, y), cz = wz(y), q = Math.floor(azar(x, y) * 3);
      if (!c) { P.push(['hex', ['#4b3d2f', '#463829', '#504233'][q], [.95, .06, .95], [cx, .03, cz]], ['hex', '#5a4a39', [.62, .012, .62], [cx, .066, cz]]); continue; }
      const h = alto(c, x, y);
      const clima = Math.sin(x * .45 + n) * Math.cos(y * .38 + .7), tono = c.t === 'l' && clima > .45 ? SECO : c.t === 'l' && clima < -.5 ? FRESCO : TONO[c.t];
      const agua = c.t === 'a' || c.t === 'p', v2 = azar(x, y, 7);
      if (atlas) { if (agua) M(P, 'hex_water', null, 1.1547, cx, h + .1, cz, 0, 1, c.t === 'p' ? ['#7f9fe0', '#7898da', '#86a6e6'][q] : ['#d8f0ff', '#cdeaff', '#e2f5ff'][q]); else M(P, 'hex_grass', null, 1.1547, cx, h, cz, 0, 1, c.t === 'm' ? ['#bdb6a6', '#b3ac9c', '#c6bfb0'][q] : c.t === 'b' ? ['#9fc98f', '#96c286', '#a8d098'][q] : clima > .45 ? ['#e6e4a8', '#dedc9e', '#ecebb4'][q] : clima < -.4 ? ['#b4dc98', '#aad58e', '#bde2a2'][q] : ['#cfe6a0', '#c6e096', '#d7ebaa'][q]); }
      else if (c.t === 'a' || c.t === 'p') P.push(['hex', tono[q], [.97, h, .97], [cx, h / 2, cz]]);
      else P.push(['hex', (c.t === 'm' ? ROCA : TIERRA)[q], [.98, h - .04, .98], [cx, (h - .04) / 2, cz]], ['hex', tono[q], [.93, .04, .93], [cx, h - .02, cz]]);
      if (atlas) adorno(P, s, c, x, y, cx, cz, h);
      else if (c.t === 'b') (c.e || c.ci ? [[-.34, -.34], [.34, -.32]] : [[-.24, -.2], [.22, -.26], [-.02, .2], [.3, .16], [-.32, .22]]).forEach(([a, b], i) => {
        if (c.r && i > 2) return;
        const k = .8 + azar(x, y, i) * .5, tx = cx + a + (azar(x, y, i + 9) - .5) * .1, tz = cz + b;
        P.push(['cil', '#6e4526', [.05, .12, .05], [tx, h + .06, tz]], ['cono', i % 2 ? HOJA : '#357a43', [.26 * k, .4 * k, .26 * k], [tx, h + .12 + .2 * k, tz]]);
      });
      if (c.t === 'm' && !atlas) { const k = c.e ? .6 : 1, a = c.e ? -.2 : 0; P.push(['cono4', '#8f8474', [.62 * k, .5 * k, .62 * k], [cx - .12 + a, h + .25 * k, cz - .1 + a], .4], ['cono4', '#f4f1ea', [.22 * k, .18 * k, .22 * k], [cx - .12 + a, h + .42 * k, cz - .1 + a], .4]); if (!c.e) P.push(['cono4', '#7d7365', [.44, .34, .44], [cx + .22, h + .17, cz + .16], 1], ['cono4', '#f4f1ea', [.15, .12, .15], [cx + .22, h + .29, cz + .16], 1]); }
      if (!agua && !c.ci) { // manchas de hierba, matas, flores y piedras: que una casilla vacía no sea una tabla
        const libre = !c.e && !c.ru, n1 = c.t === 'm' ? 2 : libre ? 5 : 2;
        for (let i = 0; i < n1; i++) { const a = azar(x, y, 20 + i) * 6.283, d = .2 + azar(x, y, 30 + i) * .2, k = .1 + azar(x, y, 40 + i) * .12; P.push(['hex', c.t === 'm' ? '#8f897b' : c.t === 'b' ? ['#5f9440', '#578b3a'][i % 2] : clima > .45 ? ['#b3ae5c', '#a8a352'][i % 2] : ['#86ad3e', '#7ba236', '#90b648'][i % 3], [k * 1.6, .012, k], [cx + Math.cos(a) * d, h + .006, cz + Math.sin(a) * d * .9], a]); }
        if (c.t !== 'm') for (let i = 0; i < (libre ? 6 : 3); i++) { const a = azar(x, y, 50 + i) * 6.283, d = .3 + azar(x, y, 60 + i) * .14, tx = cx + Math.cos(a) * d, tz = cz + Math.sin(a) * d * .9, s1 = .035 + azar(x, y, 70 + i) * .03; P.push(['cono4', i % 2 ? '#6fae4f' : '#5c9c45', [s1, s1 * 2.4, s1], [tx, h + s1 * 1.2, tz], a]); if (i % 3 === 0 && c.t === 'l') P.push(['octa', ['#f6e27a', '#f2a7c0', '#ffffff'][Math.floor(v2 * 3)], [.03, .03, .03], [tx + .05, h + .035, tz + .02]]); }
        if (v2 > .55) P.push(['ico', '#a7a195', [.07, .05, .06], [cx + .33 * Math.cos(v2 * 40), h + .02, cz + .3 * Math.sin(v2 * 40)], v2 * 9]);
      }
      const lados = R.vecinas(x, y).map(([a, b]) => { const dx = wx(a, b) - cx, dz = wz(b) - cz; return { v: R.cas(s, a, b), dx, dz }; });
      if (agua) { for (const { v, dx, dz } of lados) if (v && v.t !== 'a' && v.t !== 'p') P.push(['caja', '#e6d59c', [.56, .04, .13], [cx + dx * .44, h + .012, cz + dz * .44], Math.atan2(dx, dz)], ['caja', '#f8fbff', [.4, .012, .035], [cx + dx * .3, h + .008, cz + dz * .3], Math.atan2(dx, dz)]); if (v2 > .5) P.push(['caja', '#f2f8ff', [.2, .01, .03], [cx - .1 + v2 * .2, h + .006, cz + .1 - v2 * .3], .3], ['caja', '#f2f8ff', [.13, .01, .025], [cx + .12, h + .006, cz - .16 + v2 * .2], .3]); }
      if (c.c) { let alguno = false; for (const { v, dx, dz } of lados) if (v && (v.c || v.ci)) { alguno = true; P.push(['caja', '#b08a56', [.52, .02, .13], [cx + dx * .25, h + .012, cz + dz * .25], Math.atan2(-dz, dx)]); } P.push(['cil', '#b08a56', [alguno ? .15 : .3, .02, alguno ? .15 : .3], [cx, h + .012, cz]]); }
      if (c.e) edificio(P, c.e, cx, h, cz, tinta(c.o)); else if (c.r) recurso(P, c.r, cx, h, cz);
      if (c.ru && atlas) M(P, 'building_destroyed', null, .72, cx, h, cz - .06, x);
      else if (c.ru) for (const [a, b, al] of [[-.18, -.1, .3], [.12, -.16, .16], [.06, .16, .22]]) P.push(['cil', '#b9b2a2', [.1, al, .1], [cx + a, h + al / 2, cz + b]]);
      if (c.rq) P.push(['cil', PIEDRA, [.22, .08, .22], [cx, h + .04, cz]], ['octa', ORO, [.16, .24, .16], [cx, h + .26, cz]]);
      if (c.o != null) { // la linde del territorio
        const col = tinta(c.o);
        for (const { v, dx, dz } of lados) if (!v || v.d !== c.d) P.push(['caja', col, [.5, .035, .055], [cx + dx * .445, h + .018, cz + dz * .445], Math.atan2(dx, dz)]);
      }
    }
    for (const c of s.ciudades) { // casitas alrededor, con el centro libre para la guarnición
      const cx = wx(c.x, c.y), cz = wz(c.y), h = alto({ t: 'l' }, c.x, c.y), col = tinta(c.dueno), casas = c.dueno < 0 ? 3 : Math.min(9, c.nivel + 3);
      P.push(['hex', '#d9c9a3', [.86, .02, .86], [cx, h + .01, cz]]);
      if (atlas) {
        const n = c.dueno < 0 ? 3 : Math.min(7, c.nivel + 2), a0 = 1.5708 + 6.283 / n / 2;
        for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283, r = .33, mo = c.cap && i === Math.floor(n / 2) ? 'tower_B' : c.nivel >= 4 && i === 1 ? 'tavern' : c.nivel >= 6 && i === n - 2 ? 'church' : i % 2 ? 'home_B' : 'home_A'; M(P, mo, col, mo === 'tower_B' ? .24 : mo === 'tavern' || mo === 'church' ? .27 : .24, cx + Math.cos(a) * r, h, cz + Math.sin(a) * r, 1.5708 - a); }
        if (c.muralla) for (let i = 0; i < 6; i++) { const a = i * 1.0472; M(P, i === 1 ? 'wall_straight_gate' : 'wall_straight', col, .52, cx + Math.cos(a) * .45, h, cz + Math.sin(a) * .45, Math.atan2(Math.cos(a), Math.sin(a)), .75); }
        continue;
      }
      for (let i = 0; i < casas; i++) { const a = i / casas * 6.283 + c.id, r = .34 + (i % 2) * .04; casa(P, cx + Math.cos(a) * r, h, cz + Math.sin(a) * r * .9 - .02, .17 + (i % 3) * .02, col, a); }
      if (c.cap) { P.push(['caja', PARED, [.16, .4, .16], [cx - .3, h + .2, cz - .34]], ['cono4', col, [.26, .18, .26], [cx - .3, h + .49, cz - .34], Math.PI / 4], ['cil', MADERA, [.02, .2, .02], [cx - .3, h + .66, cz - .34]], ['caja', col, [.12, .07, .015], [cx - .24, h + .72, cz - .34]]); }
      if (c.muralla) for (const [a, b, g] of [[0, -.46, 0], [0, .46, 0], [-.46, 0, 1.5708], [.46, 0, 1.5708]]) P.push(['caja', '#b9bec4', [.98, .16, .07], [cx + a, h + .08, cz + b], g]);
    }
    fijo = lotes(P); escena.add(fijo);
  }

  /* ---------- letreros ---------- */
  const texturas = new Map();
  function letrero(txt, fondo, tinta = '#fff', alto = .2) {
    const k = txt + fondo + tinta;
    if (!texturas.has(k)) {
      const c = document.createElement('canvas'), x = c.getContext('2d'), f = '600 44px system-ui, "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
      x.font = f; const w = Math.ceil(x.measureText(txt).width) + 36; c.width = w; c.height = 64;
      x.font = f; x.fillStyle = fondo; x.beginPath(); x.roundRect(0, 0, w, 64, 26); x.fill();
      x.fillStyle = tinta; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, 35);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; texturas.set(k, { t, r: w / 64 });
    }
    const { t, r } = texturas.get(k), sp = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
    sp.scale.set(alto * r, alto, 1); sp.renderOrder = 10; return sp;
  }

  /* ---------- miniaturas: figura poligonal sobre una peana del color de la tribu ---------- */
  function mini(u, tinta) {
    const g = new T.Group(), fig = new T.Group(); g.add(fig);
    const p = (geo, col, s, pos, rx = 0, ry = 0, rz = 0, en = fig) => { const m = new T.Mesh(GEO[geo], mat(col)); m.scale.set(...s); m.position.set(...pos); m.rotation.set(rx, ry, rz); m.castShadow = true; en.add(m); return m; };
    p('cil', '#f4efe2', [.66, .03, .66], [0, .015, 0], 0, 0, 0, g); p('cil', tinta, [.6, .07, .6], [0, .05, 0], 0, 0, 0, g);
    const persona = (x, y, z, k = 1, ropa = tinta) => { p('torso', ropa, [.2 * k, .26 * k, .2 * k], [x, y + .13 * k, z]); p('ico', PIEL, [.15 * k, .15 * k, .15 * k], [x, y + .33 * k, z]); };
    const caballo = pelo => { p('caja', pelo, [.16, .16, .4], [0, .3, 0]); for (const [a, b] of [[-.05, -.14], [.05, -.14], [-.05, .14], [.05, .14]]) p('caja', pelo, [.045, .2, .045], [a, .14, b]); p('caja', pelo, [.1, .2, .1], [0, .44, .2], -.5); p('caja', pelo, [.09, .09, .18], [0, .53, .29]); p('caja', OSCURO, [.03, .14, .03], [0, .3, -.22], .5); };
    const b = .08;
    const figura = (n, k = .225, x = 0, y = b, z = 0) => { const F = MOD['f_' + n]; if (!F || !atlas) return false; const m = new T.Mesh(F.g, matFig[F.tex]); m.scale.setScalar(k); m.position.set(x, y, z); m.castShadow = true; fig.add(m); return true; };
    if (!u.mar && atlas) {
      let hecho = true;
      switch (u.tipo) {
        case 'jinete': caballo('#9c6b3c'); figura('jinete', .17, 0, b + .26, -.04); break;
        case 'caballero': caballo('#e9e2d4'); p('caja', tinta, [.18, .1, .3], [0, b + .25, -.02]); figura('caballero', .17, 0, b + .28, -.04); break;
        case 'colono': p('caja', MADERA, [.26, .07, .36], [-.08, b + .14, -.04]); for (const [a, c] of [[-.22, -.14], [.06, -.14], [-.22, .08], [.06, .08]]) p('cil', '#6e4526', [.15, .04, .15], [a, b + .08, c], 0, 0, Math.PI / 2); p('cil', '#f4efe2', [.26, .32, .26], [-.08, b + .24, -.05], Math.PI / 2); figura('colono', .16, .17, b, .14); break;
        default: hecho = figura(u.tipo);
      }
      if (hecho) { g.scale.setScalar(TAM); return g; }
    }
    if (u.mar) { p('caja', MADERA, [.26, .12, .52], [0, b + .06, 0]); p('cono4', MADERA, [.26, .16, .26], [0, b + .06, .32], Math.PI / 2, Math.PI / 4); p('cil', '#6e4526', [.03, .5, .03], [0, b + .34, 0]); p('caja', '#f4efe2', [.3, .26, .02], [0, b + .4, .02]); p('caja', tinta, [.12, .07, .02], [.06, b + .62, 0]); }
    else switch (u.tipo) {
      case 'lancero': persona(0, b, 0); p('cil', MADERA, [.025, .62, .025], [.14, b + .31, .04]); p('cono', METAL, [.06, .12, .06], [.14, b + .68, .04]); break;
      case 'arquero': persona(0, b, 0); { const a = new T.Mesh(new T.TorusGeometry(.16, .015, 4, 8, Math.PI), mat(MADERA)); a.position.set(.14, b + .22, .06); a.rotation.set(0, Math.PI / 2, -Math.PI / 2); a.castShadow = true; fig.add(a); } p('cil', '#f4efe2', [.008, .32, .008], [.14, b + .22, .06]); p('caja', MADERA, [.06, .16, .06], [-.08, b + .2, -.1], .3); break;
      case 'jinete': caballo('#9c6b3c'); persona(0, b + .3, -.02, .85); break;
      case 'escudero': persona(0, b, 0, 1.05); p('cil', METAL, [.26, .04, .26], [.02, b + .17, .14], Math.PI / 2); p('cil', tinta, [.14, .05, .14], [.02, b + .17, .145], Math.PI / 2); break;
      case 'espadachin': persona(0, b, 0, 1.05); p('caja', METAL, [.03, .34, .012], [.15, b + .4, .04]); p('caja', MADERA, [.1, .025, .03], [.15, b + .23, .04]); p('cil', METAL, [.16, .03, .16], [-.12, b + .16, .08], Math.PI / 2); p('caja', METAL, [.17, .05, .17], [0, b + .43, 0]); break;
      case 'catapulta': p('caja', MADERA, [.3, .06, .44], [0, b + .1, 0]); for (const [a, c] of [[-.17, -.14], [.17, -.14], [-.17, .14], [.17, .14]]) p('cil', '#6e4526', [.14, .04, .14], [a, b + .07, c], 0, 0, Math.PI / 2); p('caja', MADERA, [.05, .3, .05], [-.1, b + .26, -.04]); p('caja', MADERA, [.05, .3, .05], [.1, b + .26, -.04]); p('caja', '#a8703f', [.04, .04, .5], [0, b + .36, .04], -.6); p('ico', PIEDRA, [.11, .11, .11], [0, b + .52, .24]); break;
      case 'caballero': caballo('#e9e2d4'); p('caja', tinta, [.18, .1, .3], [0, b + .25, -.02]); persona(0, b + .3, -.02, .85, METAL); p('cil', MADERA, [.022, .6, .022], [.13, b + .5, .1], 1.1); p('cono', METAL, [.05, .1, .05], [.13, b + .64, .37], 1.1); break;
      case 'chaman': p('cono', tinta, [.28, .36, .28], [0, b + .18, 0]); p('ico', PIEL, [.14, .14, .14], [0, b + .4, 0]); p('cono', '#5b3f8f', [.18, .16, .18], [0, b + .52, 0]); p('cil', MADERA, [.025, .56, .025], [.15, b + .28, .03]); p('ico', '#9be7ff', [.09, .09, .09], [.15, b + .6, .03]); break;
      case 'explorador': persona(0, b, 0, .92); p('cono', '#6e4526', [.24, .1, .24], [0, b + .4, 0]); p('cil', MADERA, [.02, .4, .02], [.13, b + .2, .04]); p('caja', '#e9dcc0', [.1, .1, .08], [-.02, b + .16, -.12]); break;
      case 'colono': p('caja', MADERA, [.3, .08, .44], [0, b + .14, 0]); for (const [a, c] of [[-.18, -.13], [.18, -.13], [-.18, .13], [.18, .13]]) p('cil', '#6e4526', [.16, .04, .16], [a, b + .08, c], 0, 0, Math.PI / 2); p('cil', '#f4efe2', [.3, .4, .3], [0, b + .24, -.02], Math.PI / 2); p('caja', tinta, [.3, .03, .1], [0, b + .4, -.02]); persona(0, b + .12, .26, .6); break;
      case 'coloso': p('caja', '#a39c8f', [.34, .36, .24], [0, b + .34, 0]); p('caja', '#b4ad9f', [.2, .18, .18], [0, b + .62, 0]); for (const a of [-.24, .24]) p('caja', '#958e82', [.12, .34, .14], [a, b + .32, 0]); for (const a of [-.09, .09]) p('caja', '#958e82', [.13, .18, .16], [a, b + .09, 0]); p('caja', tinta, [.36, .06, .26], [0, b + .2, 0]); p('octa', '#9be7ff', [.07, .07, .07], [0, b + .63, .1]); break;
    }
    fig.scale.setScalar(u.tipo === 'coloso' && !u.mar ? 1.3 : 1.2); g.scale.setScalar(TAM);
    return g;
  }

  const tropas = new Map(), grupoU = new T.Group(), marcas = new T.Group(), rotulos = new T.Group(), chispas = new T.Group(); escena.add(grupoU, marcas, rotulos, chispas);
  const anims = []; let ultimo = null, pedido = false;
  const alturaEn = (s, x, y) => { const c = s.mapa[y * s.n + x]; return c ? alto(c, x, y) : .05; };
  const fondo = (s, x, y) => { const c = s.mapa[y * s.n + x]; return wz(y) + (c && !c.ci && (c.e || c.t === 'm') ? .2 : 0); };
  const tintaDe = (s, j) => R.TRIBUS[s.jugadores[j].tribu].color;

  function tropasAlDia(s, miTurno) {
    const vivas = new Set();
    for (const u of s.unidades) {
      vivas.add(u.id);
      let m = tropas.get(u.id); const clave = u.tipo + (u.mar ? 'm' : '') + u.j, y = alturaEn(s, u.x, u.y);
      if (m && m.clave !== clave) { grupoU.remove(m.g); m = null; }
      if (!m) {
        m = { g: mini(u, tintaDe(s, u.j)), clave, x: u.x, y: u.y, vida: null }; tropas.set(u.id, m); grupoU.add(m.g);
        m.g.position.set(wx(u.x, u.y), y, fondo(s, u.x, u.y));
        if (ultimo) anims.push({ o: m.g, t0: performance.now(), dur: 320, tipo: 'nace' });
      } else if (m.x !== u.x || m.y !== u.y) {
        const de = m.g.position.clone(), a = new T.Vector3(wx(u.x, u.y), y, fondo(s, u.x, u.y));
        m.g.rotation.y = Math.atan2(a.x - de.x, a.z - de.z);
        anims.push({ o: m.g, t0: performance.now(), dur: 180 + 140 * Math.min(3, de.distanceTo(a)), tipo: 'salto', de, a });
        m.x = u.x; m.y = u.y;
      }
      const hecho = u.j === s.yo && miTurno && u.mov && u.atq, vet = u.vet ? '★' : '', txt = vet + u.vida, bajo = u.vida <= R.tope(u) / 2;
      if (m.vida !== txt + hecho) {
        if (m.sp) m.g.remove(m.sp);
        m.sp = letrero(txt, bajo ? '#c4332b' : hecho ? 'rgba(90,84,78,.9)' : 'rgba(27,19,13,.92)', '#fff', .26); m.sp.position.set(.26, u.tipo === 'coloso' ? 1.05 : .9, 0); m.g.add(m.sp); m.vida = txt + hecho;
      }
    }
    for (const [id, m] of tropas) if (!vivas.has(id)) { tropas.delete(id); if (ultimo) anims.push({ o: m.g, t0: performance.now(), dur: 520, tipo: 'cae' }); else grupoU.remove(m.g); }
  }

  const matMarca = { activa: new T.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: .8, depthTest: false, side: T.DoubleSide }), ir: new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85, depthTest: false }), rojo: new T.MeshBasicMaterial({ color: '#ff4033', transparent: true, opacity: .95, depthTest: false, side: T.DoubleSide }), sel: new T.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: .95, depthTest: false, side: T.DoubleSide }), borde: new T.MeshBasicMaterial({ color: '#10161f', transparent: true, opacity: .5, depthTest: false }) };
  function marcar(e) {
    marcas.clear(); rotulos.clear();
    const { s } = e, plano = (geo, m, x, y, k, alto = .03) => { const o = new T.Mesh(GEO[geo], m); o.rotation.x = -Math.PI / 2; o.scale.setScalar(k); o.position.set(wx(x, y), alturaEn(s, x, y) + alto, wz(y)); o.renderOrder = 5; marcas.add(o); };
    for (const p of e.ir.values()) { plano('disco', matMarca.borde, p.x, p.y, .32); plano('disco', matMarca.ir, p.x, p.y, .25, .035); }
    for (const { o, r } of e.blancos) { plano('aro', matMarca.rojo, o.x, o.y, .9); const sp = letrero((r.mata ? '☠' : '−' + r.dano) + (r.contra ? ` ↩${r.contra}` : ''), '#c4332b', '#fff', .26); sp.position.set(wx(o.x, o.y), 1.1, wz(o.y)); rotulos.add(sp); }
    for (const u of s.unidades) if (e.activas?.has(u.id) && !(e.sel && e.sel.x === u.x && e.sel.y === u.y)) plano('aro', matMarca.activa, u.x, u.y, .62, .03);
    if (e.sel) plano('aro', matMarca.sel, e.sel.x, e.sel.y, .98, .04);
    for (const c of s.ciudades) {
      const sp = letrero((c.cap ? '★ ' : '') + c.nombre + (c.dueno >= 0 ? ' ' + c.nivel : ''), 'rgba(16,22,34,.82)', c.elegir && c.dueno === s.yo ? '#ffd166' : '#fff', .2);
      sp.position.set(wx(c.x, c.y), .12, wz(c.y) + .5); rotulos.add(sp);
    }
  }

  function encuadrar(cam) {
    const w = lienzo.clientWidth, h = lienzo.clientHeight, k = Math.min(devicePixelRatio || 1, 2);
    if (lienzo.width !== Math.round(w * k) || lienzo.height !== Math.round(h * k)) { rend.setPixelRatio(k); rend.setSize(w, h, false); }
    camara.aspect = w / h; camara.updateProjectionMatrix();
    const D = distancia(cam);
    const X = cam.x + .25, Z = cam.y * FILA;
    camara.position.set(X, D * Math.sin(ELEV), Z + D * Math.cos(ELEV)); camara.lookAt(X, 0, Z);
    sol.target.position.set(X, 0, Z); sol.position.set(X - 7, 16, Z - 5);
  }
  const distancia = cam => 5.6 / (2 * Math.tan(FOV * Math.PI / 360) * Math.min(1.15, lienzo.clientWidth / Math.max(1, lienzo.clientHeight))) / cam.z;

  function cuadro() {
    pedido = false;
    if (!ultimo) return;
    const ahora = performance.now(), e = ultimo;
    for (let i = anims.length - 1; i >= 0; i--) {
      const a = anims[i], t = Math.min(1, (ahora - a.t0) / a.dur), q = t * t * (3 - 2 * t);
      if (a.tipo === 'salto') { a.o.position.lerpVectors(a.de, a.a, q); a.o.position.y += Math.sin(t * Math.PI) * .35; }
      else if (a.tipo === 'nace') a.o.scale.setScalar(TAM * (.2 + .8 * q));
      else if (a.tipo === 'cae') { a.o.rotation.z = q * 1.5; a.o.position.y -= .004; a.o.scale.setScalar(TAM * (1 - q * .5)); }
      if (t >= 1) { if (a.tipo === 'cae') grupoU.remove(a.o); anims.splice(i, 1); }
    }
    for (let i = e.efectos.length - 1; i >= 0; i--) { // números que suben al recibir daño o curarse
      const f = e.efectos[i], t = (ahora - f.t) / 1200;
      if (!f.sp && t < 1) { f.sp = letrero(f.txt, f.bien ? '#2f9e4f' : '#c4332b', '#fff', .34); chispas.add(f.sp); }
      if (t >= 1) { if (f.sp) chispas.remove(f.sp); e.efectos.splice(i, 1); continue; }
      f.sp.position.set(wx(f.x, f.y), .9 + t * .8, wz(f.y)); f.sp.material.opacity = 1 - t * t;
    }
    encuadrar(e.cam); rend.render(escena, camara);
    if (anims.length || e.efectos.length) pedir();
  }
  const pedir = () => { if (!pedido) { pedido = true; requestAnimationFrame(cuadro); } };

  /* ---------- la muestra de cada tribu para el selector ---------- */
  const SENA = { brezo: [['tree_single_B', .34, .42, -.2], ['tree_single_B', .3, .62, .0], ['building_grain', .5, .34, .22]], cumbre: [['mountain_A', .7, .42, -.22], ['resource_stone', .3, .5, .26]], ribera: [['hex_water', .75, .52, .12, .02], ['barrel', .12, .2, .3], ['crate_A_big', .13, .34, .38]], fronda: [['tree_single_A', .36, .4, -.3], ['tree_single_A', .3, .62, -.12], ['tent', .34, .44, .16], ['target', .16, .68, .3]], estepa: [['building_grain', .62, .44, .0], ['hill_single_A', .4, .4, -.36]], yunque: [['tower_A', .36, .46, -.2], ['blacksmith', .46, .46, .22]], senda: [['tent', .4, .44, -.14], ['crate_A_big', .14, .62, .16], ['barrel', .12, .4, .26]], candil: [['church', .46, .44, -.16], ['well', .2, .5, .28]] };
  const retratos = new Map(); let rend2 = null, esc2 = null, cam2 = null;
  async function retrato(destino, tribu) {
    if (!retratos.has(tribu)) {
      await listo;
      if (!rend2) {
        rend2 = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); rend2.setSize(360, 270, false);
        esc2 = new T.Scene(); esc2.add(new T.HemisphereLight(0xfff1d6, 0x4d3f33, 1.3)); const l = new T.DirectionalLight(0xfff2d8, 2.2); l.position.set(-3, 6, 4); esc2.add(l);
        cam2 = new T.PerspectiveCamera(30, 4 / 3, .1, 20); cam2.position.set(0, 2.05, 3.2); cam2.lookAt(0, .2, -.02);
      }
      const g = new T.Group(), col = R.TRIBUS[tribu].color;
      const pone = (n, tinta, ancho, x, z, y = 0, ry = 0) => { const m = new T.Mesh(MOD[n].g, matDe(tinta)); m.scale.setScalar(ancho / MOD[n].ancho); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); };
      pone('hex_grass', null, 2.1, 0, 0);
      pone('home_A', col, .3, -.5, -.28, 0, .3); pone('home_B', col, .32, -.22, -.5, 0, -.2); pone('tower_B', col, .3, -.62, .06); pone('flag_blue', col, .2, -.3, -.1, 0, 1);
      for (const [n, a, x, z, y] of SENA[tribu]) pone(n, n === 'tower_A' || n === 'blacksmith' || n === 'church' || n === 'tent' ? col : null, a, x, z, y || 0);
      const tipo = { estepa: 'jinete', yunque: 'escudero' }[tribu] || 'lancero';
      const m1 = mini({ tipo }, col); m1.position.set(-.06, 0, .3); m1.scale.setScalar(1.05); g.add(m1);
      if (tribu === 'senda') { const m2 = mini({ tipo }, col); m2.position.set(-.5, 0, .44); m2.scale.setScalar(1.05); g.add(m2); }
      const al = mini({ tipo: 'aldeano' }, col); al.position.set(.28, 0, .62); al.scale.setScalar(.8); g.add(al);
      esc2.add(g); rend2.render(esc2, cam2); esc2.remove(g);
      const c = document.createElement('canvas'); c.width = 360; c.height = 270; c.getContext('2d').drawImage(rend2.domElement, 0, 0); retratos.set(tribu, c);
    }
    if (destino.isConnected) { destino.width = 360; destino.height = 270; destino.getContext('2d').drawImage(retratos.get(tribu), 0, 0); }
  }

  const rayo = new T.Raycaster(), suelo = new T.Plane(new T.Vector3(0, 1, 0), -.2), punto = new T.Vector3();
  return api = {
    /** e: { s, cam, sel, ir, blancos, efectos, miTurno, entero } (entero: cambió la partida, no solo la cámara) */
    pinta(e) {
      const nueva = !ultimo || ultimo.s !== e.s;
      if (nueva) {
        const f = e.s.n + '|' + JSON.stringify(e.s.mapa) + JSON.stringify(e.s.ciudades);
        if (f !== firma) { firma = f; montar(e.s); }
        if (!ultimo || ultimo.id !== e.id) { for (const m of tropas.values()) grupoU.remove(m.g); tropas.clear(); anims.length = 0; ultimo = null; }
        tropasAlDia(e.s, e.miTurno);
      }
      if (nueva || e.marcas !== ultimo?.marcas) marcar(e);
      ultimo = e; pedir();
    },
    retrato,
    casilla(px, py) {
      const b = lienzo.getBoundingClientRect();
      rayo.setFromCamera(new T.Vector2((px - b.left) / b.width * 2 - 1, -((py - b.top) / b.height) * 2 + 1), camara);
      if (!rayo.ray.intersectPlane(suelo, punto)) return [-1, -1];
      const rf = (punto.z - .5) / FILA, qf = punto.x - .5 - rf / 2; let q = Math.round(qf), r = Math.round(rf); const sf = -qf - rf, t = Math.round(sf), dq = Math.abs(q - qf), dr = Math.abs(r - rf), ds = Math.abs(t - sf);
      if (dq > dr && dq > ds) q = -r - t; else if (dr > ds) r = -q - t;
      return [q + (r - (r & 1)) / 2, r];
    },
    /** píxeles que ocupa una casilla en el centro de la pantalla, a lo ancho y a lo alto */
    escala(cam) { const x = lienzo.clientHeight / (2 * distancia(cam) * Math.tan(FOV * Math.PI / 360)); return { x, y: x * Math.sin(ELEV) * FILA }; }
  };
}
