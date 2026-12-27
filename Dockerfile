# El sitio y sus juegos: Node sin dependencias externas. La base de datos (SQLite) viene con Node.
FROM node:24-alpine
ENV NODE_NO_WARNINGS=1 DATOS=/data PUERTO=3017
WORKDIR /app
COPY app/package.json ./
COPY app/servidor ./servidor
COPY app/web ./web
COPY app/juegos ./juegos
EXPOSE 3017
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD wget -qO- http://127.0.0.1:3017/api/yo >/dev/null || exit 1
CMD ["node", "servidor/index.js"]
