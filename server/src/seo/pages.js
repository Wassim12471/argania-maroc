// Génère, pour chaque URL du site, les informations SEO/GEO:
// titre, description, balise canonique, JSON-LD (données structurées) et un
// contenu HTML lisible SANS JavaScript (crawlers de moteurs de recherche et d'IA).
import { config } from '../config.js';
import { CATEGORIES, categoryBySlug } from '../content/categories.js';
import { SITE, FAQ, ABOUT } from '../content/site.js';
import { buildLegal, LEGAL_KEYS } from '../content/legal.js';
import { listProducts, listAllProducts, getProductBySlug, listCategories } from '../services/productService.js';

export const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const abs = (p) => (/^https?:\/\//.test(p) ? p : `${config.siteUrl}${p}`);
const trim = (s, n = 155) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…`);
const price = (n) => `${n.toLocaleString('fr-FR')} MAD`;

const NAV = `<nav aria-label="Navigation principale"><a href="/">Accueil</a> · <a href="/produits">Tous les produits</a> · <a href="/faq">Questions fréquentes</a> · <a href="/a-propos">À propos</a> · <a href="/cgv">Conditions de vente</a> · <a href="/mentions-legales">Mentions légales</a> · <a href="/confidentialite">Confidentialité</a></nav>`;

/* ------------------------ Blocs JSON-LD réutilisables ------------------------ */
const organization = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${config.siteUrl}/#organization`,
  name: SITE.name,
  url: config.siteUrl,
  logo: abs('/logo.svg'),
  description: SITE.description,
  email: SITE.email || undefined,
  telephone: SITE.phone || undefined,
  address: {
    '@type': 'PostalAddress',
    streetAddress: config.business.address || undefined,
    addressLocality: SITE.city,
    addressCountry: SITE.country,
  },
  areaServed: 'MA',
  ...(SITE.email || SITE.phone
    ? { contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', email: SITE.email || undefined, telephone: SITE.phone || undefined, availableLanguage: ['fr', 'ar'], areaServed: 'MA' } }
    : {}),
});

const website = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${config.siteUrl}/#website`,
  url: config.siteUrl,
  name: SITE.name,
  inLanguage: 'fr',
  publisher: { '@id': `${config.siteUrl}/#organization` },
  potentialAction: {
    '@type': 'SearchAction',
    target: `${config.siteUrl}/produits?q={search_term_string}`,
    'query-input': 'required name=search_term_string',
  },
});

const breadcrumb = (trail) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: trail.map(([name, path], i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name,
    item: abs(path),
  })),
});

const faqLd = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
});

const itemList = (products) => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  itemListElement: products.map((p, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    url: abs(`/produits/${p.slug}`),
    name: p.name,
  })),
});

const productList = (products) =>
  `<ul>${products
    .map((p) => `<li><a href="/produits/${esc(p.slug)}">${esc(p.name)}</a> (${esc(p.size || '')}) – ${price(p.price)}<br>${esc(p.shortDescription)}</li>`)
    .join('')}</ul>`;

const base = (over) => ({
  status: 200,
  robots: 'index, follow, max-image-preview:large',
  ogType: 'website',
  ogImage: abs('/og-default.png'),
  jsonLd: [],
  preload: {},
  ...over,
});

/* --------------------------------- Pages --------------------------------- */
async function homePage() {
  const [categories, featured] = await Promise.all([listCategories(), listProducts({ featured: 'true', limit: 8 })]);
  const body = `${NAV}<main><h1>${esc(SITE.tagline)}</h1><p>${esc(SITE.description)}</p>
<h2>Nos catégories</h2><ul>${categories.map((c) => `<li><a href="/categorie/${c.slug}">${esc(c.name)}</a>: ${esc(c.description)}</li>`).join('')}</ul>
<h2>Nos produits les plus demandés</h2>${productList(featured.items)}</main>`;
  return base({
    title: 'Argania Maroc | Huile d’argan pure et cosmétiques naturels',
    description: 'Huile d’argan pure, soins naturels et produits du terroir marocain. Livraison partout au Maroc, paiement à la livraison.',
    canonical: abs('/'),
    jsonLd: [organization(), website()],
    body,
    preload: { '/api/categories': categories, '/api/products?featured=true&limit=8': featured },
  });
}

async function catalogPage(query) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const result = await listProducts({ page, limit: 12, q: query.q });
  const isSearch = Boolean(query.q);
  return base({
    title: page > 1 ? `Tous nos produits à l’argan – page ${page} | Argania Maroc` : 'Tous nos produits d’argan et cosmétiques naturels | Argania Maroc',
    description: 'Parcourez le catalogue: huiles d’argan, soins du visage, produits de hammam, soins capillaires et produits alimentaires du Maroc.',
    canonical: abs(page > 1 ? `/produits?page=${page}` : '/produits'),
    ...(isSearch ? { robots: 'noindex, follow' } : {}),
    jsonLd: [itemList(result.items), breadcrumb([['Accueil', '/'], ['Produits', '/produits']])],
    body: `${NAV}<main><h1>Tous nos produits</h1>${productList(result.items)}</main>`,
  });
}

