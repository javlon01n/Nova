# NOVA backend image (Express + EJS admin panel)
# Build/start on the VPS:  docker compose up -d --build

# ---- 1) build: compile TypeScript ----
FROM node:20-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npx tsc \
 && cp -r src/views dist/views \
 && cp -r src/public dist/public \
 && npm prune --omit=dev

# ---- 2) run: compiled code + production packages only ----
FROM node:20-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
# uploaded images come from a volume; the folder must exist and belong to "node"
RUN mkdir -p uploads/members uploads/products && chown -R node:node uploads
USER node
EXPOSE 3003
CMD ["node", "dist/server.js"]
