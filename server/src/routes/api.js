import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { rateLimit } from 'express-rate-limit';
import { Product } from '../models/Product.js';
import { Order, ORDER_STATUSES } from '../models/Order.js';
import { User } from '../models/User.js';
import { requireAdmin, signToken } from '../middleware/auth.js';
import { HttpError, wrap } from '../middleware/errors.js';
import { listProducts, getProductBySlug, listCategories } from '../services/productService.js';
import { CATEGORIES } from '../content/categories.js';
import { FAQ, ABOUT, SITE, shopPublicConfig } from '../content/site.js';
import { buildLegal } from '../content/legal.js';
import { notifyNewOrder } from '../services/notify.js';
import adminRouter from './admin.js';
import { config } from '../config.js';

const router = Router();

const orderLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });
// Seules les tentatives de connexion ÉCHOUÉES comptent: bloque le devinage de mot de passe sans gêner l'administrateur
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Trop de tentatives. Réessayez dans 15 minutes.' },
});
const trackLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false });

/* ------------------------------ Contenu ------------------------------ */
router.get('/content', (req, res) => res.json({ site: SITE, faq: FAQ, about: ABOUT, legal: buildLegal() }));
router.get('/config', (req, res) => res.json(shopPublicConfig()));
router.use('/admin', adminRouter);

/* ----------------------------- Catalogue ----------------------------- */
router.get('/categories', wrap(async (req, res) => res.json(await listCategories())));

router.get('/products', wrap(async (req, res) => res.json(await listProducts(req.query))));

router.get(
  '/products/:slug',
  wrap(async (req, res) => {
    const product = await getProductBySlug(req.params.slug);
    if (!product) throw new HttpError(404, 'Produit introuvable.');
    res.json(product);
  })
);

/* ------------------------- Administration produits ------------------------- */
const slugify = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

function cleanProductInput(body, { partial = false } = {}) {
  const allowed = ['name', 'slug', 'category', 'shortDescription', 'description', 'benefits', 'ingredients', 'usage', 'size', 'price', 'compareAtPrice', 'stock', 'images', 'featured', 'faq'];
  const data = {};
  for (const key of allowed) if (body[key] !== undefined) data[key] = body[key];
  if (data.category && !CATEGORIES.some((c) => c.slug === data.category)) {
    throw new HttpError(400, 'Catégorie inconnue.');
  }
  if (data.images !== undefined) {
    // seules les images du site (/images, /uploads) ou en https sont acceptées
    const ok = Array.isArray(data.images) && data.images.every((u) => typeof u === 'string' && /^(\/(images|uploads)\/[\w./-]+|https:\/\/\S+)$/.test(u));
    if (!ok) throw new HttpError(400, 'Adresse d’image invalide.');
  }
  if (!partial && !data.slug && data.name) data.slug = slugify(data.name);
  return data;
}

router.post(
  '/products',
  requireAdmin,
  wrap(async (req, res) => {
    const product = await Product.create(cleanProductInput(req.body));
    res.status(201).json(product);
  })
);

router.put(
  '/products/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const product = await Product.findByIdAndUpdate(req.params.id, cleanProductInput(req.body, { partial: true }), {
      new: true,
      runValidators: true,
    });
    if (!product) throw new HttpError(404, 'Produit introuvable.');
    res.json(product);
  })
);

router.delete(
  '/products/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) throw new HttpError(404, 'Produit introuvable.');
    res.status(204).end();
  })
);

/* ------------------------------- Commandes ------------------------------- */
const str = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// Numéro non devinable (le suivi public ne demande que ce numéro): partie aléatoire cryptographique
function generateOrderNumber() {
  const rand = randomBytes(5).toString('hex').toUpperCase();
  return `AR-${Date.now().toString(36).toUpperCase()}${rand}`;
}

// Réservation du stock de manière atomique, avec annulation en cas d'échec sur une ligne
async function reserveStock(lines) {
  const reserved = [];
  try {
    for (const line of lines) {
      const result = await Product.updateOne({ _id: line.product, stock: { $gte: line.quantity } }, { $inc: { stock: -line.quantity } });
      if (result.modifiedCount !== 1) throw new HttpError(409, `Stock insuffisant pour « ${line.name} ».`);
      reserved.push(line);
    }
  } catch (err) {
    await releaseStock(reserved);
    throw err;
  }
}
const releaseStock = (lines) => Promise.all(lines.map((l) => Product.updateOne({ _id: l.product }, { $inc: { stock: l.quantity } })));

