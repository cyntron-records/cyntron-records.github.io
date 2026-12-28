#!/usr/bin/env node
// Monday demo digest for the Cyntron Records A&R demo desk.
// Database use is read only: the only statement sent to Postgres is one SELECT.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveSchema } from './schema.mjs';
import {
  DEFAULT_TIMEZONE, buildDigest, digestWindow, fetchDemos, fixtureRows, isoDateInTz,
  renderHtml, renderText, subjectFor,
} from './digest.mjs';
import { sendMail, smtpConfig } from './smtp.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));

const USAGE = `Monday demo digest

Usage:
  node run.mjs                     Read the Neon database (SELECT only), write out/, email if SMTP is set
  node run.mjs --dry-run           Use sample-fixture.json instead of the database (no email by default)
  node run.mjs --dry-run other.json  Use another fixture file
  node run.mjs --no-email          Write the files only
  node run.mjs --email             Force email (in --dry-run too) when SMTP env vars are set
  node run.mjs --now 2026-12-28T15:00:00Z  Pin the "now" time (for tests)
  node run.mjs --out some-folder   Write files to another folder (default: out/ next to this script)

Environment:
  DATABASE_URL                              Neon connection string (read only use)
  SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS  SMTP login; all four are needed to send email
  DIGEST_TO                                 Recipient(s), comma separated
  SMTP_FROM                                 Optional From address (default: SMTP_USER)
  SMTP_SECURE                               Optional: true for TLS on connect (default: true on port 465)
  DIGEST_TZ                                 Optional time zone (default: ${DEFAULT_TIMEZONE})
`;

function parseArgs(argv) {
  const opts = { dryRun: false, fixture: null, now: null, out: null, email: null, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--fixture') opts.fixture = argv[++i];
    else if (a.startsWith('--fixture=')) opts.fixture = a.slice('--fixture='.length);
    else if (a === '--now') opts.now = argv[++i];
    else if (a.startsWith('--now=')) opts.now = a.slice('--now='.length);
    else if (a === '--out') opts.out = argv[++i];
    else if (a === '--no-email') opts.email = false;
    else if (a === '--email') opts.email = true;
    else if (a === '--help' || a === '-h') opts.help = true;
    else if (!a.startsWith('-') && opts.dryRun && !opts.fixture) opts.fixture = a;
    else throw new Error('Unknown option: ' + a);
  }
  return opts;
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(err.message);
    console.error('Run with --help for the options.');
    process.exitCode = 2;
    return;
  }
  if (opts.help) {
    console.log(USAGE);
    return;
  }

  const timezone = process.env.DIGEST_TZ || DEFAULT_TIMEZONE;
  const schema = resolveSchema();
  let rows;
  let now;
  let sourceNote;

  if (opts.dryRun) {
    const fixturePath = opts.fixture ? resolve(process.cwd(), opts.fixture) : join(HERE, 'sample-fixture.json');
    const fixture = JSON.parse(readFileSync(fixturePath, 'utf8'));
    now = opts.now ? new Date(opts.now) : fixture.now ? new Date(fixture.now) : new Date();
    rows = fixtureRows(fixture);
    sourceNote = 'sample data from ' + relative(process.cwd(), fixturePath).replace(/\\/g, '/');
  } else {
    if (!process.env.DATABASE_URL) {
      console.error('DATABASE_URL is not set. Set it to the Neon connection string, or run with --dry-run to try the sample data.');
      process.exitCode = 1;
      return;
    }
    now = opts.now ? new Date(opts.now) : new Date();
    const pg = (await import('pg')).default;
    const pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      max: 2,
      connectionTimeoutMillis: 15000,
    });
    try {
      const { start } = digestWindow(now, timezone);
      rows = await fetchDemos(pool, { schema, windowStart: start });
      sourceNote = 'Neon database (read only, SELECT only)';
    } finally {
      await pool.end();
    }
  }
  if (Number.isNaN(now.getTime())) throw new Error('The --now value is not a valid date.');

  const digest = buildDigest({ rows, now, timezone });
  const text = renderText(digest);
  const html = renderHtml(digest);

  const outRoot = opts.out ? resolve(process.cwd(), opts.out) : join(HERE, 'out');
  mkdirSync(outRoot, { recursive: true });
  const stamp = isoDateInTz(now, timezone);
  const htmlPath = join(outRoot, `digest-${stamp}.html`);
  const textPath = join(outRoot, `digest-${stamp}.txt`);
  writeFileSync(htmlPath, html, 'utf8');
  writeFileSync(textPath, text, 'utf8');

  console.log(`Demo digest for ${digest.dateLong} (${timezone}).`);
  console.log(opts.dryRun
    ? `Dry run: used ${sourceNote} (${rows.length} demos). The database was not used.`
    : `Read ${rows.length} demos from the ${sourceNote}.`);
  console.log(`New demos: ${digest.counts.newDemos}. Average AI score: ${digest.counts.averageScore == null ? 'none yet' : digest.counts.averageScore.toFixed(1)}. Waiting on you: ${digest.counts.waitingOnYou}.`);
  console.log('Wrote ' + relative(process.cwd(), htmlPath).replace(/\\/g, '/'));
  console.log('Wrote ' + relative(process.cwd(), textPath).replace(/\\/g, '/'));

  const wantEmail = opts.email === null ? !opts.dryRun : opts.email;
  const cfg = smtpConfig(process.env);
  if (!wantEmail) {
    console.log(opts.dryRun
      ? 'Email not sent: dry runs do not send email unless you add --email.'
      : 'Email not sent: email is off for this run (--no-email).');
  } else if (!cfg) {
    const missing = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'DIGEST_TO'].filter((k) => !process.env[k]);
    console.log('Email not sent: email is not configured. Missing: ' + missing.join(', ') + '.');
  } else {
    await sendMail({ config: cfg, subject: subjectFor(digest), text, html, now });
    console.log(`Email sent to ${cfg.to.join(', ')}.`);
  }
}

main().catch((err) => {
  console.error('Demo digest failed: ' + (err && err.message ? err.message : err));
  process.exitCode = 1;
});
