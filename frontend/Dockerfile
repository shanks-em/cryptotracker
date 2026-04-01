# =============================================================================
# CryptoTracker Frontend — Dockerfile multi-stage
# Stage 1 : Dépendances · Stage 2 : Build · Stage 3 : Production
# =============================================================================

# ─── Stage 1 : Dépendances ───────────────────────────────────
FROM node:20-alpine AS deps

WORKDIR /app

COPY package*.json ./
RUN npm ci

# ─── Stage 2 : Build ─────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Variable nécessaire au build Next.js
ARG NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

RUN npm run build

# ─── Stage 3 : Production ────────────────────────────────────
FROM node:20-alpine AS production

WORKDIR /app

LABEL maintainer="CryptoTracker"
LABEL description="CryptoTracker Next.js Frontend"

# Utilisateur non-root
RUN addgroup -g 1001 -S nodejs && \
    adduser  -S nextjs -u 1001

# Copie les fichiers de production Next.js
COPY --from=builder --chown=nextjs:nodejs /app/public          ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static    ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV NODE_ENV=production

# Next.js standalone mode — serveur minimaliste intégré
CMD ["node", "server.js"]
