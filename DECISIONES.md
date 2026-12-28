# El Trastero y Kofufu: lo acordado

Torneo de vídeos de YouTube entre amigos (6 o 7), en directo por Discord.
La temática cambia en cada partida: el diseño no puede ser solo de videojuegos.

- **Cuentas:** nombre, contraseña y foto. Solo con invitación. El administrador
  genera invitaciones y enlaces de contraseña nueva desde su panel.
- **Administrador:** único, crea las partidas y comparte su pantalla.
- **Partida:** título y portada. Todo se guarda y se puede seguir otro día.
- **Canciones:** cada uno pone las suyas, sin límite, y solo ve las suyas.
- **Repetidas:** mismo vídeo, rechazo. Remix, cover o directo, rechazo explicando
  que ya hay otra versión. Solo las dudas reales llegan al administrador.
  No se analiza el audio.
- **Vídeos que no se reproducen fuera de YouTube:** aviso al añadirlos.
- **Cuadro:** siguiente potencia de 2 al cerrar la lista; los huecos pasan directos.
  Evitar cruces, por prioridad: 1) misma persona, 2) mismo juego.
  Las canciones que no han salido están tapadas.
- **Duelo:** dos reproductores manuales enfrentados, con opción de solo audio.
- **Votos:** se ve quién ha votado, no a qué. El último sale en rojo.
  Al cerrar: recuento con suspense y quién votó a cada una.
- **Empate:** cara o cruz al 50 %, sin segunda votación ni compensaciones. Moneda
  con física que cae en cualquier punto de la pantalla; cada cara es una canción.
- **Sonido:** voto, prisa al último, campana, recuento, moneda y ganadora. Suena en
  la pantalla compartida; el móvil solo suena al emitir tu propio voto.
- **Votar:** todos desde el móvil, también el administrador. Web instalable como app.
- **Autoría:** se revela al eliminar la canción.
- **Porra:** predicción secreta de cada jugador al final de cada ronda.
- **Descartado:** segunda cara, recorte automático del trozo, votar otro día.
- **Porra, detalle:** solo se apuesta en cruces cuyas dos canciones ya han sonado,
  para no destripar nada. Cada ronda vale el doble que la anterior.
- **Ausentes:** el administrador toca a un jugador en la pantalla y no se le espera;
  vuelve a contar en cuanto vota.
- **Emotes:** la cara de cada uno sale de su icono. Propios: corazones, tiro, llorar,
  risa, llamas y fiesta. Contra otro: disparo, tomate, bofetada, bomba, beso y corona.
  Se mandan con el botón de la cara o tocando a un jugador en «Votar»; si te eliminan
  una canción, sale un botón para pegarte un tiro. Suenan en el PC del administrador;
  el móvil vibra si van contra ti. Uno cada segundo y medio. No se guardan.
  Se prueban en Administración.
- **Bolsa:** canciones de reserva que pone cualquiera, además de las de su lista. Al
  empezar, si faltan canciones para llenar el cuadro, se sacan de la bolsa de todos al
  azar, solo las que falten; el resto no juega. Si aun así quedan huecos, pasan directas.
  Cada uno ve solo las suyas y puede pasarlas de la lista a la bolsa y al revés.
- **Escuchar las propias:** cada canción de tu lista se puede reproducir desde ella.
- **El Trastero:** el sitio pasa a ser un menú de juegos en https://trastero.las3sytes.com,
  con estilo propio. Kofufu vive en `/kofufu` con su diseño de siempre. Las cuentas, la
  foto, las invitaciones y la administración son del sitio y valen para todo.
