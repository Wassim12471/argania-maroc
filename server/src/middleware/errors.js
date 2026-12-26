export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Enveloppe les handlers async pour que les erreurs arrivent dans errorHandler
export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export function notFoundApi(req, res) {
  res.status(404).json({ error: 'Route introuvable.' });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err.name === 'ValidationError') return res.status(400).json({ error: err.message });
  if (err.name === 'CastError') return res.status(400).json({ error: 'Identifiant invalide.' });
  if (err.code === 11000) return res.status(409).json({ error: 'Cet élément existe déjà.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Fichier trop volumineux (2 Mo maximum).' });
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Erreur serveur.' : err.message });
}
