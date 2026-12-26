# syntax=docker/dockerfile:1
# O build roda na arquitetura de quem compila; só a imagem final é a do Raspberry Pi (arm64).
FROM --platform=$BUILDPLATFORM node:26-slim AS build
WORKDIR /app
ENV NG_CLI_ANALYTICS=false
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci
COPY . .
RUN npm run build && mkdir /state

# Só o que o servidor usa. São pacotes sem código nativo, então servem em qualquer arquitetura.
FROM --platform=$BUILDPLATFORM node:26-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci --omit=dev --workspace backend --workspace shared

FROM node:26-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 CLIENT_DIR=/app/dist
COPY package.json ./
COPY --from=dependencies /app/node_modules node_modules
COPY shared shared
COPY backend/package.json backend/
COPY backend/src backend/src
COPY --from=build /app/dist dist
# Com um volume aqui e STATE_FILE=/state/rooms.json, as salas sobrevivem à troca de versão.
# Copiada, e não criada aqui: quem compila não roda comandos da imagem arm64.
COPY --from=build --chown=node:node /state /state
# Versão que aparece ao lado do nome. Fica no fim para não refazer as camadas de cima.
ARG RELEASE=dev
ENV RELEASE=$RELEASE
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "backend/src/main.ts"]
