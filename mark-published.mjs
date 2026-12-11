// Runs after a publish has been pushed (see publish.sh). Sets `status: ready` to `status: published` and adds
// `published: <today>` in the vault notes that collect-public.mjs listed in .public-ready.json, so the vault
// shows what is live. Only those two properties change; the note's text is untouched.
// Usage: node mark-published.mjs [Writing/Public folder]   (the folder defaults to the one in .public-ready.json;
// pass it when the vault is mounted at a different path from where the notes were collected)
import fs from 'node:fs';
import path from 'node:path';

const READY = '.public-ready.json';
if (!fs.existsSync(READY)) { console.log('Nothing to mark.'); process.exit(0); }
const { folder, notes } = JSON.parse(fs.readFileSync(READY, 'utf8'));
const base = process.argv[2] || folder;
const today = new Date().toISOString().slice(0, 10);

let n = 0;
for (const rel of notes) {
  const file = path.join(base, rel);
  if (!fs.existsSync(file)) { console.log(`  not found, left as it is: ${rel}`); continue; }
  const raw = fs.readFileSync(file, 'utf8');
  const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fm || !/^status:[ \t]*["']?ready["']?[ \t]*$/m.test(fm[1])) continue;
  let props = fm[1].replace(/^status:[ \t]*["']?ready["']?[ \t]*$/m, 'status: published');
  if (/^published:/m.test(props)) props = props.replace(/^published:.*$/m, `published: ${today}`);
  else props += `\npublished: ${today}`;
  fs.writeFileSync(file, raw.replace(fm[1], () => props));
  n++;
}
fs.rmSync(READY);
console.log(`Marked ${n} note${n === 1 ? '' : 's'} as published in the vault.`);
