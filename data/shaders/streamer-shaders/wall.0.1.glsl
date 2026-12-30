
uniform float uTrace;
#define S smoothstep
/* relief cells */
#ifndef FACADE_RELIEF
uniform highp uvec4 uRelief[2];
uniform highp vec2 uReliefAt;
bool reliefCell(vec2 cell){
vec2 d=(cell+.5)*32.-uReliefAt;
if(dot(d,d)>28900.)return false;
ivec2 c=ivec2(cell)&15;
int i=c.y*16+c.x;
return ((uRelief[i>>7][(i>>5)&3]>>uint(i&31))&1u)!=0u;
}
#endif
/* /relief cells */
varying vec3 vR01W,vR01N;\
varying float vR01D;\
vec3 r01Pv(vec3 tn,vec3 T,vec3 B,vec3 N,float s){\
tn=tn*2.-1.;\
tn.xy*=s;\
return normalize((viewMatrix*vec4(normalize(T*tn.x+B*tn.y+N*tn.z),0.)).xyz);\
}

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
uniform float uNight,uWet,uSnow;uniform vec3 uSkyTint;
#define WSN (mix(vec3(.87,.935,1.),uSkyTint,.22-.16*uNight)*mix(vec3(1.),vec3(.47,.56,.56),uNight))
uniform float uFacadeFill,uR01Giwa,uR01Granite;\
uniform highp sampler2DArray tR01Colour,tR01Data;\
uniform float uWallRough;\
uniform float uR01Fac;\
uniform sampler2D tR01BrickA,tR01At;\
varying vec3 vR01L;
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
float r02At(vec2 u,vec2 o,vec2 dx,vec2 dy,float m){\
float l=log2(max(max(length(dx),length(dy))*512.,1e-6)),e=(.5*exp2(clamp(l,0.,4.))+.5)/512.;\
return mix(textureGrad(tR01At,o+clamp(fract(u),e,1.-e)*.5,dx*.5,dy*.5).b,m,S(3.,4.,l));\
}\
/* estate towers */
// Columns of a new apartment tower: bays 0 and 3 of four are living rooms, wide and next to each other.
float estateWide(int bay){int q=bay&3;return q==0||q==3?1.:0.;}
// d = cladding code (6000 charcoal, 7000 bronze brown, 8000 navy), plan = window pattern: 9 white frames in front of grey,
// 10 dark glazed columns, 11 a pale tower with one dark stripe.
vec3 estateTone(vec3 c,float d,int plan,int bay,int row){
vec3 dark=d<6500.?vec3(.088,.093,.10):d<7500.?vec3(.118,.102,.09):vec3(.074,.086,.108);
int q=bay&3;
if(row<3)return mix(c,vec3(.23,.215,.195),.8);
if(plan==9)return q==0||q==3?c:c*.6;
if(plan==10)return q==0||q==3?dark*1.35:c;
return q==1?dark:c;
}
/* /estate towers */
/* apartment paint */
// Painted apartment blocks. The hue of the wall colour carries the number of the scheme of the estate, and aptInk, aptBay and the
// order of the bays are the same as PAINT and aptWall in public/structs/house-types.js. All colours and layouts are estimates.
int aptScheme(vec3 c){
float q=((c.r-c.b)/max(c.r+c.g+c.b,1e-4)-.03)*5000.;
return q>0.&&q<24.?int(q):-1;
}
// Bedrooms and kitchens have narrower windows. s: number of the scheme, -1 for other houses.
float aptSide(int s,int bay){return s>=0&&bay-int(floor(float(bay)/3.))*3==1?.29:.12;}
// part: 0 base, 1 second tone, 2 accent
const vec3 APT[24]=vec3[24](
  vec3(.76,.755,.735),vec3(.46,.505,.54),vec3(.20,.26,.335),
  vec3(.77,.715,.61),vec3(.57,.46,.345),vec3(.33,.215,.145),
  vec3(.765,.76,.725),vec3(.49,.565,.46),vec3(.165,.285,.215),
  vec3(.665,.665,.655),vec3(.40,.405,.41),vec3(.56,.285,.115),
  vec3(.785,.725,.625),vec3(.63,.455,.345),vec3(.41,.19,.12),
  vec3(.775,.77,.755),vec3(.36,.445,.56),vec3(.075,.115,.22),
  vec3(.695,.635,.53),vec3(.47,.405,.305),vec3(.27,.225,.155),
  vec3(.71,.71,.70),vec3(.485,.49,.495),vec3(.255,.26,.27));
