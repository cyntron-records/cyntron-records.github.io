// Builds the Monday demo digest and renders it as plain text and as an HTML email.
const DAY = 86_400_000;
const WAITING_STATUSES = new Set(['Pending', 'Reviewed', 'Shortlisted']);
const MAX_NEW = 8;
const MAX_WAITING = 8;
export const DEFAULT_TIMEZONE = 'America/Denver';

// ---------- time helpers (no dependencies) ----------

function partsInTz(date, timeZone) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });
  const p = Object.fromEntries(
    fmt.formatToParts(date).filter((x) => x.type !== 'literal').map((x) => [x.type, x.value]),
  );
  return {
    year: Number(p.year), month: Number(p.month), day: Number(p.day),
    hour: Number(p.hour) % 24, minute: Number(p.minute), second: Number(p.second),
  };
}

function tzOffsetMs(date, timeZone) {
  const base = Math.floor(date.getTime() / 1000) * 1000;
  const p = partsInTz(new Date(base), timeZone);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - base;
}

// UTC instant of local midnight (y, m, d) in the given time zone.
function localMidnightUtc(year, month, day, timeZone) {
  let guess = Date.UTC(year, month - 1, day);
  for (let i = 0; i < 3; i++) {
    const offset = tzOffsetMs(new Date(guess), timeZone);
    const next = Date.UTC(year, month - 1, day) - offset;
    if (next === guess) break;
    guess = next;
  }
  return new Date(guess);
}

// "Since last Monday": from 00:00 last Monday in the time zone up to now.
export function digestWindow(now, timeZone = DEFAULT_TIMEZONE) {
  const p = partsInTz(now, timeZone);
  const local = new Date(Date.UTC(p.year, p.month - 1, p.day));
  const backToMonday = (local.getUTCDay() + 6) % 7;
  const thisMonday = new Date(Date.UTC(p.year, p.month - 1, p.day - backToMonday));
  const lastMonday = new Date(Date.UTC(thisMonday.getUTCFullYear(), thisMonday.getUTCMonth(), thisMonday.getUTCDate() - 7));
  const start = localMidnightUtc(lastMonday.getUTCFullYear(), lastMonday.getUTCMonth() + 1, lastMonday.getUTCDate(), timeZone);
  return { start, end: now };
}

export function isoDateInTz(date, timeZone = DEFAULT_TIMEZONE) {
  const p = partsInTz(date, timeZone);
  const pad = (n) => String(n).padStart(2, '0');
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

function shortDate(date, timeZone) {
  return new Intl.DateTimeFormat('en-US', { timeZone, month: 'short', day: 'numeric' }).format(date);
}

function longDate(date, timeZone) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone, weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  }).format(date);
}

// ---------- data ----------

export function normalizeRow(r) {
  const rating = Number(r.rating);
  const created = new Date(r.created_at);
  if (Number.isNaN(created.getTime())) throw new Error('Demo ' + r.id + ' has an invalid created_at date.');
  return {
    id: String(r.id ?? ''),
    artist: String(r.artist_name || 'Unknown artist'),
    title: String(r.track_title || 'Untitled'),
    genre: String(r.genre || ''),
    label: String(r.label_name || ''),
    status: String(r.status || 'Pending'),
    score: Number.isFinite(rating) && rating > 0 ? rating : null,
    createdAt: created,
  };
}

// Read-only SELECT. Only demos that are new for this digest or still waiting on a review/decision are fetched.
export async function fetchDemos(pool, { schema, windowStart }) {
  const labelSelect = schema.hasLabel ? "COALESCE(l.name, '') AS label_name" : "'' AS label_name";
  const labelJoin = schema.hasLabel ? 'LEFT JOIN labels l ON l.id = d.label_id' : '';
  const sql = `SELECT d.id, d.artist_name, d.track_title, d.genre, d.status, d.rating, d.created_at, ${labelSelect}
    FROM demos d ${labelJoin}
    WHERE d.created_at >= $1 OR d.status IN ('Pending', 'Reviewed', 'Shortlisted')
    ORDER BY d.created_at DESC
    LIMIT 2000`;
  const { rows } = await pool.query(sql, [windowStart.toISOString()]);
  return rows.map(normalizeRow);
}

export function fixtureRows(fixture) {
  const labels = new Map((fixture.labels || []).map((l) => [l.id, l.name]));
  return (fixture.demos || []).map((d) => normalizeRow({
    ...d,
    label_name: d.label_name || labels.get(d.label_id) || '',
  }));
}

