import { Product } from '../models/Product.js';
import { CATEGORIES } from '../content/categories.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SORTS = {
  nouveautes: { createdAt: -1 },
  'prix-asc': { price: 1, name: 1 },
  'prix-desc': { price: -1, name: 1 },
  nom: { name: 1 },
};

// Liste paginée avec filtres: utilisée par l'API ET par le rendu SEO côté serveur
export async function listProducts({ category, q, featured, sort, page = 1, limit = 12 } = {}) {
  const filter = {};
  if (category) filter.category = String(category);
  if (featured === 'true' || featured === true) filter.featured = true;
  if (q) {
    const rx = new RegExp(escapeRegex(String(q).slice(0, 60)), 'i');
    filter.$or = [{ name: rx }, { shortDescription: rx }, { description: rx }];
  }
  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 12, 1), 48);
  const safePage = Math.max(parseInt(page, 10) || 1, 1);
  const order = SORTS[sort] || SORTS.nouveautes;

  const [items, total] = await Promise.all([
    Product.find(filter)
      .sort(order)
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean(),
    Product.countDocuments(filter),
  ]);
  return { items, total, page: safePage, pages: Math.max(Math.ceil(total / safeLimit), 1) };
}

// Tout le catalogue (sitemap, llms.txt, pages catégorie): sans la limite de 48 de listProducts
export const listAllProducts = (filter = {}) => Product.find(filter).sort({ createdAt: -1 }).limit(5000).lean();

export const getProductBySlug = (slug) => Product.findOne({ slug: String(slug).toLowerCase() }).lean();

export async function listCategories() {
  const counts = await Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]);
  const byCat = Object.fromEntries(counts.map((c) => [c._id, c.count]));
  return CATEGORIES.map((c) => ({ ...c, count: byCat[c.slug] || 0 }));
}
