// Pages légales générées à partir de l'identité de l'entreprise (variables BUSINESS_* du fichier .env).
// ATTENTION: ce sont des MODÈLES de départ. Faites-les relire par un professionnel du droit avant le lancement commercial.
import { config } from '../config.js';

const b = config.business;
const TBD = '[à compléter]';
const v = (x) => (x && String(x).trim() ? String(x).trim() : TBD);
const mad = (n) => `${n} MAD`;

export const LEGAL_KEYS = {
  mentions: { path: '/mentions-legales', short: 'Mentions légales' },
  cgv: { path: '/cgv', short: 'Conditions générales de vente' },
  confidentialite: { path: '/confidentialite', short: 'Politique de confidentialité' },
};

// Les champs encore vides: affichés dans l'administration comme travail restant
export function missingLegalFields() {
  const missing = [];
  if (!b.legalForm) missing.push('statut juridique (BUSINESS_LEGAL_FORM)');
  if (!b.owner) missing.push('nom du responsable (BUSINESS_OWNER)');
  if (!b.ice) missing.push('numéro ICE (BUSINESS_ICE)');
  if (!b.address) missing.push('adresse (BUSINESS_ADDRESS)');
  if (!b.email) missing.push('e-mail de contact (BUSINESS_EMAIL)');
  if (!b.phone) missing.push('téléphone (BUSINESS_PHONE)');
  return missing;
}

