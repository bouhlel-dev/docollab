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

COPY apps/server ./apps/server
COPY packages/shared ./packages/shared
COPY packages/ui-theme ./packages/ui-theme
COPY scripts ./scripts
RUN npm run bootstrap && npm run build -w @docollab/server
RUN npm prune --omit=dev

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app/package.json ./package.json
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/server/package.json ./apps/server/package.json
COPY --from=build /app/apps/server/dist ./apps/server/dist
COPY --from=build /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=build /app/packages/shared/dist ./packages/shared/dist

USER node
EXPOSE 3001
CMD ["node", "apps/server/dist/index.js"]
