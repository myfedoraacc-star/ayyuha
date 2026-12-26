//! GLSL for the six looks: code-made shapes, glow, particles, reflections, translucency, depth of field.
pub const COMMON: &str = r#"#version 300 es
precision highp float; precision highp sampler2DShadow;
uniform float t; uniform vec3 cam; uniform vec3 theme; uniform float lit; uniform float omen;
const vec3 FOG = vec3(.016,.075,.092);
const vec3 LAMP[4] = vec3[4](vec3(-5.2,3.4,2.6), vec3(5.2,3.4,2.6), vec3(-5.2,3.4,-4.6), vec3(5.2,3.4,-4.6));
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return noise(p)*.55+noise(p*2.1+7.)*.3+noise(p*4.3+3.)*.15; }
// Night sky. omen 1 adds the aurora, 2 the eclipse.
vec3 sky(vec3 d){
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
const vec3 MOON = vec3(-.46,.74,.49);
float shade(vec3 w,vec3 n){ vec4 s=svp*vec4(w+n*.05,1.); vec3 q=s.xyz*.5+.5; if(any(greaterThan(abs(q-.5),vec3(.499)))) return 1.; q.z-=.0006;
  float o=0.; for(int i=0;i<4;i++) o+=texture(moon,q+vec3(float(i&1)-.5,float(i>>1)-.5,0.)*.0008); return o*.25; }
vec3 fog(vec3 c,vec3 w){ float d=distance(w,cam); return mix(c,FOG*(1.+w.y*.04),1.-exp(-d*d*.00042)); }
"#;

pub const SCENE_VS: &str = r#"
layout(location=0) in vec3 p; layout(location=1) in vec4 n; layout(location=2) in vec4 c;
uniform mat4 vp, m; uniform float flip; uniform vec3 coat; out vec3 w; out vec3 nn; flat out vec4 col; flat out float kind;
void main(){ w=(m*vec4(p*40.,1.)).xyz; nn=mat3(m)*n.xyz; kind=floor(n.w*127.+.5); float g=floor(c.a*255.+.5); col=vec4(g==250.?c.rgb*coat:c.rgb,g>200.?-1.:g); gl_Position=vp*vec4(w.x,w.y*flip,w.z,1.); }"#;
pub const SCENE_FS: &str = r#"
in vec3 w; in vec3 nn; flat in vec4 col; flat in float kind; uniform float flip; out vec4 o;
// Carved surfaces, as a height in metres over the wall: 1 stone blocks, 2 brick, 3 slates, 4 wood grain, 5 bark and leaves.
float relief(vec2 u,out float id){
  if(kind<2.5){ vec2 s=kind<1.5?vec2(1.15,.52):vec2(.44,.155); float r=floor(u.y/s.y); vec2 q=vec2(u.x/s.x+.5*mod(r,2.),u.y/s.y), f=abs(fract(q)-.5)*s; id=h2(floor(q)+kind);
    float e=kind<1.5?.03:.013; return smoothstep(0.,e,min(s.x*.5-f.x,s.y*.5-f.y))*(kind<1.5?.030:.013)+id*(kind<1.5?.010:.004)+noise(u*(kind<1.5?9.:22.))*.004; }
  if(kind<3.5){ float r=floor(u.y/.3); vec2 q=vec2(u.x/.38+.5*mod(r,2.),u.y/.3), f=fract(q); id=h2(floor(q)); return (1.-f.y)*.035*smoothstep(0.,.05,min(f.x,1.-f.x))+id*.006; }
  if(kind<4.5){ id=noise(u*vec2(3.,.6)); return noise(u*vec2(38.,2.4))*.010; }
  id=noise(u*5.); return noise(u*7.)*.10+noise(u*17.)*.045; }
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
    for(int i=0;i<4;i++){ vec3 l=LAMP[i]-w; float d=dot(l,l); c+=(tone*max(dot(n,normalize(l)),0.)+.10*pow(max(dot(n,normalize(normalize(l)+v)),0.),40.))*vec3(1.,.66,.34)*5./(1.+d); }
    vec3 l=vec3(0.,2.4,0.)-w; c+=tone*(max(dot(n,normalize(l)),0.)*.8+.2)*theme*4./(1.5+dot(l,l));
    c*=.55+.45*smoothstep(0.,1.6,w.y+.35);
    c+=pow(1.-max(dot(n,v),0.),4.)*vec3(.03,.10,.12);
  }
  o=vec4(fog(c,w),1.);
}"#;

