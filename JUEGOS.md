# Añadir un juego o una herramienta al Trastero

El Trastero es un menú de juegos entre amigos. Las cuentas, la foto y el menú ya están
hechos: tú solo traes tu juego, que es **una carpeta** dentro de `app/juegos/`.

No hay nada que instalar aparte de [Node 24](https://nodejs.org) ni nada que compilar.

## Probarlo en tu ordenador

```
cd app
npm start
```

Se abre en `http://localhost:3017`. La primera vez no hay ninguna cuenta: el enlace para
crear la tuya (serás administrador de tu copia) queda en `data/primer-acceso.txt`.
Los datos de tu copia viven en `data/`, que no se sube al repositorio.

## Crear tu juego

1. Copia `app/juegos/_plantilla` a `app/juegos/<nombre>`. El nombre va en minúsculas, con
   números y guiones si quieres (`tres-en-raya`), y será su dirección: `/tres-en-raya`.
   Las carpetas que empiezan por `_` no se cargan.
2. En los archivos copiados, cambia `plantilla` por tu nombre de carpeta.
3. Rellena `juego.json`: es la tarjeta que sale en el menú.
4. Reinicia `npm start`. Tu juego ya está en el menú.

Mientras trabajas en la página (`web/`) basta con recargar el navegador. Hay que reiniciar
solo si tocas `servidor.js` o `juego.json`.

```
app/juegos/tres-en-raya/
  juego.json     nombre, lema, autor y los dos colores de la tarjeta del menú
  web/           tu página: index.html y lo que necesite (js, css, imágenes, sonidos)
                 y, si quieres, portada.svg (o webp, png, jpg): la imagen de la tarjeta, de 800 × 354
  servidor.js    opcional: tus rutas y tu base de datos
```

## Lo que te da el sitio

En tu `index.html`, `{{v}}` se sustituye por un código que cambia cuando cambia cualquier
archivo (ponlo detrás de tus archivos, `juego.js?v={{v}}`, para que nadie vea una versión
vieja) y `{{sitio}}` por el nombre del sitio.

Si cargas `/comun.js` tienes, entre otras:

| Función | Para qué |
| --- | --- |
| `leer('/ruta')` | Pide datos a `/api/ruta` y te devuelve el objeto. |
| `enviar('/ruta', datos)` | Manda datos a `/api/ruta`. Si falla, lanza un error con el mensaje. |
| `avatar(usuario)` | El HTML de la foto de alguien. |
| `h(texto)` | Escapa un texto para meterlo en la página. Úsalo con todo lo que escriban otros. |
| `$('sel')`, `$$('sel')` | `querySelector` y `querySelectorAll` en corto. |

Declara `let yo = null;` al principio de tu script: `comun.js` lo usa.

**Quién está jugando:** `(await leer('/yo')).yo` es `{ id, nombre, foto, admin }`, o `null`
si no ha entrado. En ese caso mándalo a `/entrar?a=/tu-juego`.

## Guardar datos sin escribir servidor

Cada juego tiene ya estas direcciones (cambia `juego` por tu carpeta). Todas piden cuenta.

| Dirección | Qué hace |
| --- | --- |
| `leer('/juego/guardado')` | `{ datos }`: lo que guardó quien está jugando (o `null`). |
| `enviar('/juego/guardado', { datos })` | Guarda lo suyo. Sustituye lo anterior. |
| `leer('/juego/guardado/todos')` | `{ todos: [{ usuario, datos, cambiado }] }`: lo de cada uno. Sirve para clasificaciones. |
| `leer('/juego/comun')` y `enviar('/juego/comun', { datos })` | Un cajón compartido por todos. Gana el último que escribe. |

`datos` es cualquier cosa que quepa en JSON, hasta unos 20 KB por envío. Ojo: lo guarda el
navegador de cada uno, así que cualquiera puede mandar lo que quiera. Si no quieres trampas
(puntuaciones, turnos), haz las cuentas en `servidor.js`.

## Tu parte de servidor (opcional)

`servidor.js` exporta una función que recibe sus herramientas:

```js
export default function ({ ruta, bd, emitir, conectados, usuario, usuarios, Fallo }) {
  bd.crear('CREATE TABLE IF NOT EXISTS marcas (usuario INTEGER PRIMARY KEY, puntos INTEGER NOT NULL)');

  ruta('POST', '/marca', 1, ({ yo, d }) => {
    if (!Number.isInteger(d.puntos)) throw new Fallo(400, 'Puntos no válidos.');
    bd.haz('INSERT INTO marcas VALUES (?, ?) ON CONFLICT DO UPDATE SET puntos = MAX(puntos, excluded.puntos)', yo.id, d.puntos);
    emitir({ nueva: yo.id });
    return { ok: true };
  });
}
```

- **`ruta(método, camino, nivel, función)`**: queda en `/api/<tu carpeta><camino>`. Método
  `'GET'` o `'POST'`. Nivel `0` cualquiera, `1` con cuenta, `3` solo el administrador. En el
  camino, `:n` es un número y `:c` un texto de letras, números y guiones; llegan a tu
  función detrás del primer argumento: `ruta('GET', '/sala/:n', 1, ({ yo }, sala) => …)`.
  Tu función recibe `{ yo, d }` (`d` es lo que mandó la página en un POST) y devuelve un
  objeto, que es lo que recibe la página. Puede ser `async`.
- **`throw new Fallo(400, 'mensaje')`**: un error con texto para quien juega.
- **`bd`**: una base de datos SQLite solo tuya. `bd.crear(sql)` para las tablas,
  `bd.uno(sql, ...valores)` una fila, `bd.todos(...)` varias, `bd.haz(...)` para escribir y
  `bd.junto(() => { … })` para hacer varias cosas como una sola. Pasa siempre los valores
  aparte, con `?`, nunca pegados en el texto de la consulta.
- **`emitir(datos, [ids])`**: avisa en vivo a quien tenga tu juego abierto (a todos, o solo
  a esos usuarios). En la página se recibe así:
  `new EventSource('/api/<tu carpeta>/eventos').onmessage = e => { const datos = JSON.parse(e.data); … }`
- **`conectados()`**: los ids de quienes lo tienen abierto ahora.
- **`usuario(id)`** y **`usuarios()`**: nombre y foto de la gente del sitio.

No hay dependencias de npm: se usa lo que trae Node.

## Límites que conviene saber

- La página no puede cargar scripts de otras webs ni llevar `<script>` con código dentro del
  HTML: todo tu JavaScript va en archivos de tu carpeta. Los estilos sí pueden ir en línea.
- Imágenes: las de tu carpeta. Tipos de archivo admitidos: js, css, json, png, jpg, webp,
  gif, svg, mp3, ogg, wav, woff2, wasm y txt.
- Los nombres de archivo y de carpeta, solo con letras, números, guiones y guion bajo.
- No toques nada fuera de tu carpeta. Si necesitas algo del sitio que no existe, pídelo.
- Pruébalo también en el móvil: casi todos entran desde ahí.

## Publicar

1. En GitHub, pulsa **Fork** en el repositorio del Trastero para tener tu copia.
2. Sube tu carpeta a tu copia (con Git, o desde la web con **Add file → Upload files**).
3. En tu copia, pulsa **Contribute → Open pull request**.
4. Cuando el dueño la acepte, el servidor se actualiza solo en un minuto y tu juego aparece
   en el menú.

Para cambios posteriores, lo mismo: actualiza tu copia (**Sync fork**), cambia tu carpeta y
abre otra petición.

### Para quien lleva el servidor

`despliegue/actualizar.sh` trae lo último de la rama principal y reinicia (o reconstruye,
si ha cambiado el servidor), solo cuando hay algo nuevo. Se activa una vez, en el servidor:

```
sh /opt/servicios/kofufu/despliegue/instalar.sh USUARIO/REPOSITORIO
```

Para subir a GitHub lo que se cambie directamente en la carpeta del servidor:

```
sh /opt/servicios/kofufu/despliegue/subir.sh "qué he cambiado"
```

Lo que hace queda apuntado en `/var/log/trastero.log`. Desde ese momento no se edita nada
a mano en la carpeta del servidor: todo entra por el repositorio, o la actualización se
detendrá al ver cambios sin subir.
