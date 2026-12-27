// Builds the hero body and the pedestrian set from the CC0 MakeHuman base mesh.
import fs from 'node:fs'; import sharp from 'sharp'; import { BONES, B } from '../src/hero/rig.js'; import { pack } from './pack.mjs'; import { X, base, W, morph, finish, top4, mesh, simplify, join, typed, garment, bleed, island, headTile } from './human.mjs';
// --- hero body
{ const h=finish(morph({'caucasian-male-young':.45,'african-male-young':.35,'asian-male-young':.2,'universal-male-young-maxmuscle-minweight':.42,'universal-male-young-averagemuscle-minweight':.2,'universal-male-young-maxmuscle-averageweight':.18,'universal-male-young-averagemuscle-averageweight':.2,'male-young-maxmuscle-minweight-idealproportions':.5,'male-young-maxmuscle-averageweight-idealproportions':.2,'torso-vshape-incr':.35,'upperlegs-height-incr':.25,'lowerlegs-height-incr':.3}));
  const wt=W.map(top4), neck=h.joints[B.neck], head=h.joints[B.head]; const cut=head[1]-.002;
  const faces=base.g.body.filter(f=>!f.every(([i])=>h.v[i][1]>cut));
  const m=mesh(h.v,base.t,faces,i=>wt[i]); let top=0; for(const f of base.g.body) for(const [i] of f) top=Math.max(top,h.v[i][1]);
  const hv=[]; for(const f of base.g.body) for(const [i] of f) if(h.v[i][1]>cut-.03) hv.push(h.v[i]); const mm=k=>[Math.min(...hv.map(p=>p[k])),Math.max(...hv.map(p=>p[k]))];
  console.log('hero verts',m.P.length/3,'tris',m.I.length/3,'height',top.toFixed(3),'head box',mm(0),mm(1),mm(2)); BONES.slice(0,24).forEach((b,i)=>console.log(b.padEnd(7),h.joints[i].map(x=>x.toFixed(3)).join(' ')));
  fs.writeFileSync('assets/hero.bin',pack({joints:h.joints.flat(),height:top},typed(m,'b'))); }
// --- pedestrians
// the texture sheet: 512 px cells for bodies, clothes, shoes and hair with real transparency, then two rows of large head tiles cut from the same skins
const CELL=512, AW=5,AH=4, HW=512,HH=896, SW=AW*CELL,SH=AH*CELL+2*HH, sheet=Buffer.alloc(SW*SH*4,255); let slot=0, qslot=0, hslot=0;
const blit=(px,w,h,x,y)=>{ for(let j=0;j<h;j++) px.copy(sheet,((y+j)*SW+x)*4,j*w*4,(j+1)*w*4); };
const headCell=async(file,box,tint,strength)=>{ const {px,n}=await headTile(file,box,tint,strength,HW,HH); const c=hslot++, x=(c%AW)*HW, y=AH*CELL+Math.floor(c/AW)*HH; blit(px,HW,HH,x,y); console.log('head',c,'brow texels',n,'box',box.map(v=>v.toFixed(3)).join(' ')); return [x/SW,y/SH,HW/SW,HH/SH]; };
const cellRect=async(file,quarter)=>{ let x,y,s; if(quarter){ const q=qslot++; const c=16+(q>>2); s=CELL/2; x=(c%AW)*CELL+(q&1)*s; y=Math.floor(c/AW)*CELL+((q>>1)&1)*s; } else { const c=slot++; s=CELL; x=(c%AW)*CELL; y=Math.floor(c/AW)*CELL; }
  blit(bleed(await sharp(file).ensureAlpha().resize(s,s,{fit:'fill'}).raw().toBuffer(),s,s),s,s,x,y); return [x/SW,y/SH,s/SW,s/SH]; };
