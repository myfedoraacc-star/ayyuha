//! GLSL: procedural noise, softbox key light, bump mapping, instance scattering, roughness variation, water refraction,
//! practical lights, volumetric steam, depth of field, bloom and colour grade. HALL is defined for the Trap Museum.
pub const COMMON: &str = r#"precision highp float; precision highp sampler2DShadow;
uniform float t; uniform vec3 hub; uniform vec3 cam; uniform vec3 theme; uniform float lit; uniform float omen;
#ifdef HALL
const vec3 FOG = vec3(.016,.075,.092);
#else
const vec3 FOG = vec3(.017,.036,.055);
#endif
const vec3 LAMP[4] = vec3[4](vec3(-5.2,3.4,2.6), vec3(5.2,3.4,2.6), vec3(-5.2,3.4,-4.6), vec3(5.2,3.4,-4.6));
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return noise(p)*.55+noise(p*2.1+7.)*.3+noise(p*4.3+3.)*.15; }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float n=dot(i,vec3(1.,57.,113.));
  return mix(mix(mix(h1(n),h1(n+1.),f.x),mix(h1(n+57.),h1(n+58.),f.x),f.y),mix(mix(h1(n+113.),h1(n+114.),f.x),mix(h1(n+170.),h1(n+171.),f.x),f.y),f.z); }
// A leg bends at the knee, 0.4 below the hip.
vec3 knee(vec3 l,inout vec3 n,float b){ if(b<=0.) return l; b*=smoothstep(-.34,-.46,l.y); float s=sin(b), c=cos(b); l.y+=.4; l.yz=vec2(l.y*c+l.z*s,l.z*c-l.y*s); l.y-=.4; n.yz=vec2(n.y*c+n.z*s,n.z*c-n.y*s); return l; }
#ifdef HALL
// The softbox: a wide panel over the exhibit in view. Its reflection blurs with the surface's roughness.
const vec2 PANEL = vec2(1.7,.85);
float softbox(vec3 p,vec3 r,float ro){ if(r.y<.02) return 0.; vec3 c=vec3(hub.x-.5,5.2,3.0); vec3 h=p+r*(c.y-p.y)/r.y; vec2 q=abs(h.xz-c.xz)-PANEL; float e=.12+ro*2.6;
  return (1.-smoothstep(-e,e,q.x))*(1.-smoothstep(-e,e,q.y))*(1.-.62*ro); }
vec3 around(vec3 p,vec3 r,float ro){ float az=atan(r.x,r.z), e=.10+ro*.9; float col=smoothstep(.45-e*2.,.45+e*2.,sin(az*3.+p.x*1.7+r.y*.6)); float mid=exp(-r.y*r.y*5.);
  vec3 c=mix(vec3(.20,.165,.13),vec3(.018,.030,.034),smoothstep(-.25-e,.05+e,r.y)); return mix(c,vec3(1.15,.80,.50),col*mid*.80*(1.-.45*ro)); }
float keylight(vec3 p,vec3 n){ vec3 c=vec3(hub.x-.5,5.2,3.0); float s=0.; for(int i=0;i<4;i++){ vec3 l=c+vec3((float(i&1)*2.-1.)*1.,0.,(float(i>>1)*2.-1.)*.5)-p; float d=dot(l,l); s+=max(dot(n,l)/sqrt(d),0.)/d; } return s*5.2; }
#ifdef ROOM
// -1 the bare bulb, 0 the desk lamp, 1 the window. theme says which are there: lamp, coffee, window.
#define NEAR(x) 0.
vec3 lantern(float i){ return i<-.5?vec3(.7,3.33,.6):i<.5?vec3(-.95,1.56,.75):vec3(-4.2,2.8,.6); }
vec3 warmth(float i){ return i<-.5?vec3(1.,.60,.30)*3.1*(.97+.03*sin(t*2.)):i<.5?vec3(1.,.70,.36)*1.5*theme.x:vec3(.34,.50,.82)*2.6*theme.z; }
#else
#define NEAR(x) round((x)/3.)
vec3 lantern(float i){ return vec3(clamp(i,-3.,3.)*3.,2.55,-1.30); }
vec3 warmth(float i){ return vec3(1.,.56,.24); }
#endif
#endif
// Night sky. omen 1 adds the aurora, 2 the eclipse.
vec3 sky(vec3 d){
#ifdef HALL
  return vec3(.010,.017,.020)+vec3(.02,.03,.03)*max(d.y,0.)+vec3(1.,.93,.82)*softbox(hub,d,.15)*1.6;
#endif
  float y=max(d.y,0.);
  vec3 c=mix(FOG*1.15,vec3(.006,.022,.050),smoothstep(0.,.4,y));
  c+=vec3(.012,.045,.055)*fbm(d.xz/(y+.25)*1.6+t*.02)*smoothstep(.0,.3,y);
  if(omen>0.){ float x=d.x*3.+sin(d.x*5.+t*.15)*.5; float b=fbm(vec2(x*1.6,t*.07)); float band=smoothstep(.07,.2,y)*smoothstep(.7,.24,y);
    c+=band*pow(b,2.)*(.6+.4*sin(x*18.+t*.6))*mix(vec3(.1,.9,.5),vec3(.4,.3,1.),smoothstep(.3,.7,y))*1.5*min(omen,1.); }
  vec3 m=normalize(vec3(-.235,.225,-1.)); float a=distance(d,m);
  if(omen>=2.) c+=vec3(1.,.82,.4)*(smoothstep(.014,.0,abs(a-.05))*3.+.06/(1.+a*a*60.))*step(.042,a);
  else c+=vec3(.55,.8,.85)*(smoothstep(.036,.032,a)*.8+.035/(1.+a*a*90.));
  return c;
}
uniform mat4 svp; uniform sampler2DShadow moon;
#ifdef HALL
#ifdef ROOM
const vec3 MOON = vec3(.42,.80,.62);
#else
const vec3 MOON = vec3(-.28,.84,.46);
#endif
#else
const vec3 MOON = vec3(-.46,.74,.49);
#endif
float shade(vec3 w,vec3 n){ vec4 s=svp*vec4(w+n*.05,1.); vec3 q=s.xyz*.5+.5; if(any(greaterThan(abs(q-.5),vec3(.499)))) return 1.; q.z-=.0006;
  float o=0.; for(int i=0;i<4;i++) o+=texture(moon,q+vec3(float(i&1)-.5,float(i>>1)-.5,0.)*.0008); return o*.25; }
#ifdef HALL
vec3 fog(vec3 c,vec3 w){ float d=distance(w,cam); return mix(c,FOG*(1.+w.y*.04),1.-exp(-d*d*.00042)); }
#else
const vec3 WARM = vec3(1.,.57,.25);
// Mist lies on the ground and thins out higher up. Close to a lamp it glows.
vec3 fog(vec3 c,vec3 w,bool halo){ vec3 r=w-cam; float d=length(r); r/=d; float dy=w.y-cam.y, a=exp(-.30*max(cam.y,0.)), b=exp(-.30*max(w.y,0.)); float low=abs(dy)>.05?d*(a-b)/(.30*dy):d*a;
  c=mix(c,FOG*1.25,1.-exp(-low*.020-d*d*.00024));
  if(halo) for(int i=0;i<4;i++){ vec3 l=LAMP[i]-cam; vec3 q=l-r*clamp(dot(l,r),0.,d); c+=WARM*.020/(dot(q,q)+.10); } return c; }
