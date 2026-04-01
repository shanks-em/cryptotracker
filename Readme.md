# 🔐 CryptoTracker — Self-Hosted Crypto Portfolio Tracker

Suivez tous vos portefeuilles crypto en un seul endroit. Auto-hébergé, sans abonnement, vos données restent chez vous.

**Stack :** NestJS · Next.js 14 · PostgreSQL · Redis · Docker

---

## ✨ Fonctionnalités

- Suivi multi-portfolios (Manuel, Exchange, Wallet)
- Connexion exchanges en lecture seule (Binance, KuCoin)
- Calcul automatique du coût moyen pondéré (Average Cost Basis)
- PnL réalisé et non réalisé en temps réel
- ROI par asset et par portfolio
- Graphiques de performance et d'allocation
- Prix en temps réel via CoinGecko (mise à jour toutes les 5 min)
- Clés API chiffrées AES-256-GCM — jamais exposées
- 100% auto-hébergé

---

## ⚠️ Prérequis système

| Outil | Version minimum | Vérification |
|-------|----------------|--------------|
| Node.js | **20.x** (pas 22) | `node --version` |
| Docker | 24+ | `docker --version` |
| Docker Compose | 2+ | `docker compose version` |
| Git | any | `git --version` |

> **Important :** Node.js 22 est incompatible avec Next.js 14. Utilisez impérativement Node 20.

### Installer Node 20 via nvm (recommandé)

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 20
nvm use 20
nvm alias default 20   # Node 20 par défaut à chaque session
node --version         # → v20.x.x
```

### Installer Docker sur Kali Linux / Debian

```bash
# Supprime les anciens repos Docker si présents
sudo rm -f /etc/apt/sources.list.d/docker.list

# Installe Docker
sudo apt update
sudo apt install -y docker.io docker-compose

# Démarre et active Docker
sudo systemctl start docker
sudo systemctl enable docker

# Ajoute ton user (évite d'utiliser sudo à chaque fois)
sudo usermod -aG docker $USER
newgrp docker

# Vérifie
docker --version
docker-compose --version
```

> Sur Kali Linux, utilisez `docker-compose` (avec tiret) au lieu de `docker compose`.

---

## 🚀 Installation complète

### 1. Cloner le projet

```bash
git clone https://github.com/votre-repo/cryptotracker.git
cd cryptotracker
```

### 2. Configurer les variables d'environnement

```bash
cp .env.example .env
nano .env   # ou code .env, vim .env, etc.
```

Renseigner **obligatoirement** ces valeurs :

```env
# ── Base de données ───────────────────────────────────────
POSTGRES_USER=postgres
POSTGRES_PASSWORD=change_this_strong_password
POSTGRES_DB=cryptotracker

# ── Redis ─────────────────────────────────────────────────
REDIS_PASSWORD=change_this_redis_password

# ── JWT — générer avec : openssl rand -hex 64 ─────────────
JWT_SECRET=coller_ici_au_moins_64_caracteres_aleatoires_xxxxxxxxxxxxxxxxxxx
JWT_REFRESH_SECRET=autre_chaine_de_64_caracteres_differente_xxxxxxxxxxxxxxxxxx
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# ── Chiffrement AES-256 — EXACTEMENT 32 caractères ────────
# Générer avec : openssl rand -hex 16
ENCRYPTION_KEY=exactement_32_caracteres_ici!!

# ── CoinGecko (optionnel) ─────────────────────────────────
COINGECKO_API_KEY=

# ── URLs ──────────────────────────────────────────────────
FRONTEND_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
```

Générer les secrets directement dans le terminal :

```bash
openssl rand -hex 64   # → coller dans JWT_SECRET
openssl rand -hex 64   # → coller dans JWT_REFRESH_SECRET
openssl rand -hex 16   # → coller dans ENCRYPTION_KEY (exactement 32 chars)
```

### 3. Résoudre les conflits de port (si nécessaire)

Si PostgreSQL tourne déjà sur la machine :

```bash
# Option A — Arrêter le PostgreSQL système (recommandé)
sudo systemctl stop postgresql
sudo systemctl disable postgresql