async function categoryPage(slug) {
  const cat = categoryBySlug(slug);
  if (!cat) return notFoundPage();
  const result = { items: await listAllProducts({ category: slug }) };
  return base({
    title: `${cat.name} | Argania Maroc`,
    description: trim(cat.description),
    canonical: abs(`/categorie/${slug}`),
    jsonLd: [itemList(result.items), breadcrumb([['Accueil', '/'], [cat.name, `/categorie/${slug}`]])],
    body: `${NAV}<main><h1>${esc(cat.name)}</h1><p>${esc(cat.description)}</p>${productList(result.items)}</main>`,
  });
}

async function productPage(slug) {
  const p = await getProductBySlug(slug);
  if (!p) return notFoundPage();
  const cat = categoryBySlug(p.category);
  const url = abs(`/produits/${p.slug}`);
  const productLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#product`,
    name: p.name,
    description: p.shortDescription,
    image: (p.images || []).map(abs),
    sku: p.slug,
    category: cat?.name,
    brand: { '@type': 'Brand', name: SITE.name },
    offers: {
      '@type': 'Offer',
      url,
      priceCurrency: config.currency,
      price: p.price,
      availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      priceValidUntil: `${new Date().getFullYear() + 1}-12-31`,
      seller: { '@id': `${config.siteUrl}/#organization` },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: { '@type': 'MonetaryAmount', value: p.price >= config.freeShippingThreshold ? 0 : config.shippingFee, currency: config.currency },
        shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'MA' },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
          transitTime: { '@type': 'QuantitativeValue', minValue: 2, maxValue: 5, unitCode: 'DAY' },
        },
      },
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: 'MA',
        returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
        merchantReturnDays: 7,
        returnMethod: 'https://schema.org/ReturnByMail',
        returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
      },
    },
  };
  const ld = [
    productLd,
    breadcrumb([['Accueil', '/'], [cat?.name || 'Produits', cat ? `/categorie/${cat.slug}` : '/produits'], [p.name, `/produits/${p.slug}`]]),
  ];
  if (p.faq?.length) ld.push(faqLd(p.faq));

  const body = `${NAV}<main><article><h1>${esc(p.name)}</h1>
<p><strong>${price(p.price)}</strong> – ${esc(p.size || '')} – ${p.stock > 0 ? 'En stock' : 'Rupture de stock'}</p>
${p.description.split('\n\n').map((t) => `<p>${esc(t)}</p>`).join('')}
${p.benefits?.length ? `<h2>Points forts</h2><ul>${p.benefits.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
${p.ingredients ? `<h2>Ingrédients</h2><p>${esc(p.ingredients)}</p>` : ''}
${p.usage ? `<h2>Conseils d’utilisation</h2><p>${esc(p.usage)}</p>` : ''}
${p.faq?.length ? `<h2>Questions fréquentes</h2>${p.faq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')}` : ''}
</article></main>`;

  return base({
    title: trim(`${p.name}${p.size ? ` ${p.size}` : ''} | Argania Maroc`, 70),
    description: trim(p.shortDescription),
    canonical: url,
    ogType: 'product',
    ogImage: abs(p.images?.[0] || '/og-default.png'),
    jsonLd: ld,
    body,
    preload: { [`/api/products/${p.slug}`]: p },
  });
}

function faqPage() {
  return base({
    title: 'Questions fréquentes: argan, livraison, paiement | Argania Maroc',
    description: 'Réponses à vos questions: huile d’argan cosmétique ou alimentaire, utilisation, livraison au Maroc, paiement à la livraison et retours.',
    canonical: abs('/faq'),
    preload: { '/api/content': { site: SITE, faq: FAQ, about: ABOUT } },
    jsonLd: [faqLd(FAQ), breadcrumb([['Accueil', '/'], ['FAQ', '/faq']])],
    body: `${NAV}<main><h1>Questions fréquentes</h1>${FAQ.map((f) => `<h2>${esc(f.q)}</h2><p>${esc(f.a)}</p>`).join('')}</main>`,
  });
}

function aboutPage() {
  return base({
    title: 'À propos d’Argania Maroc | Notre histoire et notre sélection',
    description: 'Découvrez Argania Maroc: notre histoire, notre sélection de produits naturels et notre travail avec les coopératives d’argan.',
    canonical: abs('/a-propos'),
    preload: { '/api/content': { site: SITE, faq: FAQ, about: ABOUT } },
    jsonLd: [
      { '@context': 'https://schema.org', '@type': 'AboutPage', name: ABOUT.title, url: abs('/a-propos'), about: { '@id': `${config.siteUrl}/#organization` } },
      organization(),
      breadcrumb([['Accueil', '/'], ['À propos', '/a-propos']]),
    ],
    body: `${NAV}<main><h1>${esc(ABOUT.title)}</h1>${ABOUT.sections.map((s) => `<h2>${esc(s.heading)}</h2><p>${esc(s.text)}</p>`).join('')}</main>`,
  });
}

