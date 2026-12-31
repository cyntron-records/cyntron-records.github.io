// Paid services sold by Cyntron Records (ideas list: docs/money-ideas-2.md).
// The site and the API both read this list, so the price shown is the price saved.

export type PaidService = {
  id: string;
  name: string;
  priceUsd: number;
  priceNote: string;
  /** One line the buyer reads first. */
  tagline: string;
  /** What the buyer gets. */
  includes: string[];
  /** Short "how it works" list, in buyer words. */
  steps: string[];
  /** Delivery time after the order is confirmed. */
  delivery: string;
  /** What the buyer should send with the order. */
  sendHint: string;
  /** Extra note shown on the idea page and in the order form. */
  note?: string;
  /** Card tag, if any. */
  tag?: string;
  /** False when the idea cannot take orders yet (show a contact button instead). */
  orderable: boolean;
  /** Why orders are closed, for contact-only ideas. */
  contactReason?: string;
  /** Placeholder for the notes box. */
  notesPlaceholder: string;
};

export const PAID_SERVICES: PaidService[] = [
  {
    id: 'sped-up-edit',
    name: 'Sped-Up / Hook Edit',
    priceUsd: 15,
    priceNote: 'per track · 2 for $25',
    tagline: 'A 30–45 second short-video edit cut on your best hook, sped up or bass-boosted, with a clean fade in and out.',
    includes: ['One 30–45s hook edit', 'Sped up OR bass-boosted (you pick one)', 'Clean fade in and out', 'WAV + 320 kbps MP3'],
    steps: [
      'Send your track link and pick sped-up or bass-boosted.',
      'A label producer cuts the best 30–45 seconds and masters the edit.',
      'You get a download link with WAV and MP3, usually in 2 days.',
    ],
    delivery: '2 days',
    sendHint: 'Your track link (SoundCloud, Drive or any download link) and which version you want.',
    notesPlaceholder: 'Which part of the track is the hook? Sped up or bass-boosted?',
    tag: 'Start here',
    orderable: true,
  },
  {
    id: 'first-press',
    name: 'First Press feature',
    priceUsd: 20,
    priceNote: 'per release',
    tagline: 'A short written article (about 250 words) about your release on a Cyntron First Press page, plus one post from the Cyntron accounts.',
    includes: ['A First Press page with cover, stream link and credits', 'About 250 words written by the A&R team', 'One post from the Cyntron accounts', 'A page link for your bio and stories'],
    steps: [
      'Send your cover, stream link, credits and a short story behind the release.',
      'The team writes a 250-word article and builds your First Press page.',
      'We send the page link and post it from the Cyntron accounts, usually in 3 days.',
    ],
    delivery: '3 days',
    sendHint: 'Cover link, stream link, credits and a few lines about the release.',
    notesPlaceholder: 'Release name, credits, story behind the track, links to cover and stream.',
    tag: 'Start here',
    orderable: true,
  },
  {
    id: 'cover-template-pack',
    name: 'Cover Template Pack',
    priceUsd: 12,
    priceNote: 'one-time · 15 designs',
    tagline: '15 cover designs from Cover Studio as offline files: PNG backgrounds plus an editable file for each design.',
    includes: ['15 designs in 3000×3000 and 1080×1080', 'PNG backgrounds plus an editable file per design', 'Works without the website or an account', 'Use the designs again and again'],
    steps: [
      'Order the pack with your name and email.',
      'We send the download folder after payment is confirmed.',
      'Unzip and edit the text fields offline, in any design app.',
    ],
    delivery: 'Sent after payment',
    sendHint: 'Nothing else is needed. We send the download folder to your email.',
    notesPlaceholder: 'Anything we should know? (For example which genres you release.)',
    tag: 'Start here',
    orderable: true,
  },
  {
    id: 'discord-hub',
    name: 'Discord Release Hub setup',
    priceUsd: 30,
    priceNote: 'one-time · artist or small label',
    tagline: 'We set up your Discord server or release channel: channels, roles, drop posts and a demo channel, with a one-page handover guide.',
    includes: ['Channels and roles for releases, demos and fans', 'Announcement channel linked to the Out Now poster', 'Demo channel linked to the Cyntron submit page', 'One-page handover guide'],
    steps: [
      'Tell us about your server or channel and what you want it to do.',
      'We build it from a saved template: channels, roles, announcements and demo drop.',
      'We hand it over with a one-page guide, usually in 3–5 days.',
    ],
    delivery: '3–5 days',
    sendHint: 'Your Discord invite link (or say you need a new server) and the roles you want.',
    note: 'You need your own free Discord server. We build on it or send a template.',
    notesPlaceholder: 'Your Discord invite, your artist or label name, and what channels or roles you need.',
    orderable: true,
  },
  {
    id: 'producer-tag',
    name: 'Producer Tag / Audio ID',
    priceUsd: 15,
    priceNote: '3 tags · 6 tags for $25',
    tagline: 'Three short vocal tags (2–3 seconds) for the start of your tracks and beat previews: clean, hard, and whispered or pitched.',
    includes: ['Clean tag', 'Hard tag', 'Whispered or pitched tag', 'WAV + MP3 of each tag'],
    steps: [
      'Tell us the name to say and pick the 3-tag or 6-tag set.',
      'A label member records one clean line; a producer cuts the variants.',
      'You get WAV and MP3 files for every tag, usually in 2 days.',
    ],
    delivery: '2 days',
    sendHint: 'Nothing to send. Tell us the name to say in the notes box.',
    note: 'We record with a label member voice. Tell us the name to say: yours, or your label name.',
    notesPlaceholder: 'Name to say, and whether you want 3 tags ($15) or 6 tags ($25).',
    orderable: true,
  },
  {
    id: 'tiktok-clip-pack',
    name: 'TikTok Clip Pack',
    priceUsd: 15,
    priceNote: '3 clips · 6 clips for $25',
    tagline: 'Three vertical 10–15 second clips cut to the hook, made from your visualizer or promo loop, with your cover and track name on screen.',
    includes: ['3 vertical 9:16 clips', 'Cover and track name on screen', 'Ready for TikTok, Reels and Shorts', 'Cut from the topo visualizer or promo loop'],
    steps: [
      'Send your track link and any visualizer or cover link you have.',
      'We run the track through the topo visualizer and cut 3 (or 6) hook clips.',
      'You get the clips in a download folder, usually in 2 days.',
    ],
    delivery: '2 days',
    sendHint: 'Track link, plus a visualizer or cover link if you have one.',
    note: 'If you do not have a visualizer, we use the topo visualizer for you.',
    notesPlaceholder: 'Track name, visualizer or cover links, and whether you want 3 clips ($15) or 6 clips ($25).',
    orderable: true,
  },
  {
    id: 'lyric-video',
    name: 'Lyric Video (vertical)',
    priceUsd: 20,
    priceNote: 'per track',
    tagline: 'One vertical 9:16 lyric video in the topo visualizer style: cover art background, track title and timed lyric lines.',
    includes: ['Vertical MP4 in 9:16', 'Cover art background and track title', 'Timed lyric lines from your text', '320 kbps audio'],
    steps: [
      'Send your track link and paste your lyrics in the notes box.',
      'We build the vertical visualizer with your cover and timed lyric cards.',
      'You get the MP4 download link, usually in 3 days.',
    ],
    delivery: '3 days',
    sendHint: 'Track link and cover art link. Paste the lyrics in the notes box (or send them after you order).',
    notesPlaceholder: 'Track name, cover link and the full lyrics for the video.',
    orderable: true,
  },
  {
    id: 'qa-check',
    name: 'Release QA Check',
    priceUsd: 10,
    priceNote: 'per release · before upload',
    tagline: 'We check your release package before you press upload: title, credits, cover size, ISRC, genre and a tested Smart Link.',
    includes: ['A 24-hour check of your release info', 'A fixed metadata sheet', 'A short list of things to change', 'A tested Smart Link'],
    steps: [
      'Send your release info: title, artist, credits, artwork, ISRC, genre, language and links.',
      'A staff member checks spelling, artwork size and format, credits, ISRC and your Smart Link.',
      'Within 24 hours you get a fixed metadata sheet and a short fix list. No upload.',
    ],
    delivery: 'Within 24 hours',
    sendHint: 'Links to your artwork and track, plus your release details in the notes box.',
    note: 'No upload. We only check and send back fixes.',
    notesPlaceholder: 'Title, artist, credits, ISRC, genre, language, release date, artwork and track links.',
    orderable: true,
  },
  {
    id: 'caption-pack',
    name: 'Caption Pack',
    priceUsd: 5,
    priceNote: 'per release · add to any other order for $3',
    tagline: '10 ready captions for your release: 5 English and 5 Brazilian Portuguese, with hashtags, plus a pinned-comment version.',
    includes: ['5 English captions', '5 Portuguese (BR) captions', 'Hashtags for your genre', '1 boosted pinned-comment version'],
    steps: [
      'Send your release title, artist name and genre with your order.',
      'We write 10 captions (5 EN, 5 PT-BR) with hashtags and a pinned comment.',
      'You get a text file by email, usually within 1 day. $3 when added to another order.',
    ],
    delivery: 'Within 1 day',
    sendHint: 'Release title, artist name and genre. Put them in the notes box.',
    notesPlaceholder: 'Release title, artist name and genre (for example funk, phonk, trap).',
    orderable: true,
  },
  {
    id: 'distro-fix',
    name: 'Distro Fix (already-released track)',
    priceUsd: 25,
    priceNote: 'per release · contact first',
    tagline: 'Fix a live track with a wrong artist name, title, credit, cover or audio file. We send a corrected release to the distributor.',
    includes: ['A corrected release sent to the distributor', 'Fix for one metadata error OR one replacement file', 'We tell you the result from the distributor', 'A check before you pay anything'],
    steps: [
      'Contact us with your track link and what is wrong.',
      'We check with the distributor what can be changed and if a fee applies.',
      'If the fix is possible, we send the corrected release, usually in 3–5 days after approval.',
    ],
    delivery: 'Confirmed first, then 3–5 days after approval',
    sendHint: 'Track link and what needs to change.',
    note: 'We are confirming edit and re-delivery limits with Labelcaster. Orders are closed until that is confirmed, so no checkout is shown.',
    orderable: false,
    contactReason: 'Distro Fix takes no orders yet: we are confirming edit and re-delivery limits (and any distributor fee) with Labelcaster. Contact us first, and we tell you if the fix is possible before any payment.',
    notesPlaceholder: '',
    tag: 'Contact first',
  },
  {
    id: 'label-starter-kit',
    name: 'Label Starter Kit',
    priceUsd: 19,
    priceNote: 'one-time · download folder',
    tagline: 'One download folder for a new small label: tracker sheet, checklist, cover templates, poster and caption guide, and setup guides.',
    includes: ['Copy of the release tracker sheet', 'One-page release checklist', '10 cover templates from the Cover Template Pack', 'Out Now poster and caption guide', 'Short guide to Smart Links and a demo form'],
    steps: [
      'Order the kit with your name and email.',
      'We send the download folder after payment is confirmed.',
      'Use the tracker, checklist, templates and guides for every release.',
    ],
    delivery: 'Sent after payment',
    sendHint: 'Nothing else is needed. We send the download folder to your email.',
    note: 'This is a copy of the files for your own drive. It does not include access to the Cyntron database or the monthly white-label hub.',
    notesPlaceholder: 'Your label name and what you need first (optional).',
    orderable: true,
  },
];

export const PAID_ORDER_STATUSES = ['New', 'In progress', 'Delivered', 'Cancelled'] as const;
export type PaidOrderStatus = (typeof PAID_ORDER_STATUSES)[number];

export const paidServiceById = (id: string) => PAID_SERVICES.find((item) => item.id === id);

// Client-side file limits for paid service orders (same limits as the API).
export const PAID_FILE_LIMIT = 3;
export const PAID_FILE_MAX_BYTES = 15 * 1024 * 1024;
export const PAID_FILE_ACCEPT = '.png,.jpg,.jpeg,.webp,.gif,.pdf,.zip,.txt,.doc,.docx,.wav,.mp3,.m4a,.mp4,.mov';
export const PAID_FILE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'pdf', 'zip', 'txt', 'doc', 'docx', 'wav', 'mp3', 'm4a', 'mp4', 'mov'];
