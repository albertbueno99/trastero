#!/bin/sh
# Pone en marcha lo último de la rama principal del repositorio.
# Pensado para que el servidor lo ejecute cada minuto (ver JUEGOS.md, «Publicar»).
# Solo hace algo cuando la rama ha cambiado, y nunca toca data/ ni .env.
set -eu
cd "$(dirname "$0")/.."
RAMA="${RAMA:-main}"

# Aviso de subida: quien cambia algo en esta carpeta deja en despliegue/subir-ahora.txt una
# línea que diga qué ha cambiado, y aquí se sube a GitHub y se pone en marcha.
AVISO=despliegue/subir-ahora.txt
if [ -f "$AVISO" ]; then
  MENSAJE=$(head -n 1 "$AVISO" | tr -d '\r' | cut -c1-200)
  rm -f "$AVISO"
  echo "$(date '+%F %T') Subida pedida: ${MENSAJE:-sin descripción}"
  sh despliegue/subir.sh "${MENSAJE:-Cambios desde el servidor}" </dev/null || echo "$(date '+%F %T') La subida pedida ha fallado"
  exit 0
fi

# que no se pisen dos ejecuciones seguidas
exec 9>/tmp/trastero-actualizar.lock
flock -n 9 || exit 0

git fetch --quiet origin "$RAMA"
ANTES=$(git rev-parse HEAD)
NUEVO=$(git rev-parse "origin/$RAMA")
[ "$ANTES" = "$NUEVO" ] && exit 0
# si aquí hay cambios guardados que aún no se han subido, GitHub no trae nada nuevo
git merge-base --is-ancestor "$NUEVO" "$ANTES" && exit 0

echo "$(date '+%F %T') Actualizando a $NUEVO"
# Solo avanza si en el servidor no hay cambios hechos a mano; si los hay, se para y lo dice.
git merge --ff-only "origin/$RAMA"

if git diff --quiet "$ANTES" HEAD -- Dockerfile docker-compose.yml app/servidor app/package.json
then
  # solo han cambiado páginas o juegos: basta reiniciar para que cargue los juegos nuevos
  docker compose restart web
else
  docker compose up -d --build
fi
echo "$(date '+%F %T') Hecho"