vec3 fog(vec3 c,vec3 w){ return fog(c,w,true); }
// Light that spills out of the library door, the cafe and the lab once each is lit.
const vec4 SPILL[3] = vec4[3](vec4(0.,2.1,-8.6,1.), vec4(-9.9,1.5,1.7,6.), vec4(12.2,2.3,-3.9,3.));
const vec3 SPILT[3] = vec3[3](vec3(1.,.62,.28)*1.5, vec3(1.,.50,.24)*1.7, vec3(.30,.75,.72)*1.2);
float ggx(vec3 n,vec3 v,vec3 l,float ro){ float h=max(dot(n,normalize(v+l)),0.), a=ro*ro; float q=h*h*(a*a-1.)+1.; return a*a/(q*q*3.14); }
// Everything outdoors is lit here. ro: roughness, f0: mirror strength, wrap: how far light bleeds round soft things.
vec3 night(vec3 w,vec3 n,vec3 v,vec3 tone,float ro,vec3 f0,float wrap,float sh){
  vec3 fr=f0+(1.-f0)*pow(1.-max(dot(n,v),0.),5.)*(1.-ro), c=tone*mix(vec3(.030,.034,.040),vec3(.085,.115,.150),n.y*.5+.5);
  c+=(tone*max(dot(n,MOON),0.)*vec3(.34,.47,.62)+fr*min(ggx(n,v,MOON,ro),4.)*.10)*sh;
  for(int i=0;i<4;i++){ vec3 l=LAMP[i]-w; float d=dot(l,l); l/=sqrt(d); float k=max((dot(n,l)+wrap)/(1.+wrap),0.); c+=(tone*k+fr*min(ggx(n,v,l,ro),9.)*k*.35)*WARM*11./(1.2+d); }
  for(int i=0;i<3;i++){ vec3 l=SPILL[i].xyz-w; float d=dot(l,l); if(d>160.||lit<SPILL[i].w-1.) continue; l/=sqrt(d); float k=max((dot(n,l)+max(wrap,.25))/(1.+max(wrap,.25)),0.); c+=(tone*k+fr*min(ggx(n,v,l,ro),4.)*k*.2)*SPILT[i]*smoothstep(SPILL[i].w-1.,SPILL[i].w,lit)*4.5/(1.+d); }
  vec3 l=vec3(0.,2.4,0.)-w; c+=tone*(max(dot(n,normalize(l)),0.)*.8+.2)*theme*3./(1.5+dot(l,l));
  vec3 r=reflect(-v,n); return c+fr*mix(FOG*1.6,vec3(.012,.026,.050),smoothstep(-.1,.5,r.y))*(1.-.6*ro);
}
#endif
"#;

pub const SCENE_VS: &str = r#"
layout(location=0) in vec3 p; layout(location=1) in vec4 n; layout(location=2) in vec4 c;
uniform mat4 vp, m; uniform float flip; uniform vec3 coat; uniform vec2 fx; out vec3 w; out vec3 lo; out vec3 nn; flat out vec4 col; flat out float kind;
void main(){ lo=p*40.; vec3 nl=n.xyz;
#ifndef HALL
  lo=knee(lo,nl,fx.x);
#endif
  w=(m*vec4(lo,1.)).xyz; nn=mat3(m)*nl; kind=floor(n.w*127.+.5); float g=floor(c.a*255.+.5); col=vec4(g==250.?c.rgb*coat:c.rgb,g>200.?-1.:g); gl_Position=vp*vec4(w.x,w.y*flip,w.z,1.); }"#;
pub const SCENE_FS: &str = r#"
in vec3 w; in vec3 lo; in vec3 nn; flat in vec4 col; flat in float kind; uniform float flip; uniform vec2 fx; uniform vec3 coat; uniform mat4 m; out vec4 o;
// Carved surfaces, as a height in metres over the wall: 1 stone blocks, 2 brick, 3 slates, 4 wood grain, 5 bark and leaves.
float relief(vec2 u,out float id){
  if(kind<2.5){ vec2 s=kind<1.5?vec2(1.15,.52):vec2(.44,.155); float r=floor(u.y/s.y); vec2 q=vec2(u.x/s.x+.5*mod(r,2.),u.y/s.y), f=abs(fract(q)-.5)*s; id=h2(floor(q)+kind);
    float e=kind<1.5?.03:.013; return smoothstep(0.,e,min(s.x*.5-f.x,s.y*.5-f.y))*(kind<1.5?.030:.013)+id*(kind<1.5?.010:.004)+noise(u*(kind<1.5?9.:22.))*.004; }
  if(kind<3.5){ float r=floor(u.y/.3); vec2 q=vec2(u.x/.38+.5*mod(r,2.),u.y/.3), f=fract(q); id=h2(floor(q)); return (1.-f.y)*.035*smoothstep(0.,.05,min(f.x,1.-f.x))+id*.006; }
  if(kind<4.5){ id=noise(u*vec2(3.,.6)); return noise(u*vec2(38.,2.4))*.010; }
  id=noise(u*5.); return noise(u*7.)*.10+noise(u*17.)*.045; }
