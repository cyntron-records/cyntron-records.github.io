# Cyntron Records

The label site, artist pages, demo submissions and A&R dashboard in one repo. It is a Vite + React app that deploys to GitHub Pages as a static site.

## Edit the content

Everything public lives in `src/data.ts`: label copy, stats, artists and releases. To add an artist, add an entry to `ARTISTS`. Their page appears at `#/artists/<id>` automatically.

Artist photos go in `public/artists/` and are referenced from `data.ts`. The original standalone artist pages are kept in `public/legacy/` for reference. The old URLs (`/d4ntrix/`, `/softmap/`, ...) redirect to the new artist pages.

## Navigation and labels hub

The top nav (desktop dropdowns and the phone menu) is driven by one list in `src/nav.ts`. `NAV_GROUPS` holds the groups Releases, Labels, Label ops and Tools. The Labels group lists the Labels hub and one distribution page for each label, built from the same label list as the hub. The Tools group lists the real tool pages: Sound Lab, CyntrolVS, Topo Video Generator, Cover Studio, Promo Loop, Smart Links (`smart-links/`, files in `public/smart-links/`, including the Pro request page at `smart-links/pro/` and its price list `smart-links/pro/plans.json`, served by `/api/smart-link-orders` and `/api/smart-links/clicks` in `server.ts`) and Demo Digest (`demo-digest/`, files in `public/demo-digest/`), plus staff tools under **Label desk**. `EXTERNAL_TOOLS` is for tools that live in other projects (outside this site) and is empty now. To add one when its URL is live, add one line to `EXTERNAL_TOOLS` with `label`, `hint`, `icon`, `href` and `external: true`; it appears under **Tools > More tools** in both menus. Entries with `staff: true` are hidden from visitors. Link a static page in the site with `href` (for example `cyntrolvs/`, `topo-video-generator.html`, `cover-studio/`, `promo-loop.html`) instead of `tab`.

The **Labels hub** is part of the site at `#/labels`, with the site nav and footer. `/labels/` and the older `/labels-hub/` path open it through small redirect pages in `public/labels/` and `public/labels-hub/`. Label cards and links live in `src/labelsHub.ts`. Each card's **Distribution** link goes to that label's distribution page (`#/manage/<slug>/distribution`). The old `labels-hub/` folder at the repo root is kept for reference only; it is not the live page.

## Artist onboarding

The **Join a label** page is at `#/join` (Labels menu). It is public: no account is needed. It posts to `POST /api/artist-applications`, which stores the application in the `artist_applications` table (created by `migrate()` on server start). If mail is set, the API also sends a notice to `JOIN_NOTIFY_TO` (or `DIGEST_TO`) through the same `SMTP_*` settings as the Demo Digest. If those settings are missing or the send fails, the application still saves and the page says so quietly.

## Architecture

- **Frontend:** this Vite app on GitHub Pages.
- **API:** `server.ts` (Express) on Render.
- **Database:** Neon Postgres. Tables `users` and `demos` are created automatically on first start.
- **AI:** admins can run a Gemini review on any demo (`POST /api/demos/:id/ai-analyze`). It uses the Interactions API with `thinking_level: low` and one 20-second attempt per model with no SDK retries; when the main model answers 503/429 it tries `GEMINI_FALLBACK_MODEL` (default `gemini-3.5-flash-lite`) once. Model IDs have no `models/` prefix: `GEMINI_MODEL` defaults to `gemini-3.8-flash`. Timeouts, busy models and setup errors return a clear message instead of hanging.

## Label management platform

Label staff get a **Label ops** tab (`#/manage`). It has one page per label, each with its own link: `#/manage/cyntron`, `#/manage/prism`, `#/manage/bs`, `#/manage/luxe`, `#/manage/project1`, `#/manage/pmsbf`, `#/manage/apex`, `#/manage/adx`, `#/manage/kx`.

`migrate()` seeds the labels (existing rows are never overwritten):

| Slug | Name | Kind |
|---|---|---|
| `cyntron` | Cyntron Records | parent label, distro desk |
| `prism` | Prism Records | sublabel |
| `bs` | BS Records | sublabel |
| `luxe` | LUXE FUNK | sublabel |
| `pmsbf` | PMSBF Records | sublabel |
| `apex` | Apex Media | sublabel |
| `project1` | Project_1 | label |
| `adx` | ADX Records | label |
| `kx` | KX Records | label |

Each label page has five areas: **Release calendar** (Tracker sheet rows or Desk rows), **Roster**, **Submissions**, **Distribution** and **Team**. Staff controls follow the caller's roles: read-only for A&R on roster and calendar, edit for mods and admins, delete for admins only. In **Submissions**, reviewers can route a demo to a label and set its status (Pending, Reviewed, Shortlisted, Signed, Rejected); label admins can also delete it (`PATCH` / `DELETE /api/demos/:id`; a delete also removes its release form). The A&R Admin page reads the same status and shows the routed label. The Cyntron Records page is the group view: Cyntron staff see every label there, and only Cyntron admins get the group **Team** tab.

