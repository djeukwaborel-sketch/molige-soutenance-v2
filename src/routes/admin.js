const express = require('express');
const router = express.Router();
const { Op, fn, col, literal } = require('sequelize');
const { User, Product, Category, Order, OrderItem, Review, ContactMessage, Newsletter, sequelize } = require('../models');
const { requireAdmin } = require('../middleware/auth');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../../public/uploads');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9.]/g, '_');
    cb(null, Date.now() + '-' + safe);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Seules les images sont acceptées'));
  }
});

router.use(requireAdmin);

// ===================== DASHBOARD =====================
router.get('/', async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
    const last30Days = new Date(now - 30 * 24 * 60 * 60 * 1000);

    const [
      totalUsers, newUsersMonth,
      totalProducts, lowStockProducts,
      featuredCount, bestsellerCount, dealCount, allCount,
      totalOrders, pendingOrders,
      monthRevenue, lastMonthRevenue,
      recentOrders, topProducts, ordersByStatus, revenueByDay,
      pendingReviews, newMessages
    ] = await Promise.all([
      User.count({ where: { role: 'user' } }),
      User.count({ where: { created_at: { [Op.gte]: startOfMonth }, role: 'user' } }),
      Product.count({ where: { is_active: true } }),
      Product.count({ where: { is_active: true, stock: { [Op.lte]: sequelize.col('stock_critical') } } }),
      Product.count({ where: { type: 'featured', is_active: true } }),
      Product.count({ where: { type: 'bestseller', is_active: true } }),
      Product.count({ where: { type: 'deal', is_active: true } }),
      Product.count({ where: { type: 'all', is_active: true } }),
      Order.count(),
      Order.count({ where: { status: 'pending' } }),
      Order.sum('total_amount', { where: { created_at: { [Op.gte]: startOfMonth }, payment_status: 'paid' } }),
      Order.sum('total_amount', { where: { created_at: { [Op.between]: [startOfLastMonth, endOfLastMonth] }, payment_status: 'paid' } }),
      Order.findAll({ include: [User], order: [['created_at', 'DESC']], limit: 10 }),
      OrderItem.findAll({
        attributes: ['product_name', [fn('SUM', col('quantity')), 'total_qty'], [fn('SUM', col('total_price')), 'total_revenue']],
        group: ['product_name'], order: [[literal('total_qty'), 'DESC']], limit: 5
      }),
      Order.findAll({
        attributes: ['status', [fn('COUNT', col('id')), 'count']],
        group: ['status']
      }),
      Order.findAll({
        attributes: [[fn('DATE', col('created_at')), 'date'], [fn('SUM', col('total_amount')), 'revenue']],
        where: { created_at: { [Op.gte]: last30Days }, payment_status: 'paid' },
        group: [fn('DATE', col('created_at'))],
        order: [[fn('DATE', col('created_at')), 'ASC']]
      }),
      Review.count({ where: { is_approved: false } }),
      ContactMessage.count({ where: { status: 'new' } })
    ]);

    const rev = parseFloat(monthRevenue || 0);
    const lastRev = parseFloat(lastMonthRevenue || 0);
    const revenueGrowth = lastRev > 0 ? ((rev - lastRev) / lastRev * 100).toFixed(1) : 0;

    res.render('admin/dashboard', {
      title: 'Dashboard — MOLIGE Admin',
      stats: { totalUsers, newUsersMonth, totalProducts, lowStockProducts, totalOrders, pendingOrders, monthRevenue: rev, revenueGrowth, pendingReviews, newMessages },
      recentOrders, topProducts, ordersByStatus, revenueByDay,
      featuredCount, bestsellerCount, dealCount, allCount
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.render('admin/dashboard', {
      title: 'Dashboard — MOLIGE Admin',
      stats: {}, recentOrders: [], topProducts: [], ordersByStatus: [], revenueByDay: [],
      featuredCount: 0, bestsellerCount: 0, dealCount: 0, allCount: 0
    });
  }
});

// ===================== PRODUITS =====================
router.get('/products', async (req, res) => {
  try {
    const { page = 1, q, category } = req.query;
    const limit = 15, offset = (page - 1) * limit;
    const where = {};
    if (q) where.name = { [Op.like]: `%${q}%` };
    if (category) where.category_id = category;
    const { rows: products, count } = await Product.findAndCountAll({
      where, include: [Category], order: [['id', 'DESC']], limit, offset
    });
    const categories = await Category.findAll();
    res.render('admin/products', {
      title: 'Produits — MOLIGE Admin',
      products, categories, count,
      page: parseInt(page), pages: Math.ceil(count / limit),
      query: req.query
    });
  } catch (err) {
    console.error(err);
    res.render('admin/products', { title: 'Produits', products: [], categories: [], count: 0, page: 1, pages: 1, query: {} });
  }
});

