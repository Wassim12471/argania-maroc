import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useApi } from '../api.js';
import Seo from '../components/Seo.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { NotFound } from './Static.jsx';

const SORTS = [
  ['nouveautes', 'Nouveautés'],
  ['prix-asc', 'Prix croissant'],
  ['prix-desc', 'Prix décroissant'],
  ['nom', 'Nom (A-Z)'],
];

// Sert deux routes: /produits (tout le catalogue + recherche) et /categorie/:slug
export default function Catalog() {
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const sort = params.get('sort') || 'nouveautes';
  const page = Math.max(parseInt(params.get('page'), 10) || 1, 1);
  const [term, setTerm] = useState(q);
  useEffect(() => setTerm(q), [q]);

  const { data: categories } = useApi('/api/categories');
  const category = slug ? (categories || []).find((c) => c.slug === slug) : null;

  const query = new URLSearchParams({ limit: '12', page: String(page), sort });
  if (slug) query.set('category', slug);
  if (q) query.set('q', q);
  const { data, loading, error } = useApi(`/api/products?${query}`);

  if (slug && categories && !category) return <NotFound />;

  const update = (changes) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) (v ? next.set(k, v) : next.delete(k));
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  };

  const title = category ? category.name : q ? `Résultats pour « ${q} »` : 'Tous nos produits';
  const seoTitle = category
    ? `${category.name} | Argania Maroc`
    : 'Tous nos produits d’argan et cosmétiques naturels | Argania Maroc';

  return (
    <div className="container section">
      <Seo
        title={seoTitle}
        description={category?.description || 'Parcourez le catalogue: huiles d’argan, soins du visage, produits de hammam, soins capillaires et produits alimentaires du Maroc.'}
        robots={q ? 'noindex, follow' : 'index, follow'}
        canonicalPath={slug ? `/categorie/${slug}` : '/produits'}
      />
      <nav className="breadcrumb" aria-label="Fil d’Ariane">
        <Link to="/">Accueil</Link> › {category ? <><Link to="/produits">Produits</Link> › <span>{category.short}</span></> : <span>Produits</span>}
      </nav>
      <h1>{title}</h1>
      {category && <p className="lead-dark">{category.description}</p>}

      <div className="chips" role="list">
        <Link role="listitem" to="/produits" className={!slug ? 'chip active' : 'chip'}>Tout</Link>
        {(categories || []).map((c) => (
          <Link role="listitem" key={c.slug} to={`/categorie/${c.slug}`} className={slug === c.slug ? 'chip active' : 'chip'}>{c.short}</Link>
        ))}
      </div>

      <div className="toolbar">
        <form onSubmit={(e) => { e.preventDefault(); update({ q: term.trim() }); }} role="search">
          <input type="search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Rechercher un produit" aria-label="Rechercher un produit" />
        </form>
        <label className="sort">
          Trier par
          <select value={sort} onChange={(e) => update({ sort: e.target.value === 'nouveautes' ? '' : e.target.value })}>
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </div>

      {loading && <p className="muted">Chargement…</p>}
      {error && <p className="alert">{error.message}</p>}
      {data && data.items.length === 0 && <p>Aucun produit ne correspond à votre recherche.</p>}
      <div className="grid">
        {(data?.items || []).map((p) => <ProductCard key={p._id} product={p} />)}
      </div>

      {data && data.pages > 1 && (
        <nav className="pager" aria-label="Pagination">
          <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>Précédent</button>
          <span>Page {page} sur {data.pages}</span>
          <button className="btn btn-ghost btn-sm" disabled={page >= data.pages} onClick={() => update({ page: String(page + 1) })}>Suivant</button>
        </nav>
      )}
    </div>
  );
}
