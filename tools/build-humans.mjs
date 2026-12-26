// Builds the hero body and the pedestrian set from the CC0 MakeHuman base mesh.
import fs from 'node:fs'; import sharp from 'sharp'; import { MeshoptSimplifier as MS } from 'meshoptimizer';
import { BONES, B, PARENT, NB } from '../src/hero/rig.js'; import { pack } from './pack.mjs';
await MS.ready; const R='raw/mh/', X='raw/mhx/';
function obj(file){ const v=[],t=[],g={}; let cur='_'; for(const l of fs.readFileSync(file,'utf8').split('\n')){ const p=l.trim().split(/\s+/);
  if(p[0]==='v') v.push(p.slice(1,4).map(Number)); else if(p[0]==='vt') t.push(p.slice(1,3).map(Number)); else if(p[0]==='g') cur=p[1]||'_';
  else if(p[0]==='f') (g[cur]??=[]).push(p.slice(1).map(q=>{const [a,b]=q.split('/');return [a-1,(b||1)-1];})); } return {v,t,g}; }
const base=obj(R+'base.obj'), skel=JSON.parse(fs.readFileSync(R+'default.mhskel')), mhw=JSON.parse(fs.readFileSync(R+'default_weights.mhw')).weights;
const target=n=>fs.readFileSync(`${R}targets/${n}.target`,'utf8').split('\n').filter(l=>l&&l[0]!=='#').map(l=>l.trim().split(/\s+/).map(Number));
const cache={}; function morph(mix){ const v=base.v.map(p=>p.slice()); for(const [n,w] of Object.entries(mix)){ for(const [i,x,y,z] of (cache[n]??=target(n))){ v[i][0]+=x*w; v[i][1]+=y*w; v[i][2]+=z*w; } } return v; }
// --- collapse the 163-bone source rig onto ours
const side=n=>n.endsWith('.L')?'L':n.endsWith('.R')?'R':''; function mapBone(n){ const s=side(n), b=n.replace(/\.[LR]$/,'');
  if(/^(root|spine05|pelvis)$/.test(b)) return 'hips'; if(b==='spine04') return 'spine1'; if(b==='spine03') return 'spine2'; if(/^(spine0[12]|breast)$/.test(b)) return 'chest';
  if(/^neck/.test(b)) return 'neck'; if(/^(clavicle|shoulder)/.test(b)) return 'clav'+s; if(/^upperarm/.test(b)) return 'uarm'+s; if(b==='lowerarm01') return 'farm'+s; if(b==='lowerarm02') return 'ftw'+s;
  if(/^(wrist|metacarpal)/.test(b)) return 'hand'+s; const f=b.match(/^finger(\d)-(\d)/); if(f) return ['th','ix','md','rg','pk'][f[1]-1]+(f[2]==='1'?'A':'B')+s;
  if(/^upperleg/.test(b)) return 'thigh'+s; if(/^lowerleg/.test(b)) return 'shin'+s; if(b==='foot') return 'foot'+s; if(/^toe/.test(b)) return 'toe'+s; return 'head'; }
const HEADJ={hips:'spine05',spine1:'spine04',spine2:'spine03',chest:'spine02',neck:'neck01',head:'head'};
for(const s of 'LR') Object.assign(HEADJ,{['clav'+s]:'clavicle.'+s,['uarm'+s]:'upperarm01.'+s,['farm'+s]:'lowerarm01.'+s,['ftw'+s]:'lowerarm02.'+s,['hand'+s]:'wrist.'+s,['thigh'+s]:'upperleg01.'+s,['shin'+s]:'lowerleg01.'+s,['foot'+s]:'foot.'+s,['toe'+s]:'toe3-1.'+s,
  ...Object.fromEntries(['th','ix','md','rg','pk'].flatMap((f,i)=>[[f+'A'+s,`finger${i+1}-1.${s}`],[f+'B'+s,`finger${i+1}-2.${s}`]]))});
