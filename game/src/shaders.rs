//! GLSL: procedural noise, softbox key light, bump mapping, instance scattering, roughness variation, water refraction,
//! practical lights, volumetric steam, depth of field, bloom and colour grade. HALL is defined for the Trap Museum.
pub const COMMON: &str = r#"precision highp float; precision highp sampler2DShadow;
uniform float t; uniform vec3 hub; uniform vec3 cam; uniform vec3 theme; uniform float lit; uniform float omen;
const vec3 FOG = vec3(.016,.075,.092);
const vec3 LAMP[4] = vec3[4](vec3(-5.2,3.4,2.6), vec3(5.2,3.4,2.6), vec3(-5.2,3.4,-4.6), vec3(5.2,3.4,-4.6));
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return noise(p)*.55+noise(p*2.1+7.)*.3+noise(p*4.3+3.)*.15; }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float n=dot(i,vec3(1.,57.,113.));
  return mix(mix(mix(h1(n),h1(n+1.),f.x),mix(h1(n+57.),h1(n+58.),f.x),f.y),mix(mix(h1(n+113.),h1(n+114.),f.x),mix(h1(n+170.),h1(n+171.),f.x),f.y),f.z); }
#ifdef HALL
// The softbox: a wide panel over the exhibit in view. Its reflection blurs with the surface's roughness.
const vec2 PANEL = vec2(1.7,.85);
float softbox(vec3 p,vec3 r,float ro){ if(r.y<.02) return 0.; vec3 c=vec3(hub.x-.5,5.2,3.0); vec3 h=p+r*(c.y-p.y)/r.y; vec2 q=abs(h.xz-c.xz)-PANEL; float e=.12+ro*2.6;
  return (1.-smoothstep(-e,e,q.x))*(1.-smoothstep(-e,e,q.y))*(1.-.62*ro); }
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
vec3 fog(vec3 c,vec3 w){ float d=distance(w,cam); return mix(c,FOG*(1.+w.y*.04),1.-exp(-d*d*.00042)); }
"#;

