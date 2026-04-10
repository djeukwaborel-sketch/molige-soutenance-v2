require('dotenv').config();
const express = require('express');
const session = require('express-session');
const flash = require('connect-flash');
const methodOverride = require('method-override');
const morgan = require('morgan');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const path = require('path');
const rateLimit = require('express-rate-limit');

const { sequelize } = require('./src/models');
const { seedDatabase } = require('./src/database/seed');

// Routes
const authRoutes = require('./src/routes/auth');
const shopRoutes = require('./src/routes/shop');
const cartRoutes = require('./src/routes/cart');
const accountRoutes = require('./src/routes/account');
const adminRoutes = require('./src/routes/admin');
const apiRoutes = require('./src/routes/api');

const app = express();
const PORT = process.env.PORT || 3000;
const isDev = process.env.NODE_ENV !== 'production';

// ============================================
// MIDDLEWARE SÉCURITÉ
// ============================================
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'",
        "cdnjs.cloudflare.com", "cdn.jsdelivr.net", "unpkg.com", "fonts.googleapis.com"],
      styleSrc: ["'self'", "'unsafe-inline'",
        "cdnjs.cloudflare.com", "fonts.googleapis.com", "cdn.jsdelivr.net"],
      imgSrc: ["'self'", "data:", "https:", "blob:"],
      fontSrc: ["'self'", "fonts.gstatic.com", "cdnjs.cloudflare.com"],
      connectSrc: ["'self'"],
    },
  },
}));

app.use(cors({ origin: process.env.APP_URL || '*' }));
app.use(compression());

// Rate limiting
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 500 });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30 });
app.use('/auth', authLimiter);
app.use(limiter);

// ============================================
// MIDDLEWARE GÉNÉRAL
// ============================================
if (isDev) app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: isDev ? 0 : '1d' }));

// Sessions
app.use(session({
  secret: process.env.SESSION_SECRET || 'molige_dev_secret_2026',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: !isDev,
    httpOnly: true,
    maxAge: 7 * 24 * 60 * 60 * 1000
  }
}));
app.use(flash());

// ============================================
// TEMPLATE ENGINE
// ============================================
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Layout helper
app.use(require('./src/helpers/layout')(path.join(__dirname, 'views')));

// ============================================
// VARIABLES GLOBALES TEMPLATES
// ============================================
app.use(async (req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.isAdmin = req.session.user?.role === 'admin';
  res.locals.success = req.flash('success');
  res.locals.error = req.flash('error');
  res.locals.info = req.flash('info');
  res.locals.appName = process.env.APP_NAME || 'MOLIGE SARL';
  res.locals.whatsappNumber = process.env.WHATSAPP_NUMBER || '237620089548';

  // Compteurs panier/favoris
  if (req.session.user) {
    try {
      const { Cart, Wishlist } = require('./src/models');
      const cartCount = await Cart.sum('quantity', { where: { user_id: req.session.user.id } }) || 0;
      const wishCount = await Wishlist.count({ where: { user_id: req.session.user.id } }) || 0;
      res.locals.cartCount = cartCount;
      res.locals.wishCount = wishCount;
    } catch {
      res.locals.cartCount = 0;
      res.locals.wishCount = 0;
    }
  } else {
    res.locals.cartCount = 0;
    res.locals.wishCount = 0;
  }
  next();
});

// ============================================
// ROUTES
// ============================================
app.use('/auth', authRoutes);
app.use('/cart', cartRoutes);
app.use('/account', accountRoutes);
app.use('/admin', adminRoutes);
app.use('/api', apiRoutes);
app.use('/', shopRoutes);

// 404
app.use((req, res) => {
  res.status(404).render('pages/404', { title: 'Page introuvable' });
});

// Erreur globale
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('pages/error', {
    title: 'Erreur serveur',
    message: isDev ? err.message : 'Une erreur est survenue.'
  });
});

// ============================================
// DÉMARRAGE
// ============================================
async function start() {
  try {
    await sequelize.authenticate();
    console.log('✅ Connexion BDD établie');

    await sequelize.sync({ alter: false });
    console.log('✅ Tables synchronisées');

    await seedDatabase();

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`\n🚀 MOLIGE E-commerce démarré`);
      console.log(`🌐 URL       : http://localhost:${PORT}`);
      console.log(`👤 Admin     : http://localhost:${PORT}/admin`);
      console.log(`📧 Email     : ${process.env.ADMIN_EMAIL || 'admin@moligesarl.com'}`);
      console.log(`🔑 Password  : ${process.env.ADMIN_PASSWORD || 'Admin@2026!'}\n`);
    });
  } catch (error) {
    console.error('❌ Erreur démarrage:', error.message);
    console.error('\n💡 Vérifiez votre fichier .env (DB_HOST, DB_USER, DB_PASS, DB_NAME)');
    process.exit(1);
  }
}

start();
