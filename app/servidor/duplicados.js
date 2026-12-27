// ¿Es esta canción una que ya está en la partida?
// Devuelve 'misma' (se rechaza), 'duda' (la mira el administrador) o 'distinta'.
// Un falso rechazo no es grave: quien la pone puede decir que es otra y pasa a 'duda'.

const VERSION = /\b(remix(ed)?|cover(ed)?|live|directo|en vivo|concert|concierto|acoustic|acustic[oa]|piano|guitar|guitarra|violin|orchestral?|orquesta|orquestal|symphonic|metal|rock|jazz|lo ?fi|8 ?bits?|16 ?bits?|chiptune|arrange(d|ment)?|version|ver|instrumental|karaoke|nightcore|slowed|reverb|sped up|extended|extendida|remaster(ed)?|remastered|reorchestrated|medley|mashup|edit|tv size|full|short|en espanol|spanish|english|japanese|latino|castellano)\b/g;
const RUIDO = /\b(official|oficial|video|videoclip|audio|music|musica|mv|amv|pv|ost|o s t|original|soundtrack|sound track|bso|banda sonora|hd|hq|4k|1080p|720p|60fps|lyrics?|letra|sub(s|titulad[oa])?|with|con|visualizer|topic|high quality|game rip|gamerip|theme song|1 hour|10 hours|1 hora)\b/g;
const VACIAS = new Set(['the', 'a', 'an', 'of', 'and', 'el', 'la', 'los', 'las', 'de', 'del', 'y', 'en', 'in', 'to', 'no', 'feat', 'ft', 'from', 'by', 's']);
// Títulos que se repiten en mil juegos: coincidir en ellos no dice nada si el origen es otro.
const GENERICO = new Set(['main', 'theme', 'title', 'menu', 'opening', 'ending', 'op', 'ed', 'intro', 'outro', 'credits', 'battle', 'boss', 'final', 'fight', 'overworld', 'tema', 'principal', 'batalla', 'jefe', 'song', 'cancion', 'prologue', 'epilogue', 'staff', 'roll', 'victory', 'game', 'over', 'stage', 'level', 'town', 'shop']);

