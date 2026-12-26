import mongoose from 'mongoose';
import { config } from './config.js';
import { connectDb } from './db.js';
import { createApp } from './app.js';
import { Product } from './models/Product.js';
import { seed, ensureAdmin } from './seed/seed.js';
import { healthWarnings } from './services/health.js';
import { channels } from './services/notify.js';

await connectDb();
await ensureAdmin();

// Premier démarrage (ex.: nouvelle base MongoDB Atlas): on remplit le catalogue de démonstration.
// Mettez AUTO_SEED=false pour désactiver, une fois vos vrais produits ajoutés dans l'administration.
if (config.autoSeed && (await Product.estimatedDocumentCount()) === 0) {
  console.log('Base vide: insertion du catalogue de démonstration…');
  await seed();
}

const server = createApp().listen(config.port, async () => {
  console.log(`${config.business.name}: ${config.siteUrl} (port ${config.port})`);
  const ch = channels();
  console.log(`Notifications: e-mail vendeur ${ch.ownerEmail ? 'oui' : 'non'}, e-mail client ${ch.customerEmail ? 'oui' : 'non'}, Telegram ${ch.telegram ? 'oui' : 'non'}`);
  for (const w of await healthWarnings()) console.warn(`À FAIRE: ${w}`);
});

// Arrêt propre (redéploiement Render): on finit les requêtes en cours puis on ferme la base
function shutdown(signal) {
  console.log(`${signal} reçu: arrêt en cours…`);
  server.close(async () => {
    await mongoose.disconnect().catch(() => {});
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (err) => console.error('Promesse rejetée non gérée:', err));
