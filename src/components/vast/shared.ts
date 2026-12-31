// Shared types and helpers for the Label ops > Distribution Vast workspace.

export type VastVersion = { title?: string; name: string; audio?: string; audioUpload?: string; audioFile?: string };
export type VastTrack = {
  title: string; artist: string; artists?: string[]; audio?: string; audioUpload?: string; audioFile?: string;
  producer?: string; composer?: string; lyricsLanguage?: string; explicit?: boolean; versions?: VastVersion[];
};
export type VastJob = {
  id: string; label: string; releaseTitle: string; genre: string; releaseDate: string; backCatalog: boolean;
  extraDetails: string; coverPath: string; coverUpload: string; coverFile: string; artistEmails: Record<string, string>;
  tracks: VastTrack[]; status: string; log: string; error: string;
  submitRequested: boolean; submitStatus: string; submitError: string; result: string; vastReleaseId: string;
  hasFillShot: boolean; hasSubmitShot: boolean; createdAt: string; updatedAt: string;
};
export type VastWatcher = { paired: boolean; host: string; lastSeen: string | null; online: boolean };
export type VastAction = {
  id: string; kind: string; payload: any; status: 'queued' | 'running' | 'done' | 'error';
  result: string; error: string; createdAt: string; updatedAt: string;
};
export type VastSigArtist = { name: string; covered: boolean; signed: boolean; signerName: string; email: string; sentAt: number | null };
export type VastSignatures = {
  ownLabel: boolean; labelName: string; complete: boolean;
  owner: { name: string; signed: boolean; signerName: string; coversArtist: string } | null;
  artists: VastSigArtist[];
};
export type VastRelease = {
  id: string; title: string; labelName: string; status: string; statusNote: string; releaseDate: string;
  trackCount: number; upc: string; createdAt: string | null; signatures: VastSignatures | null;
};
export type VastArtist = { id: string; name: string; spotify: string; apple: string };
export type VastEarnings = {
  currency: string; earnedCents: number; paidCents: number; sendingCents: number; balanceCents: number;
  minPayoutCents: number; connect: string; stripeEnabled: boolean;
};
export type VastBilling = { enabled: boolean; subscribed: boolean; subscription: { status: string; plan: string } | null };
export type VastAccount = { name: string; email: string; plan: string; emailVerified: boolean; createdAt: string | null };
export type VastTicket = {
  id: string; number: number; topic: string; status: string; messageCount: number;
  createdAt: string | null; updatedAt: string | null;
};
export type VastData = {
  jobs: VastJob[]; artists: string[]; artistList: VastArtist[]; releases: VastRelease[];
  earnings: VastEarnings | null; billing: VastBilling | null; account: VastAccount | null; tickets: VastTicket[];
  syncedAt: string | null; actions: VastAction[]; watcher: VastWatcher;
};
export type QueueAction = (path: string, body: any) => Promise<VastAction>;

export const VAST_APP = 'https://www.vast.audio/app';
export const SUPPORT_TOPICS = ['Release status', 'Royalties and payouts', 'Cover art or audio files', 'Artist profiles', 'Plan and billing', 'Something else'];

export const STATUS_LABEL: Record<string, string> = {
  queued: 'Draft', filling: 'Filling on Vast…', ready: 'Ready — check the screenshot', error: 'Error',
  submitting: 'Submitting to Vast…', submitted: 'Submitted', submit_error: 'Submit failed',
};

export const chipClass = (status: string) =>
  status === 'ready' ? 'vw-chip vw-chip--warn'
    : status === 'submitted' || status === 'complete' ? 'vw-chip vw-chip--ok'
      : status === 'error' || status === 'submit_error' ? 'vw-chip vw-chip--err'
        : status === 'filling' || status === 'submitting' ? 'vw-chip vw-chip--busy' : 'vw-chip';

export const jobTitle = (job: VastJob) => job.releaseTitle || job.tracks[0]?.title || job.label;
export const when = (value?: string | number | null) => {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString();
};
export const day = (value?: string | number | null) => {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString();
};
export const money = (cents: number, currency: string) => {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: currency || 'USD' }).format((Number(cents) || 0) / 100);
  } catch {
    return ((Number(cents) || 0) / 100).toFixed(2) + ' ' + (currency || 'USD');
  }
};
export const actionTitle = (a: VastAction) => {
  const p = a.payload || {};
  if (a.kind === 'artist_add') return 'Add artist “' + (p.name || '') + '”';
  if (a.kind === 'artist_update') return 'Update artist “' + (p.name || '') + '”';
  if (a.kind === 'artist_remove') return 'Remove artist “' + (p.name || '') + '”';
  if (a.kind === 'signature_invite') return 'Send signature link to ' + (p.artistName || '') + (p.email ? ' (' + p.email + ')' : '');
  if (a.kind === 'support_message') return 'Send support message: ' + (p.topic || '');
  return a.kind;
};

export const VAST_GENRES = ['Acid House','Acoustic','African','Afro House','Alternative','Alternative/Rock','Amapiano','Ambient/New Age','Bar Jazz','Bass House','Blues','Children','Chill Out','Christian & Gospel','Classical','Classical/Piano','Cocktail','Country','Dance','Breakbeat','Breaks','House','Techno','Trance','Dancehall','Deep House','Deep Tech','Downtempo','Drift Phonk','Drill','Drum & Bass','Dubstep','Easy Listening','Electro House','Electronic','Ambient','EDM','Electro','Electronica','Experimental','Electronic/Dance','Electronic/Drum & Bass','Electronic/House','Electronic/Indie Dance','Electronic/Pop','Folk','Future Bass','Future House','Grime','Hard Rock','Hard Techno','Heavy Metal','Highlife','Hip-Hop/Rap','Hiplife','Holiday','Christmas','Indie Rock','Indie-Pop','Inspirational','Jazz','Latin','Regional Mex','Salsa','Lo-fi','Mandopop','Melodic House','Melodic Techno','Modern Compositions','Neo Classical','New Age','Nu Disco','Phonk','Piano','Pop','Adult Contem','K-Pop','Pop/Rock','Soft Rock','Psy-Trance','Punk','R&B/Soul','Funk','Rap','Reggae','Reggaeton','Rock','Metal',"Rock 'n' Roll",'Rock/Progressive','Singer/Songwriter','Soundtrack','Spoken Word','Synthwave','Tango','Tech-House','Trap','Vocal/Nostalgia','World','Afrobeat','World/African','Progressive House','3-Step','Gqom','UK Garage','Baile Funk','Hypnotic Trance','Latin Urban','Hyperpop','Indian','Hindustani Classical','Carnatic Classical','Bhangra','Lavani','Indian Folk','No Beat','Bhakti','Devotional','Bossa Nova','Funky House','Shoegaze','Grunge','Driving Techno','Peak Time Techno','Xigaza','Lekompo','Amadamara'];
export const VAST_LANGS = ['Instrumental (no lyrics)','English','Spanish','French','Portuguese','German','Italian','Dutch','Swedish','Danish','Norwegian','Polish','Czech','Romanian','Greek','Catalan','Russian','Ukrainian','Hindi','Bengali','Punjabi','Urdu','Persian','Afrikaans','Japanese','Korean','Chinese','Arabic','Hebrew','Hausa','Amharic','Somali','Turkish','Swahili','Yoruba','Igbo','Zulu','Xhosa','Shona','Southern Sotho','Tswana','Thai','Vietnamese','Indonesian','Tagalog','Tamil','Telugu','Hungarian','Finnish'];
