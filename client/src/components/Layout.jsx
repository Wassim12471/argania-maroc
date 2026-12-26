import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useCart } from '../cart.jsx';
import { useApi } from '../api.js';

export default function Layout() {
  const { count, shop } = useCart();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const { data: categories } = useApi('/api/categories');

  const search = (e) => {
    e.preventDefault();
    const term = q.trim();
    navigate(term ? `/produits?q=${encodeURIComponent(term)}` : '/produits');
  };

  return (
    <>
      <a className="skip" href="#contenu">Aller au contenu</a>
      <header className="header">
        <div className="container header-row">
          <Link to="/" className="logo" aria-label="Argania Maroc, accueil">
            <img src="/logo.svg" alt="" width="36" height="36" />
            <span>Argania <em>Maroc</em></span>
          </Link>
          <nav aria-label="Navigation principale" className="nav">
            <NavLink to="/produits" end>Produits</NavLink>
            {(categories || []).slice(0, 4).map((c) => (
              <NavLink key={c.slug} to={`/categorie/${c.slug}`} className="nav-cat">{c.short}</NavLink>
            ))}
            <NavLink to="/faq">FAQ</NavLink>
          </nav>
          <form className="search" role="search" onSubmit={search}>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher…" aria-label="Rechercher un produit" />
          </form>
          <Link to="/panier" className="cart-link" aria-label={`Panier, ${count} article${count > 1 ? 's' : ''}`}>
            Panier <span className="cart-count">{count}</span>
          </Link>
        </div>
      </header>

      <main id="contenu">
        <Outlet />
      </main>

      <footer className="footer">
        <div className="container footer-grid">
          <div>
            <p className="footer-title">Argania Maroc</p>
            <p>Huile d’argan pure et cosmétiques naturels du Maroc.</p>
            {(shop.email || shop.phone) && <p className="muted-light">{[shop.phone, shop.email].filter(Boolean).join(' · ')}</p>}
          </div>
          <div>
            <p className="footer-title">Boutique</p>
            <ul>
              <li><Link to="/produits">Tous les produits</Link></li>
              {(categories || []).map((c) => (
                <li key={c.slug}><Link to={`/categorie/${c.slug}`}>{c.short}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <p className="footer-title">Informations</p>
            <ul>
              <li><Link to="/faq">Questions fréquentes</Link></li>
              <li><Link to="/a-propos">À propos</Link></li>
              <li><Link to="/suivi">Suivre ma commande</Link></li>
              <li><Link to="/cgv">Conditions générales de vente</Link></li>
              <li><Link to="/mentions-legales">Mentions légales</Link></li>
              <li><Link to="/confidentialite">Confidentialité</Link></li>
            </ul>
          </div>
        </div>
        <p className="container copyright">© {new Date().getFullYear()} {shop.businessName}. Livraison dans tout le Maroc · Paiement à la livraison.</p>
      </footer>

      {shop.whatsapp && (
        <a className="whatsapp" href={`https://wa.me/${shop.whatsapp}`} target="_blank" rel="noopener noreferrer" aria-label="Nous écrire sur WhatsApp">
          WhatsApp
        </a>
      )}
    </>
  );
}
