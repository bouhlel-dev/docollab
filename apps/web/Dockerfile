# syntax=docker/dockerfile:1

FROM node:20-alpine AS build
WORKDIR /app
ENV npm_config_update_notifier=false

COPY package.json package-lock.json tsconfig.base.json ./
COPY apps/server/package.json ./apps/server/package.json
COPY apps/web/package.json ./apps/web/package.json
COPY packages/shared/package.json ./packages/shared/package.json
COPY packages/ui-theme/package.json ./packages/ui-theme/package.json
COPY packages/crdt/package.json ./packages/crdt/package.json
RUN npm ci

COPY apps/web ./apps/web
COPY packages/shared ./packages/shared
COPY packages/ui-theme ./packages/ui-theme
RUN npm run bootstrap && npm run build -w @docollab/web

FROM nginx:1.27-alpine AS runtime
COPY docker/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80
