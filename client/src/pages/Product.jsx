import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { formatPrice, useApi } from '../api.js';
import { useCart } from '../cart.jsx';
import Seo from '../components/Seo.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { NotFound } from './Static.jsx';

export default function Product() {
  const { slug } = useParams();
  const { data: product, loading, error } = useApi(`/api/products/${slug}`);
  const { data: categories } = useApi('/api/categories');
  const { data: related } = useApi(product ? `/api/products?category=${product.category}&limit=5` : null);
  const { add } = useCart();
  const navigate = useNavigate();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  if (loading) return <div className="container section"><p className="muted">Chargement…</p></div>;
  if (error?.status === 404 || (!loading && !product)) return <NotFound />;
  if (error) return <div className="container section"><p className="alert">{error.message}</p></div>;

  const category = (categories || []).find((c) => c.slug === product.category);
  const out = product.stock <= 0;
  const others = (related?.items || []).filter((p) => p._id !== product._id).slice(0, 4);

  const addToCart = (goToCart) => {
    add(product, qty);
    setAdded(true);
    if (goToCart) navigate('/panier');
    else setTimeout(() => setAdded(false), 2500);
  };

  return (
    <div className="container section">
      <Seo
        title={`${product.name}${product.size ? ` ${product.size}` : ''} | Argania Maroc`}
        description={product.shortDescription}
        canonicalPath={`/produits/${product.slug}`}
      />
      <nav className="breadcrumb" aria-label="Fil d’Ariane">
        <Link to="/">Accueil</Link> › {category ? <Link to={`/categorie/${category.slug}`}>{category.short}</Link> : <Link to="/produits">Produits</Link>} › <span>{product.name}</span>
      </nav>

      <article className="product">
        <div className="product-media">
          <img src={product.images?.[0]} alt={`${product.name} ${product.size || ''}`.trim()} width="600" height="600" />
        </div>
        <div className="product-info">
          <h1>{product.name}</h1>
          <p className="lead-dark">{product.shortDescription}</p>
          <p className="product-price">
            {formatPrice(product.price)}
            {product.compareAtPrice > product.price && <s>{formatPrice(product.compareAtPrice)}</s>}
            <span className="muted small"> · {product.size}</span>
          </p>
          <p className={out ? 'stock out' : 'stock'}>{out ? 'Rupture de stock' : product.stock <= 5 ? `Plus que ${product.stock} en stock` : 'En stock'}</p>

          <div className="buy">
            <label>
              Quantité
              <select value={qty} onChange={(e) => setQty(Number(e.target.value))} disabled={out}>
                {Array.from({ length: Math.min(10, Math.max(product.stock, 1)) }, (_, i) => i + 1).map((n) => <option key={n}>{n}</option>)}
              </select>
            </label>
            <button className="btn" disabled={out} onClick={() => addToCart(false)}>{added ? 'Ajouté ✓' : 'Ajouter au panier'}</button>
            <button className="btn btn-ghost" disabled={out} onClick={() => addToCart(true)}>Commander</button>
          </div>
          <ul className="ticks">
            <li>Livraison 2 à 5 jours dans tout le Maroc</li>
            <li>Paiement à la livraison</li>
          </ul>
        </div>
      </article>

      <section className="detail">
        <h2>Description</h2>
        {product.description.split('\n\n').map((t, i) => <p key={i}>{t}</p>)}
        {product.benefits?.length > 0 && (<><h2>Points forts</h2><ul>{product.benefits.map((b) => <li key={b}>{b}</li>)}</ul></>)}
        {product.ingredients && (<><h2>Ingrédients</h2><p>{product.ingredients}</p></>)}
        {product.usage && (<><h2>Conseils d’utilisation</h2><p>{product.usage}</p></>)}
        {product.faq?.length > 0 && (
          <>
            <h2>Questions fréquentes</h2>
            {product.faq.map((f) => (
              <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>
            ))}
          </>
        )}
      </section>

      {others.length > 0 && (
        <section>
          <h2>Vous aimerez aussi</h2>
          <div className="grid">{others.map((p) => <ProductCard key={p._id} product={p} />)}</div>
        </section>
      )}
    </div>
  );
}
