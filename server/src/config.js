import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '../..');

// Charge le fichier .env à la racine du projet (voir .env.example)
dotenv.config({ path: path.join(ROOT_DIR, '.env'), quiet: true });

const env = process.env;
const isProd = env.NODE_ENV === 'production';
const port = Number(env.PORT) || 5000;
const num = (value, fallback) => (value !== undefined && value !== '' && !Number.isNaN(Number(value)) ? Number(value) : fallback);

if (isProd && !env.JWT_SECRET) throw new Error('JWT_SECRET est obligatoire en production.');
if (isProd && !env.MONGODB_URI) throw new Error('MONGODB_URI est obligatoire en production.');
if (isProd && env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET est trop court: utilisez au moins 32 caractères aléatoires (sur Render, le Blueprint en génère un).');
}
if (isProd && env.SITE_URL && !/^https:\/\//.test(env.SITE_URL)) {
  throw new Error('SITE_URL doit commencer par https:// en production.');
}

export const DEFAULT_ADMIN_PASSWORD = 'ChangeMoi123!';

export const config = {
  isProd,
  port,
  mongoUri: env.MONGODB_URI || 'mongodb://127.0.0.1:27017/argania',
  jwtSecret: env.JWT_SECRET || 'dev-secret-a-changer',
  // URL publique du site: liens canoniques, sitemap, JSON-LD. Sur Render, RENDER_EXTERNAL_URL est fournie automatiquement.
  siteUrl: (env.SITE_URL || env.RENDER_EXTERNAL_URL || `http://localhost:${port}`).replace(/\/+$/, ''),
  adminEmail: (env.ADMIN_EMAIL || 'admin@argania.ma').toLowerCase(),
  adminPassword: env.ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD,
  autoSeed: env.AUTO_SEED !== 'false',
  siteName: 'Argania Maroc',
  currency: 'MAD',
  freeShippingThreshold: num(env.FREE_SHIPPING_FROM, 300),
  shippingFee: num(env.SHIPPING_FEE, 30),
  clientDist: path.join(ROOT_DIR, 'client', 'dist'),

  // Identité légale de l'entreprise: affichée dans les mentions légales, les CGV et la politique de confidentialité
  business: {
    name: env.BUSINESS_NAME || 'Argania Maroc',
    legalForm: env.BUSINESS_LEGAL_FORM || '',
    owner: env.BUSINESS_OWNER || '',
    ice: env.BUSINESS_ICE || '',
    taxId: env.BUSINESS_IF || '',
    registration: env.BUSINESS_RC || '',
    address: env.BUSINESS_ADDRESS || '',
    city: env.BUSINESS_CITY || 'Essaouira',
    email: env.BUSINESS_EMAIL || '',
    phone: env.BUSINESS_PHONE || '',
    whatsapp: (env.BUSINESS_WHATSAPP || '').replace(/\D/g, ''), // ex: 212612345678
    cndp: env.BUSINESS_CNDP || '',
    hosting: env.BUSINESS_HOSTING || 'Render (render.com) et MongoDB Atlas (mongodb.com)',
  },

  // Notifications de nouvelles commandes (toutes facultatives)
  notify: {
    ownerEmail: env.NOTIFY_EMAIL || '',
    smtpHost: env.SMTP_HOST || '',
    smtpPort: num(env.SMTP_PORT, 587),
    smtpUser: env.SMTP_USER || '',
    smtpPass: env.SMTP_PASS || '',
    smtpFrom: env.SMTP_FROM || '',
    telegramToken: env.TELEGRAM_BOT_TOKEN || '',
    telegramChatId: env.TELEGRAM_CHAT_ID || '',
  },
};
