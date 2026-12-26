import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { formatPrice } from '../api.js';
import { adminApi, STATUS_LABELS, whatsappNumber } from './adminApi.js';

const FILTERS = [['', 'Toutes'], ['nouvelle', 'Nouvelles'], ['confirmee', 'Confirmées'], ['expediee', 'Expédiées'], ['livree', 'Livrées'], ['annulee', 'Annulées']];

export default function Orders() {
  const [status, setStatus] = useState('');
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  const { stats } = useOutletContext();

  const load = useCallback(() => {
    adminApi(`/api/orders${status ? `?status=${status}` : ''}`).then(setOrders).catch((e) => setError(e.message));
  }, [status]);

  useEffect(() => {
    load();
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, [load]);

  const changeStatus = async (order, next) => {
    setError('');
    try {
      await adminApi(`/api/orders/${order._id}/status`, { method: 'PATCH', body: { status: next } });
      load();
      window.dispatchEvent(new Event('admin-refresh'));
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <>
      <h1>Commandes</h1>
      {stats?.lowStock?.length > 0 && (
        <p className="alert-soft">Stock faible: {stats.lowStock.map((p) => `${p.name} (${p.stock})`).join(', ')}</p>
      )}
      <div className="chips">
        {FILTERS.map(([v, l]) => (
          <button key={v} className={status === v ? 'chip active' : 'chip'} onClick={() => setStatus(v)}>{l}</button>
        ))}
      </div>
      {error && <p className="alert">{error}</p>}
      {!orders && <p className="muted">Chargement…</p>}
      {orders?.length === 0 && <p>Aucune commande.</p>}
      <div className="orders">
        {(orders || []).map((o) => {
          const c = o.customer;
          const msg = encodeURIComponent(`Bonjour ${c.fullName}, ici ${'Argania Maroc'} au sujet de votre commande ${o.orderNumber} (${formatPrice(o.total)}).`);
          return (
            <article key={o._id} className={`order order-${o.status}`}>
              <header>
                <strong>{o.orderNumber}</strong>
                <span className="muted small">{new Date(o.createdAt).toLocaleString('fr-FR')}</span>
                <select value={o.status} onChange={(e) => changeStatus(o, e.target.value)} aria-label={`Statut de la commande ${o.orderNumber}`}>
                  {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </header>
              <div className="order-grid">
                <div>
                  <p><strong>{c.fullName}</strong></p>
                  <p>{c.address}, {c.city}</p>
                  <p>
                    <a href={`tel:${c.phone}`}>{c.phone}</a> ·{' '}
                    <a href={`https://wa.me/${whatsappNumber(c.phone)}?text=${msg}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                    {c.email && <> · <a href={`mailto:${c.email}`}>{c.email}</a></>}
                  </p>
                  {o.note && <p className="muted">Remarque: {o.note}</p>}
                </div>
                <div>
                  <ul>
                    {o.items.map((i) => <li key={i.product + i.name}>{i.quantity} × {i.name}</li>)}
                  </ul>
                  <p>Livraison: {o.shipping === 0 ? 'offerte' : formatPrice(o.shipping)}</p>
                  <p><strong>À encaisser: {formatPrice(o.total)}</strong></p>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
