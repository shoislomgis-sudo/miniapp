// Ochiq kanallardagi yangi postlarni botga avtomatik qo'shadi (t.me/s/<kanal> sahifasidan o'qiydi).
export const SOURCES = [
  { channel: 'insonlog', section: 'articles' },
  { channel: 'ilovalariim', section: 'apps' },
];
const EVERY = 10 * 60_000;
const SETTLE = 5 * 60_000; // yangi post tahrirlanishi mumkin, 5 daqiqa kutamiz

const KINDS = {
  video: ['🎬', 'Video', 'Видео', 'Video'],
  photo: ['🖼', 'Rasm', 'Фото', 'Photo'],
  voice: ['🎙', 'Ovozli xabar', 'Голосовое', 'Voice message'],
  file: ['📎', 'Fayl', 'Файл', 'File'],
  poll: ['📊', "So'rovnoma", 'Опрос', 'Poll'],
  text: ['📝', 'Post', 'Пост', 'Post'],
};
const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D\u20E3]+/gu;

// Mini ilovadagi toifa: nomiga qarab, topilmasa «Boshqa»
const CATS = { cad: /cad|civil|indor|revit|menugeo|3ds|archi/i, gis: /gis\b|google earth|planet|global mapper|xarita|credo/i, work: /pdf|office|word|excel|chatgpt|claude|gemini|notion|imzo|scan|naps/i };

export const decode = (s) => s.replace(/<br\/?>/g, '\n').replace(/<[^>]+>/g, '')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n))
  .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();

export function parsePosts(html, channel) {
  return html.split('<div class="tgme_widget_message_wrap').slice(1).flatMap((b) => {
    const m = b.match(/data-post="([^"/]+)\/(\d+)"/);
    if (!m || m[1].toLowerCase() !== channel.toLowerCase()) return [];
    const text = decode(b.match(/js-message_text"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '');
    const kind = /message_(round)?video/.test(b) ? 'video' : /message_photo/.test(b) ? 'photo' : /message_voice/.test(b) ? 'voice'
      : /message_document/.test(b) ? 'file' : /message_poll/.test(b) ? 'poll' : 'text';
    const service = /service_message/.test(b) || /^Live stream (scheduled|started|finished)/.test(text);
    return [{ id: Number(m[2]), text, kind, service, date: b.match(/datetime="([^"]+)"/)?.[1] ?? '' }];
  });
}

export function cut(s, max) {
  if ([...s].length <= max) return s;
  const c = [...s].slice(0, max - 1).join('');
  const i = c.lastIndexOf(' ');
  return `${(i > max / 2 ? c.slice(0, i) : c).replace(/[\s,.;:–—-]+$/, '')}…`;
}

// Postdan tugma yasaydi; ilova nomi yo'q postlar uchun null
export function toItem(post, section) {
  const lines = post.text.split('\n').map((l) => l.replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim());
  const line = lines.find((l) => (l.match(/[\p{L}\p{N}]/gu) ?? []).length >= 2);
  if (section === 'apps') {
    const name = line?.replace(EMOJI, ' ').replace(/\s+/g, ' ').trim();
    if (!name) return null;
    const cat = Object.keys(CATS).find((k) => CATS[k].test(name));
    return { title: { uz: cut(name, 30) }, emoji: line.match(/^\p{Extended_Pictographic}\uFE0F?/u)?.[0] ?? '📱', ...(cat && { cat }) };
  }
  const [emoji, uz, ru, en] = KINDS[post.kind];
  const more = { date: post.date.slice(0, 10), text: cut(post.text.replace(/\s+/g, ' '), 400) }; // mini ilovadagi qidiruv uchun
  if (line) return { title: { uz: cut(line, 48) }, emoji, ...more };
  const date = post.date.slice(0, 10).split('-').reverse().join('.');
  return { title: { uz: `${uz} · ${date}`, ru: `${ru} · ${date}`, en: `${en} · ${date}` }, emoji, ...more };
}

export async function syncChannel({ data, save }, { channel, section }, { base = 'https://t.me', now = Date.now() } = {}) {
  const prefix = `https://t.me/${channel}/`;
  data.sync ??= {};
  // Birinchi marta: ro'yxatdagi eng oxirgi postdan boshlaymiz
  if (data.sync[channel] === undefined) {
    data.sync[channel] = Math.max(0, ...data[section].filter((x) => x.url?.startsWith(prefix)).map((x) => Number(x.url.slice(prefix.length))));
    save();
  }
  let added = 0;
  for (let page = 0; page < 20; page++) {
    const res = await fetch(`${base}/s/${channel}?after=${data.sync[channel]}`, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const all = parsePosts(await res.text(), channel);
    if (!all.length && page === 0 && data.sync[channel] === 0) throw new Error("postlar o'qilmadi, kanal ochiqligini tekshiring");
    const fresh = all.filter((p) => p.id > data.sync[channel]).sort((a, b) => a.id - b.id);
    if (!fresh.length) break;
    let waiting = false;
    for (const p of fresh) {
      if (now - Date.parse(p.date) < SETTLE) { waiting = true; break; }
      const item = p.service ? null : toItem(p, section);
      if (item && !data[section].some((x) => x.url === prefix + p.id)) {
        data[section].unshift({ id: data.nextId++, ...item, url: prefix + p.id });
        added++;
      }
      data.sync[channel] = p.id; // admin o'chirgan post qayta qo'shilmasligi uchun
    }
    save();
    if (waiting) break;
  }
  return added;
}

export async function startSync(db, extra = []) {
  for (;;) {
    for (const src of [...SOURCES, ...extra]) {
      const at = new Date().toLocaleString('sv');
      try {
        const n = await (src.sync ?? syncChannel)(db, src);
        if (n) console.log(`${at} @${src.channel}: ${n} ta yangi post qo'shildi`);
      } catch (e) { console.error(`${at} @${src.channel} tekshirilmadi: ${e.message} ${e.cause?.code ?? ''}`); }
    }
    await new Promise((r) => setTimeout(r, EVERY));
  }
}
