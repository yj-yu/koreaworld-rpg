
uniform float uTrace;
#define S smoothstep
varying vec3 vR01W,vR01N;varying float vR01D;varying vec3 vR01L;
#ifndef R03U
#define R03U
uniform vec3 uR01O;
#endif

#ifndef R03F
#define R03F
vec2 r03(vec2 l,vec2 f,float P){\
return l*f+mod(floor(uR01O.xz/8192.+.5)*mod(8192.*f,P),P);\
}\
vec2 r03(vec2 l,float f,float P){\
return r03(l,vec2(f),P);\
}
#endif
vec3 r01Pv(vec3 tn,vec3 T,vec3 B,vec3 N,float s){\
tn=tn*2.-1.;\
tn.xy*=s;\
return normalize((viewMatrix*vec4(normalize(T*tn.x+B*tn.y+N*tn.z),0.)).xyz);\
}
uniform vec4 uPlough[32];
varying vec2 vRdUv;
uniform vec4 uFrostGrid[17];
vec3 frostCell(ivec2 v){
  int i=v.y*8+v.x;
  float k=uFrostGrid[1+i/4][i%4];
  return vec3(mod(k,32.),mod(floor(k/32.),32.),floor(k/1024.))/vec3(31.,31.,1.);
}
uniform vec4 uSweep[12];
uniform float uSnowAge;uniform float uNight,uWet,uSnow;\
uniform vec4 uSZ[24];\
float rdSZ(vec2 w){\
float sz=0.;\
for(int i=0;i<12;i++){\
vec4 za=uSZ[i*2],zb=uSZ[i*2+1];\
if(zb.x>0.){\
vec2 d=w-za.xy;\
vec2 q=abs(vec2(dot(d,za.zw),dot(d,vec2(-za.w,za.z))))-zb.xy;\
sz=max(sz,1.-smoothstep(-1.,1.,max(q.x,q.y)));\
}\
}\
return sz;\
}\
// Is a crossing with its middle at w one of a school zone that has its crossings in yellow (zb.z, streamer.js)?
float rdYellow(vec2 w){\
float yes=0.;\
for(int i=0;i<12;i++){\
vec4 za=uSZ[i*2],zb=uSZ[i*2+1];\
vec2 d=w-za.xy;\
yes=max(yes,step(.5,zb.z)*step(abs(dot(d,za.zw)),zb.x)*step(abs(dot(d,vec2(-za.w,za.z))),zb.y));\
}\
return yes;\
}\
float rdCount(float tag,float span,float pitch){\
float n=floor((tag-floor(tag+.5))*32.+.5);\
return n>.5&&n<11.5?n:max(1.,floor(span/pitch+.35));\
}\
uniform vec3 uSkyTint;
#define WSN (mix(vec3(.87,.935,1.),uSkyTint,.22-.16*uNight)*mix(vec3(1.),vec3(.78,.78,.8),uNight))