#ifdef HALL
void main(){
  if(flip<0.&&w.y<0.) discard;
  vec3 n=normalize(nn), v=normalize(cam-w), tone=col.rgb, c; float gold=fx.x;
#ifndef ROOM
  if(kind>21.5){ // Old plaster at the back of a niche, washed by a small lamp hidden in the top of the arch.
    vec2 u=vec2(w.x-(floor(w.x/3.)*3.+1.5),w.y); float a=fbm(u*2.3+floor(w.x/3.)*7.), b=fbm(u*9.+3.); vec2 g=u-vec2(0.,3.42); float d=dot(g,g);
    float beam=smoothstep(1.15,.25,abs(g.x)/(.35-g.y*.42)); float scallop=1./(.32+d*.62); float edge=smoothstep(1.10,.72,length(vec2(u.x,max(u.y-2.3,0.))));
    vec3 pl=mix(vec3(.34,.23,.15),vec3(.20,.16,.12),smoothstep(.35,.7,a))*(.78+.4*b);
    c=pl*vec3(1.,.66,.34)*(scallop*(.30+1.15*beam)+.05)*(.35+.65*edge)+pl*vec3(.03,.05,.055); o=vec4(fog(c,w),1.); return; }
#endif
  if(col.a>=0.&&gold<.5){ o=vec4(fog(tone*1.75+fx.y*vec3(.5,.05,.02),w),1.); return; }
  // Surface: grain, depth of the bumps, roughness, metal. Everything below is noise, so nothing repeats.
  float fr=9., dp=.10, ro=.55, me=0.; vec3 q=lo;
  float a=n3(lo*2.3), b=n3(lo*6.1+a*2.);
#ifdef ROOM
  if(kind<1.5){ dp=.05; ro=.85; }
#else
  if(kind<1.5){ dp=.22; ro=.8; }
#endif
  else if(kind<6.5){ float vein=pow(1.-abs(sin((lo.x+lo.y*.7+lo.z*.4)*2.4+a*5.+b*1.6)),7.); tone=mix(tone*(.72+.4*a),vec3(.20,.19,.18),vein*.55); ro=.30+.25*b; dp=.05; }
  else if(kind<7.5){ me=1.; ro=.20+.38*a*b*1.6; fr=9.; dp=.022; tone=mix(vec3(.86,.54,.22),vec3(.42,.25,.11),smoothstep(.45,.85,b+a*.3)*.7);
#ifndef ROOM
    vec2 e=vec2(w.x-(floor(w.x/3.)*3.+1.5)+.14,w.y-.6); if(abs(w.z-.645)<.02&&abs(e.x)<.47){ float row=floor(e.y/.075), hit=step(abs(fract(e.y/.075)-.5),.20)*step(.32,h2(vec2(floor(e.x/.028),row+floor(w.x))))*step(abs(e.x),row>0.?.30:.38-.05*mod(row,2.))*step(abs(e.y),.13); tone*=1.-.72*hit; ro+=.3*hit; }   // an engraved label, too far off to read
#endif
  }
  else if(kind<8.5){ q=lo*vec3(1.,1.,.12); fr=30.; dp=.14; ro=.42+.3*b; tone*=.65+.6*n3(q*22.); }
  else if(kind<9.5){ fr=42.; dp=.16; ro=.75; tone*=.7+.5*b; }
  else if(kind<10.5){ me=1.; ro=.24+.34*b; fr=14.; dp=.03; tone*=.75+.4*a; tone=mix(tone,vec3(.20,.09,.045),smoothstep(.62,.85,n3(lo*8.)+.12*a)*.55); }
  else if(kind<11.5){ ro=.16+.18*a; fr=5.; dp=.012; }
  else if(kind>16.5){ ro=.42; fr=16.; dp=.03; float r=length(lo.xz); tone=mix(tone,vec3(.16,.075,.03),max(smoothstep(.66,.78,n3(lo*13.)+.10*a),smoothstep(.80,.97,r))*.9); tone*=.80+.25*n3(vec3(atan(lo.x,lo.z)*14.,lo.y*2.,0.)); }   // ripe, spotted, brown at the tips
  else { ro=.7; fr=26.; dp=.03; tone*=.86+.2*b; }
  tone=mix(tone,vec3(1.,.70,.24),gold); me=mix(me,1.,gold); ro=mix(ro,.16+.24*a,gold);
  // Bump: tilt the normal along the slope of the same noise, in the object's own space.
  dp*=1.-smoothstep(.15,.7,length(fwidth(q))*fr);   // bumps finer than a pixel would only sparkle
  const float e=.03; float h0=n3(q*fr); vec3 g=vec3(n3((q+vec3(e,0.,0.))*fr),n3((q+vec3(0.,e,0.))*fr),n3((q+vec3(0.,0.,e))*fr))-h0; g=normalize(mat3(m)[0])*g.x+normalize(mat3(m)[1])*g.y+normalize(mat3(m)[2])*g.z;
  n=normalize(n-(g-n*dot(g,n))*dp*6.);
  if(kind<1.5){ float id; vec2 u=vec2(w.x,w.y); float h=relief(u,id); tone*=(.7+.5*id)*(.5+.5*smoothstep(0.,.03,h)); }
  float sh=mix(.25,1.,shade(w,normalize(nn))); vec3 f0=mix(vec3(.045),tone,me), r=reflect(-v,n); float fr0=pow(1.-max(dot(n,v),0.),5.); vec3 F=f0+(1.-f0)*fr0*(1.-ro);
  vec3 dif=tone*(1.-me);
  c=dif*mix(vec3(.030,.045,.050),vec3(.060,.090,.10),n.y*.5+.5)+f0*vec3(.03,.045,.05);
  c+=F*me*around(w,r,ro)*(1.35+.5*gold);
  c+=(dif*keylight(w,n)*sh+F*softbox(w,r,ro)*2.6*sh)*vec3(1.,.94,.84);
  float ex=mix(260.,14.,ro);
  for(int i=-1;i<=1;i++){ float k=NEAR(w.x)+float(i); if(abs(k)>3.) continue; vec3 l=lantern(k)-w; float d=dot(l,l); vec3 ld=l/sqrt(d); float fl=.93+.07*sin(t*3.+k*4.); 
    c+=(dif*max(dot(n,ld),0.)*2.6+F*pow(max(dot(r,ld),0.),ex)*(2.+10.*(1.-ro)))*warmth(k)*fl/(.35+d); }
#ifndef ROOM
  float ex0=clamp(floor(w.x/3.)*3.+1.5,-7.5,7.5); vec3 l=vec3(ex0,1.7,-1.75)-w; float d=dot(l,l); c+=dif*warmth(0.)*max(dot(n,l/sqrt(d))*.5+.5,0.)*.55/(.5+d);
#endif
  c+=fr0*vec3(.05,.11,.12)*(1.-ro)+fx.y*vec3(.55,.06,.02);
  o=vec4(fog(c,w),1.);
}
#else
// A room behind the glass: where the view ray meets its walls, lit by a lamp inside.
vec3 room(vec3 n,vec3 v,float on,vec3 tint){
  vec3 tx=normalize(cross(vec3(0.,1.,0.),n)), d=vec3(-dot(v,tx),-v.y,dot(v,n)); float u=dot(w,tx); vec3 size=vec3(1.9,1.8,2.4); vec2 mid=vec2(-13.,1.7); float shelf=0.;
  if(w.z<-9.5&&abs(w.x)<7.){ shelf=abs(w.x)<1.2?.2:1.; size=abs(w.x)<1.2?vec3(4.2,5.,3.4):vec3(3.2667,4.6,2.6); mid=vec2(abs(w.x)<1.2?0.:4.9,2.9); }
  else if(w.x>7.){ vec2 c=w.x>17.?vec2(21.,-17.):vec2(13.,-9.5); mid=vec2(dot(c,tx.xz),2.4); size=vec3(2.1,3.4,3.); }
  else if(w.z>-5.){ size=vec3(4.6,3.1,3.2); mid=vec2(n.z>.5?-9.2:1.2,1.55); shelf=.2; }
  else if(n.x>.5){ size.x=1.8; mid.x=9.2; }
  vec2 cell=round((vec2(u,w.y)-mid)/size.xy); vec3 p=vec3(vec2(u,w.y)-mid-cell*size.xy,0.), hs=vec3(size.xy*.5,size.z); float id=h2(cell+floor(w.xz*.02)*3.+n.xz*7.);
  vec3 k; k.xy=(hs.xy-p.xy*sign(d.xy))/(abs(d.xy)+1e-4); k.z=size.z/max(d.z,1e-3);
  float t0=min(k.x,min(k.y,k.z)); vec3 q=p+d*t0; bool back=k.z<=t0, side=k.x<=t0; vec2 a=back?q.xy:side?q.zy:q.xz;
  vec3 wall=mix(vec3(.55,.44,.32),mix(vec3(.30,.40,.42),vec3(.58,.34,.26),h1(id*31.)),.55*(1.-shelf)); if(!back&&!side) wall=q.y>0.?vec3(.50,.46,.40):vec3(.22,.13,.08);
  if((back||side)&&shelf>.2){ float r=floor((a.y+hs.y)/.36), b=floor(a.x/.055+h1(r)*9.); float f=fract((a.y+hs.y)/.36), tall=.62+.3*h2(vec2(b,r)); vec3 book=mix(vec3(.30,.09,.06),mix(vec3(.08,.16,.18),vec3(.42,.31,.14),h2(vec2(b,r)+4.)),h2(vec2(r,b))); wall=f<.10?vec3(.20,.11,.06):f<tall?book*(.6+.4*step(.18,fract(a.x/.055+h1(r)*9.))):vec3(.05,.03,.02); }
  else if(back&&id>.35){ vec2 f=abs(a-vec2((h1(id*7.)-.5)*.7,.18))-vec2(.24,.17); float e=max(f.x,f.y); wall=e<-.025?mix(vec3(.10,.15,.17),vec3(.60,.45,.24),noise(a*9.+id*40.)):e<0.?vec3(.12,.07,.04):wall; if(a.y<-hs.y+.55) wall=vec3(.16,.09,.06); }
  vec3 lamp=vec3((h1(id*19.)-.5)*size.x*.4,hs.y*.62,size.z*.45), l=lamp-q; vec3 c=wall*tint*((1.8+2.2*shelf)/(.30+dot(l,l))+.16); vec3 g=lamp-p; g-=d*max(dot(g,d),0.); c+=tint*.045/(dot(g,g)+.012);
  float cut=h1(id*53.); if(shelf<.2&&cut>.35){ float e=abs(p.x)-mix(.44,.16,cut); float fold=.7+.3*sin(p.x*70.); c=mix(c,tint*mix(vec3(.36,.22,.12),vec3(.16,.24,.26),h1(id*5.))*fold*(.55+.25*p.y),smoothstep(-.01,.01,e)); }
  c=min(c,vec3(2.4))*(shelf>.5?2.3:shelf>.1?3.0:2.0); return on*(c+tint*vec3(.34,.24,.12)*step(.1,shelf));   // lit windows are the reward: they must glow
}
void main(){
  if(flip<0.&&w.y<.0) discard;
  vec3 n=normalize(nn), v=normalize(cam-w), c; vec3 tone=col.rgb; float dist=distance(w,cam);
  if(col.a>=0.){
    float on=col.a<.5?1.:smoothstep(col.a-1.,col.a,lit);
    on*=1.-.5*step(.985,h1(floor(t*14.)+col.a))*step(.5,col.a)*step(on,.999);
    if(kind>19.5){ float l=dot(col.rgb,vec3(.33)); vec3 tint=mix(vec3(l),col.rgb,.62); vec2 b=(vec2(noise(w.xy*1.7+w.z*1.3),noise(w.xy*1.7+9.))-.5)*.05; vec3 r=reflect(-v,normalize(n+vec3(b,0.)));   // old glass is never quite flat
      c=(abs(n.y)<.5&&on>.01?room(n,v,on,tint):vec3(0.))+vec3(.006,.010,.014); float fr=.05+.95*pow(1.-max(dot(n,v),0.),5.); c+=fr*sky(vec3(r.x,abs(r.y),r.z))*1.6;
      for(int i=0;i<4;i++) c+=WARM*fr*pow(max(dot(r,normalize(LAMP[i]-w)),0.),420.)*9.; }
    else c=col.rgb*(.035+on*1.7);
  } else if(kind>20.5){
    // Far towers: rows of windows, a few of them lit, all of it half lost in the haze.
    vec2 u=vec2(abs(n.z)>.5?w.x:w.z,w.y)/vec2(.62,.95), f=abs(fract(u)-.5); vec2 id=floor(u); float on=step(.80,h2(id+floor(w.z)*.1))*step(.45,h2(floor(id/vec2(5.,3.))+3.)); float pane=step(f.x,.30)*step(f.y,.34)*step(abs(n.y),.5);
    c=vec3(.020,.030,.040)*(.8+.4*noise(w.xy*.5))*(1.-.5*pane)+pane*on*mix(vec3(1.,.62,.30),vec3(.55,.75,.85),step(.72,h2(id+9.)))*(.10+.24*h2(id+5.));
    float far=1.-exp(-dist*.030); o=vec4(mix(c,FOG*(1.5-.035*min(w.y,24.)),far*(1.-.55*pane*on)),1.); return;
  } else {
    float ro=.72, wrap=0.; vec3 f0=vec3(.04);
    if(kind>.5&&kind<5.5&&flip>0.&&dist<34.){
      vec3 a=abs(n), tx=a.y>.72?vec3(1,0,0):normalize(cross(vec3(0,1,0),n)), ty=a.y>.72?vec3(0,0,1):cross(n,tx);
      vec2 u=vec2(a.y>.72?w.x:(a.x>a.z?w.z:w.x),a.y>.72?w.z:w.y); float id,z; float h=relief(u,id);
      vec2 sg=vec2(a.y>.72?1.:sign(a.x>a.z?tx.z:tx.x),1.); float e=.012; float far=smoothstep(34.,9.,dist);
      n=normalize(n-(tx*sg.x*(relief(u+vec2(e,0.),z)-h)+ty*(relief(u+vec2(0.,e),z)-h))/e*.85*far);
      tone*=mix(1.,.72+.5*id,.75*far); if(kind<2.5) tone*=mix(1.,.45+.55*smoothstep(.0,kind<1.5?.030:.013,h),far);
      tone=mix(tone,vec3(dot(tone,vec3(.33))),.22);
    }
    // Rain runs down walls in streaks, and pools where the stone is flat.
    float streak=noise(vec2((w.x+w.z)*3.1,w.y*.35))*noise(vec2((w.x-w.z)*11.,w.y*.8)); float wet=max(smoothstep(.55,.9,n.y),smoothstep(.22,.5,streak)*.7);
    if((kind<4.5||kind==7.)&&flip>0.){ tone*=1.-.38*wet; ro=mix(ro,.24,wet*(.5+.5*noise(w.xz*2.3+w.y))); tone*=.82+.36*fbm(vec2(w.x+w.z,w.y)*.55); tone*=1.-.35*smoothstep(1.1,0.,w.y)*fbm(w.xz*2.+w.y*3.); }
    if(kind==7.){ ro=.34; f0=vec3(.09); }
    else if(kind==9.){ vec2 q=vec2(atan(lo.x,lo.z)*2.2,lo.y)*46.; tone*=.80+.28*n3(lo*7.)+.10*sin(q.x*5.)*sin(q.y*5.)*smoothstep(12.,4.,dist); ro=.62; wrap=.25; }
    else if(kind==13.){ tone=mix(vec3(.72,.50,.38),vec3(.30,.17,.11),h1(coat.r*91.+coat.g*37.)*.8); ro=.5; wrap=.40; }
    else if(kind==14.){ tone=mix(vec3(.030,.022,.018),vec3(.17,.085,.040),pow(h1(coat.b*77.+coat.r*13.),2.)); tone*=.55+.9*n3(vec3(lo.x*60.,lo.y*9.,lo.z*60.)); ro=.40; wrap=.2; }
    else if(kind==15.){ float k=h1(coat.g*63.+coat.b*29.); tone=k<.3?vec3(.52,.34,.06):k<.55?vec3(.42,.06,.05):k<.8?vec3(.42,.38,.31):vec3(.07,.15,.24); tone*=.72+.35*step(.5,fract(lo.y*24.+n3(lo*40.)*.25)); ro=.85; wrap=.35; }
    else if(kind==16.){ ro=.20; f0=vec3(.05); }
    else if(kind==5.){ tone*=.8; wrap=.3; ro=.6; }
    c=night(w,n,v,tone,ro,f0,wrap,shade(w,normalize(nn)));
    if(kind==16.){ for(int i=0;i<4;i++){ vec3 l=LAMP[i]-w; float d=dot(l,l); c+=tone*WARM*max(-dot(n,l/sqrt(d)),0.)*5./(1.2+d); } }   // a lamp shines through the cloth
    c*=.62+.38*smoothstep(0.,1.2,w.y+.35);
  }
  o=vec4(fog(c,w,flip>0.),1.);
}
#endif"#;