pub const SCENE_VS: &str = r#"
layout(location=0) in vec3 p; layout(location=1) in vec4 n; layout(location=2) in vec4 c;
uniform mat4 vp, m; uniform float flip; uniform vec3 coat; out vec3 w; out vec3 lo; out vec3 nn; flat out vec4 col; flat out float kind;
void main(){ lo=p*40.; w=(m*vec4(lo,1.)).xyz; nn=mat3(m)*n.xyz; kind=floor(n.w*127.+.5); float g=floor(c.a*255.+.5); col=vec4(g==250.?c.rgb*coat:c.rgb,g>200.?-1.:g); gl_Position=vp*vec4(w.x,w.y*flip,w.z,1.); }"#;
pub const SCENE_FS: &str = r#"
in vec3 w; in vec3 lo; in vec3 nn; flat in vec4 col; flat in float kind; uniform float flip; uniform vec2 fx; uniform mat4 m; out vec4 o;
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
  else if(kind<7.5){ me=1.; ro=.30+.30*a; fr=9.; dp=.05; tone*=.8+.3*b; }
  else if(kind<8.5){ q=lo*vec3(1.,1.,.12); fr=30.; dp=.14; ro=.42+.3*b; tone*=.65+.6*n3(q*22.); }
  else if(kind<9.5){ fr=42.; dp=.16; ro=.75; tone*=.7+.5*b; }
  else if(kind<10.5){ me=1.; ro=.30+.34*b; fr=14.; dp=.04; tone*=.75+.4*a; }
  else if(kind<11.5){ ro=.16+.18*a; fr=5.; dp=.012; }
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
  c+=f0*me*(.10+.34*gold)*mix(vec3(.75,.42,.20),vec3(1.,.92,.78),smoothstep(-.3,.8,r.y));   // metal has only the warm hall to mirror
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
void main(){
  if(flip<0.&&w.y<.0) discard;
  vec3 n=normalize(nn), v=normalize(cam-w), c; vec3 tone=col.rgb;
  if(kind>.5&&flip>0.){
    vec3 a=abs(n), tx=a.y>.72?vec3(1,0,0):normalize(cross(vec3(0,1,0),n)), ty=a.y>.72?vec3(0,0,1):cross(n,tx);
    vec2 u=vec2(a.y>.72?w.x:(a.x>a.z?w.z:w.x),a.y>.72?w.z:w.y); float id,z; float h=relief(u,id);
    vec2 sg=vec2(a.y>.72?1.:sign(a.x>a.z?tx.z:tx.x),1.); float e=.012; float far=smoothstep(34.,9.,distance(w,cam));
    n=normalize(n-(tx*sg.x*(relief(u+vec2(e,0.),z)-h)+ty*(relief(u+vec2(0.,e),z)-h))/e*.85*far);
    tone*=mix(1.,.72+.5*id,.75*far); if(kind<2.5) tone*=mix(1.,.45+.55*smoothstep(.0,kind<1.5?.030:.013,h),far);
  }
  if(col.a>=0.){
    float on=col.a<.5?1.:smoothstep(col.a-1.,col.a,lit);
    on*=1.-.5*step(.985,h1(floor(t*14.)+col.a))*step(.5,col.a)*step(on,.999);
    c=col.rgb*(.035+on*1.7);
  } else {
    c=tone*mix(vec3(.045,.085,.105),vec3(.11,.22,.27),n.y*.5+.5);
    c+=tone*vec3(.42,.70,.80)*max(dot(n,MOON),0.)*shade(w,normalize(nn));
    float wear=2.*noise(w.xz*2.3+w.y*1.7);   // wet and worn patches shine differently
    for(int i=0;i<4;i++){ vec3 l=LAMP[i]-w; float d=dot(l,l); c+=(tone*max(dot(n,normalize(l)),0.)+.10*wear*pow(max(dot(n,normalize(normalize(l)+v)),0.),mix(14.,80.,wear)))*vec3(1.,.66,.34)*5./(1.+d); }
    vec3 l=vec3(0.,2.4,0.)-w; c+=tone*(max(dot(n,normalize(l)),0.)*.8+.2)*theme*4./(1.5+dot(l,l));
    c*=.55+.45*smoothstep(0.,1.6,w.y+.35);
    c+=pow(1.-max(dot(n,v),0.),4.)*vec3(.03,.10,.12);
  }
  o=vec4(fog(c,w),1.);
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
    vec2 q=b*5.5; vec2 id=floor(q); vec2 f=abs(fract(q)-.5); float gr=smoothstep(.5,.42,max(f.x,f.y)); float k=h2(id);
    vec3 tile=mix(mix(vec3(.02,.16,.17),vec3(.05,.34,.33),k),vec3(.70,.46,.12),step(.93,h2(id+7.)))*(.35+.65*gr);
    float ca=pow(1.-abs(noise(b*6.+t*.45)-noise(b*6.4-t*.4+9.)),16.);
    c=tile*(keylight(w,vec3(0.,1.,0.))*sh*.8+.10)*(.55+2.1*ca*sh);
    for(int i=-1;i<=1;i++){ vec3 l=lantern(NEAR(w.x)+float(i))-w; c+=tile*warmth(0.)*1.6*max(normalize(l).y,0.)/(1.+dot(l,l)); }
    c*=exp(-vec3(1.5,.35,.30)*.42/max(-rd.y,.3));
    float fr=.03+.97*pow(1.-max(dot(n,v),0.),5.); c=mix(c,mirror(uv,g*vec2(.10,.16),.004)+vec3(1.,.94,.84)*softbox(w,reflect(-v,n),.05)*2.2,clamp(fr*1.25,0.,.9));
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
void main(){
  vec3 v=normalize(cam-w); float r=length(w.xz);
  vec2 tile=abs(fract(w.xz*.7)-.5); float line=smoothstep(.485,.5,max(tile.x,tile.y))*smoothstep(26.,6.,r);
  float wet=smoothstep(.36,.62,fbm(w.xz*.32));
  vec3 base=mix(vec3(.050,.085,.098),vec3(.028,.050,.060),wet)*(1.-.5*line)*(.8+.4*h2(floor(w.xz*.7)));
  float sh=shade(w,vec3(0.,1.,0.)); vec3 c=base*(.32+.75*sh);
  for(int i=0;i<4;i++){ vec3 l=LAMP[i]-w; c+=base*vec3(1.,.66,.34)*16.*max(normalize(l).y,0.)/(1.+dot(l,l)); }
  c+=base*theme*14./(2.+r*r);
  vec2 g=(drops(w.xz)*.5+(vec2(noise(w.xz*3.+t*.4),noise(w.xz*3.-t*.4+9.))-.5)*.5)*mix(.35,1.,wet);
  vec2 uv=gl_FragCoord.xy/res; vec3 rf=vec3(0.); float s=mix(.030,.007,wet);
  for(int i=0;i<6;i++){ float k=(float(i)-2.5)/2.5; rf+=texture(refl,uv+g*.014+vec2(k*s*.18,k*s)).rgb; } rf/=6.;
  float fr=.05+.95*pow(1.-max(v.y,0.),4.);
  c=mix(c,rf*(.62+.38*sh),clamp(mix(.20,.62,wet)+fr*.5,0.,.92)*(1.-.4*line));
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
  vec3 a=refract(-v,n,.72), b=refract(-v,n,.66); vec3 inside=vec3(world(a).r,world(a).g,world(b).b);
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
uniform mat4 vp; uniform float fall; out float a;
void main(){ float i=float(gl_VertexID/2), e=float(gl_VertexID&1); vec3 p=vec3(h1(i)*34.-17., mod(h1(i+.37)*15.-fall*(12.+4.*h1(i+.71)),15.), h1(i+.13)*30.-20.);
  p.y+=e*.42; p.x+=e*.05; a=.10+.12*h1(i+.9); gl_Position=vp*vec4(p,1.); }"#;
pub const RAIN_FS: &str = "in float a; out vec4 o; void main(){ o=vec4(vec3(.55,.85,.92)*a,1.); }";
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
in vec2 q; uniform sampler2D src; uniform vec2 step_; uniform float cut; out vec4 o;
void main(){ vec2 u=q*.5+.5; vec3 c=vec3(0.); float s=0.; for(int i=-5;i<=5;i++){ float w=exp(-float(i*i)*.08); vec3 x=min(texture(src,u+step_*float(i)).rgb,vec3(6.)); if(cut>0.) x*=smoothstep(cut,cut+.7,max(x.r,max(x.g,x.b))); c+=x*w; s+=w; } o=vec4(c/s,1.); }"#;
// Depth of field, bloom, tone curve, colour grade, vignette.
pub const POST_FS: &str = r#"
in vec2 q; uniform sampler2D sharp, soft, bloom, depth; uniform float focus, dof, flash, asp; uniform vec3 tint; out vec4 o;
float lin(vec2 u){ float z=texture(depth,u).r*2.-1.; return 2.*.2*140./(140.2-z*139.8); }
void main(){ vec2 u=q*.5+.5; float d=lin(u); float k=clamp(abs(d-focus)/d*dof,0.,1.);
  vec3 c=mix(texture(sharp,u).rgb,texture(soft,u).rgb,smoothstep(.12,.75,k));
  // Corners and recesses: nearby pixels that stand in front of this one take light away.
  if(d<60.){ float occ=0., rad=.55/d; float spin=6.283*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))); for(int i=0;i<9;i++){ float a=spin+float(i)*2.4, r=rad*(.15+.85*float(i)/9.); float z=d-lin(u+vec2(cos(a),sin(a)*asp)*r); occ+=smoothstep(.02,.14,z)*smoothstep(1.1,.35,z); }
    float bright=max(c.r,max(c.g,c.b)); c*=1.-min(occ/9.*1.25,.72)*smoothstep(1.1,.35,bright); }
  c+=texture(bloom,u).rgb*.85+tint*flash;
  c*=1.35; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2));
  float l=dot(c,vec3(.3,.59,.11)); c*=mix(vec3(.90,1.02,1.07),vec3(1.06,1.,.90),smoothstep(.12,.72,l)); c=mix(vec3(l),c,1.10);   // grade: teal shadows, amber lights
  c*=1.-.32*dot(q,q)*.5; c+=(h2(gl_FragCoord.xy+fract(t)*61.)-.5)*.018; o=vec4(c,1.); }"#;

