import { Router } from 'express';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import { wrap } from '../middleware/errors.js';
import { resolvePage, sitemapEntries, llmsText, esc } from './pages.js';
import { shopPublicConfig, SITE } from '../content/site.js';

const router = Router();

// JSON placé dans une balise <script>: on neutralise "<" et les séparateurs de ligne Unicode
const safeJson = (obj) =>
  JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

/* ------------------------------ robots.txt ------------------------------ */
// Crawlers des moteurs de réponse / IA explicitement autorisés (GEO)
const AI_BOTS = [
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User',
  'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'Bingbot',
  'Amazonbot', 'DuckAssistBot', 'Meta-ExternalAgent', 'MistralAI-User',
];
const RULES = ['Allow: /', 'Disallow: /api/', 'Disallow: /admin', 'Disallow: /panier', 'Disallow: /commande', 'Disallow: /suivi'].join('\n');

router.get('/robots.txt', (req, res) => {
  const blocks = ['*', ...AI_BOTS].map((ua) => `User-agent: ${ua}\n${RULES}`);
  res.type('text/plain').send(`${blocks.join('\n\n')}\n\nSitemap: ${config.siteUrl}/sitemap.xml\n`);
});

/* ------------------------------ sitemap.xml ------------------------------ */
router.get(
  '/sitemap.xml',
  wrap(async (req, res) => {
    const entries = await sitemapEntries();
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (e) => `  <url><loc>${esc(config.siteUrl + e.loc)}</loc>${e.lastmod ? `<lastmod>${new Date(e.lastmod).toISOString()}</lastmod>` : ''}<priority>${e.priority}</priority></url>`
  )
  .join('\n')}
</urlset>`;
    res.type('application/xml').send(xml);
  })
);

/* ------------------------------- llms.txt -------------------------------- */
router.get(
  '/llms.txt',
  wrap(async (req, res) => {
    res.type('text/plain; charset=utf-8').send(await llmsText());
  })
);

/* --------------------- Pages HTML avec SEO injecté --------------------- */
let cachedTemplate = null;
async function getTemplate() {
  if (cachedTemplate && config.isProd) return cachedTemplate;
  const file = path.join(config.clientDist, 'index.html');
  if (!fsSync.existsSync(file)) return null;
  cachedTemplate = await fs.readFile(file, 'utf8');
  return cachedTemplate;
}

const hasOgDefault = () => fsSync.existsSync(path.join(config.clientDist, 'og-default.png'));

function headTags(page) {
  const tags = [
    `<title>${esc(page.title)}</title>`,
    `<meta name="description" content="${esc(page.description)}">`,
    `<meta name="robots" content="${esc(page.robots)}">`,
    page.canonical ? `<link rel="canonical" href="${esc(page.canonical)}">` : '',
    `<meta property="og:site_name" content="${esc(SITE.name)}">`,
    `<meta property="og:locale" content="fr_FR">`,
    `<meta property="og:type" content="${esc(page.ogType)}">`,
    `<meta property="og:title" content="${esc(page.title)}">`,
    `<meta property="og:description" content="${esc(page.description)}">`,
    page.canonical ? `<meta property="og:url" content="${esc(page.canonical)}">` : '',
    page.ogImage && (page.ogImage.endsWith('.png') ? hasOgDefault() : true) ? `<meta property="og:image" content="${esc(page.ogImage)}">` : '',
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(page.title)}">`,
    `<meta name="twitter:description" content="${esc(page.description)}">`,
    page.ogImage && (page.ogImage.endsWith('.png') ? hasOgDefault() : true) ? `<meta name="twitter:image" content="${esc(page.ogImage)}">` : '',
    ...page.jsonLd.map((ld) => `<script type="application/ld+json">${safeJson(ld)}</script>`),
    `<script type="application/json" id="__PRELOAD__">${safeJson({ '/api/config': shopPublicConfig(), ...page.preload })}</script>`,
  ];
  return tags.filter(Boolean).join('\n    ');
}

router.get(
  '/{*splat}',
  wrap(async (req, res) => {
    // /produits/ -> /produits (évite le contenu dupliqué)
    if (req.path.length > 1 && req.path.endsWith('/')) {
      const qs = req.url.slice(req.path.length);
      return res.redirect(301, req.path.replace(/\/+$/, '') + qs);
    }
    const template = await getTemplate();
    if (!template) {
      return res.status(503).type('text/plain').send('Client non construit. Lancez: npm run build');
    }
    const page = await resolvePage(req.path, req.query);
    const html = template
      .replace('<!--SEO_HEAD-->', () => headTags(page))
      .replace('<!--SEO_BODY-->', () => page.body);
    res.status(page.status).set('Cache-Control', 'no-cache').type('html').send(html);
  })
);

export default router;
