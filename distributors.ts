// Distributor adapters for label distribution.
//
// Labelcaster is wired: save its API URL and key (per label, or the shared
// connection / Render env vars) and `pushDistributorRelease` POSTs a release.
//
// Vast publishes no public API (checked December 2026: vast.audio has no
// developer or API docs pages, and its own web app calls Labelcaster on the
// server with a Labelcaster token). Its adapter keeps the not-connected state
// and stores the fields it will need (base URL, API key, account ID). Fill in
// the real calls in `vastAdapter.push` when Softmap has the details from Vast
// or Labelcaster.

export type DistributorId = 'labelcaster' | 'vast' | 'sailboat';
export type DistributorField = 'baseUrl' | 'apiKey' | 'accountId' | 'releasesPath';

export type DistributorDefinition = {
  id: DistributorId;
  name: string;
  implemented: boolean;
  fields: DistributorField[];
  releasesPath: string;
  note: string;
};

export type DistributorSettings = {
  distributor?: string;
  base_url?: string;
  api_key?: string;
  account_id?: string;
  releases_path?: string;
};

export type SharedDistributorRow = {
  provider?: string;
  base_url?: string;
  api_key?: string;
  releases_path?: string;
} | null | undefined;

export type ResolvedDistributor = {
  distributor: DistributorId;
  name: string;
  implemented: boolean;
  fields: DistributorField[];
  connected: boolean;
  state: 'connected' | 'not_connected';
  source: '' | 'label' | 'shared' | 'env';
  baseUrl: string;
  apiKey: string;
  accountId: string;
  releasesPath: string;
  note: string;
};

export class DistributorError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'DistributorError';
    this.status = status;
  }
}

export const DISTRIBUTORS: DistributorDefinition[] = [
  {
    id: 'labelcaster',
    name: 'Labelcaster',
    implemented: true,
    fields: ['baseUrl', 'apiKey', 'releasesPath'],
    releasesPath: '/releases',
    note: 'Labelcaster is connected with its API URL and key. Leave this label\'s URL empty to use the shared Labelcaster connection.',
  },
  {
    id: 'vast',
    name: 'Vast',
    implemented: false,
    fields: ['baseUrl', 'apiKey', 'accountId'],
    releasesPath: '',
    note: 'Vast is not connected yet. Vast publishes no public API. Ask Vast or Labelcaster for the API docs, an API key (token) and the Vast account ID. Save them here so the Vast calls can be added behind this adapter.',
  },
  {
    id: 'sailboat',
    name: 'Sailboat',
    implemented: true,
    fields: [],
    releasesPath: '',
    note: 'Sailboat is connected from the Cyntron server environment. Releases for this label send automatically when you save them, as drafts in the Sailboat account.',
  },
];

const ENV_KEYS: Record<DistributorId, { baseUrl: string; apiKey: string; accountId: string }> = {
  labelcaster: { baseUrl: 'LABELCASTER_API_URL', apiKey: 'LABELCASTER_API_KEY', accountId: '' },
  vast: { baseUrl: 'VAST_API_URL', apiKey: 'VAST_API_KEY', accountId: 'VAST_ACCOUNT_ID' },
  sailboat: { baseUrl: 'SAILBOAT_API_URL', apiKey: 'SAILBOAT_INGEST_KEY', accountId: '' },
};

export const distributorById = (value: unknown): DistributorDefinition | undefined => {
  const id = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return DISTRIBUTORS.find((d) => d.id === id);
};

const clean = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const cleanUrl = (value: unknown) => clean(value).replace(/\/+$/, '');
const envValue = (env: Record<string, string | undefined>, key: string) => (key ? clean(env[key]).replace(/\/+$/, '') : '');

/**
 * Resolve one label's distributor and connection state.
 * - Vast: the label's own row (or VAST_* env vars). Never falls back to the
 *   Labelcaster connection. Stays not connected until its adapter is enabled.
 * - Labelcaster: the label's own URL + key first, then the shared row in
 *   `distro_connection`, then LABELCASTER_API_URL / LABELCASTER_API_KEY.
 */
