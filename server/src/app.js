import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { rateLimit } from 'express-rate-limit';
import mongoose from 'mongoose';
import { config } from './config.js';
import apiRouter from './routes/api.js';
import seoRouter from './seo/render.js';
import { Upload } from './models/Upload.js';
import { errorHandler, notFoundApi, wrap } from './middleware/errors.js';

// Politique de sécurité du contenu (CSP): seuls nos propres scripts s'exécutent.
// Le JSON-LD et les données préchargées sont des blocs de données (type="application/json"), pas des scripts.
// style-src autorise 'unsafe-inline' car React pose des attributs style; img-src autorise https pour les photos externes.
const csp = {
  useDefaults: false,
  directives: {
    'default-src': ["'self'"],
    'script-src': ["'self'"],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'https:'],
    'font-src': ["'self'", 'data:'],
    'connect-src': ["'self'"],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
    ...(config.isProd ? { 'upgrade-insecure-requests': [] } : {}),
  },
};

export function createApp() {
  const app = express();
  app.set('trust proxy', 1); // derrière le proxy de Render/Railway
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: csp,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' }, // les images doivent pouvoir être reprises (aperçus de partage, Google Images)
      strictTransportSecurity: { maxAge: 63072000, includeSubDomains: true },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    })
  );
  app.use((req, res, next) => {
    res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
    // L'API et l'administration ne doivent jamais apparaître dans un moteur de recherche
    if (req.path.startsWith('/api/') || req.path === '/admin' || req.path.startsWith('/admin/')) {
      res.set('X-Robots-Tag', 'noindex, nofollow');
    }
    next();
  });
  // La sonde de santé de l'hébergeur passe avant toute redirection
  app.get('/api/health', (req, res) => {
    const db = mongoose.connection.readyState === 1;
    res.json({ ok: true, db });
  });

  // En production: HTTPS obligatoire, et une seule adresse officielle (évite le contenu dupliqué entre
  // monsite.onrender.com et votre nom de domaine, et le www / sans www)
  if (config.isProd) {
    const canonicalHost = process.env.SITE_URL ? new URL(config.siteUrl).host : null;
    app.use((req, res, next) => {
      const wrongProto = req.protocol !== 'https' && config.siteUrl.startsWith('https://');
      const wrongHost = canonicalHost && req.headers.host && req.headers.host !== canonicalHost;
      if (wrongProto || wrongHost) return res.redirect(301, `${config.siteUrl}${req.originalUrl}`);
      next();
    });
  }

  app.use(compression());
  if (!config.isProd) app.use(cors());
  app.use(express.json({ limit: '100kb' }));
  if (process.env.NODE_ENV !== 'test') app.use(morgan(config.isProd ? 'combined' : 'dev'));

  // Filet de sécurité général contre les robots malveillants (les routes sensibles ont aussi leur propre limite plus stricte)
  app.use(
    '/api',
    rateLimit({ windowMs: 60 * 1000, limit: 240, standardHeaders: true, legacyHeaders: false, message: { error: 'Trop de requêtes. Réessayez dans une minute.' } })
  );
  app.use('/api', apiRouter, notFoundApi);

  // Images envoyées depuis l'administration (stockées dans MongoDB)
  app.get(
    '/uploads/:id',
    wrap(async (req, res) => {
      if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).end();
      const doc = await Upload.findById(req.params.id);
      if (!doc) return res.status(404).end();
      res.set({ 'Content-Type': doc.contentType, 'Cache-Control': 'public, max-age=31536000, immutable', 'Content-Disposition': 'inline' });
      res.send(doc.data);
    })
  );

  // Fichiers statiques du build React: les assets hachés de Vite sont cachés pour un an
  app.use(
    express.static(config.clientDist, {
      index: false,
      setHeaders(res, filePath) {
        if (filePath.includes('/assets/')) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        else res.setHeader('Cache-Control', 'public, max-age=86400');
      },
    })
  );

  // robots.txt, sitemap.xml, llms.txt et toutes les pages avec balises SEO injectées
  app.use(seoRouter);
  app.use(errorHandler);
  return app;
}
