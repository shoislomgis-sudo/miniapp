// Mini ilova uchun ochiq ma'lumotlarni chiqaradi: node export.js <data.json> <natija.json>
// Foydalanuvchilar, yozishmalar va token hech qachon chiqmaydi: faqat quyida nomma-nom yozilgan maydonlar olinadi.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const pick = (items, ...keys) => items.filter((x) => x.url).map((x) => Object.fromEntries(['title', 'url', ...keys].filter((k) => x[k] !== undefined).map((k) => [k, x[k]])));

export function publicData(d) {
  return {
    about: d.settings.about,
    contact: d.settings.contact,
    channels: pick(d.channels, 'group', 'emoji'),
    apps: pick(d.apps, 'emoji', 'cat'),
    podcasts: pick(d.podcasts),
    posts: pick(d.posts, 'emoji'),
    articles: pick(d.articles, 'emoji', 'text', 'date'),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [src, out] = process.argv.slice(2);
  const data = publicData(JSON.parse(fs.readFileSync(src, 'utf8')));
  fs.writeFileSync(out, JSON.stringify(data));
  console.log(Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.length : 'ok'}`).join(', '));
}