/// Leaves and flowers, scattered by instance number: ivy on the museum's columns, litter on the ground, some afloat.
pub const LEAF_VS: &str = r#"
uniform mat4 vp; out vec2 q; out vec3 w; out vec3 nn; flat out vec2 k;
const vec2 Q[6] = vec2[6](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1));
void main(){ float i=float(gl_InstanceID), a=h1(i)*6.283, b=h1(i+.37), d=h1(i+.71); q=Q[gl_VertexID]; vec3 c, x, y; float s=.05+.045*d;
#ifdef HALL
  if(i<430.){ float col=mod(i,7.)-3.; float up=pow(b,.8)*3.1; float th=mix(-.35,3.5,h1(i+.13)); float r=.225+.03*d; c=vec3(col*3.+cos(th)*r,.45+up,-1.86+sin(th)*r); vec3 n=vec3(cos(th),.25+.3*sin(t*.8+i),sin(th)); y=normalize(vec3(sin(a)*.5,-1.,cos(a)*.3)); x=normalize(cross(n,y)); y=cross(x,n); s*=1.15; }
  else if(i<620.){ c=vec3(b*20.-10.,.012,d<.45?.85+h1(i+.9)*.65:3.3+h1(i+.9)*2.); x=vec3(cos(a),.12,sin(a)); y=vec3(-sin(a),.1,cos(a)); }
  else { c=vec3(mod(b*20.+t*.05,20.)-10.,.006+.004*sin(t+i),1.95+d*.95); a+=t*.1; x=vec3(cos(a),0.,sin(a)); y=vec3(-sin(a),0.,cos(a)); }
#else
  const vec2 T[5]=vec2[5](vec2(-7.4,-6.3),vec2(7.6,-5.4),vec2(8.7,-1.8),vec2(-13.2,3.6),vec2(8.6,3.4)); vec2 o=T[gl_InstanceID%5]; float r=.35+2.5*b*b; c=vec3(o.x+cos(a)*r,.015,o.y+sin(a)*r); float e=d*6.283; x=vec3(cos(e),.1,sin(e)); y=vec3(-sin(e),.12,cos(e)); s*=1.5;
#endif
  w=c+x*q.x*s+y*q.y*s*1.3; nn=normalize(cross(y,x)); if(nn.y<-.2) nn=-nn; k=vec2(h1(i+.5),h1(i+.6)); gl_Position=vp*vec4(w,1.); }"#;
