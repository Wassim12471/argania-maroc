import { Link, useParams } from 'react-router-dom';
import { formatPrice, useApi } from '../api.js';
import Seo from '../components/Seo.jsx';

const LABELS = { nouvelle: 'Reçue', confirmee: 'Confirmée', expediee: 'Expédiée', livree: 'Livrée', annulee: 'Annulée' };

export default function Confirmation() {
  const { orderNumber } = useParams();
  const { data: order, loading, error } = useApi(`/api/orders/track/${orderNumber}`);

  return (
    <div className="container section narrow">
      <Seo title="Commande confirmée | Argania Maroc" description="Merci pour votre commande." robots="noindex, nofollow" />
      <h1>Merci pour votre commande</h1>
      {loading && <p className="muted">Chargement…</p>}
      {error && <p className="alert">{error.message}</p>}
      {order && (
        <>
          <p>Numéro de commande: <strong>{order.orderNumber}</strong> · Statut: {LABELS[order.status] || order.status}</p>
          <p>Nous vous appelons très bientôt pour confirmer la livraison à {order.city}. Gardez {formatPrice(order.total)} en espèces pour le livreur.</p>
          <ul className="lines">
            {order.items.map((i) => (
              <li key={i.name} className="line"><div className="line-main">{i.quantity} × {i.name}</div><strong>{formatPrice(i.price * i.quantity)}</strong></li>
            ))}
          </ul>
          <dl className="totals">
            <div><dt>Livraison</dt><dd>{order.shipping === 0 ? 'Offerte' : formatPrice(order.shipping)}</dd></div>
            <div className="grand"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div>
          </dl>
        </>
      )}
      <Link className="btn" to="/produits">Continuer mes achats</Link>
    </div>
  );
}
