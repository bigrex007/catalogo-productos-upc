# API image, used by the `api` service in docker-compose.yml (profile "app").
FROM node:22-alpine AS build
WORKDIR /app/api
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine
ENV NODE_ENV=production
# Same layout as the repository: the load resolves data/ from the repo root (/app).
WORKDIR /app/api
COPY --from=build /app/api/package.json ./
COPY --from=build /app/api/node_modules ./node_modules
COPY --from=build /app/api/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/main"]
