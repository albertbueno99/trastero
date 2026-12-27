#!/bin/sh
# Sube a GitHub lo que se haya cambiado en la carpeta del servidor, y pone en marcha
# lo que haga falta. Uso:
#   sh /opt/servicios/kofufu/despliegue/subir.sh "qué he cambiado"
# La primera vez crea una clave y te pide añadirla en GitHub. Nunca sube data/ ni .env.
set -eu
MENSAJE="${1:-Cambios desde el servidor}"
RAMA="${RAMA:-main}"
AQUI="$(cd "$(dirname "$0")/.." && pwd)"
CLAVE="$HOME/.ssh/trastero"
cd "$AQUI"

REPO=$(git remote get-url origin | sed -E 's#^https://github.com/##; s#^git@[^:]+:##; s#\.git$##')

# que no coincida con la actualización automática
exec 9>/tmp/trastero-actualizar.lock
flock -w 120 9 || { echo "La actualización automática está ocupada. Prueba en un minuto."; exit 1; }

# --- la primera vez: una clave para poder escribir en el repositorio ---
if [ ! -f "$CLAVE" ]; then
  mkdir -p "$HOME/.ssh" && chmod 700 "$HOME/.ssh"
  ssh-keygen -q -t ed25519 -f "$CLAVE" -N "" -C "servidor-trastero"
  NUEVA=1
fi
if ! grep -q "^Host github-trastero$" "$HOME/.ssh/config" 2>/dev/null; then
  printf '\nHost github-trastero\n  HostName github.com\n  User git\n  IdentityFile %s\n  IdentitiesOnly yes\n' "$CLAVE" >> "$HOME/.ssh/config"
fi
ssh-keygen -F github.com >/dev/null 2>&1 || ssh-keyscan -t ed25519 github.com >> "$HOME/.ssh/known_hosts" 2>/dev/null
git remote set-url --push origin "git@github-trastero:$REPO.git"
git config user.name >/dev/null 2>&1 || git config user.name "El Trastero"
git config user.email >/dev/null 2>&1 || git config user.email "trastero@users.noreply.github.com"

permiso() { ssh -T -o BatchMode=yes git@github-trastero 2>&1 | grep -q "successfully authenticated"; }
if [ -n "${NUEVA:-}" ] || ! permiso; then
  echo
  echo "Falta dar permiso a este servidor para escribir en el repositorio. Copia esta línea entera:"
  echo
  cat "$CLAVE.pub"
  echo
  echo "1. Pégala en https://github.com/$REPO/settings/keys/new"
  echo "   Título: servidor. MARCA «Allow write access». Pulsa «Add key»."
  echo "2. En https://github.com/$REPO/settings/rules abre tu regla y, en «Bypass list»,"
  echo "   pulsa «Add bypass», elige «Deploy keys» y guarda."
  printf "Cuando estén hechas las dos cosas, pulsa Intro aquí... "
  read _
  permiso || { echo "GitHub todavía no acepta la clave. Revisa el paso 1 y vuelve a lanzar esta orden."; exit 1; }
fi

# --- qué hay que subir ---
ANTES=$(git rev-parse HEAD)
git add -A
if git diff --cached --name-only | grep -qE '^(data/|\.env$)'; then
  git reset --quiet
  echo "ALTO: entre los cambios están data/ o .env, que no deben subirse. No se ha subido nada."
  echo "Comprueba que .gitignore sigue en la carpeta y los contiene."
  exit 1
fi
if git diff --cached --quiet; then
  echo "No hay cambios nuevos en la carpeta."
else
  echo "Se sube esto:"
  git diff --cached --name-status | sed 's/^/  /'
  git commit --quiet -m "$MENSAJE"
fi

# --- juntarlo con lo que haya llegado a GitHub mientras tanto, y subir ---
git fetch --quiet origin "$RAMA"
if [ "$(git rev-parse HEAD)" = "$(git rev-parse "origin/$RAMA")" ]; then
  echo "GitHub ya está al día."
  exit 0
fi
if ! git rebase --quiet "origin/$RAMA"; then
  git rebase --abort
  echo "Tus cambios chocan con algo que ha entrado en GitHub (el mismo trozo del mismo archivo)."
  echo "Tus cambios siguen guardados aquí, sin subir. Hay que juntarlos a mano."
  exit 1
fi
if ! git push --quiet origin "HEAD:$RAMA"; then
  echo "GitHub ha rechazado la subida. Lo habitual: falta «Deploy keys» en la «Bypass list»"
  echo "de la regla, o la clave no tiene «Allow write access». Tus cambios siguen guardados aquí."
  exit 1
fi
git fetch --quiet origin "$RAMA"
echo "Subido a https://github.com/$REPO"

# --- poner en marcha lo que haya cambiado (lo tuyo y lo que hubiera llegado) ---
if ! git diff --quiet "$ANTES" HEAD -- Dockerfile docker-compose.yml app/servidor app/package.json; then
  echo "Ha cambiado el servidor: reconstruyendo..."
  docker compose up -d --build
elif ! git diff --quiet "$ANTES" HEAD -- app/juegos; then
  echo "Han cambiado los juegos: reiniciando..."
  docker compose restart web
else
  echo "Solo han cambiado páginas: ya se ven al recargar."
fi
echo "$(date '+%F %T') Subida manual: $MENSAJE" >> /var/log/trastero.log 2>/dev/null || true
