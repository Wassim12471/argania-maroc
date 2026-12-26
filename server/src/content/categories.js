// Catégories du catalogue (source unique pour l'API, le SEO et le seed)
export const CATEGORIES = [
  {
    slug: 'huiles',
    name: 'Huiles d’argan et huiles végétales',
    short: 'Huiles',
    description:
      'Huile d’argan cosmétique, huile de figue de barbarie, huile de nigelle: des huiles pures pressées à froid pour la peau, le corps et les cheveux.',
  },
  {
    slug: 'soins-visage',
    name: 'Soins du visage',
    short: 'Visage',
    description:
      'Crème, sérum, eau de rose et baume à lèvres: des soins du visage naturels inspirés des rituels de beauté marocains.',
  },
  {
    slug: 'corps-et-bain',
    name: 'Corps et hammam',
    short: 'Corps & hammam',
    description:
      'Savon noir beldi, ghassoul et beurre corps à l’argan pour recréer le rituel du hammam à la maison.',
  },
  {
    slug: 'cheveux',
    name: 'Soins des cheveux',
    short: 'Cheveux',
    description:
      'Masque nourrissant à l’argan et henné naturel du Maroc pour des cheveux souples et brillants.',
  },
  {
    slug: 'alimentaire',
    name: 'Produits alimentaires à l’argan',
    short: 'Alimentaire',
    description:
      'Huile d’argan alimentaire toastée et amlou artisanal: les saveurs du Sud marocain pour votre table.',
  },
];

export const categoryBySlug = (slug) => CATEGORIES.find((c) => c.slug === slug);
