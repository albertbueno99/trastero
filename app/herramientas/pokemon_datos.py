"""Genera web/pokemon/datos.json a partir de los CSV de PokéAPI.

Uso: python herramientas/pokemon_datos.py <carpeta con los CSV>
Los CSV están en https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv y hacen falta:
pokemon_species, pokemon_species_names, pokemon_moves, pokemon_dex_numbers, pokemon,
pokemon_forms y pokemon_form_names.
Hay que repetirlo cuando salga un juego o un Pokémon nuevo.
"""
import csv, json, sys, collections, os

D = sys.argv[1]
lee = lambda f: csv.DictReader(open(os.path.join(D, f + '.csv'), encoding='utf8'))

GENS = ['Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Teselia', 'Kalos', 'Alola', 'Galar', 'Paldea']
# grupo: (grupos de versión de PokéAPI, pokédex de PokéAPI, tope forzado)
# Un Pokémon existe en un juego si tiene movimientos en él o sale en alguna de sus pokédex.
GRUPOS = {
    'rb': ([1], [], 151), 'am': ([2], [], 151), 'op': ([3], [], 251), 'cr': ([4], [], 251),
    'rz': ([5], [], 386), 'es': ([6], [], 386), 'rfvh': ([7], [], 386),
    'dp': ([8], [], 493), 'pt': ([9], [], 493), 'hgss': ([10], [], 493),
    'nb': ([11], [], 649), 'n2b2': ([14], [], 649), 'xy': ([15], [], 721), 'roza': ([16], [], 721),
    'sl': ([17], [], 0), 'usul': ([18], [], 807), 'lg': ([19], [26], 0),
    'eses': ([20, 21, 22], [27, 28, 29], 0), 'dbpr': ([23], [], 493), 'la': ([24], [30], 0),
    'ep': ([25, 26, 27], [31, 32, 33], 0), 'za': ([30, 31], [34, 35], 0),
}
# id, nombre, generación, grupo, color, tinta
JUEGOS = [
    ('rojo', 'Rojo', 1, 'rb', '#e0352b', '#fff'), ('azul', 'Azul', 1, 'rb', '#2e6fd6', '#fff'), ('amarillo', 'Amarillo', 1, 'am', '#f5c518', '#2a2100'),
    ('oro', 'Oro', 2, 'op', '#c9a227', '#221a00'), ('plata', 'Plata', 2, 'op', '#b4bcc6', '#1d2228'), ('cristal', 'Cristal', 2, 'cr', '#5fc7d9', '#04262d'),
    ('rubi', 'Rubí', 3, 'rz', '#c0263c', '#fff'), ('zafiro', 'Zafiro', 3, 'rz', '#2456b8', '#fff'), ('esmeralda', 'Esmeralda', 3, 'es', '#1f9d55', '#fff'),
    ('rojo-fuego', 'Rojo Fuego', 3, 'rfvh', '#f26a21', '#fff'), ('verde-hoja', 'Verde Hoja', 3, 'rfvh', '#5aa832', '#fff'),
    ('diamante', 'Diamante', 4, 'dp', '#7fa8d9', '#08203d'), ('perla', 'Perla', 4, 'dp', '#e0a6c0', '#3d0f24'), ('platino', 'Platino', 4, 'pt', '#8e939c', '#fff'),
    ('heartgold', 'HeartGold', 4, 'hgss', '#d4a21c', '#241a00'), ('soulsilver', 'SoulSilver', 4, 'hgss', '#9fb2c4', '#122230'),
    ('negro', 'Negro', 5, 'nb', '#25252b', '#fff'), ('blanco', 'Blanco', 5, 'nb', '#f1f1f1', '#1c1c20'),
    ('negro-2', 'Negro 2', 5, 'n2b2', '#1c2733', '#8fd3ff'), ('blanco-2', 'Blanco 2', 5, 'n2b2', '#e8eef5', '#b3202f'),
    ('x', 'X', 6, 'xy', '#1d64b0', '#fff'), ('y', 'Y', 6, 'xy', '#d32a3a', '#fff'),
    ('rubi-omega', 'Rubí Omega', 6, 'roza', '#b3202f', '#fff'), ('zafiro-alfa', 'Zafiro Alfa', 6, 'roza', '#1b4fa3', '#fff'),
    ('sol', 'Sol', 7, 'sl', '#f28c1c', '#2b1500'), ('luna', 'Luna', 7, 'sl', '#4a56b8', '#fff'),
    ('ultrasol', 'Ultrasol', 7, 'usul', '#e8621a', '#fff'), ('ultraluna', 'Ultraluna', 7, 'usul', '#3a2f8f', '#fff'),
    ('lets-go-pikachu', "Let's Go, Pikachu!", 7, 'lg', '#f7d02c', '#2a2100'), ('lets-go-eevee', "Let's Go, Eevee!", 7, 'lg', '#b9814a', '#fff'),
    ('espada', 'Espada', 8, 'eses', '#1aa3d9', '#fff'), ('escudo', 'Escudo', 8, 'eses', '#d6266d', '#fff'),
    ('diamante-brillante', 'Diamante Brillante', 8, 'dbpr', '#6fa0dc', '#08203d'), ('perla-reluciente', 'Perla Reluciente', 8, 'dbpr', '#dd9cba', '#3d0f24'),
    ('leyendas-arceus', 'Leyendas: Arceus', 8, 'la', '#d9c9a0', '#2b2410'),
    ('escarlata', 'Escarlata', 9, 'ep', '#d6301f', '#fff'), ('purpura', 'Púrpura', 9, 'ep', '#7a3fb5', '#fff'),
    ('leyendas-za', 'Leyendas: Z-A', 9, 'za', '#3fb58a', '#03251a'),
]

