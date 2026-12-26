import { Link } from 'react-router-dom';
import { formatPrice } from '../api.js';
import { useCart } from '../cart.jsx';

export default function ProductCard({ product }) {
  const { add } = useCart();
  const out = product.stock <= 0;
  return (
    <article className="card">
      <Link to={`/produits/${product.slug}`} className="card-img" aria-label={product.name}>
        <img src={product.images?.[0]} alt={`${product.name} ${product.size || ''}`.trim()} width="600" height="600" loading="lazy" />
        {product.compareAtPrice > product.price && <span className="badge">Promo</span>}
      </Link>
      <div className="card-body">
        <h3>
          <Link to={`/produits/${product.slug}`}>{product.name}</Link>
        </h3>
        <p className="muted small">{product.size}</p>
        <p className="card-price">
          {formatPrice(product.price)}
          {product.compareAtPrice > product.price && <s>{formatPrice(product.compareAtPrice)}</s>}
        </p>
        <button className="btn btn-sm" disabled={out} onClick={() => add(product, 1)}>
          {out ? 'Rupture de stock' : 'Ajouter au panier'}
        </button>
      </div>
    </article>
  );
}
