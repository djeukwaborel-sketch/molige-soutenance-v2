const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const { Product, Category, Review, User } = require('../models');

// GET /
router.get('/', async (req, res) => {
  try {
    const [featured, bestsellers, deals, categories] = await Promise.all([
      Product.findAll({ where: { type: 'featured', is_active: true }, include: [Category], limit: 6 }),
      Product.findAll({ where: { type: 'bestseller', is_active: true }, include: [Category], limit: 6 }),
      Product.findAll({ where: { type: 'deal', is_active: true }, include: [Category], limit: 6 }),
      Category.findAll({ where: { is_active: true } })
    ]);
    res.render('pages/home', { title: 'MOLIGE SARL - Votre partenaire des Pâtissiers', featured, bestsellers, deals, categories });
  } catch (err) {
    console.error(err);
    res.render('pages/home', { title: 'MOLIGE SARL', featured: [], bestsellers: [], deals: [], categories: [] });
  }
});

// GET /shop
router.get('/shop', async (req, res) => {
  try {
    const { category, q, sort, page = 1, min_price, max_price } = req.query;
    const limit = 12, offset = (page - 1) * limit;
    const where = { is_active: true };
    if (category) where.category_id = category;
    if (q) where.name = { [Op.like]: `%${q}%` };
    if (min_price) where.price = { ...where.price, [Op.gte]: min_price };
    if (max_price) where.price = { ...where.price, [Op.lte]: max_price };

    const order = sort === 'price_asc' ? [['price', 'ASC']] :
      sort === 'price_desc' ? [['price', 'DESC']] :
      sort === 'rating' ? [['rating', 'DESC']] :
      sort === 'newest' ? [['created_at', 'DESC']] : [['id', 'DESC']];

    const { rows: products, count } = await Product.findAndCountAll({ where, include: [Category], order, limit, offset });
    const categories = await Category.findAll({ where: { is_active: true } });
    res.render('pages/shop', {
      title: 'Boutique - MOLIGE', products, categories, count,
      page: parseInt(page), pages: Math.ceil(count / limit),
      query: req.query
    });
  } catch (err) {
    console.error(err);
    res.render('pages/shop', { title: 'Boutique', products: [], categories: [], count: 0, page: 1, pages: 1, query: {} });
  }
});

// GET /product/:slug
router.get('/product/:slug', async (req, res) => {
  try {
    const product = await Product.findOne({
      where: { slug: req.params.slug, is_active: true },
      include: [Category, { model: Review, include: [User], where: { is_approved: true }, required: false }]
    });
    if (!product) { req.flash('error', 'Produit introuvable.'); return res.redirect('/shop'); }
    const related = await Product.findAll({ where: { category_id: product.category_id, id: { [Op.ne]: product.id }, is_active: true }, limit: 4 });
    res.render('pages/product', { title: product.name + ' - MOLIGE', product, related });
  } catch (err) {
    console.error(err);
    res.redirect('/shop');
  }
});

// GET /about
router.get('/about', (req, res) => res.render('pages/about', { title: 'À propos - MOLIGE' }));

// GET /contact
router.get('/contact', (req, res) => res.render('pages/contact', { title: 'Contact - MOLIGE' }));

// POST /contact
router.post('/contact', async (req, res) => {
  try {
    const { ContactMessage } = require('../models');
    const { name, email, subject, message, order_number } = req.body;
    await ContactMessage.create({ name, email, subject, message, order_number, user_id: req.session.user?.id || null });
    req.flash('success', 'Votre message a été envoyé avec succès !');
    res.redirect('/contact');
  } catch (err) {
    req.flash('error', 'Erreur lors de l\'envoi du message.');
    res.redirect('/contact');
  }
});

// GET /checkout
router.get('/checkout', (req, res) => {
  if (!req.session.user) return res.redirect('/auth/login?redirect=/checkout');
  res.render('pages/checkout', { title: 'Commande - MOLIGE' });
});

// POST /checkout
router.post('/checkout', async (req, res) => {
  if (!req.session.user) return res.redirect('/auth/login');
  try {
    const { Order, OrderItem, Cart } = require('../models');
    const { v4: uuidv4 } = require('uuid');
    const { payment_method, address, notes } = req.body;
    const cartItems = await Cart.findAll({ where: { user_id: req.session.user.id }, include: [Product] });
    if (!cartItems.length) { req.flash('error', 'Votre panier est vide.'); return res.redirect('/cart'); }
    
    let total = 0;
    const items = cartItems.map(item => {
      const finalPrice = item.Product.price * (1 - (item.Product.discount || 0) / 100);
      total += finalPrice * item.quantity;
      return { product_id: item.product_id, product_name: item.Product.name, product_image: item.Product.image_url, quantity: item.quantity, unit_price: item.Product.price, discount: item.Product.discount || 0, total_price: finalPrice * item.quantity };
    });

    const order = await Order.create({
      order_number: 'MOL-' + Date.now(),
      user_id: req.session.user.id,
      status: 'pending',
      total_amount: total + 2000,
      shipping_amount: 2000,
      payment_method,
      shipping_address: address,
      notes
    });
    await OrderItem.bulkCreate(items.map(i => ({ ...i, order_id: order.id })));
    await Cart.destroy({ where: { user_id: req.session.user.id } });
    
    req.flash('success', `Commande ${order.order_number} passée avec succès !`);
    res.redirect('/account/orders');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Erreur lors de la commande.');
    res.redirect('/checkout');
  }
});

// GET /search
router.get('/search', async (req, res) => {
  const { q } = req.query;
  if (!q) return res.redirect('/shop');
  try {
    const products = await Product.findAll({
      where: { name: { [Op.like]: `%${q}%` }, is_active: true },
      include: [Category], limit: 20
    });
    res.render('pages/search', { title: `Recherche: ${q}`, products, q });
  } catch (err) {
    res.render('pages/search', { title: 'Recherche', products: [], q });
  }
});

module.exports = router;
