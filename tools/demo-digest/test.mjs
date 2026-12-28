import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildDigest, digestWindow, escapeHtml, fixtureRows, renderHtml, renderText, subjectFor,
} from './digest.mjs';
import { resolveSchema } from './schema.mjs';

const fixture = JSON.parse(readFileSync(new URL('./sample-fixture.json', import.meta.url), 'utf8'));
const schema = resolveSchema();
const rows = fixtureRows(fixture);
const now = new Date(fixture.now);
const digest = buildDigest({ rows, now, timezone: 'America/Denver' });

test('schema reader finds the demos columns and the label link in server.ts', () => {
  for (const col of ['artist_name', 'track_title', 'genre', 'status', 'rating', 'created_at', 'label_id']) {
    assert.equal(schema.demos.has(col), true, 'demos.' + col);
  }
  assert.equal(schema.hasLabel, true);
});

test('window starts on last Monday at midnight in Denver', () => {
  const { start, end } = digestWindow(now, 'America/Denver');
  assert.equal(start.toISOString(), '2026-12-21T07:00:00.000Z');
  assert.equal(end.toISOString(), new Date(fixture.now).toISOString());
});

test('counts match the sample fixture', () => {
  assert.deepEqual(
    {
      newDemos: digest.counts.newDemos,
      scoredNew: digest.counts.scoredNew,
      averageScore: digest.counts.averageScore,
      waitingOnYou: digest.counts.waitingOnYou,
      notReviewed: digest.counts.notReviewed,
      awaitingDecision: digest.counts.awaitingDecision,
      overdue: digest.counts.overdue,
    },
    { newDemos: 10, scoredNew: 7, averageScore: 3.9, waitingOnYou: 13, notReviewed: 5, awaitingDecision: 8, overdue: 4 },
  );
});

test('new demos are sorted by score and capped at 8', () => {
  assert.equal(digest.newDemos.length, 8);
  assert.equal(digest.newDemos[0].artist, 'Halo Nine');
  assert.equal(digest.newDemos[1].artist, 'Nova Kite');
  assert.equal(digest.newMore, 2);
  assert.equal(digest.waiting.length, 8);
  assert.equal(digest.waiting[0].artist, 'Bram Velvet');
  assert.equal(digest.waiting[0].reason, 'overdue');
  assert.equal(digest.waitingMore, 5);
});

test('plain text digest has the short phone-friendly sections', () => {
  const text = renderText(digest);
  assert.match(text, /AT A GLANCE/);
  assert.match(text, /New demos: 10/);
  assert.match(text, /Average AI score: 3\.9 \/ 5/);
  assert.match(text, /Waiting on you: 13/);
  assert.match(text, /Halo Nine - "Afterglow" \(House, Cyntron Records\) - score 4\.8 \/ 5 - submitted Dec 21/);
  assert.match(text, /Reply overdue: Bram Velvet/);
  assert.match(text, /\.\.\.and 2 more new demos/);
});

test('html digest is clean and escapes artist text', () => {
  const html = renderHtml(digest);
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
  assert.match(html, /Monday demo digest/);
  assert.match(html, /4\.8 \/ 5/);
  assert.match(html, /Reply overdue/);
  assert.equal(escapeHtml('<b>"x" & y</b>'), '&lt;b&gt;&quot;x&quot; &amp; y&lt;/b&gt;');
  const bad = buildDigest({
    rows: fixtureRows({ demos: [{ id: 'x', artist_name: '<script>alert(1)</script>', track_title: 'A & B', genre: 'Pop', status: 'Pending', rating: 0, created_at: '2026-12-27T00:00:00Z' }] }),
    now,
    timezone: 'America/Denver',
  });
  const badHtml = renderHtml(bad);
  assert.equal(badHtml.includes('<script>alert(1)</script>'), false);
  assert.match(badHtml, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(badHtml, /A &amp; B/);
});

test('empty week shows friendly empty states', () => {
  const empty = buildDigest({ rows: [], now, timezone: 'America/Denver' });
  const text = renderText(empty);
  assert.match(text, /No new demos since last Monday\./);
  assert.match(text, /Nothing is waiting on you\./);
  assert.match(text, /Average AI score: no scores yet/);
  assert.equal(subjectFor(empty), 'Monday demo digest - 0 new demos, 0 waiting on you');
});
