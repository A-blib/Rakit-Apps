# Image portal web OrgSpace-Website (Next.js). Dua target:
#   dev  → `next dev` dengan hot reload; kode dipasang dari laptop lewat volume (docker-compose.yml)
#   prod → `next build` + `next start` (docker-compose.prod.yml)

# ---------- Dependency (dipakai bersama) ----------
FROM node:22-alpine AS deps
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ---------- Development ----------
FROM deps AS dev
COPY . .
EXPOSE 3000
CMD ["npm", "run", "dev", "--", "-H", "0.0.0.0", "-p", "3000"]

# ---------- Build production ----------
FROM deps AS build
# Dibaca next.config.ts saat build (build berhenti jika kosong). Alamat ini internal jaringan Docker.
ARG ORGSPACE_API_URL
ENV ORGSPACE_API_URL=${ORGSPACE_API_URL} NODE_ENV=production
COPY . .
RUN npm run build

# ---------- Production ----------
FROM node:22-alpine AS prod
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
COPY --from=build --chown=node:node /app ./
USER node
EXPOSE 3000
CMD ["npm", "start", "--", "-H", "0.0.0.0", "-p", "3000"]
