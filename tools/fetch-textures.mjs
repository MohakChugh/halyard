// Downloads CC0 PBR scans (Poly Haven / ambientCG) and packs them into two compact WebP files per material:
//   <name>_c.webp = albedo (sRGB),  <name>_n.webp = normal.x, normal.y, roughness;  <name>_c2.webp and <name>_n2.webp = the same at twice the size, for computers
import fs from 'node:fs'; import sharp from 'sharp'; import { execFileSync } from 'node:child_process';
export const LAYERS = [ // order == texture-array layer index used by the shaders
  ['brickRed','red_brick_03'],['brickMix','brick_wall_001'],['brickPale','whitewashed_brick'],['ashlar','marble_01'],
  ['concrete','concrete_wall_008'],['boardform','concrete_layers_02'],['stucco','white_stucco_02'],['stoneRough','sandstone_blocks_05'],
  ['asphalt','asphalt_02'],['asphaltFine','clean_asphalt'],['gravel','gravel_floor_02'],['bitumen','bitumen'],
  ['grass','leafy_grass'],['dirt','park_dirt'],['planks','weathered_planks'],['bark','bark_brown_02'],
  ['rock','rock_face'],['rust','rusty_metal_02'],['paintedMetal','green_metal_rust'],['corrugated','corrugated_iron_02'],
  ['granite','granite_tile'],['brickOrange','brick_wall_006'],
];
const GROUND = [['litter','forrest_ground_01'],['straw','withered_grass'],['sand','coast_sand_01'],['scree','rocks_ground_01'],['cliff','marble_cliff_05'],['crag','aerial_rocks_02'],['snow','snow_02'],
  ['down','rocky_terrain_02'],['fell','aerial_rocks_04'],['stony','aerial_rocks_01'],['slabs','rocky_terrain'],['crack','marble_cliff_06'],['needles','forest_leaves_04'],['mould','forest_leaves_03'],['autumn','leaves_forest_ground']]; // the open country (GROUND in src/world/lands/earth.js), half as large. The second row: meadows, heath, stony plains and rock from the air, 80 to 90 m of them in one picture; cracked cliffs; what lies under firs, in a rain forest, under oaks
const LAND = [['slate','roof_slates_03'],['tile','clay_roof_tiles_02'],['shingle','roof_slates_02'],['sandstone','white_sandstone_bricks_03'],['cobble','cobblestone_floor_08'],['siding','weathered_plank_siding'],['facadeTile','long_white_tiles']]; // roofs, walls and paving of the four lands (LL in src/world/lands/landcity.js)
const ONLY = process.argv[2], SOME = process.argv.slice(3), RAW = process.env.RAW || 'raw/tex', /* node tools/fetch-textures.mjs ground down fell: only these */ GS = [['1k', 512, '', 74, 78], ['1k', 1024, '2', 72, 76]], SETS = [['1k', 1024, '', 78, 82], ['2k', 2048, '2', 74, 78]]; // scan, pixels, ending, quality of the colour and of the other file
async function dl(url){ const f=RAW+'/'+url.split('/').pop(); if(!fs.existsSync(f)){ const r=await fetch(url); if(!r.ok) throw new Error(r.status+' '+url); fs.writeFileSync(f,Buffer.from(await r.arrayBuffer())); } return f; }
// Instead of its roughness these carry how high every point of the scan stands (dig in src/world/lands/earth.js), packed almost without loss for computers. Number: slow ups and downs longer than this share of the picture are levelled out
const HIGH = { crack: 0, scree: .05, mould: .05, autumn: .05, needles: .05, litter: .05 };
async function heights(file, S, r){ const { data, info } = await sharp(file).resize(S, S).toColourspace('grey16').raw({ depth: 'ushort' }).toBuffer({ resolveWithObject: true }), u = new Uint16Array(data.buffer, data.byteOffset, data.length / 2), a = Float32Array.from({ length: S * S }, (_, i) => u[i * info.channels]);
  if (r = Math.round(S * r)) { let b = a; for (const [x, y] of [[1, S], [S, 1], [1, S], [S, 1]]) { const o = new Float32Array(S * S), at = (i, j) => (i + S) % S * x + j * y; for (let j = 0; j < S; j++) { let s = 0; for (let i = -r; i <= r; i++) s += b[at(i, j)]; for (let i = 0; i < S; i++) { o[at(i, j)] = s / (2 * r + 1); s += b[at(i + r + 1, j)] - b[at(i - r, j)]; } } b = o; } for (let i = 0; i < a.length; i++) a[i] -= b[i]; }
  const s = a.slice().sort(), lo = s[Math.floor(.01 * s.length)], hi = s[Math.floor(.99 * s.length)]; return { data: Uint8Array.from(a, v => Math.max(0, Math.min(255, Math.round((v - lo) / (hi - lo) * 255)))), info: { channels: 1 } }; }
async function pack(name, col, nor, rough, SIZE, end, qc, qn){
  await sharp(col).resize(SIZE,SIZE).removeAlpha().webp({quality:qc}).toFile(`assets/${name}_c${end}.webp`);
  const n=await sharp(nor).resize(SIZE,SIZE).removeAlpha().toColourspace('srgb').raw().toBuffer();
  const r=name in HIGH?await heights(rough,SIZE,HIGH[name]):await sharp(rough).resize(SIZE,SIZE).removeAlpha().greyscale().raw().toBuffer({resolveWithObject:true}); const rc=r.info.channels;
  for(let i=0;i<SIZE*SIZE;i++) n[i*3+2]=r.data[i*rc];
  await sharp(n,{raw:{width:SIZE,height:SIZE,channels:3}}).webp(name in HIGH&&end?{nearLossless:true,quality:name==='crack'?60:40,effort:6}:{quality:qn}).toFile(`assets/${name}_n${end}.webp`);
}
fs.mkdirSync(RAW,{recursive:true}); await Promise.all([...ONLY?[]:LAYERS.map(l=>[...l,SETS]),...ONLY==='lands'?[]:GROUND.map(l=>[...l,GS]),...ONLY==='ground'?[]:LAND.map(l=>[...l,SETS])].filter(([n])=>!SOME.length||SOME.includes(n)).map(async([name,id,sets])=>{ const j=await (await fetch('https://api.polyhaven.com/files/'+id)).json();
  for(const [res,...set] of sets){ const g=(...k)=>{ for(const q of k) if(j[q]) return j[q][res].jpg.url; throw new Error(id+' missing '+k+' have '+Object.keys(j)); };
    const [c,n,r]=await Promise.all([dl(g('Diffuse','diffuse','col_1','coll1','col1')),dl(g('nor_gl')),dl(name in HIGH?j.Displacement['1k'].png.url:g('Rough','rough'))]);
    await pack(name,c,n,r,...set); } console.log('ok',name); }).map(p=>p.catch(e=>console.log('FAIL',e.message))));
if (!ONLY) await Promise.all(['Fabric061','LeafSet024','LeafSet027','LeafSet010'].map(async id=>{ const d=`raw/acg_${id}`; if(!fs.existsSync(d)){ const r=await fetch(`https://ambientcg.com/get?file=${id}_1K-JPG.zip`); if(!r.ok){console.log('FAIL',id,r.status);return;} fs.writeFileSync(d+'.zip',Buffer.from(await r.arrayBuffer())); fs.mkdirSync(d); execFileSync('unzip',['-qo',d+'.zip','-d',d]); } console.log(id,fs.readdirSync(d).join(' ')); }));