total = max(int(r['id']) for r in lee('pokemon_species'))
es, en = {}, {}
for r in lee('pokemon_species_names'):
    if r['local_language_id'] == '7': es[int(r['pokemon_species_id'])] = r['name']
    if r['local_language_id'] == '9': en[int(r['pokemon_species_id'])] = r['name']
mov, movf = collections.defaultdict(set), collections.defaultdict(set)
for r in lee('pokemon_moves'):
    if int(r['pokemon_id']) <= total: mov[int(r['version_group_id'])].add(int(r['pokemon_id']))
    else: movf[int(r['pokemon_id'])].add(int(r['version_group_id']))
dex = collections.defaultdict(set)
for r in lee('pokemon_dex_numbers'): dex[int(r['pokedex_id'])].add(int(r['species_id']))

def tramos(s):
    s, o, i = sorted(s), [], 0
    while i < len(s):
        j = i
        while j + 1 < len(s) and s[j + 1] == s[j] + 1: j += 1
        o.append(str(s[i]) if i == j else f'{s[i]}-{s[j]}'); i = j + 1
    return ','.join(o)

grupos = {}
for g, (vs, ds, tope) in GRUPOS.items():
    s = set(range(1, tope + 1)) if tope else set().union(*[mov[v] for v in vs], *[dex[d] for d in ds])
    assert s, g
    grupos[g] = tramos(s); print(f'{g:5} {len(s):5}')
assert all(j[3] in grupos for j in JUEGOS) and len({j[0] for j in JUEGOS}) == len(JUEGOS)
nombres = [es.get(i) or en[i] for i in range(1, total + 1)]

# Formas (regionales, megas, Kyurem, Rotom...): están en un juego si tienen movimientos en él.
# Fuera las que no tienen imagen en normal y variocolor (comprobado en el repositorio de sprites).
SIN_IMAGEN = set(range(10080, 10086)) | set(range(10094, 10100)) | {10158, 10159, 10160} | set(range(10264, 10272))
REGION = {'alola': 'de Alola', 'galar': 'de Galar', 'hisui': 'de Hisui', 'paldea': 'de Paldea'}
RAZA = {'combat-breed': ' (Variedad Combatiente)', 'blaze-breed': ' (Variedad Ardiente)', 'aqua-breed': ' (Variedad Acuática)'}
fform, fes, fen = {}, {}, {}
for r in lee('pokemon_forms'): fform.setdefault(int(r['pokemon_id']), r)
for r in lee('pokemon_form_names'):
    if r['local_language_id'] == '7': fes[r['pokemon_form_id']] = r['form_name']
    if r['local_language_id'] == '9': fen[r['pokemon_form_id']] = r['pokemon_name'] or r['form_name']