vec3 aptInk(int s,int part){return APT[clamp(s,0,23)/3*3+part];}
vec3 aptBay(int s,int bay,int row){
int lay=s-s/3*3,q=bay-int(floor(float(bay)/6.))*6;
if(row<(lay==1?3:1))return aptInk(s,1);
if(lay==0&&q==0)return aptInk(s,2);
return lay==2&&(q==2||q==3)?mix(aptInk(s,0),aptInk(s,1),.5):aptInk(s,0);
}
// The end wall. t runs from 0 to 1 along it, v counts storeys from the ground, rows is their number. The number of the block hangs in
// the middle of the top two storeys (src/apt-numbers.js), so that part keeps the base colour.
vec3 aptGable(int s,float t,float v,float rows,vec2 w){
int lay=s-s/3*3;
vec3 c=aptInk(s,0);
float m=abs(t-.5);
if(lay==0){
c=mix(c,aptInk(s,2),S(.335-w.x,.335+w.x,m)*(1.-S(.43-w.x,.43+w.x,m)));
c=mix(c,aptInk(s,1),S(.29-w.x,.29+w.x,m)*(1.-S(.315-w.x,.315+w.x,m)));
}else if(lay==1){
float h=max(3.,rows*.42);
c=mix(aptInk(s,1),c,S(h-w.y,h+w.y,v));
c=mix(c,aptInk(s,2),1.-S(.16-w.y,.16+w.y,abs(v-h-.3)));
}else{
float panel=(1.-S(.27-w.x,.27+w.x,m))*S(2.-w.y,2.+w.y,v)*(1.-S(rows-3.3-w.y,rows-3.3+w.y,v));
c=mix(c,aptInk(s,2),panel);
c=mix(c,aptInk(s,1),S(.4-w.x,.4+w.x,m));
}
return mix(aptInk(s,1),c,S(1.-w.y,1.+w.y,v));
}
/* /apartment paint */
/* cladding colour */
// Finishes that set small shop blocks apart from their neighbours: white render, bare concrete, near-black and deep green tile,
// perforated sheet. h is the hue of the base colour. Its fine digits differ from building to building and are the same on every side,
// so they serve as the seed. Colours and shares are estimates. a: 0 tile, .5 stone, 1 metal, 1.25 perforated metal, 1.75 render, 2 concrete.
vec4 streetFinish(vec4 k,float h){
float f=fract(h*1733.);
return f<.10?vec4(.64,.635,.615,1.75):f<.19?vec4(.37,.365,.35,2.):f<.26?vec4(.07,.075,.08,0.):f<.33?vec4(.47,.48,.49,1.25)
:f<.36?vec4(.13,.135,.14,1.25):f<.40?vec4(.10,.145,.12,0.):k;
}
vec4 claddingOf(vec3 c){
float q=(c.b-c.r)*10./max(c.r+c.g+c.b,1e-4)-.55;
vec4 k=vec4(.5,.45,.375,0.);
k=mix(k,vec4(.4,.39,.37,.5),S(.15,.17,q));
k=mix(k,vec4(.44,.455,.47,1.),S(.33,.35,q));
k=mix(k,vec4(.42,.36,.29,.5),S(.49,.51,q));
k=mix(k,vec4(.24,.25,.26,1.),S(.65,.67,q));
k=mix(k,vec4(.2,.135,.095,0.),S(.79,.81,q));
k=mix(k,vec4(.1,.11,.12,1.),S(.91,.93,q));
k=mix(k,vec4(.09,.112,.144,1.),S(1.14,1.16,q));
return streetFinish(k,(c.r-c.b)/max(c.r+c.g+c.b,1e-4));
}
// Three more window layouts for the same buildings: 0 wide bays, 5 thirds, 1 punched, 2 ribbon (estimated shares).
int cladClass(float h){
float f=fract(h*611.);
return f<.4?0:f<.62?5:f<.82?1:2;
}
/* /cladding colour */
/* finish colour */
// Granite slabs, small tile and sheet metal on ordinary shop buildings. The hue of the base colour picks the finish,
// so the walls with windows, the roof edge and the reveals agree. Blank side walls stay plain render. Colours and shares are estimates. a: 0 tile, .5 stone, 1 metal.
vec4 finishOf(vec3 c){
float s=c.r+c.g+c.b,h=(c.r-c.b)/max(s,1e-4);
vec4 k=vec4(.43,.45,.47,1.);
k=mix(k,vec4(.15,.152,.155,.5),S(-.0406,-.0394,h));
k=mix(k,vec4(.46,.455,.445,.5),S(-.0156,-.0144,h));
k=mix(k,vec4(.6,.6,.575,0.),S(.0024,.0036,h));
k=mix(k,vec4(.52,.505,.475,.5),S(.0474,.0486,h));
k=mix(k,vec4(.58,.555,.495,0.),S(.0614,.0626,h));
k=mix(k,vec4(.60,.57,.505,2.),S(.0670,.0682,h));
k=mix(k,vec4(.50,.505,.495,2.),S(.0701,.0713,h));
k=mix(k,vec4(.52,.475,.43,.5),S(.0734,.0746,h));
k=mix(k,vec4(.5,.48,.45,.5),S(.0874,.0886,h));
k=mix(k,vec4(.26,.165,.125,0.),S(.0994,.1006,h));
k=mix(k,vec4(.47,.405,.32,0.),S(.1114,.1126,h));
return vec4(k.rgb*clamp(.45+.3*s,.6,1.1),k.a);
}
/* /finish colour */
/* brick tone */
// Fired clay is brown-red, not signal red. The hue jitter each building already carries picks how brown,
// dark and faded its batch is (estimated). Smooth, so the shaded sides of one building agree.
vec3 brickTone(vec3 c){
float l=dot(c,vec3(.2126,.7152,.0722)),h=(c.r-c.b)/max(c.r+c.g+c.b,1e-4);
return mix(vec3(l),c*vec3(.93,1.,1.03),.68+.12*sin(h*60.))*(1.+.14*sin(h*41.+2.));
}
/* /brick tone */
vec3 r12Rg(vec3 c,int sd,float by,out int a){\
a=0;\
vec2 p=floor(vR01W.xz/100.);\
if(p.x>-194.&&p.x<188.&&p.y>-150.&&p.y<163.)return c;\
float rb=(c.r-c.b)/max(c.r+c.g+c.b,1e-4);if(rb<.125&&rb>=-.075)return c;float h=t45Sample(sd,-29,-31),g=t45Sample(sd,-37,-41);\
int i=int(g*8.);\
if(rb>=.125){\
if(p.x>1633.&&p.x<2067.&&p.y>2403.&&p.y<2870.&&h<.7&&by>18.+t45Sample(sd,-43,-47)*20.){\
a=1;\
return i==0?vec3(.212,.451,.665):i==1?vec3(.275,.651,.468):i==2?vec3(.888,.637,.147):i==3?vec3(.888,.381,.451):i==4?vec3(.871,.366,.111):i==5?vec3(.485,.381,.693):i==6?vec3(.117,.533,.552):vec3(.879,.838,.686);\
}\
}\
else if(rb<-.075&&h<.6){\
a=4;\
i=i&3;\
return i==0?vec3(.4,.133,.076):i==1?vec3(.279,.071,.043):i==2?vec3(.349,.133,.087):vec3(.428,.218,.119);\
}\
return c;\
}\
float hdBrick(vec2 m,vec2 dx,vec2 dy);\
vec3 r02Brk(vec3 c,vec2 m,vec2 dx,vec2 dy){\
float hd=hdBrick(m,dx,dy);\
if(hd>=0.)return c*hd;\
vec3 a=textureGrad(tR01BrickA,m*1.0625,dx*1.0625,dy*1.0625).rgb;\
float l=dot(a,vec3(.2126,.7152,.0722)),hi=max(a.r,max(a.g,a.b)),s=(hi-min(a.r,min(a.g,a.b)))/max(hi,1e-3);\
return mix(c*(l/.112)*mix(vec3(1.),a/max(l,1e-3)*(.112/vec3(.1548,.1019,.0859)),.45),vec3(1.,.98,.95)*clamp(l*1.25,.12,.4),1.-S(.08,.16,s));\
}\
float r02Pl(vec2 m,vec2 dx,vec2 dy){\
return .72+.56*r02At(m*.48828125,vec2(.5),dx*.48828125,dy*.48828125,.5);\
}\
vec3 r02Bp(vec2 u,vec2 o,vec2 dx,vec2 dy,float k,vec3 T,vec3 N){\
float h=r02At(u,o,dx,dy,0.);\
return normalize(N-k*((r02At(u+vec2(1./512.,0.),o,dx,dy,0.)-h)*T+(r02At(u+vec2(0.,1./512.),o,dx,dy,0.)-h)*cross(N,T)));\
}\
float pxH(vec2 p){\
p=fract(p*vec2(123.34,456.21));\
p+=dot(p,p+45.32);\
return fract(p.x*p.y);\
}\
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
/* blank walls */
// Cement render on walls without windows: pours, overpainted patches, a few hairline cracks and rain runs.
// p is in metres along and up the wall, px metres per pixel. All of it is an estimate, no wall was surveyed.
vec3 cementWear(vec2 p,float px,float k){
float fine=1.-S(.03,.12,px),n=trN(p*vec2(.43,.61)+k*37.),m=trN(p*1.9+n*2.3+11.);
float aa=.012+px*.45,fresh=S(.61-aa,.61+aa,n*.9+m*.1);
vec2 e=abs(fract(p/vec2(1.8,.9)+vec2(k*7.,.3))-.5)*vec2(1.8,.9);
float w=.004+px*.6,joint=1.-S(w*.5,w*1.5,min(.9-e.x,.45-e.y));
float split=1.-S(w*.3,w,abs(trN(p*vec2(.52,.83)+m*.36+k*53.)-.5));
float run=S(.5,.86,trN(vec2(p.x*3.7+k*9.,p.y*.21))*.75+m*.25);
return mix(vec3(.93,.92,.90),vec3(1.10,1.09,1.05),fresh)*(.90+.2*m)
*(1.-(joint*.42+split*S(.42,.6,n)*(1.-fresh)*.50)*min(1.,.012/px)*fine)*(1.-vec3(.20,.22,.25)*run*(1.-.5*fresh));
}
/* /blank walls */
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
vec3 c=ct<.34?vec3(.93,.96,1.):ct<.80?vec3(1.,.89,.70):vec3(1.,.74,.44);\
return mix(vec3(1.,.86,.64),c,dw);\
}\
float th=t45Sample(sd,bay>>1,row+131),wt=t45Sample(sd,bay,row+211),ct=wt<.72?th:fract(th+wt);\
vec3 c=ct<.34?vec3(.92,.95,1.):ct<.64?vec3(1.,.82,.56):ct<.93?vec3(1.,.64,.30):vec3(.68,.80,1.)*.62;\
return mix(vec3(1.,.80,.52),c,dw);\
}
/* finishes */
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

