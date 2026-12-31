
uniform float uTrace;
// 0 keeps the estimated occupancy, 1 closed, 2 open.
// Read the bits from one vertex. Interpolation would change the last bays.
flat varying highp int vShopState;
int shTrade(int bay) {
  if (vShopState == 0) return 0;
  int i = bay - ((vShopState >> 20) & 1023);
  if (i < 0 || i >= 10) return 0;
  return (vShopState >> (i * 2)) & 3;
}
#define S smoothstep

uniform vec4 uWindowRates;
float t45Sample(int seed, int bay, int row) {
  uint h = uint(seed + 1) * 73856093u ^ uint(bay) * 19349663u ^ uint(row) * 83492791u;
  h = (h ^ (h >> 16u)) * 0x7feb352du;
  return float((h ^ (h >> 15u)) & 65535u) / 65536.0;
}
ivec4 t45Cell(vec2 uv) {
  ivec2 ij = ivec2(floor(uv)) + ivec2(0, int(floor(vT45 / 512. + .5)) * 512);
  int block = ij.y >> 9;
  int tag = max(0, block - 1);
  return ivec4(tag >> 1, ij.x, block > 0 ? ij.y - block * 512 - 16 : ij.y, tag & 1);
}
float t45Lit(ivec4 cell, int kind) {
  float rate = kind == 2 ? uWindowRates.w : kind == 1 ? uWindowRates.z
    : uWindowRates.x + uWindowRates.y * t45Sample(cell.x, 0, -17);
  return 1.0 - step(rate, t45Sample(cell.x, cell.y, cell.z));
}
uniform float uNight,uFacadeFill;uniform vec3 uSkyTint;varying vec3 vShW,vShN,vShL;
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
float trH(vec2 p){p=fract(mod(p,1024.)*vec2(127.1,311.7));p+=dot(p,p+34.23);return fract(p.x*p.y);}
float r11Lit(int sd,int bay,int row,int kind){\
if(uNight<.16)return 0.;\
float dsk=S(.20,.92,uNight),d2=dsk*dsk,bH=t45Sample(sd,0,-17);\
if(kind==2)return step(t45Sample(sd,bay,row),uWindowRates.w*mix(.26,1.,d2));\
if(kind==1){\
float base=uWindowRates.z*(.78+.44*bH)*mix(.22,1.,d2),fh=t45Sample(sd,-11,row),flM=fh<.26?.14:fh<.66?.91:1.78,p=clamp(base*flM,0.,.92),sh=t45Sample(sd,int(floor(float(bay)/3.)),row+73),wh=t45Sample(sd,bay,row);\
return sh<p?step(wh,.86):step(wh,p*.22);\
}\
float base=(uWindowRates.x+uWindowRates.y*bH)*mix(.28,1.,d2),fh=t45Sample(sd,-7,row),p=clamp(base*(.70+.60*fh),0.,.88),uh=t45Sample(sd,bay>>1,row+41),wh=t45Sample(sd,bay,row);\
return uh<p?step(wh,.82):step(wh,p*.20);\
}\
vec3 r11Col(int sd,int bay,int row,int kind){\
float dw=S(.40,.88,uNight);\
if(kind==1){\
float ft=t45Sample(sd,-19,row),st=t45Sample(sd,int(floor(float(bay)/3.)),row+157),ct=st<.68?ft:fract(ft+st*.73);\
vec3 c=ct<.52?vec3(.90,.95,1.):ct<.82?vec3(1.,.89,.70):vec3(1.,.74,.44);\
return mix(vec3(1.,.86,.64),c,dw);\
}\
float th=t45Sample(sd,bay>>1,row+131),wt=t45Sample(sd,bay,row+211),ct=wt<.72?th:fract(th+wt);\
vec3 c=ct<.34?vec3(.92,.95,1.):ct<.64?vec3(1.,.82,.56):ct<.93?vec3(1.,.64,.30):vec3(.68,.80,1.)*.62;\
return mix(vec3(1.,.80,.52),c,dw);\
}
float shStrip(float d,float radius,float aa){
return (1.-S(max(0.,radius-aa),radius+aa,abs(d)))*min(1.,radius/aa);
}
uniform sampler2D uBlock;
uniform float uWet;

uniform vec3 uBlockEye;
uniform float uBlockMix;
vec3 smoothBlock(sampler2D panorama,vec2 uv,float id){
vec2 size=vec2(textureSize(panorama,0))*.5; // two texels a step: the strip is evened out already (skyline-light.js), twigs and far windows would mottle the pane
vec2 at=uv*size-.5,f=fract(at);
at-=f;
vec2 far=(1.+3.*f*(1.+f)-2.*f*f*f)/6.;
vec2 low=at-.5+(.6666667-.5*f*f*(2.-f))/(1.-far);
vec2 high=at+1.5+f*f*f/(6.*far);
low.x=max(low.x,id*size.y+.5);
high.x=min(high.x,(id+1.)*size.y-.5);
low/=size;high/=size;
return mix(mix(textureLod(panorama,low,0.).rgb,textureLod(panorama,vec2(high.x,low.y),0.).rgb,far.x),
mix(textureLod(panorama,vec2(low.x,high.y),0.).rgb,textureLod(panorama,high,0.).rgb,far.x),far.y);
}
vec3 streetReflection(sampler2D panorama,vec3 fallback,vec3 pos,vec3 normal,float pane){
if(uBlockMix<.01 || pane<.01)return fallback;
vec3 offset=pos-uBlockEye;
float reach=dot(offset.xz,offset.xz);
if(reach>22500.)return fallback;
vec3 eye=normalize(cameraPosition-pos);
vec3 ray=reflect(-eye,normal);
float a=max(.0001,dot(ray.xz,ray.xz));
float b=dot(offset.xz,ray.xz);
float span=sqrt(reach);
float away=smoothstep(0.,.35,b/max(.001,sqrt(a)*span));
float weight=pane*mix(1.-smoothstep(16.,70.,span),1.-smoothstep(60.,150.,span),away);
if(weight<.004)return fallback;
float back=min(b,0.);
float wall=max(1444.,(reach-back*back/a)*mix(1.1142,9.,away*smoothstep(36.,60.,span)));
vec3 hit=offset+ray*((sqrt(b*b+a*(wall-reach))-b)/a);
bool x=abs(hit.x)>abs(hit.z);
float m=x?hit.x:hit.z;
float id=(x?0.:2.)+step(m,0.);
vec2 coord=vec2((x?hit.z:-hit.x)*sign(m),hit.y)/max(.001,abs(m));
float steep=max(0.,abs(coord.y)-.5);
coord.y=sign(coord.y)*(min(abs(coord.y),.5)+.5*steep/(.5+steep));
vec2 uv=.5+.5*clamp(coord,vec2(-.995),vec2(.995));
uv.x=(uv.x+id)*.25;
vec3 rgb=span<24.?smoothBlock(panorama,uv,id):textureLod(panorama,uv,0.).rgb;
float fresnel=1.-clamp(dot(eye,normal),0.,1.);
vec3 tint=mix(vec3(.69,.86,.96),vec3(1.),fresnel);
vec3 local=tint*rgb*rgb*(.46+.62*fresnel);
return mix(fallback,local,weight*.83);
}
