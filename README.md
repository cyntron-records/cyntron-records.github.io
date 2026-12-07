# Cyntron Records

The label site, artist pages, demo submissions and A&R dashboard in one repo. It is a Vite + React app that deploys to GitHub Pages as a static site.

## Edit the content

Everything public lives in `src/data.ts`: label copy, stats, artists and releases. To add an artist, add an entry to `ARTISTS`. Their page appears at `#/artists/<id>` automatically.

Artist photos go in `public/artists/` and are referenced from `data.ts`. The original standalone artist pages are kept in `public/legacy/` for reference. The old URLs (`/d4ntrix/`, `/softmap/`, ...) redirect to the new artist pages.

## Architecture

- **Frontend:** this Vite app on GitHub Pages.
- **API:** `server.ts` (Express) on Render.
- **Database:** Neon Postgres. Tables `users` and `demos` are created automatically on first start.
- **AI:** admins can run a Gemini review on any demo (`POST /api/demos/:id/ai-analyze`). It uses the Interactions API with `thinking_level: medium`.

## Label management platform

Admins get a **Label ops** tab (`#/manage`) for running Cyntron Records and its four imprints: BS Records, PMSBF Records, Apex Media and Prism Records.

- **Imprint rail:** switch between the group view and a single label; every counter follows the selection.
- **Release calendar:** add releases per imprint, move a release between labels, set the pipeline status (Planned, In production, Delivered, Scheduled, Released, On hold) and date.
- **Roster:** add artists per imprint and move them between labels.
- **Submissions:** route each demo from the public Demo Drop to the imprint that should handle it.

All of it lives in Neon Postgres next to the existing tables. `migrate()` creates `labels`, `roster_artists` and `label_releases`, adds `demos.label_id`, and seeds the five labels plus the current public roster on first start — existing rows are never overwritten. Routes are admin-only: `GET /api/platform` and the `POST`/`PATCH`/`DELETE` endpoints under `/api/platform/artists`, `/api/platform/releases` and `/api/platform/labels/:id`. No new environment variables are needed on Render.

The public site still renders from `src/data.ts`; the platform is the internal operations record, so publishing a release on the site stays a deliberate content edit.

### Releases come from the tracker sheet

The release calendar opens on **Tracker**, which reads the Google Sheets tracker (`TRACKER_SHEET_ID`, default the label's release sheet) live instead of copying it. The service account is used when it is configured; without it the sheet's public CSV export is used, so sharing the sheet as view-only is enough. `GET /api/platform/tracker` maps the sheet columns — A Release #, C Ticket ID, G Track Name, H Artist(s), J Demo link, K Status, L Approved By, P Label, R Release date, T Genre — and rows are matched to an imprint by the label name in column P. The view is read-only: edits belong in the sheet. **Desk** is the second view, holding the locally editable `label_releases` rows for drafts.

## Set up accounts (one time)

1. **Neon:** create a project, then copy the pooled connection string (Dashboard > Connect). That is `DATABASE_URL`.
2. **Render:** New > Blueprint, pick this repo (it reads `render.yaml`). Set `DATABASE_URL` and `GEMINI_API_KEY` when prompted. `JWT_SECRET` is generated for you. Note the service URL, e.g. `https://cyntron-api.onrender.com`.
3. **GitHub:** repo Settings > Secrets and variables > Actions > Variables, add `VITE_API_URL` = your Render URL (no trailing slash). Push to `main` to redeploy the site.
4. **Make yourself admin:** register on the live site, then in the Neon SQL editor run:
   ```sql
   UPDATE users SET role = 'admin' WHERE lower(email) = 'you@example.com';
   ```
   Sign out and back in. The **A&R Admin** tab appears.

There is deliberately no way to become admin from the site itself.

## Run locally

```bash
cp .env.example .env     # fill in DATABASE_URL, JWT_SECRET, GEMINI_API_KEY
npm install
npm run server           # API on :3000
npm run dev              # site on :5173
```

## Notes

- Render's free plan sleeps when idle, so the first request after a pause can take about 30 seconds.
- Demos are submitted as links (SoundCloud, Drive, Dropbox). Render's disk is wiped on every deploy, so file uploads were removed.
- Passwords are hashed with bcrypt, sessions are 7-day signed tokens, and login/register are rate limited.
