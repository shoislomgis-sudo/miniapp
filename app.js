const tg = window.Telegram?.WebApp;

const L = {
  uz: {
    tabs: { home: 'Bosh sahifa', apps: 'Ilovalar', podcasts: 'Podkastlar', articles: 'Maqolalar', channels: 'Kanallar' },
    write: 'Menga yozish', posts: 'Manfaatli postlar', findApp: 'Ilova qidirish', findVideo: 'Podkast qidirish', findText: "Maqolalardan so'z qidirish",
    all: 'Hammasi', cats: { cad: 'Chizma va loyiha', gis: 'GIS va xarita', work: 'Ish uchun', other: 'Boshqa' },
    groups: { self: 'Shaxsiy rivojlanish', geo: 'Geo kontent' },
    none: "Hech narsa topilmadi. Boshqa so'z bilan qidirib ko'ring.", fail: "Ma'lumot yuklanmadi. Internetni tekshirib, qayta oching.",
  },
  ru: {
    tabs: { home: 'Главная', apps: 'Приложения', podcasts: 'Подкасты', articles: 'Статьи', channels: 'Каналы' },
    write: 'Написать мне', posts: 'Полезные посты', findApp: 'Поиск приложения', findVideo: 'Поиск подкаста', findText: 'Поиск по статьям',
    all: 'Все', cats: { cad: 'Чертежи и проекты', gis: 'ГИС и карты', work: 'Для работы', other: 'Другое' },
    groups: { self: 'Личное развитие', geo: 'Гео-контент' },
    none: 'Ничего не найдено. Попробуйте другое слово.', fail: 'Данные не загрузились. Проверьте интернет и откройте снова.',
  },
  en: {
    tabs: { home: 'Home', apps: 'Apps', podcasts: 'Podcasts', articles: 'Articles', channels: 'Channels' },
    write: 'Message me', posts: 'Useful posts', findApp: 'Search apps', findVideo: 'Search podcasts', findText: 'Search articles',
    all: 'All', cats: { cad: 'CAD and design', gis: 'GIS and maps', work: 'For work', other: 'Other' },
    groups: { self: 'Personal growth', geo: 'Geo content' },
    none: 'Nothing found. Try another word.', fail: 'Could not load the data. Check your connection and reopen.',
  },
};

const ICON = {
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  apps: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>',
  podcasts: '<path d="M12 3a3 3 0 013 3v5a3 3 0 01-6 0V6a3 3 0 013-3zM6 11a6 6 0 0012 0M12 17v4"/>',
  articles: '<path d="M6 3h9l4 4v14H6zM9 11h7M9 15h7M9 7h3"/>',
  channels: '<path d="M4 10v4h4l7 5V5L8 10zM18.5 9a4 4 0 010 6"/>',
};
// Tarmoq belgilari: [fon, oq shakl]
const BRAND = {
  't.me': ['#2aa1dd', '<path fill="#fff" d="M3 11.6l17-7c.9-.3 1.6.2 1.3 1.4l-2.9 13.4c-.2 1-.8 1.2-1.6.8l-4.400-3.300-2.100 2.100c-.3.3-.5.4-.9.400l.3-4.500 8.100-7.300c.4-.3-.1-.5-.5-.2L7.200 13.700l-4.200-1.300c-.9-.3-.9-.6 0-.8z"/>'],
  'instagram.com': ['#d62f7f', '<g fill="none" stroke="#fff" stroke-width="2"><rect x="3.500" y="3.500" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/></g><circle cx="17" cy="7" r="1.300" fill="#fff"/>'],
  'youtube.com': ['#f03', '<path fill="#fff" d="M8.500 5.500v13l10.500-6.500z"/>'],
  'linkedin.com': ['#0a66c2', '<path fill="#fff" d="M4 9h3.500v11H4zM5.750 3.500a2 2 0 110 4 2 2 0 010-4zM10 9h3.300v1.500c.6-1 1.800-1.800 3.400-1.800 3 0 4.300 1.800 4.300 5V20h-3.500v-5.700c0-1.600-.6-2.500-1.900-2.500-1.400 0-2.100 1-2.100 2.500V20H10z"/>'],
  'x.com': ['#111', '<path fill="none" stroke="#fff" stroke-width="2.200" d="M5 4.500l14 15M19 4.500l-14 15"/>'],
  'threads.com': ['#111', '<g fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3.600"/><path d="M15.600 8.400v5.200c0 3 4.400 2.400 4.400-1.600a8 8 0 10-3.400 6.600"/></g>'],
};