export function buildLegal() {
  const contactLine = `${v(b.email)}${b.phone ? ` · ${b.phone}` : ''}`;
  return {
    mentions: {
      title: 'Mentions légales',
      description: `Mentions légales de ${b.name}: éditeur du site, hébergement et contact.`,
      sections: [
        {
          heading: 'Éditeur du site',
          text: [
            `${b.name}${b.legalForm ? `, ${b.legalForm}` : ''}`,
            `Responsable de la publication: ${v(b.owner)}`,
            `Adresse: ${v(b.address)}, ${b.city}, Maroc`,
            `Contact: ${contactLine}`,
            `ICE: ${v(b.ice)}${b.taxId ? ` · Identifiant fiscal: ${b.taxId}` : ''}${b.registration ? ` · RC / Patente: ${b.registration}` : ''}`,
          ].join('\n'),
        },
        { heading: 'Hébergement', text: `Le site est hébergé par ${b.hosting}.` },
        {
          heading: 'Propriété intellectuelle',
          text: `Les textes, images et éléments graphiques du site sont la propriété de ${b.name} ou utilisés avec l’autorisation de leurs titulaires. Toute reproduction sans accord écrit préalable est interdite.`,
        },
        {
          heading: 'Responsabilité',
          text: 'Nous nous efforçons de fournir des informations exactes. Les photos sont données à titre indicatif. Les conseils d’utilisation ne remplacent pas l’avis d’un professionnel de santé: en cas de peau sensible ou d’allergie, faites un test sur une petite zone avant la première utilisation.',
        },
        { heading: 'Droit applicable', text: 'Le présent site est soumis au droit marocain. En cas de litige, les tribunaux marocains sont compétents.' },
      ],
    },

    cgv: {
      title: 'Conditions générales de vente',
      description: `Conditions générales de vente de ${b.name}: commande, prix, paiement à la livraison, livraison, droit de rétractation.`,
      sections: [
        { heading: '1. Objet', text: `Les présentes conditions régissent toute vente conclue sur ce site entre ${b.name} (le « Vendeur ») et toute personne physique agissant à titre de consommateur (le « Client »). Elles sont conformes à la loi marocaine n° 31-08 édictant des mesures de protection du consommateur. Passer commande implique leur acceptation.` },
        { heading: '2. Produits', text: 'Les produits sont décrits sur leur fiche avec leur composition et leur contenance. Les photos ne sont pas contractuelles. Les offres sont valables dans la limite des stocks disponibles. En cas d’indisponibilité après votre commande, nous vous en informons et la commande est annulée sans frais.' },
        { heading: '3. Prix', text: 'Les prix sont indiqués en dirhams marocains (MAD), toutes taxes comprises. Les frais de livraison sont affichés avant la validation de la commande. Le prix applicable est celui affiché au moment de la commande.' },
        { heading: '4. Commande', text: 'La commande se fait en ligne en choisissant les produits, puis en renseignant vos coordonnées de livraison. Un récapitulatif avec le prix total est affiché avant la validation finale. Après la commande, un numéro de commande vous est communiqué et nous vous contactons par téléphone pour la confirmer. Nous pouvons refuser ou annuler une commande en cas de coordonnées erronées ou d’abus manifeste.' },
        { heading: '5. Paiement', text: 'Le paiement s’effectue uniquement à la livraison, en espèces, directement auprès du livreur, pour le montant total indiqué sur la commande. Aucun paiement en ligne n’est demandé sur le site.' },
        { heading: '6. Livraison', text: `Nous livrons partout au Maroc dans un délai indicatif de 2 à 5 jours ouvrés après confirmation de la commande. Les frais de livraison sont de ${mad(config.shippingFee)}; ils sont offerts à partir de ${mad(config.freeShippingThreshold)} d’achats. Merci de vérifier l’état du colis à la réception et de signaler immédiatement tout dommage au livreur.` },
        { heading: '7. Droit de rétractation', text: 'Conformément à la loi n° 31-08, vous disposez d’un délai de 7 jours à compter de la réception de votre commande pour vous rétracter, sans avoir à justifier votre décision.\nPour l’exercer, contactez-nous par e-mail ou par téléphone en indiquant votre numéro de commande, puis renvoyez le produit non ouvert, dans son emballage d’origine. Les frais de retour sont à la charge du Client, sauf produit défectueux ou non conforme. Nous remboursons les sommes versées dans un délai maximum de 15 jours à compter de la rétractation.\nPour des raisons d’hygiène, un produit cosmétique ou alimentaire ouvert ou utilisé ne peut pas être repris, sauf défaut.' },
        { heading: '8. Produit défectueux ou non conforme', text: 'Si vous recevez un produit abîmé, défectueux ou différent de votre commande, contactez-nous dans les meilleurs délais avec une photo. Nous le remplaçons ou le remboursons.' },
        { heading: '9. Réclamations', text: `Pour toute question ou réclamation: ${contactLine}. Nous répondons dans les meilleurs délais.` },
        { heading: '10. Données personnelles', text: 'Le traitement de vos données est décrit dans notre politique de confidentialité.' },
        { heading: '11. Droit applicable', text: 'Les présentes conditions sont soumises au droit marocain. À défaut d’accord amiable, les tribunaux marocains sont compétents.' },
      ],
    },

    confidentialite: {
      title: 'Politique de confidentialité',
      description: `Comment ${b.name} collecte, utilise et protège vos données personnelles (loi 09-08).`,
      sections: [
        { heading: 'Responsable du traitement', text: `${b.name}${b.legalForm ? `, ${b.legalForm}` : ''}, ${v(b.address)}, ${b.city}. Contact: ${contactLine}.` },
        { heading: 'Données collectées', text: 'Lorsque vous passez commande, nous collectons: votre nom, votre numéro de téléphone, votre adresse et votre ville de livraison, votre adresse e-mail (facultative) et le contenu de votre commande. Votre panier est conservé uniquement dans votre navigateur (stockage local) avant la commande.' },
        { heading: 'Pourquoi nous les utilisons', text: 'Ces données servent à traiter, confirmer et livrer votre commande, à vous contacter à son sujet, à gérer d’éventuelles réclamations et à respecter nos obligations légales et comptables. Nous ne les utilisons pas pour de la publicité et nous ne les vendons pas.' },
        { heading: 'Qui peut y accéder', text: 'Seules les personnes qui gèrent les commandes y accèdent, ainsi que le transporteur qui livre votre colis et nos prestataires techniques (hébergement, envoi d’e-mails et de notifications), qui agissent pour notre compte.' },
        { heading: 'Durée de conservation', text: 'Nous conservons les données de commande le temps nécessaire à la gestion de la commande, des réclamations et au respect des obligations légales et comptables.' },
        { heading: 'Vos droits', text: `Conformément à la loi n° 09-08 relative à la protection des personnes physiques à l’égard du traitement des données à caractère personnel, vous disposez d’un droit d’accès, de rectification et d’opposition. Pour l’exercer, écrivez-nous: ${contactLine}. Vous pouvez aussi saisir la Commission nationale de contrôle de la protection des données à caractère personnel (CNDP).` },
        { heading: 'Cookies et stockage local', text: 'Ce site n’utilise ni cookie publicitaire ni outil de mesure d’audience. Il enregistre uniquement votre panier dans le stockage local de votre navigateur, ce qui est nécessaire à son fonctionnement.' },
        { heading: 'Déclaration CNDP', text: `Traitement déclaré auprès de la CNDP sous la référence: ${v(b.cndp)}.` },
      ],
    },
  };
}
