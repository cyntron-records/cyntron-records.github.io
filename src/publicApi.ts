// Shared reader for the public catalogue, plans and stats API.
// One in-memory cache (60 seconds) serves every page that shows this data.
// Failures never throw to the UI: callers get null and show their own message.

export const PUBLIC_API_BASE = 'https://sailboat-distro-backend-api.onrender.com';

const CACHE_TTL_MS = 60_000;
const REQUEST_TIMEOUT_MS = 15_000;

export interface Plan {
  id?: string;
  name: string;
  price: number;
  royaltyShare: number;
  trackLimit: number | null;
  releaseLimit: number | null;
  releaseWindowDays: number | null;
  artistLimit: number | null;
  releaseLeadDays: number | null;
  features?: string[];
}

export interface PlansResponse {
  currency?: string;
  plans: Plan[];
}

export interface CatalogueRelease {
  id: string | number;
  slug: string;
  title: string;
  artist: string;
  label?: string;
  genre?: string;
  releaseDate?: string;
  coverUrl?: string;
  smartLink: string;
  storesCount?: number;
  trackCount?: number;
}

export interface CatalogueResponse {
  total: number;
  limit: number;
  offset: number;
  releases: CatalogueRelease[];
}

export interface PublicStats {
  liveReleases: number;
  artists: number;
  stores: number;
}

export interface ReleaseTrack {
  title: string;
  duration?: string | number | null;
  isrc?: string | null;
}

export interface ReleaseDetail extends CatalogueRelease {
  tracks?: ReleaseTrack[];
  credits?: unknown;
}

type CacheEntry = { at: number; data: unknown };

const cache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<unknown>>();

/** GET a public path. Returns null on any failure. Successful answers are kept for 60 seconds. */
export function publicGet<T = unknown>(path: string): Promise<T | null> {
  const now = Date.now();
  const cached = cache.get(path);
  if (cached && now - cached.at < CACHE_TTL_MS) return Promise.resolve(cached.data as T | null);

  const pending = inflight.get(path);
  if (pending) return pending as Promise<T | null>;

  const run = (async (): Promise<T | null> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const res = await fetch(`${PUBLIC_API_BASE}${path}`, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (!res.ok) return null;
      const data = (await res.json()) as T;
      cache.set(path, { at: Date.now(), data });
      return data;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
      inflight.delete(path);
    }
  })();

  inflight.set(path, run);
  return run;
}

export const getPlans = async (): Promise<PlansResponse | null> => {
  const data = await publicGet<PlansResponse>('/api/public/plans');
  return data && Array.isArray(data.plans) ? data : null;
};

export const getStats = () => publicGet<PublicStats>('/api/public/stats');

export const getCatalogue = async (limit = 50): Promise<CatalogueRelease[] | null> => {
  const data = await publicGet<CatalogueResponse>(`/api/public/catalogue?limit=${limit}&offset=0`);
  if (!data || !Array.isArray(data.releases)) return null;
  return data.releases.filter((item) => item && typeof item.slug === 'string' && item.slug);
};

export const getRelease = async (slug: string): Promise<ReleaseDetail | null> => {
  if (!slug) return null;
  const data = await publicGet<ReleaseDetail>(`/api/public/catalogue/${encodeURIComponent(slug)}`);
  return data && typeof data === 'object' && typeof data.slug === 'string' ? data : null;
};

/** "3:45" style length from seconds, a numeric string or an already formatted value. */
export const formatDuration = (value?: string | number | null) => {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'string') {
    const text = value.trim();
    if (!text) return '';
    if (text.includes(':')) return text;
    const iso = text.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
    if (iso) {
      const seconds = Number(iso[1] || 0) * 3600 + Number(iso[2] || 0) * 60 + Number(iso[3] || 0);
      return formatSeconds(seconds);
    }
    const numeric = Number(text);
    if (!Number.isFinite(numeric)) return text;
    return formatSeconds(numeric);
  }
  if (!Number.isFinite(value)) return '';
  return formatSeconds(value);
};

const formatSeconds = (total: number) => {
  const seconds = Math.max(0, Math.round(total));
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
};
