const bcrypt = require('bcryptjs');
const { User, Category, Product, sequelize } = require('../models');

async function seedDatabase() {
  try {
    await sequelize.sync({ force: false });

    // Admin
    const adminExists = await User.findOne({ where: { email: process.env.ADMIN_EMAIL || 'admin@moligesarl.com' } });
    if (!adminExists) {
      const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin@2026!', 12);
      await User.create({
        username: process.env.ADMIN_NAME || 'Administrateur MOLIGE',
        email: process.env.ADMIN_EMAIL || 'admin@moligesarl.com',
        password: hash,
        role: 'admin'
      });
      console.log('✅ Compte admin créé');
    }

    // Catégories
    const catCount = await Category.count();
    if (catCount === 0) {
      await Category.bulkCreate([
        { name: 'Boulangerie & Pâtisserie', slug: 'boulangerie', icon: 'fa-bread-slice', description: 'Ingrédients pour boulangerie' },
        { name: 'Boissons & Sirops', slug: 'boissons', icon: 'fa-mug-hot', description: 'Sirops et boissons' },
        { name: 'Confitures', slug: 'confitures', icon: 'fa-jar', description: 'Confitures artisanales' },
        { name: 'Épices & Aromates', slug: 'epices', icon: 'fa-leaf', description: 'Épices et aromates' },
        { name: 'Levures & Améliorants', slug: 'levures', icon: 'fa-flask', description: 'Levures et améliorants' },
        { name: 'Sucres & Édulcorants', slug: 'sucres', icon: 'fa-cubes', description: 'Sucres divers' },
        { name: 'Colorants', slug: 'colorants', icon: 'fa-palette', description: 'Colorants alimentaires' },
        { name: 'Bio & Naturel', slug: 'bio', icon: 'fa-seedling', description: 'Produits bio' },
        { name: 'Promotions', slug: 'promotions', icon: 'fa-tags', description: 'Offres du moment' }
      ]);
      console.log('✅ Catégories créées');
    }

    // Produits
    const prodCount = await Product.count();
    if (prodCount === 0) {
      const categories = await Category.findAll();
      const catMap = {};
      categories.forEach(c => { catMap[c.slug] = c.id; });

      await Product.bulkCreate([
        { name: 'Améliorant Vital Plus', slug: 'ameliorant-vital-plus', description: 'Améliorant professionnel pour boulangerie, améliore la texture, la conservation et le moelleux du pain. Idéal pour toutes préparations boulangères.', price: 29.99, discount: 0, stock: 15, stock_critical: 5, type: 'featured', category_id: catMap['levures'], image_url: 'https://www.moligesarl.com/img/cake-feature/UP/1.png', rating: 4.8, reviews_count: 24, badge: 'Bestseller' },
        { name: 'Levure Chimique Pâtissière 450g', slug: 'levure-chimique-450g', description: 'Levure chimique de qualité supérieure pour pâtisseries légères et aérées. Format professionnel 450g.', price: 15.50, discount: 10, stock: 8, stock_critical: 3, type: 'featured', category_id: catMap['levures'], image_url: 'https://www.moligesarl.com/img/cake-feature/UB/1.png', rating: 4.9, reviews_count: 42, badge: 'Promo' },
        { name: 'Sirop de Menthe CANA', slug: 'sirop-menthe-cana', description: 'Sirop de menthe naturelle CANA, idéal pour boissons fraîches, cocktails et préparations culinaires.', price: 12.99, discount: 0, stock: 25, stock_critical: 5, type: 'bestseller', category_id: catMap['boissons'], image_url: 'https://www.moligesarl.com/img/cake-feature/UBS/2.jpg', rating: 4.7, reviews_count: 18 },
        { name: 'Sucre Vanillé Premium', slug: 'sucre-vanille-premium', description: 'Sucre vanillé artisanal à la vanille authentique de Madagascar. Parfum intense et naturel.', price: 8.90, discount: 0, stock: 30, stock_critical: 5, type: 'featured', category_id: catMap['sucres'], image_url: 'https://www.moligesarl.com/img/cake-feature/UB/4.png', rating: 4.6, reviews_count: 15 },
        { name: 'Levure Chimique 11g', slug: 'levure-chimique-11g', description: 'Levure chimique pâtissière en sachets individuels de 11g, dosage parfait pour vos recettes.', price: 7.50, discount: 0, stock: 20, stock_critical: 5, type: 'featured', category_id: catMap['levures'], image_url: 'https://www.moligesarl.com/img/cake-feature/UB/2.png', rating: 4.5, reviews_count: 12 },
        { name: 'Sucre Glace Extra Fin', slug: 'sucre-glace', description: 'Sucre glace extra fin pour sublimer vos desserts, glaçages et décorations. Texture ultra fine.', price: 18.99, discount: 15, stock: 12, stock_critical: 3, type: 'deal', category_id: catMap['sucres'], image_url: 'https://www.moligesarl.com/img/cake-feature/UB/3.png', rating: 4.9, reviews_count: 35, badge: '-15%' },
        { name: 'Sirop Grenadine CANA', slug: 'sirop-grenadine-cana', description: 'Sirop de grenadine naturelle CANA, couleur rubis intense et goût authentique de grenade.', price: 22.00, discount: 0, stock: 40, stock_critical: 10, type: 'bestseller', category_id: catMap['boissons'], image_url: 'https://www.moligesarl.com/img/cake-feature/UBS/3.jpg', rating: 4.8, reviews_count: 56 },
        { name: 'Sirop Citron CANA', slug: 'sirop-citron-cana', description: 'Sirop de citron naturel CANA, saveur acidulée et fraîche, idéal pour boissons et cocktails.', price: 5.99, discount: 0, stock: 50, stock_critical: 10, type: 'bestseller', category_id: catMap['boissons'], image_url: 'https://www.moligesarl.com/img/cake-feature/UBS/4.jpg', rating: 4.7, reviews_count: 28 },
        { name: 'Liqueur Ananas & Café', slug: 'liqueur-ananas-cafe', description: 'Association unique et raffinée de l\'ananas tropical et du café arabica. Une liqueur de caractère.', price: 14.50, discount: 5, stock: 18, stock_critical: 5, type: 'bestseller', category_id: catMap['boissons'], image_url: 'https://www.moligesarl.com/img/cake-feature/UBS/5.png', rating: 4.9, reviews_count: 42, badge: '-5%' },
        { name: 'Confiture d\'Ananas', slug: 'confiture-ananas', description: 'Confiture artisanale d\'ananas, parfaite pour le petit-déjeuner ou pour rehausser vos recettes sucrées. Préparée avec des ananas locaux.', price: 24.99, discount: 0, stock: 22, stock_critical: 5, type: 'bestseller', category_id: catMap['confitures'], image_url: 'https://www.moligesarl.com/img/cake-feature/UC/1.png', rating: 5.0, reviews_count: 48 },
        { name: 'Confiture de Papaye', slug: 'confiture-papaye', description: 'Confiture artisanale à la papaye, goût exotique authentique. Idéale au petit-déjeuner.', price: 32.00, discount: 10, stock: 15, stock_critical: 5, type: 'deal', category_id: catMap['confitures'], image_url: 'https://www.moligesarl.com/img/cake-feature/UC/1.png', rating: 4.6, reviews_count: 19, badge: '-10%' },
        { name: 'Confiture de Mangue', slug: 'confiture-mangue', description: 'Confiture artisanale à la mangue, saveur tropicale intense. Mangues sélectionnées à maturité optimale.', price: 28.50, discount: 0, stock: 12, stock_critical: 5, type: 'deal', category_id: catMap['confitures'], image_url: 'https://www.moligesarl.com/img/cake-feature/UC/1.png', rating: 4.8, reviews_count: 31 }
      ]);
      console.log('✅ Produits de démonstration créés');
    }
  } catch (error) {
    console.error('⚠️ Erreur seed (tables peut-être déjà existantes):', error.message);
  }
}

module.exports = { seedDatabase };