export function resolveDistributor(
  settings: DistributorSettings | null | undefined,
  shared?: SharedDistributorRow,
  env: Record<string, string | undefined> = {},
): ResolvedDistributor {
  const def = distributorById(settings?.distributor) || DISTRIBUTORS[0];
  const row = settings || {};
  const keys = ENV_KEYS[def.id];

  // Sailboat reads its URL and key from the server environment only. There are no per-label fields.
  if (def.id === 'sailboat') {
    const baseUrl = envValue(env, keys.baseUrl);
    const apiKey = clean(env[keys.apiKey]);
    const connected = def.implemented && Boolean(baseUrl && apiKey);
    return {
      distributor: def.id, name: def.name, implemented: def.implemented, fields: def.fields,
      connected, state: connected ? 'connected' : 'not_connected', source: connected ? 'env' : '',
      baseUrl, apiKey, accountId: '', releasesPath: '',
      note: connected
        ? 'Connected with the Sailboat connection from the Render environment. Releases for this label send automatically when you save them.'
        : 'Sailboat is not configured yet. Set SAILBOAT_API_URL and SAILBOAT_INGEST_KEY on the Cyntron Render service. Nothing is sent until both are set.',
    };
  }

  if (def.id === 'vast') {
    const own = Boolean(clean(row.base_url) || clean(row.api_key) || clean(row.account_id));
    const baseUrl = own ? cleanUrl(row.base_url) : envValue(env, keys.baseUrl);
    const apiKey = own ? clean(row.api_key) : envValue(env, keys.apiKey);
    const accountId = own ? clean(row.account_id) : clean(env[keys.accountId]);
    const source: ResolvedDistributor['source'] = own ? 'label' : baseUrl || apiKey || accountId ? 'env' : '';
    const complete = Boolean(baseUrl && apiKey && accountId);
    const connected = def.implemented && complete;
    return {
      distributor: def.id, name: def.name, implemented: def.implemented, fields: def.fields,
      connected, state: connected ? 'connected' : 'not_connected', source,
      baseUrl, apiKey, accountId, releasesPath: '', note: def.note,
    };
  }

  const hasOwn = Boolean(clean(row.base_url) || clean(row.api_key));
  let baseUrl = '';
  let apiKey = '';
  let releasesPath = def.releasesPath;
  let source: ResolvedDistributor['source'] = '';
  if (hasOwn) {
    baseUrl = cleanUrl(row.base_url);
    apiKey = clean(row.api_key);
    releasesPath = clean(row.releases_path) || def.releasesPath;
    source = 'label';
  } else {
    const sharedUrl = cleanUrl(shared?.base_url);
    const sharedKey = clean(shared?.api_key);
    if (sharedUrl || sharedKey) {
      baseUrl = sharedUrl || envValue(env, keys.baseUrl);
      apiKey = sharedKey || envValue(env, keys.apiKey);
      releasesPath = clean(shared?.releases_path) || def.releasesPath;
      source = 'shared';
    } else if (envValue(env, keys.baseUrl) || envValue(env, keys.apiKey)) {
      baseUrl = envValue(env, keys.baseUrl);
      apiKey = envValue(env, keys.apiKey);
      releasesPath = def.releasesPath;
      source = 'env';
    }
  }
  const connected = def.implemented && Boolean(baseUrl && apiKey);
  const note = connected
    ? source === 'label'
      ? 'Connected with this label\'s own Labelcaster connection.'
      : source === 'shared'
        ? 'Using the shared Labelcaster connection.'
        : 'Using the Labelcaster connection from the Render environment.'
    : 'Not connected yet. Add the Labelcaster API URL and key for this label, or set the shared connection.';
  return {
    distributor: def.id, name: def.name, implemented: def.implemented, fields: def.fields,
    connected, state: connected ? 'connected' : 'not_connected', source,
    baseUrl, apiKey, accountId: '', releasesPath, note,
  };
}

export type DistributorPushPayload = Record<string, unknown>;
export type DistributorPushResult = { externalId: string; externalUrl: string };
export type PushOptions = { fetchImpl?: typeof fetch; timeoutMs?: number };

type DistributorAdapter = {
  definition: DistributorDefinition;
  push: (conn: ResolvedDistributor, payload: DistributorPushPayload, opts?: PushOptions) => Promise<DistributorPushResult>;
};

