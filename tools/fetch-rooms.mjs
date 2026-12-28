// Downloads the CC0 panoramas (Poly Haven) that tools/build-rooms.mjs turns into the rooms behind the windows: node tools/fetch-rooms.mjs
import fs from 'node:fs'; import { ROOMS } from './build-rooms.mjs';
fs.mkdirSync('raw/rooms', { recursive: true }); const todo = [...new Set(ROOMS.map(r => r.id))].filter(i => !fs.existsSync(`raw/rooms/${i}.jpg`)); let bad = 0;
await Promise.all(Array.from({ length: 6 }, async () => { for (let i; (i = todo.shift());) try { const r = await fetch(`https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/${i}.jpg`); if (!r.ok) throw new Error(r.status); fs.writeFileSync(`raw/rooms/${i}.jpg`, Buffer.from(await r.arrayBuffer())); console.log('ok', i); } catch (e) { bad++; console.log('FAIL', i, e.message); } })); process.exit(bad ? 1 : 0);