pub const FLOOR_VS: &str = r#"
uniform mat4 vp; out vec3 w;
void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; w=vec3(q.x*70.,0.,q.y*70.-20.); gl_Position=vp*vec4(w,1.); }"#;
pub const FLOOR_FS: &str = r#"
in vec3 w; uniform sampler2D refl; uniform vec2 res; out vec4 o;
vec2 drops(vec2 p){ vec2 g=vec2(0.); for(int k=0;k<2;k++){ vec2 q=p*(1.4+float(k)*.7)+float(k)*5.3, i=floor(q), f=fract(q)-.5; float h=h2(i+float(k)); float a=fract(t*.8+h);
    vec2 r=f-(vec2(h1(h*9.),h1(h*17.))-.5)*.5; float d=length(r); g+=r/(d+.01)*sin((d-a*.45)*60.)*smoothstep(.07,0.,abs(d-a*.45))*(1.-a); } return g; }
#ifdef HALL
vec3 mirror(vec2 uv,vec2 g,float s){ vec3 c=vec3(0.); for(int i=0;i<6;i++){ float k=(float(i)-2.5)/2.5; c+=texture(refl,uv+g+vec2(k*s*.25,k*s)).rgb; } return c/6.; }
void main(){
  vec3 v=normalize(cam-w), c; vec2 uv=gl_FragCoord.xy/res; float sh=mix(.3,1.,shade(w,vec3(0.,1.,0.)));
#ifdef ROOM
  // Floorboards, waxed unevenly. Past the edge of the room there is nothing.
  vec2 u=vec2(w.x*.42+h1(floor(w.z*3.1))*3.,w.z*3.1); vec2 id=floor(u), f=fract(u); float gap=smoothstep(.0,.05,min(f.y,1.-f.y))*smoothstep(.0,.008,min(f.x,1.-f.x));
  float a=noise(vec2(w.x*2.2+h2(id)*40.,w.z*46.)), b=fbm(w.xz*.9+3.); vec3 tone=mix(vec3(.13,.065,.032),vec3(.24,.13,.062),h2(id)*.6+a*.4)*(.35+.65*gap)*(.75+.5*b);
  float ro=clamp(.22+.6*b,.1,.8); vec2 g=(vec2(noise(u*vec2(9.,3.)),noise(u*vec2(9.,3.)+5.))-.5)*.005; vec3 n=normalize(vec3(g.x*4.,1.,g.y*4.));
  c=tone*(keylight(w,n)*sh*.55+.05); for(int i=-1;i<=1;i++){ vec3 l=lantern(float(i))-w; float d=dot(l,l); c+=tone*warmth(float(i))*2.6*max(l.y/sqrt(d),0.)/(.6+d); }
  float fr=.04+.96*pow(1.-max(v.y,0.),5.); c=mix(c,mirror(uv,g,mix(.004,.05,ro)),clamp(fr+.10,0.,.8)*(1.-.7*ro)*gap);
  vec2 e=abs(w.xz-vec2(.3,.1))-vec2(4.8,3.5); float out_=max(e.x,e.y); c=mix(c,vec3(.010,.017,.020)+mirror(uv,g,.03)*.10,smoothstep(-.02,.02,out_));
  o=vec4(c,1.); return;
#endif
  if(w.z>1.84&&w.z<3.&&abs(w.x)<10.08){
    // Water: the view bends at the rippled surface and lands on the mosaic under it.
    vec2 p=w.xz; float e=.02; float h0=noise(p*4.+t*.5)+.5*noise(p*9.-t*.7); vec2 g=(vec2(noise((p+vec2(e,0.))*4.+t*.5)+.5*noise((p+vec2(e,0.))*9.-t*.7),noise((p+vec2(0.,e))*4.+t*.5)+.5*noise((p+vec2(0.,e))*9.-t*.7))-h0)/e*.022+drops(p*.7)*.05;
    vec3 n=normalize(vec3(-g.x,1.,-g.y)); vec3 rd=refract(-v,n,.75); vec2 b=p+rd.xz*(.42/max(-rd.y,.15));
    vec2 q=b*8.5; vec2 id=floor(q); vec2 f=abs(fract(q)-.5); float gr=smoothstep(.5,.42,max(f.x,f.y)); float k=h2(id);
    vec3 tile=mix(mix(vec3(.022,.095,.110),vec3(.075,.215,.215),k),vec3(.36,.26,.12),step(.975,h2(id+7.)))*(.35+.65*gr)*(.75+.5*fbm(b*1.3));
    float ca=pow(1.-abs(noise(b*6.+t*.45)-noise(b*6.4-t*.4+9.)),22.); ca*=.45+.9*noise(b*1.7-t*.15);
    c=tile*(keylight(w,vec3(0.,1.,0.))*sh*.8+.10)*(.80+1.5*ca*sh);
    for(int i=-1;i<=1;i++){ vec3 l=lantern(NEAR(w.x)+float(i))-w; c+=tile*warmth(0.)*1.6*max(normalize(l).y,0.)/(1.+dot(l,l)); }
    c*=exp(-vec3(1.5,.35,.30)*.42/max(-rd.y,.3));
    float fr=.03+.97*pow(1.-max(dot(n,v),0.),5.); c=mix(c,mirror(uv,g*vec2(.10,.16),.004)+vec3(1.,.94,.84)*softbox(w,reflect(-v,n),.05)*2.2,clamp(fr*1.6+.05,0.,.94));
  } else {
    // Marble tiles. Polish varies, so the reflection is sharp in places and soft in others.
    vec2 u=w.xz; vec2 id=floor(u), f=abs(fract(u)-.5); float line=smoothstep(.488,.5,max(f.x,f.y)); float ck=mod(id.x+id.y,2.); vec2 s=u*1.7+h2(id)*31.;
    float a=fbm(s), vein=pow(1.-abs(sin((s.x+s.y*.6)*2.2+a*7.)),9.); vec3 tone=mix(vec3(.050,.066,.070),vec3(.42,.40,.36),ck); tone=mix(tone*(.75+.5*a),ck>.5?vec3(.16,.15,.14):vec3(.34,.27,.14),vein*.5)*(1.-.7*line);
    float ro=clamp(.10+.75*fbm(u*.9+3.),.08,.8); vec2 g=(vec2(noise(u*14.),noise(u*14.+5.))-.5)*.004*(1.+ro); vec3 n=normalize(vec3(g.x*4.,1.,g.y*4.));
    c=tone*(keylight(w,n)*sh+.05);
    for(int i=-1;i<=1;i++){ vec3 l=lantern(NEAR(w.x)+float(i))-w; c+=tone*warmth(0.)*2.6*max(normalize(l).y,0.)/(.6+dot(l,l)); }
    float fr=.05+.95*pow(1.-max(v.y,0.),5.); c=mix(c,mirror(uv,g,mix(.002,.045,ro)),clamp(fr+.16,0.,.8)*(1.-.65*ro)*(1.-line)); c+=vec3(1.,.94,.84)*softbox(w,reflect(-v,n),ro)*fr*3.*sh;
  }
  o=vec4(fog(c,w),1.);
}
#else
// Stone setts in running bond: x height, y how deep in a joint, zw which stone.
vec4 setts(vec2 p){ vec2 s=vec2(.62,.34); float r=floor(p.y/s.y); vec2 q=vec2(p.x/s.x+.5*mod(r,2.)+.13*h1(r),p.y/s.y), id=floor(q), f=(.5-abs(fract(q)-.5))*s; float e=min(f.x,f.y); return vec4(smoothstep(0.,.030,e)*.9+h2(id)*.25+noise(p*17.)*.10,smoothstep(.018,.004,e),id); }
void main(){
  vec3 v=normalize(cam-w); float r=length(w.xz), dist=distance(w,cam), near=smoothstep(26.,7.,dist);
  vec4 s=setts(w.xz); const float e=.012; vec2 slope=vec2(setts(w.xz+vec2(e,0.)).x-s.x,setts(w.xz+vec2(0.,e)).x-s.x)/e*.022*near;
  float low=fbm(w.xz*.30+2.); float pud=smoothstep(.50,.60,low+(.5-s.x)*.10*near);   // water stands in the low places, and in the joints around them
  vec3 base=mix(vec3(.115,.118,.120),vec3(.175,.160,.140),h2(s.zw+3.))*(.62+.55*h2(s.zw))*(.75+.5*fbm(w.xz*1.7)); base*=1.-.62*s.y*near; base=mix(base*.62,vec3(.022,.026,.030),pud*.85);
  vec2 g=drops(w.xz)*.030*pud+(vec2(noise(w.xz*3.+t*.4),noise(w.xz*3.-t*.4+9.))-.5)*.012*pud; vec3 n=normalize(vec3(-slope.x*(1.-pud)-g.x,1.,-slope.y*(1.-pud)-g.y));
  float ro=mix(.30+.25*h2(s.zw+7.),.05,pud), sh=shade(w,vec3(0.,1.,0.));
  vec3 c=night(w,n,v,base,max(ro,.16),vec3(.03),0.,sh)*mix(1.,.5,pud);
  vec2 uv=gl_FragCoord.xy/res, bend=vec2(n.x,-n.z)*.055; vec3 rf=vec3(0.); float a=mix(.050,.0025,pud), j=(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)*(1.-pud);
  for(int i=0;i<9;i++){ float k=(float(i)-4.+j)/4.; rf+=texture(refl,clamp(uv+bend+vec2(k*a*.10,k*a),.002,.998)).rgb; } rf/=9.;
  float fr=.03+.97*pow(1.-max(dot(n,v),0.),5.); c=mix(c,rf*1.15,clamp(mix(.13,.40,pud)+fr*mix(.55,1.,pud),0.,.92)*(1.-.6*s.y*near*(1.-pud)));
  o=vec4(fog(c,w),1.);
}
#endif"#;