# Option B — Changer le port dans docker-compose.yml
# Modifier : - '5432:5432' → - '5433:5432'
# Et dans .env : DATABASE_URL=postgresql://...@localhost:5433/cryptotracker
```

### 4. Lancer les services Docker

```bash
# Lance PostgreSQL + Redis en arrière-plan
docker compose up postgres redis -d
# Sur Kali/Debian : docker-compose up postgres redis -d

# Vérifie que les deux conteneurs sont UP
docker ps
```

Les deux conteneurs `cryptotracker-db` et `cryptotracker-redis` doivent afficher `Up`.

### 5. Initialiser le backend

```bash
cd backend

# Installe les dépendances
npm install

# Génère le client Prisma
npx prisma generate

# Crée les tables en base
npx prisma migrate dev --name init

# Importe les assets crypto (BTC, ETH, BNB, SOL...)
npx ts-node prisma/seed.ts

# Lance le backend (mode développement avec hot-reload)
npm run start:dev
```

Le backend est prêt quand tu vois :
```
🚀 CryptoTracker API running on http://localhost:4000/api/v1
LOG [RedisService] Redis ready
LOG [PrismaService] Database connected
```

### 6. Lancer le frontend (nouveau terminal)

```bash
cd frontend

# Installe les dépendances
npm install

# Lance le frontend
npm run dev
```

Le frontend est prêt quand tu vois :
```
▲ Next.js 14.x.x
- Local: http://localhost:3000
✓ Ready in Xs
```

### 7. Créer son compte

Ouvrir **http://localhost:3000/register** et créer son compte.

---

## 📋 Résumé — 3 terminaux

| Terminal | Dossier | Commande | Action |
|----------|---------|----------|--------|
| 1 | `cryptotracker/` | `docker compose up postgres redis -d` | Lance la base de données (se ferme après) |
| 2 | `backend/` | `npm run start:dev` | Lance l'API NestJS |
| 3 | `frontend/` | `npm run dev` | Lance l'interface Next.js |

**URLs :**
- Interface → http://localhost:3000
- API → http://localhost:4000/api/v1

---

## 🔄 Utilisation quotidienne

### Démarrer l'application

```bash
# Terminal 1 — si les conteneurs sont arrêtés
docker compose up postgres redis -d

# Terminal 2
cd backend && npm run start:dev

# Terminal 3
cd frontend && npm run dev
```

### Arrêter proprement

```bash
# Arrête les conteneurs Docker (données conservées)
docker compose down

# Les terminaux backend/frontend : Ctrl+C
```

### Mettre à jour

```bash
git pull
cd backend && npm install && npm run start:dev
cd frontend && npm install && npm run dev
```

### Sauvegarder la base de données

```bash
# Exporter
docker exec cryptotracker-db pg_dump -U postgres cryptotracker > backup_$(date +%Y%m%d).sql

# Restaurer
docker exec -i cryptotracker-db psql -U postgres cryptotracker < backup_20260304.sql
```

---

## 📡 API — Endpoints principaux

### Auth

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| POST | `/api/v1/auth/register` | Créer un compte |
| POST | `/api/v1/auth/login` | Se connecter |
| POST | `/api/v1/auth/refresh` | Rafraîchir le token JWT |
| POST | `/api/v1/auth/logout` | Se déconnecter |
| POST | `/api/v1/auth/me` | Profil utilisateur |

### Portfolios

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/v1/portfolios` | Lister ses portfolios |
| POST | `/api/v1/portfolios` | Créer un portfolio |
| GET | `/api/v1/portfolios/:id` | Détail d'un portfolio |
| PATCH | `/api/v1/portfolios/:id` | Modifier un portfolio |
| DELETE | `/api/v1/portfolios/:id` | Supprimer un portfolio |
| POST | `/api/v1/portfolios/:id/exchange` | Connecter un exchange |
| POST | `/api/v1/portfolios/:id/wallet` | Connecter un wallet |
| POST | `/api/v1/portfolios/:id/sync` | Synchroniser manuellement |

