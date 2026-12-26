import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { adminApi, slugify } from './adminApi.js';

const EMPTY = {
  name: '', slug: '', category: 'huiles', shortDescription: '', description: '', benefits: '', ingredients: '', usage: '',
  size: '', price: '', compareAtPrice: '', stock: 0, featured: false, images: [], faq: '',
};

// "Question | Réponse" (une par ligne) <-> [{ q, a }]
const faqToText = (faq = []) => faq.map((f) => `${f.q} | ${f.a}`).join('\n');
const textToFaq = (text) =>
  text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const i = l.indexOf('|');
    return i === -1 ? null : { q: l.slice(0, i).trim(), a: l.slice(i + 1).trim() };
  }).filter((f) => f && f.q && f.a);

export default function ProductForm() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(!isNew);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const slugTouched = useRef(!isNew);

  useEffect(() => { api('/api/categories').then(setCategories).catch(() => {}); }, []);
  useEffect(() => {
    if (isNew) return;
    adminApi(`/api/admin/products/${id}`)
      .then((p) => setForm({
        ...EMPTY, ...p,
        benefits: (p.benefits || []).join('\n'),
        compareAtPrice: p.compareAtPrice ?? '',
        faq: faqToText(p.faq),
      }))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id, isNew]);

  const set = (k) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => {
      const next = { ...f, [k]: value };
      if (k === 'name' && !slugTouched.current) next.slug = slugify(value);
      return next;
    });
  };

  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const { url } = await adminApi('/api/admin/upload', { method: 'POST', body: file, raw: true });
      setForm((f) => ({ ...f, images: [...f.images, url] }));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const move = (i, dir) => setForm((f) => {
    const images = [...f.images];
    const j = i + dir;
    if (j < 0 || j >= images.length) return f;
    [images[i], images[j]] = [images[j], images[i]];
    return { ...f, images };
  });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSaved(false);
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      category: form.category,
      shortDescription: form.shortDescription.trim(),
      description: form.description.trim(),
      benefits: form.benefits.split('\n').map((l) => l.trim()).filter(Boolean),
      ingredients: form.ingredients,
      usage: form.usage,
      size: form.size,
      price: Number(form.price),
      compareAtPrice: form.compareAtPrice === '' ? undefined : Number(form.compareAtPrice),
      stock: Number(form.stock),
      featured: Boolean(form.featured),
      images: form.images,
      faq: textToFaq(form.faq),
    };
    try {
      if (isNew) {
        const created = await adminApi('/api/products', { method: 'POST', body: payload });
        navigate(`/admin/produits/${created._id}`, { replace: true });
      } else {
        // slug figé: le modifier casserait les liens et le référencement existants
        delete payload.slug;
        if (payload.compareAtPrice === undefined) payload.compareAtPrice = null;
        await adminApi(`/api/products/${id}`, { method: 'PUT', body: payload });
        setSaved(true);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Supprimer définitivement « ${form.name} » ?`)) return;
    try {
      await adminApi(`/api/products/${id}`, { method: 'DELETE' });
      navigate('/admin/produits');
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <p className="muted">Chargement…</p>;

  return (
    <form className="form admin-form" onSubmit={submit}>
      <p><Link to="/admin/produits">← Retour aux produits</Link></p>
      <h1>{isNew ? 'Nouveau produit' : 'Modifier le produit'}</h1>

      <label>Nom *<input required value={form.name} onChange={set('name')} maxLength={120} /></label>
      <label>
        Adresse de la page (slug) *
        <input required value={form.slug} onChange={(e) => { slugTouched.current = true; set('slug')(e); }} disabled={!isNew} pattern="[a-z0-9\-]+" />
        <span className="muted small">{isNew ? 'Lettres minuscules, chiffres et tirets. Non modifiable après création (référencement).' : 'Non modifiable pour conserver le référencement.'}</span>
      </label>
      <label>
        Catégorie *
        <select value={form.category} onChange={set('category')}>
          {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
      </label>
      <label>Résumé (1 à 2 phrases, utilisé par Google) *<textarea required rows="2" value={form.shortDescription} onChange={set('shortDescription')} maxLength={300} /></label>
      <label>Description complète * <span className="muted small">(séparez les paragraphes par une ligne vide)</span><textarea required rows="7" value={form.description} onChange={set('description')} /></label>
      <label>Points forts <span className="muted small">(un par ligne)</span><textarea rows="4" value={form.benefits} onChange={set('benefits')} /></label>
      <label>Ingrédients / composition<textarea rows="2" value={form.ingredients} onChange={set('ingredients')} /></label>
      <label>Conseils d’utilisation<textarea rows="2" value={form.usage} onChange={set('usage')} /></label>

      <div className="form-row">
        <label>Contenance<input value={form.size} onChange={set('size')} placeholder="100 ml" /></label>
        <label>Prix (MAD) *<input required type="number" min="0" step="1" value={form.price} onChange={set('price')} /></label>
        <label>Ancien prix (MAD)<input type="number" min="0" step="1" value={form.compareAtPrice} onChange={set('compareAtPrice')} /></label>
        <label>Stock *<input required type="number" min="0" step="1" value={form.stock} onChange={set('stock')} /></label>
      </div>
      <label className="check"><input type="checkbox" checked={form.featured} onChange={set('featured')} /><span>Produit vedette (affiché sur l’accueil)</span></label>

      <fieldset>
        <legend>Photos</legend>
        <div className="thumbs">
          {form.images.map((url, i) => (
            <div key={url} className="thumb">
              <img src={url} alt="" width="96" height="96" />
              <div>
                <button type="button" className="link-btn plain" onClick={() => move(i, -1)} aria-label="Déplacer vers la gauche">←</button>
                <button type="button" className="link-btn plain" onClick={() => move(i, 1)} aria-label="Déplacer vers la droite">→</button>
                <button type="button" className="link-btn" onClick={() => setForm((f) => ({ ...f, images: f.images.filter((u) => u !== url) }))}>Retirer</button>
              </div>
            </div>
          ))}
        </div>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} disabled={uploading} />
        <span className="muted small">{uploading ? 'Envoi en cours…' : 'JPG, PNG ou WebP, 2 Mo maximum. La première photo est la photo principale. Format carré recommandé (800 × 800 px).'}</span>
      </fieldset>

      <label>
        Questions fréquentes <span className="muted small">(une par ligne, au format: Question | Réponse)</span>
        <textarea rows="4" value={form.faq} onChange={set('faq')} />
      </label>

      {error && <p className="alert" role="alert">{error}</p>}
      {saved && <p className="ok" role="status">Modifications enregistrées.</p>}
      <div className="form-actions">
        <button className="btn" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
        {!isNew && <button type="button" className="btn btn-danger" onClick={remove}>Supprimer</button>}
      </div>
    </form>
  );
}