// Translucent gems and the glass dome: refracted sky and lamps, tinted, with a bright rim.
pub const GEM_FS: &str = r#"
in vec3 w; in vec3 lo; in vec3 nn; flat in vec4 col; flat in float kind; uniform float flip; uniform vec3 tint; uniform float glow, alpha, back; out vec4 o;
vec3 world(vec3 d){ vec3 c=sky(vec3(d.x,abs(d.y),d.z)); float a=atan(d.x,d.z);
  c+=vec3(1.,.62,.32)*smoothstep(.75,1.,sin(a*7.+.6))*smoothstep(.34,.0,abs(d.y-.12))*.75;
  c+=vec3(.2,.9,.85)*smoothstep(.86,1.,sin(a*11.+2.))*smoothstep(.3,.0,abs(d.y+.1))*.6; return c; }
void main(){
  if(flip<0.&&w.y<0.) discard;
  vec3 v=normalize(cam-w), n=normalize(nn); if(dot(n,v)<0.) n=-n;
  float f=pow(1.-max(dot(n,v),0.),3.);
  vec3 a=refract(-v,n,.72), b=refract(-v,n,.70); vec3 inside=vec3(world(a).rg,world(b).b);
#ifndef HALL
  if(alpha<.2) inside=mix(vec3(dot(inside,vec3(.33))),inside,.35);   // the dome is thin glass, not a gem
#endif

  vec3 deep=tint*tint; vec3 c=inside*deep*2.0+deep*(.14+.40*pow(max(dot(n,v),0.),2.))*glow;
  c=mix(c,world(reflect(-v,n))*mix(vec3(1.),tint,.6)+deep*.35*glow,.08+.6*f);
  c+=pow(max(dot(reflect(-v,n),normalize(vec3(-.35,.8,.5))),0.),50.)*1.6;
  if(back>.5) c*=.5;
  o=vec4(fog(c,w),clamp(alpha+f*.35,0.,1.));
}"#;