// «Men haqimda» bo'limlariga rasmlar: bo'lim sarlavhasidagi belgi bo'yicha
const PHOTOS = { '🎓': ['oqish'], '💼': ['ish-1', 'ish-2', 'ish-3'] };

const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* yopiq rejim */ } } };
const code = tg?.initDataUnsafe?.user?.language_code?.slice(0, 2);
let lang = L[store.get('lang')] ? store.get('lang') : L[code] ? code : 'uz';
let tab = 'home', query = '', cat = 'all', data = null, observer = null;

function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null) n.setAttribute(k, v);
  }
  n.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== ''));
  return n;
}
// Faqat shu fayldagi o'zgarmas SVG uchun
function svg(inner, cls = '') {
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" class="${cls}">${inner}</svg>`;
  return t.content.firstChild;
}
const titleOf = (it) => it.title[lang] || it.title.uz;
const host = (url) => new URL(url).hostname.replace(/^(www|m)\./, '');

function open(e, url) {
  if (!tg?.initData) return; // oddiy brauzerda havola odatdagidek ochiladi
  e.preventDefault();
  if (host(url) === 't.me') tg.openTelegramLink(url); else tg.openLink(url);
}
const link = (url, props, ...kids) => el('a', { href: url, target: '_blank', rel: 'noopener', onclick: (e) => open(e, url), ...props }, ...kids);

// Apostrof va katta-kichik harf farqi qidiruvga xalaqit bermasin
const norm = (s) => s.toLowerCase().replace(/[ʻʼ‘’`´']/g, "'");
const words = () => norm(query).split(/\s+/).filter(Boolean);
const matches = (it) => { const s = norm(`${Object.values(it.title).join(' ')} ${it.text ?? ''}`); return words().every((w) => s.includes(w)); };

function highlight(text) {
  const w = words();
  if (!w.length) return [text];
  const low = norm(text), out = [];
  if (low.length !== text.length) return [text];
  let i = 0;
  while (i < text.length) {
    const next = w.map((x) => [low.indexOf(x, i), x.length]).filter(([p]) => p >= 0).sort((a, b) => a[0] - b[0] || b[1] - a[1])[0];
    if (!next) break;
    out.push(text.slice(i, next[0]), el('mark', {}, text.slice(next[0], next[0] + next[1])));
    i = next[0] + next[1];
  }
  return [...out, text.slice(i)];
}
// Topilgan so'z matn o'rtasida bo'lsa, parchani shu joydan boshlaymiz
function excerpt(it) {
  let t = it.text ?? '';
  const name = titleOf(it).replace(/…$/, '');
  if (t.startsWith(name)) t = t.slice(name.length).replace(/^[\s.,!?:;–—-]+/, '');
  const at = Math.min(...words().map((w) => norm(t).indexOf(w)).filter((p) => p >= 0));
  if (Number.isFinite(at) && at > 60) t = `…${t.slice(t.indexOf(' ', at - 40) + 1)}`;
  return t;
}

function brandIcon(url) {
  const [bg, shape] = BRAND[host(url)] ?? BRAND['t.me'];
  return el('span', { class: 'ico', style: `background:${bg}` }, svg(shape));
}
const row = (it, ico) => {
  const text = excerpt(it);
  return link(it.url, { class: 'row' }, ico ?? el('span', { class: 'ico', 'aria-hidden': 'true' }, it.emoji ?? '📝'),
    el('span', {}, el('b', {}, highlight(titleOf(it))), text && el('small', {}, highlight(text)),
      it.date && !/\d{2}\.\d{2}\.\d{4}$/.test(titleOf(it)) ? el('time', { datetime: it.date }, it.date.split('-').reverse().join('.')) : null));
};
function videoCard(it) {
  const id = new URL(it.url).searchParams.get('v');
  const img = id && el('img', { src: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`, alt: '', loading: 'lazy', width: 320, height: 180 });
  return link(it.url, { class: 'video' }, img, el('span', {}, highlight(titleOf(it))));
}

