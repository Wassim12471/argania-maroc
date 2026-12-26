import { Link } from 'react-router-dom';
import { formatPrice } from '../api.js';
import { useCart } from '../cart.jsx';
import Seo from '../components/Seo.jsx';

export default function Cart() {
  const { items, subtotal, shipping, total, setQuantity, remove, shop } = useCart();

  return (
    <div className="container section narrow">
      <Seo title="Votre panier | Argania Maroc" description="Vérifiez les produits de votre panier avant de commander." robots="noindex, nofollow" />
      <h1>Votre panier</h1>
      {items.length === 0 ? (
        <>
          <p>Votre panier est vide.</p>
          <Link className="btn" to="/produits">Voir les produits</Link>
        </>
      ) : (
        <>
          <ul className="lines">
            {items.map((i) => (
              <li key={i.productId} className="line">
                <img src={i.image} alt="" width="72" height="72" />
                <div className="line-main">
                  <Link to={`/produits/${i.slug}`}>{i.name}</Link>
                  <span className="muted small">{i.size} · {formatPrice(i.price)}</span>
                </div>
                <label className="line-qty">
                  <span className="sr">Quantité de {i.name}</span>
                  <input type="number" min="1" max="20" value={i.quantity} onChange={(e) => setQuantity(i.productId, parseInt(e.target.value, 10) || 1)} />
                </label>
                <strong>{formatPrice(i.price * i.quantity)}</strong>
                <button className="link-btn" onClick={() => remove(i.productId)} aria-label={`Retirer ${i.name}`}>Retirer</button>
              </li>
            ))}
          </ul>

          <dl className="totals">
            <div><dt>Sous-total</dt><dd>{formatPrice(subtotal)}</dd></div>
            <div><dt>Livraison</dt><dd>{shipping === 0 ? 'Offerte' : formatPrice(shipping)}</dd></div>
            <div className="grand"><dt>Total à payer à la livraison</dt><dd>{formatPrice(total)}</dd></div>
          </dl>
          {shipping > 0 && <p className="muted small">Plus que {formatPrice(shop.freeShippingFrom - subtotal)} pour la livraison offerte.</p>}
          <Link className="btn" to="/commande">Passer la commande</Link>
        </>
      )}
    </div>
  );
}