pub const SKY_VS: &str = r#"
out vec2 q; void main(){ q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; gl_Position=vec4(q,1.,1.); }"#;
pub const SKY_FS: &str = r#"
in vec2 q; uniform vec3 right, up, fwd; uniform vec2 fov; uniform float flip; out vec4 o;
void main(){ vec3 d=normalize(fwd+right*q.x*fov.x+up*q.y*fov.y); d.y*=flip; o=vec4(sky(d),1.); }"#;

// Rain (lines) and sparks (points), placed from the vertex number alone.
pub const RAIN_VS: &str = r#"
uniform mat4 vp; uniform float fall; out vec3 a;
void main(){ float i=float(gl_VertexID/2), e=float(gl_VertexID&1); vec3 p=vec3(h1(i)*34.-17., mod(h1(i+.37)*15.-fall*(12.+4.*h1(i+.71)),15.), h1(i+.13)*30.-20.);
  p.y+=e*.42; p.x+=e*.05; a=vec3(.40,.52,.62)*(.09+.10*h1(i+.9)); vec3 d=normalize(p-cam);
  for(int k=0;k<4;k++){ vec3 l=LAMP[k]-p; float q=dot(l,l); a+=vec3(1.,.66,.36)*(.05+.95*pow(max(dot(l/sqrt(q),d),0.),6.))*.55/(q+.4); }
  gl_Position=vp*vec4(p,1.); }"#;
