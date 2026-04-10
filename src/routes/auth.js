const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const { User } = require('../models');
const { redirectIfAuth } = require('../middleware/auth');

// GET /auth/login
router.get('/login', redirectIfAuth, (req, res) => {
  res.render('auth/login', { title: 'Connexion', redirect: req.query.redirect || '/' });
});

// POST /auth/login
router.post('/login', [
  body('email').isEmail().normalizeEmail().withMessage('Email invalide'),
  body('password').notEmpty().withMessage('Mot de passe requis')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', errors.array()[0].msg);
    return res.redirect('/auth/login');
  }
  try {
    const { email, password, redirect } = req.body;
    const user = await User.findOne({ where: { email, is_active: true } });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      req.flash('error', 'Email ou mot de passe incorrect.');
      return res.redirect('/auth/login');
    }
    await user.update({ last_login: new Date() });
    req.session.user = { id: user.id, username: user.username, email: user.email, role: user.role, avatar: user.avatar };
    req.flash('success', `Bienvenue, ${user.username} !`);
    if (user.role === 'admin') return res.redirect('/admin');
    res.redirect(redirect && redirect.startsWith('/') ? redirect : '/');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Erreur lors de la connexion.');
    res.redirect('/auth/login');
  }
});

// GET /auth/register
router.get('/register', redirectIfAuth, (req, res) => {
  res.render('auth/register', { title: "Créer un compte" });
});

// POST /auth/register
router.post('/register', [
  body('username').trim().isLength({ min: 2, max: 50 }).withMessage('Nom requis (2-50 caractères)'),
  body('email').isEmail().normalizeEmail().withMessage('Email invalide'),
  body('password').isLength({ min: 6 }).withMessage('Mot de passe minimum 6 caractères'),
  body('confirm_password').custom((val, { req }) => {
    if (val !== req.body.password) throw new Error('Les mots de passe ne correspondent pas');
    return true;
  })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', errors.array()[0].msg);
    return res.redirect('/auth/register');
  }
  try {
    const { username, email, password } = req.body;
    const exists = await User.findOne({ where: { email } });
    if (exists) {
      req.flash('error', 'Cet email est déjà utilisé.');
      return res.redirect('/auth/register');
    }
    const hash = await bcrypt.hash(password, 12);
    const user = await User.create({ username, email, password: hash, role: 'user' });
    req.session.user = { id: user.id, username: user.username, email: user.email, role: user.role };
    req.flash('success', `Compte créé avec succès ! Bienvenue, ${username} !`);
    res.redirect('/');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Erreur lors de la création du compte.');
    res.redirect('/auth/register');
  }
});

// GET /auth/logout
router.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

module.exports = router;