const W=base.v.map(()=>({})); for(const [n,l] of Object.entries(mhw)) for(const [i,w] of l){ const b=mapBone(n); W[i][b]=(W[i][b]||0)+w; }
const joint=(v,n)=>{ const ix=skel.joints[n],p=[0,0,0]; for(const i of ix) for(let k=0;k<3;k++) p[k]+=v[i][k]/ix.length; return p; };
function finish(v){ let lo=1e9; for(const f of base.g.body) for(const [i] of f) lo=Math.min(lo,v[i][1]); const m=v.map(p=>[p[0]*.1,(p[1]-lo)*.1,p[2]*.1]); // metres, soles on y=0
  return {v:m,joints:BONES.map(b=>joint(m,skel.bones[HEADJ[b]].head))}; }
function top4(w){ const e=Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,4), s=e.reduce((a,c)=>a+c[1],0)||1; const r=[0,0,0,0,0,0,0,0]; let acc=0; e.forEach(([b,x],i)=>{ r[i]=B[b]; r[4+i]=Math.round(x/s*255); acc+=r[4+i]; }); r[4]+=255-acc; if(!e.length){r[0]=0;r[4]=255;} return r; }
// --- indexed mesh with smooth normals computed across UV seams
function mesh(v,t,faces,wOf){ const n=v.map(()=>[0,0,0]); const tri=[]; for(const f of faces) for(let k=1;k<f.length-1;k++) tri.push([f[0],f[k],f[k+1]]);
  for(const [a,b,c] of tri){ const p=v[a[0]],q=v[b[0]],r=v[c[0]]; const u=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],w=[r[0]-p[0],r[1]-p[1],r[2]-p[2]]; const m=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]; for(const x of [a,b,c]) for(let k=0;k<3;k++) n[x[0]][k]+=m[k]; }
  const map=new Map(),P=[],N=[],U=[],J=[],WW=[],I=[]; for(const f of tri) for(const [a,b] of f){ const key=a*1e6+b; let i=map.get(key); if(i===undefined){ i=P.length/3; map.set(key,i); P.push(...v[a]); const l=Math.hypot(...n[a])||1; N.push(...n[a].map(x=>x/l)); U.push(...(t[b]||[0,0])); const w=wOf(a); J.push(...w.slice(0,4)); WW.push(...w.slice(4)); } I.push(i); }
  return {P,N,U,J,W:WW,I}; }
function simplify(m,ratio,err=.02){ const at=new Float32Array(m.P.length/3*5); for(let i=0;i<m.P.length/3;i++){ at.set([m.N[i*3],m.N[i*3+1],m.N[i*3+2],m.U[i*2],m.U[i*2+1]],i*5); }
  const [idx]=MS.simplifyWithAttributes(new Uint32Array(m.I),new Float32Array(m.P),3,at,5,[.25,.25,.25,.6,.6],null,Math.max(36,Math.floor(m.I.length*ratio/3)*3),err);
  const re=new Map(),o={P:[],N:[],U:[],J:[],W:[],I:[]}; for(const i of idx){ let k=re.get(i); if(k===undefined){ k=o.P.length/3; re.set(i,k); o.P.push(...m.P.slice(i*3,i*3+3)); o.N.push(...m.N.slice(i*3,i*3+3)); o.U.push(...m.U.slice(i*2,i*2+2)); o.J.push(...m.J.slice(i*4,i*4+4)); o.W.push(...m.W.slice(i*4,i*4+4)); } o.I.push(k); } return o; }
