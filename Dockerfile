FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY yara-api/package*.json ./yara-api/
COPY yara-web/package*.json ./yara-web/
RUN npm --prefix yara-api install --include=dev && npm --prefix yara-web install --include=dev
COPY yara-api/ ./yara-api/
COPY yara-web/ ./yara-web/
RUN npm --prefix yara-api run test:store && npm --prefix yara-api test
RUN VITE_YARA_API_URL=https://yara-api-preview.up.railway.app npm --prefix yara-web run build
RUN test -f yara-web/dist/index.html && test -f yara-web/dist/assets/js/config.js
RUN npm --prefix yara-api prune --omit=dev

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
ENV YARA_SERVE_WEB=1
COPY --from=build /app/yara-api /app/yara-api
COPY --from=build /app/yara-web/dist /app/yara-web/dist
CMD ["node","yara-api/scripts/startRailway.js"]
