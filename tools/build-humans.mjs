// Builds the hero body from the CC0 MakeHuman base mesh (the people in the streets: tools/build-people.mjs).
import fs from 'node:fs'; import { BONES, B } from '../src/hero/rig.js'; import { pack } from './pack.mjs'; import { base, W, morph, finish, top4, mesh, typed } from './human.mjs';
// --- hero body
{ const h=finish(morph({'caucasian-male-young':.45,'african-male-young':.35,'asian-male-young':.2,'universal-male-young-maxmuscle-minweight':.42,'universal-male-young-averagemuscle-minweight':.2,'universal-male-young-maxmuscle-averageweight':.18,'universal-male-young-averagemuscle-averageweight':.2,'male-young-maxmuscle-minweight-idealproportions':.5,'male-young-maxmuscle-averageweight-idealproportions':.2,'torso-vshape-incr':.35,'upperlegs-height-incr':.25,'lowerlegs-height-incr':.3}));
  const wt=W.map(top4), neck=h.joints[B.neck], head=h.joints[B.head]; const cut=head[1]-.002;
  const faces=base.g.body.filter(f=>!f.every(([i])=>h.v[i][1]>cut));
  const m=mesh(h.v,base.t,faces,i=>wt[i]); let top=0; for(const f of base.g.body) for(const [i] of f) top=Math.max(top,h.v[i][1]);
  const hv=[]; for(const f of base.g.body) for(const [i] of f) if(h.v[i][1]>cut-.03) hv.push(h.v[i]); const mm=k=>[Math.min(...hv.map(p=>p[k])),Math.max(...hv.map(p=>p[k]))];
  console.log('hero verts',m.P.length/3,'tris',m.I.length/3,'height',top.toFixed(3),'head box',mm(0),mm(1),mm(2)); BONES.slice(0,24).forEach((b,i)=>console.log(b.padEnd(7),h.joints[i].map(x=>x.toFixed(3)).join(' ')));
  fs.writeFileSync('assets/hero.bin',pack({joints:h.joints.flat(),height:top},typed(m,'b'))); }