pub const LEAF_FS: &str = r#"
in vec2 q; in vec3 w; in vec3 nn; flat in vec2 k; out vec4 o;
void main(){ vec3 c; if(k.x>.90){ float a=atan(q.y,q.x); if(length(q)>.62+.3*cos(a*5.)) discard; c=mix(vec3(.75,.05,.04),vec3(1.,.55,.10),smoothstep(.28,.1,length(q))); }
  else { if(abs(q.x)>(1.-q.y*q.y)*.62) discard; c=mix(vec3(.05,.20,.06),vec3(.22,.34,.07),k.y);
#ifndef HALL
    c=mix(vec3(.34,.13,.03),vec3(.45,.28,.05),k.y);
#endif
    c*=.7+.5*smoothstep(.0,.12,abs(q.x)); }
  vec3 n=normalize(nn);
#ifdef HALL
  float s=mix(.3,1.,shade(w,n)); vec3 l=c*(keylight(w,n)*s*vec3(1.,.94,.84)+vec3(.05,.07,.07)); for(int i=-1;i<=1;i++){ vec3 d=lantern(NEAR(w.x)+float(i))-w; l+=c*warmth(0.)*2.2/(.5+dot(d,d)); }
#else
  vec3 l=c*(vec3(.10,.18,.22)+vec3(.42,.70,.80)*.7*shade(w,n)); for(int i=0;i<4;i++){ vec3 d=LAMP[i]-w; l+=c*vec3(1.,.66,.34)*7./(1.+dot(d,d)); }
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
pub const MOON_VS: &str = "layout(location=0) in vec3 p; uniform mat4 m; void main(){ gl_Position=svp*m*vec4(p*40.,1.); }";
pub const MOON_FS: &str = "void main(){}";
