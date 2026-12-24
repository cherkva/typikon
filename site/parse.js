// Reads the Markdown files into pages. A page is one address, such as may/21, and
// holds the blocks of text that belong to it.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FILES } from './names.js';

const SECTION = /^<!-- \/(\S+)\/(?: (.+?))? -->$/;
const ANCHORS = /^<!-- ((?:#\S+ ?)+)-->$/;
const NOTE = /^\[\^([^\]]+)\]: (.+)$/;
export const MARK = /⟦(\d+)⟧/g;

const kind = src =>
  /^#{1,4} /.test(src) ? 'heading' : /^\|/.test(src) ? 'table' : src === '\\*' ? 'rule' : /^⟦\d+⟧$/.test(src) ? 'mark' : 'text';

// Blank lines divide blocks. A heading, a marker or the next item of a numbered
// list also starts a new one.
function blocks(source) {
  const out = [];
  let open = null;
  source.split('\n').forEach((text, i) => {
    const alone = /^(#{1,4} |<!--|\[\^[^\]]+\]: )/.test(text);
    if (!text.trim()) open = null;
    else if (open && !alone && !/^\d+\. /.test(text)) open.src += `\n${text}`;
    else {
      out.push({ src: text, line: i + 1 });
      open = alone ? null : out.at(-1);
    }
  });
  return out;
}

export function readFile(source, file) {
  const pages = [], notes = new Map();
  let page = { slug: file.slug, front: true, file, notes, blocks: [] };
  pages.push(page);
  let ids = [];
  const fail = (b, why) => { throw new Error(`${file.file}:${b.line}: ${why}`); };
  for (const b of blocks(source)) {
    if (b.src.startsWith('<!--')) {
      const section = SECTION.exec(b.src), anchors = ANCHORS.exec(b.src);
      if (section) {
        const [, slug, title] = section;
        // A page number alone just before a section is where that section begins.
        const carried = page.blocks.at(-1)?.type === 'mark' ? [page.blocks.pop()] : [];
        page = { slug, title, file, notes, blocks: carried };
        pages.push(page);
      } else if (anchors) ids.push(...anchors[1].trim().split(' ').map(a => a.slice(1)));
      else fail(b, `unknown marker ${b.src}`);
      continue;
    }
    const note = NOTE.exec(b.src);
    if (note) { notes.set(note[1], note[2]); continue; }
    page.blocks.push({ type: kind(b.src), src: b.src, line: b.line, ids });
    ids = [];
  }
  if (ids.length) throw new Error(`${file.file}: marker #${ids[0]} has no text after it`);
  return pages.filter(p => !p.front || p.blocks.length);
}

// Numbers the paragraphs of a page. A marker such as #p7a gives a paragraph that was
// added later its own number, so those after it keep theirs. A marker #p7 #p8 is for
// two paragraphs that were joined.
export function number(page) {
  let n = 0;
  for (const b of page.blocks) {
    const fixed = b.ids.filter(id => /^p\d+[a-z]?$/.test(id));
    b.ids = b.ids.filter(id => !fixed.includes(id));
    if (b.type !== 'text' && b.type !== 'table') continue;
    b.p = fixed.length ? fixed : [`p${n + 1}`];
    n = Math.max(n, ...b.p.map(p => parseInt(p.slice(1), 10)));
  }
}

export function load(root) {
  const pages = new Map();
  for (const file of FILES) {
    for (const part of readFile(readFileSync(join(root, file.file), 'utf8'), file)) {
      const known = pages.get(part.slug);
      if (known && part.title) throw new Error(`${file.file}: /${part.slug}/ is already used`);
      if (!known && !part.title && !part.front) throw new Error(`${file.file}: /${part.slug}/ has no title`);
      if (known) known.blocks.push(...part.blocks);
      else pages.set(part.slug, { ...part, title: part.title ?? file.name });
    }
  }
  // Every group has an index page, also where the book prints nothing before its first section.
  for (const file of FILES) {
    if (file.slug && !pages.has(file.slug)) pages.set(file.slug, { slug: file.slug, title: file.name, front: true, file, notes: new Map(), blocks: [] });
  }
  for (const page of pages.values()) number(page);
  return pages;
}

// Every place that has an address, with its opening words: may/21/, may/21/#3, may/21/#p7.
export function addresses(pages) {
  const out = new Map();
  for (const page of pages.values()) {
    const add = (id, src) => {
      const key = `${page.slug}/${id ? `#${id}` : ''}`;
      if (out.has(key)) throw new Error(`${key} is used twice`);
      out.set(key, src);
    };
    add('', page.title);
    for (const b of page.blocks) for (const id of [...b.ids, ...(b.p ?? [])]) add(id, plain(b.src));
  }
  return out;
}

export const plain = src => src
  .replace(MARK, '').replace(/\[\^[^\]]+\]/g, '').replace(/\]\([^)]*\)/g, '').replace(/<[^>]+>/g, ' ')
  .replace(/^#+ /, '').replace(/[*|\\[\]]/g, '').replace(/\s+/g, ' ').trim();

// Where each printed page can be read: the text that runs on from the page before, then
// each section that starts on it.
export function printedPages(pages) {
  const out = new Map();
  let now = 0;
  for (const page of [...pages.values()].filter(p => !p.front || p.blocks.length)) {
    let begun = false;
    for (const b of page.blocks) {
      const marks = [...b.src.matchAll(MARK)].map(m => +m[1]);
      const atStart = marks.length && /^(#+ )?\**⟦/.test(b.src);
      if (!begun && !atStart && now) out.get(now).push({ slug: page.slug, id: '' });
      for (const [i, n] of marks.entries()) {
        now = n;
        out.set(n, [{ slug: page.slug, id: !begun && !i && atStart ? '' : `page-${n}` }]);
      }
      begun = true;
    }
  }
  return out;
}