export function limpiar(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/['’`´]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}
const sinRuido = s => s.replace(RUIDO, ' ').replace(/\s+/g, ' ').trim();
export function versiones(s) { return new Set((limpiar(s).match(VERSION) || [])); }
export function nucleo(s) {
  const base = limpiar(s);
  const n = sinRuido(base.replace(VERSION, ' '));
  return n || sinRuido(base) || base;
}
const fichas = s => s.split(' ').filter(t => t && !VACIAS.has(t));
const ROMANOS = { ii: '2', iii: '3', iv: '4', vi: '6', vii: '7', viii: '8', ix: '9', xi: '11', xii: '12', xiii: '13', xiv: '14', xv: '15', xvi: '16' };
const numeros = t => t.map(x => ROMANOS[x] || x).filter(x => /^\d+$/.test(x)).sort().join(',');

function dados(a, b) { // parecido por pares de letras, tolera erratas
  a = a.replace(/ /g, ''); b = b.replace(/ /g, '');
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  const m = new Map(); let n = 0;
  for (let i = 0; i < a.length - 1; i++) { const p = a.slice(i, i + 2); m.set(p, (m.get(p) || 0) + 1); }
  for (let i = 0; i < b.length - 1; i++) { const p = b.slice(i, i + 2), c = m.get(p); if (c) { n++; m.set(p, c - 1); } }
  return 2 * n / (a.length + b.length - 2);
}
function erratas(a, b) { // distancia de edición
  let f = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const g = [i]; for (let j = 1; j <= b.length; j++) g[j] = Math.min(f[j] + 1, g[j - 1] + 1, f[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); f = g; }
  return f[b.length];
}
export function parecido(a, b) {
  const [ta, tb] = [a, b].map(s => fichas(s).map(t => ROMANOS[t] || t));
  if (!ta.length || !tb.length) return dados(a, b);
  const ja = ta.join(''), jb = tb.join(''), largo = Math.max(ja.length, jb.length);
  const dif = largo < 120 ? erratas(ja, jb) : 99;
  // una palabra cambiada por otra no es una errata: son dos temas con nombre parecido
  const suelta = (x, y) => x.some(p => !y.some(q => p === q || (p.length > 3 && erratas(p, q) <= Math.max(1, Math.floor(p.length / 4)))));
  if (dif > 2 && suelta(ta, tb) && suelta(tb, ta)) return Math.min(.6, dados(ja, jb));
  if (largo >= 8 && dif / largo <= .13) return Math.max(.93, dados(ja, jb));
  return Math.max(dados(ta.join(' '), tb.join(' ')), dados([...ta].sort().join(' '), [...tb].sort().join(' ')));
}
const contiene = (grande, chico) => { const g = new Set(fichas(grande)), c = fichas(chico); return c.length > 0 && c.every(t => g.has(t)); };

export function mismoOrigen(a, b) {
  const x = sinRuido(limpiar(a)) || limpiar(a), y = sinRuido(limpiar(b)) || limpiar(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  const nx = numeros(fichas(x)), ny = numeros(fichas(y));
  const sigla = (c, l) => c.length >= 2 && l.includes(' ') && [t => ROMANOS[t] || (/^\d+$/.test(t) ? t : t[0]), t => ROMANOS[t] || /^\d+$/.test(t) ? t : t[0]].some(f => c === l.split(' ').map(f).join(''));
  if (sigla(x.replace(/ /g, ''), y) || sigla(y.replace(/ /g, ''), x)) return .95;
  if (nx && ny && nx !== ny) return .3;                        // Persona 4 y Persona 5
  const p = parecido(x, y);
  if (contiene(x, y) || contiene(y, x)) return nx === ny ? Math.max(p, .86) : Math.max(p, .6);
  return p;
}

export function comparar(n, v) {
  if (n.video === v.video) return { r: 'misma', motivo: 'video' };
  const tn = nucleo(n.titulo), tv = nucleo(v.titulo);
  const vn = versiones(n.titulo + ' ' + (n.yt || '')), vv = versiones(v.titulo + ' ' + (v.yt || ''));
  const otraVersion = [...vn].some(x => !vv.has(x)) || [...vv].some(x => !vn.has(x));
  const misma = { r: 'misma', motivo: otraVersion ? 'version' : 'cancion' };
  const fn = fichas(tn), fv = fichas(tv);
  if (numeros(fn) !== numeros(fv) && numeros(fn) && numeros(fv)) return { r: 'distinta' }; // Batalla 1 y Batalla 2
  const t = parecido(tn, tv), o = mismoOrigen(n.origen, v.origen);
  const dentro = fn.length && fv.length && (contiene(tn, tv) || contiene(tv, tn));
  const generico = f => f.every(x => GENERICO.has(x) || /^\d+$/.test(x));
  const dur = n.duracion && v.duracion ? Math.abs(n.duracion - v.duracion) : null;

  if (o >= .84) {
    if (t >= .9) return misma;
    if (t >= .72) return dur !== null && dur <= 2 ? misma : { r: 'duda' };
    if (dentro && !generico(fn) && !generico(fv)) return { r: 'duda' };
    return { r: 'distinta' };
  }
  // El título original del vídeo nombra a la otra canción y a su juego
  const cruza = (x, y) => { const yt = limpiar(x.yt); return yt && contiene(yt, nucleo(y.titulo)) && contiene(yt, sinRuido(limpiar(y.origen)) || '\0'); };
  if (!generico(fn) && !generico(fv) && t >= .8 && (cruza(n, v) || cruza(v, n))) return misma;
  if (t >= .92 && !generico(fn)) {
    if (o >= .6 || (dur !== null && dur <= 2)) return { r: 'duda' };
    if (fn.length >= 2 && (dur === null || dur <= 25)) return { r: 'duda' };
  }
  return { r: 'distinta' };
}

/** Compara con todas y se queda con el caso más grave. */
export function buscar(nueva, puestas) {
  let duda = null;
  for (const c of puestas) {
    const x = comparar(nueva, c);
    if (x.r === 'misma') return { ...x, con: c };
    if (x.r === 'duda' && !duda) duda = { ...x, con: c };
  }
  return duda || { r: 'distinta' };
}

/** Propone título y origen a partir del título de YouTube, para que haya que escribir poco. */
export function proponer(yt) {
  const s = String(yt || '').replace(/\s+/g, ' ').trim();
  const quitar = /[\[(【][^\])】]*\b(official|oficial|video|audio|lyrics?|letra|hd|hq|4k|mv|ost|soundtrack|remaster(ed)?|visualizer)\b[^\])】]*[\])】]/gi;
  const marca = /\b(ost|o\.s\.t\.?|original (game )?soundtrack|soundtrack|bso|banda sonora( original)?|music|gamerip)\b/gi;
  const partes = s.replace(quitar, ' ').split(/\s+[-–—|:~•]\s+|\s*[|]\s*|:\s+/).map(p => p.trim()).filter(Boolean);
  const pulir = p => p.replace(marca, ' ').replace(/^[\s"'“”«»\-–:#\d.]+(?=\p{L})/u, '').replace(/[\s"'“”«»\-–:]+$/g, '').replace(/\s+/g, ' ').trim();
  if (partes.length < 2) return { titulo: pulir(s.replace(quitar, ' ')) || s, origen: '' };
  let i = partes.findIndex(p => { marca.lastIndex = 0; return marca.test(p) && pulir(p); });
  if (i < 0) return { titulo: pulir(partes[partes.length - 1]), origen: pulir(partes[0]) };
  const resto = partes.filter((_, k) => k !== i).map(pulir).filter(p => /\p{L}/u.test(p));
  return { titulo: resto[0] || pulir(s), origen: pulir(partes[i]) };
}

export function idVideo(texto) {
  const s = String(texto || '').trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  let u; try { u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s); } catch { return null; }
  const h = u.hostname.replace(/^(www|m|music)\./, '');
  let id = null;
  if (h === 'youtu.be') id = u.pathname.split('/')[1];
  else if (h === 'youtube.com' || h === 'youtube-nocookie.com') {
    const p = u.pathname.split('/');
    id = u.searchParams.get('v') || (['shorts', 'embed', 'live', 'v'].includes(p[1]) ? p[2] : null);
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}
