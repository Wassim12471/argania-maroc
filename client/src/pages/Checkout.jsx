import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, formatPrice } from '../api.js';
import { useCart } from '../cart.jsx';
import Seo from '../components/Seo.jsx';

const EMPTY = { fullName: '', phone: '', email: '', address: '', city: '' };

export default function Checkout() {
  const { items, subtotal, shipping, total, clear } = useCart();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api('/api/orders', {
        method: 'POST',
        body: {
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
          customer: form,
          note,
          acceptedTerms: accepted,
        },
      });
      clear();
      navigate(`/commande/confirmation/${res.orderNumber}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="container section narrow">
        <Seo title="Finaliser la commande | Argania Maroc" description="Finalisez votre commande." robots="noindex, nofollow" />
        <h1>Finaliser la commande</h1>
        <p>Votre panier est vide.</p>
        <Link className="btn" to="/produits">Voir les produits</Link>
      </div>
    );
  }

  return (
    <div className="container section checkout">
      <Seo title="Finaliser la commande | Argania Maroc" description="Finalisez votre commande, paiement à la livraison." robots="noindex, nofollow" />
      <form onSubmit={submit} className="form">
        <h1>Finaliser la commande</h1>
        <p className="muted">Vous payez en espèces au livreur. Nous vous appelons pour confirmer la commande. Livraison en 2 à 5 jours ouvrés. Vous disposez de 7 jours après réception pour vous rétracter (voir les conditions de vente).</p>
        <label>Nom complet *<input required autoComplete="name" value={form.fullName} onChange={set('fullName')} maxLength={100} /></label>
        <label>Téléphone *<input required type="tel" autoComplete="tel" inputMode="tel" placeholder="06 12 34 56 78" value={form.phone} onChange={set('phone')} /></label>
        <label>E-mail (facultatif)<input type="email" autoComplete="email" value={form.email} onChange={set('email')} /></label>
        <label>Adresse de livraison *<textarea required rows="3" autoComplete="street-address" value={form.address} onChange={set('address')} maxLength={250} /></label>
        <label>Ville *<input required autoComplete="address-level2" value={form.city} onChange={set('city')} maxLength={80} /></label>
        <label>Remarque pour le livreur<textarea rows="2" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} /></label>
        <label className="check">
          <input type="checkbox" required checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
          <span>
            J’ai lu et j’accepte les <Link to="/cgv" target="_blank">conditions générales de vente</Link> et la{' '}
            <Link to="/confidentialite" target="_blank">politique de confidentialité</Link>. *
          </span>
        </label>
        {error && <p className="alert" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Envoi…' : `Confirmer la commande · ${formatPrice(total)}`}</button>
      </form>

      <aside className="summary" aria-label="Récapitulatif">
        <h2>Récapitulatif</h2>
        <ul>
          {items.map((i) => (
            <li key={i.productId}><span>{i.quantity} × {i.name}</span><span>{formatPrice(i.price * i.quantity)}</span></li>
          ))}
        </ul>
        <dl className="totals">
          <div><dt>Sous-total</dt><dd>{formatPrice(subtotal)}</dd></div>
          <div><dt>Livraison</dt><dd>{shipping === 0 ? 'Offerte' : formatPrice(shipping)}</dd></div>
          <div className="grand"><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
        </dl>
      </aside>
    </div>
  );
}