router.get('/products/new', async (req, res) => {
  const categories = await Category.findAll({ where: { is_active: true } });
  res.render('admin/product-form', { title: 'Nouveau Produit — MOLIGE Admin', product: null, categories });
});

router.post('/products', upload.single('image'), async (req, res) => {
  try {
    const data = { ...req.body };
    if (req.file) data.image_url = '/uploads/' + req.file.filename;
    if (!data.slug && data.name) {
      data.slug = data.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    }
    data.discount = parseInt(data.discount) || 0;
    data.stock = parseInt(data.stock) || 0;
    data.price = parseFloat(data.price) || 0;
    await Product.create(data);
    req.flash('success', 'Produit créé avec succès.');
    res.redirect('/admin/products');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Erreur: ' + err.message);
    res.redirect('/admin/products/new');
  }
});

router.get('/products/:id/edit', async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    const categories = await Category.findAll();
    if (!product) { req.flash('error', 'Produit introuvable.'); return res.redirect('/admin/products'); }
    res.render('admin/product-form', { title: 'Modifier — ' + product.name, product, categories });
  } catch (err) {
    res.redirect('/admin/products');
  }
});

router.put('/products/:id', upload.single('image'), async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) { req.flash('error', 'Produit introuvable.'); return res.redirect('/admin/products'); }
    const data = { ...req.body };
    if (req.file) data.image_url = '/uploads/' + req.file.filename;
    data.discount = parseInt(data.discount) || 0;
    data.stock = parseInt(data.stock) || 0;
    data.price = parseFloat(data.price) || 0;
    data.is_active = data.is_active === '1' || data.is_active === 'on' || data.is_active === true;
    await product.update(data);
    req.flash('success', 'Produit modifié avec succès.');
    res.redirect('/admin/products');
  } catch (err) {
    console.error(err);
    req.flash('error', err.message);
    res.redirect('/admin/products/' + req.params.id + '/edit');
  }
});

router.delete('/products/:id', async (req, res) => {
  try {
    await Product.update({ is_active: false }, { where: { id: req.params.id } });
    req.flash('success', 'Produit désactivé.');
  } catch (err) { req.flash('error', err.message); }
  res.redirect('/admin/products');
});

// ===================== CATÉGORIES =====================
router.get('/categories', async (req, res) => {
  const categories = await Category.findAll({ order: [['id', 'ASC']] });
  res.render('admin/categories', { title: 'Catégories — MOLIGE Admin', categories });
});

router.post('/categories', async (req, res) => {
  try {
    const { name, icon, description } = req.body;
    const slug = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-');
    await Category.create({ name, icon, description, slug });
    req.flash('success', 'Catégorie créée.');
  } catch (err) { req.flash('error', err.message); }
  res.redirect('/admin/categories');
});

router.put('/categories/:id', async (req, res) => {
  try {
    await Category.update(req.body, { where: { id: req.params.id } });
    req.flash('success', 'Catégorie modifiée.');
  } catch (err) { req.flash('error', err.message); }
  res.redirect('/admin/categories');
});

router.delete('/categories/:id', async (req, res) => {
  await Category.update({ is_active: false }, { where: { id: req.params.id } });
  req.flash('success', 'Catégorie désactivée.');
  res.redirect('/admin/categories');
});

// ===================== COMMANDES =====================
router.get('/orders', async (req, res) => {
  try {
    const { page = 1, status } = req.query;
    const limit = 15, offset = (page - 1) * limit;
    const where = {};
    if (status) where.status = status;
    const { rows: orders, count } = await Order.findAndCountAll({
      where, include: [User], order: [['created_at', 'DESC']], limit, offset
    });
    res.render('admin/orders', {
      title: 'Commandes — MOLIGE Admin', orders, count,
      page: parseInt(page), pages: Math.ceil(count / limit), query: req.query
    });
  } catch (err) {
    res.render('admin/orders', { title: 'Commandes', orders: [], count: 0, page: 1, pages: 1, query: {} });
  }
});

router.get('/orders/:id', async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id, {
      include: [User, { model: OrderItem, as: 'items' }]
    });
    if (!order) { req.flash('error', 'Commande introuvable.'); return res.redirect('/admin/orders'); }
    res.render('admin/order-detail', { title: 'Commande #' + order.order_number, order });
  } catch (err) { res.redirect('/admin/orders'); }
});

