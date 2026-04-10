const express = require('express');
const router = express.Router();
const { Product, Category, Newsletter } = require('../models');
const { Op } = require('sequelize');

router.get('/products/search', async (req, res) => {
  try {
    const { q } = req.query;
    const products = await Product.findAll({ where: { name: { [Op.like]: `%${q}%` }, is_active: true }, limit: 8, attributes: ['id', 'name', 'price', 'image_url', 'slug'] });
    res.json({ success: true, products });
  } catch { res.json({ success: false, products: [] }); }
});

router.post('/newsletter', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !email.includes('@')) return res.json({ success: false, message: 'Email invalide' });
    const exists = await Newsletter.findOne({ where: { email } });
    if (exists) return res.json({ success: false, message: 'Email déjà inscrit' });
    await Newsletter.create({ email });
    res.json({ success: true, message: 'Inscrit avec succès !' });
  } catch { res.json({ success: false, message: 'Erreur serveur' }); }
});

router.get('/cart/count', async (req, res) => {
  if (!req.session.user) return res.json({ count: 0 });
  const { Cart } = require('../models');
  const count = await Cart.sum('quantity', { where: { user_id: req.session.user.id } }) || 0;
  res.json({ count });
});

router.get('/categories', async (req, res) => {
  const categories = await Category.findAll({ where: { is_active: true } });
  res.json({ success: true, categories });
});

module.exports = router;