float trH(vec2 p){\
p=fract(mod(p,1024.)*vec2(127.1,311.7));\
p+=dot(p,p+34.23);\
return fract(p.x*p.y);\
}\
float trN(vec2 p){\
vec2 i=floor(p),f=fract(p);\
f*=f*(3.-2.*f);\
vec4 c=fract(fract(vec4(i,i+1.)/1024.)*vec4(130150.4,319180.8,130150.4,319180.8)),a=c.xzxz,b=c.yyww,d=a*(a+34.23)+b*(b+34.23);\
a=fract((a+d)*(b+d));\
vec2 m=mix(a.xz,a.yw,f.x);\
return mix(m.x,m.y,f.y);\
}
// Snow left where turning wheels cross. Asphalt and crossing paint share it, so stripes do not lie on top of the snow.
float laidOver(vec2 at){return .33+.34*trN(r03(at,.31,1024.));}
float rdGrit(float fw){\
float g=.5;\
if(fw<.5)g+=(trN(r03(vR01L.xz,3.,1024.))-.5)*.55*(1.-S(.16,.5,fw));\
if(fw<.12)g+=(trN(r03(vR01L.xz,13.5,1024.)+3.7)-.5)*.45*(1.-S(.036,.12,fw));\
return g;\
}
float rdDash(float al,float pt,float du,float fw){\
float f=fw/pt,a=clamp(f*.5,.0003,.18),d=abs(fract(al/pt-.5*du+.5)-.5);\
return mix(1.-S(.5*du-a,.5*du+a,d),du,S(.32,1.,f));\
}
float rdArr(vec2 p,float k){\
float m=0.,st=(abs(p.x)<.14&&p.y>1.25&&p.y<4.5)?1.:0.,hd=(p.y>=.15&&p.y<=1.42&&abs(p.x)<(p.y-.15)*.44)?1.:0.;\
if(k<.5)m=max(st,hd);\
else if(k<1.5){\
float s2=(abs(p.x)<.14&&p.y>1.6&&p.y<4.5)?1.:0.,nk=(p.x<.14&&p.x>-.46&&abs(p.y-1.76)<.14)?1.:0.,lh=(p.x>=-.94&&p.x<=-.34&&abs(p.y-1.76)<(p.x+.94)*.68)?1.:0.;\
m=max(max(s2,nk),lh);\
}\
else{\
float rk=(p.x>-.06&&p.x<.46&&abs(p.y-2.32)<.13)?1.:0.,rh=(p.x>=.36&&p.x<=.92&&abs(p.y-2.32)<(.92-p.x)*.68)?1.:0.;\
m=max(max(st,hd),max(rk,rh));\
}\
return m;\
}
varying vec4 vHdPaint;varying vec4 vRdDash;varying vec4 vRdLine;varying vec4 vRdControl;

uniform sampler2D tStreetWear;uniform float uStreetWear;