function join(list){ const o={P:[],N:[],U:[],J:[],W:[],I:[]}; for(const m of list){ const b=o.P.length/3; for(const k of 'PNUJW') for(const x of m[k]) o[k].push(x); for(const i of m.I) o.I.push(i+b); } return o; }
const typed=(m,k)=>({[k+'P']:new Float32Array(m.P),[k+'N']:Int8Array.from(m.N,x=>Math.round(x*127)),[k+'U']:Uint16Array.from(m.U,x=>Math.round(Math.min(1,Math.max(0,x))*65535)),[k+'J']:Uint8Array.from(m.J),[k+'W']:Uint8Array.from(m.W),[k+'I']:m.P.length/3>65535?new Uint32Array(m.I):new Uint16Array(m.I)});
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
// give see-through texels the colour of their neighbours, so filtering never pulls in the background
function bleed(px,w,h){ const n=w*h; let known=Uint8Array.from({length:n},(_,i)=>px[i*4+3]>20?1:0); const m=[0,0,0]; let c=0; for(let i=0;i<n;i++) if(px[i*4+3]>200){ c++; for(let k=0;k<3;k++) m[k]+=px[i*4+k]; } if(c===n||!c) return px; for(let p=0;p<14;p++){ const nx=known.slice(); for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const i=y*w+x; if(known[i]) continue; let s=0; const a=[0,0,0]; for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){ const X=x+u,Y=y+v; if(X<0||Y<0||X>=w||Y>=h) continue; const j=Y*w+X; if(known[j]){ s++; for(let k=0;k<3;k++) a[k]+=px[j*4+k]; } } if(s){ nx[i]=1; for(let k=0;k<3;k++) px[i*4+k]=a[k]/s; } } known=nx; } for(let i=0;i<n;i++) if(!known[i]) for(let k=0;k<3;k++) px[i*4+k]=m[k]/c; return px; }
const cellRect=async(file,quarter)=>{ let x,y,s; if(quarter){ const q=qslot++; const c=16+(q>>2); s=CELL/2; x=(c%AW)*CELL+(q&1)*s; y=Math.floor(c/AW)*CELL+((q>>1)&1)*s; } else { const c=slot++; s=CELL; x=(c%AW)*CELL; y=Math.floor(c/AW)*CELL; }
  blit(bleed(await sharp(file).ensureAlpha().resize(s,s,{fit:'fill'}).raw().toBuffer(),s,s),s,s,x,y); return [x/SW,y/SH,s/SW,s/SH]; };