const pushResult = (body: any): DistributorPushResult => ({
  externalId: String(body?.id || body?.releaseId || body?.release_id || ''),
  externalUrl: String(body?.url || body?.distributionUrl || body?.distribution_url || ''),
});

const labelcasterAdapter: DistributorAdapter = {
  definition: DISTRIBUTORS[0],
  async push(conn, payload, opts = {}) {
    const url = conn.baseUrl + (conn.releasesPath.startsWith('/') ? conn.releasesPath : '/' + conn.releasesPath);
    const doFetch = opts.fetchImpl || fetch;
    let response: globalThis.Response;
    try {
      response = await doFetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + conn.apiKey },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(opts.timeoutMs ?? 15000),
      });
    } catch (e: any) {
      throw new DistributorError(502, 'Could not reach Labelcaster at ' + conn.baseUrl + ': ' + (e?.message || 'network error'));
    }
    const body: any = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new DistributorError(
        502,
        'Labelcaster refused the release (' + response.status + '): ' + (body?.error || body?.message || body?.detail || 'no details'),
      );
    }
    return pushResult(body);
  },
};

const vastAdapter: DistributorAdapter = {
  definition: DISTRIBUTORS[1],
  async push(conn) {
    // TODO(vast): replace this guard with the real Vast calls once Softmap has the API docs,
    // base URL, API key (token) and Vast account ID from Vast or Labelcaster. The saved values
    // are already resolved in `conn` (conn.baseUrl, conn.apiKey, conn.accountId).
    if (!conn.implemented || !conn.connected) throw new DistributorError(400, DISTRIBUTORS[1].note);
    throw new DistributorError(501, 'Vast sending is not implemented yet.');
  },
};

const SAILBOAT_DASHBOARD_URL = 'https://sailboat.us.ci/dashboard/releases/';

const sailboatAdapter: DistributorAdapter = {
  definition: DISTRIBUTORS[2],
  async push(conn, payload, opts = {}) {
    const base = conn.baseUrl.replace(/\/+$/, '');
    const url = /\/api\/ingest\/releases$/i.test(base)
      ? base
      : /\/api\/ingest$/i.test(base)
        ? base + '/releases'
        : base + '/api/ingest/releases';
    const doFetch = opts.fetchImpl || fetch;
    let response: globalThis.Response;
    try {
      response = await doFetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-API-Key': conn.apiKey },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(opts.timeoutMs ?? 15000),
      });
    } catch (e: any) {
      throw new DistributorError(502, 'Could not reach Sailboat: ' + (e?.message || 'network error'));
    }
    const body: any = await response.json().catch(() => ({}));
    if (response.status !== 200 && response.status !== 201) {
      const detail = typeof body?.error === 'string'
        ? body.error
        : body?.error?.message || body?.message || body?.detail || '';
      throw new DistributorError(502, 'Sailboat refused the release (' + response.status + '): ' + (detail || 'no details'));
    }
    if (body?.id === undefined || body?.id === null || String(body.id).trim() === '') {
      throw new DistributorError(502, 'Sailboat accepted the release but returned no id.');
    }
    return { externalId: String(body.id), externalUrl: SAILBOAT_DASHBOARD_URL };
  },
};

const ADAPTERS: Record<DistributorId, DistributorAdapter> = {
  labelcaster: labelcasterAdapter,
  vast: vastAdapter,
  sailboat: sailboatAdapter,
};

export const adapterFor = (id: string): DistributorAdapter => ADAPTERS[(distributorById(id) || DISTRIBUTORS[0]).id];

export async function pushDistributorRelease(
  conn: ResolvedDistributor,
  payload: DistributorPushPayload,
  opts: PushOptions = {},
): Promise<DistributorPushResult> {
  if (!conn.implemented) throw new DistributorError(400, conn.note || conn.name + ' is not connected yet.');
  if (!conn.connected) {
    throw new DistributorError(
      400,
      conn.distributor === 'sailboat'
        ? conn.note
        : conn.name + ' is not connected for this label yet. Add its connection settings first.',
    );
  }
  return ADAPTERS[conn.distributor].push(conn, payload, opts);
}
