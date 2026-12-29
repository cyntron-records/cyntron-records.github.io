// Starter prices and service details for the Label Services page (#/services).
// Softmap can change prices, delivery times or contents here; the page, the
// booking form and the request endpoint all read this one list.
export type LabelService = {
  id: string;
  name: string;
  priceUsd: number;
  unit: string;
  blurb: string;
  includes: string[];
  delivery: string;
  featured?: boolean;
};

export const LABEL_SERVICES: LabelService[] = [
  {
    id: 'priority-release-slot',
    name: 'Priority release slot',
    priceUsd: 50,
    unit: 'one release',
    blurb: 'A guaranteed release Friday slot, with the label team handling the full release checklist.',
    includes: [
      'Guaranteed release Friday slot',
      'Full checklist handling: ISRC, metadata, DSP upload, pre-save and post',
    ],
    delivery: 'Book at least 7 days before the release Friday.',
    featured: true,
  },
  {
    id: 'mix-master',
    name: 'Mix and master',
    priceUsd: 80,
    unit: 'per track',
    blurb: 'Your track mixed and mastered by the label producers, ready for release.',
    includes: [
      'Mix and master by the label producers',
      'Release-ready master file',
    ],
    delivery: 'Within 4 business days after we get your track.',
  },
  {
    id: 'ar-feedback',
    name: 'A&R feedback',
    priceUsd: 20,
    unit: 'per demo',
    blurb: 'A short written report on your demo from the label A&R team.',
    includes: [
      'Short written report by email',
      'Clear notes on what works and what to improve',
    ],
    delivery: 'Within 3 business days after we get your demo link.',
  },
  {
    id: 'epk-build',
    name: 'Artist page / EPK build',
    priceUsd: 120,
    unit: 'one page',
    blurb: 'One artist page built from the label hub template, ready to share as your EPK.',
    includes: [
      'One page built from the label hub template',
      'Bio, links and releases on one page',
      'Ready-to-share link',
    ],
    delivery: 'Within 5 business days after we get your details and links.',
  },
  {
    id: 'distribution-setup',
    name: 'Distribution setup help',
    priceUsd: 60,
    unit: 'one-time setup',
    blurb: 'One-time setup help on Labelcaster or Vast, with your metadata and ISRC blocks ready.',
    includes: [
      'One-time setup on Labelcaster or Vast',
      'Metadata blocks filled in',
      'ISRC blocks set up',
    ],
    delivery: 'Within 3 business days after we get your details.',
  },
  {
    id: 'playlist-pitching',
    name: 'Playlist pitching',
    priceUsd: 40,
    unit: 'per campaign',
    blurb: 'Your track pitched to funk and phonk playlists for 14 days.',
    includes: [
      'Pitching to funk and phonk playlists',
      '14 days of active pitching',
      'Short result note at the end',
    ],
    delivery: 'Pitching runs for 14 days after we get your track.',
  },
];
