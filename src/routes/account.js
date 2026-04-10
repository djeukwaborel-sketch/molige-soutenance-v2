const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { User, Order, OrderItem, Wishlist, Product, Review } = require('../models');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

router.get('/', async (req, res) => {
  try {
    const [orders, wishlist] = await Promise.all([
      Order.findAll({ where: { user_id: req.session.user.id }, order: [['created_at', 'DESC']], limit: 5 }),
      Wishlist.findAll({ where: { user_id: req.session.user.id }, include: [Product], limit: 4 })
    ]);
    res.render('pages/account', { title: 'Mon Compte', orders, wishlist });
  } catch (err) {
    console.error(err);
    res.render('pages/account', { title: 'Mon Compte', orders: [], wishlist: [] });
  }
});

router.get('/orders', async (req, res) => {
  try {
    const orders = await Order.findAll({
      where: { user_id: req.session.user.id },
      order: [['created_at', 'DESC']],
      include: [{ model: OrderItem, as: 'items' }]
    });
    res.render('pages/orders', { title: 'Mes Commandes', orders });
  } catch (err) {
    res.render('pages/orders', { title: 'Mes Commandes', orders: [] });
  }
});

router.get('/wishlist', async (req, res) => {
  try {
    const wishlist = await Wishlist.findAll({
      where: { user_id: req.session.user.id },
      include: [Product]
    });
    res.render('pages/wishlist', { title: 'Ma Liste de Souhaits', wishlist });
  } catch (err) {
    res.render('pages/wishlist', { title: 'Favoris', wishlist: [] });
  }
});

router.post('/wishlist/toggle', async (req, res) => {
  try {
    const { product_id } = req.body;
    const exists = await Wishlist.findOne({ where: { user_id: req.session.user.id, product_id } });
    if (exists) {
      await exists.destroy();
      res.json({ success: true, action: 'removed' });
    } else {
      await Wishlist.create({ user_id: req.session.user.id, product_id });
      res.json({ success: true, action: 'added' });
    }
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
});

router.post('/profile', async (req, res) => {
  try {
    const { username, phone, address, bio } = req.body;
    await User.update({ username, phone, address, bio }, { where: { id: req.session.user.id } });
    req.session.user.username = username;
    req.flash('success', 'Profil mis à jour avec succès.');
    res.redirect('/account');
  } catch (err) {
    req.flash('error', 'Erreur lors de la mise à jour.');
    res.redirect('/account');
  }
});

router.post('/password', async (req, res) => {
  try {
    const { current_password, new_password, confirm_password } = req.body;
    if (new_password !== confirm_password) {
      req.flash('error', 'Les mots de passe ne correspondent pas.');
      return res.redirect('/account');
    }
    if (new_password.length < 6) {
      req.flash('error', 'Le mot de passe doit contenir au moins 6 caractères.');
      return res.redirect('/account');
    }
    const user = await User.findByPk(req.session.user.id);
    if (!(await bcrypt.compare(current_password, user.password))) {
      req.flash('error', 'Mot de passe actuel incorrect.');
      return res.redirect('/account');
    }
    await user.update({ password: await bcrypt.hash(new_password, 12) });
    req.flash('success', 'Mot de passe modifié avec succès.');
    res.redirect('/account');
  } catch (err) {
    req.flash('error', 'Erreur lors du changement de mot de passe.');
    res.redirect('/account');
  }
});

router.post('/review', async (req, res) => {
  try {
    const { product_id, rating, title, content, product_slug } = req.body;
    await Review.create({
      product_id, user_id: req.session.user.id,
      rating: parseInt(rating), title, content, is_approved: false
    });
    req.flash('success', 'Avis soumis, en attente de validation.');
    res.redirect('/product/' + (product_slug || ''));
  } catch (err) {
    console.error(err);
    res.redirect('back');
  }
});

module.exports = router;
