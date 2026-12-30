// Bills on the walls of old streets, in Hanlu Bay and Ravipura: a fair with a big wheel, a journey by boat, a glass of tea, notices with slips to tear off. One, two or three alike hang beside each other on the free wall between two windows, on top of what hung there last year.
// They are paper: white where they are torn, faded, rubbed off where shoulders pass, not quite flat, with corners that have come loose and rolled up. Included by relief.js
export const BILLS = /* glsl */`
#define INK(d) smoothstep(w,-w,(d))
// letters nobody can read, n of them in a row. u: in letters
float letters(vec2 u,float n,float s,float w){ if(u.x<0.0||u.x>n||abs(u.y-.5)>.62) return 0.0; float i=floor(u.x),d=9.0; vec2 p=vec2(u.x-i,u.y),q; vec3 h=hash32(vec2(i+s*37.0,s*91.0)); if(h.x>.87&&i>.5&&i<n-1.5) return 0.0;
 if(uCity==3){ q=p-vec2(.60,.30+.26*h.y); float r=abs(length(q)-.20)-.065; if(h.z>.35) r=max(r,(h.z>.68?q.x:q.y)-.07); d=min(min(abs(p.y-.91)-.075,max(abs(p.x-.20)-.07,abs(p.y-.46)-.46)),h.x>.12?r:9.0); if(h.y>.62) d=min(d,length(p-vec2(.60,.02))-.09); }
 else for(int j=0;j<3;j++){ float g=fract(h.x*(3.7+float(j)*5.1)),k=fract(h.y*(2.3+float(j)*4.7)); if(g>.2) d=min(d,max(abs(p.y-.14-.36*float(j))-.06,abs(p.x-.48)-(g>.6?.39:.25))); if(k>.45) d=min(d,max(abs(p.x-.19-.29*float(j))-.055,abs(p.y-.5)-(k>.72?.45:.26))); }
 return INK(d); }
// what is printed. v: from -1 to 1 across, -1.42 to 1.42 up; r: a random number, the same for all copies
vec3 printed(vec2 v,int k,float r,float w){ bool rv=uCity==3; vec3 c,cream=vec3(.64,.58,.44),red=vec3(.52,.05,.03),yel=vec3(.62,.40,.10),hc=cream,sc=cream; vec4 H,S; vec2 o,z=v; float hn,sn,sr=r+.31;
 if(k==0){ /* the fair: a wheel against the evening, tents below */ o=v-vec2(0,.02); float l=length(o),a=atan(o.y,o.x)*1.90986,g=(fract(a)-.5)*.5236,i=mod(floor(a)+12.0,3.0),u=v.x*1.9+r*3.0;
  c=mix(rv?vec3(.50,.17,.04):vec3(.36,.09,.15),vec3(.016,.030,.10),smoothstep(-1.1,.5,v.y)); c=mix(c,yel,max(max(INK(abs(l-.64)-.024),INK(abs(l-.50)-.012)),INK(abs(g)*l-.011)*step(l,.64))); c=mix(c,yel,INK(abs(abs(o.x)+o.y*.40)-.032)*step(o.y,-.05));
  c=mix(c,i<.5?red:i<1.5?cream:vec3(.04,.27,.26),INK(length(vec2(g*.75,l-.75))-.080)); c=mix(c,red,INK(l-.10)); c=mix(c,mod(floor(u*4.0),2.0)<.5?red*.85:cream,INK(v.y+.93-.26*(1.0-abs(fract(u)*2.0-1.0)))); c=mix(c,vec3(.05,.015,.01),INK(v.y+1.08));
  H=vec4(-.80,1.04,.23,.25); hn=7.0; hc=yel; S=vec4(-.78,-1.31,.13,.15); sn=12.0; }
 else if(k==1){ /* a journey: the sun, two hills, a boat with a red sail */ o=v-vec2(.18,.46); float l=length(o),y; c=mix(rv?vec3(.60,.33,.08):vec3(.07,.23,.25),rv?vec3(.64,.50,.26):vec3(.16,.37,.35),smoothstep(-.08,.08,sin(atan(o.y,o.x)*15.0)*l)); c=mix(c,rv?vec3(.55,.10,.025):cream,INK(l-.33));
  y=.12+.17*sin(v.x*3.1+r*6.0)+.05*sin(v.x*9.0+r*20.0); c=mix(c,rv?vec3(.42,.15,.07):vec3(.05,.17,.20),INK(v.y-y)); y=-.16+.12*sin(v.x*4.3+r*9.0)+.03*sin(v.x*13.0); c=mix(c,rv?vec3(.20,.05,.04):vec3(.02,.07,.10),INK(v.y-y));
  if(v.y<-.34){ float q=floor(v.y*7.0); c=mix(rv?vec3(.03,.20,.24):vec3(.03,.10,.19),cream,.7*INK(abs(fract(v.y*7.0+.14*sin(v.x*8.0+q*2.0))-.5)/7.0-.010)*step(.35,fract(v.x*1.6+q*.37))); }
  o=v-vec2(-.28,-.52); c=mix(c,cream,INK(max(max(-o.x-.02,o.y-.70+o.x*1.5),.07-o.y))); c=mix(c,red,INK(max(max(o.x+.05,o.y-.54-o.x*1.6),.07-o.y))); c=mix(c,vec3(.13,.035,.02),INK(max(abs(o.y)-.055,abs(o.x)-.32-o.y*1.3)));
  c=mix(c,rv?vec3(.42,.05,.03):vec3(.02,.06,.09),INK(v.y+1.0)); H=vec4(-.80,-1.31,.265,.24); hn=6.0; S=vec4(-.80,1.14,.12,.14); sn=8.0; sc=rv?vec3(.30,.05,.03):vec3(.02,.06,.09); }
 else if(k==2){ /* tea, hot */ vec3 a=rv?vec3(.025,.15,.13):vec3(.42,.055,.03); c=mix(a,rv?vec3(.62,.39,.09):vec3(.60,.42,.15),INK(length(v-vec2(0,.10))-.76)); o=v-vec2(-.06,-.10); float cup=max(abs(o.y)-.32,abs(o.x)-.34-.16*o.y+.5*max(-o.y-.16,0.0));
  c=mix(c,cream*1.08,max(INK(abs(length(o-vec2(.46,.03))-.16)-.045),INK(length((o+vec2(0,.36))*vec2(1,4.2))-.66))); c=mix(c,vec3(.30,.26,.18),INK(length((o+vec2(0,.34))*vec2(1,4.6))-.36)); c=mix(c,cream*1.08,INK(cup)); c=mix(c,a,INK(max(abs(o.y-.02+.03*sin(o.x*24.0))-.035,cup)));
  c=mix(c,cream,INK(length((o-vec2(0,.32))*vec2(1,4.0))-.39)); c=mix(c,vec3(.24,.07,.015),INK(length((o-vec2(0,.32))*vec2(1,4.4))-.34)); c=mix(c,cream,.75*INK(abs(abs(o.x)-.13-.05*sin(o.y*9.0))-.028*sat((.95-o.y)*3.0))*step(.44,o.y)*step(o.y,.95));
  H=vec4(-.74,1.02,.30,.29); hn=5.0; S=vec4(-.72,-1.24,.16,.17); sn=9.0; sc=rv?yel:cream; }
 else { /* a notice: something lost, something for sale, and slips with a number */ c=r<.35?vec3(.62,.53,.17):r<.6?vec3(.58,.34,.33):vec3(.62,.60,.54); sc=vec3(.04,.04,.06); hc=r<.6?sc:vec3(.45,.04,.03); H=vec4(-.80,.90,.32,.36); hn=5.0; float q=floor(v.y/.19); S=vec4(-.80,q*.19+.03,.115,.125); sn=abs(v.y)<.76?floor(8.0+6.9*hash12(vec2(q,r*57.0))):0.0; sr=r+q*.13;
  if(v.y<-1.0){ z=vec2(v.y,fract((v.x+1.0)*4.5)); S=vec4(-1.38,.25,.09,.55); sn=4.0; } }
 c=mix(c,hc,letters((v-H.xy)/H.zw,hn,r,w/H.z)); return mix(c,sc,.9*letters((z-S.xy)/S.zw,sn,sr,w/S.z)); }
// one sheet. p: metres from its middle, b: half its size, h: its own random numbers, old: what sun, rain and shoulders have taken (0 to 1), w: a pixel
void sheet(vec2 p,vec2 b,int k,float id,vec4 h,float old,float w,vec4 mid,inout Surf s){ float t=(h.x-.5)*.06,f=(.035+.05*h.w)*step(.2,h.x); p=mat2(cos(t),sin(t),-sin(t),cos(t))*p; if(abs(p.x)>b.x+.03||abs(p.y)>b.y+.03) return;
 vec4 n=texture(tNoise,p*1.7+h.xy*7.0),m=texture(tNoise,p*6.1+h.zw*5.0); vec2 e=b-abs(p),c=vec2(h.z<.5?-1.0:1.0,h.y<.65?-1.0:1.0),z=b-p*c,so=vec2(.006,-.010),es=b-abs(p-so); float edge=min(e.x,e.y),cut=1.0,loss=(.003+.075*old*smoothstep(.46,.78,n.g))*(.6+.8*m.g),ed=edge-loss;
 if(fract(h.w*7.3)<.4*old+.06){ vec2 d=normalize(vec2(h.y-.5,h.z-.62)); cut=dot(p,d)+b.y*(.30+.5*h.x)+.13*(n.r-.5)+.03*(m.r-.5); } /* somebody pulled at it */
 if(k==3&&p.y<-b.y*.70){ float u=(p.x/b.x+1.0)*4.5; ed=min(ed,(.5-abs(fract(u)-.5))*b.x*.222-.0014); if(hash12(vec2(floor(u),h.x*91.0))<.45) cut=min(cut,p.y+b.y*.72+.012*m.r); }
 float a=(z.x+z.y)*.7071,sh=min(min(es.x,es.y)-loss,dot(b-(p-so)*c,vec2(.7071))-f); vec2 zz=z-1.4142*(a-f); float flap=a>f?min(zz.x,zz.y):-1.0; /* the corner lies folded back on the sheet: zz is where it was */ ed=min(min(ed,cut),a-f);
 s.alb*=1.0-.45*smoothstep(-.007,.007,min(sh,cut+.003)); if(a<f&&edge>0.0) s.alb*=1.0-.5*smoothstep(0.0,f,a); if(ed<-w) return;
 float on=smoothstep(-w,w,edge-.013)*smoothstep(.003,.008+.012*m.r,ed)*(1.0-old*.9*smoothstep(.60,.70,n.b*.62+m.b*.38))*(1.0-.55*step(.4,h.z)*smoothstep(w+.0012,.0,min(abs(p.x),abs(p.y+.02)))),k1=smoothstep(-w,w,ed);
 vec3 pa=mix(vec3(.66,.64,.58),vec3(.56,.48,.34),old*.7+.2*h.y)*(.88+.24*m.b),i=printed(p/b.x,k,id,max(w/b.x,.004)),dn=(T*(n.r-.5)+vec3(0,n.b-.5,0))*.45; i=mix(i,vec3(luma(i))*.8+.09,.10+.5*old);
 i=mix(pa,i,on)*(.80+.30*mid.r)*(1.0-.35*smoothstep(-.018,.0,flap)); if(flap>0.0){ float u=(a-f)/max(f,.001); i=pa*mix(1.12,.72,u*u); dn=(T*c.x+vec3(0,c.y,0))*mix(.75,-.25,smoothstep(.0,.8,u)); }
 s.alb=mix(s.alb,i,k1); s.rough=mix(s.rough,.80,k1); s.metal*=1.0-k1; s.N=normalize(mix(s.N,N+dn,k1)); }
// how much wall is free between the edge of column c (e: -1 its left edge, 1 its right one) and the window or the door in it
float free(float c,float e){ if(blind(c)) return cS.x*.5; if(isDoor(vec2(c,-1.0),3)) return doorway().x-.64; vec4 w=win(c); return (e<0.0?w.x:cS.x-w.z)-BAND[int(lk)].x-(bd==3.0?(w.z-w.x)*.5:0.0); }
void bills(vec2 q,float yg,float px,vec4 mid,inout Surf s){ float B=floor(q.x/cS.x+.5); vec3 r=hash32(vec2(B+3.0,cQ*67.0)); if(r.x>.36||B<.5||(B+.5)*cS.x>nW) return;
 float l=free(B-1.0,1.0),R=free(B,-1.0),n=min(floor((l+R-.12)/.47),1.0+floor(r.y*2.999)); if(n<1.0) return; float x=q.x-B*cS.x-(R-l)*.5,y=yg-max(1.44,.16+PLIN[int(lk)].x+.37),u=x/.47+n*.5,i=floor(u),k=r.z*13.7; vec4 h=vec4(hash32(vec2(B,cQ*31.0+1.0)),r.z);
 for(int j=0;j<2;j++){ vec2 p=vec2(x,y)-(h.xy-.5)*vec2(.34,.22); vec4 g=h.zxyw; float old=1.0; if(j==0){ if(r.z>.7) continue; k+=.27; } else { if(i<0.0||i>=n) break; k-=r.z>.7?0.0:.27; g.xyz=hash32(vec2(i+B*7.0,cQ*53.0)); g.w=fract(g.x*61.7+g.y*13.3); p=vec2((u-i-.5)*.47,y+(g.y-.5)*.03); old=.08+.5*g.z*g.w; }
  sheet(p,vec2(.215,.305),int(fract(k)*3.999),fract(k*3.1),g,old,max(px*.7,.0006),mid,s); } }
`;
