import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import Seo from '../components/Seo.jsx';
import { api } from '../api.js';
import { adminApi, getToken, setToken } from './adminApi.js';

function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await api('/api/auth/login', { method: 'POST', body: { email, password } });
      setToken(res.token);
      onLogin();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="container section narrow">
      <h1>Administration</h1>
      <form className="form" onSubmit={submit}>
        <label>E-mail<input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Mot de passe<input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {error && <p className="alert" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Connexion…' : 'Se connecter'}</button>
      </form>
    </div>
  );
}

export default function AdminLayout() {
  const [authed, setAuthed] = useState(Boolean(getToken()));
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const out = () => setAuthed(false);
    window.addEventListener('admin-logout', out);
    return () => window.removeEventListener('admin-logout', out);
  }, []);

  // Compteur de nouvelles commandes, rafraîchi toutes les 30 secondes
  useEffect(() => {
    if (!authed) return undefined;
    let stop = false;
    const load = () => adminApi('/api/admin/stats').then((s) => !stop && setStats(s)).catch(() => {});
    load();
    const id = setInterval(load, 30000);
    window.addEventListener('admin-refresh', load);
    return () => {
      stop = true;
      clearInterval(id);
      window.removeEventListener('admin-refresh', load);
    };
  }, [authed]);

  useEffect(() => {
    const n = stats?.newOrders || 0;
    document.title = `${n > 0 ? `(${n}) ` : ''}Administration | Argania Maroc`;
  }, [stats]);

  const logout = () => {
    setToken(null);
    setAuthed(false);
  };

  if (!authed) {
    return (
      <>
        <Seo title="Administration | Argania Maroc" description="Espace réservé." robots="noindex, nofollow" />
        <Login onLogin={() => setAuthed(true)} />
      </>
    );
  }

  return (
    <div className="admin">
      <Seo title="Administration | Argania Maroc" description="Espace réservé." robots="noindex, nofollow" />
      <header className="admin-bar">
        <div className="container admin-bar-row">
          <strong>Administration</strong>
          <nav aria-label="Administration">
            <NavLink to="/admin" end>
              Commandes{stats?.newOrders > 0 && <span className="cart-count">{stats.newOrders}</span>}
            </NavLink>
            <NavLink to="/admin/produits">Produits</NavLink>
            <NavLink to="/admin/parametres">Paramètres</NavLink>
          </nav>
          <span className="admin-bar-right">
            <Link to="/">Voir le site</Link>
            <button className="link-btn" onClick={logout}>Déconnexion</button>
          </span>
        </div>
      </header>
      <div className="container section">
        <Outlet context={{ stats }} />
      </div>
    </div>
  );
}
