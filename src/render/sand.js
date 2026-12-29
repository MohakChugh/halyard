// Sand as it lies in dunes: one description for the ground of a land and for what the wind has heaped up against walls, so nobody can see where one ends and the other begins.
export const SAND = /* glsl */`
// p: a place on the map, fp: metres of ground in a pixel, damp: 0 dry to 1 wet, n: the way it faces (gets the ripples), ro: how rough. Gives its colour
vec3 sandy(vec2 p,float fp,float damp,inout vec3 n,out float ro){ vec2 q=p-uSand.xy; vec4 ns=texture(tNoise,p/430.0),nt=texture(tNoise,p/61.0),gm=texture(tNoise,q*.19),gn=texture(tNoise,q*2.3),gd=texture(tNoise,q*.043);
 vec3 c=vec3(.62,.345,.140)*(.86+.28*ns.b)*(.94+.12*nt.g); const vec2 u=vec2(.94,.34); float slip=smoothstep(.905,.845,n.y),a=dot(q,u),b=dot(q,vec2(-u.y,u.x)); a+=.55*sin(b*.31)+.35*sin(b*.83+a*.21)+12.8*(ns.g-.5);
 float h=a*38.0+2.0*sin(b*2.1)+7.0*(gm.r-.5)+16.0*(gd.b-.5),k1=smoothstep(.10,.03,fp)*(1.0-slip)*(1.0-.8*damp)*smoothstep(.22,.50,gd.r+.25*gm.a),k2=smoothstep(1.1,.35,fp)*(1.0-.6*slip); h+=.45*sin(h); // ripples a hand wide with a slow and a steep side, that run together here and there; low waves of two metres
 vec2 t=u*(cos(h)*.30*k1+cos(a*2.9)*.075*k2); c*=1.0+.10*sin(h)*k1+.05*sin(a*2.9)*k2; c=mix(c,c*vec3(.80,.74,.70),k1*smoothstep(.50,.86,gm.b)*.30); // the dark grains lie where the wind has sorted them
 if(slip>.01){ float w=smoothstep(.5,.12,fp)*slip; vec2 e=vec2(b*.21,a*.030); vec4 s=texture(tNoise,e),s2=texture(tNoise,e*3.1+.4); c*=1.0+((s.r-.5)*.26+(s2.g-.5)*.16)*w; t+=vec2(-u.y,u.x)*((s.g-.5)*.34+(s2.r-.5)*.24)*w; } // on the steep side it has run down in tongues
 c*=1.0+((gn.r-.5)*.34*smoothstep(.035,.008,fp)+(gm.g-.5)*.16)*(1.0-.5*damp); c*=mix(vec3(1),vec3(.43,.42,.43),damp); ro=mix(.93,.42,damp*damp); n=normalize(n-vec3(t.x,0,t.y)); return c; }
`;
