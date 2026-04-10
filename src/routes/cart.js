const express = require('express');
const router = express.Router();
const { Cart, Product } = require('../models');
const { requireAuth } = require('../middleware/auth');

router.get('/', requireAuth, async (req, res) => {
  try {
    const items = await Cart.findAll({ where: { user_id: req.session.user.id }, include: [Product] });
    const total = items.reduce((s, i) => {
      if (!i.Product) return s;
      return s + (i.Product.price * (1 - (i.Product.discount || 0) / 100)) * i.quantity;
    }, 0);
    res.render('pages/cart', { title: 'Mon Panier - MOLIGE', items, total });
  } catch (err) {
    console.error(err);
    res.render('pages/cart', { title: 'Mon Panier', items: [], total: 0 });
  }
});

router.post('/add', async (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ success: false, message: 'Non connecté', redirect: '/auth/login' });
  }
  try {
    const { product_id, quantity = 1 } = req.body;
    const product = await Product.findByPk(product_id);
    if (!product || product.stock <= 0) {
      return res.json({ success: false, message: 'Produit indisponible' });
    }
    const existing = await Cart.findOne({ where: { user_id: req.session.user.id, product_id } });
    const newQty = (existing?.quantity || 0) + parseInt(quantity);
    if (newQty > product.stock) {
      return res.json({ success: false, message: 'Stock insuffisant' });
    }
    if (existing) await existing.update({ quantity: newQty });
    else await Cart.create({ user_id: req.session.user.id, product_id, quantity: parseInt(quantity) });
    const count = await Cart.sum('quantity', { where: { user_id: req.session.user.id } }) || 0;
    res.json({ success: true, message: 'Ajouté au panier !', count });
  } catch (err) {
    console.error(err);
    res.json({ success: false, message: 'Erreur serveur' });
  }
});

router.post('/update', requireAuth, async (req, res) => {
  try {
    const { item_id, quantity } = req.body;
    if (parseInt(quantity) <= 0) {
      await Cart.destroy({ where: { id: item_id, user_id: req.session.user.id } });
    } else {
      await Cart.update({ quantity: parseInt(quantity) }, { where: { id: item_id, user_id: req.session.user.id } });
    }
    res.json({ success: true });
  } catch (err) {
    res.json({ success: false });
  }
});

router.post('/remove', requireAuth, async (req, res) => {
  try {
    await Cart.destroy({ where: { id: req.body.item_id, user_id: req.session.user.id } });
    res.json({ success: true });
  } catch {
    res.json({ success: false });
  }
});

router.post('/clear', requireAuth, async (req, res) => {
  await Cart.destroy({ where: { user_id: req.session.user.id } });
  res.json({ success: true });
});

module.exports = router;