// Array layers have no gradient. Pass the original two-dimensional
// derivatives so their mip and anisotropic filtering match the 2D maps.
vec3 surfaceRead(highp sampler2DArray source,vec3 uv,vec2 dx,vec2 dy){
return textureGrad(source,uv,dx,dy).rgb;
}
uniform float uExterior,uCladding;
float hdBrick(vec2 m,vec2 dx,vec2 dy){
if(uCladding<.5)return -1.;
const float k=1.;
vec3 albedo=readScan(vec2(0.,1.),m*k,dx*k,dy*k).tint;
return dot(vec3(.30,.58,.12),albedo);
}
vec2 exteriorCell(float id,vec2 uv,vec2 dx,vec2 dy){
vec2 cell=vec2(mod(id,4.),3.-floor(id*.25));
vec2 coord=(cell*256.+4.+fract(uv)*248.)/1024.;
return surfaceRead(tR01At,coord,dx*.2421875,dy*.2421875).rg;
}
/* /finishes */
/* dayGlass */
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
float officeBox(vec2 p,vec2 halfSize,float aa){
vec2 d=abs(p)-halfSize;
return 1.-smoothstep(-aa,aa,max(d.x,d.y));
}
vec3 officeInterior(vec2 uv,vec2 slope,float seed,float aa){
#ifdef ROOM_LAYER
vec4 furniture=furnishedRoom(vViewPosition);
if(furniture.a>=.999) return furniture.rgb;
#endif
uv=clamp(uv,vec2(.001),vec2(.999));
vec2 extent=(.5+sign(slope)*(uv-.5))/max(abs(slope),vec2(.001));
// One layout per room. Keep variation independent of the colour of its lamps.
vec3 plan=fract((seed+.137)*vec3(17.13,31.71,7.43));
float rear=.86+.45*plan.z;
float depth=min(rear,min(extent.x,extent.y));
vec2 hit=uv-slope*depth;
float side=1.-smoothstep(.002,.018+aa,min(hit.x,1.-hit.x));
float ceiling=smoothstep(.98-aa,1.,hit.y);
float back=1.-smoothstep(.0,.028+aa,rear-depth);
float floorShade=smoothstep(0.,.14+aa,hit.y);
float recess=smoothstep(0.,.29,depth);
vec3 wall=mix(vec3(.65,.81,.96),vec3(1.22,1.03,.78),seed);
// Wall wash beneath the luminaires, with darker corners and skirting.
float wash=1.-abs(hit.x-plan.y);
vec3 light=wall*(.27+.23*hit.y+.25*side+.38*ceiling)*(.39+.61*floorShade);
light*=mix(.42,1.,recess)*(.64+.36*wash+.23*hit.y*wash);
light*=1.-.27*(1.-back)*(1.-smoothstep(.0,.15,rear-depth));
float detail=1.-smoothstep(.012,.044,aa);
// Long strip lights or paired recessed panels, set into a ceiling grid.
float panels=step(.47,plan.z);
vec2 tile=vec2(abs(hit.x-.5)-.23*panels,fract(depth*(2.+panels))-.5);
float strip=officeBox(tile,vec2(.32-.22*panels,.06+.09*panels),aa*2.);
float joint=min(abs(fract(hit.x*6.)-.5),.5-abs(tile.y));
light*=1.-.18*ceiling*detail*(1.-smoothstep(.002,.024+aa*4.,joint));
light+=vec3(1.68,1.65,1.54)*strip*ceiling*(.48+.52*detail);
// Rear storage wall or a glazed door. Never project it onto the ceiling.
vec2 unit=hit-vec2(.24+.52*plan.y,0.);
float shelves=step(.48,plan.y);
float cabinet=officeBox(unit-vec2(0.,.36),vec2(.105+.115*shelves,.36),aa);
float inset=officeBox(unit-vec2(0.,.47),vec2(.078+.12*shelves,.19),aa);
float shelf=smoothstep(.06,.14+aa*6.,fract(unit.y*8.));
light*=1.-back*cabinet*(.64-inset*mix(.41,.23*shelf*detail,shelves));
// Keep large tables and chairs legible as the monitor details drop out.
if(plan.x>.18){
float meeting=step(.74,plan.x);
float plane=.24+.24*plan.z;
float width=.21+.15*meeting;
vec2 desk=uv-slope*plane-vec2(.5+(.5-plan.y)*(.46-.29*meeting),0.);
float table=officeBox(desk-vec2(0.,.239),vec2(width,.014),aa);
float legs=officeBox(vec2(abs(desk.x)-width+.032,desk.y-.12),vec2(.011,.12),aa);
float visible=smoothstep(plane-aa,plane+aa,depth);
light*=1.-visible*max(.74*table,.83*legs);
// A swivel chair sits in front of the desk, on a separate depth plane.
vec2 seat=desk+slope*.095;
seat.x=mix(seat.x+.056,abs(seat.x)-.181,meeting);
float chair=officeBox(seat-vec2(0.,.215),vec2(.061,.108),aa);
float base=officeBox(seat-vec2(0.,.062),vec2(.012,.061),aa);
light*=1.-smoothstep(plane-.095-aa,plane-.095+aa,depth)*max(.71*chair,.83*base);
if(meeting<.5){
float screenX=mix(desk.x-.069,abs(desk.x)-.087,step(.51,plan.x));
float screen=officeBox(vec2(screenX,desk.y-.35),vec2(.076,.062),aa);
float stand=officeBox(vec2(screenX,desk.y-.27),vec2(.011,.032),aa);
light*=1.-visible*.86*max(screen,stand);
}
}
#ifdef ROOM_LAYER
light=mix(light,furniture.rgb,furniture.a);
#endif
return light;
}