pub const FLOOR_VS: &str = r#"
uniform mat4 vp; out vec3 w;
void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; w=vec3(q.x*70.,0.,q.y*70.-20.); gl_Position=vp*vec4(w,1.); }"#;
pub const FLOOR_FS: &str = r#"
in vec3 w; uniform sampler2D refl; uniform vec2 res; out vec4 o;
vec2 drops(vec2 p){ vec2 g=vec2(0.); for(int k=0;k<2;k++){ vec2 q=p*(1.4+float(k)*.7)+float(k)*5.3, i=floor(q), f=fract(q)-.5; float h=h2(i+float(k)); float a=fract(t*.8+h);
    vec2 r=f-(vec2(h1(h*9.),h1(h*17.))-.5)*.5; float d=length(r); g+=r/(d+.01)*sin((d-a*.45)*60.)*smoothstep(.07,0.,abs(d-a*.45))*(1.-a); } return g; }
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
}"#;

// Translucent gems and the glass dome: refracted sky and lamps, tinted, with a bright rim.
pub const GEM_FS: &str = r#"
in vec3 w; in vec3 nn; flat in vec4 col; flat in float kind; uniform float flip; uniform vec3 tint; uniform float glow, alpha, back; out vec4 o;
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
void main(){ float i=float(gl_VertexID), a=h1(i)*6.283, b=h1(i+.5); vec3 g=vec3(0.,2.45,0.), p;
  if(i<90.){ p=vec3(cos(a+t*.05)*(1.5+b*9.),.3+mod(h1(i+.2)*5.+t*.12,5.),sin(a+t*.05)*(1.5+b*9.)); k=mix(theme,vec3(1.,.75,.4),step(.6,b))*.5*(.5+.5*sin(t*1.5+i)); }
  else if(burst<1.){ vec3 d=normalize(vec3(cos(a),h1(i+.8)*1.7-.6,sin(a))); p=g+d*(1.-pow(1.-burst,3.))*(1.+b*3.6)-vec3(0.,burst*burst*1.5,0.); k=tint*2.2*pow(1.-burst,1.5); }
  else { float s=fract(h1(i+.3)+t*.9); float r=(1.-s)*(1.6+b*2.2); p=g+vec3(cos(a+s*7.)*r,(b-.5)*r*1.4,sin(a+s*7.)*r); k=tint*1.6*charge*s; }
  gl_Position=vp*vec4(p,1.); gl_PointSize=px*(.5+b)/gl_Position.w; }"#;
pub const SPARK_FS: &str = "in vec3 k; out vec4 o; void main(){ float d=length(gl_PointCoord-.5); o=vec4(k*smoothstep(.5,.0,d),1.); }";

pub const BLUR_FS: &str = r#"
in vec2 q; uniform sampler2D src; uniform vec2 step_; uniform float cut; out vec4 o;
void main(){ vec2 u=q*.5+.5; vec3 c=vec3(0.); float s=0.; for(int i=-5;i<=5;i++){ float w=exp(-float(i*i)*.08); vec3 x=min(texture(src,u+step_*float(i)).rgb,vec3(6.)); if(cut>0.) x*=smoothstep(cut,cut+.7,max(x.r,max(x.g,x.b))); c+=x*w; s+=w; } o=vec4(c/s,1.); }"#;
// Depth of field, bloom, tone curve, vignette.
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
  c*=1.-.32*dot(q,q)*.5; c+=(h2(gl_FragCoord.xy+fract(t)*61.)-.5)*.018; o=vec4(c,1.); }"#;

/// Moon shadows. The campus never moves, so this is drawn once.
pub const MOON_VS: &str = "layout(location=0) in vec3 p; void main(){ gl_Position=svp*vec4(p*40.,1.); }";
pub const MOON_FS: &str = "void main(){}";