/* road age */
uniform sampler2D tRoadAge;uniform float uRoadAge;
vec3 surfaceRead(sampler2D source,vec2 uv,vec2 dx,vec2 dy); // defined with the scans below
struct RoadAge {float tone;float seam;float crack;float loss;};
// Coverage of a line w metres wide at distance d, seen through a pixel f metres wide.
float ageLine(float d,float w,float f){return (1.-S(.5*w,.5*w+f,abs(d)))*min(1.,w/f);}
// p is metres across and along the road. Stains stay inside the lateral range x0 to x1.
// joint is the distance to the nearest seam between two paved lanes.
RoadAge roadAge(vec2 p,vec2 dx,vec2 dy,float x0,float x1,float joint,float lane,float dig){
  RoadAge r=RoadAge(1.,0.,0.,0.);
  vec2 f=max(abs(dx)+abs(dy),vec2(.004));
  // Lay the photograph along the road, where its tyre arcs and long cracks belong.
  // Broad tones follow the ground, not the strip, so two roads that overlap at a junction agree.
  vec3 wide=surfaceRead(tRoadAge,vR01L.xz/32.,dFdx(vR01L.xz)/32.,dFdy(vR01L.xz)/32.).rgb;
  float a=wide.r-.502,b=wide.b-.502,damp=0.,coarse=max(f.x,f.y);
  // Beyond half a metre a pixel both of these have averaged out.
  if(coarse>=.5)b=0.;
  else if(uTrace<.5)b*=1.-S(.25,.5,coarse);
  else{
    vec2 turn=vec2(1.,-1.)/11.3;
    float near=1.-S(.25,.5,coarse);
    b=near*(surfaceRead(tRoadAge,p*turn+.37,dx*turn,dy*turn).b-.502);
    // Damp and oil-soaked ground with a ragged edge.
    damp=S(.10,.17,.35*b-wide.b+.502)*near;
  }
  // Something was spilled or a pipe leaked: a few metres of dark ground with a torn outline.
  if(coarse<1.){
    float id=floor(p.y/21.+x1),near=1.-S(.5,1.,coarse);
    vec2 key=vec2(mod(id,509.),floor(x1*5.));
    if(trH(key+41.)<.42){
      vec2 q=vec2(p.x-mix(x0+1.,x1-1.,trH(key+43.)),(fract(p.y/21.+x1)-.5)*21.-6.*(trH(key+47.)-.5));
      float d=length(q/(vec2(.9,1.4)+vec2(1.1,2.2)*trH(key+53.)))+1.9*a+.9*b;
      damp=max(damp,near*(1.-S(.94,1.+.6*coarse,d))*(1.15+.8*S(.8,.95,d)));
    }
  }
  // Stretches differ in age. They fade into each other over tens of metres, so no edge shows.
  float year=trN(r03(vR01L.xz,.011,1024.));
  r.tone=(1.+.40*a+.20*b)*mix(.86,1.17,year);
  r.tone*=1.-.17*damp;
  r.loss=b*1.5-a*1.1+year*.24;
  // A few strong shapes: oil dropped by a waiting car, dried to a dark patch with a crisp torn edge.
  if(coarse<.5){
    float bed=(p.x-x0)/3.3,mark=floor(bed),at=p.y/9.5+trH(vec2(mark,83.)),id=floor(at);
    vec2 key=vec2(mod(id,509.),mark+floor(x1*5.));
    float pick=trH(key+89.);
    if(pick<.24){
      vec2 q=vec2((fract(bed)-.5)*3.3-.7*(trH(key+97.)-.5),(fract(at)-.5)*9.5-3.5*(trH(key+101.)-.5));
      float torn=1.5*a+1.2*b+.42*(trN(p*2.6)-.5)+.22*(trN(p*9.)-.5)*(1.-S(.05,.15,coarse));
      float d=length(q/(vec2(.28,.42)+vec2(1.3,2.9)*pick))+torn;
      // Taper off before the edge of the cell, or the stain would end in a straight line.
      d+=2.*S(.9,1.6,abs(fract(bed)-.5)*3.3)+2.*S(3.2,4.6,abs(fract(at)-.5)*9.5);
      float inside=(1.-S(.96-.5*coarse,1.+coarse,d))*(1.-S(.3,.5,coarse));
      // Darkest in a rim where the edge dried last.
      r.tone*=1.-inside*(.22+.14*S(.72,.97,d));
      r.loss+=.08*inside;
    }
  }
  // Tyres polish two dark tracks into each lane, deeper where traffic brakes and gone where a stretch is young.
  // Tunnel floors include a shoulder beyond the painted edge. Repeating
  // the lane frame there would add another pair of wheel tracks each time.
  if(coarse<1.2&&p.x>=x0&&p.x<=x1){
    float track=(1.-S(.12,.46,abs(abs(joint)-.82)))*(.55+.9*trN(vec2(p.y*.055,lane*7.+step(0.,joint)*3.)))*(1.-.6*S(.04,.2,coarse))*(1.-S(.6,1.2,coarse));
    r.tone*=1.-(.22+.12*a)*track;
  }
  if(dig<.5||coarse>2.5)return r;
  if(coarse<.3){
    // Open cracks follow the seam between paved lanes, and wander inside some lanes.
    float at=p.y/11.+lane*.31,run=floor(at),pick=trH(vec2(mod(run,512.)+3.,lane+21.));
    float ends=S(0.,.16,fract(at))*(1.-S(.6+.3*pick,.7+.3*pick,fract(at)));
    // Most lanes have no crack here, and one along a seam strays from it by .17 m at most.
    if(pick<.36?abs(joint)>.51:pick<=.78)return r;
    // Poured tar runs thick and thin and has worn through in places.
    float pour=trN(p*1.7)*.7+trN(p*5.3)*.3;
    // Off the seam by up to a hand, the way old joints break up.
    float stray=joint+.16*(trN(vec2(p.y*.31,lane*5.))-.5)+.13*(trN(vec2(p.y*1.9,lane*9.))-.5)+.05*(trN(vec2(p.y*7.,lane*3.))-.5);
    vec2 uv=vec2(.128+clamp(stray,-.33,.33)/3.,p.y/3.);
    float m=0.;
    if(pick<.36&&abs(stray)<.33){
      m=surfaceRead(tRoadAge,uv,dx/3.,dy/3.).g;
      // Crews pour tar over the worst third of a run.
      float third=fract(at)*3.,sealed=step(.66,trH(vec2(mod(run,512.)+9.,floor(third)+lane*3.)));
      sealed*=S(0.,.08,.5-abs(fract(third)-.5));
      r.seam=max(r.seam,sealed*ends*ageLine(stray+.02*b,.07+.05*pour,f.x)*S(.2,.45,pour));
      m*=1.-sealed;
    }
    else if(pick>.78)m=.9*surfaceRead(tRoadAge,vec2(p.x,-p.y)/3.1+pick,dx/3.1,dy/3.1).g;
    r.crack=m*ends*S(.25,.5,pour+.12);
  }
  return r;
}
// Korean pavements: 200 x 100 mm blocks in herringbone, 300 mm squares, 600 x 300 mm stone.
// Returns brightness, and joint coverage in y.
// Seen along the street the joints that run with it stay drawn for 15 to 20 m, because a pixel there is narrow across them: each direction
// is filtered with its own pixel size, and the tone of single blocks fades only once a pixel is wider than a block. The dark line is the
// joint with the chamfered edges on both sides, 7 mm (brick) to 10 mm (block and stone): an estimate by eye (추정), as is the pixel share .75.
vec2 pavers(vec2 p,float kind,vec2 f,out vec4 profile){
  vec2 edge,side;
  float batch;
  float joint,tone,lot=1.;
  vec2 size=vec2(.15),g=.75*f;
  if(kind<.5){
    vec2 q=p*10.,c=floor(q),l=q-c;
    float k=mod(c.x-c.y,4.);
    vec2 span=vec2(2.,1.);
    if(k<1.5){l.x+=k;c.x-=k;}
    else{span=span.yx;if(k<2.5){l.y+=1.;c.y-=1.;}}
    vec2 d=min(l,span-l)*.1;
    side=sign(2.*l-span);
    joint=max(ageLine(d.x,.007,g.x),ageLine(d.y,.007,g.y));
    edge=d;
    float h=trH(mod(c,512.)+3.);
    batch=h;
    tone=h<.2?.76:h<.36?1.13:.96+.08*fract(h*9.);
  }else{
    size=kind<1.5?vec2(.3):vec2(.3,.6);
    vec2 q=p/size;
    if(kind>1.5)q.y+=.5*mod(floor(q.x),2.);
    vec2 c=floor(q),l=(q-c)*size,d=min(l,size-l);
    side=sign(2.*l-size);
    joint=max(ageLine(d.x,.010,g.x),ageLine(d.y,.010,g.y));
    edge=d;
    float h=trH(mod(c,512.)+7.);
    batch=h;
    tone=kind<1.5?.92+.16*h:(h<.13?.84:.95+.11*fract(h*7.));
    // Some joints are packed with dirt and others washed out. One stone in thirty is new, one in forty has lost a corner.
    float other=trH(mod(c,512.)+71.);
    joint*=mix(.35,1.3,trN(p*.9+31.));
    if(other<.033)tone*=1.17;
    else if(other<.058)joint=max(joint,.75*(1.-S(.045,.05+max(f.x,f.y),length(d)+.05*(trN(p*31.)-.5)))*step(l.x,.5*size.x)*step(.5*size.y,l.y));
    // Blocks come by the pallet and pallets differ a little in colour: the laid area changes tone in zones of some metres, longer along the
    // street, with edges that follow the blocks. Seen from far these zones remain when single blocks no longer show. 12 % range is an estimate (추정).
    lot=.94+.12*trN(mod(c,512.)*size*vec2(.31,.11)+kind*17.);
  }
  // At eye level, broad chamfers roll down to the narrow joint. Fade
  // across each edge separately when looking along a row at a low angle.
  profile=vec4(0.);
  if(uTrace>.5&&min(f.x,f.y)<.023){
    vec2 visible=1.-smoothstep(vec2(.004),vec2(.023),f);
    float w=kind<.5?.009:.014;
    vec2 lip=1.-smoothstep(vec2(.002),w+.5*g,edge);
    vec2 fall=side*visible*lip*(1.-lip);
    lip*=visible;
    profile=vec4(max(lip.x,lip.y),(batch-.5)*(1.-S(.012,.044,max(f.x,f.y))),fall);
  }
  vec2 n=f/size;
  return vec2(mix(tone,.99,S(.35,1.5,max(n.x,n.y)))*lot,joint);
}
vec2 pavers(vec2 p,float kind,vec2 f){
  vec4 ignored;
  return pavers(p,kind,f,ignored);
}
// Pigment lost from a painted shape, 0 to .8. The photograph decides where the stone shows through.
float paintLoss(vec2 uv,vec2 dx,vec2 dy,float wear){
  // Broad wear decides where the film is thin. There it breaks into specks the size of the stones, not into blots.
  vec3 z=surfaceRead(tRoadAge,uv+.37,dx,dy).rgb-.502,w=z;
  if(uTrace>.5)w=surfaceRead(tRoadAge,uv*vec2(11.,9.),dx*vec2(11.,9.),dy*vec2(11.,9.)).rgb-.502;
  float thin=z.b*.8-z.r*.6,speck=w.b*.9-w.r*.7;
  return clamp(wear+.1*S(-.15,.3,thin)+.66*S(.05,.34,thin*.9+speck),0.,.8);
}
// Tyres rub a crossing thin in two tracks per lane. The film goes from the tops of the stones first, so it
// breaks into fine specks and streaks along the road, with few whole chips.
float zebraLoss(vec2 uv,vec2 dx,vec2 dy,float tread,float grain){
  float rough=max(0.,.08-.9*grain);
  vec3 z=surfaceRead(tRoadAge,uv+.37,dx,dy).rgb-.502,w=z;
  if(uTrace>.5){
    vec2 k=vec2(3.1,.55);
    w=surfaceRead(tRoadAge,uv*k+.11,dx*k,dy*k).rgb-.502;
    k=vec2(13.,7.);
    vec3 f=surfaceRead(tRoadAge,uv*k,dx*k,dy*k).rgb-.502;
    grain=.75*grain+.5*f.b-.4*f.r;
  }
  float thin=.17+.38*tread+.9*z.b+.8*w.b-.6*w.r;
  return clamp(rough+.85*S(.26,1.,thin+1.9*grain)+.10*S(-.2,.3,z.b-w.r)+.3*S(.2,.36,z.b*.7-w.r*.6),0.,.86);
}
// The words 버스전용, one syllable under the other, as strokes of road paint. p is metres from the middle of a
// 1.5 x 2.1 m letter as the driver sees it, n counts letters from the top, f is the size of a pixel in metres.
float busBar(vec2 p,vec2 c,vec2 h,vec2 f){vec2 k=1.-S(-.5*f,.5*f,abs(p-c)-h);return k.x*k.y;}
float busLeg(vec2 p,vec2 a,vec2 b,vec2 f){
  float t=clamp((a.y-p.y)/(a.y-b.y),0.,1.),w=.10;
  return (1.-S(w-.5*f.x,w+.5*f.x,abs(p.x-mix(a.x,b.x,t))))*busBar(p,.5*(a+b),vec2(9.,.5*(a.y-b.y)),f);
}
float busRing(vec2 p,vec2 c,vec2 r,vec2 f){
  vec2 q=(p-c)/r;float l=length(q),a=max(f.x,f.y);
  return ageLine((l-1.)*mix(r.y,r.x,abs(q.x)/max(l,.01)),.2,a);
}
float busWord(vec2 p,float n,vec2 f){
  float m=0.;
  if(n<0.5){\
m=max(m,busBar(p,vec2(-.6,0.),vec2(.085,.95),f));\
m=max(m,busBar(p,vec2(-.02,0.),vec2(.085,.95),f));\
m=max(m,busBar(p,vec2(-.31,.08),vec2(.3,.12),f));\
m=max(m,busBar(p,vec2(-.31,-.83),vec2(.3,.12),f));\
m=max(m,busBar(p,vec2(.62,0.),vec2(.09,1.15),f));\
m=max(m,busBar(p,vec2(.38,.1),vec2(.2,.12),f));\
}
  else if(n<1.5){\
m=max(m,busBar(p,vec2(0.,-.75),vec2(.74,.13),f));\
m=max(m,busLeg(p,vec2(0.,1.1),vec2(-.62,-.05),f));\
m=max(m,busLeg(p,vec2(0.,1.1),vec2(.62,-.05),f));\
}
  else if(n<2.5){\
m=max(m,busBar(p,vec2(-.26,1.),vec2(.44,.12),f));\
m=max(m,busBar(p,vec2(.62,.45),vec2(.09,.7),f));\
m=max(m,busBar(p,vec2(.4,.5),vec2(.2,.11),f));\
m=max(m,busBar(p,vec2(-.52,-.7),vec2(.09,.4),f));\
m=max(m,busBar(p,vec2(.06,-1.),vec2(.67,.13),f));\
m=max(m,busLeg(p,vec2(-.26,1.),vec2(-.66,-.02),f));\
m=max(m,busLeg(p,vec2(-.26,1.),vec2(.16,-.02),f));\
}
  else {\
m=max(m,busBar(p,vec2(-.24,.2),vec2(.085,.22),f));\
m=max(m,busBar(p,vec2(.24,.2),vec2(.085,.22),f));\
m=max(m,busBar(p,vec2(0.,-.1),vec2(.74,.12),f));\
m=max(m,busRing(p,vec2(0.,.78),vec2(.46,.3),f));\
m=max(m,busRing(p,vec2(0.,-.78),vec2(.46,.3),f));\
}
  return m;
}
/* /road age */
/* shop spill */
uniform highp vec4 uShopEdge[16];
void shopContact(vec3 w,float weight,inout vec3 base,inout vec3 glow) {
vec3 eye=w-cameraPosition;
float r2=dot(eye,eye);
if(weight<.002||uShopEdge[0].w<=0.||r2>=5776.)return;
weight*=1.-smoothstep(3600.,5776.,r2);
float ao=0.,reach=uNight>.24?8.*uWet:0.,graze=1.-clamp(-eye.y*inversesqrt(r2),0.,1.);
vec3 spill=vec3(0.),wet=vec3(0.);
for(int j=0;j<8;j++){
vec4 a=uShopEdge[j*2];
if(a.w<=0.)break;
vec2 q=w.xz-a.xy;
float dy=abs(w.y-a.z);
if(dot(q,q)>(a.w+3.+reach)*(a.w+3.+reach)||dy>1.45)continue;
highp vec4 b=uShopEdge[j*2+1];
float d=dot(q,b.xy),s=dot(q,vec2(-b.y,b.x));
if(reach>.1&&d>.02&&d<1.+reach){
float t=d/max(.04,-dot(eye.xz,b.xy)),sh=dy-eye.y*t,sx=s+dot(eye.xz,vec2(-b.y,b.x))*t;
if(abs(sx)<a.w&&sh<4.8){
highp int code=int(b.w),n=code&15;
float bay=(sx+a.w)*(.5*float(n)/a.w);
int tone=(code>>(4+2*clamp(int(bay),0,n-1)))&3;
vec3 tint=tone==1?vec3(1.,.58,.27):tone==2?vec3(1.,.78,.54):vec3(.72,.84,1.);
float pane=(.15+.85*(1.-smoothstep(.12,.5,abs(fract(bay)-.5))))*smoothstep(.05,.7,sh)*(1.-smoothstep(2.3,4.8,sh))
*smoothstep(0.,1.+.3*abs(sx-s),a.w-abs(sx));
if(tone>0)wet=max(wet,tint*(b.z*pane*(1.-smoothstep(.5,1.45,dy))*(1.-smoothstep(.6,1.,d/(1.+reach)))));
}
}
if(d<-.24||d>2.9||abs(s)>a.w+.8)continue;
float f=b.z*(1.-smoothstep(.50,1.45,dy))*smoothstep(-.24,-.02,d);
float e=max(0.,abs(s)-a.w);
ao=max(ao,f*(1.-smoothstep(.015,.77,d+e)));
if(uNight<=.24||abs(s)>=a.w)continue;
highp int packedBay=int(b.w),n=packedBay&15;
float bay=(s+a.w)*(.5*float(n)/a.w);
int cell=clamp(int(bay),0,n-1);
int tone=(packedBay>>(4+2*cell))&3;
if(tone==0)continue;
vec3 tint=tone==1?vec3(1.,.58,.27):tone==2?vec3(1.,.78,.54):vec3(.72,.84,1.);
float lat=abs(bay-float(cell)-.5);
float lens=1.-smoothstep(.36-.10*max(0.,d),.50,lat);
float beam=(1.-smoothstep(.05,2.82,d))*smoothstep(.0,.19,d);
if(uWet>.01&&d>.0){
float t=d/max(.04,-dot(eye.xz,b.xy));
float sh=-(eye.y*t)+w.y-a.z;
float sx=bay+dot(eye.xz,vec2(-b.y,b.x))*t*(.5*float(n)/a.w);
float mirror=(1.-smoothstep(.25,.55,abs(sx-float(cell)-.5)))*smoothstep(.1,.88,sh)*(1.-smoothstep(2.12,3.5,sh));
beam*=1.+uWet*(1.88*mirror-.15);
}
spill=max(spill,tint*(f*lens*beam));
}
float shade=1.-.32*weight*ao;
base*=shade;
glow=glow*shade+spill*(weight*smoothstep(.24,.88,uNight))*(.098+min(base*.96,vec3(.21)));
glow+=wet*(weight*uWet*smoothstep(.24,.88,uNight)*(.035+.6*graze*graze*graze*graze*graze));
}
/* /shop spill */
/* rain film */
uniform float uRain,uTime;
uniform sampler2D uFrontage;

