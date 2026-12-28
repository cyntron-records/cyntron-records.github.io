// Reads the site's database schema from the repo so the digest uses the real table and column names.
// There is no sql/schema.sql in this repo yet, so it also reads the migration SQL inside server.ts.
// If sql/schema.sql is added later, it is read too.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = join(HERE, '..', '..');

const RESERVED = /^(constraint|primary|unique|check|foreign|exclude)$/i;

function splitTopLevel(body) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (ch === ',' && depth === 0) {
      parts.push(body.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(body.slice(start));
  return parts;
}

function collect(sql, tables) {
  // CREATE TABLE [IF NOT EXISTS] name ( ... )
  const createRe = /CREATE\s+TABLE(?:\s+IF\s+NOT\s+EXISTS)?\s+"?(\w+)"?\s*\(/gi;
  let m;
  while ((m = createRe.exec(sql))) {
    const name = m[1].toLowerCase();
    const open = m.index + m[0].length - 1;
    let depth = 0;
    let close = -1;
    for (let i = open; i < sql.length; i++) {
      if (sql[i] === '(') depth++;
      else if (sql[i] === ')') {
        depth--;
        if (depth === 0) {
          close = i;
          break;
        }
      }
    }
    if (close === -1) continue;
    const cols = tables.get(name) || new Set();
    for (const part of splitTopLevel(sql.slice(open + 1, close))) {
      const text = part.trim();
      if (!text) continue;
      const first = text.split(/\s+/)[0];
      if (RESERVED.test(first)) continue;
      const col = first.replace(/["`]/g, '').toLowerCase();
      if (/^[a-z_][a-z0-9_]*$/.test(col)) cols.add(col);
    }
    tables.set(name, cols);
  }
  // ALTER TABLE name ADD COLUMN [IF NOT EXISTS] col
  const alterRe = /ALTER\s+TABLE(?:\s+IF\s+EXISTS)?\s+"?(\w+)"?\s+ADD\s+COLUMN(?:\s+IF\s+NOT\s+EXISTS)?\s+"?(\w+)"?/gi;
  while ((m = alterRe.exec(sql))) {
    const name = m[1].toLowerCase();
    const cols = tables.get(name) || new Set();
    cols.add(m[2].toLowerCase());
    tables.set(name, cols);
  }
}

export function readRepoSchema(repoRoot = REPO_ROOT) {
  const files = [];
  const sqlFile = join(repoRoot, 'sql', 'schema.sql');
  if (existsSync(sqlFile)) files.push(sqlFile);
  const serverFile = join(repoRoot, 'server.ts');
  if (existsSync(serverFile)) files.push(serverFile);
  if (!files.length) throw new Error('No schema found. Looked for sql/schema.sql and server.ts in ' + repoRoot);
  const tables = new Map();
  for (const file of files) collect(readFileSync(file, 'utf8'), tables);
  return tables;
}

// The digest needs the demos table. The labels table is optional and only used for the label name.
export function resolveSchema(repoRoot = REPO_ROOT) {
  const tables = readRepoSchema(repoRoot);
  const demos = tables.get('demos');
  if (!demos) throw new Error('The repo schema has no demos table in ' + repoRoot);
  const required = ['artist_name', 'track_title', 'genre', 'status', 'rating', 'created_at'];
  const missing = required.filter((col) => !demos.has(col));
  if (missing.length) throw new Error('The demos table is missing columns: ' + missing.join(', '));
  const labels = tables.get('labels');
  const hasLabel = demos.has('label_id') && Boolean(labels && labels.has('id') && labels.has('name'));
  return { tables, demos, labels: labels || new Set(), hasLabel };
}
