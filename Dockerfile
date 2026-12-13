FROM node:22-alpine

WORKDIR /app

ARG GIT_SHA=local
ARG APP_VERSION=dev
ENV NODE_ENV=production \
    APP_ENV=production \
    PORT=3000 \
    EVENTS_FILE=/tmp/events.jsonl \
    GIT_SHA=$GIT_SHA \
    APP_VERSION=$APP_VERSION

COPY package.json ./
COPY config ./config
COPY src ./src
COPY public ./public

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/healthz || exit 1

CMD ["node", "src/server.js"]
