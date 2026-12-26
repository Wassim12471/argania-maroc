import { useEffect, useState } from 'react';
import { adminApi } from './adminApi.js';

export default function Settings() {
  const [status, setStatus] = useState(null);
  const [test, setTest] = useState(null);
  const [testing, setTesting] = useState(false);
  const [pw, setPw] = useState({ current: '', next: '' });
  const [pwMsg, setPwMsg] = useState(null);

  useEffect(() => { adminApi('/api/admin/status').then(setStatus).catch(() => {}); }, []);

  const runTest = async () => {
    setTesting(true);
    setTest(null);
    try { setTest(await adminApi('/api/admin/notifications/test', { method: 'POST' })); }
    catch (e) { setTest({ erreur: e.message }); }
    finally { setTesting(false); }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setPwMsg(null);
    try {
      await adminApi('/api/admin/password', { method: 'POST', body: pw });
      setPw({ current: '', next: '' });
      setPwMsg({ ok: true, text: 'Mot de passe modifié.' });
      adminApi('/api/admin/status').then(setStatus).catch(() => {});
    } catch (err) {
      setPwMsg({ ok: false, text: err.message });
    }
  };

  return (
    <div className="narrow-block">
      <h1>Paramètres</h1>

      <h2>À faire avant de vendre</h2>
      {!status && <p className="muted">Chargement…</p>}
      {status && status.warnings.length === 0 && <p className="ok">Tout est en ordre.</p>}
      {status && status.warnings.length > 0 && (
        <ul className="todo">{status.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
      )}
      <p className="muted small">Ces réglages se font dans les variables d’environnement de l’hébergeur (voir DEPLOY.md).</p>

      <h2>Notifications de commande</h2>
      {status && (
        <ul>
          <li>E-mail au vendeur: {status.channels.ownerEmail ? 'activé' : 'non configuré'}</li>
          <li>E-mail de confirmation au client: {status.channels.customerEmail ? 'activé' : 'non configuré'}</li>
          <li>Telegram: {status.channels.telegram ? 'activé' : 'non configuré'}</li>
        </ul>
      )}
      <button className="btn btn-ghost btn-sm" onClick={runTest} disabled={testing}>{testing ? 'Envoi…' : 'Envoyer une notification de test'}</button>
      {test && <pre className="pre">{Object.entries(test).map(([k, v]) => `${k}: ${v}`).join('\n')}</pre>}

      <h2>Changer le mot de passe</h2>
      <form className="form" onSubmit={changePassword}>
        <label>Mot de passe actuel<input type="password" autoComplete="current-password" required value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></label>
        <label>Nouveau mot de passe (10 caractères minimum)<input type="password" autoComplete="new-password" required minLength={10} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></label>
        {pwMsg && <p className={pwMsg.ok ? 'ok' : 'alert'} role="status">{pwMsg.text}</p>}
        <button className="btn">Enregistrer</button>
      </form>
    </div>
  );
}
