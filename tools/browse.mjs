// Contact sheet of candidate CC0 textures (dev only)
import sharp from 'sharp'; import fs from 'node:fs';
const [,, out, ...ids] = process.argv;
const W=230,H=230,C=8; const comps=[]; let i=0;
await Promise.all(ids.map(async (id,k)=>{ 
  const url = id.startsWith('acg:') ? `https://acg-media.struffelproductions.com/file/ambientCG-Web/media/thumbnail/256-PNG/${id.slice(4)}.png` : `https://cdn.polyhaven.com/asset_img/thumbs/${id}.png?width=256&height=256`;
  try{ const r=await fetch(url); if(!r.ok) throw r.status; const b=Buffer.from(await r.arrayBuffer());
  const img=await sharp(b).resize(W,H-22,{fit:'cover'}).flatten({background:'#222'}).png().toBuffer();
  const x=(k%C)*W,y=Math.floor(k/C)*H; comps.push({input:img,left:x,top:y});
  comps.push({input:Buffer.from(`<svg width="${W}" height="22"><rect width="100%" height="100%" fill="#000"/><text x="4" y="15" font-size="13" fill="#fff" font-family="Arial">${id}</text></svg>`),left:x,top:y+H-22});
  }catch(e){console.log('miss',id,e)} }));
await sharp({create:{width:W*C,height:H*Math.ceil(ids.length/C),channels:3,background:'#111'}}).composite(comps).jpeg({quality:80}).toFile(out);