// ---------- digest model ----------

export function buildDigest({ rows, now, timezone = DEFAULT_TIMEZONE }) {
  const { start, end } = digestWindow(now, timezone);
  const overdueCutoff = new Date(now.getTime() - 7 * DAY);

  const newAll = rows
    .filter((r) => r.createdAt >= start && r.createdAt <= end)
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || b.createdAt - a.createdAt);
  const scoredNew = newAll.filter((r) => r.score != null);
  const averageScore = scoredNew.length
    ? Math.round((scoredNew.reduce((sum, r) => sum + r.score, 0) / scoredNew.length) * 10) / 10
    : null;

  const waitingAll = rows.filter((r) => WAITING_STATUSES.has(r.status));
  const ageDays = (r) => Math.max(0, Math.floor((now.getTime() - r.createdAt.getTime()) / DAY));
  const reasonOf = (r) => {
    if (r.createdAt < overdueCutoff) return 'overdue';
    if (r.status === 'Pending') return 'not_reviewed';
    return 'awaiting_decision';
  };

  const waitingSorted = waitingAll
    .map((r) => ({ ...r, reason: reasonOf(r), daysOld: ageDays(r) }))
    .sort((a, b) => {
      const ao = a.reason === 'overdue' ? 0 : 1;
      const bo = b.reason === 'overdue' ? 0 : 1;
      if (ao !== bo) return ao - bo;
      const ap = a.reason === 'not_reviewed' ? 0 : 1;
      const bp = b.reason === 'not_reviewed' ? 0 : 1;
      if (ap !== bp) return ap - bp;
      return a.createdAt - b.createdAt;
    });

  const newList = newAll.slice(0, MAX_NEW);
  const waitingList = waitingSorted.slice(0, MAX_WAITING);

  return {
    now,
    timezone,
    windowStart: start,
    windowEnd: end,
    dateLong: longDate(now, timezone),
    counts: {
      newDemos: newAll.length,
      scoredNew: scoredNew.length,
      averageScore,
      waitingOnYou: waitingAll.length,
      notReviewed: waitingAll.filter((r) => r.status === 'Pending').length,
      awaitingDecision: waitingAll.filter((r) => r.status === 'Reviewed' || r.status === 'Shortlisted').length,
      overdue: waitingAll.filter((r) => r.createdAt < overdueCutoff).length,
    },
    newDemos: newList.map((r) => ({ ...r, dateLabel: shortDate(r.createdAt, timezone) })),
    newMore: newAll.length - newList.length,
    waiting: waitingList.map((r) => ({ ...r, dateLabel: shortDate(r.createdAt, timezone) })),
    waitingMore: waitingSorted.length - waitingList.length,
  };
}

export function subjectFor(digest) {
  const { newDemos, waitingOnYou } = digest.counts;
  return `Monday demo digest - ${newDemos} new demo${newDemos === 1 ? '' : 's'}, ${waitingOnYou} waiting on you`;
}

// ---------- plain text ----------

const REASON_TEXT = {
  overdue: 'Reply overdue',
  not_reviewed: 'Not reviewed yet',
  awaiting_decision: 'Waiting for your decision',
};

function scoreText(score) {
  return score == null ? 'no score yet' : `score ${score.toFixed(1)} / 5`;
}

function ageText(days) {
  if (days <= 0) return 'today';
  return days === 1 ? '1 day old' : `${days} days old`;
}

function entryText(r) {
  const meta = [r.genre, r.label].filter(Boolean).join(', ');
  return meta ? `${r.artist} - "${r.title}" (${meta})` : `${r.artist} - "${r.title}"`;
}

