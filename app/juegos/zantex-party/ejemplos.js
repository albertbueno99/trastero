/* Los concursos que trae el juego. Los ve todo el mundo y no se pueden cambiar, pero sí copiar y editar la copia.
   Las imágenes son dibujos propios (dibujos/*.svg); los vídeos, fragmentos de YouTube que se oyen tapados hasta que se resuelve la pista. */
const pista = (valor, texto, respuesta, mas = {}) => ({ valor, texto, respuesta, imagen: null, video: null, ...mas });
const categorias = (paso, cs) => Object.entries(cs).map(([nombre, ps]) => ({ nombre, casillas: ps.map(([texto, respuesta, mas], i) => pista((i + 1) * paso, texto, respuesta, { comodin: null, ...mas })) }));
const tablero = (paso, cs, nombre = '') => ({ tipo: 'tablero', nombre, categorias: categorias(paso, cs) });
const pregunta = (nombre, valor, texto, respuesta, mas) => ({ tipo: 'pregunta', nombre, ...pista(valor, texto, respuesta, mas) });
const final = (nombre, valor, texto, respuesta) => ({ tipo: 'final', nombre, ...pista(valor, texto, respuesta) });
const presentacion = (nombre, valor, respuesta, textos, mas) => pregunta(nombre, valor, '', respuesta, { presenta: true, laminas: textos.map(texto => ({ texto, imagen: null, video: null })), ...mas });
const suena = (id, de, a) => ({ video: { id, de, a, tapado: true } });
const dibujo = imagen => ({ imagen }), doble = { comodin: 'doble' }, apuesta = { comodin: 'apuesta' }, robar = { comodin: 'robar' }, restar = { comodin: 'restar' };
const concurso = (id, nombre, ...pruebas) => ({ id, nombre, pruebas });

