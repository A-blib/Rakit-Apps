# Image OrgSpace-Hosting (Next.js), tempat website organisasi tayang di /{slug}. Dua target:
#   dev  → `next dev` port 3001 dengan hot reload; kode dipasang dari laptop lewat volume (docker-compose.yml)
#   prod → `next build` + `next start` port 3001 (docker-compose.prod.yml)

# ---------- Dependency (dipakai bersama) ----------
FROM node:22-alpine AS deps
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ---------- Development ----------
FROM deps AS dev
COPY . .
EXPOSE 3001
CMD ["npm", "run", "dev", "--", "-H", "0.0.0.0"]

# ---------- Build production ----------
FROM deps AS build
# NEXT_PUBLIC_* DITANAM ke kode browser saat build: mengubahnya di .env butuh build ulang (`--build`).
# next.config.ts menolak build jika salah satu kosong.
ARG BACKEND_API_URL
ARG NEXT_PUBLIC_BACKEND_URL
ARG NEXT_PUBLIC_PORTAL_URL
ARG NEXT_PUBLIC_HOSTING_DOMAIN
ENV BACKEND_API_URL=${BACKEND_API_URL} \
    NEXT_PUBLIC_BACKEND_URL=${NEXT_PUBLIC_BACKEND_URL} \
    NEXT_PUBLIC_PORTAL_URL=${NEXT_PUBLIC_PORTAL_URL} \
    NEXT_PUBLIC_HOSTING_DOMAIN=${NEXT_PUBLIC_HOSTING_DOMAIN} \
    NODE_ENV=production
COPY . .
RUN npm run build

# ---------- Production ----------
FROM node:22-alpine AS prod
WORKDIR /app
# next.config.ts juga memeriksa variabel ini saat `next start`, jadi nilainya ikut disimpan di image akhir.
ARG BACKEND_API_URL
ARG NEXT_PUBLIC_BACKEND_URL
ARG NEXT_PUBLIC_PORTAL_URL
ARG NEXT_PUBLIC_HOSTING_DOMAIN
ENV BACKEND_API_URL=${BACKEND_API_URL} \
    NEXT_PUBLIC_BACKEND_URL=${NEXT_PUBLIC_BACKEND_URL} \
    NEXT_PUBLIC_PORTAL_URL=${NEXT_PUBLIC_PORTAL_URL} \
    NEXT_PUBLIC_HOSTING_DOMAIN=${NEXT_PUBLIC_HOSTING_DOMAIN} \
    NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
COPY --from=build --chown=node:node /app ./
USER node
EXPOSE 3001
CMD ["npm", "start", "--", "-H", "0.0.0.0"]