export function renderText(d) {
  const c = d.counts;
  const lines = [];
  lines.push('MONDAY DEMO DIGEST - Cyntron Records');
  lines.push(d.dateLong);
  lines.push('');
  lines.push('Hi Softmap, here is what happened at the demo desk since last Monday.');
  lines.push('');

  lines.push('AT A GLANCE');
  lines.push(`- New demos: ${c.newDemos}`);
  lines.push(c.averageScore == null
    ? '- Average AI score: no scores yet'
    : `- Average AI score: ${c.averageScore.toFixed(1)} / 5 (from ${c.scoredNew} new demo${c.scoredNew === 1 ? '' : 's'} with a score)`);
  lines.push(`- Waiting on you: ${c.waitingOnYou}`);
  lines.push('');

  lines.push('NEW THIS WEEK');
  if (!d.newDemos.length) {
    lines.push('No new demos since last Monday.');
  } else {
    d.newDemos.forEach((r, i) => {
      lines.push(`${i + 1}. ${entryText(r)} - ${scoreText(r.score)} - submitted ${r.dateLabel}`);
    });
    if (d.newMore > 0) lines.push(`...and ${d.newMore} more new demo${d.newMore === 1 ? '' : 's'} in the desk.`);
  }
  lines.push('');

  lines.push('WAITING ON YOU');
  if (!d.waiting.length) {
    lines.push('Nothing is waiting on you.');
  } else {
    for (const r of d.waiting) {
      const bits = [entryText(r)];
      if (r.score != null) bits.push(scoreText(r.score));
      bits.push(ageText(r.daysOld));
      lines.push(`- ${REASON_TEXT[r.reason]}: ${bits.join(' - ')}`);
    }
    if (d.waitingMore > 0) lines.push(`...and ${d.waitingMore} more waiting in the desk.`);
    lines.push('');
    lines.push(`Breakdown: not reviewed yet ${c.notReviewed}, waiting for your decision ${c.awaitingDecision}, reply overdue ${c.overdue}.`);
  }
  lines.push('');
  lines.push('Open the A&R desk to review and reply.');
  lines.push('');
  lines.push('New = arrived since last Monday. Waiting = not reviewed yet, or still needs your decision.');
  lines.push('Reply overdue = the artist has waited more than 7 days.');
  return lines.join('\n') + '\n';
}

// ---------- HTML email ----------

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

function pill(label, bg, fg) {
  return `<span style="display:inline-block;padding:2px 9px;border-radius:999px;background:${bg};color:${fg};font-size:12px;font-weight:600;line-height:1.5;">${escapeHtml(label)}</span>`;
}

function newItemHtml(r) {
  const meta = [r.genre, r.label].filter(Boolean).map(escapeHtml).join(' &middot; ');
  const score = r.score == null
    ? pill('No score yet', '#f1efec', '#5d5d66')
    : pill(`${r.score.toFixed(1)} / 5`, '#fbe9e7', '#a3251f');
  return `<tr><td style="padding:11px 0;border-bottom:1px solid #eeeae6;">
    <div style="font-size:15px;font-weight:600;line-height:1.35;color:#1b1b1f;">${escapeHtml(r.artist)} &mdash; &ldquo;${escapeHtml(r.title)}&rdquo;</div>
    ${meta ? `<div style="font-size:13px;color:#5d5d66;margin-top:2px;">${meta}</div>` : ''}
    <div style="font-size:13px;margin-top:6px;">${score}<span style="color:#77777f;margin-left:8px;">Submitted ${escapeHtml(r.dateLabel)}</span></div>
  </td></tr>`;
}

function waitingItemHtml(r) {
  const colors = {
    overdue: ['#fdeceb', '#a3251f'],
    not_reviewed: ['#fbf1e0', '#8a560c'],
    awaiting_decision: ['#eef2f8', '#3b5578'],
  };
  const [bg, fg] = colors[r.reason];
  const meta = [r.genre, r.label, r.score != null ? `score ${r.score.toFixed(1)} / 5` : '', ageText(r.daysOld)]
    .filter(Boolean).map(escapeHtml).join(' &middot; ');
  return `<tr><td style="padding:11px 0;border-bottom:1px solid #eeeae6;">
    <div style="margin-bottom:5px;">${pill(REASON_TEXT[r.reason], bg, fg)}</div>
    <div style="font-size:15px;font-weight:600;line-height:1.35;color:#1b1b1f;">${escapeHtml(r.artist)} &mdash; &ldquo;${escapeHtml(r.title)}&rdquo;</div>
    <div style="font-size:13px;color:#5d5d66;margin-top:2px;">${meta}</div>
  </td></tr>`;
}

function statCell(value, label) {
  return `<td width="33%" valign="top" style="padding:0 4px;">
    <div style="background:#faf6f4;border-radius:10px;padding:12px 6px;text-align:center;">
      <div style="font-size:26px;font-weight:700;line-height:1.1;color:#1b1b1f;">${escapeHtml(value)}</div>
      <div style="font-size:12px;color:#5d5d66;margin-top:3px;line-height:1.3;">${escapeHtml(label)}</div>
    </div>
  </td>`;
}

