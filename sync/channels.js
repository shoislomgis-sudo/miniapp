// Botning boshlang'ich kanallari. Faqat data.json hali yo'q bo'lganda (birinchi ishga tushishda) o'qiladi.
// Keyin kanallar /admin orqali qo'shiladi va o'chiriladi.

// icon: Telegram custom emoji (haqiqiy logotip), emoji: logotip ishlamasa chiqadigan oddiy belgi
export const ICONS = {
  telegram: { icon: '5377354816152429633', emoji: '✈️' },
  instagram: { icon: '5377699070666103630', emoji: '📸' },
  youtube: { icon: '5269371036159203113', emoji: '▶️' },
  linkedin: { icon: '5346024520081751155', emoji: '💼' },
  x: { icon: '5330337435500951363', emoji: '✖️' },
  threads: { icon: '5334592721594105691', emoji: '🧵' },
  link: { emoji: '🔗' },
};

// group: 'self' = Shaxsiy rivojlanish, 'geo' = Geo kontent
const ch = (group) => (uz, url, look) => ({ title: { uz }, url, ...look, group });
const self = ch('self'), geo = ch('geo');

export const CHANNELS = [
  self('iamshoislom_official', 'https://t.me/shoisloms', ICONS.telegram),
  self('iamshoislom', 'https://t.me/insonlog', { icon: '5334951042125670049', emoji: '👜' }),
  self('Podcastlar', 'https://t.me/Podcastlar_uzz', { icon: '5334681713316479679', emoji: '🎙' }),
  self('ilovalar', 'https://t.me/ilovalariim', { icon: '5330237710655306682', emoji: '📱' }),
  self('music', 'https://t.me/shoislomp3', { icon: '5866342164266486901', emoji: '🎼' }),
  self('shoislom', 'https://t.me/shoislom', { icon: '5352629724516458059', emoji: '✈️' }),
  self('Instagram: shoislom.eshimov', 'https://www.instagram.com/shoislom.eshimov', ICONS.instagram),
  geo('🇺🇿 Uz.GIS', 'https://t.me/uzgis', ICONS.telegram),
  geo('Instagram: uz.gis', 'https://www.instagram.com/uz.gis', ICONS.instagram),
  geo('YouTube: Uz.GIS', 'https://www.youtube.com/@UzGIS', ICONS.youtube),
  geo('LinkedIn', 'https://www.linkedin.com/in/shoislom-eshimov-147349448', ICONS.linkedin),
  geo('X.com: uz_GIS', 'https://x.com/uz_GIS', ICONS.x),
  geo('Threads: uz.gis', 'https://www.threads.com/@uz.gis', ICONS.threads),
];