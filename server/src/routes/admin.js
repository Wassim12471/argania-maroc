import { Router } from 'express';
import express from 'express';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { User } from '../models/User.js';
import { Upload } from '../models/Upload.js';
import { requireAdmin } from '../middleware/auth.js';
import { HttpError, wrap } from '../middleware/errors.js';
import { channels, sendTestNotification } from '../services/notify.js';
import { healthWarnings } from '../services/health.js';
import { config } from '../config.js';

const router = Router();
router.use(requireAdmin);

router.get(
  '/status',
  wrap(async (req, res) => {
    res.json({ siteUrl: config.siteUrl, channels: channels(), warnings: await healthWarnings() });
  })
);

router.get(
  '/stats',
  wrap(async (req, res) => {
    const [newOrders, totalOrders, lowStock] = await Promise.all([
      Order.countDocuments({ status: 'nouvelle' }),
      Order.countDocuments({}),
      Product.find({ stock: { $lte: 5 } }).select('name stock').sort({ stock: 1 }).limit(10).lean(),
    ]);
    res.json({ newOrders, totalOrders, lowStock });
  })
);

router.get(
  '/products/:id',
  wrap(async (req, res) => {
    const product = await Product.findById(req.params.id).lean();
    if (!product) throw new HttpError(404, 'Produit introuvable.');
    res.json(product);
  })
);

/* ------------------------------ Images ------------------------------ */
// On ne se fie pas à l'en-tête Content-Type: on lit les premiers octets du fichier.
// (Le SVG est refusé volontairement: il peut contenir du JavaScript.)
function sniffImage(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.length > 12 && buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  return null;
}

router.post(
  '/upload',
  express.raw({ type: () => true, limit: '2mb' }),
  wrap(async (req, res) => {
    const buf = req.body;
    if (!Buffer.isBuffer(buf) || buf.length === 0) throw new HttpError(400, 'Aucun fichier reçu.');
    const contentType = sniffImage(buf);
    if (!contentType) throw new HttpError(400, 'Format non accepté: utilisez une image JPG, PNG ou WebP.');
    const doc = await Upload.create({ data: buf, contentType, size: buf.length });
    res.status(201).json({ url: `/uploads/${doc._id}` });
  })
);

/* ------------------------- Compte et notifications ------------------------- */
router.post(
  '/password',
  wrap(async (req, res) => {
    const current = String(req.body?.current || '');
    const next = String(req.body?.next || '');
    if (next.length < 10 || /^\d+$/.test(next) || new Set(next).size < 5) {
      throw new HttpError(400, 'Mot de passe trop faible: 10 caractères minimum, pas uniquement des chiffres, avec des caractères variés.');
    }
    const user = await User.findById(req.user.sub);
    if (!user || !(await user.checkPassword(current))) throw new HttpError(401, 'Mot de passe actuel incorrect.');
    user.passwordHash = await User.hashPassword(next);
    await user.save();
    res.json({ ok: true });
  })
);

router.post('/notifications/test', wrap(async (req, res) => res.json(await sendTestNotification())));

export default router;
