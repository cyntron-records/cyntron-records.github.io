// Starter prices and package contents for the Cover Studio Premium page (#/cover-premium).
// Softmap can change prices, delivery times or contents here; the page, the order
// form and the order endpoint all read this one list.
// The free Cover Studio templates stay free and are not part of these packages.
export type CoverPackage = {
  id: string;
  name: string;
  priceUsd: number;
  blurb: string;
  includes: string[];
  delivery: string;
  featured?: boolean;
};

export const COVER_SEND = [
  'Artist name',
  'Track title',
  'Style notes',
  'Reference images (or links to them)',
  'Release date',
];

export const COVER_PACKAGES: CoverPackage[] = [
  {
    id: 'custom',
    name: 'Custom pack',
    priceUsd: 40,
    blurb: 'Three custom cover options made by the label team, ready for release day.',
    includes: [
      '3 custom covers made by the label',
      'Your pick ready to use',
    ],
    delivery: 'Within 2 business days after we get your details and references.',
  },
  {
    id: 'animated',
    name: 'Animated cover',
    priceUsd: 70,
    blurb: 'A custom cover plus a short looping animated version for stories and reels.',
    includes: [
      'Custom cover made by the label',
      'Short looping animated version for stories and reels',
    ],
    delivery: 'Within 3 business days after we get your details and references.',
    featured: true,
  },
  {
    id: 'print',
    name: 'Print ready',
    priceUsd: 100,
    blurb: 'A custom cover ready for print, with a sleeve version for vinyl and CD.',
    includes: [
      'Custom cover made by the label',
      '3000 × 3000 print-ready file',
      'Vinyl / CD sleeve version',
    ],
    delivery: 'Within 5 business days after we get your details and references.',
  },
];
