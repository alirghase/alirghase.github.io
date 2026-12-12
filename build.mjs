// Builds the site from the notes in content/ (copied from the vault's site/ folder) into public/.
// Layout is newsletter-style: one reading column, every write-up a post in a section, an archive.
import fs from 'node:fs';
import path from 'node:path';
import { Marked } from 'marked';
import { markedHighlight } from 'marked-highlight';
import markedKatex from 'marked-katex-extension';
import markedFootnote from 'marked-footnote';
import hljs from 'highlight.js';
import YAML from 'yaml';

const SRC = 'content';
const OUT = 'public';
const BRAND = 'Ali';
const SITE = 'https://alirghase.github.io';
const LINKEDIN = 'https://www.linkedin.com/in/arghasemi/';
const CONTACT = [
  ['LinkedIn', LINKEDIN],
  ['GitHub', 'https://github.com/alirghase'],
  ['Ground Truth', 'https://alirghase.substack.com'],
];
const KATEX = JSON.parse(fs.readFileSync('node_modules/katex/package.json', 'utf8')).version;
const MERMAID = '11.6.0';
const IMAGE = /\.(png|jpe?g|gif|svg|webp|avif)$/i;

// ---------- reading notes ----------

function walk(dir, keep) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p, keep) : keep(e.name) ? [p] : [];
  });
}

// Obsidian conventions: the file name is the title unless `title:` says otherwise, file names can
// have spaces and capitals (the web address is made tidy), properties can hold [[links]], and a
// note doesn't need a date (the file's last change is used).
const kebab = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ymd = d => d.toISOString().slice(0, 10);