export function renderHtml(d) {
  const c = d.counts;
  const scorePreview = c.averageScore == null ? 'no scores yet' : c.averageScore.toFixed(1);

  const newRows = d.newDemos.length
    ? d.newDemos.map(newItemHtml).join('\n')
    : '<tr><td style="padding:10px 0;font-size:14px;color:#5d5d66;">No new demos since last Monday.</td></tr>';
  const newMoreNote = d.newMore > 0
    ? `<p style="margin:10px 0 0;font-size:13px;color:#5d5d66;">And ${d.newMore} more new demo${d.newMore === 1 ? '' : 's'} in the desk.</p>`
    : '';

  const waitingRows = d.waiting.length
    ? d.waiting.map(waitingItemHtml).join('\n')
    : '<tr><td style="padding:10px 0;font-size:14px;color:#5d5d66;">Nothing is waiting on you.</td></tr>';
  const waitingMoreNote = d.waitingMore > 0
    ? `<p style="margin:10px 0 0;font-size:13px;color:#5d5d66;">And ${d.waitingMore} more waiting in the desk.</p>`
    : '';
  const breakdown = d.waiting.length
    ? `<p style="margin:10px 0 0;font-size:13px;color:#5d5d66;line-height:1.5;">Not reviewed yet: ${c.notReviewed} &middot; Waiting for your decision: ${c.awaitingDecision} &middot; Reply overdue: ${c.overdue}</p>`
    : '';

  const preview = `${c.newDemos} new demo${c.newDemos === 1 ? '' : 's'}, ${c.waitingOnYou} waiting on you.`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>Monday demo digest</title>
</head>
<body style="margin:0;padding:0;background:#f4f2ef;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f4f2ef;">${escapeHtml(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4f2ef;">
<tr><td align="center" style="padding:16px 12px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#ffffff;border-radius:14px;font-family:${FONT};color:#1b1b1f;">

    <tr><td style="background:#c9332c;border-radius:14px 14px 0 0;padding:20px 22px;color:#ffffff;">
      <div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;opacity:0.85;">Cyntron Records &middot; Demo desk</div>
      <div style="font-size:24px;font-weight:700;line-height:1.2;margin-top:4px;">Monday demo digest</div>
      <div style="font-size:14px;opacity:0.9;margin-top:4px;">${escapeHtml(d.dateLong)} &middot; all labels</div>
    </td></tr>

    <tr><td style="padding:20px 22px 0;">
      <p style="margin:0 0 16px;font-size:15px;line-height:1.5;color:#2b2b30;">Hi Softmap, here is what happened at the demo desk since last Monday.</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 -4px;">
        <tr>
          ${statCell(String(c.newDemos), 'new demos')}
          ${statCell(scorePreview, 'average AI score')}
          ${statCell(String(c.waitingOnYou), 'waiting on you')}
        </tr>
      </table>
      <p style="margin:8px 0 0;font-size:12px;color:#77777f;line-height:1.5;">${c.averageScore == null
        ? 'No new demos have an AI score yet.'
        : `Average AI score is from ${c.scoredNew} new demo${c.scoredNew === 1 ? '' : 's'} with a score.`}</p>
    </td></tr>

    <tr><td style="padding:20px 22px 0;">
      <h2 style="margin:0 0 6px;font-size:16px;font-weight:700;color:#1b1b1f;">New this week</h2>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        ${newRows}
      </table>
      ${newMoreNote}
    </td></tr>

    <tr><td style="padding:22px 22px 0;">
      <h2 style="margin:0 0 6px;font-size:16px;font-weight:700;color:#1b1b1f;">Waiting on you</h2>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        ${waitingRows}
      </table>
      ${waitingMoreNote}
      ${breakdown}
    </td></tr>

    <tr><td style="padding:20px 22px 22px;">
      <div style="border-top:1px solid #eeeae6;padding-top:12px;font-size:12px;color:#77777f;line-height:1.55;">
        Open the A&amp;R desk to review and reply.<br>
        New = arrived since last Monday. Waiting = not reviewed yet, or still needs your decision. Reply overdue = the artist has waited more than 7 days.
      </div>
    </td></tr>

  </table>
</td></tr>
</table>
</body>
</html>
`;
}