A_MANO = {'greninja-battle-bond': 'Greninja (Fuerte Afecto)', 'rockruff-own-tempo': 'Rockruff (Ritmo Propio)', 'dialga-origin': 'Dialga (Forma Origen)', 'palkia-origin': 'Palkia (Forma Origen)',
          'basculin-white-striped': 'Basculin (Forma Raya Blanca)', 'basculegion-female': 'Basculegion (Hembra)', 'enamorus-therian': 'Enamorus (Forma Tótem)', 'oinkologne-female': 'Oinkologne (Hembra)',
          'dudunsparce-three-segment': 'Dudunsparce (Forma Trinodular)', 'palafin-hero': 'Palafin (Forma Heroica)', 'maushold-family-of-three': 'Maushold (Familia de Tres)',
          'tatsugiri-droopy': 'Tatsugiri (Forma Lánguida)', 'tatsugiri-stretchy': 'Tatsugiri (Forma Recta)', 'squawkabilly-blue-plumage': 'Squawkabilly (Plumaje Azul)',
          'squawkabilly-yellow-plumage': 'Squawkabilly (Plumaje Amarillo)', 'squawkabilly-white-plumage': 'Squawkabilly (Plumaje Blanco)', 'gimmighoul-roaming': 'Gimmighoul (Forma Andante)'}
formas, raros, vistos = {}, [], set()
for r in lee('pokemon'):
    i, sp, ident = int(r['id']), int(r['species_id']), r['identifier']
    if i <= total or i in SIN_IMAGEN or ident.endswith('-totem') or '-totem-' in ident: continue
    f, base = fform[i], nombres[sp - 1]; fi = f['form_identifier']; fn = fes.get(f['id'], '')
    gmax = fi.endswith('gmax')
    gs = [g for g, (vs, _, _) in GRUPOS.items() if (g == 'eses' if gmax else movf[i] & set(vs))]
    if not gs: continue
    trozos = fi.split('-')
    if ident in A_MANO: nom = A_MANO[ident]
    elif gmax: nom = base + ' Gigamax' + (' (Estilo Fluido)' if 'rapid-strike' in ident else ' (Forma Grave)' if 'low-key' in ident else '')
    elif trozos[0] in REGION: nom = f'{base} {REGION[trozos[0]]}' + RAZA.get('-'.join(trozos[1:]), '') + (' (Modo Daruma)' if 'zen' in trozos else '') + (' (' + fn.split('(')[-1] if trozos[0] != 'paldea' and len(trozos) > 1 and '(' in fn else '')
    elif f['is_mega'] == '1' and not fn: nom = 'Mega-' + base + ''.join(' ' + t.upper() for t in trozos[1:] if len(t) == 1)
    elif fn and base.lower() in fn.lower(): nom = fn
    elif fn: nom = f'{base} ({fn})'
    else: nom = fen.get(f['id']) or ident; raros.append(nom)
    if (sp, nom) in vistos: continue  # variantes que solo cambian de color
    vistos.add((sp, nom))
    # el cuarto dato marca las que son un cambio en combate (mega, Gigamax, primigenio): van como botón, no en el buscador
    formas[i] = [sp, nom, gs] + ([1] if gmax or f['is_mega'] == '1' or 'Primigenia' in nom or nom == 'Ultra-Necrozma' else [])
print(len(formas), 'formas; con nombre en inglés:', raros)
datos = {
    'gens': GENS, 'grupos': grupos,
    'juegos': [dict(id=a, nombre=b, gen=c, grupo=d, color=e, tinta=f) for a, b, c, d, e, f in JUEGOS],
    'pk': nombres, 'formas': formas, 'en': {str(i): en[i] for i in range(1, total + 1) if en.get(i) and en[i] != nombres[i - 1]},
}
sal = os.path.join(os.path.dirname(__file__), '..', 'web', 'pokemon', 'datos.json')
json.dump(datos, open(sal, 'w', encoding='utf8', newline=''), ensure_ascii=False, separators=(',', ':'))
print(total, 'Pokémon,', len(JUEGOS), 'juegos,', os.path.getsize(sal), 'bytes')