export const EJEMPLOS = [
  concurso(1e9 + 1, 'Magic: The Gathering', tablero(200, {
    'Cartas mal dibujadas': [
      ['¿Qué carta es?', 'Black Lotus', dibujo('magic-1')], ['¿Qué carta es?', 'Relámpago (Lightning Bolt)', dibujo('magic-2')],
      ['¿Qué carta es?', 'Aves del paraíso (Birds of Paradise)', dibujo('magic-3')], ['¿Qué carta es?', 'Espadas en guadañas (Swords to Plowshares)', dibujo('magic-4')],
      ['¿Qué carta es?', 'Time Walk', dibujo('magic-5')]],
    'Gremios de Rávnica': [
      ['Los dos colores del gremio Azorius.', 'Blanco y azul'], ['Gremio azul y rojo con más explosiones que inventos terminados.', 'Izzet'],
      ['Iglesia, banco y mafia a la vez. Si mueres, sigues debiendo.', 'Orzhov', robar], ['El dragón que fundó el gremio Izzet.', 'Niv-Mizzet'], ['El vampiro que fundó la Casa Dimir.', 'Szadek']],
    'Matemágicas': [
      ['Atacas con un 3/3 que tiene la habilidad de dañar dos veces y nadie bloquea. ¿Cuánto daño haces?', '6'],
      ['Lanzas un Relámpago a la cara y lo copias dos veces. ¿Cuánto daño en total?', '9'],
      ['Tienes dos Temporada duplicadora (Doubling Season) en mesa y un hechizo crea tres fichas. ¿Cuántas entran?', '12', apuesta],
      ['Has lanzado cuatro hechizos este turno y el quinto es Metralla (Grapeshot), con tormenta. ¿Cuánto daño en total?', '5: el original y cuatro copias'],
      ['Tienes 20 vidas y un Depósito de flujo etéreo (Aetherflux Reservoir) en mesa, sin haber lanzado nada este turno. ¿Cuántos hechizos necesitas para pasar de 50 vidas?', '8: ganas 36 y llegas a 56']],
    '¿Dónde está el error?': [
      ['«En Commander llevas 100 cartas y empiezas con 30 vidas.»', 'Se empieza con 40'], ['«Con vigilancia, una criatura puede atacar el turno en que entra.»', 'Eso es prisa. Con vigilancia no se gira al atacar'],
      ['«Pierdes si un mismo comandante te hace 20 puntos de daño de combate.»', 'Son 21'], ['«Contrahechizo (Counterspell) cuesta un maná azul y uno genérico.»', 'Cuesta dos azules', doble],
      ['«Los cinco primeros planeswalkers fueron Ajani, Jace, Liliana, Chandra y Gideon.»', 'No era Gideon: era Garruk']],
    '¿Qué plano es?': [
      ['Vampiros, hombres lobo y aldeanos que no deberían salir de noche.', 'Innistrad'], ['Dioses, héroes y minotauros con aire de Grecia antigua.', 'Theros'],
      ['Espíritus y samuráis. Volvimos siglos después y estaba lleno de neones.', 'Kamigawa'], ['Un mundo entero de metal que antes se llamaba Argentum.', 'Mirrodin (después, Nueva Phyrexia)'],
      ['Se rompió en cinco fragmentos, y a cada uno le faltaban dos colores de maná.', 'Alara']]
  }), pregunta('De oídas', 800, 'Una versión de «In the End», de Linkin Park. ¿Qué colección anunció este tráiler?', 'La Guerra de la Chispa (War of the Spark)', suena('b5W9t62t10I', 20, 45)),
  presentacion('¿Quién soy?', 1000, 'Nicol Bolas', ['Tengo más de veinte mil años y nunca he pedido perdón.', 'En Amonkhet me adoraban como a un dios.', 'Quise quedarme con las chispas de todos los planeswalkers.', 'Soy un dragón, y mis colores son azul, negro y rojo.']),
  final('Las nueve poderosas', 1000, 'De las nueve cartas del Power Nine, es la única que se puede jugar en Commander.', 'Timetwister'),
  pregunta('Desempate', 500, '¿En qué año salió Alpha, la primera colección? Gana quien más se acerque.', '1993', { modo: 'escrito', reserva: true })),

  concurso(1e9 + 2, 'Anime', tablero(200, {
    'Objetos': [
      ['¿De qué anime es?', 'One Piece', dibujo('anime-1')], ['¿De qué anime es?', 'Dragon Ball', dibujo('anime-2')], ['¿De qué anime es?', 'Death Note', dibujo('anime-3')],
      ['¿De qué anime es?', 'Kimetsu no Yaiba (Guardianes de la Noche)', dibujo('anime-4')], ['¿De qué película es?', 'Akira', dibujo('anime-5')]],
    'Con emojis': [
      ['👊 1️⃣ 👨‍🦲', 'One Punch Man'], ['🕵️ ❌ 👨‍👩‍👧', 'Spy × Family'], ['⚽ 🔵 🔒', 'Blue Lock'], ['⚗️ 👬 🦾', 'Fullmetal Alchemist', doble], ['🚲 🤓 ⛰️', 'Yowamushi Pedal']],
    '¿Quién lo dice?': [
      ['«¡Dattebayo!»', 'Naruto'], ['«En el nombre de la Luna, ¡te castigaré!»', 'Sailor Moon (Usagi)'], ['«Omae wa mou shindeiru»', 'Kenshiro, de El puño de la Estrella del Norte'],
      ['«Yare yare daze»', 'Jotaro Kujo, de JoJo’s Bizarre Adventure'], ['«Tutturu~»', 'Mayuri Shiina, de Steins;Gate']],
    'Mal resumidos': [
      ['Un chico encoge. Desde entonces, donde va él, muere alguien.', 'Detective Conan'], ['Sus padres comen sin pagar y ella acaba limpiando unos baños.', 'El viaje de Chihiro'],
      ['El grupo ya ha derrotado al malo. La serie va de lo que pasa después.', 'Frieren', apuesta], ['Cazan recompensas por el espacio y casi nunca tienen para cenar.', 'Cowboy Bebop'],
      ['Un médico le salva la vida a un niño y se arrepiente durante años.', 'Monster']],
    'De oídas': [
      ['¿De qué anime es?', 'Ataque a los Titanes', suena('8OkpRK2_gVs', 0, 20)], ['¿De qué anime es?', 'Jujutsu Kaisen', suena('GwaRztMaoY0', 0, 20)], ['¿De qué anime es esta canción?', 'Chainsaw Man («KICK BACK»)', suena('M2cckDmNLMI', 20, 40)],
      ['¿De qué anime es?', 'Dan Da Dan', suena('qPdPjWkJZF8', 0, 20)], ['¿De qué anime es?', 'Mob Psycho 100', { ...suena('Bw-5Lka7gPE', 0, 20), ...robar }]]
  }), presentacion('¿Quién soy?', 1000, 'Vegeta', ['Llegué para destruir la Tierra y acabé viviendo en ella.', 'Soy príncipe, pero de mi pueblo no queda casi nadie.', 'Me casé con la inventora más rica del planeta.', 'Llevo toda la vida intentando superar a Kakarot.']),
  pregunta('Mímica', 500, 'Quien salga imita la transformación, la pose o el ataque de un personaje. El host da los puntos.', '', { modo: 'libre' }),
  final('Estudios', 1000, 'Estudio que animó las tres primeras temporadas de Ataque a los Titanes, antes de que la siguiera MAPPA.', 'Wit Studio'),
  pregunta('Desempate', 500, '¿Cuántos episodios tiene la serie original de Neon Genesis Evangelion? Gana quien más se acerque.', '26', { modo: 'escrito', reserva: true })),

  concurso(1e9 + 3, 'Videojuegos', tablero(200, {
    'Mal dibujados': [
      ['¿Qué juego es?', 'Pac-Man', dibujo('juegos-1')], ['¿Qué juego es?', 'Minecraft', dibujo('juegos-2')], ['¿Qué juego es?', 'Portal', dibujo('juegos-3')],
      ['¿Qué juego es?', 'Untitled Goose Game', dibujo('juegos-4')], ['¿Qué juego es?', 'Journey', dibujo('juegos-5')]],
    'Mal resumidos': [
      ['Un fontanero deja las tuberías a medias para rescatar a la misma persona de siempre.', 'Super Mario'], ['Heredas la granja de tu abuelo y te ganas al pueblo a base de regalos.', 'Stardew Valley'],
      ['Un padre lleva a su hijo de excursión para tirar las cenizas de su madre. Hay hachas.', 'God of War (2018)'], ['Un policía con resaca discute con su corbata.', 'Disco Elysium', apuesta], ['Te quedan 22 minutos. Otra vez.', 'Outer Wilds']],
    'Villanos': [
      ['Secuestra a una princesa y después se apunta a las carreras de karts.', 'Bowser'], ['Un ala, el pelo plateado y una katana más larga que él.', 'Sephiroth'], ['Es la espada de Miquella y nunca ha conocido la derrota.', 'Malenia'],
      ['Preside Hyperion, lleva una máscara y está convencido de ser el héroe.', 'Jack el Guapo (Handsome Jack), de Borderlands 2'], ['Te lee la mente hasta que cambias el mando de puerto.', 'Psycho Mantis, de Metal Gear Solid', robar]],
    'Dos en uno, en inglés': [
      ['Coches que juegan al fútbol + el juego de Riot que te arruinó una amistad.', 'Rocket League of Legends'], ['Isaac Clarke desmembrando necromorfos + Michael Jordan jugando con Bugs Bunny.', 'Dead Space Jam'],
      ['Los zombis de Capcom + la cabaña y la motosierra de Sam Raimi.', 'Resident Evil Dead', doble], ['Un insecto con aguijón en Hallownest + «El coche fantástico».', 'Hollow Knight Rider'], ['Gordon Freeman y su palanca + la película de los Monty Python en Judea.', 'Half-Life of Brian']],
    'De oídas': [
      ['¿Qué juego es?', 'The Legend of Zelda: Breath of the Wild', suena('zw47_q9wbBE', 75, 93)], ['¿Qué juego es?', 'Super Mario Odyssey', suena('wGQHQc_3ycE', 72, 92)], ['¿Qué juego es?', 'Grand Theft Auto VI', suena('QdBZY2fkU-0', 22, 45)],
      ['¿Qué juego es?', 'Cuphead', suena('NN-9SQXoi50', 5, 25)], ['¿Qué juego es?', 'Undertale', suena('1Hojv0m3TqA', 5, 25)]]
  }), presentacion('¿Qué año fue?', 1000, '2017', ['Salen Hollow Knight y Cuphead.', 'Persona 5 y NieR: Automata llegan a Europa.', 'Fortnite estrena su Battle Royale.', 'Nintendo lanza la Switch con Breath of the Wild.'], { modo: 'escrito' }),
  final('Fuera de este mundo', 1000, 'En 1993, un cosmonauta ruso se llevó una Game Boy a la estación Mir. ¿Con qué juego?', 'Tetris'),
  pregunta('Desempate', 500, '¿Cuántas estrellas hay en Super Mario 64? Gana quien más se acerque.', '120', { modo: 'escrito', reserva: true })),

  concurso(1e9 + 4, 'Pokémon', tablero(200, {
    'Demasiado recortado': [
      ['¿Qué Pokémon es?', 'Pikachu', dibujo('pokemon-1')], ['¿Qué Pokémon es?', 'Poliwag (o Poliwhirl, o Poliwrath)', dibujo('pokemon-2')], ['¿Qué Pokémon es?', 'Meowth', dibujo('pokemon-3')],
      ['¿Qué Pokémon es?', 'Sudowoodo', dibujo('pokemon-4')], ['¿Qué Pokémon es?', 'Wobbuffet', dibujo('pokemon-5')]],
    'Pokédex muy rara': [
      ['Se levanta para comer 400 kilos y se vuelve a dormir.', 'Snorlax'], ['Lleva puesto el cráneo de su madre.', 'Cubone'], ['Se disfraza para hacer amigos. Quien mira debajo enferma.', 'Mimikyu'],
      ['Se lleva a los niños de la mano, aunque suele acabar arrastrado él.', 'Drifloon', apuesta], ['Cuentan que un niño con poderes se despertó una mañana convertido en él.', 'Kadabra']],
    'De dónde viene el nombre': [
      ['«Serpiente» en inglés, del revés.', 'Ekans'], ['Ártico y el primer número, en español.', 'Articuno'], ['Una palabra de magos.', 'Alakazam (también valen Abra y Kadabra)'],
      ['Un actor de artes marciales famoso por sus patadas.', 'Hitmonlee, por Bruce Lee'], ['Una expresión inglesa para algo rebuscado y difícil de creer.', 'Farfetch’d', robar]],
    'Combate': [
      ['El tipo que no afecta a los Pokémon de tipo Volador.', 'Tierra'], ['El único tipo que solo es débil a Lucha.', 'Normal'], ['¿Por cuánto se multiplica el daño de Rayo contra Gyarados?', 'Por 4', doble],
      ['La pareja de tipos de Spiritomb y Sableye, sin debilidades hasta que llegó el tipo Hada.', 'Fantasma y Siniestro'], ['Lanzas Terremoto contra Shedinja. ¿Qué pasa?', 'Nada: su Superguarda solo deja pasar lo supereficaz']],
    'Entrenadores': [
      ['Un Geodude y un Onix, en la primera medalla.', 'Brock'], ['Una Staryu y una Starmie, en la segunda.', 'Misty'], ['Su Miltank traumatizó a una generación.', 'Blanca'],
      ['Abre con Spiritomb y guarda un Garchomp.', 'Cintia'], ['Espera sin decir nada en el Monte Plateado, con un Pikachu de nivel 81.', 'Rojo', restar]]
  }), pregunta('De oídas', 800, '¿De qué película es esta escena?', 'Detective Pikachu', suena('1roy4o4tqQM', 44, 55)),
  presentacion('¿Quién es ese Pokémon?', 1000, 'Eevee', ['Mide 30 centímetros.', 'Es de tipo Normal.', 'Su código genético es muy inestable.', 'Puede evolucionar de ocho formas distintas.']),
  final('Un número redondo', 1000, 'El Pokémon número 1000 de la Pokédex Nacional.', 'Gholdengo'),
  pregunta('Desempate', 500, '¿Cuántos Pokémon hay en la primera generación, contando a Mew? Gana quien más se acerque.', '151', { modo: 'escrito', reserva: true }))
];