### Roles

An account can hold several roles. Roles live in `user_roles` and are re-read on every request, so a change applies at once. Every account can submit demos as an artist without a stored role row; **Team** lists only roles that were granted on purpose.

- Creator roles (site-wide or per label): **artist**, **cover** (cover artist), **editor** (edits and clips).
- Staff roles (always on one label): **a&r** (reviews and routes submissions), **mod** (releases, roster and distribution), **admin** (full control of the label, its team and its distro).

Staff on Cyntron Records (admin, mod or A&R) see every label. Staff on another label see only their own label's data. The old `users.role = 'admin'` value still works and counts as a Cyntron admin. Roles are managed on the **Team** tab (`POST /api/team` with email, role and label; `DELETE /api/team/:id`). The account must have registered on the site first.

### Distribution (Labelcaster and Vast)

Every label has its own distribution page at `#/manage/<label-slug>/distribution` (for example `#/manage/bs/distribution`, full URL `https://cyntron-records.github.io/#/manage/bs/distribution`). The slug comes from the label's row in `labels`, so labels added later get a page with no code change. Cyntron staff also get an overview at `#/manage/all/distribution` where each row links to its label page. The **Distribution** tab on the Cyntron Records group view shows that overview; on other label pages the tab opens the label's own page. An unknown slug shows a "Label not found" notice instead of switching to another label.

A label page shows the label name, its distributor, the connection state (Connected / Not connected), counters (Releases, Live, In progress, Drafts), that label's releases with a status chip (Draft, Ready, Submitted, Live, Rejected), and a details panel with the status select, Edit, **Send to <distributor>**, the external link and Delete. Releases live in `distro_releases` with the same field set, track list, uploads (`distro_uploads`, served at `/api/uploads/<id>`) and `PUBLIC_API_URL` rule. Upload types: JPG/PNG/WebP art (12 MB), WAV/MP3/FLAC/AIFF/M4A audio (80 MB), PDF/ZIP/DOC/DOCX/TXT assets (25 MB).

Each label stores its own distributor in `distro_label_settings` (`label_id`, `distributor`, `base_url`, `api_key`, `account_id`, `releases_path`). Label admins and Cyntron admins change it in the label page's connection form (`PUT /api/distro/labels/:labelId/config`). Switching distributor clears the old URL, key, account id and path for that label. Existing labels start on **Labelcaster**. Keys are never sent back to the browser, only their last four characters.

- **Labelcaster** is wired. A label uses the shared connection unless it saves its own API URL and key. The shared connection can be saved by a Cyntron admin in the all-labels overview, or set with `LABELCASTER_API_URL` and `LABELCASTER_API_KEY` on Render. With no connection, the list still works and Send stays off.
- **Vast** (`vast.audio`) is a clean option with base URL, API key and account ID fields, plus optional `VAST_API_URL`, `VAST_API_KEY` and `VAST_ACCOUNT_ID` on Render. Vast publishes no public API documentation yet, so its adapter in `distributors.ts` is not implemented: the label page shows Not connected, Send stays off, and a push returns a clear note instead of calling an invented endpoint. Fill in the Vast branch of `pushDistributorRelease` in `distributors.ts` when Vast or Labelcaster shares the API docs, base URL, token and account ID. Vast's own admin screens call Labelcaster ("Send to Labelcaster"), so Labelcaster is the first place to ask.

**Send to <distributor>** (`POST /api/distro/releases/:id/push`) resolves the release label's own distributor and connection, then sends the release as JSON. Labelcaster receives it at `<API URL><releases path>` with `Authorization: Bearer <key>` and the row is marked **Submitted**. Labelcaster publishes no API documentation yet, so adjust the path and payload in `distributors.ts` / `server.ts` when they share the endpoint.

**Sailboat** is connected from the Cyntron Render environment only: set `SAILBOAT_API_URL` and `SAILBOAT_INGEST_KEY` on the API service. A label on Sailboat sends every saved or submitted release to `POST <SAILBOAT_API_URL>/api/ingest/releases` with `X-API-Key: <SAILBOAT_INGEST_KEY>`. The body is `{ externalId, title, artist, label, genre, releaseDate, tracks: [{ title }], coverUrl, audioUrl, notes }`, where `externalId` is the Cyntron release id so retries update the same draft. A 200 or 201 answer saves the Sailboat id and the dashboard link (`https://sailboat.us.ci/dashboard/releases/`) on the release; a failure saves the error message on the release and Label ops shows a **Retry** button. When either env var is missing, the Sailboat option shows a not configured note and nothing is sent.

Routes: `GET /api/platform` (labels, roster, releases and team scoped to the caller), `GET /api/distro` (providers, per-label states, shared connection, releases), `GET/PUT/DELETE /api/distro/config` (shared Labelcaster connection), `PUT /api/distro/labels/:labelId/config` (per-label distributor), `POST /api/distro/releases`, `PATCH`/`DELETE /api/distro/releases/:id`, `POST /api/distro/releases/:id/push`, `POST /api/team`, `DELETE /api/team/:id`, plus the existing platform routes.

