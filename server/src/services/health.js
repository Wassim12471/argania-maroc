import { config, DEFAULT_ADMIN_PASSWORD } from '../config.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { hasOwnerChannel } from './notify.js';
import { missingLegalFields } from '../content/legal.js';

// Liste des points à régler avant de vendre pour de vrai.
// Affichée au démarrage dans les logs et dans l'administration (page Paramètres).
export async function healthWarnings() {
  const warnings = [];
  if (/localhost|127\.0\.0\.1/.test(config.siteUrl)) {
    warnings.push('SITE_URL pointe vers localhost: les liens canoniques, le sitemap et les e-mails seront faux en ligne.');
  }
  try {
    const admin = await User.findOne({ email: config.adminEmail });
    if (admin && (await admin.checkPassword(DEFAULT_ADMIN_PASSWORD))) {
      warnings.push('Le compte administrateur utilise le mot de passe par défaut: changez-le dans Paramètres.');
    }
  } catch {
    /* base indisponible: on ignore ce contrôle */
  }
  if (!hasOwnerChannel()) {
    warnings.push('Aucune notification de commande n’est configurée (e-mail ou Telegram): vous ne serez pas prévenu des nouvelles commandes.');
  }
  const missing = missingLegalFields();
  if (missing.length) {
    warnings.push(`Informations légales à compléter: ${missing.join(', ')}.`);
  }
  if (!config.business.cndp) {
    warnings.push('Référence de déclaration CNDP non renseignée (BUSINESS_CNDP): déclarez le traitement des données clients auprès de la CNDP.');
  }
  try {
    const demo = await Product.countDocuments({ images: /^\/images\/products\// });
    if (demo > 0) warnings.push(`${demo} produit(s) utilisent encore les illustrations de démonstration: remplacez-les par de vraies photos.`);
  } catch {
    /* base indisponible: on ignore ce contrôle */
  }
  return warnings;
}