function readNote(file) {
  const raw = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  let fm = {};
  try { fm = m ? YAML.parse(m[1]) || {} : {}; }
  catch (e) { throw new Error(`The properties of ${file} don't parse (${e.message.split('\n')[0]}). A value with ": " in it needs quotes.`); }
  // Empty properties (`result:` with nothing after it) count as not set.
  for (const k of Object.keys(fm)) if (fm[k] === null || fm[k] === '') delete fm[k];
  let body = m ? m[2] : raw;
  const rel = path.relative(SRC, file).replace(/\.md$/, '');
  const name = path.basename(rel);
  const slugRel = rel.split('/').map(kebab).join('/');
  const slug = rel === 'index' ? '' : slugRel.replace(/(^|\/)index$/, '');
  if (name !== 'index') fm.title ??= name;
  fm.date ??= ymd(fs.statSync(file).mtime);
  if (fm.date instanceof Date) fm.date = ymd(fm.date);
  // A "# Heading" on the first line repeats the title: the page already shows it.
  body = body.replace(/^\s*# [^\n]*\n/, '');
  return { rel, slug, fm, body, name, base: name === 'index' ? path.basename(slug) || 'index' : name };
}

const notes = walk(SRC, n => n.endsWith('.md')).map(readNote).filter(n => !n.fm.draft);
const bySlug = {};
for (const n of notes) {
  if (bySlug[n.slug] !== undefined) throw new Error(`"${n.rel}" and "${bySlug[n.slug].rel}" would have the same web address. Rename one.`);
  bySlug[n.slug] = n;
}
const url = slug => '/' + (slug ? slug + '/' : '');
// A note's web address from a [[link]], a link in a property ("[[Parliament Watch]]") or a path.
const target = v => String(v ?? '').trim().replace(/^\[\[|\]\]$/g, '').split('|')[0].split('#')[0].trim();

// Images anywhere in content/ are served from /assets/, found by file name the way Obsidian finds them.
const assets = {};
for (const f of walk(SRC, n => IMAGE.test(n))) {
  const name = path.basename(f);
  if (assets[name]) throw new Error(`Two images are called "${name}". Rename one.`);
  assets[name] = f;
}
const assetUrl = name => {
  const base = path.basename(decodeURIComponent(String(name).replace(/^\[\[|\]\]$/g, '').split('|')[0]));
  if (!assets[base]) throw new Error(`Missing image: ${base}`);
  return '/assets/' + encodeURIComponent(base);
};

// Finds the note a link points to, ignoring case like Obsidian does.
function resolve(link) {
  const t = target(link).replace(/\.md$/, '').replace(/\/index$/, '');
  if (t === 'index' || t === '') return '';
  if (t in bySlug) return t;
  const low = t.toLowerCase(), last = path.basename(low);
  const hit = notes.find(n => n.rel.toLowerCase() === low) || notes.find(n => n.base.toLowerCase() === last) || notes.find(n => n.slug === kebab(last));
  if (!hit) throw new Error(`Link to a missing note: [[${link}]]`);
  return hit.slug;
}

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const slugify = s => String(s).toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

// ---------- Obsidian markdown ----------

// Code, inline code and maths are left exactly as written; Obsidian syntax is converted everywhere else.
const PROTECT = /^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$|(`+)[^\n]*?\2|\$\$[\s\S]+?\$\$|\$[^$\n]+?\$/gm;
function outsideCode(src, fn) {
  let out = '', last = 0;
  for (const m of src.matchAll(PROTECT)) { out += fn(src.slice(last, m.index)) + m[0]; last = m.index + m[0].length; }
  return out + fn(src.slice(last));
}

function obsidian(src) {
  return outsideCode(src, s => s
    // %% comments %% never reach the page
    .replace(/%%[\s\S]*?%%/g, '')
    // ![[plot.png]], ![[plot.png|caption]], ![[plot.png|600]]: a figure. ![[a note]] becomes a link.
    .replace(/!\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\\?\|([^\]]*))?\]\]/g, (_, file, opt = '') => {
      if (!IMAGE.test(file)) return `[[${file}]]`;
      const width = /^\d+(x\d+)?$/.test(opt.trim()) ? opt.trim().split('x')[0] : '';
      const cap = width ? '' : opt.trim();
      return `![${cap}](<asset:${file.trim()}${width ? '#w=' + width : ''}>${cap ? ` "${cap.replace(/"/g, '&quot;')}"` : ''})`;
    })
    // [[note]], [[note|label]], [[note#heading|label]] (and [[note\|label]] inside tables)
    .replace(/\[\[([^\]|#\\]*)(#[^\]|\\]*)?(?:\\?\|([^\]]+))?\]\]/g, (_, t, h, label) => {
      const anchor = h ? '#' + slugify(h.slice(1)) : '';
      return `[${label || t || (h ? h.slice(1) : '')}](${t ? url(resolve(t)) : ''}${anchor})`;
    })
    // ==highlight==
    .replace(/==([^=\n]+)==/g, '<mark>$1</mark>')
    // ![alt|300](plot.png): a width, Obsidian's way
    .replace(/!\[([^\]|]*)\|(\d+)(?:x\d+)?\]\((<[^>]+>|[^)\s]+)\)/g, (_, alt, w, src) => `![${alt}](<asset:${src.replace(/^<|>$/g, '')}#w=${w}>)`)
    // block ids (^abc123) at the end of a line are for linking inside Obsidian only
    .replace(/[ \t]\^[A-Za-z0-9-]+[ \t]*$/gm, '')
    // #tags in the text become quiet labels
    .replace(/(^|[ \t])#([A-Za-z][\w/-]*)(?![^\[]*\]\()/gm, '$1<span class="tag">#$2</span>'));
}

// Inline footnotes, ^[like this], become ordinary numbered footnotes at the end.
function inlineFootnotes(src) {
  const notesOut = [];
  const body = outsideCode(src, s => s.replace(/\^\[([^\]]+)\]/g, (_, t) => { notesOut.push(t); return `[^n${notesOut.length}]`; }));
  return notesOut.length ? body + '\n\n' + notesOut.map((t, i) => `[^n${i + 1}]: ${t}`).join('\n') + '\n' : body;
}

// Straight quotes become curly ones in the text (never in code).
const smart = h => h
  .replace(/(^|[\s(\[{>\u2014\u2013-])&quot;/g, '$1\u201c').replace(/&quot;/g, '\u201d')
  .replace(/(^|[\s(\[{>\u2014\u2013-])&#39;/g, '$1\u2018').replace(/&#39;/g, '\u2019');
const typo = s => smart(esc(s).replace(/'/g, '&#39;'));

// Callout types, grouped into four looks.
const CALLOUT = { note: 'key', info: 'key', abstract: 'key', summary: 'key', tldr: 'key', important: 'key',
  tip: 'good', hint: 'good', success: 'good', check: 'good', done: 'good',
  warning: 'warn', caution: 'warn', attention: 'warn', danger: 'warn', error: 'warn', bug: 'warn', failure: 'warn', fail: 'warn', missing: 'warn' };

let toc = [];
let ids = new Set();
const marked = new Marked(
  markedHighlight({
    emptyLangClass: 'hljs',
    langPrefix: 'hljs language-',
    highlight: (code, lang) => lang && lang !== 'mermaid' && hljs.getLanguage(lang) ? hljs.highlight(code, { language: lang }).value : code,
  }),
  markedKatex({ throwOnError: false }),
  markedFootnote(),
);
marked.use({ breaks: true, gfm: true });
marked.use({
  renderer: {
    text(t) { return smart(t); },
    checkbox(checked) { return `<input type="checkbox" disabled${checked ? ' checked' : ''}> `; },
    heading(text, level, raw) {
      let id = slugify(raw) || 'section', n = 2;
      while (ids.has(id)) id = `${slugify(raw)}-${n++}`;
      ids.add(id);
      if (level === 2) toc.push({ id, text: text.replace(/<[^>]+>/g, '') });
      return `<h${level} id="${id}">${text}</h${level}>\n`;
    },
    image(href, title, text) {
      const local = !/^(https?:|data:)/.test(href || '');
      const [file, frag = ''] = String(href).replace(/^asset:/, '').split('#');
      const src = local ? assetUrl(file) : href;
      const w = (frag.match(/^w=(\d+)$/) || [])[1];
      return `<figure><img src="${src}" alt="${esc(text || title || '')}" loading="lazy"${w ? ` width="${w}"` : ''}>${title ? `<figcaption>${marked.parseInline(title)}</figcaption>` : ''}</figure>`;
    },
    blockquote(quote) {
      // > [!type] Title   (add - or + after ] to make it fold)
      // (with Obsidian's line breaks, the title line ends in <br>)
      const m = quote.match(/^<p>\[!([\w-]+)\]([+-]?)(.*?)(<br>\n?|\n|<\/p>\n?)/);
      if (!m) return `<blockquote>\n${quote}</blockquote>\n`;
      const [all, type, fold, title, end] = m;
      const look = CALLOUT[type.toLowerCase()] || 'plain';
      const name = title.trim() || type[0].toUpperCase() + type.slice(1).toLowerCase();
      const body = (end.startsWith('</p>') ? '' : '<p>') + quote.slice(all.length);
      const inner = body.trim() ? `<div class="callout-body">${body}</div>` : '';
      return fold
        ? `<details class="callout ${look}"${fold === '+' ? ' open' : ''}><summary class="callout-title">${name}</summary>${inner}</details>\n`
        : `<div class="callout ${look}"><div class="callout-title">${name}</div>${inner}</div>\n`;
    },
  },
});

// Renders a note's body; returns the HTML and its section headings.
function render(src) {
  toc = []; ids = new Set();
  const html = marked.parse(obsidian(inlineFootnotes(src || '')))
    // a figure on its own line shouldn't sit inside a paragraph
    .replace(/<p>((?:<figure>[\s\S]*?<\/figure>\s*)+)<\/p>/g, '$1')
    // wide tables scroll sideways on a phone instead of squashing
    .replace(/<table>/g, '<div class="table"><table>').replace(/<\/table>/g, '</table></div>')
    // code blocks get a language label and a copy button; ```mermaid blocks become diagrams
    .replace(/<pre><code class="hljs(?: language-([^"]+))?">([\s\S]*?)<\/code><\/pre>/g, (_, lang, code) =>
      lang === 'mermaid' ? `<pre class="mermaid">${code}</pre>`
        : `<div class="code"><div class="code-head"><span>${esc(lang || '')}</span><button type="button" class="copy">Copy</button></div><pre><code class="hljs">${code}</code></pre></div>`);
  return { html, toc: [...toc] };
}
const md = s => render(s).html;
const inline = s => marked.parseInline(obsidian(String(s || '')));

const minutes = body => Math.max(1, Math.round(body.replace(/```[\s\S]*?```/g, '').split(/\s+/).filter(Boolean).length / 220));
const fmtDate = d => { const x = new Date(d); return isNaN(x) ? String(d ?? '') : x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };

// The picture for a post: `cover:` in its properties, or else its first image.
function picture(n) {
  if (n.fm.cover) return assetUrl(target(n.fm.cover));
  const m = obsidian(n.body).match(/!\[[^\]]*\]\((?:<(?:asset:)?([^>#]+)|(?:asset:)?([^)\s#]+))/);
  const f = m && (m[1] || m[2]);
  return f && !/^https?:/.test(f) && IMAGE.test(f) && assets[path.basename(decodeURIComponent(f))] ? assetUrl(f) : '';
}

// ---------- data ----------

const home = bySlug[''];
const SUBSCRIBE = home.fm.subscribe; // a newsletter sign-up link, once there is one
const NEWSLETTER = home.fm.newsletter;

// Every write-up is a post in one section, chosen by its folder.
const SECTIONS = [
  ['writing', 'Write-ups', 'writing/'],
  ['workbench', 'Workbench', 'workbench/'],
  ['labs', 'Labs', 'notes/labs/'],
  ['system-design', 'System design', 'notes/system-design/'],
  ['concepts', 'Concepts', 'notes/concepts/'],
  ['coding', 'Coding', 'notes/coding/'],
  ['notes', 'Notes', 'notes/'],
  ['log', 'Build log', 'log/'],
];
const posts = notes
  .filter(n => path.basename(n.rel) !== 'index')
  .map(n => ({ n, s: SECTIONS.find(([, , dir]) => n.rel.startsWith(dir)) }))
  .filter(x => x.s)
  .map(({ n, s }) => Object.assign(n, { section: s[0], sectionName: s[1], pic: picture(n) }))
  .sort((a, b) => String(b.fm.date).localeCompare(String(a.fm.date)));
// The home page and the feed leave out the build log (listed on each project's page and in the archive)
// and the workbench (its own block on the home page, and /workbench/).
// Garden notes (concepts and maps) aren't newsletter posts: they have their own page, /notes/, and their own menu item.
const GARDEN = ['concepts', 'notes'];
const garden = posts.filter(p => GARDEN.includes(p.section))
  .sort((a, b) => (b.fm.kind === 'map') - (a.fm.kind === 'map') || a.fm.title.localeCompare(b.fm.title));
const feed = posts.filter(p => p.section !== 'log' && p.section !== 'workbench' && !GARDEN.includes(p.section));
// Everything but the garden: what the archive is for.
const dated = posts.filter(p => !GARDEN.includes(p.section));
const logs = posts.filter(p => p.section === 'log');
const bench = posts.filter(p => p.section === 'workbench');
const BENCH_INTRO = 'What I am building and tinkering with, written most days. Small or big, as it happened.';
const usedSections = SECTIONS.filter(([id]) => dated.some(p => p.section === id));

// "Linked from": every published page that links to this one, worked out from the [[links]] in the notes.
const linkedFrom = new Map(notes.map(n => [n.slug, new Set()]));
for (const n of notes) outsideCode(n.body, s => {
  for (const [, t] of s.matchAll(/(?<!!)\[\[([^\]|#\\]+)/g)) { const to = resolve(t); if (to !== n.slug) linkedFrom.get(to).add(n.slug); }
  return s;
});
const backlinks = n => [...linkedFrom.get(n.slug)].map(s => bySlug[s]).filter(x => x.name !== 'index')
  .sort((a, b) => a.fm.title.localeCompare(b.fm.title));

// Every note in projects/ is a project page. A note with `lab:` is one of the Agent Labs.
const projectNotes = notes.filter(n => n.rel.startsWith('projects/') && n.name !== 'index');
const labs = projectNotes.filter(n => n.fm.lab !== undefined).sort((a, b) => Number(a.fm.lab) - Number(b.fm.lab));
const projects = projectNotes.filter(n => n.fm.lab === undefined).sort((a, b) => (a.fm.order ?? 99) - (b.fm.order ?? 99));
// Public repos: a link and one line each, from `repos:` in projects/index.md.
const repos = bySlug['projects']?.fm.repos || [];
const projectOf = p => p.fm.project ? bySlug[resolve(p.fm.project)] : null;
const postsFor = slug => posts.filter(x => x.fm.project && resolve(x.fm.project) === slug);

// ---------- pieces ----------

const pill = st => `<span class="pill ${/^(now|live|shipped)$/i.test(st) ? 'now' : ''}">${esc(st)}</span>`;
const contact = () => `<div class="contact">${CONTACT.map(([t, u]) => `<a href="${u}">${t}</a>`).join('')}</div>`;
const follow = (cls = 'btn', label = 'Subscribe') => SUBSCRIBE
  ? `<a class="${cls}" href="${esc(SUBSCRIBE)}">${esc(label)}</a>`
  : `<a class="${cls}" href="${LINKEDIN}">Follow on LinkedIn</a>`;
const meta = p => `<span>${esc(fmtDate(p.fm.date))}</span><span>${minutes(p.body)} min read</span>`;

const nameOf = p => p.fm.name || p.name;
const projectRow = p => `<a class="row" href="${url(p.slug)}">
  <h3>${typo(p.fm.title)}</h3><span class="meta">${p.fm.status ? pill(p.fm.status) : ''}${p.fm.launch ? `<span>Launch ${esc(p.fm.launch)}</span>` : ''}</span>
  <p><span class="sub">${esc(nameOf(p))}</span> · ${typo(p.fm.what)}</p></a>`;

// The result with its interval: `result: 72%`, `low: 64`, `high: 79` (on 0–100, or `scale: [min, max]`).
const hasCI = fm => fm.low !== undefined && fm.high !== undefined;
function interval(fm) {
  const [lo, hi] = [].concat(fm.scale || [0, 100]).map(Number);
  const x = v => (4 + (Number(v) - lo) / (hi - lo) * 232).toFixed(1);
  const v = parseFloat(String(fm.result ?? '').replace(/[^\d.-]/g, ''));
  const on = hasCI(fm) && !isNaN(v);
  return `<svg class="interval" viewBox="0 0 240 16" preserveAspectRatio="none" aria-hidden="true">
    <line class="track${on ? '' : ' empty'}" x1="4" y1="8" x2="236" y2="8"/><line class="tick" x1="4" y1="3" x2="4" y2="13"/><line class="tick" x1="236" y1="3" x2="236" y2="13"/>
    ${on ? `<line class="ci" x1="${x(fm.low)}" y1="8" x2="${x(fm.high)}" y2="8"/><circle class="pt" cx="${x(v)}" cy="8" r="4"/>` : ''}</svg>`;
}
const rangeText = fm => hasCI(fm) ? `${esc(fm.low)}–${esc(fm.high)}${fm.unit ? ' ' + esc(fm.unit) : ''}, ${esc(fm.level || '95% interval')}` : '';

// One lab in the list: its number, name, question, field, and the result (or "Not measured yet").
const labRow = l => {
  const fm = l.fm, measured = fm.result !== undefined, w = postsFor(l.slug).filter(x => x.section !== 'log');
  return `<a class="lab" href="${url(l.slug)}">
  <div class="lab-no">${esc(fm.lab)}</div>
  <div class="lab-main">
    <div class="kicker">${esc(fm.skill || '')}${fm.field ? ` · ${esc(fm.field)}` : ''}</div>
    <h3>${esc(nameOf(l))}</h3>
    <p class="lab-q">${typo(fm.title)}</p>
    <div class="lab-result${measured ? '' : ' pending'}">
      ${measured ? `<span class="lab-value">${esc(fm.result)}</span>` : ''}
      ${measured && !hasCI(fm) ? '' : interval(fm)}
      <span class="lab-note">${measured ? (rangeText(fm) || typo(fm.result_label || '')) : 'Not measured yet'}${w.length ? ` · Write-up` : ''}</span>
    </div>
  </div></a>`;
};

// A public repo: its live app when there is one (`app:`), a screenshot (`image:`) and the code.
const repoRow = r => `<div class="row repo">
  <div><h3><a href="${esc(r.app || r.url)}">${esc(r.name)}</a></h3><p>${esc(r.what)}</p>
  <div class="row-links">${r.app ? `<a href="${esc(r.app)}">Try it ↗</a>` : ''}<a href="${esc(r.url)}">Code ↗</a></div></div>
  ${r.image ? `<a href="${esc(r.app || r.url)}" tabindex="-1"><img class="thumb" src="${assetUrl(r.image)}" alt="" loading="lazy"></a>` : ''}</div>`;

// A post in a list: section, title, subtitle, date, and its picture on the right.
const postRow = p => `<a class="post-row" href="${url(p.slug)}" data-s="${p.section}">
  <div><div class="kicker">${esc(p.sectionName)}</div><h3>${typo(p.fm.title)}</h3>
  ${p.fm.summary ? `<p class="dek">${typo(p.fm.summary)}</p>` : ''}<div class="meta">${meta(p)}</div></div>
  ${p.pic ? `<img class="thumb" src="${p.pic}" alt="" loading="lazy">` : ''}</a>`;

// A garden note in a list: its title and its one line. No dates: these get better over time, not older.
const noteRow = p => `<a class="row" href="${url(p.slug)}"><h3>${typo(p.fm.title)}</h3>${p.fm.kind === 'map' ? '<span class="meta">Map</span>' : ''}
  ${p.fm.summary || p.fm.what ? `<p>${typo(p.fm.summary || p.fm.what)}</p>` : ''}</a>`;
const linkedFromBlock = p => { const l = backlinks(p); return l.length ? `<section class="linked"><div class="sec-head"><h2>Linked from</h2></div>${l.map(noteRow).join('')}</section>` : ''; };

const featured = p => `<a class="featured" href="${url(p.slug)}">
  ${p.pic ? `<img class="cover" src="${p.pic}" alt="">` : ''}
  <div class="kicker">${esc(p.sectionName)}</div><h2>${typo(p.fm.title)}</h2>
  ${p.fm.summary ? `<p class="dek">${typo(p.fm.summary)}</p>` : ''}<div class="meta">${meta(p)}</div></a>`;

// A project's skills box: the core skills it builds, from `skills:` in its properties.
const skillsBox = fm => fm.skills?.length ? `<section class="skills" id="skills"><h2>${esc(fm.skills_title || "Skills I'm building")}</h2>
  ${fm.skills_intro ? `<p class="small">${inline(fm.skills_intro)}</p>` : ''}
  <ul>${fm.skills.map(k => `<li><div class="skill-head"><h3>${esc(k.skill)}</h3>${k.level ? `<span class="pill ${/main/i.test(k.level) ? 'finding-tag' : ''}">${esc(k.level)}</span>` : ''}</div>
  ${k.learn ? `<p>${inline(k.learn)}</p>` : ''}</li>`).join('')}</ul></section>` : '';

const finding = p => {
  const fm = p.fm, what = fm.measures || fm.number;
  if (!what) return '';
  return fm.result !== undefined
    ? `<div class="finding"><div class="num">${esc(fm.result)}${hasCI(fm) ? interval(fm) : ''}<small>${rangeText(fm) || typo(fm.result_label || 'Measured')}</small></div>
      <div><h3>The result</h3><p>${inline(what)}</p></div></div>`
    : `<div class="finding"><div class="num pending">${interval(fm)}<small>Not measured yet</small></div>
      <div><h3>What it measures</h3><p>${inline(what)}</p></div></div>`;
};

const subscribeBox = () => `<div class="subscribe"><p>${SUBSCRIBE ? `New write-ups by email${NEWSLETTER ? `, in ${esc(NEWSLETTER)}` : ''}.` : 'Every new write-up goes on LinkedIn.'}</p>${follow()}</div>`;

// ---------- pages ----------

const labsIntro = () => bySlug['projects']?.fm.labs_intro;

function homePage() {
  return `<div class="col">
    <header class="masthead">
      <img class="avatar big" src="/avatar.jpg" alt="${esc(BRAND)}">
      <div class="eyebrow">${esc(BRAND)}${home.fm.eyebrow ? ` · ${esc(home.fm.eyebrow)}` : ''}</div>
      <h1>${typo(home.fm.headline)}</h1>
      <p class="lede">${typo(home.fm.lede)}</p>
      <div class="cta">${feed.length ? follow('btn', NEWSLETTER ? `Subscribe to ${NEWSLETTER}` : 'Subscribe') : `<a class="btn" href="/projects/">See projects →</a>`}<a class="btn ghost" href="${CONTACT[1][1]}">GitHub</a></div>
    </header>
    ${home.body.trim() ? `<div class="prose">${md(home.body)}</div>` : ''}
    ${bench.length ? `<section id="workbench"><div class="sec-head"><h2>From the workbench</h2><a href="/workbench/">All entries →</a></div>
      ${bench.slice(0, 3).map(postRow).join('')}</section>` : ''}
    ${feed.length ? `<section class="latest">${featured(feed[0])}
      ${feed.slice(1, 6).map(postRow).join('')}
      ${feed.length > 6 ? `<a class="more" href="/archive/">See all posts →</a>` : ''}</section>` : ''}
    ${labs.length ? `<section id="labs"><div class="sec-head"><h2>Agent Labs</h2><a href="/projects/">All projects →</a></div>
      ${labsIntro() ? `<p class="sec-intro">${typo(labsIntro())}</p>` : ''}
      <div class="labs">${labs.map(labRow).join('')}</div></section>` : ''}
    ${projects.length || repos.length ? `<section><div class="sec-head"><h2>${labs.length ? 'After the labs' : 'Projects'}</h2></div>
      ${projects.map(projectRow).join('')}${repos.map(repoRow).join('')}</section>` : ''}
    ${garden.length ? `<section><div class="sec-head"><h2>Notes</h2><a href="/notes/">All notes →</a></div>
      ${garden.slice(0, 3).map(noteRow).join('')}</section>` : ''}
    ${logs.length ? `<section><div class="sec-head"><h2>Build log</h2><a href="/archive/#log">All entries →</a></div>
      ${logs.slice(0, 3).map(postRow).join('')}</section>` : ''}
  </div>`;
}

function archivePage() {
  return `<div class="col">
    <h1>Archive</h1>
    ${usedSections.length > 1 ? `<div class="chips"><button type="button" data-s="" class="on">All</button>${usedSections.map(([id, name]) => `<button type="button" data-s="${id}">${esc(name)}</button>`).join('')}</div>` : ''}
    <div class="list">${dated.map(postRow).join('')}</div>
  </div>
  <script>
  const chips = [...document.querySelectorAll('.chips button')], rows = [...document.querySelectorAll('.list .post-row')];
  function show(s) {
    if (!chips.some(c => c.dataset.s === s)) s = '';
    chips.forEach(c => c.classList.toggle('on', c.dataset.s === s));
    rows.forEach(r => r.hidden = !!s && r.dataset.s !== s);
  }
  chips.forEach(c => c.onclick = () => { history.replaceState(null, '', c.dataset.s ? '#' + c.dataset.s : location.pathname); show(c.dataset.s); });
  show(location.hash.slice(1));
  </script>`;
}

// /writing/ and /notes/: one section's posts, with the intro from its index note.
function sectionPage(note, ids) {
  const list = dated.filter(p => ids.includes(p.section)), grows = garden.filter(p => ids.includes(p.section));
  return `<div class="col">
    <h1>${esc(note.fm.headline || note.fm.title)}</h1>
    ${note.body.trim() ? `<div class="prose lede">${md(note.body)}</div>` : ''}
    <div class="list">${grows.map(noteRow).join('')}${list.map(postRow).join('')}</div>
    ${dated.length ? `<p class="small more"><a href="/archive/">All posts →</a></p>` : ''}
  </div>`;
}

function projectsPage(note) {
  return `<div class="col">
    <h1>${typo(note.fm.headline || note.fm.title)}</h1>
    ${note.body.trim() ? `<div class="prose lede">${md(note.body)}</div>` : ''}
    ${labs.length ? `<section><div class="sec-head"><h2>Agent Labs</h2></div>
      ${note.fm.labs_intro ? `<p class="sec-intro">${typo(note.fm.labs_intro)}</p>` : ''}
      <div class="labs">${labs.map(labRow).join('')}</div></section>` : ''}
    ${projects.length ? `<section><div class="sec-head"><h2>${labs.length ? 'After the labs' : 'Building now'}</h2></div>
      ${projects.map(projectRow).join('')}</section>` : ''}
    ${repos.length ? `<section><div class="sec-head"><h2>Small apps</h2></div>
      ${repos.map(repoRow).join('')}</section>` : ''}
  </div>`;
}

function projectPage(p) {
  const fm = p.fm;
  const mine = postsFor(p.slug);
  const write = mine.filter(x => x.section !== 'log'), log = mine.filter(x => x.section === 'log');
  return `<div class="col">
    <a class="back" href="/projects/">← Projects</a>
    <div class="eyebrow" style="margin-top:22px">${fm.lab !== undefined ? `Lab ${esc(fm.lab)} · ` : ''}${esc(nameOf(p))}</div>
    <h1>${typo(fm.title)}</h1>
    ${fm.what ? `<p class="lede">${typo(fm.what)}</p>` : ''}
    ${finding(p)}
    <ul class="facts">
      ${fm.skill ? `<li><span>Skill</span><span>${esc(fm.skill)}</span></li>` : ''}
      ${fm.field ? `<li><span>Field</span><span>${esc(fm.field)}</span></li>` : ''}
      ${fm.data ? `<li><span>Data</span><span>${esc(fm.data)}</span></li>` : ''}
      ${fm.status ? `<li><span>Status</span><span>${pill(fm.status)}</span></li>` : ''}
      ${fm.who ? `<li><span>For</span><span>${esc(fm.who)}</span></li>` : ''}
      ${fm.launch ? `<li><span>Launch</span><span>${esc(fm.launch)}</span></li>` : ''}
      ${fm.ships ? `<li><span>Ships</span><span>${esc(fm.ships)}</span></li>` : ''}
      ${fm.stack ? `<li><span>Built with</span><span class="stack">${[].concat(fm.stack).map(t => `<span>${esc(t)}</span>`).join('')}</span></li>` : ''}
    </ul>
    ${fm.app || fm.code ? `<div class="links">${fm.app ? `<a href="${fm.app}">Try it ↗</a>` : ''}${fm.code ? `<a href="${fm.code}">Code ↗</a>` : ''}</div>` : ''}
    ${skillsBox(fm)}
    <div class="prose">${md(p.body)}</div>
    ${write.length ? `<section><div class="sec-head"><h2>Write-ups</h2></div>${write.map(postRow).join('')}</section>` : ''}
    ${log.length ? `<section><div class="sec-head"><h2>Build log</h2></div>${log.map(postRow).join('')}</section>` : ''}
    ${linkedFromBlock(p)}
    ${projects.length > 1 || repos.length ? `<section><div class="sec-head"><h2>More projects</h2><a href="/projects/">All projects →</a></div>
      ${projects.filter(x => x !== p).map(projectRow).join('')}${repos.map(repoRow).join('')}</section>` : ''}
    <p class="small more"><a href="/about/">About me →</a></p>
  </div>`;
}

// A garden note: no byline, no newsletter box. It ends with the notes that link to it, so there's always a next click.
function notePage(p) {
  const { html } = render(p.body);
  return `<article class="col post note">
    <div class="kicker"><a href="/notes/">Notes</a>${p.fm.kind === 'map' ? ' · Map' : ''}</div>
    <h1>${typo(p.fm.title)}</h1>
    ${p.fm.summary ? `<p class="subtitle">${typo(p.fm.summary)}</p>` : ''}
    <div class="prose">${html}</div>
    ${linkedFromBlock(p)}
    <p class="small more"><a href="/notes/">All notes →</a></p>
  </article>`;
}

// One post: write-up, lab, system design, concept, coding problem or build log entry.
function postPage(p) {
  const proj = projectOf(p);
  const { html, toc } = render(p.body);
  const same = posts.filter(x => x.section === p.section);
  const i = same.indexOf(p), newer = same[i - 1], older = same[i + 1];
  return `<article class="col post">
    <div class="kicker">${proj ? `<a href="${url(proj.slug)}">${esc(nameOf(proj))}</a> · ` : ''}<a href="/archive/#${p.section}">${esc(p.sectionName)}</a></div>
    <h1>${typo(p.fm.title)}</h1>
    ${p.fm.summary ? `<p class="subtitle">${typo(p.fm.summary)}</p>` : ''}
    <div class="byline"><img class="avatar" src="/avatar.jpg" alt="">
      <div><div class="author">${BRAND}</div><div class="meta">${meta(p)}</div></div>
      <button type="button" class="share" data-url="${SITE}${url(p.slug)}">Copy link</button></div>
    ${p.fm.cover ? `<figure class="hero"><img src="${p.pic}" alt=""></figure>` : ''}
    ${toc.length >= 4 && minutes(p.body) >= 5 && p.fm.toc !== false ? `<details class="toc"><summary>Contents</summary><ol>${toc.map(h => `<li><a href="#${h.id}">${h.text}</a></li>`).join('')}</ol></details>` : ''}
    <div class="prose">${html}</div>
    ${linkedFromBlock(p)}
    ${subscribeBox()}
    ${newer || older ? `<nav class="pager">${older ? `<a href="${url(older.slug)}"><small>← Older</small>${esc(older.fm.title)}</a>` : '<span></span>'}${newer ? `<a href="${url(newer.slug)}"><small>Newer →</small>${esc(newer.fm.title)}</a>` : ''}</nav>` : ''}
  </article>`;
}

function plainPage(note) {
  return `<div class="col about">
    <h1>${esc(note.fm.headline || note.fm.title)}</h1>
    <div class="prose">${md(note.body)}</div>
    ${note.slug === 'about' ? contact() : ''}
  </div>`;
}

// ---------- layout ----------

const CSS = fs.readFileSync('style.css', 'utf8');
// Archive stays out of the menu until something is published.
const NAV = [['Workbench', '/workbench/', bench.length], ['Archive', '/archive/', dated.length], ['Projects', '/projects/', 1], ['Notes', '/notes/', garden.length], ['Library', '/library/', 1], ['About', '/about/', 1]]
  .filter(([, , n]) => n);

function layout({ title, active, main, description, image, article, path: here }) {
  const desc = description || home.fm.lede;
  const math = main.includes('class="katex');
  const code = main.includes('class="code"');
  const diagram = main.includes('class="mermaid"');
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title === BRAND ? BRAND : `${title} · ${BRAND}`)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="${article ? 'article' : 'website'}">
<meta property="og:image" content="${SITE}${image || '/avatar.jpg'}"><meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">
<link rel="icon" href="/avatar.jpg">
${feed.length ? `<link rel="alternate" type="application/rss+xml" title="${BRAND}" href="/feed.xml">` : ''}
${here !== undefined ? `<link rel="canonical" href="${SITE}${here}"><meta property="og:url" content="${SITE}${here}">` : ''}
${home.fm.google_site_verification ? `<meta name="google-site-verification" content="${esc(home.fm.google_site_verification)}">` : ''}
${home.fm.goatcounter ? `<script data-goatcounter="https://${esc(home.fm.goatcounter)}.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Lora:ital,wght@0,400;0,500;0,600;1,400&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
${math ? `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@${KATEX}/dist/katex.min.css">` : ''}
<script>try{const t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t}catch(e){}</script>
<style>${CSS}</style>
</head>
<body>
<header class="top"><div class="wrap">
  <a class="brand" href="/"><img class="avatar tiny" src="/avatar.jpg" alt="">${BRAND}</a>
  <nav>${NAV.map(([t, u]) => `<a href="${u}"${active === u ? ' class="active"' : ''}>${t}</a>`).join('')}
    <button class="theme" id="theme" aria-label="Switch between light and dark"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 1.75a6.25 6.25 0 0 1 0 12.5z" fill="currentColor"/></svg></button>${feed.length ? follow('btn small-btn') : ''}</nav>
</div></header>
<main><div class="wrap">${main}</div></main>
<footer><div class="wrap"><span>© ${new Date().getFullYear()} ${BRAND}</span><span>${feed.length ? `<a href="/feed.xml">RSS</a> · ` : ''}Written in Obsidian.</span></div></footer>
<script>
document.getElementById('theme').onclick = () => {
  const r = document.documentElement;
  const dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  r.dataset.theme = dark ? 'light' : 'dark';
  try { localStorage.setItem('theme', r.dataset.theme); } catch (e) {}
};
document.querySelectorAll('.share').forEach(b => b.onclick = () =>
  navigator.clipboard.writeText(b.dataset.url).then(() => { b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy link', 1500); }));
${code ? `document.querySelectorAll('.code .copy').forEach(b => b.onclick = () =>
  navigator.clipboard.writeText(b.closest('.code').querySelector('pre').innerText).then(() => { b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy', 1500); }));` : ''}
</script>
${diagram ? `<script type="module">
import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@${MERMAID}/dist/mermaid.esm.min.mjs';
const r = document.documentElement;
const dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
mermaid.initialize({ startOnLoad: false, theme: dark ? 'dark' : 'neutral' });
await mermaid.run();
</script>` : ''}
</body>
</html>`;
}

// ---------- write ----------

fs.rmSync(OUT, { recursive: true, force: true });
function emit(slug, html) {
  const dir = path.join(OUT, slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
}

const emptySection = n => ({ writing: ['writing'], notes: ['labs', 'system-design', 'concepts', 'coding', 'notes'] })[n.slug]?.every(id => !posts.some(p => p.section === id));
for (const n of notes) {
  if (emptySection(n)) continue;
  let main, active = '';
  if (n.slug === '') main = homePage();
  else if (n.slug === 'projects') { main = projectsPage(n); active = '/projects/'; }
  else if (n.rel.startsWith('projects/')) { main = projectPage(n); active = '/projects/'; }
  else if (n.slug === 'writing') { main = sectionPage(n, ['writing']); active = '/archive/'; }
  else if (n.slug === 'workbench') { main = sectionPage(n, ['workbench']); active = '/workbench/'; }
  else if (n.slug === 'notes') { main = sectionPage(n, ['labs', 'system-design', 'concepts', 'coding', 'notes']); active = '/notes/'; }
  else if (GARDEN.includes(n.section)) { main = notePage(n); active = '/notes/'; }
  else if (n.section) { main = postPage(n); active = n.section === 'workbench' ? '/workbench/' : '/archive/'; }
  else { main = plainPage(n); active = `/${n.slug}/`; }
  const title = n.slug === '' ? BRAND : n.rel.startsWith('projects/') && n.name !== 'index' ? nameOf(n) : n.fm.title;
  emit(n.slug, layout({ title, active, main, description: n.fm.summary || n.fm.what || n.fm.lede, image: n.pic, article: !!n.section, path: url(n.slug) }));
}
if (bench.length && !bySlug['workbench']) emit('workbench', layout({ title: 'Workbench', active: '/workbench/', path: '/workbench/', description: BENCH_INTRO,
  main: sectionPage({ fm: { headline: 'Workbench' }, body: BENCH_INTRO }, ['workbench']) }));
if (dated.length) emit('archive', layout({ title: 'Archive', active: '/archive/', main: archivePage(), path: '/archive/' }));
fs.writeFileSync(path.join(OUT, '404.html'),
  layout({ title: 'Not found', main: `<div class="col"><h1>Nothing here.</h1><p class="lede"><a href="/">Back to the start →</a></p></div>` }));
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
// The menu, for the library (its own repository) to show the same one. publish.sh hands it over.
fs.writeFileSync(path.join(OUT, 'nav.json'), JSON.stringify(NAV.map(([title, url]) => ({ title, url }))) + '\n');

// Images, the avatar (header, bylines, link previews) and the home page banner
fs.copyFileSync('avatar.jpg', path.join(OUT, 'avatar.jpg'));
fs.copyFileSync('header.jpg', path.join(OUT, 'header.jpg'));
// Google Search Console's ownership file(s), served at the site root
for (const f of fs.readdirSync('.').filter(f => /^google[0-9a-f]+\.html$/.test(f))) fs.copyFileSync(f, path.join(OUT, f));
if (Object.keys(assets).length) fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
for (const [name, file] of Object.entries(assets)) fs.copyFileSync(file, path.join(OUT, 'assets', name));

// Sitemap and robots.txt, so search engines find every page
const pages = [...notes.filter(n => !emptySection(n)).map(n => [url(n.slug), n.fm.date]), ...(dated.length ? [['/archive/']] : []), ...(bench.length && !bySlug['workbench'] ? [['/workbench/']] : [])];
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(([u, d]) => `<url><loc>${SITE}${u}</loc>${/^\d{4}-\d{2}-\d{2}/.test(String(d ?? '')) ? `<lastmod>${String(d).slice(0, 10)}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);

// RSS feed of the posts (not the build log)
const x = s => esc(s).replace(/'/g, '&apos;');
fs.writeFileSync(path.join(OUT, 'feed.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>${BRAND}</title><link>${SITE}/</link><description>${x(home.fm.lede)}</description>
${feed.map(p => `<item><title>${x(p.fm.title)}</title><link>${SITE}${url(p.slug)}</link><guid>${SITE}${url(p.slug)}</guid>
<pubDate>${new Date(p.fm.date).toUTCString()}</pubDate><description>${x(p.fm.summary || '')}</description></item>`).join('\n')}
</channel></rss>
`);

// Old addresses forward to /projects/ so links people saved still work.
const REDIRECTS = {
  'site-preview': '/',
  'roadmap': '/projects/',
  'now': '/',
  'daily': '/',
  'projects/invader-kitchen': '/projects/',
  'log/invader-kitchen/2026-11-01': '/projects/',
  'projects/edulis': '/projects/',
  'log/edulis/2026-11-01': '/projects/',
};
for (const [from, to] of Object.entries(REDIRECTS)) {
  fs.mkdirSync(path.join(OUT, from), { recursive: true });
  fs.writeFileSync(path.join(OUT, from, 'index.html'),
    `<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=${to}"><link rel="canonical" href="${SITE}${to}"><title>${BRAND}</title><a href="${to}">${BRAND}</a>`);
}
console.log(`Built ${notes.length} notes and ${Object.keys(assets).length} images into ${OUT}/.`);