pub const RAIN_FS: &str = "in vec3 a; out vec4 o; void main(){ o=vec4(a,1.); }";
pub const SPARK_VS: &str = r#"
uniform mat4 vp; uniform float charge, burst, px; uniform vec3 tint; out vec3 k;
void main(){ float i=float(gl_VertexID), a=h1(i)*6.283, b=h1(i+.5); vec3 g=hub, p;
  if(i<90.){ p=vec3(hub.x+cos(a+t*.05)*(1.5+b*9.),.3+mod(h1(i+.2)*5.+t*.12,5.),sin(a+t*.05)*(1.5+b*9.)); k=mix(
#ifdef ROOM
    vec3(1.,.8,.5)*.25
#else
    theme
#endif
    ,vec3(1.,.75,.4),step(.6,b))*.5*(.5+.5*sin(t*1.5+i)); }
  else if(burst<1.){ vec3 d=normalize(vec3(cos(a),h1(i+.8)*1.7-.6,sin(a))); p=g+d*(1.-pow(1.-burst,3.))*(1.+b*3.6)-vec3(0.,burst*burst*1.5,0.); k=tint*2.2*pow(1.-burst,1.5); }
  else { float s=fract(h1(i+.3)+t*.9); float r=(1.-s)*(1.6+b*2.2); p=g+vec3(cos(a+s*7.)*r,(b-.5)*r*1.4,sin(a+s*7.)*r); k=tint*1.6*charge*s; }
  gl_Position=vp*vec4(p,1.); gl_PointSize=px*(.5+b)/gl_Position.w; }"#;
pub const SPARK_FS: &str = "in vec3 k; out vec4 o; void main(){ float d=length(gl_PointCoord-.5); o=vec4(k*smoothstep(.5,.0,d),1.); }";

pub const BLUR_FS: &str = r#"
in vec2 q; uniform sampler2D src, depth; uniform vec2 step_; uniform float cut, corners, asp; out vec4 o;
float lin(vec2 u){ float z=texture(depth,u).r*2.-1.; return 2.*.2*140./(140.2-z*139.8); }
// Corners and recesses: nearby pixels that stand in front of this one take light away. Kept in alpha, and smoothed by the second pass.
float open_(vec2 u){ float d=lin(u); if(d>60.) return 1.; float occ=0., rad=.55/d; float spin=2.4*.25*mod(floor(gl_FragCoord.y)+2.*floor(gl_FragCoord.x),4.);   // four turns, which the vertical blur averages out
  for(int i=0;i<12;i++){ float a=spin+float(i)*2.4, r=rad*(.12+.88*float(i)/12.); float z=d-lin(u+vec2(cos(a),sin(a)*asp)*r); occ+=smoothstep(.02,.14,z)*smoothstep(1.1,.35,z); } return 1.-min(occ/12.*1.25,.72); }
void main(){ vec2 u=q*.5+.5; vec4 c=vec4(0.); float s=0.; for(int i=-5;i<=5;i++){ float w=exp(-float(i*i)*.08); vec4 x=min(texture(src,u+step_*float(i)),vec4(6.)); if(cut>0.) x.rgb*=smoothstep(cut,cut+.7,max(x.r,max(x.g,x.b))); c+=x*w; s+=w; } o=c/s;
  if(corners>.5){ float a=0.; for(int i=-1;i<=1;i++) a+=open_(u+step_*float(i)); o.a=a/3.; } }"#;
// Depth of field, bloom, tone curve, colour grade, vignette.
pub const POST_FS: &str = r#"
in vec2 q; uniform sampler2D sharp, soft, bloom, depth; uniform float focus, dof, flash; uniform vec3 tint; out vec4 o;
float lin(vec2 u){ float z=texture(depth,u).r*2.-1.; return 2.*.2*140./(140.2-z*139.8); }
void main(){ vec2 u=q*.5+.5; float d=lin(u); float k=clamp(abs(d-focus)/d*dof,0.,1.); if(d>110.) k*=.2;   // the sky stays sharp
  vec3 c=mix(texture(sharp,u).rgb,texture(soft,u).rgb,smoothstep(.12,.75,k));
  float bright=max(c.r,max(c.g,c.b)); c*=mix(1.,texture(soft,u).a,smoothstep(1.1,.35,bright));
  c+=texture(bloom,u).rgb*.85+tint*flash;
  c*=1.35; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2));
  float l=dot(c,vec3(.3,.59,.11)); c*=mix(vec3(.90,1.02,1.07),vec3(1.06,1.,.90),smoothstep(.12,.72,l)); c=mix(vec3(l),c,1.10);   // grade: teal shadows, amber lights
  c*=1.-.32*dot(q,q)*.5; c+=(h2(gl_FragCoord.xy+fract(t)*61.)-.5)*.018; o=vec4(c,1.); }"#;