const remap=(m,[x,y,w,h])=>{ for(let i=0;i<m.U.length;i+=2){ const u=((m.U[i]%1)+1)%1||m.U[i], v=((m.U[i+1]%1)+1)%1||m.U[i+1]; m.U[i]=x+Math.min(.998,Math.max(.002,u))*w; m.U[i+1]=y+(1-Math.min(.998,Math.max(.002,v)))*h; } return m; };
const C=n=>`${X}clothes/${n}/${n}.mhclo`, H=n=>`${X}hair/${n}/${n}.mhclo`;
const M=(r,mu,we)=>({[r+'-male-young']:1,[`universal-male-young-${mu}-${we}`]:1}), Fm=(r,mu,we)=>({[r+'-female-young']:1,[`universal-female-young-${mu}-${we}`]:1});
const PEDS=[ {mix:M('caucasian','averagemuscle','averageweight'),skin:'young_caucasian_male/young_lightskinned_male_diffuse.png',top:'male_casualsuit04',shoes:'shoes01',hair:'short02',brow:[62,44,30]},
 {mix:M('african','averagemuscle','averageweight'),skin:'young_african_male/young_darkskinned_male_diffuse.png',top:'male_casualsuit02',shoes:'shoes02',hair:'short04',brow:[14,10,8]},
 {mix:M('asian','averagemuscle','minweight'),skin:'middleage_asian_male/middleage_lightskinned_male_diffuse2.png',top:'male_casualsuit06',shoes:'shoes04',hair:'short03',brow:[34,24,20]},
 {mix:M('caucasian','averagemuscle','maxweight'),skin:'young_caucasian_male/young_lightskinned_male_diffuse.png',top:'male_worksuit01',shoes:'shoes05',hair:'short01',brow:[40,30,22]},
 {mix:Fm('african','averagemuscle','averageweight'),skin:'young_african_female/young_darkskinned_female_diffuse.png',top:'female_casualsuit01',shoes:'shoes06',hair:'afro01',brow:[16,11,9]},
 {mix:Fm('asian','averagemuscle','minweight'),skin:'young_asian_female/young_lightskinned_female_diffuse3.png',top:'female_casualsuit02',shoes:'shoes03',hair:'bob02',brow:[70,60,52]},
 {mix:Fm('caucasian','averagemuscle','averageweight'),skin:'young_caucasian_female2/young_lightskinned_female_diffuse2.png',top:'female_elegantsuit01',shoes:'shoes06',hair:'ponytail01',brow:[78,50,32]},
 {mix:M('african','maxmuscle','averageweight'),skin:'young_african_male/young_darkskinned_male_diffuse.png',top:'male_elegantsuit01',shoes:'shoes02',hair:'short04',brow:[14,10,8]} ];
const eyeRect=[0,0,0,0], out={}, meta=[]; let k=0;
for(const p of PEDS){ const h=finish(morph(p.mix)), wt=W.map(top4); const top=garment(C(p.top),h.v), sh=garment(C(p.shoes),h.v), hr=garment(H(p.hair),h.v), ey=garment(X+'eye.mhclo',h.v);
  const del=new Set([...top.del,...sh.del]); const r=[await cellRect(X+'skins/'+p.skin),await cellRect(top.tex),await cellRect(sh.tex,1),await cellRect(hr.tex,1)];
  const skin=mesh(h.v,base.t,base.g.body.filter(f=>!f.some(([i])=>del.has(i))),i=>wt[i]); const gm=(g)=>mesh(g.pos,g.o.t,Object.values(g.o.g).flat(),i=>g.wt[i]);
  const isl=island(skin), T=await headCell(X+'skins/'+p.skin,isl.box,p.brow,p.mix['caucasian-female-young']||p.mix['asian-female-young']||p.mix['african-female-young']?.75:.95), U0=skin.U.slice(); remap(skin,r[0]); for(let i=0;i<isl.at.length;i++) if(isl.at[i]){ const [a,b,c,d]=isl.box; skin.U[i*2]=T[0]+(U0[i*2]-a)/(c-a)*T[2]; skin.U[i*2+1]=T[1]+(1-U0[i*2+1]-b)/(d-b)*T[3]; }
  const parts=[[skin,.17,.045],[remap(gm(top),r[1]),.34,.18],[remap(gm(sh),r[2]),.12,.06],[remap(gm(hr),r[3]),.24,.09]]; let tops=0; for(let i=1;i<skin.P.length;i+=3) tops=Math.max(tops,skin.P[i]);
  const eye=gm(ey); for(let i=0;i<eye.U.length;i+=2){ eye.U[i]=-1; eye.U[i+1]=-1; } // flagged: shaded procedurally
  for(let l=0;l<2;l++){ const m=join([...parts.map(q=>simplify(q[0],q[1+l],l?.06:.015)),...(l?[]:[simplify(eye,.5)])]); console.log('ped',k,'lod',l,'tris',m.I.length/3); for(let i=0;i<m.U.length;i++) if(m.U[i]<0) m.U[i]=0; Object.assign(out,typed(m,`p${k}l${l}`)); }
  meta.push({joints:h.joints.flat(),height:tops}); k++; }
await sharp(sheet,{raw:{width:SW,height:SH,channels:4}}).webp({quality:90,alphaQuality:90,exact:true}).toFile('raw/peds_src.webp'); // tools/patch-peds.mjs turns this into assets/peds.webp
fs.writeFileSync('assets/peds.bin',pack({peds:meta},out)); console.log('sizes',fs.statSync('assets/hero.bin').size,fs.statSync('assets/peds.bin').size,fs.statSync('raw/peds_src.webp').size);
