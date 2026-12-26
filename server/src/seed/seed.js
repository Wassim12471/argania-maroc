import mongoose from 'mongoose';
import { config, DEFAULT_ADMIN_PASSWORD } from '../config.js';
import { connectDb } from '../db.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { PRODUCTS } from './products.js';

// Usage: npm run seed   (supprime et recrée les produits de démonstration)
export async function seed() {
  await Product.deleteMany({});
  await Product.insertMany(PRODUCTS);
  console.log(`${PRODUCTS.length} produits insérés`);
}

// Crée le compte administrateur au démarrage s'il n'existe pas encore
export async function ensureAdmin() {
  const existing = await User.findOne({ email: config.adminEmail });
  if (existing) return;
  const pw = config.adminPassword;
  const weak = pw === DEFAULT_ADMIN_PASSWORD || pw.length < 10 || /^\d+$/.test(pw) || new Set(pw).size < 5;
  if (config.isProd && weak) {
    throw new Error('En production, définissez ADMIN_PASSWORD: 10 caractères minimum, pas uniquement des chiffres, différent du mot de passe par défaut.');
  }
  await User.create({ email: config.adminEmail, passwordHash: await User.hashPassword(config.adminPassword) });
  console.log(`Compte administrateur créé: ${config.adminEmail}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await connectDb();
  await seed();
  await ensureAdmin();
  await mongoose.disconnect();
}
