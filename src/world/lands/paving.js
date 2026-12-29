// Roads and pavements of the four cities: what they are laid with, how their edges are made, what the years did to them. It goes into the ground shader (ground.js)
// in front of New Meridian's own. There are no pictures of paving here: the stones are put together in the shader, so no two are alike; their grain comes from surfaces
// that are loaded anyway (plaster for worn stone, fine gravel for the specks of granite).
export const PAVING = /* glsl */`
uniform int uCity; // 0 Hanlu Bay, 1 Carillon, 2 Valdorne, 3 Ravipura
vec2 gU,gW,gp; // where s (along) and t (across) point on the ground; how much of them a pixel covers
void axes(){ vec2 a=dFdx(vS),b=dFdy(vS),p=dFdx(vP.xz),q=dFdy(vP.xz); float d=a.x*b.y-a.y*b.x>0.0?1.0:-1.0; gU=normalize((p*b.y-q*a.y)*d+1e-9); gW=normalize((q*a.x-p*b.x)*d+1e-9); gp=max((abs(a)+abs(b))*.7,vec2(5e-4)); }
// the grain of picture l (m: how bright it is on average), moved by o without a seam. Gives 1 on average
float grain(float l,float m,vec2 q,vec2 o,float b,inout Surf s){ vec2 x=dFdx(q)*uMip.y,y=dFdy(q)*uMip.y; vec3 c=textureGrad(tCol,vec3(q+o,l),x,y).rgb,n=textureGrad(tNor,vec3(q+o,l),x,y).rgb;
 s.N=normalize(vec3((n.x*2.0-1.0)*b,1.0,(1.0-n.y*2.0)*b)); s.rough=n.z; return luma(c)/m; }
// one laid stone. f: from its middle, h: half its size, jw: half a joint, b: how wide its edge is rounded, r: its dice. Gives how much of the pixel is stone, not joint
float laid(vec2 f,vec2 h,float jw,float b,vec3 r,inout Surf s){ vec2 e=h-abs(f)-jw,k=smoothstep(-gp*.7,gp*.7+.002,e); k=mix(k,1.0-jw/h,smoothstep(.3,1.1,gp/h));
 vec2 g=(1.0-smoothstep(vec2(0),vec2(b),e))*sign(f)*(1.0-smoothstep(vec2(b*.5),vec2(b*2.4),gp))+(r.xy-.5)*.07*(1.0-smoothstep(.1,.4,max(gp.x,gp.y))); /* no edge is sharp, no stone lies quite level */
 s.N=normalize(s.N+vec3(gU.x*g.x+gW.x*g.y,0,gU.y*g.x+gW.y*g.y)*.8); return k.x*k.y; }
// dice of a stone, calmer where a pixel holds several of them
vec3 dice(vec2 c,vec2 h){ return mix(vec3(.5),hash32(c),1.0-smoothstep(.6,2.0,max(gp.x/h.x,gp.y/h.y))); }
// a cover of cast iron. f: from its middle, h: half its size (h.y 0: a round one)
void iron(vec2 f,vec2 h,float r,vec4 fin,inout Surf s){ bool ro=h.y<.01; float d=ro?h.x-length(f):min(h.x-abs(f.x),h.y-abs(f.y)),p=max(gp.x,gp.y),k=sat(d/p+.5); if(k<=0.0) return; float fine=1.0-smoothstep(.006,.03,p),a;
 if(ro){ float l=length(f),t=atan(f.y,f.x); a=step(.35,fract(l/.052))*step(.2,fract(t*1.273*floor(l/.052+1.0))); } else { vec2 g=fract((r<.5?f:vec2(f.x+f.y,f.x-f.y))/.045)-.5; a=step(max(abs(g.x),abs(g.y)),.33); }
 vec3 c=mix(vec3(.062,.058,.054),vec3(.115,.066,.040),smoothstep(.45,.75,fin.g))*(.7+.6*fin.r)*mix(1.0,.55+.75*a,fine)*mix(.22,1.0,smoothstep(.0,.014,d)); if(d>.024&&d<.031) c*=mix(1.0,.4,fine);
 s.alb=mix(s.alb,c,k); s.metal=.5*k; s.rough=mix(s.rough,.42,k); s.N=normalize(mix(s.N,vec3(0,1,0),k*.7)); }
// a drain in the gutter: iron bars over a dark hole
void drain(vec2 f,vec2 h,inout Surf s){ vec2 e=h-abs(f); float k=sat(min(e.x,e.y)/max(gp.x,gp.y)+.5); if(k<=0.0) return; float o=mix(sat((.0145-abs(fract(f.x/.048)-.5)*.048)/gp.x+.5),.5,smoothstep(.015,.045,gp.x)); if(min(e.x,e.y)<.035||abs(f.y)<.014) o=0.0;
 s.alb=mix(s.alb,mix(vec3(.085,.074,.064),vec3(.003),o),k); s.metal=.5*k*(1.0-o); s.rough=mix(s.rough,.5,k); }
// fallen leaves, every one turned another way. n: how many lie here, 0 to 1
void leaves(vec2 uv,float n,inout Surf s){ float p=max(gp.x,gp.y); if(n<.01) return; if(p>.05){ s.alb=mix(s.alb,vec3(.30,.15,.045),n*.13); return; }
 for(int i=0;i<2;i++){ vec2 q=uv/(i==0?.19:.13)+float(i)*7.3,c=floor(q); vec3 h=hash32(c+float(i)*31.0); float t=h.x*6.283,z=hash12(c*1.7+3.0); vec2 f=(q-c-.5-(h.yz-.5)*.42)*mat2(cos(t),sin(t),-sin(t),cos(t))*(i==0?.19:.13)/vec2(.050,.034); float d=1.0-f.x*f.x-abs(f.y)*(1.0+.35*abs(sin(f.x*7.0)));
  if(z<n&&d>-.5){ float k=sat(d*.03/p+.5); vec3 l=h.y<.4?vec3(.52,.30,.035):h.y<.72?vec3(.44,.145,.022):vec3(.19,.095,.035); s.alb=mix(s.alb*mix(1.0,.6,smoothstep(-.5,.0,d)),l*(.65+.6*h.z)*(abs(f.y)<.07?.65:1.0),k); s.rough=mix(s.rough,.6,k); s.N=normalize(s.N+vec3(h.y-.5,0,h.z-.5)*.8*k); } } }
// the stones along the edge of a pavement: their top (in_: metres from the edge) and the side they show the road (up)
void kerb(float al,float in_,bool up,float L,vec3 N,vec4 mid,vec4 fin,inout Surf s){ float len=uCity==0?1.0:.92,c=floor(al/len),j=len*.5-abs(al-(c+.5)*len),y=up?vP.y:.16; vec3 r=hash32(vec2(c,floor(L*7.0)+3.0)); float g=grain(10.0,.39,vec2(al,up?y:in_+.2)/.62,r.xy*5.0,.25,s);
 s.alb=(uCity==0?vec3(.285,.28,.265):uCity==1?vec3(.235,.232,.235):uCity==2?vec3(.335,.325,.31):vec3(.33,.30,.26))*g*(.78+.44*r.z)*(.72+.5*mid.r); if(up) s.N=normalize(N+(s.N-vec3(0,1,0))*.5); s.rough=.8;
 float ed=up?smoothstep(.112,.16,y):1.0-smoothstep(.0,.05,in_); /* feet and wheels have worn the edge round */
 if(uCity==3){ /* painted in turns, to be seen at night */ vec3 p=mod(c,2.0)<1.0?hash11(floor(L))<.62?vec3(.60,.40,.035):vec3(.60,.58,.53):vec3(.032); s.alb=mix(s.alb,p*(.75+.4*fin.g),smoothstep(.30,.50,fin.r*.5+mid.g*.35+r.z*.25-ed*.10)*.92); s.rough=.6; }
 s.alb*=(1.0+.22*ed)*(1.0-.62*line(j,.005,gp.x)); s.N=normalize(s.N+(up?vec3(0,1,0):-vec3(gW.x,0,gW.y))*ed*.85); if(up){ float d=1.0-smoothstep(.0,.085,y+.05*(fin.r-.5)); s.alb=mix(s.alb,uCity==3?vec3(.33,.225,.145):uCity==1?vec3(.045,.052,.022):vec3(.05,.047,.04),d*.72); }
 else s.alb*=1.0-.45*line(in_-.165,.007,gp.y); }
// a pavement. al: along it, in_: metres from its edge, wall: metres to the houses
void pavement(vec2 uv,float al,float in_,float wall,float L,float sd,vec4 mac,vec4 mid,vec4 fin,inout Surf s){ vec2 q=vec2(al,in_-.165),f,h,c; float S=floor(sd*97.0),die=hash11(S+.5),k,g; vec3 r,jo;
 if(uCity==0){ /* concrete bricks, 20 by 10 cm, in herringbone; a row of them across along the kerb; bands of another colour */
  if(q.y<.2){ c=vec2(floor(q.x/.1)+.5,-1.0); f=vec2(q.x-c.x*.1,q.y-.1); h=vec2(.05,.1); } else { c=floor(q/.1); float m=mod(c.x-c.y,4.0); bool lv=m<1.5; c=lv?vec2(c.x-m+1.0,c.y+.5):vec2(c.x+.5,c.y+(m>2.5?1.0:0.0)); f=q-c*.1; h=lv?vec2(.1,.05):vec2(.05,.1); }
  r=dice(c*2.0+S,h); g=grain(6.0,.42,uv/1.7,r.xy*3.0,.5,s); float b=q.y<.2||mod(c.x*.1+S,5.2)<1.0?1.0:0.0; s.alb=mix(vec3(.285,.278,.262),die<.4?vec3(.33,.185,.14):die<.75?vec3(.37,.30,.19):vec3(.15,.15,.15),b)*(.76+.48*r.z)*mix(1.0,g,.8); k=laid(f,h,.0022,.008,r,s); jo=vec3(.095,.09,.08);
  float e=min(al,L-al); if(L>12.0&&e>1.2&&e<4.0&&in_>.365&&in_<1.165){ /* yellow tiles with knobs tell the blind where the crossing is */ vec2 t=vec2(e-1.2,in_-.365),i=floor(t/.4),d=fract(t/.0667)-.5; r=hash32(i+S+floor(L)); g=grain(6.0,.42,uv/1.7,r.xy,.3,s); float l=length(d),n=1.0-smoothstep(.008,.03,max(gp.x,gp.y)); s.alb=vec3(.52,.36,.045)*(.7+.45*r.z)*mix(1.0,g,.7)*mix(1.0,.72+.42*smoothstep(.36,.28,l),n); k=laid(t-(i+.5)*.4,vec2(.2),.003,.008,r,s); vec2 o=d/max(l,.01)*smoothstep(.12,.30,l)*smoothstep(.38,.32,l)*n; s.N=normalize(s.N+vec3(gU.x*o.x+gW.x*o.y,0,gU.y*o.x+gW.y*o.y)*.8); } }
 else if(uCity==1){ /* flags of sandstone in courses of different width; one in nine is broken; moss in the joints */
  float u=al+S*.37,v=mod(u,2.4),n=v<.45?0.0:v<1.05?1.0:v<1.8?2.0:3.0; vec2 b=n<.5?vec2(0,.45):n<1.5?vec2(.45,1.05):n<2.5?vec2(1.05,1.8):vec2(1.8,2.4); float row=floor(u/2.4)*4.0+n,len=.58+.50*hash11(row*1.7+S),o=q.y+hash11(row*3.1+S)*len; c=vec2(row,floor(o/len)); f=vec2(v-(b.x+b.y)*.5,o-(c.y+.5)*len); h=vec2(b.y-b.x,len)*.5; r=dice(c+S,h);
  g=grain(6.0,.42,uv/2.6,r.xy*5.0,.6,s); vec4 z=texture(tNoise,uv*.47+r.xy); s.alb=mix(mix(vec3(.275,.243,.192),vec3(.225,.218,.21),r.x),vec3(.30,.232,.165),step(.84,r.y))*(.72+.52*r.z)*mix(1.0,g,.75)*(.78+.42*z.g); k=laid(f,h,.006,.022,r,s); if(r.x>.88) k*=1.0-.8*line(f.x*.6+f.y*(r.z-.5)*1.7+(z.r-.5)*.17,.004,max(gp.x,gp.y));
  jo=mix(vec3(.085,.074,.058),vec3(.046,.060,.016),smoothstep(.40,.58,mid.g*.7+fin.b*.3+.10*smoothstep(1.2,.0,wall))); }
 else if(uCity==2){ /* small stones of granite, laid in arcs; a row of larger ones along the kerb */
  if(q.y<.16){ c=vec2(floor(al/.2),-9.0); f=vec2(al-(c.x+.5)*.2,q.y-.08); h=vec2(.1,.08); } else { const float B=1.30,R=1.04; float o=q.y-.16,n=floor(o/B),x=o-(n+.5)*B,y=al-sqrt(R*R-x*x)+n*.043,a=asin(x/R)*R/.102; c.x=floor(y/.098); a+=.5*mod(c.x,2.0); c.y=floor(a); f=vec2(y-(c.x+.5)*.098,(a-c.y-.5)*.102); h=vec2(.049,.051); c.y+=n*41.0; }
  r=dice(c+S,h); g=grain(10.0,.39,uv/.61,r.xy,.3,s); s.alb=mix(mix(vec3(.275,.27,.265),vec3(.345,.318,.285),r.x),vec3(.185,.19,.205),step(.80,r.y))*(.72+.5*r.z)*mix(1.0,g,.8); k=laid(f,h,.0055,.030,r,s); s.rough=.62+.15*r.x; jo=mix(vec3(.13,.115,.095),vec3(.055,.068,.022),smoothstep(.56,.70,mid.g*.7+fin.b*.3+.12*smoothstep(1.0,.0,wall))); }
 else { /* tiles of cement, each with sixteen raised squares, two colours in turns; some are gone and nobody came to lay new ones; dust on everything */
  c=floor(q/.3); f=q-(c+.5)*.3; h=vec2(.15); r=dice(c+S,h); g=grain(6.0,.42,uv/1.5,r.xy*3.0,.4,s); vec3 a=die<.45?vec3(.36,.145,.085):die<.8?vec3(.42,.285,.070):vec3(.33,.295,.25),b=die<.6?vec3(.335,.32,.29):vec3(.36,.16,.10); float ch=mod(c.x+c.y,2.0),fd=smoothstep(.5,1.6,max(gp.x,gp.y)/.15); s.alb=mix(mix(a,b,ch),(a+b)*.5,fd)*(.70+.52*r.z)*mix(1.0,g,.7);
  vec2 e=abs(fract(f/.075)-.5)*.075,z=sat((e-.0305)/max(gp,vec2(.0015))+.5)*(1.0-smoothstep(.006,.022,gp)); float gr=max(z.x,z.y); s.alb*=1.0-.42*gr; k=laid(f,h,.004,.008,r,s); jo=vec3(.25,.17,.11);
  if(r.x>.965-.13*smoothstep(.50,.72,mid.b)){ vec2 i=h-abs(f); s.alb=vec3(.33,.225,.145)*(.6+.8*fin.r)*mix(1.0,.35,smoothstep(.030,.0,min(i.x,i.y))); s.N=normalize(vec3(fin.g-.5,1.6,fin.b-.5)); s.rough=.95; }
  s.alb=mix(s.alb,vec3(.37,.26,.17)*(.75+.5*fin.g),sat(.10+.62*smoothstep(.75,.0,wall+.5*(mid.r-.5))+.45*smoothstep(.55,.80,mid.g*.7+fin.r*.3)+gr*.25)); }
 s.alb=mix(jo*(.65+.7*fin.r),s.alb,k); s.rough=mix(.95,s.rough,k); s.alb*=(.70+.44*mac.r)*(.82+.32*mid.g);
 s.alb*=mix(uCity==3?.86:.58,1.0,smoothstep(.0,.55,wall+.35*(fin.r-.5))); if(uCity==1||uCity==2) s.alb=mix(s.alb,vec3(.05,.062,.020),smoothstep(.20,.02,wall)*smoothstep(.45,.62,mid.b*.5+fin.g*.5)*.7);
 if(uCity==0){ vec2 u=uv*1.9,i=floor(u); vec3 z=hash32(i+9.0); if(z.x>.80) s.alb*=1.0-.34*smoothstep(.055,.035,length(u-i-.2-.6*z.yz)*.53)*(1.0-smoothstep(.02,.05,gp.x)); } /* chewing gum */
 { float b=uCity==1?6.1:9.0,i=floor(al/b); vec3 z=hash32(vec2(i,S+5.0)); if(z.x<.42) iron(vec2(al-(i+.3+.4*z.y)*b,uCity==1?wall-.62:in_-mix(.85,1.5,z.z)),uCity==1?vec2(.19,0):uCity==2?vec2(.30,0):vec2(.31,.23),z.z,fin,s); } /* covers over pipes; in Carillon the round lids of the coal holes in front of the houses */
 leaves(uv,uYear.y*.62*smoothstep(.40,.72,mid.b*.55+fin.g*.25+.35*smoothstep(1.0,.0,wall)),s); }
// what the edges of a road look like, after its asphalt and its paint. old: a street of setts or flags, without paint
void road(vec2 uv,float L,float w,float sd,vec4 mac,vec4 mid,vec4 fin,bool old,inout Surf s,inout float pud){ float a=vS.y+w*.5,side=step(w*.5,a),g=min(a,w-a),al=vS.x,ci=uCity==0?.30:uCity==1?.27:.34,die=hash11(floor(L*3.0)+sd); s.N=normalize(s.N+vec3(gW.x,0,gW.y)*vS.y/w*.09); /* higher in the middle */
 if(uCity!=3){ if(g<ci+gp.y){ Surf t=s; vec3 r; float k; t.metal=0.0;
   if(uCity==0){ k=grain(4.0,.238,uv/2.7,vec2(0),.4,t); t.alb=vec3(.215,.21,.195)*k*(.7+.5*mid.r)*(1.0-.6*line((fract(al/3.0)-.5)*3.0,.005,gp.x)); }
   else { float b=uCity==1?.135:.113,l=uCity==1?.23:.128,n=floor(g/b),x=al/l+.5*n; vec2 c=vec2(floor(x),n+side*7.0),h=vec2(l,b)*.5; r=dice(c+floor(L),h); k=grain(10.0,.39,uv/.61,r.xy,.3,t); t.alb=(uCity==1?vec3(.155,.155,.165):mix(vec3(.275,.27,.262),vec3(.21,.212,.222),r.x))*k*(.7+.5*r.z); k=laid(vec2((x-c.x-.5)*l,g-(n+.5)*b),h,.006,.032,r,t); t.alb=mix(vec3(.055,.05,.04),t.alb,k); }
   float in1=sat((ci-g)/gp.y+.5); t.alb*=mix(.62,1.0,smoothstep(.0,.16,g)); s.alb=mix(s.alb,t.alb,in1); s.N=normalize(mix(s.N,t.N,in1)); s.rough=mix(s.rough,t.rough,in1); s.alb*=1.0-.55*line(g-ci,.007,gp.y); }
  if(uCity<2&&!old){ /* yellow lines: nobody may park here */ float y=(uCity==0?step(die,.62):step(die,.46))*step(5.5,min(al,L-al)),b=line(g-ci-.17,.042,gp.y); if(uCity==1||die<.3) b=max(b,line(g-ci-.33,.042,gp.y)); s.alb=mix(s.alb,vec3(.50,.32,.025)*(.7+.4*fin.g),b*y*smoothstep(.24,.52,fin.r*.55+mid.g*.4+mac.r*.2)*.9); } }
 else { /* sand blown to the sides, and a film of it on everything */ vec4 n=texture(tNoise,vec2(al*.045,side*.5+.2)); float z=smoothstep(-.35,.45,.20+1.5*n.r*n.g-g*.9+.35*(fin.r-.5)); s.alb=mix(s.alb,vec3(.355,.245,.155)*(.62+.45*fin.g+.3*texture(tNoise,uv*2.3).r),max(z*.88,.20*smoothstep(.35,.75,mid.g))); s.rough=mix(s.rough,.95,z); s.N=normalize(s.N+vec3(fin.g-.5,0,fin.b-.5)*z*.5); }
 if(L>18.0){ float x=al/23.0+side*.37; drain(vec2((fract(x)-.5)*23.0,g-.225),vec2(.31,.195),s); }
 if(uCity==0&&!old){ float x=floor(al/17.0); vec3 z=hash32(vec2(x,floor(sd*3.0)+side*3.0+floor(L))); if(z.x<.5&&g>1.2){ vec2 f=vec2(al-(x+.3+.4*z.y)*17.0,g-mix(1.5,w*.44,z.z)); iron(vec2(abs(f.x)-.31,f.y),vec2(.30,.30),z.z,fin,s); } }
 leaves(uv,uYear.y*.55*smoothstep(2.6,.1,g)*smoothstep(.40,.66,mid.b*.6+fin.g*.4),s); }
// the yards behind the houses: stones, gravel or beaten earth, and grass where nobody walks
void yard(vec2 uv,float sd,vec4 mac,vec4 mid,vec4 fin,inout Surf s){ float a=floor(fract(sd*91.7)*6.0)*.5236,p; vec2 q=uv*mat2(cos(a),sin(a),-sin(a),cos(a)); gU=vec2(cos(a),sin(a)); gW=vec2(-sin(a),cos(a)); gp=max((abs(dFdx(q))+abs(dFdy(q)))*.7,vec2(5e-4)); p=max(gp.x,gp.y);
 vec4 z=texture(tNoise,uv*.017+sd*.37),y=texture(tNoise,uv*.079+sd*.11); float m=z.g*.50+y.r*.38+fin.g*.12,lo=uCity==0?.60:uCity==1?.535:uCity==2?.44:.40,hi=uCity==0?.66:uCity==1?.575:uCity==2?.515:.63,gr=smoothstep(hi-.015,hi+.015,m),ea=smoothstep(lo-.020,lo+.020,m+(mid.r-.5)*.10);
 vec3 r; float g,k; if(ea<1.0){ /* laid */
  if(uCity==0){ vec2 c=floor(q/2.4); r=dice(c+floor(sd*50.0),vec2(1.2)); g=grain(4.0,.238,uv/2.7,r.xy*3.0,.5,s); s.alb=vec3(.225,.222,.205)*g*(.74+.5*r.z); k=laid(q-(c+.5)*2.4,vec2(1.2),.012,.03,r,s); s.alb=mix(mix(vec3(.05,.047,.04),vec3(.055,.085,.022),smoothstep(.42,.6,mid.b)),s.alb,k); worn(q,.62,mac,s); }
  else if(uCity==3){ vec2 h=vec2(.115,.0575),c; c.y=floor(q.y/.115); c.x=floor(q.x/.23+.5*mod(c.y,2.0)); vec2 f=vec2((q.x/.23+.5*mod(c.y,2.0)-c.x-.5)*.23,q.y-(c.y+.5)*.115); r=dice(c+floor(sd*50.0),h); g=grain(6.0,.42,uv/1.5,r.xy*3.0,.5,s); s.alb=mix(vec3(.31,.125,.070),vec3(.36,.20,.12),r.x)*g*(.7+.55*r.z); k=laid(f,h,.004,.012,r,s); s.alb=mix(vec3(.24,.165,.105),s.alb,k); s.alb=mix(s.alb,vec3(.36,.255,.165)*(.75+.5*fin.g),.18+.5*smoothstep(.42,.68,mid.g)); }
  else { vec2 t=q/2.3; vec3 c=texture(tCol,vec3(t,uCity==1?26.0:10.0),uMip.x).rgb,n=texture(tNor,vec3(t,uCity==1?26.0:10.0),uMip.x).rgb; g=luma(c); s.N=normalize(vec3((n.x*2.0-1.0)*1.1,1.0,-(n.y*2.0-1.0)*1.1)); s.rough=n.z; s.alb=mix(c,vec3(g),.35)*(uCity==1?1.0:1.25); if(uCity==1) s.alb=mix(s.alb,vec3(.045,.062,.018)*(.6+.8*fin.r),.75*smoothstep(.11,.05,g)*smoothstep(.36,.58,mid.b)*(1.0-smoothstep(.03,.12,p))); } }
 if(ea>0.0&&gr<1.0){ /* loose: cinders, gravel or earth */ float l=uCity<2?10.0:13.0; vec3 c=texture(tCol,vec3(uv/(uCity<2?1.9:3.0),l),uMip.x).rgb,n=texture(tNor,vec3(uv/(uCity<2?1.9:3.0),l),uMip.x).rgb; vec3 e=mix(c,vec3(luma(c)),uCity==1?.7:.3)*(uCity==0?vec3(.80,.77,.70):uCity==1?vec3(.50,.48,.46):uCity==2?vec3(1.0,.95,.88):vec3(1.55,1.24,.92)); s.alb=mix(s.alb,e,ea); s.N=normalize(mix(s.N,vec3((n.x*2.0-1.0)*1.2,1.0,-(n.y*2.0-1.0)*1.2),ea)); s.rough=mix(s.rough,.92,ea); }
 if(gr>0.0){ const mat2 R_=mat2(.8,.6,-.6,.8); vec3 c=texture(tCol,vec3(uv/2.4,12.0),uMip.x).rgb,d=texture(tCol,vec3(R_*uv/8.7+.4,12.0),uMip.x).rgb,n=texture(tNor,vec3(uv/2.4,12.0),uMip.x).rgb; float v=max(.02,luma(textureLod(tCol,vec3(.5,.5,12.0),99.0).rgb)); vec3 t=mix(uTurf*(uCity==3?vec3(1.25,.95,.80):vec3(1)),vec3(.13,.115,.045),.45*smoothstep(.45,.7,y.b))*mix(luma(c),luma(d),.4)/v*(.7+.55*mid.g); s.alb=mix(s.alb,t,gr); s.N=normalize(mix(s.N,vec3((n.x*2.0-1.0)*.8,1.0,-(n.y*2.0-1.0)*.8),gr)); s.rough=mix(s.rough,.9,gr); }
 s.alb*=(.70+.46*mac.r)*(.84+.28*mid.g); leaves(uv,uYear.y*.5*smoothstep(.40,.66,mid.b*.6+fin.g*.4),s); }
// what this city lays itself; false: the ground is made as everywhere
bool town(int k,vec2 uv,float L,float w,float sd,vec3 N,vec4 mac,vec4 mid,vec4 fin,float pg,inout Surf s,inout float pud){ if(k==6){ yard(uv,sd,mac,mid,fin,s); pud=smoothstep(.62,.72,pg*.7+mid.r*.4); return true; } bool ring=k==4||k==15&&w<0.0; if(!ring&&!(k==5&&sd>.5)) return false;
 if(k==5){ kerb(L-vS.x,0.0,true,L,N,mid,fin,s); return true; } if(vS.y<.165){ kerb(vS.x,vS.y,false,L,N,mid,fin,s); return true; }
 pavement(uv,vS.x,vS.y,abs(w)-vS.y,L,sd,mac,mid,fin,s); pud=smoothstep(.72,.82,pg*.72+mid.r*.38); return true; }
`;