router.put('/orders/:id/status', async (req, res) => {
  try {
    const updates = { status: req.body.status };
    if (req.body.payment_status) updates.payment_status = req.body.payment_status;
    await Order.update(updates, { where: { id: req.params.id } });
    req.flash('success', 'Statut mis à jour.');
  } catch (err) { req.flash('error', err.message); }
  res.redirect('/admin/orders/' + req.params.id);
});

// ===================== UTILISATEURS =====================
router.get('/users', async (req, res) => {
  try {
    const { page = 1, q } = req.query;
    const limit = 15, offset = (page - 1) * limit;
    const where = {};
    if (q) where[Op.or] = [{ username: { [Op.like]: `%${q}%` } }, { email: { [Op.like]: `%${q}%` } }];
    const { rows: users, count } = await User.findAndCountAll({
      where, order: [['created_at', 'DESC']], limit, offset
    });
    res.render('admin/users', {
      title: 'Utilisateurs — MOLIGE Admin', users, count,
      page: parseInt(page), pages: Math.ceil(count / limit), query: req.query
    });
  } catch (err) {
    res.render('admin/users', { title: 'Utilisateurs', users: [], count: 0, page: 1, pages: 1, query: {} });
  }
});

router.put('/users/:id', async (req, res) => {
  try {
    const { role, is_active } = req.body;
    await User.update({ role, is_active: is_active === '1' }, { where: { id: req.params.id } });
    req.flash('success', 'Utilisateur modifié.');
  } catch (err) { req.flash('error', err.message); }
  res.redirect('/admin/users');
});

router.delete('/users/:id', async (req, res) => {
  if (req.params.id == req.session.user.id) {
    req.flash('error', 'Vous ne pouvez pas supprimer votre propre compte.');
    return res.redirect('/admin/users');
  }
  await User.update({ is_active: false }, { where: { id: req.params.id } });
  req.flash('success', 'Utilisateur désactivé.');
  res.redirect('/admin/users');
});

// ===================== AVIS =====================
router.get('/reviews', async (req, res) => {
  try {
    const { approved } = req.query;
    const where = {};
    if (approved !== undefined) where.is_approved = approved === '1';
    const reviews = await Review.findAll({
      where, include: [Product, User], order: [['created_at', 'DESC']]
    });
    res.render('admin/reviews', { title: 'Avis — MOLIGE Admin', reviews, query: req.query });
  } catch (err) {
    res.render('admin/reviews', { title: 'Avis', reviews: [], query: {} });
  }
});

router.put('/reviews/:id', async (req, res) => {
  await Review.update({ is_approved: req.body.is_approved === '1' }, { where: { id: req.params.id } });
  req.flash('success', 'Avis mis à jour.');
  res.redirect('/admin/reviews');
});

router.delete('/reviews/:id', async (req, res) => {
  await Review.destroy({ where: { id: req.params.id } });
  req.flash('success', 'Avis supprimé.');
  res.redirect('/admin/reviews');
});

// ===================== MESSAGES =====================
router.get('/messages', async (req, res) => {
  try {
    const messages = await ContactMessage.findAll({ order: [['created_at', 'DESC']] });
    res.render('admin/messages', { title: 'Messages — MOLIGE Admin', messages });
  } catch (err) {
    res.render('admin/messages', { title: 'Messages', messages: [] });
  }
});

router.put('/messages/:id', async (req, res) => {
  await ContactMessage.update({ status: req.body.status }, { where: { id: req.params.id } });
  res.json({ success: true });
});

// ===================== PARAMÈTRES =====================
router.get('/settings', async (req, res) => {
  const admin = await User.findByPk(req.session.user.id);
  res.render('admin/settings', { title: 'Paramètres — MOLIGE Admin', admin });
});

router.post('/settings', async (req, res) => {
  try {
    const { username, email, current_password, new_password } = req.body;
    const admin = await User.findByPk(req.session.user.id);
    const updates = { username, email };
    if (new_password && new_password.length > 0) {
      if (!current_password || !(await bcrypt.compare(current_password, admin.password))) {
        req.flash('error', 'Mot de passe actuel incorrect.');
        return res.redirect('/admin/settings');
      }
      updates.password = await bcrypt.hash(new_password, 12);
    }
    await admin.update(updates);
    req.session.user.username = username;
    req.session.user.email = email;
    req.flash('success', 'Paramètres sauvegardés.');
    res.redirect('/admin/settings');
  } catch (err) {
    req.flash('error', err.message);
    res.redirect('/admin/settings');
  }
});

module.exports = router;
