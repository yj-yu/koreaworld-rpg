
uniform float uTrace;
#define KR_RIDGE
varying vec3 vTrW,vTrN,vTrL;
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
uniform vec4 uHo[32];
#define S smoothstep
uniform float uTime;
uniform float uSnowAge;uniform float uNight,uWet,uSnow;uniform vec3 uSkyTint;
#define WSN (mix(vec3(.87,.935,1.),uSkyTint,.22-.16*uNight)*mix(vec3(1.),vec3(.6,.6,.615),uNight))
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
}\
// Granite joints need an irregular field. A short repeat in either direction
// shows up as stripes in the derivative, especially on a sunlit slope.
float ridgeHash(vec2 cell){
  vec3 q=fract(mod(cell.xyx,1024.)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float ridgeNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f*=f*(3.-2.*f);
  return mix(mix(ridgeHash(i),ridgeHash(i+vec2(1.,0.)),f.x),mix(ridgeHash(i+vec2(0.,1.)),ridgeHash(i+vec2(1.)),f.x),f.y);
}
float trF(vec2 p){\
return .55*trN(p)+.3*trN(p*2.13+7.1)+.15*trN(p*4.47+19.3);\
}\
float trH2(vec2 p){\
return trN(p*.55)*.55+trN(p*1.75)*.45;\
}\
float trWv(vec2 p,float t){\
mat2 R=mat2(.8,-.6,.6,.8);\
p*=.085;\
float w=.52*trN(p+vec2(t*.38,t*.24));\
p=R*p*2.1+17.3;\
w+=.27*trN(p+vec2(-t*.34,t*.24));\
p=R*p*2.1+17.3;\
return w+.14*trN(p+vec2(t*.38,-t*.28));\
}\
float trFL(vec2 l,float f,vec2 c){\
return .55*trN(r03(l,f,1024.)+c)+.3*trN(r03(l,f*2.13,1024.)+c*2.13+7.1)+.15*trN(r03(l,f*4.47,1024.)+c*4.47+19.3);\
}
float trH2L(vec2 l,float f,vec2 c){return trN(r03(l,f*.55,1024.)+c*.55)*.55+trN(r03(l,f*1.75,1024.)+c*1.75)*.45;}
float trWvL(vec2 l,float t){\
mat2 R=mat2(.8,-.6,.6,.8);\
vec2 a=floor(uR01O.xz/8192.+.5),p=l*.085;\
float w=.52*trN(p+mod(a*mod(8192.*.085,1024.),1024.)+vec2(t*.38,t*.24));\
p=R*p*2.1;\
w+=.27*trN(p+mod(vec2(4.*a.x+3.*a.y,-3.*a.x+4.*a.y)*292.4544,1024.)+17.3+vec2(-t*.34,t*.24));\
p=R*p*2.1;\
return w+.14*trN(p+mod(vec2(7.*a.x+24.*a.y,-24.*a.x+7.*a.y)*122.830848,1024.)+R*vec2(17.3)*2.1+17.3+vec2(t*.38,-t*.28));\
}

uniform sampler2D tStreetGrain;uniform float uStreetGrain;

uniform sampler2D tSeoulNight;uniform vec4 uWindowRates;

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

uniform sampler2D tTurf;uniform float uTurf;
/* road age */
uniform sampler2D tRoadAge,tLots,tWall;uniform float uRoadAge;
// Coverage of a line w metres wide at distance d, seen through a pixel f metres wide.
float ageLine(float d,float w,float f){return (1.-S(.5*w,.5*w+f,abs(d)))*min(1.,w/f);}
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
/* /road age */
/* sea */
// The map comes from public/nature/sea.js. uSea[0]: corner and 1/cell of the near map, on. uSea[1]: the same of the wide map, wave height.
// uSea[2]: colour of deep water, slope of a sandy bed. uSea[3]: how fast each colour fades with depth, milkiness of the shallows.
// uSea[0].w below 0: no sea here, the map is one of ice (lake-ice.js).
// uSea[4]: level of the tide from 0 (lowest) to 1 (highest water), its range in metres, nothing, on.
uniform sampler2D tSea;uniform vec4 uSea[6];
// Metres to the shore (land is negative), surge, share of sand on the nearest shore, share of open sea.
vec4 seaAt(vec2 w){
  vec2 a=(w-uSea[0].xy)*uSea[0].z,b=(w-uSea[1].xy)*uSea[1].z,e=abs(a-255.5),g=abs(b-127.5),o=vec2(0.);
  float near=1.-S(225.,250.,max(e.x,e.y)),wide=1.-S(112.,125.,max(g.x,g.y));
  vec4 far=vec4(2550.,1.,0.,1.);
  if(wide>0.){vec4 t=textureGrad(tSea,(b+vec2(.5,512.5))/vec2(512.,768.),o,o);far=mix(far,vec4(t.x*2550.,t.yzw),wide);}
  if(near>0.){vec4 t=textureGrad(tSea,(a+.5)/vec2(512.,768.),o,o);t.x=t.x*127.5-24.;t.x=mix(t.x,max(t.x,far.x),S(60.,100.,t.x));far=mix(far,t,near);}
  return far;
}
// Tidal flats (public/nature/tidal-flats.js): 0 at the shore to 1 at the lowest water, mud, creeks, a flat at all.
vec4 flatAt(vec2 w){
  vec2 a=(w-uSea[0].xy)*uSea[0].z*.5,e=abs(a-127.5);
  float near=1.-S(112.,124.,max(e.x,e.y));
  if(near<=0.)return vec4(1.,0.,0.,0.);
  vec4 t=textureGrad(tSea,(a+vec2(256.5,512.5))/vec2(512.,768.),vec2(0.),vec2(0.));
  return vec4(t.xyz,t.w*near);
}
// The four random numbers round a place, as trN works them out.
vec4 trH4(vec2 i){
  vec4 c=fract(fract(vec4(i,i+1.)/1024.)*vec4(130150.4,319180.8,130150.4,319180.8)),a=c.xzxz,b=c.yyww,d=a*(a+34.23)+b*(b+34.23);
  return fract((a+d)*(b+d));
}
// trN with its slope: height, then change per unit of p.
vec3 seaN(vec2 p){
  vec2 i=floor(p),f=p-i,u=f*f*(3.-2.*f),d=6.*f*(1.-f);
  vec4 h=trH4(i);
  float a=h.x,b=h.y-a,c=h.z-a,k=h.w-a-b-c;
  return vec3(a+b*u.x+c*u.y+k*u.x*u.y,d*vec2(b+k*u.y,c+k*u.x));
}
// Wind sea with sharp crests: slope in xy, height 0 to 1 in z. The scales have no common period.
vec3 seaCrest(vec2 l,vec2 f,vec2 go){
  vec3 n=seaN(r03(l,f,1024.)+go);
  float r=2.*n.x-1.;
  return vec3(-2.*sign(r)*n.yz*f*S(0.,.12,abs(r)),1.-abs(r));
}
// One long swell. k holds whole waves per 8192 m, so it meets itself when the local origin moves.
vec2 seaSwell(vec2 l,vec2 k,float speed){vec2 q=k*7.6699039e-4;float a=dot(l,q)+uTime*speed;return q*cos(a);}
/* /sea */
/* paddy */
// The year of the rice paddies and dry fields outside Seoul. The rules and the meaning of the uniforms are in public/countryside/paddy (blocks.js, uniforms.js)
// and public/countryside/dryfield (blocks.js, palette.js).
uniform highp vec4 uPad[14];uniform highp uvec4 uPadMap[18];uniform highp uvec4 uPadLook[14];
// hash() of public/nature/kit.js, its first three bits or the whole of it
highp uint padHash(highp ivec3 p){
  highp uvec3 q=uvec3(p)*uvec3(73856093u,19349663u,83492791u);
  highp uint h=q.x^q.y^q.z;
  h=(h^(h>>15u))*0x2c1b3c6du;
  h=(h^(h>>12u))*0x297a2d39u;
  return h^(h>>15u);
}
vec4 padBytes(highp uint w){return vec4(uvec4(w,w>>8u,w>>16u,w>>24u)&255u)/255.;}
// Look of the paddy at l (metres from uR01O), from 28 on that of a dry field, -1 without one. level: height of the normal. uv: along and across its rows, edge: metres to the nearest dike or track.
int padAt(vec2 l,float px,float level,out vec2 uv,out float edge){
  highp ivec2 b=ivec2(floor((l+uR01O.xz)/240.)),c=b-ivec2(uPad[0].xy);
  highp uint code=0u;
  if(min(c.x,c.y)>=0&&max(c.x,c.y)<12){int n=c.y*12+c.x;code=(uPadMap[n>>3][(n>>1)&3]>>uint(16*(n&1)))&65535u;}
  int crop=int(code>>14u),draw=int((code>>11u)&7u);
  float turn=float(code&2047u)*.0030679616;
  int first=int((code>>9u)&15u)-1,set=int((code>>13u)&1u);
  bool dry=crop==0;
  uv=vec2(0.);edge=0.;
  if(code==0u){
    float r=float(padHash(ivec3(b,61)))*2.3283064e-10;
    if(uPad[0].w<.5)return -1;
    // no water stands on a slope, and some of the level land that is no paddy is dry fields
    dry=level<.985||r>uPad[1].x;
    if(dry&&(uPad[1].w<=0.||level>=.985&&r-uPad[1].x>(1.-uPad[1].x)*fract(uPad[1].w)))return -1;
    set=int(uPad[1].w);
    first=int(float(padHash(ivec3(b.x>>1,b.y>>1,65))>>8u)*7.1525574e-7);
    float q=float(padHash(ivec3(b.x>>1,b.y>>1,62)))*2.3283064e-10;
    crop=q<uPad[1].y?2:q<uPad[1].y+uPad[1].z?3:1;
    draw=int(padHash(ivec3(b,63))>>29u);
    turn=mod(float(b.x>>2)*73.+float(b.y>>2)*151.,180.)*.0174532925;
  }else if(dry){
    if(code<512u)return -1;
    turn=float(code&511u)*.0061359232;
  }
  vec2 d=l+(uR01O.xz-(vec2(b)+.5)*240.);
  float k=cos(turn),s=sin(turn);
  uv=vec2(k*d.x-s*d.y,s*d.x+k*d.y);
  vec2 at=(uv+vec2(200.,162.))/vec2(100.,30.),size=vec2(dry?50.:100.,30.);
  if(dry)at.x*=2.;
  vec2 id=floor(at),m=(at-id)*size;
  m=min(m,size-m);
  edge=min(min(m.x,m.y),115.5-max(abs(d.x),abs(d.y)));
  if(dry){
    int h=px>24.?0:int(padHash(ivec3(b,72+int(id.y)*8+int(id.x)))>>29u);
    return 28+set*12+(first+((h*h)>>2))%12;
  }
  // Where a pixel holds a whole paddy only the mean of the crop is left.
  if(px>24.)return crop*9-1;
  return crop*9-9+((draw*9+int(padHash(ivec3(b,72+int(id.y)*8+int(id.x)))>>29u)*7)>>4);
}
/* /paddy */
/* wood */
#define KR_CANOPY
// The paved squares share this text without the season of the ground.
#ifndef KR_SEASON
uniform vec3 uSgT;uniform float uSgA;
#endif
// Nearest crown of a 7.5 m cell: offset from its stem in crown radii, height of the dome, and two random numbers.
vec3 crowns(vec2 p,out vec2 pick){
  vec2 c=floor(p),f=p-c,at=vec2(0.);
  float best=9.;
  pick=vec2(.5);
  for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){
    vec2 g=vec2(float(i),float(j)),n=mod(c+g,1024.)+.5;
    float a=trH(n),b=trH(n+vec2(37.,11.)),r=.62+.3*trH(n+71.);
    vec2 d=(f-g-.12-.76*vec2(a,b))/r;
    float q=dot(d,d);
    if(q<best){best=q;at=d;pick=vec2(fract(a*7.3+b),fract(b*5.7+a*3.1));}
  }
  return vec3(at/max(1.,sqrt(best)),sqrt(max(0.,1.-best)));
}
/* /wood */
/* far town */
// Beyond the tiles with their own buildings only the blocks of the skyline stood on bare ground. The small buildings between them are
// drawn into the ground here, each pixel walking its ray through a layout of lots, so they show walls, windows and a roof without a
// single triangle. Where they stand is surveyed: red of tSeoulNight by day (textures/seoul-town.webp, scripts/bake-seoul-town.mjs).
// Each single house, its size, 5 to 11 m of height and its colours are an estimate (추정); roof shares follow ROOF_PALETTE.
// uTown: direction to the sun, on. uTownMask: 16 x 16 tiles from uTownAt, a bit per tile that shows its real buildings.
uniform vec4 uTown,uTownMask[4];uniform vec2 uTownAt;
float fcH(vec2 c){vec3 q=fract(c.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// Height of the house at q, 0 on a street, a yard or an empty lot. box: place in the footprint and its half size in metres. turn: cos and sin of the block.
float fcLot(vec2 q,float cover,inout float id,inout vec4 box,inout vec2 turn){
  vec2 bc=floor(q/92.),bl=q-(bc+.5)*92.;
  float br=fcH(bc),a=(br-.5)*1.3;
  turn=vec2(cos(a),sin(a));id=0.;box=vec4(0.);
  if(max(abs(bl.x),abs(bl.y))>42.)return 0.;
  vec2 L=vec2(15.,19.),r=vec2(turn.x*bl.x-turn.y*bl.y,turn.y*bl.x+turn.x*bl.y)/L+br*7.;
  vec2 lc=floor(r);
  id=fcH(lc+bc*7.31);
  box=vec4((r-lc-.5)*L,L*(.5-vec2(.09*(1.+id),.08*(1.+fract(id*5.3)))));
  if(id>cover||abs(box.x)>box.z||abs(box.y)>box.w)return 0.;
  return 5.+6.*fract(id*7.7);
}
vec3 fcTown(vec2 w,vec3 d,float cover,vec3 ground,vec3 sun){
  // Below 11 degrees the walls are drawn shorter than they are, so that a step of the walk stays narrower than a house.
  vec2 o=d.xz/max(.2,-d.y);
  float px=length(fwidth(w));
  float id=0.,H=0.,y=11.,hit=-1.;vec4 box=vec4(0.);vec2 turn=vec2(0.);
  for(int i=0;i<6;i++){
    H=fcLot(w-o*y,cover,id,box,turn);
    if(H>0.&&H>=y){hit=y;break;}
    y-=1.8334;
  }
  vec3 lane=ground*.74;
  // Seen from afar the tiles with real buildings are about as bright as bare ground (measured in Gangnam and from Namsan).
  vec3 avg=ground*mix(.76,.93,cover)*(.88+.24*fcH(floor(w/92.)));
  float far=S(6.,18.,px);
  if(hit<0.)return mix(lane,avg,far);
  float lo=hit,hi=min(11.,hit+1.8334);
  for(int i=0;i<3;i++){
    float m=.5*(lo+hi),id2=0.;vec4 b2=vec4(0.);vec2 t2=vec2(0.);
    float H2=fcLot(w-o*m,cover,id2,b2,t2);
    if(H2>0.&&H2>=m){lo=m;H=H2;id=id2;box=b2;turn=t2;}else hi=m;
  }
  vec3 col;
  vec2 e=box.zw-abs(box.xy);
  if(H-lo<.75){
    float pick=fract(id*13.7);
    col=pick<.27?vec3(.069,.188,.133):pick<.60?vec3(.45,.455,.434):pick<.84?vec3(.254,.266,.275):pick<.93?vec3(.243,.126,.084):vec3(.107,.116,.133);
    col*=1.-.28*(1.-S(.5,.9+px,min(e.x,e.y)));
  }else{
    bool fx=e.x<e.y;
    vec2 nl=fx?vec2(sign(box.x),0.):vec2(0.,sign(box.y));
    vec2 nw=vec2(turn.x*nl.x+turn.y*nl.y,turn.x*nl.y-turn.y*nl.x);
    float wp=fract(id*29.3);
    col=wp<.38?vec3(.62,.59,.53):wp<.62?vec3(.72,.71,.68):wp<.84?vec3(.33,.17,.12):vec3(.38,.38,.37);
    vec2 f=fract(vec2((fx?box.y:box.x)/3.1,lo/2.9));
    float pane=step(.2,f.x)*step(f.x,.8)*step(.3,f.y)*step(f.y,.78)*step(2.9,lo);
    col=mix(col,vec3(.13,.15,.18),mix(.26,pane*.82,1.-S(1.2,3.6,px)));
    // The ground is lit from above, a wall from its side: as much darker or brighter as the sun stands high or low.
    col*=min(1.15,(.45+max(0.,dot(nw,sun.xz)))/(.45+max(0.,sun.y)));
    col*=.72+.28*S(0.,7.,lo);
  }
  return mix(col*.73,avg,far);
}
/* /far town */
/* surface scans */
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

