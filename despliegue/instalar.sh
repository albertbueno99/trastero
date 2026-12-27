#!/bin/sh
# Conecta esta carpeta del servidor con el repositorio de GitHub y deja programada la
# actualización automática. Se ejecuta una sola vez, después de subir el proyecto a GitHub:
#   sh /opt/servicios/kofufu/despliegue/instalar.sh USUARIO/REPOSITORIO
# No borra ni cambia ningún archivo de la carpeta.
set -eu
REPO="${1:?Falta el repositorio. Ejemplo: sh instalar.sh usuario/trastero}"
RAMA="${RAMA:-main}"
AQUI="$(cd "$(dirname "$0")/.." && pwd)"
cd "$AQUI"

# El repositorio es público: se lee sin clave ni cuenta.
# 1. Enlazar la carpeta con el repositorio, sin tocar los archivos
git config --global --add safe.directory "$AQUI"
git remote remove origin 2>/dev/null || true
git remote add origin "https://github.com/$REPO.git"
if ! git ls-remote --exit-code --heads origin "$RAMA" >/dev/null 2>&1; then
  echo "En https://github.com/$REPO no hay nada en la rama «$RAMA»."
  echo "Sube antes el proyecto a GitHub (y pulsa «Commit changes»), o comprueba que el repositorio es público."
  exit 1
fi
git fetch origin "$RAMA"
git symbolic-ref HEAD "refs/heads/$RAMA"
git reset --quiet "origin/$RAMA"
git branch --quiet --set-upstream-to="origin/$RAMA" "$RAMA"

echo
if [ -n "$(git status --porcelain)" ]; then
  echo "AVISO: la carpeta del servidor no es igual que lo subido a GitHub. Diferencias:"
  git status --short
  echo "No se ha tocado nada. Mientras haya diferencias en esos archivos, la actualización"
  echo "automática puede pararse al llegar un cambio que los toque."
else
  echo "La carpeta del servidor coincide con GitHub."
fi

# 2. Programar la actualización cada minuto
LINEA="* * * * * sh $AQUI/despliegue/actualizar.sh >> /var/log/trastero.log 2>&1"
if crontab -l 2>/dev/null | grep -qF "despliegue/actualizar.sh"; then
  echo "La actualización automática ya estaba programada."
else
  ( crontab -l 2>/dev/null; echo "$LINEA" ) | crontab -
  echo "Actualización automática programada. Registro: /var/log/trastero.log"
fi
