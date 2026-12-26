import fs from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import { connectDb } from '../db.js';
import { ROOT_DIR } from '../config.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';

// Usage: npm run backup
// Exporte les commandes et les produits en JSON dans le dossier backups/ (ignoré par Git).
// L'offre gratuite de MongoDB Atlas n'a pas de sauvegarde automatique: lancez ceci régulièrement.
// Les mots de passe administrateur ne sont jamais exportés. Le fichier contient des données clients: gardez-le privé.
await connectDb();
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const dir = path.join(ROOT_DIR, 'backups');
await fs.mkdir(dir, { recursive: true });
const [orders, products] = await Promise.all([Order.find().lean(), Product.find().lean()]);
const file = path.join(dir, `sauvegarde-${stamp}.json`);
await fs.writeFile(file, JSON.stringify({ exportedAt: new Date().toISOString(), orders, products }, null, 2));
console.log(`${orders.length} commandes et ${products.length} produits exportés: ${file}`);
await mongoose.disconnect();
