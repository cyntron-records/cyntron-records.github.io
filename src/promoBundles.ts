// Starter prices and bundle contents for the Promo Bundles page (#/promo).
// Softmap can change prices, delivery times or contents here; the page, the order
// form and the order endpoint all read this one list.
export type PromoBundle = {
  id: string;
  name: string;
  priceUsd: number;
  blurb: string;
  includes: string[];
  delivery: string;
  featured?: boolean;
};

export const PROMO_SEND = [
  'The finished track (a private link we can open)',
  'Cover art (square, 3000 × 3000 pixels or more)',
  'Release date',
  'Artist name',
];

export const PROMO_BUNDLES: PromoBundle[] = [
  {
    id: 'basic',
    name: 'Basic',
    priceUsd: 25,
    blurb: 'A clean launch day post and one link to every music platform.',
    includes: [
      'Out Now poster',
      'Smart link page',
    ],
    delivery: 'Within 2 business days after we get your files.',
  },
  {
    id: 'plus',
    name: 'Plus',
    priceUsd: 60,
    blurb: 'Everything in Basic, plus a short promo clip for vertical and square feeds.',
    includes: [
      'Out Now poster',
      'Smart link page',
      'Promo loop clip',
    ],
    delivery: 'Within 3 business days after we get your files.',
    featured: true,
  },
  {
    id: 'full',
    name: 'Full',
    priceUsd: 120,
    blurb: 'The complete release push, from animated art to a playlist pitch.',
    includes: [
      'Out Now poster',
      'Smart link page',
      'Promo loop clip',
      'Animated cover (Cover Studio)',
      'Pinned story',
      'Playlist pitch',
    ],
    delivery: 'Within 5 business days after we get your files.',
  },
];
