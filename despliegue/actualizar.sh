#!/bin/sh
# Pone en marcha lo último de la rama principal del repositorio.
# Pensado para que el servidor lo ejecute cada minuto (ver JUEGOS.md, «Publicar»).
# Solo hace algo cuando la rama ha cambiado, y nunca toca data/ ni .env.
set -eu
cd "$(dirname "$0")/.."
RAMA="${RAMA:-main}"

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
