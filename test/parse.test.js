import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addresses, number, plain, printedPages, readFile } from '../site/parse.js';
import { anchorName, pageName, plainCase, service } from '../site/names.js';

const file = { file: 'x.md', slug: 'may' };
const read = lines => {
  const pages = readFile(lines.join('\n\n'), file);
  pages.forEach(number);
  return pages;
};
const keys = pages => [...addresses(new Map(pages.map(p => [p.slug, p]))).keys()];

test('a section, a case and a service each get an address', () => {
  const pages = read(['# МАЙ', '<!-- /may/21/ Св. Константин и Елена -->\n## 21 МАЙ', 'Увод.', '<!-- #3 -->\n3\\. Случай', '<!-- #3-liturgy -->\n**На св. литургия.**']);
  assert.deepEqual(keys(pages), ['may/', 'may/21/', 'may/21/#p1', 'may/21/#3', 'may/21/#p2', 'may/21/#3-liturgy', 'may/21/#p3']);
});

test('an added paragraph and two joined ones do not move the numbers after them', () => {
  const [page] = read(['<!-- /may/1/ А -->', 'едно', '<!-- #p1a -->\nдобавен', 'две', '<!-- #p3 #p4 -->\nтри и четири', 'пет']);
  assert.deepEqual(page.blocks.map(b => b.p), [['p1'], ['p1a'], ['p2'], ['p3', 'p4'], ['p5']]);
});

test('items of a numbered list are separate paragraphs, a wrapped line is not', () => {
  const [page] = read(['<!-- /may/1/ А -->', '1. едно\n2. две', '**ред**<br>\nред']);
  assert.deepEqual(page.blocks.map(b => b.src), ['1. едно', '2. две', '**ред**<br>\nред']);
});

test('a page number alone before a section belongs to that section', () => {
  const pages = read(['<!-- /may/1/ А -->', '⟦7⟧ едно', '⟦8⟧', '<!-- /may/2/ Б -->', '## Б', 'две ⟦9⟧ три', '<!-- /may/3/ В -->', 'четири']);
  const printed = printedPages(new Map(pages.map(p => [p.slug, p])));
  assert.deepEqual([...printed], [
    [7, [{ slug: 'may/1', id: '' }]],
    [8, [{ slug: 'may/2', id: '' }]],
    [9, [{ slug: 'may/2', id: 'page-9' }, { slug: 'may/3', id: '' }]]
  ]);
});

test('mistakes in markers stop the build', () => {
  assert.throws(() => read(['<!-- may/21 -->', 'а']), /unknown marker/);
  assert.throws(() => read(['<!-- /may/1/ А -->', 'а', '<!-- #2 -->']), /no text after it/);
  assert.throws(() => keys(read(['<!-- /may/1/ А -->', '<!-- #2 -->\nа', '<!-- #2 -->\nб'])), /used twice/);
});

test('names of addresses', () => {
  assert.equal(pageName('may/21', 'Св. Константин и Елена'), '21 май');
  assert.equal(pageName('appendix/4', 'Кондаци'), 'Приложение 4');
  assert.equal(pageName('pentecostarion/blind-man', 'Неделя на слепия'), 'Неделя на слепия');
  assert.equal(anchorName('3-liturgy'), 'т. 3, литургия');
  assert.equal(anchorName('ii-5-matins'), 'II, т. 5, утреня');
  assert.equal(anchorName('sunday-matins'), 'в неделя, утреня');
  assert.equal(anchorName('cross-return'), '');
  assert.deepEqual(service('4-saturday-matins'), { name: 'утреня в събота', of: '4' });
  assert.deepEqual(service('small-vespers'), { name: 'малка вечерня', of: '' });
});

test('capitals of the print become ordinary letters in the list of cases', () => {
  assert.equal(plainCase('3. КОГАТО 21 МАЙ СЕ СЛУЧИ В ТОМИНА НЕДЕЛЯ'), '3. Когато 21 май се случи в Томина неделя');
  assert.equal(plainCase('НА ОТДАНИЕТО НА ВЕЛИКИ ПОНЕДЕЛНИК, св. И. Богослова'), 'На отданието на Велики понеделник, св. И. Богослова');
});

test('plain text has no marks', () => {
  assert.equal(plain('⟦5⟧ 3\\. **КОГАТО** [т. 5](https://x.y/)[^ред-1] *е*<br>тук'), '3. КОГАТО т. 5 е тук');
});
