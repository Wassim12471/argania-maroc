import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export function signToken(user) {
  return jwt.sign({ sub: String(user._id), role: user.role }, config.jwtSecret, { expiresIn: '12h' });
}

// Protège les routes réservées à l'administrateur: en-tête "Authorization: Bearer <token>"
export function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Authentification requise.' });
  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    if (payload.role !== 'admin') return res.status(403).json({ error: 'Accès refusé.' });
    req.user = payload;
    next();
  } catch {
    res.status(401).json({ error: 'Session invalide ou expirée.' });
  }
}