// Uzun ro'yxat bo'lib-bo'lib chiqadi
function longList(box, items, make) {
  observer?.disconnect();
  let n = 0;
  const end = el('div');
  const more = () => { box.append(...items.slice(n, n + 30).map(make)); n += 30; observer.unobserve(end); if (n < items.length) observer.observe(end); else end.remove(); };
  observer = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) more(); }, { rootMargin: '800px' });
  const wrap = el('div', {}, box, end);
  more();
  return wrap;
}

function rich(line) {
  return line.split(/(@\w{4,32})/).map((p) => (/^@\w/.test(p) ? link(`https://t.me/${p.slice(1)}`, {}, p) : p));
}

// «Men haqimda» matni botdan keladi: bo'limlar bo'sh qator bilan ajratilgan
function about(text) {
  return text.split(/\n\s*\n/).slice(1).map((block) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length === 1) return el('p', { style: 'margin-top:24px' }, rich(lines[0]));
    const [head, ...rest] = lines;
    const steps = rest.filter((l) => l.startsWith('🔹'));
    const pics = Object.entries(PHOTOS).find(([mark]) => head.includes(mark))?.[1] ?? [];
    const photos = pics.length ? el('div', { class: pics.length > 1 ? 'photos strip' : 'photos', ...(pics.length > 1 && { tabindex: 0, role: 'group', 'aria-label': head }) },
      pics.map((p) => el('img', { src: `img/${p}.jpg`, alt: '', loading: 'lazy', width: 900, height: pics.length > 1 ? 675 : 562 }))) : null;
    return el('section', {}, el('h2', {}, head), photos, steps.length === rest.length
      ? el('ul', { class: 'route' }, steps.map((l) => {
        const [when, ...what] = l.replace('🔹', '').trim().split(': ');
        return el('li', {}, what.length ? [el('small', {}, when), el('div', { class: 'job' }, what.join(': '))] : when);
      }))
      : rest.map((l) => el('p', {}, rich(l))));
  });
}

function home() {
  const t = L[lang];
  const text = data.about[lang] || data.about.uz || '';
  const [name = '', role = ''] = text.split('\n');
  const setLang = (l) => { lang = l; store.set('lang', l); render(); };
  const count = (key) => el('button', { onclick: () => go(key) }, el('b', {}, String(data[key].length)), el('span', {}, t.tabs[key]));
  const map = svg('<path d="M-20 150C40 90 90 170 150 120S260 20 420 70M-20 120C40 62 96 138 150 92S262-6 420 42M-20 184C50 120 92 204 160 150S270 52 420 100M210 190C220 120 290 90 350 120s70 90 20 130-170 20-160-60zM240 190c8-50 58-70 98-50s46 60 12 86-116 14-110-36zM268 190c5-28 36-40 60-28s26 36 6 50-70 8-66-22z"/>', 'map');
  map.setAttribute('viewBox', '0 0 400 260');
  map.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  const contact = data.contact?.replace('@', '');
  return [
    el('header', { class: 'hero' }, map, el('div', {},
      el('div', { class: 'langs' }, Object.keys(L).map((l) => el('button', { 'aria-pressed': String(l === lang), onclick: () => setLang(l) }, l.toUpperCase()))),
      el('img', { class: 'me', src: 'img/men.jpg', alt: '', width: 96, height: 96 }),
      el('h1', {}, name.replace(/^\P{L}+/u, '')), el('p', {}, role),
      el('div', { class: 'actions' }, contact && link(`https://t.me/${contact}`, { class: 'btn' }, t.write), el('button', { class: 'btn ghost', onclick: () => go('channels') }, t.tabs.channels)))),
    el('div', { class: 'counts' }, ['apps', 'podcasts', 'articles', 'channels'].map(count)),
    el('div', { class: 'about' }, about(text)),
    data.posts.length ? [el('h2', {}, t.posts), el('div', { class: 'list' }, data.posts.map((p) => row(p)))] : null,
  ].flat();
}

