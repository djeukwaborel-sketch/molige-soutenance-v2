# MOLIGE SARL — E-commerce Node.js v2.0

Plateforme e-commerce professionnelle pour MOLIGE SARL, construite avec **Node.js + Express + EJS + MySQL**, hébergeable sur **Railway**.

---

## 🚀 Démarrage rapide

### Prérequis
- Node.js ≥ 18
- MySQL 8 (ou Railway MySQL)

### Installation locale
```bash
git clone <votre-repo>
cd molige-nodejs
npm install
cp .env.example .env
# Éditez .env avec vos informations
node server.js
```

---

## 🚂 Déploiement sur Railway

### 1. Créer le projet Railway
1. Allez sur [railway.app](https://railway.app)
2. **New Project** → **Deploy from GitHub**
3. Connectez votre repo GitHub contenant ce projet

### 2. Ajouter MySQL
1. Dans votre projet Railway, cliquez **+ New Service** → **Database** → **MySQL**
2. Attendez que la base soit prête
3. Cliquez sur la base MySQL → onglet **Variables**
4. Copiez : `MYSQL_HOST`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE`, `MYSQL_PORT`

### 3. Configurer les variables d'environnement
Dans votre service Node.js sur Railway → onglet **Variables**, ajoutez :

| Variable | Valeur |
|----------|--------|
| `NODE_ENV` | `production` |
| `PORT` | `3000` (Railway injecte automatiquement) |
| `DB_HOST` | Valeur de `MYSQL_HOST` (ex: `mysql.railway.internal`) |
| `DB_PORT` | `3306` |
| `DB_NAME` | Valeur de `MYSQL_DATABASE` (ex: `railway`) |
| `DB_USER` | Valeur de `MYSQL_USER` (ex: `root`) |
| `DB_PASS` | Valeur de `MYSQL_PASSWORD` |
| `SESSION_SECRET` | Une longue chaîne aléatoire (ex: `moli2026xSecretKey!`) |
| `ADMIN_EMAIL` | `admin@moligesarl.com` |
| `ADMIN_PASSWORD` | `Admin@2026!` |
| `ADMIN_NAME` | `Administrateur MOLIGE` |
| `WHATSAPP_NUMBER` | `237620089548` |
| `APP_URL` | Votre URL Railway (ex: `https://molige.up.railway.app`) |

### 4. Déployer
Railway déploie automatiquement à chaque push. Le premier démarrage crée les tables et l'admin.

---

## 👤 Accès administrateur

Après déploiement, accédez à `/admin` avec :
- **Email** : valeur de `ADMIN_EMAIL`  
- **Mot de passe** : valeur de `ADMIN_PASSWORD`

---

## 📁 Structure du projet

```
molige-nodejs/
├── server.js                  # Point d'entrée
├── railway.json               # Config Railway
├── package.json
├── .env.example               # Template variables d'env
├── public/
│   ├── css/
│   │   ├── main.css           # CSS site public
│   │   └── admin.css          # CSS dashboard admin
│   ├── js/
│   │   ├── main.js            # JS site public
│   │   └── admin.js           # JS dashboard admin
│   └── uploads/               # Images uploadées
├── src/
│   ├── models/
│   │   └── index.js           # Tous les modèles Sequelize
│   ├── routes/
│   │   ├── auth.js            # Connexion / inscription
│   │   ├── shop.js            # Pages publiques
│   │   ├── cart.js            # Panier (API)
│   │   ├── account.js         # Espace client
│   │   ├── admin.js           # Dashboard admin
│   │   └── api.js             # API JSON
│   ├── middleware/
│   │   └── auth.js            # Middlewares auth
│   ├── helpers/
│   │   └── layout.js          # Système de layouts EJS
│   └── database/
│       └── seed.js            # Données initiales
└── views/
    ├── layouts/
    │   ├── main.ejs            # Layout principal
    │   └── admin.ejs           # Layout admin
    ├── pages/
    │   ├── home.ejs
    │   ├── shop.ejs
    │   ├── product.ejs
    │   ├── cart.ejs
    │   ├── checkout.ejs
    │   ├── account.ejs
    │   ├── orders.ejs
    │   ├── wishlist.ejs
    │   ├── contact.ejs
    │   ├── about.ejs
    │   ├── search.ejs
    │   ├── 404.ejs
    │   └── error.ejs
    ├── admin/
    │   ├── dashboard.ejs       # Tableau de bord avec graphiques
    │   ├── products.ejs        # Liste produits
    │   ├── product-form.ejs    # Formulaire produit
    │   ├── categories.ejs
    │   ├── orders.ejs
    │   ├── order-detail.ejs
    │   ├── users.ejs
    │   ├── reviews.ejs
    │   ├── messages.ejs
    │   └── settings.ejs
    ├── auth/
    │   ├── login.ejs
    │   └── register.ejs
    └── partials/
        └── product-card.ejs
```

---

## 🔑 Pages et fonctionnalités

### Site public
| Route | Description |
|-------|-------------|
| `/` | Page d'accueil avec hero carousel |
| `/shop` | Boutique avec filtres et pagination |
| `/product/:slug` | Page produit détaillée |
| `/cart` | Panier |
| `/checkout` | Commande |
| `/account` | Espace client |
| `/account/orders` | Mes commandes |
| `/account/wishlist` | Ma liste de souhaits |
| `/about` | À propos |
| `/contact` | Formulaire de contact |
| `/search` | Recherche produits |

### Authentification
| Route | Description |
|-------|-------------|
| `/auth/login` | Connexion |
| `/auth/register` | Inscription |
| `/auth/logout` | Déconnexion |

### Admin
| Route | Description |
|-------|-------------|
| `/admin` | Dashboard avec KPIs et graphiques |
| `/admin/products` | Gestion produits |
| `/admin/categories` | Gestion catégories |
| `/admin/orders` | Gestion commandes |
| `/admin/users` | Gestion utilisateurs |
| `/admin/reviews` | Modération des avis |
| `/admin/messages` | Messages de contact |
| `/admin/settings` | Paramètres admin |

---

## 🗄️ Modèles de données

- **Users** — Utilisateurs (clients + admin)
- **Products** — Produits avec images, stock, discount
- **Categories** — Catégories de produits
- **Orders** — Commandes avec statuts
- **OrderItems** — Articles de commande
- **Cart** — Panier utilisateur
- **Wishlist** — Liste de souhaits
- **Reviews** — Avis clients
- **ContactMessage** — Messages de contact
- **Newsletter** — Inscriptions newsletter

---

## 🎨 Design

- **Palette** : Vert `#2d6a4f` · Terre `#b9672c` · Or `#f4c542` · Crème `#faf7f0`
- **Polices** : Cormorant Garamond (titres) + DM Sans (corps)
- **100% responsive** : Mobile, tablette, desktop
- **Admin** : Sidebar + Dashboard avec Chart.js

---

## 📞 Contact MOLIGE

- 📍 Ndogbong, Douala — Cameroun
- 📞 +237 620 089 548
- 📧 contact@moligesarl.com
- 💬 WhatsApp : wa.me/237620089548
