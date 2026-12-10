# syntax=docker/dockerfile:1.7
FROM node:22.18.0-bookworm-slim AS build
WORKDIR /app
COPY apps/frontend/package.json apps/frontend/package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY apps/frontend/ ./
ARG VITE_API_BASE_URL
ARG VITE_WS_URL
RUN npm run build

FROM nginx:1.28.3-alpine
COPY infrastructure/docker/frontend/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/ /usr/share/nginx/html/
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=3s --retries=5 CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