### Transactions

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/v1/transactions/portfolio/:id?page=1` | Lister les transactions |
| POST | `/api/v1/transactions` | Créer une transaction |
| DELETE | `/api/v1/transactions/:id` | Supprimer une transaction |

### Analytics

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/v1/analytics/global` | Vue consolidée de tous les portfolios |
| GET | `/api/v1/analytics/portfolio/:id` | Analytics d'un portfolio |

### Prix

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/v1/prices/search?q=bitcoin` | Rechercher un asset |
| GET | `/api/v1/prices/:coingeckoId` | Prix actuel d'un asset |

---

## 🏗️ Architecture

```
cryptotracker/
├── .env                   # Variables d'environnement (ne pas commiter)
├── .env.example           # Template à copier
├── docker-compose.yml     # PostgreSQL + Redis + Backend + Frontend
│
├── backend/               # API NestJS
│   ├── prisma/
│   │   ├── schema.prisma  # Schéma de base de données (11 modèles)
│   │   ├── migrations/    # Migrations SQL
│   │   └── seed.ts        # Données initiales (20 assets crypto)
│   └── src/
│       ├── config/        # PrismaService, RedisService
│       ├── common/        # Guards JWT, décorateurs, crypto AES-256
│       └── modules/
│           ├── auth/      # Authentification JWT avec rotation
│           ├── users/     # Gestion utilisateurs
│           ├── portfolio/ # CRUD portfolios + connexions exchanges
│           ├── transactions/ # CRUD + calcul coût moyen pondéré
│           ├── price/     # CoinGecko + cache Redis + scheduler 5min
│           ├── analytics/ # Calcul PnL, ROI, allocation
│           └── exchanges/ # Adapters Binance, KuCoin
│
└── frontend/              # Interface Next.js 14
    └── src/
        ├── app/           # App Router
        │   ├── (auth)/    # Login, Register
        │   └── (app)/     # Dashboard, Portfolios, Transactions
        ├── components/    # UI, Charts, Modals
        ├── store/         # État global Zustand
        ├── lib/           # Client API Axios, formatters
        └── types/         # Types TypeScript
```

---

## 🔐 Sécurité

| Mécanisme | Implémentation |
|-----------|----------------|
| Mots de passe | bcrypt (coût 12) |
| Authentification | JWT access (15min) + refresh token (7j) avec rotation |
| Clés API exchanges | AES-256-GCM, IV embarqué, jamais exposées via l'API |
| Validation des inputs | class-validator (whitelist strict) |
| Rate limiting | 100 req/min par IP |
| Headers HTTP | Helmet.js |
| Clés privées | Jamais demandées, jamais stockées |

---

## 🐛 Problèmes fréquents

### `Cannot find module '../commands'` ou `'../server/require-hook'`
→ Node.js 22 incompatible. Installer Node 20 via nvm (voir Prérequis).

### `address already in use :5432`
→ PostgreSQL système actif. Exécuter : `sudo systemctl stop postgresql`

### `NOAUTH Authentication required` (Redis)
→ Vérifier que `REDIS_PASSWORD` dans `.env` correspond au mot de passe Redis.

### `Cannot find module 'xxx'` après git pull
→ Supprimer `node_modules` et réinstaller : `rm -rf node_modules && npm install`

### `Unsupported state or unable to authenticate data` (exchanges)
→ Clés API corrompues en base. Supprimer et reconnecter :
```bash
docker exec -it cryptotracker-db psql -U postgres -d cryptotracker -c "DELETE FROM exchange_connections;"
```

### Le scheduler de prix échoue toutes les 5 minutes
→ CoinGecko rate limit atteint. Ajouter `COINGECKO_API_KEY` dans `.env` pour augmenter les limites.

---

## 🔄 Évolutions prévues

- [ ] Support Kraken, Coinbase
- [ ] Import CSV (Binance, KuCoin export)
- [ ] Alertes de prix (email, Telegram)
- [ ] Support DeFi (Etherscan, wallets on-chain)
- [ ] Application mobile (React Native)
- [ ] Module IA — analyse et recommandations de portfolio
- [ ] Export PDF des performances

---

## 📄 Licence

MIT — Libre d'utilisation, modification et distribution.