router.post(
  '/orders',
  orderLimiter,
  wrap(async (req, res) => {
    const { items, customer = {}, note, acceptedTerms } = req.body || {};
    if (acceptedTerms !== true) throw new HttpError(400, 'Vous devez accepter les conditions générales de vente.');
    if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
      throw new HttpError(400, 'Votre panier est vide.');
    }
    const fullName = str(customer.fullName, 100);
    const phone = str(customer.phone, 20).replace(/[\s.-]/g, '');
    const email = str(customer.email, 120);
    const address = str(customer.address, 250);
    const city = str(customer.city, 80);
    if (!fullName || !address || !city) throw new HttpError(400, 'Veuillez remplir tous les champs obligatoires.');
    // Téléphones marocains: 06/07/05 xx xx xx xx ou +212 / 00212
    if (!/^(?:\+212|00212|0)[5-7]\d{8}$/.test(phone)) throw new HttpError(400, 'Numéro de téléphone marocain invalide.');
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError(400, 'Adresse e-mail invalide.');

    // Fusion des lignes identiques + quantités valides
    const wanted = new Map();
    for (const it of items) {
      const qty = parseInt(it.quantity, 10);
      if (!it.productId || !(qty >= 1 && qty <= 20)) throw new HttpError(400, 'Quantité invalide.');
      wanted.set(String(it.productId), (wanted.get(String(it.productId)) || 0) + qty);
    }

    // Les prix viennent TOUJOURS de la base de données, jamais du navigateur
    const products = await Product.find({ _id: { $in: [...wanted.keys()] } });
    if (products.length !== wanted.size) throw new HttpError(400, 'Un produit de votre panier n’existe plus.');

    const lines = products.map((p) => ({
      product: p._id,
      name: p.name,
      slug: p.slug,
      price: p.price,
      quantity: wanted.get(String(p._id)),
    }));

    await reserveStock(lines);

    const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
    const shipping = subtotal >= config.freeShippingThreshold ? 0 : config.shippingFee;

    let order;
    try {
      order = await Order.create({
        orderNumber: generateOrderNumber(),
        items: lines,
        customer: { fullName, phone, email, address, city },
        subtotal,
        shipping,
        total: subtotal + shipping,
        note: str(note, 500),
        acceptedTermsAt: new Date(),
      });
    } catch (err) {
      await releaseStock(lines);
      throw err;
    }

    // Prévient le vendeur (e-mail / Telegram) sans faire attendre le client
    notifyNewOrder(order).catch((err) => console.error('Notification:', err));

    res.status(201).json({ orderNumber: order.orderNumber, total: order.total, shipping: order.shipping });
  })
);

// Suivi public minimal (sans adresse ni téléphone)
router.get(
  '/orders/track/:orderNumber',
  trackLimiter,
  wrap(async (req, res) => {
    const order = await Order.findOne({ orderNumber: String(req.params.orderNumber).toUpperCase() }).lean();
    if (!order) throw new HttpError(404, 'Commande introuvable.');
    res.json({
      orderNumber: order.orderNumber,
      status: order.status,
      items: order.items.map(({ name, price, quantity }) => ({ name, price, quantity })),
      subtotal: order.subtotal,
      shipping: order.shipping,
      total: order.total,
      city: order.customer.city,
      createdAt: order.createdAt,
    });
  })
);

router.get(
  '/orders',
  requireAdmin,
  wrap(async (req, res) => {
    const filter = req.query.status ? { status: String(req.query.status) } : {};
    res.json(await Order.find(filter).sort({ createdAt: -1 }).limit(200).lean());
  })
);

router.patch(
  '/orders/:id/status',
  requireAdmin,
  wrap(async (req, res) => {
    const next = req.body?.status;
    if (!ORDER_STATUSES.includes(next)) throw new HttpError(400, 'Statut invalide.');
    const order = await Order.findById(req.params.id);
    if (!order) throw new HttpError(404, 'Commande introuvable.');
    const was = order.status;
    // Annuler une commande remet les produits en stock; la rouvrir les réserve de nouveau
    if (was !== 'annulee' && next === 'annulee') await releaseStock(order.items);
    if (was === 'annulee' && next !== 'annulee') await reserveStock(order.items);
    order.status = next;
    await order.save();
    res.json(order);
  })
);

/* ----------------------------- Authentification ----------------------------- */
router.post(
  '/auth/login',
  loginLimiter,
  wrap(async (req, res) => {
    const email = str(req.body?.email, 120).toLowerCase();
    const password = str(req.body?.password, 200);
    const user = await User.findOne({ email });
    if (!user || !(await user.checkPassword(password))) throw new HttpError(401, 'Identifiants incorrects.');
    res.json({ token: signToken(user), user: { email: user.email, role: user.role } });
  })
);

router.get('/auth/me', requireAdmin, (req, res) => res.json({ ok: true, role: req.user.role }));

export default router;
