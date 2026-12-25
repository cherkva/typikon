// What the pages need a script for: the search on the front page, the rule for today, and the next time that a page applies.
// The days come from the calendar's own file, /calendar/bg-orthodox-calendar.js. Without it the search still finds the printed titles.
(() => {
  const C = window.BgOrthodoxCalendar, $ = id => document.getElementById(id);
  const HERE = 'https://cherkva.org/typikon/', CALENDAR = 'https://cherkva.org/calendar/';
  const pad = n => String(n).padStart(2, '0');
  const now = new Date();
  // The day n days from today, by the reader's own clock.
  const day = n => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + n); return C.day(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`); };
  const dateOf = (d, year) => new Intl.DateTimeFormat('bg', { weekday: 'long', day: 'numeric', month: 'long', ...year && { year: 'numeric' }, timeZone: 'UTC' }).format(new Date(d.date));
  const link = (href, text) => { const a = document.createElement('a'); a.href = href; a.textContent = text; return a; };
  // Relative, so that a copy of the site opens its own pages.
  const root = document.querySelector('link[rel="stylesheet"]').getAttribute('href').replace('style.css', '');
  const place = url => root + url.slice(HERE.length);
  // '25 декември' and 'т. 3' stay on one line.
  const whole = text => text.replace(/(\d|т\.) /g, '$1\u00a0');
  const nameOf = rule => whole(rule.bg.replace('Типик, ', ''));

  const rules = d => d.typikon.flatMap((t, i) => [i ? '; ' : '', link(place(t.url), nameOf(t))]);

  const today = $('today');
  if (today && C) {
    const d = day(0), h = document.createElement('h2'), p = document.createElement('p');
    h.textContent = `Днес, ${dateOf(d)}`;
    p.append(`${d.title.bg}. Редът е тук: `, ...rules(d), '.');
    today.append(h, p);
  } else if (today) today.hidden = true;

  const when = document.querySelector('.when');
  if (when) {
    const page = document.querySelector('link[rel="canonical"]').href;
    let rule, d;
    // Two years ahead reach the pages of days that a year can lack, such as the Sunday between two feasts.
    for (let n = 0; C && !rule && n < 800; n++) rule = (d = day(n)).typikon.find(t => t.url.startsWith(page));
    if (rule) {
      const at = rule.url.slice(page.length);
      when.append(d.date === day(0).date ? 'Днес, ' : 'Следващият път: ', link(`${CALENDAR}#${d.date}`, dateOf(d, true)));
      if (at) when.append(', ', link(at, whole(rule.bg.split(', ').slice(2).join(', ')) || 'към реда'));
    } else when.hidden = true;
  }

  const q = $('q');
  if (!q) return;
  const words = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').match(/[\p{L}\d]+/gu) ?? [];
  const SMALL = new Set(['св', 'свети', 'света', 'свето', 'светите', 'на', 'и', 'в', 'във', 'г', 'ден']);
  const sections = [...document.querySelectorAll('.groups section')];
  const items = sections.flatMap(s => [...s.querySelectorAll('li')].map(li => {
    const a = li.querySelector('a');
    return { li, a, slug: a.getAttribute('href').replace(/^\.\/|\/$/g, ''), words: words(`${s.querySelector('h2').textContent} ${a.textContent} ${li.dataset.also ?? ''}`) };
  }));
  const has = (list, wanted) => wanted.every(w => list.some(x => /^\d/.test(w) ? x === w : x.startsWith(w)));

  // The calendar has other names of the same days, such as Игнажден. The page of a date gets the feasts of that date,
  // and a page of the triodion the feasts that move with Pascha. The other pages of a month get only the folk names.
  let year;
  const learn = () => {
    if (year) return;
    year = C ? Array.from({ length: 366 }, (_, n) => day(n)) : [];
    const pages = new Map(items.map(i => [i.slug, i]));
    for (const d of year) for (const t of d.typikon) {
      const slug = t.url.slice(HERE.length).split('/').slice(0, 2).join('/');
      if (slug.startsWith('general/')) continue;
      const type = /^(triodion|pentecostarion)\//.test(slug) ? 'movable' : 'fixed', named = type === 'movable' || /\d$/.test(slug);
      for (const o of d.observances) if (o.type === type) pages.get(slug)?.words.push(...words(`${named ? o.name.bg : ''} ${o.folk?.bg ?? ''}`));
    }
  };
  // A day without a page of its own follows the general rules, and the calendar knows which.
  const other = wanted => year.find(d => has(words(`${dateOf(d)} ${d.observances.map(o => `${o.name.bg} ${o.folk?.bg ?? ''}`).join(' ')}`), wanted));

  const search = () => {
    const all = words(q.value), some = all.filter(w => !SMALL.has(w)), wanted = some.length ? some : all;
    if (wanted.length) learn();
    const hits = items.filter(i => !(i.li.hidden = !has(i.words, wanted)));
    for (const s of sections) s.hidden = !s.querySelector('li:not([hidden])');
    document.querySelector('.home').classList.toggle('searching', wanted.length > 0);
    const found = $('found'), d = wanted.length && !hits.length && other(wanted);
    if (!wanted.length) found.textContent = '';
    else if (hits.length) found.textContent = hits.length === 1 ? '1 раздел' : `${hits.length} раздела`;
    else if (d) found.replaceChildren(`Няма отделен раздел. За ${whole(dateOf(d, true))} (${d.title.bg}) важи: `, ...rules(d), '.');
    else found.replaceChildren('Няма раздел с това име. Кои указания важат за всеки ден, показва ', link(CALENDAR, 'календарът'), '.');
    return hits;
  };
  q.addEventListener('input', search);
  $('search').addEventListener('submit', e => {
    e.preventDefault();
    const hits = q.value.trim() ? search() : [];
    if (hits.length === 1) location.href = hits[0].a.href;
    else hits[0]?.a.focus();
  });
  // After Back the field can still hold the words.
  window.addEventListener('pageshow', () => { if (q.value) search(); });

  $('find').addEventListener('submit', e => {
    e.preventDefault();
    location.href = `page/${e.target.n.valueAsNumber}/`;
  });
})();