vec3 skyGlass(vec3 eye,vec3 N,vec3 pos,vec3 tint,float fr,float aa,float level){
float facing=clamp(dot(eye,N),.24,1.);
vec2 tangent=vec2(N.z,-N.x);
float u=dot(pos.xz-eye.xz*(23./facing),tangent)/21.;
float h=level*3.35-eye.y*(23./facing);
float seed=fract(floor(u)*.618+.23);
float top=10.+seed*34.;
float sky=S(top-.6,top+.6,h);
float strip=fract(h/(3.1+.7*seed));
float slab=1.-S(.24,.36,abs(strip-.55));
float post=1.-S(.35,.49,abs(fract(u*12.)-.5));
float detail=aa*S(.34,.72,facing);
float panes=mix(.53,slab*post,detail);
float tower=(.42-.26*panes)*(.71+.51*seed);
float horizon=mix(.38,1.,S(0.,37.,h));
float l=mix(horizon,mix(tower,horizon,sky),aa);
return mix(uSkyTint,tint,.54)*(.158+fr*.23)*l*(1.-.98*uNight);
}
/* /dayGlass */
/* nightRoom */
// A lit room behind a pane, for homes and small offices close to the camera. p: bay and storey fraction, s: view slope.
// One flat ceiling panel (homes) or strip lights (offices), papered walls with a moulding, a wardrobe or shelf, an indoor unit, and the
// curtain, blind or obscured glass of the daytime picture lit from behind. tv: only a screen is on. All of it is estimated.
vec3 nightRoom(vec2 p,vec2 s,float a,float b,float work,float tv,float aa,vec4 cov){
const float top=.95;
float deep=.8+.5*a;
float dc=s.y<0.?(top-p.y)/max(-s.y,.001):9.;
float df=s.y>0.?p.y/max(s.y,.001):9.;
float ds=(s.x>0.?p.x+.2:1.2-p.x)/max(abs(s.x),.001);
float d=min(min(dc,df),min(ds,deep));
vec3 h=vec3(p-s*d,d);
vec3 l=mix(vec3(.36+.28*b,top-.03,.45*deep),vec3(b<.5?.05:.95,.34,.62*deep),tv);
vec3 q=h-l;
float glow=1.45/(1.+6.*dot(q,q));
vec3 c;
if(dc<=d){
c=vec3(.30+.75*glow)*vec3(1.,.995,.98);
vec2 m=abs(h.xz-l.xz)-vec2(.13,.12);
if(work>.5)m=vec2(abs(fract(h.x*1.5+b)-.5)-.29,(abs(fract(d*2.4+.2)-.5)-.09)*.6);
c+=vec3(2.1)*(1.-tv)*(1.-S(-aa,aa,max(m.x,m.y)));
}else if(df<=d)c=vec3(.42,.33,.25)*glow;
else{
bool side=ds<=d;
vec3 paper=a<.4?vec3(.86,.85,.81):a<.75?vec3(.80,.76,.68):vec3(.70,.74,.74);
c=paper*(side?.78:1.)*(.12+.95*glow)*mix(.50,1.05,S(.2,.9,h.y));
c*=1.-.36*(1.-work)*S(top-.05-aa,top-.05+aa,h.y);
if(!side){
vec2 u=vec2(abs(h.x-.12-.76*fract(b*5.3))-.15-.12*a,h.y-.50-.26*fract(b*9.1));
float box=(1.-S(-aa,aa,max(u.x,u.y)))*step(.3,fract(a*3.7+b));
float seam=1.-S(.004,.008+aa,abs(fract(h.x*3.7+b)-.5)*.27);
vec3 wood=work>.5?vec3(.50,.52,.53):fract(b*3.3)<.5?vec3(.40,.27,.17):vec3(.78,.76,.71);
c=mix(c,wood*(.10+.72*glow)*(1.-.35*seam),box);
// a wall unit of the air conditioner with its shadow
vec2 w=vec2(abs(h.x-.28-.44*b)-.11,h.y-.76);
float unit=(1.-S(-aa,aa,w.x))*(1.-box)*step(.35,fract(a*5.9+b*2.));
c*=1.-.26*unit*(1.-S(-aa,aa,abs(w.y+.062)-.02));
c=mix(c,vec3(.90,.91,.90)*(.16+1.05*glow),unit*(1.-S(-aa,aa,abs(w.y)-.045)));
}
}
vec3 k=vec3(p,.02)-l;
float back=.10+1.75/(1.+8.*dot(k,k));
return mix(c,cov.rgb*back*mix(.62,1.08,S(.2,.68,p.y)),cov.a*.95);
}
/* /nightRoom */