uniform sampler2D tScanTint,tScanRelief;
uniform float uScans;
vec3 surfaceRead(sampler2D source,vec2 uv,vec2 dx,vec2 dy){
  return textureGrad(source,uv,dx,dy).rgb;
}
struct SurfaceSample {vec3 tint;vec2 slope;float rough;};
SurfaceSample readScan(vec2 tile,vec2 uv,vec2 dx,vec2 dy){
  vec2 p=tile*.5+.015625+fract(uv)*.46875;
  // At 32 texels per pixel the detail has already faded to its local mean.
  float lod=min(1.,.032/max(max(length(dx),length(dy)),.0001))*.46875;
  vec3 tint=surfaceRead(tScanTint,p,dx*lod,dy*lod);
  vec3 packedN=surfaceRead(tScanRelief,p,dx*lod,dy*lod)-.50196;
  return SurfaceSample(clamp(tint*1.99219,.16,2.),packedN.xy*1.38,packedN.z*.33333);
}


vec2 reliefSlopes(vec2 p,vec2 dx,vec2 dy){
  return surfaceRead(tScanRelief,p,dx,dy).xy-.50196;
}
SurfaceSample groundScan(vec2 tile,vec2 uv,vec2 dx,vec2 dy,vec2 viewSlope,float scale){
  float stride=max(length(dx),length(dy));
  float nearField=1.-smoothstep(.003,.014,stride);
  float h=0.;
  if(nearField>.001){
    vec2 p=tile*.5+.015625+fract(uv)*.46875;
    // Sample within the wrapped 32 px guard band at all mip levels.
    vec2 a=vec2(3./2048.,0.);
    vec2 gx=dx*.46875, gy=dy*.46875;
    // Three reads around the point tell how hollow it is as well as four did.
    vec2 b=vec2(-.5,.8660254)*a.x;
    vec2 s0=reliefSlopes(p+a,gx,gy),s1=reliefSlopes(p+b,gx,gy),s2=reliefSlopes(p+vec2(b.x,-b.y),gx,gy);
    h=clamp((s0.x-.5*(s1.x+s2.x)+.8660254*(s1.y-s2.y))*1.8,-.76,.76)*nearField;
    // Bound the lateral offset even on the horizon.
    uv+=viewSlope*(scale*h/960.);
  }
  SurfaceSample s=readScan(tile,uv,dx,dy);
  float cavity=max(-h,0.);
  s.tint*=1.-.37*cavity+.086*max(h,0.);
  s.slope*=1.+.31*nearField;
  s.rough+=.075*cavity;
  return s;
}
vec2 groundView(vec3 toEye,vec3 surfaceNormal){
  vec3 v=normalize(toEye);
  float nv=clamp(dot(v,surfaceNormal),0.,1.);
  return (v-nv*surfaceNormal).xz/max(.42,nv);
}

