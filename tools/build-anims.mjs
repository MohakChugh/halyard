// Bakes the chosen motion-capture ranges into one compact quantised file.
import fs from 'node:fs'; import * as T from 'three'; import { readBVH, retarget } from './bvh.mjs'; import { pack, unpack } from './pack.mjs'; import { settle } from './settle.mjs';
const { joints }=unpack(fs.readFileSync('assets/hero.bin')).meta; const FPS=30;
// name, source, start, end, opts {loop:[minLen,maxLen] seconds, air: strip all translation}
const CLIPS=[ ['idle','139_02',.3,7.6,{loop:[3,6.5]}],['walk','08_01',.1,2.3,{loop:[.9,1.3]}],['stroll','07_01',.1,2.6,{loop:[.9,1.4]}],['jog','35_22',.05,1.4,{loop:[.6,.85]}],['run','09_01',.05,1.24,{loop:[.55,.8]}],['sprint','127_06',.2,1.44,{loop:[.5,.85]}],
 ['stop','127_05',.3,2.3,{}],['leap','127_25',.3,1.3,{}],['roll','127_23',.42,1.95,{}],['duck','127_29',.3,1.3,{}],['backflip','88_01',.36,.76,{air:1}],['backflip2','87_03',1.16,1.54,{air:1}],['sideflip','90_08',1.5,2.1,{air:1}],['corkscrew','85_01',4.55,5.4,{air:1}],['twist','85_02',4.15,4.95,{air:1}],
 ['swingF','49_21',13.55,14.95,{air:1}],['swingB','49_21',11.75,13.5,{air:1}],['land','82_02',10.4,11.5,{}],['jumpUp','16_01',.5,1.35,{}],['hero_land','90_33',3.6,5.0,{}],
 ['guard','14_01',.5,3.4,{loop:[1.4,2.6]}],['punchR','13_17',1.75,2.55,{}],['punchL','14_01',11.2,12.1,{}],['hook','02_05',6.7,7.7,{}],['upper','02_05',9.8,10.9,{}],['kick','113_13',7.7,8.8,{}],['jumpkick','75_16',1.55,2.5,{}],['spinkick','87_01',1.45,2.9,{}],
 ['knockback','90_18',.44,1.7,{}],['faceplant','90_16',3.1,4.3,{}],['getup','139_18',2.0,5.2,{}],['wave','111_37',.2,2.3,{loop:[1.2,2.0]}],['phone','79_36',1.75,3.1,{loop:[.8,1.3]}],['point','139_25',2.2,3.6,{}],['climb','13_33',2.5,6.6,{loop:[1.2,2.6]}],['look','139_02',.3,7.5,{loop:[4,7]}] ];
const up=new T.Vector3(0,1,0), meta={fps:FPS,clips:[]}, Q=[],P=[]; let off=0; const bv={};
const dist=(a,b)=>{ let s=0; for(let i=0;i<24;i++){ if(i===4||i===5) continue; const w=i===0||i>=16?2:1; s+=w*(1-Math.abs(a.q[i].dot(b.q[i]))); } return s; };
for(const [name,src,t0,t1,o] of CLIPS){ const v=(bv[src]??=readBVH(`raw/bvh/${src}.bvh`)); let fr=retarget(v,joints,t0/v.dt,Math.min(v.nf-1,t1/v.dt),1/FPS/v.dt);
  if(o.loop){ let best=[1e9,0,0]; const lo=Math.round(o.loop[0]*FPS), hi=Math.min(fr.length-2,Math.round(o.loop[1]*FPS)); for(let L=lo;L<=hi;L++) for(let s=0;s+L+1<fr.length;s++){ const c=dist(fr[s],fr[s+L])+dist(fr[s+1],fr[s+L+1]); if(c<best[0]) best=[c,s,L]; } const [c,s,L]=best;
    const p0=fr[s].p, p1=fr[s+L].p; o.speed=Math.hypot(p1.x-p0.x,p1.z-p0.z)/(L/FPS); const n=Math.min(6,L>>2,s+L<fr.length?6:0); const seg=fr.slice(s,s+L).map(f=>({q:f.q.map(q=>q.clone()),p:f.p.clone()}));
    for(let k=0;k<n;k++){ const w=(k+1)/(n+1)*.5+.0, i=L-n+k, pre=s-n+k; if(pre<0) continue; const f=seg[i],g=fr[pre]; f.q.forEach((q,j)=>q.slerp(g.q[j],w*1.6)); f.p.y+=(g.p.y-f.p.y)*w; } o.cost=+c.toFixed(4); fr=seg; }
  else { const a=fr[0].p,z=fr[fr.length-1].p; o.speed=Math.hypot(z.x-a.x,z.z-a.z)/((fr.length-1)/FPS); }
  settle(name,fr,joints,o);
  // face +Z: remove average heading (first frame for acrobatics)
  const fw=new T.Vector3(); for(const f of (o.air||name==='roll'||name==='spinkick')?fr.slice(0,2):fr){ const d=new T.Vector3(0,0,1).applyQuaternion(f.q[0]); d.y=0; fw.add(d.normalize()); } const yaw=Math.atan2(fw.x,fw.z), rq=new T.Quaternion().setFromAxisAngle(up,-yaw);
  const o0=fr[0].p.clone(), prev=[]; for(const f of fr){ f.q[0].premultiply(rq); const d=f.p.clone().sub(o0).applyQuaternion(rq); P.push(o.loop||o.air?0:d.x,o.air?0:f.p.y,o.loop||o.air?0:d.z); f.q.forEach((q,i)=>{ if(prev[i]&&prev[i].dot(q)<0) q.set(-q.x,-q.y,-q.z,-q.w); prev[i]=q; for(const c of [q.x,q.y,q.z,q.w]) Q.push(Math.round(c*32767)); }); }
  meta.clips.push({name,off,n:fr.length,loop:o.loop?1:0,speed:+o.speed.toFixed(3)}); console.log(name.padEnd(10),fr.length,'frames',(fr.length/FPS).toFixed(2)+'s','speed',o.speed.toFixed(2),o.cost??''); off+=fr.length; }
fs.writeFileSync('assets/anims.bin',pack(meta,{q:new Int16Array(Q),p:new Float32Array(P)})); console.log('bytes',fs.statSync('assets/anims.bin').size);