// the head is its own island in the skin layout: flag its vertices, and find the box it covers
function island(m){ const n=m.P.length/3, up=Int32Array.from({length:n},(_,i)=>i), root=i=>{ while(up[i]!==i) i=up[i]=up[up[i]]; return i; }; for(let i=0;i<m.I.length;i+=3) for(const q of [1,2]) up[root(m.I[i+q])]=root(m.I[i]); let tip=0; for(let i=0;i<n;i++) if(m.P[i*3+1]>1.35&&(m.P[tip*3+1]<=1.35||m.P[i*3+2]>m.P[tip*3+2])) tip=i; const r=root(tip), at=Uint8Array.from({length:n},(_,i)=>root(i)===r?1:0), b=[1,1,0,0]; for(let i=0;i<n;i++) if(at[i]){ const u=m.U[i*2],v=1-m.U[i*2+1]; b[0]=Math.min(b[0],u); b[1]=Math.min(b[1],v); b[2]=Math.max(b[2],u); b[3]=Math.max(b[3],v); } return {at,box:[Math.max(0,b[0]-.004),Math.max(0,b[1]-.004),Math.min(1,b[2]+.004),Math.min(1,b[3]+.004)]}; }
const browTex=await sharp(X+'eyebrows/eyebrow001/eyebrow001.png').ensureAlpha().raw().toBuffer(), browObj=obj(X+'eyebrows/eyebrow001/eyebrow001.obj'), browRef=fs.readFileSync(X+'eyebrows/eyebrow001/eyebrow001.mhclo','utf8').split('\n').map(l=>l.trim().split(/\s+/).map(Number)).filter(r=>r.length===9&&r.every(Number.isFinite));
// a head tile with the eyebrows painted straight into the skin (every body shares one layout, so the brow mesh lands exactly)
async function headTile(file,box,tint,strength){ const S=2048,l=Math.round(box[0]*S),t=Math.round(box[1]*S),w=Math.round(box[2]*S)-l,h=Math.round(box[3]*S)-t, px=await sharp(file).ensureAlpha().extract({left:l,top:t,width:w,height:h}).resize(HW,HH,{fit:'fill'}).raw().toBuffer();
  const uv={}; for(const f of base.g.body) for(const [i,j] of f){ const [u,v]=base.t[j]; if(u>=box[0]&&u<=box[2]&&1-v>=box[1]&&1-v<=box[3]) uv[i]=[(u*S-l)/w*HW,((1-v)*S-t)/h*HH]; }
  const at=browRef.map(([a,b,c,x,y,z])=>uv[a]&&uv[b]&&uv[c]?[0,1].map(k=>uv[a][k]*x+uv[b][k]*y+uv[c][k]*z):null); const tex=(u,v)=>{ const x=Math.min(511,Math.max(0,Math.round(u*511))),y=Math.min(511,Math.max(0,Math.round((1-v)*511))); return browTex[(y*512+x)*4+3]/255; };
  const add=new Float32Array(HW*HH); for(const f of Object.values(browObj.g).flat()) for(let k=1;k<f.length-1;k++){ const T=[f[0],f[k],f[k+1]],p=T.map(q=>at[q[0]]),q=T.map(e=>browObj.t[e[1]]); if(p.some(e=>!e)) continue; const d=(p[1][1]-p[2][1])*(p[0][0]-p[2][0])+(p[2][0]-p[1][0])*(p[0][1]-p[2][1]); if(Math.abs(d)<1e-6) continue; const lo=k=>Math.floor(Math.min(p[0][k],p[1][k],p[2][k])),hi=k=>Math.ceil(Math.max(p[0][k],p[1][k],p[2][k])); for(let y=Math.max(0,lo(1));y<=Math.min(HH-1,hi(1));y++) for(let x=Math.max(0,lo(0));x<=Math.min(HW-1,hi(0));x++){ let s=0; for(const [ox,oy] of [[.25,.25],[.75,.25],[.25,.75],[.75,.75]]){ const X=x+ox,Y=y+oy,a=((p[1][1]-p[2][1])*(X-p[2][0])+(p[2][0]-p[1][0])*(Y-p[2][1]))/d,b=((p[2][1]-p[0][1])*(X-p[2][0])+(p[0][0]-p[2][0])*(Y-p[2][1]))/d,c=1-a-b; if(a<-.001||b<-.001||c<-.001) continue; s+=tex(q[0][0]*a+q[1][0]*b+q[2][0]*c,q[0][1]*a+q[1][1]*b+q[2][1]*c)/4; } add[y*HW+x]=Math.max(add[y*HW+x],s); } }
  let n=0; for(let i=0;i<HW*HH;i++) if(add[i]>.02){ n++; const a=Math.min(1,add[i]*strength); for(let k=0;k<3;k++) px[i*4+k]=px[i*4+k]*(1-a)+tint[k]*a; }
  const c=hslot++, x=(c%AW)*HW, y=AH*CELL+Math.floor(c/AW)*HH; blit(px,HW,HH,x,y); console.log('head',c,'brow texels',n,'box',box.map(v=>v.toFixed(3)).join(' ')); return [x/SW,y/SH,HW/SW,HH/SH]; }
