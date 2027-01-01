// Podcast kanalidagi YouTube videolarini botga qo'shadi. Bot bu kanalda admin bo'lishi kerak.
import { ICONS } from './channels.js';
import { cut, decode } from './sync.js';

export const PODCAST_CHANNEL = 'Podcastlar_uzz';

// Havoladan video (yoki pleylist) manzili; kanal sahifalari va boshqa saytlar uchun null
export function videoUrl(link) {
  const s = /^https?:\/\//i.test(link) ? link : `https://${link}`;
  if (!URL.canParse(s)) return null;
  const u = new URL(s);
  const host = u.hostname.replace(/^(www|m|music)\./, '');
  let id = null;
  if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
  else if (host === 'youtube.com') {
    id = u.searchParams.get('v') ?? u.pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)/)?.[1];
    const list = u.searchParams.get('list');
    if (!id && u.pathname === '/playlist' && /^[\w-]+$/.test(list ?? '')) return `https://www.youtube.com/playlist?list=${list}`;
  }
  return /^[\w-]{11}$/.test(id ?? '') ? `https://www.youtube.com/watch?v=${id}` : null;
}

// Telegram xabaridagi (matn, izoh, yashirin havola) barcha YouTube videolari
export function extractVideos(msg) {
  const text = msg.text ?? msg.caption ?? '';
  const links = (msg.entities ?? msg.caption_entities ?? []).flatMap((e) =>
    e.type === 'text_link' ? [e.url] : e.type === 'url' ? [text.slice(e.offset, e.offset + e.length)] : []);
  if (msg.link_preview_options?.url) links.push(msg.link_preview_options.url);
  return [...new Set(links.map(videoUrl).filter(Boolean))];
}

// Video nomi YouTube'dan olinadi; video o'chirilgan yoki yopiq bo'lsa null
export async function videoTitle(url, base = 'https://www.youtube.com') {
  const res = await fetch(`${base}/oembed?format=json&url=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(15000) });
  return res.ok ? (await res.json()).title?.replace(/\s+/g, ' ').trim() || null : null;
}

// Kompyuter o'chiq paytda chiqqan videolar ham tushib qolmasin: kanalning yangi postlarini ochiq sahifasidan o'qiymiz.
// Bu kanal t.me/s/ orqali ko'rinmaydi, shuning uchun postlar bittalab tekshiriladi.
export async function syncVideos(db, { channel = PODCAST_CHANNEL } = {}, { base = 'https://t.me', getTitle = videoTitle, gap = 8, max = 60 } = {}) {
  const { data } = db;
  const get = async (path) => {
    const r = await fetch(`${base}/${channel}/${path}`, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.text();
  };
  data.sync ??= {};
  data.sync[channel] ??= 469; // shu postgacha hammasi qo'shilgan
  let added = 0;
  const start = data.sync[channel];
  for (let id = start + 1; id <= data.sync[channel] + gap && id <= start + max; id++) {
    if (!(await get(`${id}?embed=1&mode=tme`)).includes('data-post="')) continue; // yo'q yoki o'chirilgan post
    const text = decode((await get(id)).match(/<meta property="og:description" content="([^"]*)"/)?.[1] ?? '');
    const entities = (text.match(/\S*youtu\S*/gi) ?? []).map((url) => ({ type: 'text_link', url }));
    added += await addVideos(db, { text, entities }, getTitle);
    data.sync[channel] = id;
    db.save();
  }
  return added;
}

export async function addVideos(db, msg, getTitle = videoTitle) {
  let added = 0;
  for (const url of extractVideos(msg)) {
    if (db.data.podcasts.some((x) => x.url === url)) continue;
    const line = (msg.text ?? msg.caption ?? '').split('\n').map((l) => l.replace(/\S*(https?:\/\/|youtu)\S*/g, '').trim()).find((l) => /\p{L}{3}/u.test(l));
    const name = (await getTitle(url).catch(() => null)) || line || 'YouTube video';
    if (db.data.podcasts.some((x) => x.url === url)) continue; // nom olinayotganda qo'shilgan bo'lishi mumkin
    db.data.podcasts.unshift({ id: db.data.nextId++, title: { uz: cut(name, 60) }, url, ...ICONS.youtube });
    db.save();
    added++;
  }
  return added;
}
