// Runs before every publish (see publish.sh), after the vault's site/ folder is copied into content/.
// Finds notes anywhere else in the vault that are ready to publish and copies them into the right
// section of content/. A note is published when it has `publish: true`, no `draft: true`, and a
// type the site knows:
//   post → writing/   permanent → notes/concepts/   problem → notes/coding/
//   system-design → notes/system-design/   project → projects/   log → log/<project>/
// Book, film and music notes, essays and idea notes for the library (literature, film, music, essay, idea) are published
// by the library's own repository and skipped here. Any other type with `publish: true` stops the
// publish, so nothing goes out by accident. Some folders never publish, whatever a note says.
// Usage: node collect.mjs <vault folder>
//        node collect.mjs --garden <folder>   one folder of linked notes from another vault: only concept notes
//                                             (permanent → notes/concepts/) and maps of them (hub → notes/)
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

const GARDEN = process.argv[2] === '--garden';
const VAULT = process.argv[GARDEN ? 3 : 2];
const OUT = 'content';
const fail = msg => { console.error(`STOP: ${msg}`); process.exit(1); };
if (!VAULT || !fs.existsSync(VAULT)) fail('the vault folder was not given.');
// The garden is one folder, never a whole vault: a vault has private folders next to the notes.
if (GARDEN && fs.existsSync(path.join(VAULT, '.obsidian'))) fail('.garden points at a whole vault. Point it at the one folder of notes.');

const SECTION = GARDEN ? { permanent: 'notes/concepts', hub: 'notes' } : {
  post: 'writing',
  permanent: 'notes/concepts',
  problem: 'notes/coding',
  'system-design': 'notes/system-design',
  project: 'projects',
  log: 'log',
};
const KIND = { permanent: 'concept', hub: 'map', problem: 'coding', 'system-design': 'system-design' };
const LIBRARY = new Set(['literature', 'essay', 'idea', 'film', 'music']);
// Folders (from the vault's top) that never publish. site/ is already copied whole by publish.sh.
// More private folders can be listed one per line in .never (not committed), so this public file doesn't name them.
const NEVER = ['site', 'journal', 'personal', '_system', 'archive',
  ...(fs.existsSync('.never') ? fs.readFileSync('.never', 'utf8').split('\n').map(s => s.trim()).filter(Boolean) : [])]
  .map(d => d.toLowerCase());
// What a post keeps from its properties. Everything else (stage, next_redo, minutes, ...) stays private.
const KEEP = ['title', 'date', 'summary', 'project', 'cover', 'toc', 'kind'];
// What a project page drops.
const DROP = ['type', 'tags', 'publish', 'draft', 'stage', 'field', 'created', 'aliases'];

const kebab = s => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ymd = d => d.toISOString().slice(0, 10);
const linkName = v => String(v ?? '').trim().replace(/^\[\[|\]\]$/g, '').split('|')[0].split('#')[0].trim();

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    if (e.name.startsWith('.') || e.name === 'node_modules') return [];
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : e.name.endsWith('.md') ? [p] : [];
  });
}

const errors = [], skipped = [], collected = [];
// Notes already in content/ (from site/), by name: a collected note can't take the same name.
const taken = new Map(
  fs.existsSync(OUT) ? walk(OUT).map(f => [path.basename(f, '.md').toLowerCase(), 'site/' + path.relative(OUT, f)]) : []
);

for (const file of walk(VAULT)) {
  const rel = path.relative(VAULT, file);
  const raw = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  // Cheap check first: most notes never say publish: true.
  if (!/^publish:\s*true\s*$/m.test(raw)) continue;
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) continue;
  let fm;
  try { fm = YAML.parse(m[1]) || {}; }
  catch (e) { errors.push(`the properties of ${rel} don't parse (${e.message.split('\n')[0]}).`); continue; }
  if (fm.publish !== true) continue;
  const type = String(fm.type ?? '').trim();
  if (LIBRARY.has(type) && !GARDEN) continue; // the library publishes these
  const low = rel.toLowerCase(), blocked = NEVER.find(d => low === d || low.startsWith(d + '/'));
  if (blocked) {
    if (blocked !== 'site' && blocked !== '_system') skipped.push(`${rel} (${blocked}/ never publishes)`);
    continue;
  }
  if (fm.draft === true) { skipped.push(`${rel} (draft)`); continue; }
  if (!SECTION[type]) {
    errors.push(`${rel} has publish: true but its type is "${type || 'missing'}". The site publishes ${Object.keys(SECTION).join(', ')}. Change the type, or set publish: false.`);
    continue;
  }

  const name = path.basename(file, '.md');
  let dir = SECTION[type];
  if (type === 'log') {
    const project = linkName(fm.project);
    if (!project) { errors.push(`${rel} is a build log entry without project:. Add project: "[[Project name]]".`); continue; }
    dir = `log/${kebab(project)}`;
  }
  const clash = taken.get(name.toLowerCase());
  if (clash) { errors.push(`${rel} and ${clash} have the same name. Rename one.`); continue; }

  let body = m[2];
  // Queries (Dataview, Bases) only work inside Obsidian, and can list private notes: never published.
  body = body.replace(/^(`{3,}|~{3,})[ \t]*(dataview|dataviewjs|base|query|tasks)[^\n]*\n[\s\S]*?^\1[ \t]*$\n?/gm, '');

  let out;
  if (type === 'project') {
    out = Object.fromEntries(Object.entries(fm).filter(([k]) => !DROP.includes(k)));
  } else {
    // An idea note's "> **In one line:** ..." is its summary, shown under the title.
    const oneLine = body.match(/^>\s*\*\*In one line:?\*\*:?\s*(.+)$/m);
    if (oneLine && fm.summary == null) { fm.summary = oneLine[1].trim(); body = body.replace(oneLine[0] + '\n', '').replace(oneLine[0], ''); }
    fm.date ??= fm.created;
    if (KIND[type]) fm.kind ??= KIND[type];
    out = Object.fromEntries(KEEP.filter(k => fm[k] != null && fm[k] !== '').map(k => [k, fm[k]]));
  }
  // Without a date, the day the note last changed in the vault (not the day it was copied).
  out.date ??= fs.statSync(file).mtime;
  if (out.date instanceof Date) out.date = ymd(out.date);
  out.title ??= name;

  if (name.toLowerCase() === 'index') { errors.push(`${rel} can't be called "index". Rename it.`); continue; }
  const dest = path.join(OUT, dir, name + '.md');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, `---\n${YAML.stringify(out).trimEnd()}\n---\n${body.replace(/^\n+/, '')}`);
  taken.set(name.toLowerCase(), rel);
  collected.push(`${rel} → ${dir}/`);
}

if (errors.length) fail('\n  ' + errors.join('\n  '));
console.log(`Collected ${collected.length} note${collected.length === 1 ? '' : 's'} from ${GARDEN ? 'the garden' : 'the rest of the vault'}.`);
for (const c of collected) console.log(`  ${c}`);
if (skipped.length) {
  console.log(`Not published (publish: true, but):`);
  for (const s of skipped) console.log(`  ${s}`);
}
