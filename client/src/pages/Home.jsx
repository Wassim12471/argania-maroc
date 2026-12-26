import { Link } from 'react-router-dom';
import { useApi } from '../api.js';
import Seo from '../components/Seo.jsx';
import ProductCard from '../components/ProductCard.jsx';

export default function Home() {
  const { data: categories } = useApi('/api/categories');
  const { data: featured, loading } = useApi('/api/products?featured=true&limit=8');

  return (
    <>
      <Seo
        title="Argania Maroc | Huile d’argan pure et cosmétiques naturels"
        description="Huile d’argan pure, soins naturels et produits du terroir marocain. Livraison partout au Maroc, paiement à la livraison."
        canonicalPath="/"
      />
      <section className="hero">
        <div className="container hero-inner">
          <p className="eyebrow">Du sud-ouest marocain à votre porte</p>
          <h1>Huile d’argan et cosmétiques naturels du Maroc</h1>
          <p className="lead">
            Des huiles pressées à froid, des soins simples et des produits du hammam. Livraison dans tout le Maroc, vous payez à la réception.
          </p>
          <div className="hero-actions">
            <Link className="btn" to="/produits">Découvrir la boutique</Link>
            <Link className="btn btn-ghost" to="/categorie/huiles">Voir les huiles</Link>
          </div>
        </div>
      </section>

      <section className="container perks" aria-label="Nos engagements">
        <div><strong>Livraison 2 à 5 jours</strong><span>Partout au Maroc</span></div>
        <div><strong>Paiement à la livraison</strong><span>Aucune carte demandée</span></div>
        <div><strong>Composition claire</strong><span>Ingrédients indiqués sur chaque fiche</span></div>
      </section>

      <section className="container section">
        <h2>Nos catégories</h2>
        <div className="cat-grid">
          {(categories || []).map((c) => (
            <Link key={c.slug} to={`/categorie/${c.slug}`} className="cat-tile">
              <strong>{c.short}</strong>
              <span>{c.count} produit{c.count > 1 ? 's' : ''}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <h2>Nos produits les plus demandés</h2>
          <Link to="/produits">Tout voir</Link>
        </div>
        {loading && <p className="muted">Chargement…</p>}
        <div className="grid">
          {(featured?.items || []).map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
      </section>

      <section className="container section story">
        <h2>L’arganier, un arbre unique au monde</h2>
        <p>
          L’arganier pousse presque uniquement dans le sud-ouest du Maroc, autour d’Essaouira et d’Agadir. Son huile est
          traditionnellement produite par des coopératives de femmes. Nous sélectionnons des produits simples, avec peu
          d’ingrédients et une origine claire.
        </p>
        <Link to="/a-propos">En savoir plus sur notre démarche</Link>
      </section>
    </>
  );
}
