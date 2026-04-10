const { Sequelize, DataTypes } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME || 'molige',
  process.env.DB_USER || 'root',
  process.env.DB_PASS || '',
  {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 3306,
    dialect: 'mysql',
    logging: false,
    pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
    define: { timestamps: true, underscored: true, createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

// ===================== USER =====================
const User = sequelize.define('User', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  username: { type: DataTypes.STRING(100), allowNull: false },
  email: { type: DataTypes.STRING(255), allowNull: false, unique: true },
  password: { type: DataTypes.STRING(255), allowNull: false },
  role: { type: DataTypes.ENUM('user', 'admin'), defaultValue: 'user' },
  bio: { type: DataTypes.TEXT },
  avatar: { type: DataTypes.STRING(255) },
  phone: { type: DataTypes.STRING(30) },
  address: { type: DataTypes.TEXT },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  last_login: { type: DataTypes.DATE }
}, { tableName: 'users' });

// ===================== CATEGORY =====================
const Category = sequelize.define('Category', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(255), allowNull: false },
  slug: { type: DataTypes.STRING(255) },
  icon: { type: DataTypes.STRING(50), defaultValue: 'fa-box' },
  description: { type: DataTypes.TEXT },
  image_url: { type: DataTypes.STRING(500) },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true }
}, { tableName: 'categories' });

// ===================== PRODUCT =====================
const Product = sequelize.define('Product', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(255), allowNull: false },
  slug: { type: DataTypes.STRING(255) },
  description: { type: DataTypes.TEXT },
  price: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  discount: { type: DataTypes.INTEGER, defaultValue: 0 },
  rating: { type: DataTypes.DECIMAL(3, 2), defaultValue: 0 },
  reviews_count: { type: DataTypes.INTEGER, defaultValue: 0 },
  badge: { type: DataTypes.STRING(100) },
  type: {
    type: DataTypes.ENUM('featured', 'bestseller', 'deal', 'all'),
    defaultValue: 'all'
  },
  category_id: { type: DataTypes.INTEGER },
  image_url: { type: DataTypes.STRING(500) },
  stock: { type: DataTypes.INTEGER, defaultValue: 10 },
  stock_critical: { type: DataTypes.INTEGER, defaultValue: 5 },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  weight: { type: DataTypes.STRING(50) },
  sku: { type: DataTypes.STRING(100) }
}, { tableName: 'products' });

// ===================== ORDER =====================
const Order = sequelize.define('Order', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  order_number: { type: DataTypes.STRING(50), unique: true },
  user_id: { type: DataTypes.INTEGER },
  status: {
    type: DataTypes.ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'),
    defaultValue: 'pending'
  },
  total_amount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  shipping_amount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  discount_amount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  payment_method: { type: DataTypes.STRING(50) },
  payment_status: {
    type: DataTypes.ENUM('pending', 'paid', 'failed', 'refunded'),
    defaultValue: 'pending'
  },
  shipping_address: { type: DataTypes.TEXT },
  notes: { type: DataTypes.TEXT },
  delivered_at: { type: DataTypes.DATE }
}, { tableName: 'orders' });

// ===================== ORDER ITEM =====================
const OrderItem = sequelize.define('OrderItem', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  order_id: { type: DataTypes.INTEGER },
  product_id: { type: DataTypes.INTEGER },
  product_name: { type: DataTypes.STRING(255) },
  product_image: { type: DataTypes.STRING(500) },
  quantity: { type: DataTypes.INTEGER, defaultValue: 1 },
  unit_price: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  discount: { type: DataTypes.INTEGER, defaultValue: 0 },
  total_price: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 }
}, { tableName: 'order_items' });

// ===================== CART =====================
const Cart = sequelize.define('Cart', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  product_id: { type: DataTypes.INTEGER, allowNull: false },
  quantity: { type: DataTypes.INTEGER, defaultValue: 1 }
}, { tableName: 'cart' });

// ===================== WISHLIST =====================
const Wishlist = sequelize.define('Wishlist', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  product_id: { type: DataTypes.INTEGER, allowNull: false }
}, { tableName: 'wishlist' });

// ===================== REVIEW =====================
const Review = sequelize.define('Review', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  product_id: { type: DataTypes.INTEGER },
  user_id: { type: DataTypes.INTEGER },
  rating: { type: DataTypes.INTEGER, defaultValue: 5 },
  title: { type: DataTypes.STRING(200) },
  content: { type: DataTypes.TEXT },
  is_approved: { type: DataTypes.BOOLEAN, defaultValue: false }
}, { tableName: 'reviews' });

// ===================== CONTACT MESSAGE =====================
const ContactMessage = sequelize.define('ContactMessage', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.INTEGER },
  name: { type: DataTypes.STRING(100), allowNull: false },
  email: { type: DataTypes.STRING(100), allowNull: false },
  subject: { type: DataTypes.STRING(200), allowNull: false },
  message: { type: DataTypes.TEXT, allowNull: false },
  order_number: { type: DataTypes.STRING(50) },
  status: { type: DataTypes.ENUM('new', 'read', 'replied'), defaultValue: 'new' }
}, { tableName: 'contact_messages' });

// ===================== NEWSLETTER =====================
const Newsletter = sequelize.define('Newsletter', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  email: { type: DataTypes.STRING(255), unique: true, allowNull: false },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true }
}, { tableName: 'newsletter' });

// ===================== ASSOCIATIONS =====================
User.hasMany(Order, { foreignKey: 'user_id' });
Order.belongsTo(User, { foreignKey: 'user_id' });

Order.hasMany(OrderItem, { foreignKey: 'order_id', as: 'items' });
OrderItem.belongsTo(Order, { foreignKey: 'order_id' });
OrderItem.belongsTo(Product, { foreignKey: 'product_id' });

User.hasMany(Cart, { foreignKey: 'user_id' });
Cart.belongsTo(User, { foreignKey: 'user_id' });
Cart.belongsTo(Product, { foreignKey: 'product_id' });

User.hasMany(Wishlist, { foreignKey: 'user_id' });
Wishlist.belongsTo(User, { foreignKey: 'user_id' });
Wishlist.belongsTo(Product, { foreignKey: 'product_id' });

Product.belongsTo(Category, { foreignKey: 'category_id' });
Category.hasMany(Product, { foreignKey: 'category_id' });

Product.hasMany(Review, { foreignKey: 'product_id' });
Review.belongsTo(Product, { foreignKey: 'product_id' });
Review.belongsTo(User, { foreignKey: 'user_id' });

module.exports = {
  sequelize,
  User, Category, Product,
  Order, OrderItem,
  Cart, Wishlist,
  Review, ContactMessage, Newsletter
};
