# 🛠️ Guide de démarrage LOCAL (Windows + XAMPP)

## Étape 1 — Préparer la base de données XAMPP

1. Ouvrez **XAMPP Control Panel** et démarrez **MySQL** (et Apache si besoin)
2. Ouvrez votre navigateur → http://localhost/phpmyadmin
3. Cliquez **Nouvelle base de données** → nom : `molige` → **Créer**
4. ✅ C'est tout ! Les tables sont créées automatiquement au démarrage

---

## Étape 2 — Configurer le fichier .env

Ouvrez le fichier `.env` (copiez `.env.example` si pas encore fait) :

```
cp .env.example .env
```

Contenu du `.env` pour XAMPP :
```
NODE_ENV=development
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_NAME=molige
DB_USER=root
DB_PASS=
SESSION_SECRET=molige_secret_changez_moi_2026
ADMIN_EMAIL=admin@moligesarl.com
ADMIN_PASSWORD=Admin@2026!
ADMIN_NAME=Administrateur MOLIGE
WHATSAPP_NUMBER=237620089548
```

> ⚠️ Si votre MySQL XAMPP a un mot de passe, mettez-le dans `DB_PASS=`

---

## Étape 3 — Installer et démarrer

```bash
npm install
npm start
```

Vous verrez :
```
✅ Connexion BDD établie
✅ Tables synchronisées
✅ Compte admin créé
🚀 MOLIGE E-commerce démarré
🌐 URL       : http://localhost:3000
👤 Admin     : http://localhost:3000/admin
📧 Email     : admin@moligesarl.com
🔑 Password  : Admin@2026!
```

---

## Étape 4 — Accéder au site

| URL | Description |
|-----|-------------|
| http://localhost:3000 | Site public |
| http://localhost:3000/admin | Dashboard admin |
| http://localhost:3000/auth/login | Connexion |
| http://localhost:3000/auth/register | Inscription |

---

## 🚂 Mise en production sur Railway

1. Créez un compte sur [railway.app](https://railway.app)
2. **New Project** → **Deploy from GitHub** (poussez le code d'abord)
3. Ajoutez un service **MySQL** dans Railway
4. Dans votre service Node.js → onglet **Variables**, ajoutez :

```
NODE_ENV=production
DB_HOST=         → copiez depuis MySQL service (ex: mysql.railway.internal)
DB_PORT=3306
DB_NAME=railway
DB_USER=root
DB_PASS=         → copiez depuis MySQL service
SESSION_SECRET=  → une longue chaîne aléatoire
ADMIN_EMAIL=admin@moligesarl.com
ADMIN_PASSWORD=Admin@2026!
WHATSAPP_NUMBER=237620089548
APP_URL=         → votre URL Railway générée
```

5. Railway déploie automatiquement. L'admin et les données sont créés au premier démarrage.

---

## ❓ Problèmes fréquents

**Erreur : HostNotFoundError mysql.railway.internal**
→ Vous avez copié le `.env.example` sans modifier. Utilisez `localhost` pour le local.

**Erreur : Access denied for user 'root'**
→ Vérifiez DB_USER et DB_PASS dans `.env`

**Port déjà utilisé**
→ Changez `PORT=3001` dans `.env`

**La base de données n'existe pas**
→ Créez la base `molige` dans phpMyAdmin (XAMPP)