vec2 roadProjection(sampler2D source,vec2 uv,vec2 dx,vec2 dy,vec2 scale){
  return surfaceRead(source,uv,dx*scale,dy*scale).rg;
}

vec2 rainSlope(vec2 p,float time,float foot){
  vec2 uv=p*2.;
  vec2 cell=mod(floor(uv),2048.);
  vec3 h=fract(cell.xyx*vec3(.1031,.103,.0973));
  h+=dot(h,h.yzx+33.33);
  h=fract((h.xxy+h.yzz)*h.zyx);
  vec2 q=fract(uv)-.5-(h.xy-.5)*.30;
  float r=length(q), age=fract(h.z+time*1.47);
  float fade=smoothstep(.0,.09,age)*(1.-smoothstep(.23,.93,age));
  float d=(r-.29*age)/(.022+foot);
  float pulse=d*(1.-smoothstep(.12,1.64,abs(d)))*fade;
  return (pulse/max(.001,r))*q*(1.-smoothstep(.255,.345,r));
}

// Intersect the reflected ray with the same four street elevations used
// by the tower glazing. Suppress the approximation outside the two avenues.
float wetBlock(vec3 ray,float gloss,float puddle,float footprint){
  vec3 at=vR01W-vec3(4376.574,26.61,7605.622);
  if(dot(at.xz,at.xz)>250000.||textureSize(uFrontage,0).x<2)return 1.;
  mat2 grid=mat2(.934124,.356949,-.356949,.934124);
  vec2 p=grid*at.xz, d=grid*ray.xz;
  float side=0.;
  vec2 axis=abs(p+28.*d);
  if(axis.y<axis.x){p=p.yx;d=d.yx;side=2.;}
  float dir=sign(d.x);
  float t=(33.-dir*p.x)/max(.04,abs(d.x));
  // Outside the projected block the original smoothstep weight is zero.
  if(abs(p.x)>=31. || abs(d.x)<=.06 || t<=2.)return 1.;
  vec2 hit=vec2(p.y,at.y)+vec2(d.y,ray.y)*t;
  float end=side>0.?304.:430.;
  float k=(1.-S(20.,31.,abs(p.x)))*S(.06,.23,abs(d.x))*(1.-S(end,end+50.,abs(hit.x)));
  k*=S(0.,6.,abs(axis.x-axis.y))*S(2.,11.,t)*(1.-S(120.,151.,hit.y))*S(-2.,1.,hit.y);
  float band=side+step(dir,0.);
  vec2 uv=vec2(.5+hit.x/1024.,(band+clamp((240.-hit.y*1.5)/256.,.04,.96))*.25);
  if(k<.001)return 1.;
  float blur=mix(5.6,.82,gloss)+2.1*S(.012,.17,footprint);
  // Only a continuous film resolves the finer skyline. Keep distant
  // reflections footprint-filtered and exposed aggregate rough.
  if(uTrace>1.5)blur*=1.-.36*puddle*gloss*(1.-S(.04,.19,footprint));
  float wall=roadProjection(uFrontage,uv,vec2(1.,0.),vec2(0.,1.),vec2(blur,blur*1.45)/1024.).r;
  return mix(1.,.065+.98*wall*wall,k);
}
// Shop edges contain actual displayed bays and their on/off and tint bits.
// Intersect the nearest one above the road and below the top of the shop.
vec3 wetShop(vec3 ray){
  // Keep the ray tests together. Diving into the bay decoder inside
  // the loop forces neighbouring pixels to take different paths for
  // each candidate. A dark shop still occludes a lit shop behind it.
  int hit=-1;
  float nearest=46.;
  for(int j=0;j<8;j++){
    vec4 a=uShopEdge[2*j];
    if(a.w<=0.)break;
    highp vec4 b=uShopEdge[2*j+1];
    float approach=-dot(ray.xz,b.xy);
    vec2 rel=vR01W.xz-a.xy;
    float t=dot(rel,b.xy)/max(.09,approach);
    float y=vR01W.y-a.z+t*ray.y;
    float x=dot(rel+ray.xz*t,vec2(-b.y,b.x));
    bool closer=approach>=.09 && t>0. && t<nearest && abs(x)<a.w && y>=0. && y<=3.9;
    nearest=closer?t:nearest;
    hit=closer?j:hit;
  }
  if(hit<0)return vec3(0.);
  highp vec4 a=uShopEdge[2*hit],b=uShopEdge[2*hit+1];
  float x=dot(vR01W.xz-a.xy+ray.xz*nearest,vec2(-b.y,b.x));
  float y=vR01W.y-a.z+nearest*ray.y;
  highp int code=int(b.w),n=code&15;
  float bay=(x/a.w+1.)*.5*float(n);
  int tone=(code>>(4+2*int(bay)))&3;
  vec3 lamp=tone==1?vec3(1.,.58,.27):tone==2?vec3(1.,.78,.54):vec3(.72,.84,1.);
  float lens=1.-S(.26,.51,abs(fract(bay)-.5));
  float veil=S(.0,.68,y)*(1.-S(2.5,3.9,y))*(1.-S(28.,46.,nearest));
  return tone==0?vec3(0.):lamp*(veil*lens*b.z);
}

