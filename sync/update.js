// GitHub Actions ishga tushiradi: kanallardagi yangi postlarni mini ilova ma'lumotiga qo'shadi. Token kerak emas.
// node update.js <data.json> <sync.json>
import fs from 'node:fs';
import { publicData } from './export.js';
import { SOURCES, syncChannel } from './sync.js';
import { PODCAST_CHANNEL, syncVideos } from './youtube.js';

const [dataFile, syncFile] = process.argv.slice(2);
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const { about, contact, ...lists } = read(dataFile);
const { month, ...sync } = read(syncFile);
const data = { ...lists, settings: { about, contact }, sync, nextId: 1 };
const db = { data, save() {} };

let failed = 0;
const jobs = [...SOURCES.map((s) => [s.channel, () => syncChannel(db, s)]), [PODCAST_CHANNEL, () => syncVideos(db)]];
for (const [name, run] of jobs) {
  try { console.log(`@${name}: ${await run()} ta yangi`); } catch (e) { failed++; console.error(`@${name}: ${e.message} ${e.cause?.code ?? ''}`); }
}
fs.writeFileSync(dataFile, JSON.stringify(publicData(data)));
// Oyda bir marta o'zgaradi: GitHub 60 kun jim turgan jadvalni o'chirib qo'ymasin
fs.writeFileSync(syncFile, JSON.stringify({ ...data.sync, month: new Date().toISOString().slice(0, 7) }, null, 2));
if (failed === jobs.length) process.exit(1);