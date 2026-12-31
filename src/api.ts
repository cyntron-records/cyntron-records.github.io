const BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/$/, '');

// Render's free plan sleeps when idle, so the first request can take up to a minute.
const DEFAULT_TIMEOUT_MS = 120_000;

// Wake the API while the visitor reads the page, so the first sign-in or submission is faster.
export function warmApi() {
  fetch(`${BASE}/api/health`, { cache: 'no-store' }).catch(() => {});
}

export async function api<T = any>(
  path: string,
  opts: { method?: string; body?: unknown; timeoutMs?: number } = {},
): Promise<T> {
  const token = localStorage.getItem('cyntron_token');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method: opts.method || 'GET',
      headers: {
        ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new Error(
      controller.signal.aborted
        ? 'The server is taking too long to answer. Wait a moment and try again.'
        : "Can't reach the server. If it was idle, wait a few seconds and try again.",
    );
  } finally {
    clearTimeout(timer);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed.');
  return data as T;
}

// Direct file upload: the file bytes go in the request body, not JSON.
export async function apiUpload<T = any>(file: File, kind: 'art' | 'audio' | 'assets', endpoint = '/api/distro/uploads'): Promise<T> {
  const token = localStorage.getItem('cyntron_token');
  let res: Response;
  try {
    res = await fetch(`${BASE}${endpoint}?kind=${kind}`, {
      method: 'POST',
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
        'X-File-Name': encodeURIComponent(file.name),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: file,
    });
  } catch {
    throw new Error("Can't reach the server. If it was idle, wait a few seconds and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Upload failed.');
  return data as T;
}

// Uploaded files are stored as /api/uploads/<id>; point the browser at the API host.
export const fileUrl = (url: string) => (url.startsWith('/') ? `${BASE}${url}` : url);
