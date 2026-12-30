// What stands out of the walls of the four lands: sills, hoods, shutters, air conditioners, cages, pipes, plinths, beams, front doors. All of it is traced
// in the wall shader (facade.js), so it costs no triangles. The face of such a wall lies rE behind the wall that was built; on its way from one to the other
// the ray is held against a few boxes, which are put up for the cell (one window wide, one floor high) it passes. The same boxes throw the shadows.
import { FRONT } from './shopfront.js';
export const LOOKS = ['', 'tong', 'works', 'brick', 'ware', 'stone', 'plaster', 'hotel', 'bungalow', 'haveli', 'bazaar', 'flats', 'estate', 'gothic']; // the kinds of house, as they are numbered in the tables below
export const RELIEF = /* glsl */`
// Which city this is and how it builds is known when the shader is compiled, so the rest is left out of it. uCity: 0 Hanlu Bay, 1 Carillon, 2 Valdorne, 3 Ravipura. BANDS: a bit for every value of bd that occurs there
#define HAS(b) ((BANDS>>(b)&1)!=0)
#define WALLS 14
vec4 b4,b5,b7,cW,hR,hW; vec2 h4,h7,cS; /* boxes 4, 5 and 7, which others ask for, and their height and kind. hW: where washing hangs */ float lk,bd,nW,nF,cV,cQ,cG,cA,rE,rl,hT,hI; bool nr=true; float gb=0.0; /* a side wall: how many of its bays have windows */ vec3 hN; vec2 gS; /* nr: near enough for what is thinner than a hand */ /* gS: how much finer a pixel lies on what stands out sideways, up or down than on the wall */
// one row for each kind of house. How deep its relief is; sills: how far they reach past the window, high, out; hoods: past, gap, high, out; the band around a window: wide, out; plinth: high, out
const float DEEP[WALLS]=float[WALLS](.12,.32,.32,.115,.115,.125,.22,.22,.12,.125,.32,.32,.32,.13);
const vec3 SILL[WALLS]=vec3[WALLS](vec3(.05,.07,.05),vec3(.05,.06,.07),vec3(.04,.08,.06),vec3(.08,.10,.065),vec3(.07,.13,.075),vec3(.19,.11,.09),vec3(.13,.055,.085),vec3(.19,.09,.10),vec3(.10,.08,.07),
 vec3(.22,.10,.10),vec3(.06,.06,.07),vec3(.05,.06,.07),vec3(.04,.05,.06),vec3(.14,.14,.09));
const vec4 HOOD[WALLS]=vec4[WALLS](vec4(0),vec4(0),vec4(0),vec4(0),vec4(0),vec4(.24,.15,.12,.10),vec4(0),vec4(.24,.17,.11,.10),vec4(.20,.12,.09,.09),vec4(.28,.18,.07,.105),vec4(0),vec4(0),vec4(0),vec4(.20,.10,.13,.10));
const vec2 BAND[WALLS]=vec2[WALLS](vec2(0),vec2(0),vec2(0),vec2(0),vec2(0),vec2(.14,.035),vec2(.12,.016),vec2(.16,.03),vec2(.13,.02),vec2(.17,.045),vec2(0),vec2(.09,.015),vec2(0),vec2(.15,.04));
const vec2 PLIN[WALLS]=vec2[WALLS](vec2(.4,.03),vec2(.32,.03),vec2(.6,.03),vec2(.42,.035),vec2(.7,.05),vec2(.72,.055),vec2(.55,.05),vec2(.85,.05),vec2(.5,.05),vec2(.78,.07),vec2(.45,.03),vec2(.4,.03),vec2(.4,.03),vec2(1.0,.07));
// Every box is used at once, where it is laid down, and not kept in a list.
// bM 0: the nearest of them along the ray that enters at rP and moves by -rS for every metre it goes in; rB: the part of the wall it crosses. bM 1: how much sun (rO.x: less) and sky (rO.y) reaches rP, rZ above the face, between all that stands out near it; the sunlight moves by rS along the wall for every metre
int bM=0,bK=-1; vec2 bC,rP,rS,rI,rO; vec4 rB; float rZ,rQ,qa,qb; bool rL; /* bC, bK: the cell whose boxes count, and its kind; qa, qb: two throws of the dice for the whole house */
void put(int i,vec4 r,float h,float id){
 if(bM==0){ if(i<10){ vec2 u=(rP-r.xy)*rI,w=(rP-r.zw)*rI,a=min(u,w),b=max(u,w); float f=rE-h,n=max(max(a.x,a.y),f);
   if(n<=min(min(b.x,b.y),rE)&&n<hT){ hT=n; hI=id; hR=r; hN=n<=f?vec3(0,0,1):a.x>a.y?vec3(sign(rS.x),0,0):vec3(0,sign(rS.y),0); } } }
 else { float L=h-rZ; if(L>.004){ vec2 u=r.xy-rP,w=r.zw-rP,d=max(max(u,-w),0.0); rO.y*=1.0-.46*exp(-dot(d,d)/(L*L*.8+.0004));
   if(rL){ u*=rI; w*=rI; vec2 a=min(u,w),b=max(u,w); rO.x=max(rO.x,sat((min(min(b.x,b.y),L)-max(max(a.x,a.y),0.0))*rQ)); } } } }
// does the ray, or the light, come near a box of this height at all? Most of a wall is far from everything that stands out of it
bool by(vec4 r,float h){ vec4 b=rB; if(bM==1){ float L=h-rZ; if(L<=.004) return false; vec2 k=rL?rS*L:vec2(0); b=vec4(min(k,0.0)-1.9*L-.02,max(k,0.0)+1.9*L+.02)+rP.xyxy; } return b.x<r.z&&b.z>r.x&&b.y<r.w&&b.w>r.y; }
#define BOX(i,r,h,id) { vec4 z_=r; if(by(z_,h)) put(i,z_,h,id); }
void none(){ hW=b4=b5=b7=vec4(9e4); h4=h7=vec2(0); }
#if PART==1
${FRONT}
#else
const vec3 sP=vec3(0); const bool sO=false;
#endif
// the window in column c
vec4 win(float c){ float w=(cW.z-cW.x)*.5*(1.0-cV*step(.5,hash11(c*1.37+cQ*57.0))),m=(cW.x+cW.z)*.5; return vec4(m-w,cW.y,m+w,cW.w); }
// the opening of a front door in its cell: one step above the pavement, as high as the ground floor allows
vec4 doorway(){ float w=lk==4.0?1.15:min(uCity==3?.66:uCity==0?.60:.54,cS.x*.5-.12); return vec4(cS.x*.5-w,(lk==4.0?.19:.30)-cG+cS.y,cS.x*.5+w,min(cG-.5,lk==4.0?3.4:2.95)-cG+cS.y); }
bool blind(float c){ return gb>0.0&&(c<0.0||hash11(c*3.7+cQ*47.0)>gb); }
bool isDoor(vec2 c,int kind){ return kind==3&&mod(c.x,3.0)==1.0&&(gb<=0.0||!blind(c.x)&&hash11(cQ*91.0)<.6); }
// what a box is: 1 stone or plaster, 2 shutter, 3 air conditioner, 4 concrete, 5 pipe, 6 plinth, 7 timber, 8 trough, 9 steel bars, 10 leaves and flowers, 11 lamp, 12 letter boxes, 13 steel sheet
void boxes(vec2 c,int kind){
#if PART==1
 none(); front(c); }
#else
 none(); int L=int(lk); vec2 o=vec2(c.x*cS.x,kind==3?-cS.y:c.y*cS.y); float x1=o.x+cS.x; if(c.x<0.0||x1>nW+.01||kind==0&&(c.y<0.0||c.y>=nF)) return;
 float h=hash12(c+cQ*17.0),g=fract(h*7.3);
 if(bM==1&&nr&&nW>4.0){ float m=qa<.5?.17:nW-.17; BOX(10,vec4(m-.05,-99.0,m+.05,999.0),.12,0.0) }
 if((bd==1.0&&L!=13)||L==4&&qa<.5){ if(kind==3||c.y==0.0) BOX(9,vec4(o.x,0.0,x1,.17),.075,1.0) }
 else if(nr&&(L==1||L>9&&L<13)&&qb>.45&&kind==0) BOX(9,vec4(o.x,o.y,x1,o.y+.11),.035,4.0)
 if(kind==3){ if(!nr) return; vec2 p=PLIN[L]; float y=.16-cG+p.x;
  if(isDoor(c,kind)){ vec4 d=doorway()+o.xyxy; float j=uCity==0?0.0:uCity==3?.20:.16,t=uCity==2?.035:.07;
   BOX(2,vec4(o.x,-cG-1.0,d.x-j,y),p.y,6.0) BOX(3,vec4(d.z+j,-cG-1.0,x1,y),p.y,6.0)
   if(j>0.0){ if(by(vec4(d.x-j-.07,-cG,d.z+j+.07,d.w+.28),.105)){ put(4,vec4(d.x-j,-cG,d.x,d.w),t,1.0); put(5,vec4(d.z,-cG,d.z+j,d.w),t,1.0); put(1,vec4(d.x-j,d.w,d.z+j,d.w+.20),t,1.0); put(6,vec4(d.x-j-.07,d.w+.20,d.z+j+.07,d.w+.28),.105,1.0); } }
   else { BOX(6,vec4(d.x-.25,d.w+.06,d.z+.25,d.w+.14),rE-.01,4.0) if(d.x-o.x>.74) BOX(4,vec4(d.x-.72,1.05-cG,d.x-.14,1.75-cG),.13,12.0) }
   BOX(8,vec4(d.x-j-.10,-cG-1.0,d.z+j+.10,d.y),rE,1.0)
   bool sd=d.z+j+.33<x1; vec2 m=sd?vec2(d.z+j+.23,2.15-cG):vec2((d.x+d.z)*.5,d.w+(j>0.0?.42:.30)); if(g<(uCity==1?.35:.8)&&(sd||m.y<-.16)){ b7=vec4(m-vec2(.065,.13),m+vec2(.065,.13)); h7=vec2(.105,11.0); if(by(b7,.105)) put(7,b7,.105,11.0); }
   return; }
  BOX(8,vec4(o.x,-cG-1.0,x1,y),p.y,6.0) }
 if(blind(c.x)) return; vec4 w=win(c.x)+o.xyxy; float hw=(w.z-w.x)*.5; vec3 s=SILL[L]; vec2 f=BAND[L]; vec4 u=HOOD[L];
 if(nr){ float e=max(max(s.x,f.x),max(u.x,.14)); if(by(vec4(w.x-e,w.y-s.y,w.z+e,w.w+max(max(f.x,u.y+u.z),.21)),.105)){ put(0,vec4(w.x-s.x,w.y-s.y,w.z+s.x,w.y),s.z,1.0);
  if(L==3&&qa<.6&&cA<.5) put(1,vec4(w.x-.14,w.w,w.z+.14,w.w+.21),.018,1.0);
  if(f.x>0.0){ float t=cA>.5?w.w-hw:w.w; put(4,vec4(w.x-f.x,w.y,w.x,t),f.y,1.0); put(5,vec4(w.z,w.y,w.z+f.x,t),f.y,1.0); if(cA<.5) put(1,vec4(w.x-f.x,w.w,w.z+f.x,w.w+f.x),f.y,1.0); }
  if(u.w>0.0&&cA<.5) put(6,vec4(w.x-u.x,w.w+u.y,w.z+u.x,w.w+u.y+u.z),u.w,1.0); } }
 if(HAS(3)&&bd==3.0){ float k=hw*.98; if(h<.14&&cA<.5){ if(by(w,.04)){ put(2,vec4(w.x,w.y,w.x+hw-.006,w.w),.04,2.0); put(3,vec4(w.x+hw+.006,w.y,w.z,w.w),.04,2.0); } }
  else { if(by(vec4(w.x-k-.03,w.y-.01,w.z+.03+k,w.w+.01),.05)){ put(2,vec4(w.x-k-.03,w.y-.01,w.x-.03,w.w+.01),.05,2.0); put(3,vec4(w.z+.03,w.y-.01,w.z+.03+k,w.w+.01),.05,2.0); }
   if(g>.52&&kind==0){ b7=vec4(w.x-.04,w.y-s.y-.20,w.z+.04,w.y-s.y); h7=vec2(.19,8.0); if(by(b7,.19)) put(7,b7,.19,8.0); } } }
 if(HAS(4)&&bd>3.5&&kind==0){ float q=rE-.012,k=fract(h*13.7); bool cage=L==1&&qb<.55&&k<.34&&q>.2,wash=q>.26&&c.y>.5&&!cage&&fract(h*3.9)<(uCity==0?.22:.16);
  if(wash){ hW=vec4(max(w.x-.34,o.x+.03),w.y-.92,min(w.z+.34,x1-.03),w.y-.13); if(bM==1) BOX(11,hW+vec4(.06,.40,-.06,0),.26,0.0) }
  if(cage){ b4=vec4(w.x-.07,w.y-.12,w.z+.07,w.y-.07); h4=vec2(.27,13.0); b5=vec4(w.x-.11,w.w+.05,w.z+.11,w.w+.085); if(by(b4,.27)) put(4,b4,.27,13.0); if(by(b5,.30)) put(5,b5,.30,13.0); }
  else if(qb>(uCity==3?.35:.62)) BOX(6,vec4(w.x-.16,w.w+.07,w.z+.16,w.w+.15),q,4.0)
  if(!cage&&!wash&&fract(h*5.7)<(uCity==3?.24:.60)){ vec2 z=vec2(.40,.27),m=w.y-o.y<.66?vec2(min(w.z+.07,x1-.41),w.w+.24):vec2(h<.5?w.x+.42:w.z-.42,w.y-.43); b7=vec4(m-z,m+z); h7=vec2(min(.29,q),3.0); if(by(b7,h7.x)) put(7,b7,h7.x,3.0); } }
}
#endif
// how much sun (x) and sky (y) reaches F, z above the face. j: how far the sunlight moves along the wall for every metre
vec2 among(vec2 F,float z,vec2 j,bool lit){ if(bK<0) return vec2(1); bM=1; rP=F; rZ=z; rS=j; rI=1.0/(j+vec2(1e-5)); rL=lit; rQ=length(j)/.02; rO=vec2(0,1); boxes(bC,bK); return vec2(1.0-rO.x,rO.y); }
// posts, rails and braces of a timber frame: more than 0 is wood
float timber(vec2 P){ vec2 c=floor(P/cS),f=P-c*cS; vec4 w=win(c.x); float e=min(f.x,cS.x-f.x),d=min(e,min(f.y,cS.y-f.y)),up=mod(c.x+c.y,2.0)*2.0-1.0; bool mid=f.x>w.x-.14&&f.x<w.z+.14&&!blind(c.x);
 d=min(d,mid?min(abs(f.y-w.y+.09),abs(f.y-w.w-.09)):abs(f.y-cS.y*.5-(f.x-cS.x*.5)*up*cS.y/cS.x)*.72); return .085-min(d,max(abs(abs(f.x-cS.x*.5)-(w.z-w.x)*.5-.09),0.0)); }
// thin bars, x: upright every .115 m, y: level every .37 m; w: what a pixel covers
float bars(vec2 q,float w){ vec2 a=abs(fract(q/vec2(.115,.37))-.5)*vec2(.115,.37),r=vec2(.0065,.010),k=sat((r-a)/w+.5)*min(vec2(1),2.0*r/w); return max(k.x,k.y); }
// from the wall that was built to where the ray ends: P moves along, hT is the way it went, hI what it met (0: the face of the wall)
void stand(inout vec2 P,vec2 sl,int kind,float px){ vec2 lim=.95*cS/rE,s=clamp(sl*rl,-lim,lim),is=1.0/(s+vec2(1e-5)),F=P-s*rE; hT=rE+1e-4; hI=0.0; hN=vec3(0,0,1); bool here=kind==1||(kind==0||kind==3)&&ign(gl_FragCoord.xy)>smoothstep(.20,.42,px); /* the parts of a shop front stay, however far away it is */ nr=kind==1||ign(gl_FragCoord.xy+vec2(31.0,7.0))>smoothstep(.07,.13,px);
#if PART==1
 cX=P.x;
#endif
 #define CELL(q) vec2(floor((q).x/cS.x),kind==1?0.0:kind==3?max(floor((q).y/cS.y),-1.0):floor((q).y/cS.y))
 #define KC(c) (kind==3&&(c).y>-.5?0:kind)
 vec2 c1=CELL(F); bK=-1; if(!here) none(); else { bM=0; rP=P; rS=s; rI=is; rB=vec4(min(P,F),max(P,F)); qa=hash11(cQ*71.0); qb=hash11(cQ*37.0+3.0);
#ifndef LEAN
  vec2 c0=CELL(P); if(c0!=c1&&px<.06) boxes(c0,KC(c0));
#endif
  boxes(c1,KC(c1)); float pc=qa<.5?.17:nW-.17;
  if(nW>4.0&&nr&&rB.x<pc+.25&&rB.z>pc-.25){ /* rain pipes near the end of the house, with a collar every two metres */ float r=uCity==0?.042:.048,cx=pc; for(int i=0;i<2;i++){ float x0=P.x-cx-(i==1?(uCity!=0||qa<.3?1e3:qa<.5?.13:-.13):0.0),R=mod(P.y-s.y*(rE-.06)+1.7,2.1)<.075?r*1.28:r,tc=rE-r-.028,b=s.x*x0+tc,q=s.x*s.x+1.0,d=b*b-q*(x0*x0+tc*tc-R*R);
    if(d>0.0){ float t=(b-sqrt(d))/q; if(t>0.0&&t<hT){ hT=t; hI=5.0; hN=vec3((x0-s.x*t)/R,0,(tc-t)/R); hR=vec4(P.x-x0-R,-99.0,P.x-x0+R,R>r?1.0:0.0); } } } }
#if PART==0
  if(HAS(2)&&bd==2.0&&KC(c1)==0&&hT>rE-.03){ float t=rE-.028; if((P-s*t).y>0.0&&timber(P-s*t)>0.0){ hT=t; hI=7.0; hN=vec3(0,0,1); } else if(timber(F)>0.0){ hT=rE; hI=7.0; hN=vec3(sign(s.x)*.9,0,.4); } }
  if(ARCHED&&cA>.5&&KC(c1)==0&&BAND[int(lk)].x>0.0&&hT>rE-BAND[int(lk)].y){ vec4 w=win(c1.x)+c1.xyxy*cS.xyxy; float R=(w.z-w.x)*.5,W=R+BAND[int(lk)].x,t=rE-BAND[int(lk)].y; vec2 m=vec2(w.x+R,w.w-R),q=P-s*t-m,g=F-m; float l=length(q),k=length(g); if(w.w>w.y&&c1.x>=0.0&&F.x<nW&&c1.y<nF){ if(q.y>0.0&&l>R&&l<W){ hT=t; hI=14.0; hN=vec3(0,0,1); hR=vec4(m,R,W); } else if(g.y>0.0&&k>R&&k<W){ hT=rE-.001; hI=14.0; hN=vec3(g/k*(k<(R+W)*.5?-1.0:1.0),0); hR=vec4(m,R,W); } } }
  if(HAS(3)||HAS(4)){ float id=h4.y==13.0?13.0:h7.y;
   if(id==13.0){ /* a cage of steel bars, with a tray for flower pots */ vec4 r=vec4(b4.xw,b5.z-.04,b5.y); float t=rE-.265,z=ign(gl_FragCoord.yx+17.0); vec2 q=P-s*t; if(t<hT&&q.x>r.x&&q.x<r.z&&q.y>r.y&&q.y<r.w&&bars(q-r.xy,max(px,.002))>z){ hT=t; hI=9.0; hN=vec3(0,0,1); }
    float xs=s.x>0.0?r.z:r.x; t=(P.x-xs)*is.x; q=P-s*t; if(t>rE-.265&&t<hT&&q.y>r.y&&q.y<r.w&&bars(vec2(t-rE,q.y-r.y),max(px,.002))>z){ hT=t; hI=9.0; hN=vec3(sign(s.x),0,0); } }
   if(id==8.0||id==13.0){ /* leaves and flowers in the trough or on the tray, two layers of them */ vec4 r=id==8.0?b7:b4; for(int j=0;j<2;j++){ float t=rE-(j==0?.20:.11); vec2 q=P-s*t,k=(q-vec2((r.x+r.z)*.5,r.w+(id==8.0?.02:.10)))/vec2((r.z-r.x)*.5,.19); if(t<hT&&abs(k.x)<1.4&&k.y>-1.0&&k.y<2.0){ vec3 z=textureLod(tNoise,q*1.7+float(j)*.37+r.xy*.21,0.0).rgb; if(id==13.0) k.x=abs(k.x+.35*sign(z.b-.5))*2.4;
     if(abs(k.x)<1.0&&z.g*.75+z.r*.5>.50+.42*k.y*k.y*step(0.0,k.y)+.12*k.y){ hT=t; hI=10.0; hN=normalize(vec3((z.xy-.5)*2.2,.7)); hR=vec4(q,z.b,id); } } } } }
  if(HAS(4)&&hW.x<9e3){ /* washing on a pole in front of the window: shirts, trousers, towels, moved a little by the wind */ float t=rE-.26; vec2 q=P-s*t; if(t<hT&&q.x>hW.x&&q.x<hW.z&&q.y>hW.y&&q.y<hW.w+.02){ float x=(q.x-hW.x)/.37,c=floor(x),y=hW.w-q.y; vec3 z=hash32(vec2(c+hW.x*1.7,hW.y*3.1)); vec2 k=vec2((fract(x)-.5)*.37+.045*y*sin(uTime*1.5+c*1.9+hW.x*5.0),y-.02); float a=abs(k.x),d=k.y<0.0?1.0:z.x<.36?(k.y<.15?a-.165+.35*max(k.y-.08,0.0):max(a-.105,k.y-.47)):z.x<.62?max(max(a-.10-.02*k.y,k.y-.66),k.y<.2?-1.0:.014+.02*k.y-a):z.x<.86?max(a-.15,k.y-.30-.3*z.y):1.0;
    if(abs(y)<.013||d<0.0){ hT=t; hI=24.0; hN=vec3(0,0,1); hR=vec4(k,z.y*.99+floor(z.z*8.0),abs(y)<.013?1.0:0.0); } } }
#endif
  }
 if(hI<.5) hT=rE; P-=s*hT; if(here){ bC=CELL(P); bK=KC(bC); } }
// colour and shape of what was met. q: on the wall, yg: above the ground
void thing(vec2 q,float yg,vec2 dx,vec2 dy,float px,vec4 mid,vec3 tt,vec3 ac,inout Surf s){ if(hI!=5.0){ vec2 k=abs(hN.x)>.5?vec2(gS.x,1.0):abs(hN.y)>.5?vec2(1.0,gS.y):vec2(1.0); dx*=k; dy*=k; } vec2 a=q-hR.xy,b=hR.zw-q,e=min(a,b),S=hR.zw-hR.xy,uv=abs(hN.x)>.5&&hI!=5.0?vec2(q.x+hT,q.y):abs(hN.y)>.5?vec2(q.x,q.y+hT):q; float fine=1.0-smoothstep(.006,.03,px),r1=hash12(floor(hR.xy*7.0)+cQ);
 vec4 nz=texture(tNoise,uv*.9+r1);
 if(hI==14.0){ /* stones of an arch */ vec2 d=q-hR.xy; float R=(hR.z+hR.w)*.5,g=atan(d.x,d.y)*R/.26,j=abs(fract(g)-.5)*.26; layer(4.0,vec2(g*.26,length(d))/1.9+r1,dx/1.9,dy/1.9,.6,s,tt*(.80+.36*hash12(vec2(floor(g),r1*9.0)))); s.alb*=mix(1.0,.5,smoothstep(.012,.004,.13-j)*fine)*(.75+.5*nz.r); return; }
 if(hI==24.0){ /* washing, or the bamboo it hangs on */ float v=fract(hR.z),u=floor(hR.z)/8.0; vec3 c=.5+.5*cos(6.283*(v*2.7+vec3(0,.33,.67))); c=u<.36?vec3(.70,.70,.67):mix(c*.62,vec3(luma(c))*.7,.35); if(u>.7) c=mix(c,vec3(.66,.65,.60),mix(.5,step(.5,fract(hR.y/.07)),fine)); s.rough=.9; if(hR.w>.5){ s.alb=uCity==0?vec3(.46,.34,.16):vec3(.42,.43,.43); s.rough=.5; return; } s.alb=c*(.72+.5*nz.r)*(1.0-.25*smoothstep(.1,.0,hR.y)); s.N=normalize(s.N+T*sin(hR.x*55.0+v*20.0+hR.y*6.0)*.30*fine); s.trans=.3; return; }
 if(hN.z>.5&&hI!=5.0&&(hI<8.5||hI>14.5)){ /* no edge is sharp */ vec2 t=(1.0-smoothstep(vec2(0),vec2(.013),e))*fine; s.N=normalize(s.N+T*(a.x<b.x?-1.0:1.0)*t.x*.8+vec3(0,a.y<b.y?-1.0:1.0,0)*t.y*.8); }
#if PART==1
 if(hI>14.5){ fit(q,a,b,uv,dx,dy,fine,r1,nz,mid,s); return; }
#endif
 if(hI==1.0||hI==4.0){ layer(4.0,uv/1.9+r1*3.7,dx/1.9,dy/1.9,.6,s,hI==1.0?tt*(.86+.30*r1):vec3(.66,.64,.59)*(.8+.3*r1)); float st=smoothstep(.45,.75,texture(tNoise,vec2(uv.x*1.3+r1,uv.y*.12)).b); s.alb*=1.0-.36*st*step(abs(hN.y),.5); if(hN.y>.5) s.alb*=.62+.3*nz.r; if(uCity<2){ float ms=smoothstep(.56,.74,nz.g*.7+mid.r*.4+hN.y*.12); s.alb=mix(s.alb,vec3(.075,.085,.040),ms*.55); }
#if PART==1
  if(S.y>1.5&&S.x<1.2){ /* piers are built of blocks */ float g=a.y/.43,j=min(fract(g),1.0-fract(g))*.43; s.alb*=(.85+.3*hash12(vec2(floor(g),r1*71.0)))*mix(1.0,.5,smoothstep(.009,.003,j)*fine); s.N.y+=(fract(g)<.5?-1.0:1.0)*smoothstep(.014,.004,j)*.5*fine; }
#endif
  }
 else if(hI==2.0){ float w=S.x,k=hash11(cQ*23.0+1.7); vec3 c=ac*(.62+.55*mid.r)*(.86+.2*r1); c=mix(c,vec3(luma(c))*1.25+.02,.30*smoothstep(.35,.8,nz.b)); float n=0.0;
  if(k<.55||uCity!=2){ float md=abs(a.y-S.y*.45)-.035,fr=min(min(e.x-.055,e.y-.07),md),y=a.y/.05,l=fract(y); if(fr>0.0){ float f=1.0-smoothstep(.012,.035,px); c*=mix(.80,.42+.62*smoothstep(0.0,.45,l),f); n=.85*f; } else if(fr>-.008) c*=mix(1.0,.55,fine); s.N=normalize(s.N+vec3(0,n,0)); }
  else { /* boards on two rails, a heart cut out of them */ float bw=w/3.0,j=abs(fract(a.x/bw)-.5)*bw; c*=mix(1.0,.45,(1.0-smoothstep(.0,.006,bw*.5-j))*fine)*(.9+.2*hash11(floor(a.x/bw)+r1*9.0)); float ra=min(abs(a.y-S.y*.16),abs(a.y-S.y*.84))-.045; if(ra<0.0) c*=1.12; else if(ra<.014) c*=mix(1.0,.6,fine); vec2 p=(a-vec2(w*.5,S.y*.66))/.055; float t=p.x*p.x+p.y*p.y-1.0; if(t*t*t-p.x*p.x*p.y*p.y*p.y<0.0) c=vec3(.012); }
  float hg=min(abs(a.y-.14),abs(b.y-.14)); if(hg<.018&&(hR.x>cS.x*floor(q.x/cS.x)+cS.x*.5?a.x:b.x)<.16) c=vec3(.03); s.alb=c; s.rough=.55+.2*nz.r; s.spec=.04; }
 else if(hI==3.0){ vec3 k=mix(vec3(.60,.585,.54),vec3(.47,.44,.36),r1)*(.72+.45*mid.r); if(hN.z>.5){ vec2 p=a-vec2(S.x*.60,S.y*.5); float r=length(p),in1=smoothstep(.215,.205,r); float g=mix(.45,smoothstep(.25,.55,abs(fract(r/.017)-.5)*2.0),fine); k*=mix(1.0,.16+.55*g,in1); k*=1.0-.7*in1*step(r,.045)*0.0; if(r<.035) k=vec3(.4)*mid.g; k*=mix(1.0,.55,step(abs(r-.225),.006)*fine); if(a.x<.13&&a.y>.05&&b.y>.05) k*=mix(.8,.55+.5*step(.4,fract(a.y/.022)),fine); if(b.y<.07&&a.x<.16) k=mix(k,vec3(.10,.16,.32),.6*step(.02,b.y)*step(.03,a.x)); }
  else if(abs(hN.x)>.5) k*=mix(.75,.45+.6*step(.45,fract(q.y/.026)),fine); else k*=hN.y>0.0?.72:.30; k=mix(k,vec3(.22,.105,.045),smoothstep(.60,.78,nz.g*.8+nz.r*.35)*.75*smoothstep(.12,.0,e.y-.04)); s.alb=k; s.rough=.48; }
 else if(hI==5.0){ vec3 c=uCity==0?mix(vec3(.42,.42,.40),vec3(.30,.24,.18),r1):uCity==1?vec3(.032,.033,.035):uCity==2?vec3(.23,.135,.085):mix(vec3(.36,.36,.35),vec3(.34,.15,.08),step(.6,r1)); vec4 z=texture(tNoise,vec2(q.x*2.0,q.y*.35)+r1); c*=.68+.7*z.r; c=mix(c,uCity==2?vec3(.15,.26,.20):vec3(.20,.085,.035),smoothstep(.56,.74,z.g)*(uCity==1?.35:.6)); s.alb=c*(hR.w>.5?1.25:1.0); s.metal=uCity==2?.55:uCity==1?.2:0.0; s.rough=.42+.25*z.b; }
 else if(hI==6.0){ float y=S.y>1.5?yg-.16:a.y; vec3 pc=uCity==0?vec3(.52,.50,.47):uCity==1?vec3(.36,.35,.36):uCity==2?vec3(.62,.59,.53):tt*vec3(.86,.72,.60); bool blk=uCity==1||uCity==2||lk==9.0; if(uCity==0){ layer(20.0,uv/1.6+r1,dx/1.6,dy/1.6,.4,s,vec3(1)*(.75+.3*r1)); }
  else layer(uCity==1?20.0:4.0,uv/2.1+cQ,dx/2.1,dy/2.1,.9,s,pc); if(blk){ vec2 g=vec2(.74,max(.24,(PLIN[int(lk)].x)*.5)),z=vec2(q.x+cQ*3.0,yg-.16)/g; z.x+=.5*mod(floor(z.y),2.0); vec2 f=min(fract(z),1.0-fract(z))*g; s.alb*=(.82+.34*hash12(floor(z)+cQ*9.0))*mix(1.0,mix(.45,1.0,smoothstep(.003,.012,min(f.x,f.y))),fine); }
  float wt=smoothstep(.42,.0,yg-.16+.3*(nz.r-.5)); s.alb*=1.0-.42*wt; if(uCity!=3) s.alb=mix(s.alb,vec3(.055,.068,.026)*(.6+.8*nz.g),smoothstep(.52,.72,nz.b*.6+mid.g*.4+wt*.18)*.65); else s.alb=mix(s.alb,vec3(.42,.27,.16),wt*.45); if(hN.y>.5) s.alb*=.75; }
 else if(hI==7.0){ vec2 c=floor(q/cS),f=q-c*cS; float e2=min(f.x,cS.x-f.x),ey=min(f.y,cS.y-f.y); bool up=e2<ey||abs(abs(f.x-cS.x*.5)-(win(c.x).z-win(c.x).x)*.5-.09)<.09&&ey>.09; vec2 w=up?q:q.yx; layer(14.0,w*vec2(.62,.55)+c*.31,(up?dx:dx.yx)*.6,(up?dy:dy.yx)*.6,.8,s,vec3(.40,.25,.16)); s.alb*=.6+.7*nz.r; s.rough=.82; }
 else if(hI==8.0){ layer(14.0,uv*vec2(1.0,1.6),dx,dy*1.6,.6,s,uCity==2?vec3(.44,.27,.17):vec3(.62,.28,.16)); s.alb*=.7+.4*nz.g; s.rough=.8; }
 else if(hI==9.0){ s.alb=mix(vec3(.46,.47,.47),vec3(.24,.12,.06),smoothstep(.5,.7,nz.g)); s.metal=.6; s.rough=.38; }
 else if(hI==10.0){ float k=hR.z,m=hash12(floor(hR.xy*23.0)),t=hash11(cQ*61.0+floor(hR.x/cS.x)); vec3 f=t<.55?vec3(.60,.022,.018):t<.75?vec3(.62,.10,.26):t<.9?vec3(.66,.60,.52):vec3(.42,.08,.44); s.alb=m<(hR.w>9.0?.12:.46)?f*(.55+.7*k):mix(vec3(.045,.105,.022),vec3(.10,.17,.045),m)*(.5+.9*k); s.rough=.6; s.trans=.25; }
 else if(hI==11.0){ vec3 lc=mix(vec3(1.0,.62,.30),vec3(1.0,.86,.62),r1); bool gl=min(e.x,e.y)>.016&&a.y>.03&&b.y>.05; s.alb=gl?vec3(.55,.50,.42):vec3(.035); s.rough=gl?.25:.45; if(gl) s.emi=lc*uLit*uPow*7.0; }
 else if(hI==12.0){ vec2 g=S/vec2(3.0,4.0),z=floor(a/g),f=a-z*g,m=min(f,g-f); float h=hash12(z+r1*31.0); s.alb=mix(vec3(.42,.43,.42),vec3(.20,.30,.24),step(.8,h))*(.75+.4*nz.r); if(hN.z>.5){ s.alb*=mix(1.0,smoothstep(.0,.007,min(m.x,m.y)),fine); if(abs(f.y-g.y*.72)<.008&&m.x>.03) s.alb*=.25; if(length(f-vec2(g.x*.5,g.y*.34))<.009) s.alb=vec3(.12); if(h<.22&&f.y>g.y*.70&&f.y<g.y*.95&&m.x>.035) s.alb=vec3(.72,.70,.64); } s.rough=.42; s.metal=.3; }
 else { s.alb=mix(vec3(.44,.45,.44),vec3(.22,.11,.055),smoothstep(.48,.72,nz.g*.8+nz.b*.3)); s.rough=.5; s.metal=.35; if(hN.y<-.5) s.alb*=.5; } }
// digits, three by five points, softened: which one, u: from its lower left corner, in points
const int DG[10]=int[10](31599,11415,29671,29647,23497,31183,31215,29257,31727,31695);
float dot35(int d,ivec2 c){ return c.x<0||c.x>2||c.y<0||c.y>4?0.0:float(DG[d]>>(14-((4-c.y)*3+c.x))&1); }
float digit(int d,vec2 u){ u-=.5; ivec2 i=ivec2(floor(u)); vec2 f=smoothstep(.1,.9,fract(u)); return smoothstep(.36,.62,mix(mix(dot35(d,i),dot35(d,i+ivec2(1,0)),f.x),mix(dot35(d,i+ivec2(0,1)),dot35(d,i+ivec2(1,1)),f.x),f.y)); }
float thread(float d,float r,float w){ return sat((r-abs(d))/w+.5)*min(1.0,2.0*r/w); }
// small things on the face of a wall: cables from house to house, its number, a bell, bills pasted over each other, air bricks, iron anchors
void marks(vec2 q,float yg,float px,int kind,vec4 mid,inout Surf s){ vec2 c=floor(q/cS),f=q-c*cS; float w=max(px,.0015),h=hash12(c+cQ*29.0),fine=1.0-smoothstep(.006,.03,px); if(kind==3) c.y=-1.0;
 if((uCity==0||uCity==3)&&kind==0&&nW>4.0&&c.y<(uCity==3?3.0:2.0)&&hash12(vec2(c.y,cQ*43.0))<.72){ float g=q.x/1.35+cQ*3.0,u=fract(g)*2.0-1.0; for(int i=0;i<3;i++){ float r=i==1?.013:.007,d=f.y-cS.y+.15+float(i)*.034+(.010+.030*hash12(vec2(floor(g)+float(i)*7.0,cQ*9.0)))*(1.0-u*u),k=thread(d,r,w); s.alb*=1.0-.35*smoothstep(.026,.0,abs(d+.020)); s.alb=mix(s.alb,vec3(i==1?.085:.016),k); s.rough=mix(s.rough,.5,k); }
  if(h<.55&&f.y<cS.y-.16){ float d=f.x-.09-.05*h; s.alb*=1.0-.3*smoothstep(.02,.0,abs(d-.013)); s.alb=mix(s.alb,vec3(.018),thread(d,.006,w)); } if(abs(abs(u)-1.0)<.022&&abs(f.y-cS.y+.19)<.06) s.alb=mix(s.alb,vec3(.30,.29,.27),fine); }
 if(kind==3&&isDoor(c,kind)){ vec4 d=doorway(); float j=uCity==0?0.0:uCity==3?.20:.16; vec2 o=vec2(f.x-d.x+j+.24,yg-1.86),b=vec2(.095,.068); if(d.x-j-.40>0.0&&lk!=4.0){ int n=1+int(mod(floor(cQ*977.0)+c.x*.6667,98.0)); vec2 e=b-abs(o); float in1=sat(min(e.x,e.y)/w+.5); vec3 pl=uCity==1?vec3(.018):uCity==3?vec3(.62,.60,.54):vec3(.022,.055,.20),ink=uCity==1?vec3(.60,.45,.18):uCity==3?vec3(.05,.03,.025):vec3(.72,.72,.69); s.alb*=1.0-.4*smoothstep(.02,.0,max(abs(o.x)-b.x,abs(o.y+.012)-b.y))*(1.0-in1); vec2 u=(o+vec2(n>9?.066:.030,.048))/.0195; float t=n>9?max(digit(n/10,u),digit(n%10,u-vec2(3.8,0))):digit(n,u); if(min(e.x,e.y)<.009&&min(e.x,e.y)>.004) t=1.0; s.alb=mix(s.alb,mix(pl,ink,t*mix(1.0,fine,.6)),in1); s.rough=mix(s.rough,.25,in1); s.N=normalize(mix(s.N,N,in1)); }
  vec2 r=vec2(f.x-d.z-j-.12,yg-1.36); if(abs(r.x)<.040&&abs(r.y)<.075&&d.z+j+.18<cS.x){ float k=length(vec2(r.x,mod(r.y+.075,.05)-.025)); s.alb=mix(vec3(.42,.40,.36),k<.012?vec3(.75,.72,.65):vec3(.42,.40,.36)*(k<.015?.4:1.0),fine); s.metal=.6; s.rough=.35; } }
 else if(kind==3&&(uCity==0||uCity==3)&&yg>.75&&yg<2.1){ /* bills, new ones over old ones */ for(int i=0;i<2;i++){ vec2 g=vec2(.58,.80)*(i==0?1.0:.72),z=vec2(q.x+float(i)*.31+cQ*5.0,yg-.14-float(i)*.2)/g,k=floor(z),p=(fract(z)-.5)*g; vec3 r=hash32(k+cQ*31.0+float(i)*9.0); vec2 b=g*(.36+.08*r.z); float t=(r.y-.5)*.09; p=mat2(cos(t),sin(t),-sin(t),cos(t))*p; vec2 e=b-abs(p); float ed=min(e.x,e.y)-.05*smoothstep(.45,.75,texture(tNoise,p*1.9+r.xy).g);
   if(r.x<.20&&ed>0.0){ vec3 a=.5+.5*cos(6.283*(r.y*3.7+vec3(0,.33,.67))),pp=mix(vec3(.55,.53,.47),a*.5,step(.45,r.z)); float ln=step(.5,fract(p.y/.045))*step(abs(p.x),b.x*(.35+.6*hash12(vec2(floor(p.y/.045),r.y*77.0))))*step(p.y,b.y*.1); pp=mix(pp,p.y>b.y*.2&&abs(p.x)<b.x*.8&&p.y<b.y*.85?mix(a.zxy*.45,a*.6,smoothstep(.45,.55,texture(tNoise,p*1.3+r.yz).r)):vec3(.06),p.y>b.y*.1?.85:ln*fine*.8); s.alb=mix(pp,vec3(luma(pp))*.9+.08,.35)*(.7+.45*mid.r); s.rough=.8; s.N=normalize(mix(s.N,N,.6)); } } }
 if(uCity==1||uCity==2){ if(kind==3&&!isDoor(c,kind)){ vec2 o=abs(vec2(f.x-cS.x*.5,yg-.36))-vec2(.115,.07); if(max(o.x,o.y)<0.0){ vec2 g=fract(vec2(f.x-cS.x*.5,yg-.36)/vec2(.046,.047)+.5)-.5; s.alb=mix(uCity==1?vec3(.21,.075,.040):vec3(.10),vec3(.006),step(max(abs(g.x),abs(g.y)),.26)*mix(.5,1.0,fine)); } }
  if(uCity==1&&(lk==3.0||lk==4.0)&&kind==0&&hash11(cQ*83.0)<.45){ /* plates that hold the beams */ vec2 g=vec2(q.x-round(q.x/(3.0*cS.x))*3.0*cS.x,q.y-max(round(q.y/cS.y),1.0)*cS.y+.05); float l=length(g),k=sat((.155-l)/w+.5),t=atan(g.y,g.x); s.alb*=1.0-.45*smoothstep(.20,.13,length(g+vec2(.0,.03)))*(1.0-k); if(k>0.0){ float rib=smoothstep(.16,.10,abs(fract(t*.9549+.5)-.5)*l*2.0/.1),nut=step(l,.035); s.alb=mix(s.alb,mix(vec3(.022),vec3(.13,.058,.03),smoothstep(.5,.75,mid.g))*(1.0+.8*max(rib,nut)),k); s.metal=.4*k; s.rough=mix(s.rough,.5,k); s.N=normalize(s.N+(T*g.x+vec3(0,g.y,0))/max(l,.01)*smoothstep(.12,.155,l)*k); } } } }
// what the years do to the face of a wall. lay: what it is built of, w: a pixel
void aged(vec2 q,float yg,vec2 dx,vec2 dy,float px,float lay,vec4 mid,vec4 mac,vec3 wt,vec3 tt,int kind,inout Surf s){ float near=1.0-smoothstep(.03,.10,px); vec4 n=texture(tNoise,q*.33+cQ*5.0),m=texture(tNoise,q*.07+cQ*11.0);
 if(kind==0&&!blind(floor(q.x/cS.x))){ /* what runs down below the ends of the sills, and the water of the air conditioners */ vec2 c=floor(q/cS),f=q-c*cS; vec4 w=win(c.x); float y=w.y-SILL[int(lk)].y-f.y,h=hash12(c+cQ*13.0),e=min(abs(f.x-w.x+.02),abs(f.x-w.z-.02)),z=texture(tNoise,vec2(q.x*3.1,q.y*.16)+cQ).r; if(y>0.0&&h>.3) s.alb*=1.0-(uCity==0?.55:uCity==1?.50:uCity==3?.45:.28)*smoothstep(.13,.0,e+.12*(z-.5))*exp(-y*(1.0+1.6*h))*(.35+.65*z);
  if(h7.y==3.0&&q.y<b7.y){ float x=q.x-mix(b7.x,b7.z,.25+.5*h); s.alb*=mix(vec3(1),vec3(.40,.40,.31),.85*smoothstep(.10,.01,abs(x)+.07*(z-.5))*exp((q.y-b7.y)*.9)); } }
 if(lay==6.0||lay==4.0){ /* plaster: mended places, fine cracks, holes that show the bricks */ float a=hash11(cQ*7.7),en=nW>1.0?smoothstep(.05,.55,min(q.x,nW-q.x)):1.0/* no patch is cut off where the next house begins */,pa=smoothstep(.585,.60,m.g+.10*(n.r-.5))*en; s.alb*=mix(1.0,a<.5?1.13:.84,pa*.75); s.alb*=1.0-.30*near*smoothstep(.0,.02,.02-abs(m.g+.10*(n.r-.5)-.592))*.8;
  float h=m.b*.66+n.g*.26+n.b*.12+.16*smoothstep(2.4,.2,yg)-(uCity==2?.12:uCity==0?.03:0.0)-.2*(1.0-en),o=smoothstep(.775,.783,h),rim=smoothstep(.745,.775,h)*(1.0-o); { float D=dx.x*dy.y-dx.y*dy.x,hx=dFdx(h),hy=dFdy(h); vec2 k=vec2(hx*dy.y-hy*dx.y,hy*dx.x-hx*dy.x)*sign(D); float l=length(k); if(l>1e-9) s.N=normalize(s.N+(T*k.x+vec3(0,k.y,0))/l*smoothstep(.013,.0,abs(h-.776))*near*1.1); } if(o>0.0&&near>0.0){ vec3 k=textureGrad(tCol,vec3(q/2.1,uCity==2?7.0:uCity==3?21.0:0.0),dx/2.1,dy/2.1).rgb; s.alb=mix(s.alb,k*.85,o*near); s.rough=mix(s.rough,.92,o*near); } s.alb*=1.0+.10*rim*near-.5*smoothstep(.006,.0,abs(h-.784))*near;
  float cr=textureGrad(tCol,vec3(q/5.3+cQ*3.0,ROOM+4.0),dx/5.3,dy/5.3).r; s.alb*=1.0-.42*cr*near*smoothstep(.45,.62,m.r); }
 else if(lay<2.5||lay>20.5&&lay<21.5){ /* brick: soot high up, salt that comes out low down, a few repairs */ s.alb*=mix(1.0,.66+.3*n.r,smoothstep(.50,.66,m.g)*(uCity==1?1.0:.6)); s.alb=mix(s.alb,vec3(.42,.39,.35)*(.6+.5*n.g),smoothstep(.62,.78,m.b*.6+n.b*.4)*smoothstep(3.0,.4,yg)*.5*near); }
 if(kind==3){ if(uCity==3&&hash11(cQ*3.3+.7)<.5){ float t=1.24,l=smoothstep(.006,-.006,yg-t-.012*(n.r-.5)); s.alb=mix(s.alb,s.alb*vec3(.62,.44,.36),l*.8); s.alb*=1.0-.5*near*smoothstep(.02,.014,abs(yg-t-.02)); }
  if((lk==5.0||lk==7.0||lk==13.0)){ /* cut stone with deep joints */ vec2 g=vec2(.92,.40),z=vec2(q.x,yg-.16)/g; z.x+=.5*mod(floor(z.y),2.0); vec2 f=(fract(z)-.5)*g,d=g*.5-abs(f); float j=min(d.x,d.y),k=smoothstep(.026,.010,j)*(1.0-smoothstep(.02,.06,px)); s.alb*=(.86+.26*hash12(floor(z)+cQ*13.0))*(1.0-.55*k); if(j<.030) s.N=normalize(s.N+(d.x<d.y?T*sign(f.x):vec3(0,sign(f.y),0))*.9*near*step(.010,j)); }
  float w=smoothstep(1.1,.0,yg-.16+.7*(n.b-.5)); s.alb*=mix(vec3(1),uCity==3?vec3(.80,.66,.54):vec3(.62,.62,.58),w*.75); }
 if(px<.05) marks(q,yg,px,kind,mid,s); }
// the sides of a house, where it has no windows: some that were walled up or painted on, the line of a roof that leaned here once, pipes with a little window at every floor, a sundial, and what climbs up from the ground
vec3 vine(float t){ return uCity==2?mix(mix(vec3(.070,.105,.024),vec3(.34,.165,.03),sat(t*2.0)),vec3(.215,.020,.017),sat(t*2.0-1.0)):mix(vec3(.030,.075,.020),vec3(.095,.150,.042),sat(t)); }
#define VINE(o) vine(z.b*1.7-.38+.55*(o))
float rect(vec2 p,vec2 a,vec2 b,float w){ vec2 d=clamp(min(p-a,b-p)/w+.5,0.0,1.0); return d.x*d.y; }
// leaves at q, seen flat; m: how far one is in among them, z, y: the clouds that make them thick and thin
void green(vec2 q,float m,float px,vec4 z,vec4 y,inout Surf s){ float w=max(px,.002),near=1.0-smoothstep(.03,.12,px); vec3 l=vec3(0),nn=vec3(0); float k=0.0; for(int j=0;j<2;j++){ vec2 g=q*mat2(.8,.6,-.6,.8)/(j==0?.13:.088)+float(j)*5.3,i=floor(g); vec3 r=hash32(i+float(j)*17.0+cQ*7.0); vec2 p=fract(g)-.5-(r.xy-.5)*.55; float u=sat((.34+.16*r.z-length(p*vec2(1.0,1.3)))*.11/w+.5)*step(r.z*.5,m); vec3 v=VINE(r.y-.5); if(uCity==3&&r.x<.18+.62*z.b) v=vec3(.52,.030,.18); l=mix(l,v*(.30+.55*r.z+.55*y.r)*(1.0-.35*step(abs(p.x),.03)*near),u); nn=mix(nn,vec3(r.xy-.5,.3),u); k=max(k,u); }
   vec3 av=VINE(0.0); if(uCity==3) av=mix(av,vec3(.52,.030,.18),.18+.62*z.b); float far=smoothstep(.016,.05,px); l=mix(mix(vec3(.018,.020,.010),l,k),av*(.22+.85*y.r)*.85,far); float cv=max(k,smoothstep(.15,.8,m)*.9); cv=mix(cv,.85*smoothstep(.0,.5,m),far); s.alb=mix(s.alb*(1.0-.4*smoothstep(.0,.3,m)),l,cv); s.N=normalize(s.N+(T*nn.x+vec3(0,nn.y,0))*1.5*cv*(1.0-far)); s.rough=mix(s.rough,.6,cv); s.metal*=1.0-cv; s.trans=max(s.trans,.25*cv); }
// the parapet round the deck of an estate, above its shops. u: metres along it, y: metres above the deck. A painted band, the joints of the slabs, spouts, the streaks the rain drew, the pipe with the wires for the signs, and here and there something green that hangs over
void rim(float u,float y,float px,vec4 mid,vec4 mac,inout Surf s){ if(px>.30) return; float t=1.1-y,w=max(px,.002),near=1.0-smoothstep(.02,.09,px),a=hash11(cQ*23.0+.7),b=hash11(cQ*59.0+.2),c=floor(u/cS.x),x=u-(c+.5)*cS.x,r=hash11(c*3.1+cQ*41.0),k;
 vec3 p=uCity==0?a<.3?vec3(.10,.27,.19):a<.55?vec3(.40,.085,.06):a<.8?vec3(.08,.19,.36):vec3(.50,.33,.08):a<.3?vec3(.42,.13,.06):a<.6?vec3(.07,.30,.30):a<.8?vec3(.52,.32,.07):vec3(.50,.14,.20);
 k=b<.40?sat((.15-abs(t-.36))/w+.5):b<.72?sat((.05-abs(abs(t-.36)-.13))/w+.5):sat((y-.52)/w+.5)*step(.5,fract(u/cS.x*.5)); s.alb=mix(s.alb,p*(.72+.5*mid.g),k*(.55+.35*smoothstep(.30,.60,mid.r*.7+mac.g*.4)));
 float j=abs(fract(u/cS.x*.5+.25)-.5)*cS.x*2.0,st=texture(tNoise,vec2(u*.33+cQ*5.0,y*.05)).g; s.alb*=1.0-.55*near*sat((.007-abs(j-cS.x*.5))/w+.5); s.alb*=1.0-(.10+.42*smoothstep(.44,.70,st))*exp(-t*1.3); s.alb*=1.0-.5*smoothstep(.055,.0,t);
 if(mod(c,3.0)==1.0){ vec2 g=vec2(x,y-.17); s.alb*=1.0-.5*rect(g,vec2(-.10,-.30),vec2(.10,0),.10); s.alb=mix(s.alb,vec3(.34,.33,.30),rect(g,vec2(-.16,-.075),vec2(.16,.075),w)*.6); s.alb=mix(s.alb,vec3(.012),rect(g,vec2(-.12,-.04),vec2(.12,.04),w)); }
 { float R=.024,q=y-.33,o=step(mod(u,.93),.07); s.alb*=1.0-.42*near*smoothstep(.07,.0,abs(q+.045)); k=sat((R*(1.0+.35*o)-abs(q))/w+.5); s.alb=mix(s.alb,vec3(.40,.40,.38)*(.66+.5*mid.r),k); s.N=normalize(s.N+vec3(0,clamp(q/R,-1.0,1.0)*1.3*k*near,0)); s.rough=mix(s.rough,.45,k);
  q=y-.245+.035*(1.0-pow(fract(u/.93)*2.0-1.0,2.0)); s.alb=mix(s.alb,vec3(.016),sat((.009-abs(q))/w+.5)*min(1.0,.018/w)); }
 if(r<.74){ float q=x-(r-.37)*1.6; k=sat((.015-abs(q))/w+.5)*step(y,.33)*min(1.0,.03/w); s.alb=mix(s.alb,vec3(.33,.33,.31),k); k=rect(vec2(q,y-.33),vec2(-.07,-.10),vec2(.07,.10),w); s.alb*=1.0-.35*near*rect(vec2(q-.02,y-.31),vec2(-.07,-.10),vec2(.07,.10),.03); s.alb=mix(s.alb,vec3(.47,.47,.45)*(.7+.4*mid.b),k); }
 float L=cS.x*3.0,v=u/L+a,h=hash11(floor(v)*7.7+cQ*3.0); v=fract(v)-.5; if(h<.44){ vec2 q=vec2(u,y); vec4 z=texture(tNoise,q*.23+cQ*3.0),n=texture(tNoise,q*1.1+cQ); float m=(.42+.95*h)*(1.0-4.3*v*v)-t+.75*(z.g-.5)+.55*(n.g-.5); if(m>0.0) green(q,m,px,z,n,s); } }
void gable(vec2 q,float yg,vec2 dx,vec2 dy,float px,vec2 wl,vec4 mid,vec4 mac,vec3 wt,vec3 tt,vec3 ac,bool old,inout Surf s){ if(px>.35) return; vec2 c=floor(q/cS),f=q-c*cS; float w=max(px,.002),near=1.0-smoothstep(.03,.12,px),h=hash12(c+cQ*53.0),a=hash11(cQ*19.0+.3),b=hash11(cQ*29.0+.9),n=max(1.0,floor(nW/cS.x+.5));
 vec4 o=win(c.x); vec2 e=min(f-o.xy,o.zw-f); float d=min(e.x,e.y),hw=(o.z-o.x)*.5,mx=(o.x+o.z)*.5; bool bl=gb<=0.0||blind(c.x);
 if(old&&uCity==1&&nF<2.5&&nW>7.0&&yg-q.y<1.0){ /* the low halls of a mill: piers of brick, and between them the wall steps back */ float u=min(f.x,cS.x-f.x)-.30,t=cS.y*nF+.35-q.y,v=min(min(u,t),yg-.62),k=sat(v/w+.5); s.alb*=1.0-k*(.17+.40*smoothstep(.34,.0,v)*(t<u?1.0:.75)); s.alb*=1.0+.22*near*sat((.03-abs(yg-.60))/w+.5)*step(.0,u); s.N=normalize(s.N+T*sign(cS.x*.5-f.x)*.4*near*sat((.03-abs(u))/w+.5)); }
 if(old&&(uCity==1||uCity==2)&&b<.34){ float xr=nW*(.3+.4*a),u=cS.y*(1.3+1.7*fract(b*17.3))-.75*abs(q.x-xr)+.10*(mid.r-.5)-q.y,k=sat((.08-abs(u))/w+.5); if(u>0.0&&yg>.7) s.alb=mix(s.alb,mix(vec3(.40,.365,.30),vec3(.25,.31,.29),step(.5,fract(b*31.0)))*(.65+.6*mid.b),.62*smoothstep(.46,.60,mid.r*.55+mac.g*.5)); s.alb=mix(s.alb,vec3(.34,.325,.30)*(.7+.6*mid.g),k*.75); }
 if(bl&&(yg>2.4||yg-q.y<1.0)&&c.y>-.5&&c.y<nF){
  if(uCity==1&&h<.40){ /* bricks of another year */ if(d>0.0){ layer(wl.x,q/wl.y+vec2(cQ*5.1+h*3.0,.37),dx/wl.y,dy/wl.y,.9,s,wt*(h<.2?.72:1.18)); s.alb*=(.75+.4*mid.g)*(1.0-near*(.55*smoothstep(.11,.0,o.w-f.y)+.22*smoothstep(.07,.0,f.x-o.x))); }
   float k=max(rect(f,vec2(o.x-.09,o.y-.10),vec2(o.z+.09,o.y),w),rect(f,vec2(o.x-.13,o.w),vec2(o.z+.13,o.w+.20),w)); s.alb=mix(s.alb,tt*(.62+.5*mid.r),k*.9); s.alb*=1.0-.45*near*rect(f,vec2(o.x-.07,o.y-.17),vec2(o.z+.07,o.y-.10),w); }
  else if(uCity==2&&h<.42&&(gb>0.0||a>=.5||length((c+.5)*cS-vec2(nW*.5,cS.y*1.62))>2.3)){ /* a window that never was one: shutters, always closed */ s.alb=mix(s.alb,tt*1.05*(.8+.3*mid.r),sat((d+.11)/w+.5)); if(d>0.0){ float x=abs(f.x-mx),y=fract((f.y-o.y)/.05); bool fr=x>hw-.07||x<.075||e.y<.08||abs(f.y-(o.y+o.w)*.5)<.04; s.alb=ac*(.62+.5*mid.r)*(fr?.95:mix(.78,.42+.66*y,near))*(x<.010?.4:1.0)*(1.0-.4*near*smoothstep(.08,.0,o.w-f.y)); s.rough=.6; } }
  else if(uCity==3&&h<.34){ /* a stone lattice */ if(d>0.0){ vec2 z=fract((f-o.xy)/.15)-.5; float k=mix(.45,sat((.36-abs(z.x)-abs(z.y))*.15/w+.5),near); s.alb=mix(tt*(.75+.4*mid.r),vec3(.012),k*step(.09,d)); } else if(d>-.10) s.alb=mix(s.alb,tt*(.85+.3*mid.r),sat((d+.10)/w+.5)); }
 }
 if((uCity==0||uCity==3&&a>.4)&&gb<=0.0&&n>1.0){ float x0=cS.x*clamp(floor(n*(.25+.5*a)+.5),1.0,n-1.0),y0=c.y*cS.y,k; vec2 g=q-vec2(x0,y0);
  if(uCity==0&&c.y>-.5&&c.y<nF&&h<.86){ /* a bathroom at every floor */ vec2 z=g-vec2(.98,cS.y*.60); k=rect(z,vec2(-.31,-.37),vec2(.31,.37),w); if(k>0.0){ float gl=rect(z,vec2(-.265,-.325),vec2(.265,.325),w)*(1.0-sat((.018-abs(z.x))/w+.5)*near),y=fract(z.y/.108),on=step(.55,fract(h*17.0))*uLit*uPow; vec3 v=mix(vec3(.10,.13,.12),vec3(.24,.29,.28),y)*(.8+.4*mid.r); s.alb=mix(s.alb,mix(vec3(.42,.43,.42),v,gl),k); s.rough=mix(s.rough,.22,gl*k); s.emi+=k*gl*on*vec3(1.0,.84,.58)*(.30+.35*y); } s.alb*=1.0-.4*near*rect(z,vec2(-.33,-.45),vec2(.33,-.37),w);
   float v=length(z-vec2(.56,.10)); s.alb=mix(s.alb,mix(vec3(.40,.41,.40),vec3(.02),smoothstep(.075,.065,v)),sat((.10-v)/w+.5)); k=rect(g,vec2(0,.36),vec2(1.0,.44),w); s.alb=mix(s.alb,vec3(.36,.36,.34)*(.7+.5*mid.r),k); s.alb*=1.0-.35*near*rect(g,vec2(0,.29),vec2(1.0,.36),w); }
  for(int i=0;i<3;i++){ if(uCity==3&&i==2) continue; float r=i==1?.062:.043,x=g.x-(float(i)-1.0)*.20,co=step(mod(q.y+float(i)*.7,1.9),.09); k=sat((r*(1.0+.28*co)-abs(x))/w+.5); vec3 l=i==0?mix(vec3(.17,.085,.045),vec3(.26,.24,.22),smoothstep(.4,.6,mid.g)):vec3(.40,.40,.375); s.alb*=1.0-.38*near*smoothstep(r+.09,r,abs(x-.035)); s.alb=mix(s.alb,l*(.68+.5*mid.r),k); s.N=normalize(s.N+T*clamp(x/r,-1.0,1.0)*1.4*k*near); s.rough=mix(s.rough,.45,k); }
  s.alb*=1.0-.30*smoothstep(.75,.0,abs(g.x))*smoothstep(.35,.75,mid.b+.2*(1.0-near)); }
 if(uCity==2&&gb<=0.0&&a<.5&&nW>5.0){ /* a sundial */ vec2 u=(q-vec2(nW*.5,cS.y*1.62))/1.05; float l=length(u),t=atan(u.y,u.x),p=w/1.05; if(l<1.35){ vec3 v=vec3(.56,.50,.38); v=mix(v,vec3(.45,.24,.04),sat((.055-abs(l-.93))/p+.5)); float ry=sat((.011-abs(fract(t*3.8197+.5)-.5)*.2618*l)/p+.5)*step(.30,l)*step(l,.84)*step(u.y,.10); v=mix(v,vec3(.20,.035,.02),ry*.8); v=mix(v,vec3(.62,.36,.05),sat((.20-l)/p+.5)); float g=u.x+u.y*.45; v=mix(v,vec3(.02),sat((.012-abs(g))/p+.5)*step(u.y,0.0)*step(l,.62)); float st=1.02+.24*(1.0-abs(fract(t*2.5465)-.5)*2.0)*step(1.0,l); s.alb=mix(s.alb,mix(vec3(.50,.28,.05),v,step(l,1.0))*(.62+.55*mid.r),sat((st-l)/p+.5)*(.86-.35*smoothstep(.5,.7,mac.g))); } }
 if(uCity!=1&&b>.60&&px<.25){ /* what climbs: vines that turn red, creepers, bougainvillea */ float x=a<.5?q.x:nW-q.x; vec4 z=texture(tNoise,q*.23+cQ*3.0),y=texture(tNoise,q*1.1+cQ); float m=(uCity==3?3.6:6.2)*(.55+.75*fract(b*13.0))*exp(-x*x*.055)+3.0*(z.g-.5)+1.0*(z.b-.5)-yg; if(!bl) m=min(m,-d*6.0-.9+z.r); m+=1.1*(y.g-.5);
  if(m>0.0) green(q,m,px,z,y,s); } }
// ---- front doors
// a sunk field from lo to hi with a slope b wide: xy how the surface leans, z 1 inside it
vec3 field(vec2 p,vec2 lo,vec2 hi,float b){ vec2 a=p-lo,c=hi-p; float d=min(min(a.x,a.y),min(c.x,c.y)); return d<0.0?vec3(0):d>b?vec3(0,0,1):vec3(a.x==d?1.0:c.x==d?-1.0:0.0,a.y==d?1.0:c.y==d?-1.0:0.0,.5); }
// p from the lower left corner of the opening, S its size. Colour, shape and gloss; gives 1 where there is glass
float leaf(vec2 p,vec2 S,float px,float h,vec3 col,vec4 mid,inout Surf s){ float m=S.x*.5,x=p.x-m,ax=abs(x),top=min(S.y-.06,2.14),fr=.065,lw=m-fr,fine=1.0-smoothstep(.008,.03,px); vec3 c=col*(.72+.5*mid.r),n=vec3(0); vec4 z=texture(tNoise,vec2(p.x*1.1,p.y*.35)+h*7.0); float ro=.42,me=0.0; bool fan=S.y-top>.30;
 if(ax>lw||p.y>top&&(!fan||p.y<top+.06||p.y>S.y-.055)){ /* the frame */ c*=.80; float d=ax>lw?ax-lw:min(abs(p.y-top),abs(S.y-.055-p.y)); if(d<.012){ c*=mix(1.0,.4,fine); } s.alb=c; s.rough=.5; return 0.0; }
 if(p.y>top){ /* light over the door */ vec2 q=vec2(x,p.y-top-.06); float r=length(q),a=atan(q.y,q.x); bool bar=uCity==1?abs(fract(a*1.5915+.5)-.5)*r*.628<.010||abs(r-lw*.42)<.010:uCity==3?abs(fract((q.x+q.y)/.12)-.5)<.09||abs(fract((q.x-q.y)/.12)-.5)<.09:ax<.012; if(!bar) return 1.0; s.alb=uCity==3?vec3(.05):c; s.rough=.45; return 0.0; }
 if(uCity==2||lk==4.0){ float bw=lk==4.0?.137:lw/3.5,b=(p.x-fr)/bw,j=abs(fract(b)-.5)*bw; vec3 k=textureLod(tCol,vec3(p*vec2(.6,.5)+floor(b)*.37+h,14.0),clamp(log2(px*1200.0),0.0,8.0)).rgb; c=k*mix(vec3(.62,.38,.22),col*2.2,step(.55,h))*(.78+.4*hash11(floor(b)+h*31.0)); c*=mix(1.0,.35,(1.0-smoothstep(.0,.005,bw*.5-j))*fine); float st=min(abs(p.y-.36),abs(p.y-1.82)); vec2 g=lk==4.0?vec2(9):vec2(x,p.y-1.50); if(lk==4.0){ st=min(st,abs(p.y-1.1)); if(ax<.007) c*=.2; if(abs(fract(ax/.137)-.5)<.05&&st<.024) me=.6; } if(abs(g.x)<.13&&abs(g.y)<.17){ if(abs(g.x)>.105||abs(g.y)>.145) c=vec3(.10,.06,.035); else if(abs(abs(g.x)-.052)<.007||abs(g.y)<.007) c=vec3(.02); else return 1.0; } else if(st<.024&&(lk==4.0?ax>lw*.25:x<lw*.55)){ c=vec3(.028,.027,.026)*(.7+.8*z.g); me=.5; ro=.5; } float r=length(vec2(x-lw+.10,p.y-1.0)); if(abs(r-.042)<.009){ c=vec3(.03); me=.6; } }
 else if(uCity==1){ float X=lw-.095; n=field(vec2(ax,p.y),vec2(.045,.21),vec2(X,.78),.022); if(n.z==0.0) n=field(vec2(ax,p.y),vec2(.045,1.06),vec2(X,1.94),.022); else if(n.z==1.0){ vec3 k=field(vec2(ax,p.y),vec2(.085,.25),vec2(X-.04,.74),.014); n.xy-=k.xy*.6; }
  if(n.z==1.0&&h>.62&&p.y>1.1) return 1.0; n.x*=sign(x); if(ax<.13&&abs(p.y-.93)<.026){ c=vec3(.55,.40,.16)*(.7+.5*z.r); me=.8; ro=.32; if(abs(p.y-.93)<.009&&ax<.11) c*=.25; } float k=length(vec2(x-lw+.075,p.y-1.02)); if(k<.032){ c=vec3(.60,.45,.20); me=.85; ro=.25; n=vec3((x-lw+.075)/.032,(p.y-1.02)/.032,1); } if(length(vec2(x,p.y-1.52))<.045&&length(vec2(x,p.y-1.535))>.026){ c=vec3(.50,.37,.15); me=.8; } }
 else if(uCity==0){ /* a folding steel gate in front of a plain door */ c*=.45; ro=.6; vec2 g=vec2(x/.105,p.y/.29); float d=min(abs(fract(g.x+g.y)-.5),abs(fract(g.x-g.y)-.5))*.10,v=abs(fract(g.x)-.5)*.105; vec3 st=mix(vec3(.33,.34,.34),h<.4?vec3(.05,.13,.12):vec3(.20,.22,.24),.6)*(.75+.5*z.r); if(d<.008||v<.009||p.y<.10||abs(p.y-1.05)<.03){ c=mix(st,vec3(.20,.09,.04),smoothstep(.55,.75,z.g)*.6); me=.45; ro=.45; n=vec3(v<.009?sign(fract(g.x)-.5):0.0,0,1); } else { c*=mix(1.0,.55,smoothstep(.03,.0,min(d,v))); } if(abs(x-lw+.07)<.03&&abs(p.y-1.05)<.08){ c=vec3(.5,.48,.42); me=.7; } }
 else { /* two carved leaves with rows of studs */ float X=lw*.5,q=abs(ax-X); vec2 g=vec2(q,mod(p.y-.14,.50)); n=field(vec2(ax,g.y),vec2(.055,.055),vec2(lw-.05,.445),.02); if(n.z==1.0){ vec2 k=vec2(ax-X,g.y-.25); float r=length(k*vec2(1.25,1.0)),t=atan(k.y,k.x); c*=1.0-.40*smoothstep(.02,.0,abs(r-.12-.028*cos(t*8.0))-.006)*fine; if(r<.032){ c=vec3(.46,.33,.13); me=.7; ro=.38; } } else { vec2 k=vec2(fract(g.y/.10)-.5,0)*.10; float r=length(vec2(k.x,min(abs(ax-.028),abs(ax-lw+.025)))); if(r<.011){ c=vec3(.42,.31,.13); me=.7; ro=.36; } } n.x*=sign(x); if(ax<.006) c*=.2; if(length(vec2(ax-.075,p.y-1.12))<.034&&length(vec2(ax-.075,p.y-1.12))>.022){ c=vec3(.05); me=.6; } c=mix(c,vec3(.44,.33,.22),.38*smoothstep(.42,.78,z.b)); }
 c=mix(c,vec3(.12,.095,.07),.55*smoothstep(.26,.0,p.y+.14*(z.g-.5))); s.N=normalize(s.N+(T*n.x+vec3(0,n.y,0))*.85*fine); if(n.z>.4&&n.z<.6) c*=1.0+.25*n.y; s.alb=c; s.rough=ro+.2*z.b; s.metal=me; return 0.0; }
`;
// Small parts that are built (landcity.js): the vertex shader makes them out of 12 numbers behind the records in tRec. Seven faces of six corners each: from below rafters, the three outer sides of a gutter, its inside and its two ends;
// or three rows of ridge tiles; or front, edge, tread and sides of a door step; or the underside of a verge. What a part has no use for shrinks to a point
export const BITS = /* glsl */`
uniform sampler2D tRec; const vec2 GUT[5]=vec2[5](vec2(.004,-.073),vec2(.046,-.123),vec2(.112,-.107),vec2(.138,-.015),vec2(.004,-.060)); // the profile of a gutter: out and up from the edge of the roof
vec3 bit(int v){ int i=v/42*3,q=v/6%7,c=v%6; c=c<3?c:c==3?0:c-2; bool R=c==1||c==2,U=c>1; /* the right end, the upper edge of a face */
#define BIT(k) texelFetch(tRec,ivec2((i+k)&2047,(i+k)>>11),0)
 vec4 a=BIT(0),b=BIT(1),m=BIT(2); int e=int(a.w),k=e&7; vec3 d=b.xyz-a.xyz,p=a.xyz,N=vec3(0,1,0); float l=length(d.xz); vec2 r=d.xz/max(l,1e-4),n=vec2(-r.y,r.x),w=vec2(R?l:0.0,0.0); /* along it, and outwards */
 if(k==2){ if(q==0||(e&8)>0&&(q<5||(e&(q==5?16:32))>0)){ vec2 o; if(q==0){ o=vec2(U?-.012:-b.w,-.13); N.y=-1.0; w.y=U?b.w-.012:0.0; } else if(q<5){ vec2 f=normalize(GUT[q]-GUT[q-1]); o=GUT[U?q:q-1]; N=vec3(n.x*f.y,-f.x,n.y*f.y); w.y=float(U?q:q-1); k=3; } else { R=q==6; o=GUT[R||c==0?c:4-c]; N=vec3(r.x,0,r.y)*(R?1.0:-1.0); w=vec2(o.x,9); k=3; }
   vec2 z=(R?b.xz+m.zw*o.x:a.xz+m.xy*o.x); p=vec3(z.x,a.y+o.y,z.y); } }
 else if(k==4){ if(q<3){ float y=.035-.12*b.w; vec2 E[4]=vec2[4](vec2(-.15,y),vec2(-.065,.06),vec2(.065,.06),vec2(.15,y)),o=E[U?q+1:q],f=normalize(E[q+1]-E[q]); p=(R?b.xyz:a.xyz)+vec3(-n.x*o.x,o.y,-n.y*o.x); N=vec3(n.x*f.y,f.x,n.y*f.y); w=vec2(R?length(d):0.0,float(U?q+1:q)); } }
 else if(k==5){ if(q<5){ const float H=.296; float D=b.w,x=R?l:-l; vec2 o; if(q<3){ o=q==0?vec2(D,U?H-.025:0.0):q==1?(U?vec2(D-.025,H):vec2(D,H-.025)):vec2(U?0.0:D-.025,H); N=q==0?vec3(n.x,0,n.y):q==1?vec3(n.x*.7,.7,n.y*.7):N; w=vec2(x,float(U?q+1:q)); }
    else { w=vec2((R?D:-D)*.5,U?1:0); o=vec2(R==(q==3)?U?D-.025:D:0.0,U?H:0.0); x=q==3?-l:l; N=vec3(r.x,0,r.y)*(q==3?-1.0:1.0); } p+=vec3(r.x*x+n.x*o.x,o.y,r.y*x+n.y*o.x); } }
 else if(q==0){ N.y=-1.0; p=(R?b.xyz:a.xyz)+(U?vec3(n.x*b.w,-.05,n.y*b.w):vec3(0,-.19,0)); w=vec2(R?length(d):0.0,U?0.0:b.w); }
 vP=p; vN=N; vC=w; vK=vec4(5,0,k,0); vB=vec3(1,e>>6,0); return p; }
`;
// How they are painted, told by the third byte of a trim: 2 eaves from below, 3 gutters, 4 ridge tiles, 5 door steps, 6 the underside of a verge, 7 sun shades (these have corners). c: metres along; across: metres, or the number of the face
export const PARTS = /* glsl */`
void piece(int b,vec2 c,float px,vec3 tt,float lay,vec4 mid,vec4 mac,inout Surf s){ float fine=1.0-smoothstep(.01,.05,px); vec4 nz=texture(tNoise,vec2(c.x*.7,c.y*1.3)+vP.y*.31);
 if(b==2||b==6){ /* rafters and the boards above them: the ray goes in between until it meets one of them */ vec3 w=(uCity==0?vec3(.30,.33,.30):uCity==1?vec3(.40,.385,.35):uCity==2?vec3(.27,.165,.10):vec3(.27,.17,.105))*(.62+.6*mid.r); float per=b==6?1.1:.60,r=.042,h=b==6?.07:.12,x=(fract(c.x/per)-.5)*per,a=abs(x)-r,sx=dot(V,T)/max(-V.y,.12),d=x*sx>0.0?a:per-2.0*r-a,t=d/max(abs(sx),1e-3); float k,g=texture(tNoise,vec2(c.x*.3,c.y*4.0)).g;
  if(a<0.0){ k=1.0; w*=.75+.5*texture(tNoise,vec2(c.x*9.0,c.y*.6)).r; } else if(t<h){ k=mix(.72,.30,t/h); s.N=normalize(s.N*.3-T*sign(sx)); } else { float e=min(abs(x-sx*h),per-abs(x-sx*h))-r; k=.20+.26*smoothstep(0.0,.13,e); float j=abs(fract(c.y/.14)-.5); w*=(.7+.6*g)*mix(1.0,.55,smoothstep(.44,.48,j)*fine); }
  s.alb=w*mix(.62,mix(.45,k,1.0-smoothstep(.10,.30,px)),1.0); s.alb*=.55+.45*smoothstep(0.0,.22,c.y); s.rough=.8; }
 else if(b==3){ float j=abs(fract(c.x/.92)-.5)*.92,u=abs(fract(c.x/2.9)-.5)*2.9; s.alb*=.65+.6*nz.r; s.alb=mix(s.alb,uCity==2?vec3(.16,.25,.20):vec3(.19,.085,.04),smoothstep(.55,.75,nz.g)*.45); s.alb*=mix(1.0,.5,smoothstep(.016,.010,j)*fine); s.alb*=mix(1.0,1.3,smoothstep(.05,.04,u)*fine); if(c.y>3.12&&c.y<5.0) s.alb=mix(s.alb,vec3(.05,.055,.03),.6); /* what lies in it */ s.rough=.45; s.metal=uCity==2?.5:.15; if(c.y<3.0){ /* half round */ vec2 o=normalize(N.xz)*(c.y<1.0?-1.0:1.0); float t=c.y*1.08-2.98; s.N=vec3(o.x*cos(t),sin(t),o.y*cos(t)); } }
 else if(b==4){ vec3 m=textureLod(tCol,vec3(.5,.5,lay),99.0).rgb*1.15*tt; if(uCity==1) m=mix(m,vec3(.20,.12,.09),.6); float j=abs(fract(c.x/.34)-.5)*.34; s.alb=m*(.6+.7*nz.r)*(.8+.4*hash11(floor(c.x/.34+.5)))*mix(1.0,.35,smoothstep(.012,.004,.17-j)*fine); s.alb=mix(s.alb,vec3(.30,.31,.24),smoothstep(.62,.74,nz.g*.7+mid.g*.4)*.6); s.rough=.85; }
 else if(b==5){ float e=c.y<1.0?1.0-c.y:0.0; vec4 q=texture(tNoise,vP.xz*.9+vP.y*.7); s.alb*=.72+.6*q.r; if(N.y>.9){ float m=exp(-c.x*c.x*5.0); s.alb*=mix(1.0,1.22,m*q.g); s.rough=mix(s.rough,.45,m*.6); s.alb*=1.0-.35*smoothstep(.80,1.0,c.y-2.0); } else { s.alb*=mix(.50,1.0,smoothstep(1.0,.45,e+.3*(q.b-.5))); if(uCity!=3) s.alb=mix(s.alb,vec3(.05,.065,.025),smoothstep(.5,.75,q.g*.7+e*.35)*.6); } if(c.y>.99&&c.y<2.0) s.alb*=1.12; }
 else { float w=smoothstep(.45,.75,texture(tNoise,vec2(c.x*.9,c.y*.35)).b); s.alb*=(1.0-.35*w)*(N.y<-.5?.62+.2*smoothstep(.0,.5,c.y):N.y>.5?.78:1.0); } }
`;
