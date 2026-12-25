// The names a reader sees: groups, services, and how an address is cited.

export const SITE = 'https://cherkva.org/typikon/';

// The files in the order of the book. Each belongs to one group, and a group
// has an index page of its own, such as /may/.
const month = (file, slug, name, of = name.toLowerCase()) => ({ file: `02-minei/${file}.md`, slug, name, of });
export const FILES = [
  { file: '00-predgovor.md', slug: '' },
  { file: '01-obshti-ukazaniya.md', slug: 'general', name: 'Общи указания' },
  month('09-septemvri', 'september', 'Септември'),
  month('10-oktomvri', 'october', 'Октомври'),
  month('11-noemvri', 'november', 'Ноември'),
  month('12-dekemvri', 'december', 'Декември'),
  month('01-yanuari', 'january', 'Януари'),
  month('02-fevruari', 'february', 'Февруари'),
  month('03-mart', 'march', 'Март'),
  month('04-april', 'april', 'Април'),
  month('05-may', 'may', 'Май'),
  month('06-yuni', 'june', 'Юни'),
  month('07-yuli', 'july', 'Юли'),
  month('08-avgust', 'august', 'Август'),
  { file: '03-triod/1-posten-triod.md', slug: 'triodion', name: 'Постен триод' },
  { file: '03-triod/2-cveten-triod.md', slug: 'pentecostarion', name: 'Цветен триод' },
  { file: '04-prilozheniya.md', slug: 'appendix', name: 'Приложения' },
  { file: '05-sadarzhanie.md', slug: '' }
];

export const SERVICES = {
  'small-vespers': 'малка вечерня', 'ninth-hour': 'девети час', vespers: 'вечерня', compline: 'повечерие',
  'great-compline': 'велико повечерие', 'small-compline': 'малко повечерие',
  'midnight-office': 'полунощница', matins: 'утреня', 'royal-hours': 'царски часове', hours: 'часове',
  liturgy: 'литургия', 'blessing-of-water': 'водосвет', evening: 'вечерта'
};
const DAYS = { wednesday: 'сряда', friday: 'петък', saturday: 'събота', sunday: 'неделя' };
const SERVICE = new RegExp(`^(?:(.+?)-)??(?:(?<!and-)(${Object.keys(DAYS).join('|')})-)?(${Object.keys(SERVICES).sort((a, b) => b.length - a.length).join('|')})$`);

// '3-liturgy' is the liturgy of case 3, '4-saturday-matins' is matins on Saturday in case 4,
// and 'liturgy' is a service of the day itself. 'sunday-matins' belongs to the case 'sunday'.
export function service(anchor) {
  const m = SERVICE.exec(anchor);
  if (!m) return undefined;
  const [, of = '', day, name] = m;
  if (day && !of && day !== 'friday') return { name: SERVICES[name], of: day };
  return { name: SERVICES[name] + (day ? ` в ${DAYS[day]}` : ''), of };
}

// Everyday names that neither the book nor the calendar uses for these days. Only the search on the front page reads them.
export const ALSO = {
  'september/8': 'Малка Богородица', 'december/25': 'Коледа', 'february/1': 'Трифон Зарезан', 'august/15': 'Голяма Богородица',
  'triodion/meatfare-sunday': 'Месни заговезни', 'triodion/cheesefare-sunday': 'Сирни заговезни', 'triodion/holy-week': 'Страстна седмица',
  'pentecostarion/pentecost': 'Света Троица'
};

// How a page is named in a citation: '21 май', 'Приложение 4', 'Неделя на слепия'.
export function pageName(slug, title) {
  const [group, rest] = slug.split('/');
  const of = FILES.find(f => f.slug === group)?.of;
  if (of && /^\d+$/.test(rest)) return `${rest} ${of}`;
  if (group === 'appendix' && /^\d+$/.test(rest)) return `Приложение ${rest}`;
  return title;
}

// 'т. 3, литургия' for '3-liturgy'. Anchors that have no short name give ''.
export function anchorName(anchor) {
  const s = service(anchor);
  if (s) {
    const of = s.of && anchorName(s.of);
    return s.of ? of && `${of}, ${s.name}` : s.name;
  }
  if (/^\d+$/.test(anchor)) return `т. ${anchor}`;
  const roman = /^(i+)(?:-(\d+))?$/.exec(anchor);
  if (roman) return roman[1].toUpperCase() + (roman[2] ? `, т. ${roman[2]}` : '');
  return anchor === 'sunday' ? 'в неделя' : '';
}

// The book prints the opening of each case in capitals. The list of cases at the
// top of a page shows it in ordinary letters, and these words keep a capital.
const PROPER = `Александрийски Ана Богоносец Богослова Ваиа Владимира Гавриила Господа Дамян Еньовден Игнатия Иисуса
  Иоакима Кирик Козма Кукузел Марина Петровден Победоносец Покрова Христа Юлита Андрей Анна Антипасха Атанасий Атанасия Архангел Благовещение Благовещението Богородица Богородично
  Богослов Богоявление Борис Борис-Михаил Бориса Борис-Михаила Боянски Вайя Василий Въведение Великден Возвание Възкресение
  Възнесение Въздвижение Връбница Гавриил Георги Георгия Георгиевден Господ Господне Господски Гергьовден Димитровден
  Димитрий Дух Ефросиния Захария Златоуст Златоуста Игнатий Илия Иоан Йоан Иоаким Климент Константин Елена
  Кръстовден Лазарова Лука Марк Мария Матей Методий Кирил Михаил Наум Никола Николай Никулден Отци Охридски Павел Петър Пасха Пасхата Петдесетница
  Палама Преполовение Предтеча Преображение Рила Рилски Рождество Рождения Сарандавски Сергий Симеон Софийски Спас Сретение
  Стефан Тома Томина Тодоровден Турновски Търновски Успение Харалампий Четиридесетница Христов Христово Христова Христос Цветница Цариградски Яков Иаков Иакова`.split(/\s+/);
const FIX = new Map(PROPER.map(w => [w.toLowerCase(), w]));

export function plainCase(text) {
  const out = text.replace(/[\p{L}-]+(?!\p{L}|-|(?<=(?<!\p{L})\p{L})\.)/gu, w =>
    w === w.toUpperCase() && /[А-Я]/.test(w) ? FIX.get(w.toLowerCase()) ?? w.toLowerCase() : w);
  return out
    .replace(/светл(?=ата седмица)/, 'Светл').replace(/св\. неделя(?= —)/, 'св. Неделя').replace(/велик(?=(и|ия|а|ата) (понеделник|вторник|сряда|четвъртък|петък|събота))/g, 'Велик')
    .replace(/^((?:\p{L}|\d+\p{L}?|[IVX]+)[.)] )?(\P{L}*\p{L})|(?<=отдел\. )\p{L}/gu, (all, item = '', start = all) => item + start.toUpperCase());
}
