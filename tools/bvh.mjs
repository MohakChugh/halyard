// BVH reader + retargeter onto the shared rig (world-space rotation deltas from the capture's own T-pose).
import fs from 'node:fs'; import * as T from 'three'; import { BONES, B, PARENT } from '../src/hero/rig.js';
const MAP={hips:'Hips',spine1:'LowerBack',spine2:'Spine',chest:'Spine1',neck:'Neck',head:'Head'};
for(const [s,S] of [['L','Left'],['R','Right']]) Object.assign(MAP,{['clav'+s]:S+'Shoulder',['uarm'+s]:S+'Arm',['farm'+s]:S+'ForeArm',['hand'+s]:S+'Hand',['thigh'+s]:S+'UpLeg',['shin'+s]:S+'Leg',['foot'+s]:S+'Foot',['toe'+s]:S+'ToeBase'});
export function readBVH(file){ const tk=fs.readFileSync(file,'utf8').split(/\s+/); let i=0; const J=[]; let ch=0;
  function node(par){ const name=tk[i++]; const j={name,par,off:null,ch:[],c0:0,end:null}; const id=J.push(j)-1; i++; while(true){ const t=tk[i++]; if(t==='OFFSET'){ j.off=new T.Vector3(+tk[i++],+tk[i++],+tk[i++]); } else if(t==='CHANNELS'){ const n=+tk[i++]; j.c0=ch; for(let k=0;k<n;k++) j.ch.push(tk[i++]); ch+=n; } else if(t==='JOINT') node(id); else if(t==='End'){ i+=3; j.end=new T.Vector3(+tk[i++],+tk[i++],+tk[i++]); i++; } else if(t==='}') return; } }
  while(tk[i]!=='ROOT') i++; i++; node(-1); while(tk[i]!=='Frames:') i++; const nf=+tk[i+1]; i+=2; while(tk[i]!=='Time:') i++; const dt=+tk[i+1]; i+=2; const data=new Float32Array(nf*ch); for(let k=0;k<nf*ch;k++) data[k]=+tk[i++];
  const D=Math.PI/180, ax={Xrotation:new T.Vector3(1,0,0),Yrotation:new T.Vector3(0,1,0),Zrotation:new T.Vector3(0,0,1)};
  function pose(f){ const G=[]; for(const j of J){ const q=new T.Quaternion(), p=new T.Vector3().copy(j.off); j.ch.forEach((c,k)=>{ const v=data[f*ch+j.c0+k]; if(c[1]==='p') p['xyz'['XYZ'.indexOf(c[0])]]=v; else q.multiply(new T.Quaternion().setFromAxisAngle(ax[c],v*D)); });
      if(j.par<0) G.push({p,q}); else { const g=G[j.par]; G.push({p:p.applyQuaternion(g.q).add(g.p),q:g.q.clone().multiply(q)}); } } return G; }
  return {J,nf,dt,pose,id:Object.fromEntries(J.map((j,k)=>[j.name,k]))}; }
const child={uarm:'farm',farm:'hand',hand:'mdA',thigh:'shin',shin:'foot'};
export function retarget(bvh,joints,f0,f1,step){ const jp=k=>new T.Vector3(joints[k*3],joints[k*3+1],joints[k*3+2]); const Tp=bvh.pose(0);
  const A={}; for(const s of 'LR') for(const [b,c] of Object.entries(child)){ const dR=jp(B[c+s]).sub(jp(B[b+s])).normalize(); const sj=bvh.id[MAP[b+s]]; let dT;
      if(b==='hand') dT=new T.Vector3(s==='L'?1:-1,0,0); else dT=Tp[bvh.id[MAP[c+s]]].p.clone().sub(Tp[sj].p).normalize(); A[b+s]=new T.Quaternion().setFromUnitVectors(dR,dT); }
  const legS=Tp[bvh.id.LeftUpLeg].p.distanceTo(Tp[bvh.id.LeftLeg].p)+Tp[bvh.id.LeftLeg].p.distanceTo(Tp[bvh.id.LeftFoot].p), legT=jp(B.thighL).distanceTo(jp(B.shinL))+jp(B.shinL).distanceTo(jp(B.footL)), k=legT/legS;
  const hipT=Tp[bvh.id.Hips].p.y; const frames=[]; const inv=Tp.map(g=>g.q.clone().invert());
  for(let f=f0;f<=f1+1e-6;f+=step){ const a=Math.floor(f), P=bvh.pose(Math.min(bvh.nf-1,Math.round(f))); const G={}; for(const b of BONES.slice(0,24)){ const sn=MAP[b]; if(!sn) continue; const j=bvh.id[sn]; const d=P[j].q.clone().multiply(inv[j]); G[b]=A[b]?d.multiply(A[b]):d; }
    for(const s of 'LR'){ // forearm twist bone carries half of the wrist's roll
      const L=G['farm'+s].clone().invert().multiply(G['hand'+s]); G['ftw'+s]=G['farm'+s].clone(); void L; }
    const loc=BONES.slice(0,24).map((b,i)=>{ const p=PARENT[i]; return p<0?G[b].clone():G[BONES[p]].clone().invert().multiply(G[b]); });
    const hp=P[bvh.id.Hips].p; frames.push({q:loc,p:new T.Vector3(hp.x*k,(hp.y-hipT)*k,hp.z*k)}); }
  return frames; }
export function fk(joints,fr){ const n=fr.q.length,G=[]; for(let i=0;i<n;i++){ const j=new T.Vector3(joints[i*3],joints[i*3+1],joints[i*3+2]); const p=PARENT[i]; if(p<0) G.push({q:fr.q[i].clone(),p:j.add(fr.p)}); else { const g=G[p]; const o=j.sub(new T.Vector3(joints[p*3],joints[p*3+1],joints[p*3+2])).applyQuaternion(g.q).add(g.p); G.push({q:g.q.clone().multiply(fr.q[i]),p:o}); } } return G; }