function garment(file,hv){ const dir=file.slice(0,file.lastIndexOf('/')+1), L=fs.readFileSync(file,'utf8').split('\n'); let i=0, sc={x:[],y:[],z:[]}, objf='', mat='', del=new Set(), vl=[];
  for(;i<L.length;i++){ const p=L[i].trim().split(/\s+/); if(/^[xyz]_scale$/.test(p[0])) sc[p[0][0]]=p.slice(1).map(Number); else if(p[0]==='obj_file') objf=p[1]; else if(p[0]==='material') mat=p[1];
    else if(/^\d/.test(p[0])) vl.push(p.map(Number));
    else if(p[0]==='delete_verts'){ const tk=[]; for(i++;i<L.length&&/^\d/.test(L[i].trim());i++) tk.push(...L[i].trim().split(/\s+/)); i--; for(let k=0;k<tk.length;k++){ if(tk[k+1]==='-'){ for(let q=+tk[k];q<=+tk[k+2];q++) del.add(q); k+=2; } else del.add(+tk[k]); } } }
  const S='xyz'.split('').map((a,k)=>{ const [u,w,d]=sc[a]; return d?Math.abs(hv[u][k]-hv[w][k])/d:.1; });
  const o=obj(dir+objf); const pos=[],wt=[]; for(const r of vl){ if(r.length===1){ pos.push(hv[r[0]].slice()); wt.push(top4(W[r[0]])); continue; } const [a,b,c,wa,wb,wc,dx=0,dy=0,dz=0]=r; pos.push([0,1,2].map(k=>hv[a][k]*wa+hv[b][k]*wb+hv[c][k]*wc+[dx,dy,dz][k]*S[k])); const m={}; for(const [q,ww] of [[a,wa],[b,wb],[c,wc]]) for(const [n,x] of Object.entries(W[q])) m[n]=(m[n]||0)+x*Math.max(0,ww); wt.push(top4(m)); }
  let tex=null; const mf=dir+(mat||objf.replace('.obj','.mhmat')); if(fs.existsSync(mf)) tex=(fs.readFileSync(mf,'utf8').match(/^diffuseTexture\s+(\S+)/m)||[])[1]; return {pos,wt,o,del,tex:tex&&dir+tex}; }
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
  const isl=island(skin), T=await headTile(X+'skins/'+p.skin,isl.box,p.brow,p.mix['caucasian-female-young']||p.mix['asian-female-young']||p.mix['african-female-young']?.75:.95), U0=skin.U.slice(); remap(skin,r[0]); for(let i=0;i<isl.at.length;i++) if(isl.at[i]){ const [a,b,c,d]=isl.box; skin.U[i*2]=T[0]+(U0[i*2]-a)/(c-a)*T[2]; skin.U[i*2+1]=T[1]+(1-U0[i*2+1]-b)/(d-b)*T[3]; }
  const parts=[[skin,.17,.045],[remap(gm(top),r[1]),.34,.18],[remap(gm(sh),r[2]),.12,.06],[remap(gm(hr),r[3]),.24,.09]]; let tops=0; for(let i=1;i<skin.P.length;i+=3) tops=Math.max(tops,skin.P[i]);
  const eye=gm(ey); for(let i=0;i<eye.U.length;i+=2){ eye.U[i]=-1; eye.U[i+1]=-1; } // flagged: shaded procedurally
  for(let l=0;l<2;l++){ const m=join([...parts.map(q=>simplify(q[0],q[1+l],l?.06:.015)),...(l?[]:[simplify(eye,.5)])]); console.log('ped',k,'lod',l,'tris',m.I.length/3); for(let i=0;i<m.U.length;i++) if(m.U[i]<0) m.U[i]=0; Object.assign(out,typed(m,`p${k}l${l}`)); }
  meta.push({joints:h.joints.flat(),height:tops}); k++; }
await sharp(sheet,{raw:{width:SW,height:SH,channels:4}}).webp({quality:90,alphaQuality:90,exact:true}).toFile('raw/peds_src.webp'); // tools/patch-peds.mjs turns this into assets/peds.webp
fs.writeFileSync('assets/peds.bin',pack({peds:meta},out)); console.log('sizes',fs.statSync('assets/hero.bin').size,fs.statSync('assets/peds.bin').size,fs.statSync('raw/peds_src.webp').size);