- **Equipos Pokémon:** con cuenta. Por generaciones; en cada una se
  marcan los juegos jugados y sale el logo de cada juego. En cada juego, los 6 del equipo:
  solo la especie y si es variocolor, sin mote. Imágenes de un mismo estilo que tenga
  todos los Pokémon en normal y variocolor. El buscador de cada juego solo ofrece los
  Pokémon que existen en ese juego (desde la octava generación no está la Pokédex
  entera). El resultado es una tabla para publicar en redes.
  Hecho en `/pokemon`: se guarda solo, la tabla se descarga como imagen y cada uno puede
  ver las tablas de los demás. Imágenes: las de Pokémon HOME del repositorio de sprites de
  PokéAPI, que tienen todos en normal y variocolor (se cargan desde GitHub, no están
  copiadas aquí). Qué Pokémon hay en cada juego sale de los datos de PokéAPI.
  Formas: las fijas (regionales, Kyurem Negro, Rotom Lavado...) salen en el buscador
  detrás de su especie, solo en los juegos donde existen. Megaevolución, Gigamax y
  regresión primigenia no van en el buscador: son un botón en el Pokémon ya puesto, que
  solo aparece si puede hacerlo en ese juego.
  Logos: de momento cada juego sale como una placa con su nombre y su color; si se deja
  un PNG en `app/web/pokemon/logos/<id del juego>.png`, sale ese logo en su lugar.
- **Juegos de otros:** amigos del dueño pueden añadir juegos y herramientas. Cada uno es
  una carpeta en `app/juegos/`, con su página, su ficha para el menú y, si quiere, su
  código de servidor y su base de datos aparte. El dueño acepta que ese código corre con
  los mismos permisos que el sitio («la base de datos no tiene nada importante»). Entran
  por petición de cambios en el repositorio, las acepta el dueño y el servidor se actualiza
  solo (`despliegue/actualizar.sh`). La guía para ellos es `JUEGOS.md`.
- **Kofutopia:** estrategia por turnos en mapa de casillas, del género de Polytopia pero
  propia (tribus, técnicas, tropas, números y dibujo inventados; no es una copia). Va como
  juego añadido en `app/juegos/kofutopia/`. Pedido: turnos a ratos (cada uno juega cuando
  puede), tribus de fantasía, todo el alcance de una vez (mar, caminos, 19 técnicas, 9
  tropas), máquinas sencillas, pensado para móvil y con aviso al móvil cuando toca.
  Las reglas (`web/reglas.js`) las comparten servidor y página; el servidor manda y cada
  jugador recibe solo lo que ha descubierto. Los avisos son Web Push sin contenido: el
  móvil pregunta al servidor en qué partida toca. En iPhone exigen añadir la web a la
  pantalla de inicio.
- **Kofutopia 2 (pedido: menos Polytopia, más Age of Empires 2; turnos largos con cosas
  que gestionar; aspecto de juego de mesa con miniaturas):** cuatro recursos (comida,
  madera, piedra, oro), cuatro edades, 24 técnicas, 17 edificios, aldeanos que trabajan la
  casilla donde están o doblan un edificio y montan campamentos, colonos que fundan
  ciudades, exploradores, comercio y regalos, torres, reliquias, tres mapas y tres formas
  de ganar. Mapas grandes y partidas más largas (30/45/60 rondas) para que el principio sea
  expandirse. Las granjas en llano solo valen junto a ciudad, molino o campamento.
  El tablero es de **hexágonos** y se dibuja en 3D (`web/tablero.js`, three.js como
  `web/tres.js`); si el aparato no puede, se dibuja plano. Los modelos (edificios, árboles,
  montes, figuras) son de **KayKit, licencia CC0** (`web/creditos.txt`): se pidió usar un
  paquete gratuito en vez de formas hechas a mano. Se convierten a `web/modelos.json` y
  `web/figuras.json` porque el sitio no sirve `.glb`; los tejados azules del paquete se
  tiñen del color de cada tribu. Las figuras van en pose fija sobre peana del color de la
  tribu. El paquete de Kenney se descartó: su web pide no descargar con programas.
  Las tribus se equilibran con partidas entre máquinas (320 partidas: todas entre 22 % y
  29 % de victorias a cuatro jugadores).

Diseño elegido: **Cartel**, paleta **Uva**. La web está en `app/web/`.
`disenos/` es la maqueta con las ocho paletas; los otros nueve diseños están en
`descartados/10-disenos/`.
