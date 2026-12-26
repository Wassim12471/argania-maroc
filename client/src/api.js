import { useEffect, useState } from 'react';

// Données préchargées par le serveur (clé = URL de l'API): évite un second appel au premier affichage
// Le serveur les place dans <script type="application/json" id="__PRELOAD__"> (un simple bloc de données, compatible avec la CSP)
function readPreload() {
  try {
    return JSON.parse(document.getElementById('__PRELOAD__')?.textContent || '{}');
  } catch {
    return {};
  }
}
const preload = typeof document !== 'undefined' ? readPreload() : {};

export async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(data?.error || 'Une erreur est survenue. Réessayez.');
    err.status = res.status;
    throw err;
  }
  return data;
}

export function useApi(url) {
  const [state, setState] = useState(() =>
    url && url in preload
      ? { url, data: preload[url], loading: false, error: null }
      : { url, data: null, loading: Boolean(url), error: null }
  );

  useEffect(() => {
    if (!url) return undefined;
    if (state.url === url && !state.loading) {
      delete preload[url]; // la donnée préchargée n'est valable qu'une fois
      return undefined;
    }
    let cancelled = false;
    setState({ url, data: null, loading: true, error: null });
    api(url)
      .then((data) => !cancelled && setState({ url, data, loading: false, error: null }))
      .catch((error) => !cancelled && setState({ url, data: null, loading: false, error }));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  // Si l'URL vient de changer, l'effet n'a pas encore tourné: on affiche l'état de chargement
  if (state.url !== url) return { data: null, loading: Boolean(url), error: null };
  return state;
}

export const formatPrice = (n) => `${Number(n).toLocaleString('fr-FR')} MAD`;