function legalPage(key) {
  const page = buildLegal()[key];
  const { path } = LEGAL_KEYS[key];
  return base({
    title: `${page.title} | ${SITE.name}`,
    description: trim(page.description),
    canonical: abs(path),
    jsonLd: [breadcrumb([['Accueil', '/'], [page.title, path]])],
    preload: { '/api/content': { site: SITE, faq: FAQ, about: ABOUT, legal: buildLegal() } },
    body: `${NAV}<main><h1>${esc(page.title)}</h1>${page.sections
      .map((s) => `<h2>${esc(s.heading)}</h2>${s.text.split('\n').map((t) => `<p>${esc(t)}</p>`).join('')}`)
      .join('')}</main>`,
  });
}

// Pages utilitaires: utiles aux clients mais sans intérêt pour les moteurs de recherche
const privatePage = (title) =>
  base({ title: `${title} | Argania Maroc`, description: SITE.description, robots: 'noindex, nofollow', body: NAV });

function notFoundPage() {
  return base({
    status: 404,
    title: 'Page introuvable | Argania Maroc',
    description: 'Cette page n’existe pas ou a été déplacée.',
    robots: 'noindex, follow',
    body: `${NAV}<main><h1>Page introuvable</h1><p>Retournez à <a href="/">l’accueil</a> ou parcourez <a href="/produits">nos produits</a>.</p></main>`,
  });
}

export async function resolvePage(pathname, query = {}) {
  let m;
  if (pathname === '/') return homePage();
  if (pathname === '/produits') return catalogPage(query);
  if ((m = pathname.match(/^\/categorie\/([a-z0-9-]+)$/))) return categoryPage(m[1]);
  if ((m = pathname.match(/^\/produits\/([a-z0-9-]+)$/))) return productPage(m[1]);
  if (pathname === '/faq') return faqPage();
  if (pathname === '/a-propos') return aboutPage();
  for (const [key, { path }] of Object.entries(LEGAL_KEYS)) if (pathname === path) return legalPage(key);
  if (pathname === '/suivi') return privatePage('Suivi de commande');
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return privatePage('Administration');
  if (pathname === '/panier') return privatePage('Votre panier');
  if (pathname === '/commande') return privatePage('Finaliser la commande');
  if (/^\/commande\/confirmation\/[A-Za-z0-9-]+$/.test(pathname)) return privatePage('Commande confirmée');
  return notFoundPage();
}

export async function sitemapEntries() {
  const items = await listAllProducts();
  return [
    { loc: '/', priority: '1.0' },
    { loc: '/produits', priority: '0.9' },
    ...CATEGORIES.map((c) => ({ loc: `/categorie/${c.slug}`, priority: '0.8' })),
    { loc: '/faq', priority: '0.5' },
    { loc: '/a-propos', priority: '0.4' },
    ...Object.values(LEGAL_KEYS).map(({ path }) => ({ loc: path, priority: '0.2' })),
    ...items.map((p) => ({ loc: `/produits/${p.slug}`, priority: '0.7', lastmod: p.updatedAt })),
  ];
}

export async function llmsText() {
  const [cats, items] = await Promise.all([listCategories(), listAllProducts()]);
  return `# ${SITE.name}

> ${SITE.description}

${SITE.name} est une boutique en ligne marocaine spécialisée dans l'huile d'argan et les cosmétiques naturels. Les prix sont en dirhams marocains (MAD). La livraison couvre tout le Maroc: ${config.shippingFee} MAD, gratuite dès ${config.freeShippingThreshold} MAD d'achats. Le paiement se fait à la livraison. Le site est en français.

## Informations clés
- Pays: Maroc. Ville: ${SITE.city}.
${[SITE.email && `- Contact: ${SITE.email}${SITE.phone ? `, ${SITE.phone}` : ''}`, !SITE.email && SITE.phone && `- Contact: ${SITE.phone}`].filter(Boolean).join('\n')}
- Délai de livraison: 2 à 5 jours ouvrés.
- Paiement: à la livraison (espèces).

## Catégories
${cats.map((c) => `- [${c.name}](${abs(`/categorie/${c.slug}`)}): ${c.description}`).join('\n')}

## Produits
${items.map((p) => `- [${p.name}](${abs(`/produits/${p.slug}`)}): ${p.shortDescription} Contenance: ${p.size}. Prix: ${p.price} MAD.`).join('\n')}

## Pages utiles
- [Questions fréquentes](${abs('/faq')}): huile d'argan cosmétique ou alimentaire, utilisation, livraison, paiement, retours.
- [À propos](${abs('/a-propos')}): histoire, sélection de produits, coopératives.
- [Conditions générales de vente](${abs('/cgv')}): commande, paiement à la livraison, livraison, droit de rétractation de 7 jours.
`;
}
