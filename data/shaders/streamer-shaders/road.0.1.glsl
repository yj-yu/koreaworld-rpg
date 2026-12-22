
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
varying vec2 vRdUv;
uniform float uNight,uWet,uSnow;\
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
float rdCount(float tag,float span,float pitch){\
float n=floor((tag-floor(tag+.5))*32.+.5);\
return n>.5&&n<11.5?n:max(1.,floor(span/pitch+.35));\
}\
uniform vec3 uSkyTint;
#define WSN (mix(vec3(.93),uSkyTint,.22)*mix(1.,.42,uNight))

float trH(vec2 p){\
p=fract(mod(p,1024.)*vec2(127.1,311.7));\
p+=dot(p,p+34.23);\
return fract(p.x*p.y);\
}\
float trN(vec2 p){\
vec2 i=floor(p),f=fract(p);\
f*=f*(3.-2.*f);\
return mix(mix(trH(i),trH(i+vec2(1.,0.)),f.x),mix(trH(i+vec2(0.,1.)),trH(i+vec2(1.)),f.x),f.y);\
}
float rdGrit(float fw){\
float g=.5;\
if(fw<.5)g+=(trN(r03(vR01L.xz,3.,1024.))-.5)*.55*(1.-S(.16,.5,fw));\
if(fw<.12)g+=(trN(r03(vR01L.xz,13.5,1024.)+3.7)-.5)*.45*(1.-S(.036,.12,fw));\
return g;\
}
float rdDash(float al,float pt,float du,float fw){\
float f=fw/pt,a=clamp(f*.5,.002,.18),d=abs(fract(al/pt-.5*du+.5)-.5);\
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
varying vec4 vHdPaint;varying vec4 vRdDash;varying vec4 vRdLine;varying vec3 vRdControl;

uniform sampler2D tStreetWear;uniform float uStreetWear;

/* road age */
uniform sampler2D tRoadAge;uniform float uRoadAge;
vec3 surfaceRead(sampler2D source,vec2 uv,vec2 dx,vec2 dy); // defined with the scans below
struct RoadAge {float tone;float seam;float fresh;float crack;float loss;};
// Coverage of a line w metres wide at distance d, seen through a pixel f metres wide.
float ageLine(float d,float w,float f){return (1.-S(.5*w,.5*w+f,abs(d)))*min(1.,w/f);}
// p is metres across and along the road. Repairs stay inside the lateral range x0 to x1.
// joint is the distance to the nearest seam between two paved lanes.
RoadAge roadAge(vec2 p,vec2 dx,vec2 dy,float x0,float x1,float joint,float lane,float dig){
  RoadAge r=RoadAge(1.,0.,0.,0.,0.);
  vec2 f=max(abs(dx)+abs(dy),vec2(.004));
  // Lay the photograph along the road, where its tyre arcs and long cracks belong.
  vec3 wide=surfaceRead(tRoadAge,p.yx/29.,dx.yx/29.,dy.yx/29.).rgb;
  float a=wide.r-.502,b=wide.b-.502,damp=0.,coarse=max(f.x,f.y);
  // Beyond half a metre a pixel both of these have averaged out.
  if(coarse>=.5)b=0.;
  else if(uTrace<.5)b*=1.-S(.25,.5,coarse);
  else{
    vec2 turn=vec2(1.,-1.)/11.3;
    float near=1.-S(.25,.5,coarse);
    b=near*(surfaceRead(tRoadAge,p*turn+.37,dx*turn,dy*turn).b-.502);
    // Damp and oil-soaked ground with a ragged edge.
    if(coarse<.45)damp=S(.10,.17,.502-surfaceRead(tRoadAge,p/17.3+.61,dx/17.3,dy/17.3).b+.25*b)*near;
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
  // Each stretch was resurfaced in a different year.
  float part=floor(p.y/137.+.21),year=trH(vec2(mod(part,512.),floor(x1*7.)));
  r.tone=(1.+.50*a+.26*b)*mix(.86,1.17,year);
  r.tone*=1.-.17*damp;
  r.loss=b*1.5-a*1.1+year*.24;
  // Tyres polish two dark tracks into each lane, deeper where traffic brakes and gone where a stretch is young.
  if(coarse<1.2){
    float track=(1.-S(.12,.46,abs(abs(joint)-.82)))*(.55+.9*trN(vec2(p.y*.055,lane*7.+step(0.,joint)*3.)))*(1.-S(.6,1.2,coarse));
    r.tone*=1.-(.22+.12*a)*track;
  }
  if(dig<.5||coarse>2.5)return r;
  // Lanes are resurfaced one at a time, so whole rectangles of a lane differ in age. The year sets the shade.
  float mine=lane+step(0.,joint),bay=23.+9.*trH(vec2(mine+5.,x1)),spot=p.y/bay+trH(vec2(mine,7.));
  vec2 plot=vec2(mod(floor(spot),509.),mine+floor(x1*3.));
  float relaid=trH(plot+13.);
  if(relaid<.40){
    float reach=(.24+.24*trH(plot+17.))*bay,edge=abs(fract(spot)-.5)*bay-reach+.05*b;
    float inside=1.-S(-.5*f.y,.5*f.y,edge);
    float shade=relaid<.25?mix(.62,.80,relaid*4.):1.17;
    // An overlay hides the older stains, and keeps a line of tar along both its ends.
    r.tone=mix(r.tone,shade*(1.+.30*a+.2*b),.86*inside);
    r.loss-=.12*inside;
    r.seam=max(r.seam,.55*ageLine(edge,.035,f.y));
  }
  float sy=(fract(p.y/137.+.21)-.5)*137.;
  r.seam=max(r.seam,ageLine(68.5-abs(sy),.05,f.y));
  // Poured tar runs thick and thin and has worn through in places.
  float pour=trN(p*1.7)*.7+trN(p*5.3)*.3,tar=.022+.055*pour;
  float width=x1-x0;
  for(int k=0;k<3;k++){
    float n=float(k),span=19.+n*13.,at=p.y/span+n*.37,id=floor(at);
    vec2 key=vec2(mod(id,509.)+n*37.,floor(x1*11.));
    if(trH(key+2.3)>.44-.02*n)continue;
    float h=trH(key+9.1),g=trH(key+17.7);
    // Two utility trenches along the road, one narrow cut across it.
    vec2 half2=k<2?vec2(.38+.48*g,span*(.12+.26*h)):vec2(min(width*.5,1.6+4.*h),.34+.4*g);
    vec2 c=vec2(k<2?mix(x0+1.,x1-1.,h):(g<.5?x0+half2.x:x1-half2.x),0.);
    if(width<half2.x*2.+.4&&k<2)continue;
    vec2 q=abs(vec2(p.x-c.x,(fract(at)-.5)*span))-half2+.035*b;
    vec2 in2=1.-S(-f*.5,f*.5,q);
    float inside=in2.x*in2.y;
    float rim=max(ageLine(q.x,tar,f.x)*step(q.y,.03),ageLine(q.y,tar,f.y)*step(q.x,.03));
    float shade=mix(.66,1.16,step(.66,trH(key+31.)));
    r.tone=mix(r.tone,shade*(1.+.35*a+.2*b),inside);
    r.fresh=max(r.fresh,inside);
    r.seam=max(r.seam*(1.-inside),rim*S(.22,.40,pour));
  }
  if(coarse<.3){
    // Open cracks follow the seam between paved lanes, and wander inside some lanes.
    float at=p.y/11.+lane*.31,run=floor(at),pick=trH(vec2(mod(run,512.)+3.,lane+21.));
    float ends=S(0.,.16,fract(at))*(1.-S(.6+.3*pick,.7+.3*pick,fract(at)));
    // Off the seam by up to a hand, the way old joints break up.
    float stray=joint+.16*(trN(vec2(p.y*.31,lane*5.))-.5)+.13*(trN(vec2(p.y*1.9,lane*9.))-.5)+.05*(trN(vec2(p.y*7.,lane*3.))-.5);
    vec2 uv=vec2(.128+clamp(stray,-.33,.33)/3.,p.y/3.);
    float m=0.;
    if(pick<.36&&abs(stray)<.33){
      m=surfaceRead(tRoadAge,uv,dx/3.,dy/3.).g;
      // Crews pour tar over the worst third of a run.
      float sealed=step(.66,trH(vec2(mod(run,512.)+9.,floor(fract(at)*3.)+lane*3.)));
      r.seam=max(r.seam,sealed*ends*ageLine(stray+.02*b,.07+.05*pour,f.x)*S(.2,.45,pour));
      m*=1.-sealed;
    }
    else if(pick>.78)m=.9*surfaceRead(tRoadAge,vec2(p.x,-p.y)/3.1+pick,dx/3.1,dy/3.1).g;
    r.crack=m*ends*(1.-r.fresh)*S(.25,.5,pour+.12);
  }
  return r;
}
// Korean pavements: 200 x 100 mm blocks in herringbone, 300 mm squares, 600 x 300 mm stone.
// Returns brightness, and joint coverage in y.
vec2 pavers(vec2 p,float kind,vec2 f){
  float far=S(.05,.21,max(f.x,f.y)),joint,tone;
  if(kind<.5){
    vec2 q=p*10.,c=floor(q),l=q-c;
    float k=mod(c.x-c.y,4.);
    vec2 size=vec2(2.,1.);
    if(k<1.5){l.x+=k;c.x-=k;}
    else{size=size.yx;if(k<2.5){l.y+=1.;c.y-=1.;}}
    vec2 d=min(l,size-l)*.1;
    joint=max(ageLine(d.x,.005,f.x),ageLine(d.y,.005,f.y));
    float h=trH(mod(c,512.)+3.);
    tone=h<.2?.76:h<.36?1.13:.96+.08*fract(h*9.);
  }else{
    vec2 size=kind<1.5?vec2(.3):vec2(.3,.6);
    vec2 q=p/size;
    if(kind>1.5)q.y+=.5*mod(floor(q.x),2.);
    vec2 c=floor(q),l=(q-c)*size,d=min(l,size-l);
    joint=max(ageLine(d.x,.006,f.x),ageLine(d.y,.006,f.y));
    float h=trH(mod(c,512.)+7.);
    tone=kind<1.5?.92+.16*h:(h<.13?.84:.95+.11*fract(h*7.));
  }
  return vec2(mix(tone,.99,far),joint);
}
// Pigment lost from a painted shape, 0 to .8. The photograph decides where the stone shows through.
float paintLoss(vec2 uv,vec2 dx,vec2 dy,float wear){
  vec3 z=surfaceRead(tRoadAge,uv+.37,dx,dy).rgb-.502,w=z;
  if(uTrace>.5)w=surfaceRead(tRoadAge,uv*2.6,dx*2.6,dy*2.6).rgb-.502;
  return clamp(wear+.68*S(.06,.27,z.b*.7-z.r*.5-w.r*.55+w.b*.5),0.,.8);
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
float ao=0.;
vec3 spill=vec3(0.);
for(int j=0;j<8;j++){
vec4 a=uShopEdge[j*2];
if(a.w<=0.)break;
vec2 q=w.xz-a.xy;
float dy=abs(w.y-a.z);
if(dot(q,q)>(a.w+3.)*(a.w+3.)||dy>1.45)continue;
highp vec4 b=uShopEdge[j*2+1];
float d=dot(q,b.xy),s=dot(q,vec2(-b.y,b.x));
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
    vec2 sx=reliefSlopes(p+a,gx,gy)-reliefSlopes(p-a,gx,gy);
    vec2 sy=reliefSlopes(p+a.yx,gx,gy)-reliefSlopes(p-a.yx,gx,gy);
    h=clamp((sx.x+sy.y)*1.35,-.76,.76)*nearField;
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

