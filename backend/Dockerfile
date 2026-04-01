# =============================================================================
# CryptoTracker Backend — Dockerfile multi-stage
# Stage 1 : Build · Stage 2 : Production (image légère)
# =============================================================================

# ─── Stage 1 : Build ─────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Copie les fichiers de dépendances en premier (cache Docker)
COPY package*.json ./
COPY prisma ./prisma/

# Installe TOUTES les dépendances (dev incluses pour le build)
RUN npm ci

# Génère le client Prisma
RUN npx prisma generate

# Copie le code source et compile TypeScript
COPY . .
RUN npm run build

# ─── Stage 2 : Production ────────────────────────────────────
FROM node:20-alpine AS production

WORKDIR /app

# Métadonnées
LABEL maintainer="CryptoTracker"
LABEL description="CryptoTracker NestJS Backend"

# Crée un utilisateur non-root pour la sécurité
RUN addgroup -g 1001 -S nodejs && \
    adduser  -S nestjs -u 1001

# Copie uniquement ce qui est nécessaire depuis le builder
COPY --from=builder --chown=nestjs:nodejs /app/dist         ./dist
COPY --from=builder --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nestjs:nodejs /app/prisma       ./prisma
COPY --from=builder --chown=nestjs:nodejs /app/package.json ./package.json

# Passe à l'utilisateur non-root
USER nestjs

# Expose le port de l'API
EXPOSE 4000

# Point d'entrée :
# 1. Exécute les migrations Prisma
# 2. Démarre le serveur NestJS
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main"]
