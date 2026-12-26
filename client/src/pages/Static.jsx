import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApi } from '../api.js';
import Seo from '../components/Seo.jsx';

export function Faq() {
  const { data } = useApi('/api/content');
  return (
    <div className="container section narrow">
      <Seo
        title="Questions fréquentes: argan, livraison, paiement | Argania Maroc"
        description="Réponses à vos questions: huile d’argan cosmétique ou alimentaire, utilisation, livraison au Maroc, paiement à la livraison et retours."
        canonicalPath="/faq"
      />
      <h1>Questions fréquentes</h1>
      {(data?.faq || []).map((f) => (
        <details key={f.q} className="faq" open>
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  );
}

export function About() {
  const { data } = useApi('/api/content');
  return (
    <div className="container section narrow">
      <Seo
        title="À propos d’Argania Maroc | Notre histoire et notre sélection"
        description="Découvrez Argania Maroc: notre histoire, notre sélection de produits naturels et notre travail avec les coopératives d’argan."
        canonicalPath="/a-propos"
      />
      <h1>{data?.about.title || 'À propos'}</h1>
      {(data?.about.sections || []).map((s) => (
        <section key={s.heading}>
          <h2>{s.heading}</h2>
          <p>{s.text}</p>
        </section>
      ))}
    </div>
  );
}

const LEGAL_PATHS = { mentions: '/mentions-legales', cgv: '/cgv', confidentialite: '/confidentialite' };

// Mentions légales, CGV et politique de confidentialité: contenu généré par le serveur à partir des réglages de l'entreprise
export function LegalPage({ docKey }) {
  const { data } = useApi('/api/content');
  const doc = data?.legal?.[docKey];
  return (
    <div className="container section narrow legal">
      <Seo
        title={`${doc?.title || 'Informations légales'} | Argania Maroc`}
        description={doc?.description || 'Informations légales.'}
        canonicalPath={LEGAL_PATHS[docKey]}
      />
      <h1>{doc?.title || 'Informations légales'}</h1>
      {(doc?.sections || []).map((s) => (
        <section key={s.heading}>
          <h2>{s.heading}</h2>
          {s.text.split('\n').map((t, i) => <p key={i}>{t}</p>)}
        </section>
      ))}
    </div>
  );
}

export function Tracking() {
  const [number, setNumber] = useState('');
  const navigate = useNavigate();
  return (
    <div className="container section narrow">
      <Seo title="Suivi de commande | Argania Maroc" description="Suivez l’état de votre commande." robots="noindex, nofollow" />
      <h1>Suivre ma commande</h1>
      <p className="muted">Entrez le numéro de commande reçu à la fin de votre achat (par exemple AR-XXXXXXXX).</p>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (number.trim()) navigate(`/commande/confirmation/${encodeURIComponent(number.trim().toUpperCase())}`);
        }}
      >
        <label>Numéro de commande<input value={number} onChange={(e) => setNumber(e.target.value)} required /></label>
        <button className="btn">Voir ma commande</button>
      </form>
    </div>
  );
}

export function NotFound() {
  return (
    <div className="container section narrow">
      <Seo title="Page introuvable | Argania Maroc" description="Cette page n’existe pas ou a été déplacée." robots="noindex, follow" />
      <h1>Page introuvable</h1>
      <p>Cette page n’existe pas ou a été déplacée.</p>
      <Link className="btn" to="/">Retour à l’accueil</Link>
    </div>
  );
}
