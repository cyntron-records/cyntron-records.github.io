# Monday demo digest

A small Node 20+ tool for the Cyntron Records A&R demo desk. Every Monday it
builds a short email for Softmap:

- **At a glance:** count of new demos, average AI score, count of demos waiting on him.
- **New this week:** the new demos since last Monday, with artist, title, genre,
  label, score and submitted date.
- **Waiting on you:** demos that are not reviewed yet, need his decision, or
  where the artist has waited more than 7 days for a reply.

It writes a clean HTML email and a plain-text version to `out/`. It emails them
through SMTP when the SMTP settings are present.

## Files

- `run.mjs` – command line entry point.
- `digest.mjs` – data window, counts, HTML and text rendering.
- `schema.mjs` – reads the repo schema (`sql/schema.sql` if present, plus the
  migration SQL in `server.ts`) to find the `demos` and `labels` tables.
- `smtp.mjs` – small SMTP sender built on `node:net` and `node:tls` (no nodemailer).
- `sample-fixture.json` – sample data for `--dry-run`.
- `test.mjs` – tests against the sample fixture.
- `weekly-digest.yml` – template GitHub Action workflow.
- `out/` – generated digest files (`digest-YYYY-MM-DD.html` and `.txt`).

Only dependency: `pg`. `pg` is already in the repo root `node_modules`, so a
local run works without another install. For the GitHub Action, run
`npm install` inside `tools/demo-digest/`.

## What the numbers mean

The tool uses the real columns from `demos`:

- **AI score** is `demos.rating` (1.0–5.0). The site's AI review writes its score
  to this column. Demos with rating 0 count as "no score yet".
- **New demos** are demos with `created_at` at or after 00:00 last Monday in
  `America/Denver` (or `DIGEST_TZ`).
- **Waiting on you** are demos with status `Pending`, `Reviewed` or
  `Shortlisted`.
  - Not reviewed yet = status `Pending`.
  - Waiting for your decision = status `Reviewed` or `Shortlisted`.
  - Reply overdue = any waiting demo older than 7 days. A demo can be in both
    "reply overdue" and one of the two groups above, so the three sub-counts can
    add up to more than the total.
- The lists are short: at most 8 new demos and 8 waiting demos. The rest is
  shown as "and N more".

The tool only reads. It sends one `SELECT` and never writes to the database.

## Run it by hand

From the repo root:

```bash
# Test with the sample data. No database, no email.
node tools/demo-digest/run.mjs --dry-run

cd tools/demo-digest
npm run dry-run
node run.mjs --dry-run other-fixture.json
node run.mjs --dry-run --email        # send the sample digest if SMTP is set

# Real run. Needs DATABASE_URL. Sends email when SMTP is set, else writes files only.
export DATABASE_URL='postgresql://...'
export DIGEST_TO='softmap@example.com'
export SMTP_HOST='smtp.example.com'
export SMTP_PORT='587'
export SMTP_USER='digest@example.com'
export SMTP_PASS='...'
node run.mjs
node run.mjs --no-email               # files only, even when SMTP is set
```

If you keep the settings in the repo root `.env`, you can load it with
`node --env-file=../../.env run.mjs` from this folder. Never commit `.env`.

## Environment variables

| Name | Needed | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Real run | Neon Postgres connection string (read only use). |
| `SMTP_HOST` | Email | SMTP server name. |
| `SMTP_PORT` | Email | `587` (STARTTLS), `465` (TLS), or `25` (plain). |
| `SMTP_USER` | Email | SMTP login name. |
| `SMTP_PASS` | Email | SMTP password or app password. |
| `DIGEST_TO` | Email | Who gets the digest. One or more addresses, comma separated. |
| `SMTP_FROM` | No | From address. Defaults to `SMTP_USER`. |
| `SMTP_SECURE` | No | `true` to use TLS on connect. Defaults to `true` only on port 465. |
| `DIGEST_TZ` | No | Time zone for the Monday window and dates. Default `America/Denver`. |

If `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` or `DIGEST_TO` is missing,
the tool writes the files and prints "Email not sent: email is not configured"
with the missing names.

Options: `--dry-run [file]`, `--fixture <file>`, `--no-email`, `--email`,
`--now <ISO date>`, `--out <folder>`, `--help`.

## Weekly GitHub Action (Monday 08:00 America/Denver)

The workflow is already at `.github/workflows/demo-digest.yml` (a copy is kept
in `tools/demo-digest/weekly-digest.yml` as a backup).

1. In GitHub, open the repo: **Settings → Secrets and variables → Actions → New
   repository secret**. Add:
   - `DATABASE_URL` – the Neon connection string.
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` – SMTP login.
   - `DIGEST_TO` – the email address (or comma-separated addresses).
   - `SMTP_FROM` – optional.
2. Go to the **Actions** tab and start **Monday demo digest** by hand once
   (`Run workflow`) to check it. It then runs every Monday.

The schedule uses UTC. `0 15 * * 1` is 08:00 in Denver during standard time
(November–March). During daylight saving (March–November) it runs at 09:00
Denver time. Change it to `0 14 * * 1` in summer for 08:00.

The workflow also uploads `tools/demo-digest/out/` as a build artifact that is
kept for 14 days.

## Tests

```bash
cd tools/demo-digest
npm test
```

The tests use `sample-fixture.json`, check the counts, the sorting and caps, the
text and HTML output, HTML escaping, and the empty-week message. They do not
connect to the database or send email.
