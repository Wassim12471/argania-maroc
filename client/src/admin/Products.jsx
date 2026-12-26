import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, formatPrice } from '../api.js';

export default function Products() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/api/products?limit=24&page=${page}&sort=nom`).then(setData).catch((e) => setError(e.message));
  }, [page]);

  return (
    <>
      <div className="section-head">
        <h1>Produits</h1>
        <Link className="btn btn-sm" to="/admin/produits/nouveau">Ajouter un produit</Link>
      </div>
      {error && <p className="alert">{error}</p>}
      {!data && !error && <p className="muted">Chargement…</p>}
      {data && (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th></th><th>Produit</th><th>Catégorie</th><th>Prix</th><th>Stock</th><th></th></tr></thead>
            <tbody>
              {data.items.map((p) => (
                <tr key={p._id}>
                  <td><img src={p.images?.[0]} alt="" width="48" height="48" /></td>
                  <td>{p.name}{p.featured && <span className="tag">Vedette</span>}</td>
                  <td>{p.category}</td>
                  <td>{formatPrice(p.price)}</td>
                  <td className={p.stock <= 5 ? 'low' : ''}>{p.stock}</td>
                  <td><Link to={`/admin/produits/${p._id}`}>Modifier</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && data.pages > 1 && (
        <nav className="pager">
          <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Précédent</button>
          <span>Page {page} sur {data.pages}</span>
          <button className="btn btn-ghost btn-sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Suivant</button>
        </nav>
      )}
    </>
  );
}