The public site still renders from `src/data.ts`; the platform is the internal operations record, so publishing a release on the site stays a deliberate content edit.

### Releases come from the tracker sheet

The release calendar opens on **Tracker**, which reads the Google Sheets tracker (`TRACKER_SHEET_ID`, default the label's release sheet) live instead of copying it. The service account is used when it is configured; without it the sheet's public CSV export is used, so sharing the sheet as view-only is enough. `GET /api/platform/tracker` maps the sheet columns — A Release #, C Ticket ID, G Track Name, H Artist(s), J Demo link, K Status, L Approved By, P Label, R Release date, T Genre — and rows are matched to an imprint by the label name in column P. The view is read-only: edits belong in the sheet. **Desk** is the second view: it holds the locally editable `label_releases` rows for drafts and also lists tracker rows that are not in the Desk yet (read-only, marked as from the sheet). The Tracker view also lists Desk rows that are not in the sheet yet (read-only). Both views, the ticker and the Release/Upcoming/Released counters use the same calendar: a local row replaces a tracker row with the same title and artist, so the totals match.

## OUT NOW poster

Label staff get an **Out Now** tab (`#/outnow`) with the **OUT NOW poster** panel. It lists every release from the tracker sheet, sorted by date. Releases dated on the chosen day (default: today in America/Denver) are highlighted, with their Discord posted status and a copy button for the Instagram / TikTok caption.

`out-now.mjs` is a standalone Node 20 script with no dependencies. Each day at 15:00 UTC (08:00 Denver time in winter) the `.github/workflows/out-now.yml` workflow runs it. The main data source is the Google Sheets release tracker (public CSV export, set by `SHEET_CSV_URL`). The script reads the header row by column name: **Track Name**, **Artist Name(s)**, **Label**, **Status**, **Preferred Release Date**, **Cover Art** and **Genre**. It ignores the A&R columns and the checklist columns. It skips canceled, cancelled, rejected and declined rows, reads a direct image URL from **Cover Art** as the Discord thumbnail (Drive links are ignored), and parses common date formats in **Preferred Release Date**. If the sheet cannot be read, it falls back to the Cyntron API and then to `src/data.ts`. It posts one Discord embed per release dated today and writes captions to `captions/`. It records posted ids (`sheet-<Ticket ID>` for sheet rows) in `out-now-state.json` and commits that file back so a release is never posted twice. The Out Now panel reads the same sheet through `GET /api/platform/tracker`, and falls back to `src/data.ts` if the tracker API is not available.

Setup: keep the tracker sheet shared as view-only (anyone with the link can view). Add the Discord webhook URL as the repository secret `DISCORD_WEBHOOK_URL` (Settings → Secrets and variables → Actions). You can start a run by hand from the Actions tab with an optional dry run. The state commit also triggers the Pages deploy; add `paths-ignore: [out-now-state.json, 'captions/**']` under `on.push` in `.github/workflows/deploy.yml` if you want to skip that. For another label or sheet, change `SHEET_CSV_URL`, `LABEL_NAME` and `TIME_ZONE` in the workflow. Run `node out-now.mjs --help` for all options.

## Set up accounts (one time)

1. **Neon:** create a project, then copy the pooled connection string (Dashboard > Connect). That is `DATABASE_URL`.
2. **Render:** New > Blueprint, pick this repo (it reads `render.yaml`). Set `DATABASE_URL` and `GEMINI_API_KEY` when prompted. `JWT_SECRET` is generated for you. Note the service URL, e.g. `https://cyntron-api.onrender.com`.
3. **GitHub:** repo Settings > Secrets and variables > Actions > Variables, add `VITE_API_URL` = your Render URL (no trailing slash). Push to `main` to redeploy the site.
4. **Make yourself admin:** register on the live site, then in the Neon SQL editor run:
   ```sql
   UPDATE users SET role = 'admin' WHERE lower(email) = 'you@example.com';
   ```
   Sign out and back in. The **Label ops** and **A&R Admin** tabs appear. This value counts as a Cyntron admin and sees every label. To give anyone a role without SQL, use **Label ops > Team**.

There is deliberately no way to become admin from the site itself.

## Run locally

```bash
cp .env.example .env     # fill in DATABASE_URL, JWT_SECRET, GEMINI_API_KEY
npm install
npm run server           # API on :3000
npm run dev              # site on :5173
```

## Notes

- Render's free plan sleeps when idle, so the first request after a pause can take up to a minute. The site pings `/api/health` when it loads to wake the API, shows a hint if sign-in waits more than 4 seconds, and requests time out after 120 seconds with an error message.
- Demos are submitted as links (SoundCloud, Drive, Dropbox). Render's disk is wiped on every deploy, so file uploads were removed.
- Passwords are hashed with bcrypt, sessions are 7-day signed tokens, and login/register are rate limited.