function searchable(key, placeholder, chips, draw) {
  const box = el('div');
  const update = () => { const nodes = draw(); box.replaceChildren(nodes ?? el('p', { class: 'none' }, L[lang].none)); };
  const input = el('input', { class: 'search', type: 'search', placeholder, 'aria-label': placeholder, value: query, enterkeyhint: 'search',
    oninput: (e) => { query = e.target.value; update(); scrollTo(0, 0); }, onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); } });
  const bar = chips && el('div', { class: 'chips' }, chips.map(([k, label]) => el('button', { 'aria-pressed': String(k === cat), onclick: (e) => {
    cat = k; for (const b of bar.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); update(); } }, label)));
  update();
  return [el('div', { class: 'top' }, el('h1', {}, L[lang].tabs[key]), input, bar), box];
}

const VIEWS = {
  home,
  apps: () => {
    const c = L[lang].cats;
    const catOf = (a) => (c[a.cat] ? a.cat : 'other');
    return searchable('apps', L[lang].findApp, [['all', L[lang].all], ...Object.entries(c)], () => {
      const items = data.apps.filter((a) => matches(a) && (cat === 'all' || catOf(a) === cat));
      if (!items.length) return null;
      return el('div', {}, Object.keys(c).filter((k) => items.some((a) => catOf(a) === k)).map((k) => [
        cat === 'all' ? el('h2', {}, c[k]) : null, el('div', { class: 'list' }, items.filter((a) => catOf(a) === k).map((a) => row(a)))]).flat());
    });
  },
  podcasts: () => searchable('podcasts', L[lang].findVideo, null, () => {
    const items = data.podcasts.filter(matches);
    return items.length ? longList(el('div', { class: 'videos' }), items, videoCard) : null;
  }),
  articles: () => searchable('articles', L[lang].findText, null, () => {
    const items = data.articles.filter(matches);
    return items.length ? longList(el('div', { class: 'list' }), items, (a) => row(a)) : null;
  }),
  channels: () => [el('div', { class: 'top' }, el('h1', {}, L[lang].tabs.channels)),
    ...Object.entries(L[lang].groups).flatMap(([g, label]) => {
      const items = data.channels.filter((c) => (L.uz.groups[c.group] ? c.group : 'self') === g);
      return items.length ? [el('h2', {}, label), el('div', { class: 'list' }, items.map((c) => row(c, brandIcon(c.url))))] : [];
    })],
};

function go(next) { tab = next; query = ''; cat = 'all'; render(); scrollTo(0, 0); }

function render() {
  observer?.disconnect();
  document.documentElement.lang = lang;
  document.getElementById('view').replaceChildren(...VIEWS[tab]().filter(Boolean));
  document.getElementById('tabs').replaceChildren(...Object.entries(L[lang].tabs).map(([k, label]) =>
    el('button', { 'aria-current': k === tab ? 'page' : undefined, onclick: () => go(k) }, svg(ICON[k]), label)));
  if (tg?.initData) { if (tab === 'home') tg.BackButton.hide(); else tg.BackButton.show(); }
}

function theme() {
  const dark = tg?.initData ? tg.colorScheme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const css = getComputedStyle(document.documentElement);
  if (tg?.initData && tg.isVersionAtLeast('6.1')) { tg.setHeaderColor(css.getPropertyValue('--hero').trim()); tg.setBackgroundColor(css.getPropertyValue('--bg').trim()); }
}

theme();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
if (tg?.initData) { tg.onEvent('themeChanged', theme); tg.BackButton.onClick(() => go('home')); tg.ready(); tg.expand(); }

try {
  const res = await fetch('data.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error(res.status);
  data = await res.json();
  render();
} catch (e) {
  console.error(e);
  document.getElementById('view').replaceChildren(el('p', { class: 'none' }, L[lang].fail));
}
