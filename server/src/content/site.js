// Contenu éditorial du site. Il sert au rendu React ET au SEO/GEO côté serveur
// (FAQ en JSON-LD, page "À propos", llms.txt).

import { config } from '../config.js';

const b = config.business;

export const SITE = {
  name: b.name,
  tagline: 'Huile d’argan et cosmétiques naturels du Maroc',
  description:
    `${b.name} vend en ligne de l’huile d’argan pure, des soins naturels du visage, du corps et des cheveux, et des produits à l’argan, avec paiement à la livraison partout au Maroc.`,
  email: b.email,
  phone: b.phone,
  city: b.city,
  country: 'MA',
};

// Réglages publics utiles au navigateur (frais de livraison, contact)
export const shopPublicConfig = () => ({
  shippingFee: config.shippingFee,
  freeShippingFrom: config.freeShippingThreshold,
  phone: b.phone,
  email: b.email,
  whatsapp: b.whatsapp,
  businessName: b.name,
});

export const FAQ = [
  {
    q: 'Quelle est la différence entre l’huile d’argan cosmétique et alimentaire ?',
    a: 'L’huile d’argan cosmétique est pressée à partir d’amandons crus et n’a presque pas d’odeur. Elle s’applique sur la peau et les cheveux. L’huile d’argan alimentaire est pressée à partir d’amandons torréfiés, ce qui lui donne un goût de noisette. Elle s’utilise en cuisine, par exemple dans les salades, les tajines ou l’amlou.',
  },
  {
    q: 'Comment reconnaître une huile d’argan pure ?',
    a: 'Une huile d’argan pure a une seule mention dans sa liste d’ingrédients: Argania Spinosa Kernel Oil. Elle est vendue dans un flacon en verre teinté. Sa couleur est dorée, sa texture légèrement épaisse et elle pénètre la peau sans la laisser grasse. Un prix très bas doit alerter, car il faut de nombreux fruits et plusieurs heures de travail pour obtenir un seul litre d’huile.',
  },
  {
    q: 'Comment utiliser l’huile d’argan sur la peau et les cheveux ?',
    a: 'Sur le visage et le corps, appliquez 3 à 4 gouttes sur peau propre et humide, matin ou soir. Sur les cheveux, déposez quelques gouttes sur les longueurs et les pointes, sur cheveux secs ou humides. Faites d’abord un test sur une petite zone de peau en cas de peau sensible.',
  },
  {
    q: 'Quels sont les délais et les frais de livraison au Maroc ?',
    a: `Nous livrons dans tout le Maroc en 2 à 5 jours ouvrés. La livraison coûte ${config.shippingFee} MAD et elle est offerte dès ${config.freeShippingThreshold} MAD d’achats.`,
  },
  {
    q: 'Comment payer ma commande ?',
    a: 'Le paiement se fait à la livraison, en espèces, directement auprès du livreur. Aucune carte bancaire n’est demandée sur le site.',
  },
  {
    q: 'Puis-je retourner un produit ?',
    a: 'Oui. Vous disposez de 7 jours à compter de la réception pour vous rétracter, conformément à la loi marocaine n° 31-08. Le produit doit être renvoyé non ouvert, dans son emballage d’origine. Un produit abîmé ou qui ne correspond pas à votre commande est repris ou remplacé: contactez-nous rapidement. Les détails sont dans nos conditions générales de vente.',
  },
];

export const ABOUT = {
  title: `À propos de ${b.name}`,
  sections: [
    {
      heading: 'Notre histoire',
      text: `${SITE.name} est née d’une idée simple: faire connaître les trésors naturels du Maroc, en commençant par l’arganier. Cet arbre pousse presque uniquement dans le sud-ouest du pays, et l’UNESCO a classé son territoire en réserve de biosphère. Nous sélectionnons des produits simples, avec peu d’ingrédients et une origine claire.`,
    },
    {
      heading: 'Notre sélection',
      text: 'Nos huiles sont pressées à froid. Nos soins contiennent des ingrédients d’origine naturelle. Chaque fiche produit indique la composition, la contenance et la façon de l’utiliser, afin que vous sachiez exactement ce que vous achetez.',
    },
    {
      heading: 'Un travail avec des coopératives',
      text: 'L’huile d’argan est traditionnellement produite par des coopératives de femmes de la région d’Essaouira et d’Agadir. Nous privilégions ces circuits courts pour que la valeur reste sur place.',
    },
    {
      heading: 'Livraison et paiement',
      text: 'Nous livrons partout au Maroc et vous payez à la réception de votre colis. Notre équipe vous appelle pour confirmer chaque commande.',
    },
  ],
};
