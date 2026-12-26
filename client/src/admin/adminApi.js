const KEY = 'argania_admin_token';

export const getToken = () => {
  try { return localStorage.getItem(KEY); } catch { return null; }
};
export const setToken = (token) => {
  try { if (token) localStorage.setItem(KEY, token); else localStorage.removeItem(KEY); } catch { /* stockage indisponible */ }
};

// Appel API authentifié. Une réponse 401 (session expirée) déconnecte l'administrateur.
export async function adminApi(url, { method = 'GET', body, raw } = {}) {
  const headers = { Authorization: `Bearer ${getToken()}` };
  if (body !== undefined && !raw) headers['Content-Type'] = 'application/json';
  const res = await fetch(url, { method, headers, body: raw ? body : body !== undefined ? JSON.stringify(body) : undefined });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (res.status === 401 && getToken()) {
    setToken(null);
    window.dispatchEvent(new Event('admin-logout'));
  }
  if (!res.ok) {
    const err = new Error(data?.error || 'Une erreur est survenue.');
    err.status = res.status;
    throw err;
  }
  return data;
}

export const STATUS_LABELS = { nouvelle: 'Nouvelle', confirmee: 'Confirmée', expediee: 'Expédiée', livree: 'Livrée', annulee: 'Annulée' };

// 06 12 34 56 78 ou +212612345678 -> 212612345678 (format wa.me)
export function whatsappNumber(phone) {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.startsWith('212')) return digits;
  if (digits.startsWith('00212')) return digits.slice(2);
  return digits.startsWith('0') ? `212${digits.slice(1)}` : digits;
}

export const slugify = (s) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