/// Leaves and flowers, scattered by instance number: ivy on the museum's columns, litter on the ground, some afloat.
pub const LEAF_VS: &str = r#"
uniform mat4 vp; out vec2 q; out vec3 w; out vec3 nn; flat out vec4 k;
const vec2 Q[6] = vec2[6](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1));
void main(){ float i=float(gl_InstanceID), a=h1(i)*6.283, b=h1(i+.37), d=h1(i+.71); q=Q[gl_VertexID]; vec3 c, x, y; float s=.05+.045*d; float fall=0., deep=1.;
#ifdef HALL
  if(i<1500.){ float col=mod(i,7.)-3.; float up=pow(b,.8)*3.1; float th=mix(-.35,3.5,h1(i+.13)); float r=.218+.055*d*(.4+.6*noise(vec2(up*3.,th*2.+col))); if(noise(vec2(up*1.7+col*9.,th*1.5))<.34) r=0.; c=vec3(col*3.+cos(th)*r,.45+up,-1.86+sin(th)*r); vec3 n=vec3(cos(th),.25+.3*sin(t*.8+i),sin(th)); y=normalize(vec3(sin(a)*.5,-1.,cos(a)*.3)); x=normalize(cross(n,y)); y=cross(x,n); s*=.80; deep=.35+.65*smoothstep(.215,.26,r); fall=-1.; }
  else if(i<1690.){ c=vec3(b*20.-10.,.012,d<.45?.85+h1(i+.9)*.65:3.3+h1(i+.9)*2.); x=vec3(cos(a),.12,sin(a)); y=vec3(-sin(a),.1,cos(a)); }
  else { c=vec3(mod(b*20.+t*.05,20.)-10.,.006+.004*sin(t+i),1.95+d*.95); a+=t*.1; x=vec3(cos(a),0.,sin(a)); y=vec3(-sin(a),0.,cos(a)); }
#else
  const vec2 T[5]=vec2[5](vec2(-7.4,-6.3),vec2(7.6,-5.4),vec2(8.7,-1.8),vec2(-13.2,3.6),vec2(8.6,3.4)); vec2 o=T[gl_InstanceID%5];
  if(gl_InstanceID>=300){ vec3 n=normalize(vec3(cos(a)*sqrt(1.-(2.*b-1.)*(2.*b-1.)),2.*b-1.,sin(a)*sqrt(1.-(2.*b-1.)*(2.*b-1.)))); float e=h1(i+.29), f=h1(i+.83);
    if(gl_InstanceID<8300){ // Five round clumps to a crown, as in campus.sculta, each tree turned its own way.
      const vec4 B[5]=vec4[5](vec4(0.,2.5,0.,.88),vec4(.58,2.12,-.15,.62),vec4(-.55,2.18,.18,.60),vec4(.08,2.,.55,.52),vec4(-.1,2.75,-.5,.50)); const float R[5]=float[5](.349,2.443,4.363,1.222,3.491);
      int q=e<.36?0:e<.55?1:e<.73?2:e<.87?3:4; float th=R[gl_InstanceID%5], y=B[q].w*mix(.86,1.32,f*f); vec3 p=B[q].xyz+n*y; c=vec3(o.x+p.x*cos(th)+p.z*sin(th),p.y,o.y+p.z*cos(th)-p.x*sin(th)); n=normalize(c-vec3(o.x,2.2,o.y)+n*.4); fall=h1(float(gl_InstanceID%5)*3.7+1.)*.9; deep=mix(.5,1.,f)*(.55+.45*smoothstep(1.5,2.8,p.y)); }
    else { vec3 p=vec3((b-.5)*2.4,.12+.62*e,(d-.5)*.62); n=normalize(vec3(p.x*.2,(p.y-.3)*2.2,p.z*4.)); c=vec3(gl_InstanceID%2==0?-5.9:5.9,0.,-9.6)+p+n*.05; deep=.35+.65*e; }
    c+=vec3(sin(t*1.1+c.x*1.3),.4*sin(t*1.7+i),cos(t*.9+c.z))*.018*(c.y-.3); s=.055+.045*d;
    vec3 z=normalize(vec3(h1(i+.11)-.5,-.55,h1(i+.19)-.5)); n=normalize(n+vec3(h1(i+.41)-.5,h1(i+.47)*.5,h1(i+.59)-.5)*1.1); x=normalize(cross(n,z)); y=cross(x,n);
    w=c+x*q.x*s+y*q.y*s*1.45; nn=n; k=vec4(h1(i+.5)*.89,h1(i+.6),fall,deep); gl_Position=vp*vec4(w,1.); return; }
  float r=.35+2.5*b*b; c=vec3(o.x+cos(a)*r,.015,o.y+sin(a)*r); float e=d*6.283; x=vec3(cos(e),.1,sin(e)); y=vec3(-sin(e),.12,cos(e)); s*=1.5;
#endif
  w=c+x*q.x*s+y*q.y*s*1.3; nn=normalize(cross(y,x)); if(nn.y<-.2) nn=-nn; k=vec4(h1(i+.5)*(fall<0.?.915:1.),h1(i+.6),fall<0.?fall:1.,deep); gl_Position=vp*vec4(w,1.); }"#;
pub const LEAF_FS: &str = r#"
in vec2 q; in vec3 w; in vec3 nn; flat in vec4 k; out vec4 o;
void main(){ vec3 c; if(k.x>.90){ float a=atan(q.y,q.x); if(length(q)>.62+.3*cos(a*5.)) discard; c=mix(vec3(.75,.05,.04),vec3(1.,.55,.10),smoothstep(.28,.1,length(q))); }
  else { if(abs(q.x)>(1.-q.y*q.y)*.62) discard; c=mix(vec3(.018,.060,.020),vec3(.085,.140,.030),k.y);
#ifndef HALL
    vec3 dry=mix(vec3(.24,.075,.02),vec3(.36,.20,.035),k.y); c=k.w>=1.&&k.z>=1.?dry:mix(mix(vec3(.022,.060,.026),vec3(.075,.125,.032),k.y),dry,step(k.x,k.z*.55));
#endif
    c*=.7+.5*smoothstep(.0,.12,abs(q.x)); }
  vec3 n=normalize(nn);
#ifdef HALL
  float s=mix(.3,1.,shade(w,n)); vec3 l=c*(keylight(w,n)*s*vec3(1.,.94,.84)+vec3(.05,.07,.07)); for(int i=-1;i<=1;i++){ vec3 d=lantern(NEAR(w.x)+float(i))-w; float q=dot(d,d); l+=c*warmth(0.)*(abs(dot(n,d/sqrt(q)))*2.4+.3)/(.35+q); } l*=k.w<1.||k.z<0.?k.w:1.; l+=pow(max(dot(reflect(-normalize(cam-w),n),normalize(vec3(.2,.9,.5))),0.),24.)*.10*s;
#else
  vec3 v=normalize(cam-w); if(dot(n,v)<0.) n=-n; vec3 l=night(w,n,v,c*k.w,.38,vec3(.04),.25,k.w*shade(w,n)); for(int i=0;i<4;i++){ vec3 d=LAMP[i]-w; float q=dot(d,d); l+=c*k.w*vec3(.95,.80,.30)*max(-dot(n,d/sqrt(q)),0.)*6./(1.2+q); }   // thin leaves let light through
#endif
  o=vec4(fog(l,w),1.); }"#;
/// Steam: big soft puffs, each cut out of moving noise, that widen and thin as they rise.
pub const STEAM_VS: &str = r#"
uniform mat4 vp; uniform float px; out float a; flat out float s;
void main(){ float i=float(gl_VertexID), b=h1(i+.2); float g=fract(t*(.05+.05*b)+h1(i)); vec3 p;
#ifdef ROOM
  p=vec3(-3.95+(h1(i+.4)-.5)*.2,1.15+g*1.1,.35+(h1(i+.8)-.5)*.8); a=.55;
#elif defined(HALL)
  p=vec3(hub.x+(h1(i+.4)-.5)*9.,.05+g*2.1,2.42+(h1(i+.8)-.5)*.8); a=.34;
#else
  const vec3 V[5]=vec3[5](vec3(-10.6,3.6,-1.6),vec3(-15.,13.7,-10.8),vec3(-11.2,13.7,-9.6),vec3(3.9,.05,3.6),vec3(-8.6,3.6,-2.2)); p=V[gl_VertexID%5]+vec3(g*.9,g*2.6,0.); a=.55;
#endif
  p.x+=sin(t*.4+i)*.25*g; s=i; a*=sin(g*3.1416)*(1.-g*.4); gl_Position=vp*vec4(p,1.); gl_PointSize=min(px*
#ifdef ROOM
    (1.6+4.*g)
#else
    (5.+13.*g)
#endif
    /gl_Position.w,900.); }"#;
pub const STEAM_FS: &str = r#"
in float a; flat in float s; out vec4 o;
void main(){ vec2 q=gl_PointCoord*2.-1.; float d=1.-smoothstep(.1,1.,length(q)); float n=fbm(q*1.6+vec2(s*3.7,t*.25+s)); o=vec4(vec3(.62,.72,.72)*a*d*smoothstep(.30,.78,n)*.55,1.); }"#;

/// Shadows of the key light. The campus never moves, so its map is drawn once; the museum's is drawn every frame.
pub const MOON_VS: &str = "layout(location=0) in vec3 p; uniform mat4 m; uniform vec2 fx; void main(){ vec3 l=p*40.;\n#ifndef HALL\n vec3 n=vec3(0.); l=knee(l,n,fx.x);\n#endif\n gl_Position=svp*m*vec4(l,1.); }";
pub const MOON_FS: &str = "void main(){}";
