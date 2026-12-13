// Runs before every publish (see publish.sh). Copies the notes from the Career Vault's public folder
// (Writing/Public/) into content/. Only that one folder is read, and only finished articles go out:
//   Writing/Public/Posts/  →  content/writing/   (notes whose properties say status: ready or published)
// Anything else stays private: drafts, notes in review, notes with no status, and everything in
// Workbench/ (or the older Daily log/), a private working log that never publishes, even when marked ready.
// A note named "2026-12-11 Retries in llm.py" gets the title "Retries in llm.py" and the date 2026-12-11,
// unless its properties set title: or date:. Only title, date, summary, cover and toc are kept; every other
// property (tags, status, links to private notes) stays in the vault.
// The notes it wrote last time are listed in content/.public.json and removed first, so a note set back
// to draft comes off the site. The notes that were `ready` are listed in .public-ready.json (not committed)
// so mark-published.mjs can set them to `published` once the push has worked.
// Usage: node collect-public.mjs <Writing/Public folder>
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

const PUBLIC = process.argv[2];
const OUT = 'content';
const MANIFEST = path.join(OUT, '.public.json');
const READY = '.public-ready.json';
const fail = msg => { console.error(`STOP: ${msg}`); process.exit(1); };
if (!PUBLIC || !fs.existsSync(PUBLIC)) fail(`the public folder "${PUBLIC ?? ''}" was not found.`);

const SECTION = { Posts: 'writing' };
const PRIVATE = new Set(['Workbench', 'Daily log']);
const GO = new Set(['ready', 'published']);
const KEEP = ['title', 'date', 'summary', 'cover', 'toc'];
const ymd = d => d.toISOString().slice(0, 10);

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    if (e.name.startsWith('.')) return [];
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : e.name.endsWith('.md') ? [p] : [];
  });
}

// 1. Take last run's notes off, so this run decides afresh what is public.
if (fs.existsSync(MANIFEST)) {
  for (const f of JSON.parse(fs.readFileSync(MANIFEST, 'utf8'))) {
    const p = path.join(OUT, f);
    if (!p.startsWith(OUT + path.sep) || !p.endsWith('.md')) fail(`${MANIFEST} names "${f}", which isn't a note in content/.`);
    fs.rmSync(p, { force: true });
  }
}

// Notes already in content/, by name: a public note can't take the same name (links would be ambiguous).
const taken = new Map(walk(OUT).map(f => [path.basename(f, '.md').toLowerCase(), path.relative(OUT, f)]));

const errors = [], written = [], ready = [], held = [];
for (const file of walk(PUBLIC)) {
  const rel = path.relative(PUBLIC, file);
  const raw = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  let fm = {};
  try { fm = m ? YAML.parse(m[1]) || {} : {}; }
  catch (e) { errors.push(`the properties of ${rel} don't parse (${e.message.split('\n')[0]}).`); continue; }
  const status = String(fm.status ?? '').trim().toLowerCase();
  if (!GO.has(status)) { if (status) held.push(`${rel} (${status})`); continue; }
  if (fm.draft === true) { held.push(`${rel} (draft: true)`); continue; }

  const top = rel.split(path.sep)[0];
  if (PRIVATE.has(top)) { if (status === 'ready') held.push(`${rel} (${top}/ stays private)`); continue; }
  const dir = SECTION[top];
  if (!dir || top === rel) { errors.push(`${rel} is marked ${status} but isn't in Posts/. Move it there to publish it.`); continue; }

  // "2026-12-11 Retries in llm.py": the date and the title come from the name.
  const file_name = path.basename(file, '.md');
  const dated = file_name.match(/^(\d{4}-\d{2}-\d{2})[ _-]+(.+)$/);
  let body = m ? m[2] : raw;
  // Queries (Bases, Dataview) only work inside Obsidian and can list private notes: never published.
  body = body.replace(/^(`{3,}|~{3,})[ \t]*(dataview|dataviewjs|base|query|tasks)[^\n]*\n[\s\S]*?^\1[ \t]*$\n?/gm, '');
  const out = Object.fromEntries(KEEP.filter(k => fm[k] != null && fm[k] !== '').map(k => [k, fm[k]]));
  out.title ??= dated ? dated[2] : file_name;
  out.date ??= dated ? dated[1] : fs.statSync(file).mtime;
  if (out.date instanceof Date) out.date = ymd(out.date);

  const name = file_name;
  const clash = taken.get(name.toLowerCase());
  if (clash) { errors.push(`${rel} and content/${clash} have the same name. Rename one.`); continue; }
  const dest = path.join(dir, name + '.md');
  fs.mkdirSync(path.join(OUT, dir), { recursive: true });
  fs.writeFileSync(path.join(OUT, dest), `---\n${YAML.stringify(out).trimEnd()}\n---\n${body.replace(/^\n+/, '')}`);
  taken.set(name.toLowerCase(), dest);
  written.push(dest);
  if (status === 'ready') ready.push(rel);
}

if (errors.length) fail('\n  ' + errors.join('\n  '));
fs.writeFileSync(MANIFEST, JSON.stringify(written.sort(), null, 1) + '\n');
fs.writeFileSync(READY, JSON.stringify({ folder: path.resolve(PUBLIC), notes: ready }, null, 1) + '\n');
console.log(`Public folder: ${written.length} note${written.length === 1 ? '' : 's'} on the site, ${ready.length} new.`);
for (const r of ready) console.log(`  new: ${r}`);
if (held.length) console.log(`Not published yet:\n  ${held.join('\n  ')}`);
