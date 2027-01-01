
uniform float uTrace;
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
// Share of a pixel w wide that a band of width b covers, repeated once per unit. x = 0 is the start of the band.
// Exact at any distance, so floors and piers melt into their mean instead of flickering.
float bandShare(float x,float b,float w){
w=max(w,.002);
vec2 e=vec2(x-.5*w,x+.5*w),run=floor(e)*b+min(fract(e),b);
return (run.y-run.x)/w;
}
uniform float uNight,uRD,uFacadeFill;\
uniform vec2 uRS;\
uniform vec3 uSkyTint;\
varying vec3 vPxW,vPxN;\
float pxH(vec2 p){\
p=fract(p*vec2(123.34,456.21));\
p+=dot(p,p+45.32);\
return fract(p.x*p.y);\
}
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
/* dayGlass */
uniform sampler2D uBlock;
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

#ifdef USE_ROUGHNESSMAP
vec2 glassUV(vec3 eye,vec3 N,vec3 pos,vec2 pu,float storey){
float facing=max(.25,dot(eye,N));
vec2 tangent=vec2(N.z,-N.x);
float u=dot(pos.xz-eye.xz*(28./facing),tangent);
float y=(storey+pu.y)*3.8-eye.y*(28./facing);
vec2 uv=vec2(u+435.75,y+6.)+(pu-.5)*vec2(.24,.13);
uv*=vec2(1./112.,1./56.);
uv.y=clamp(uv.y,.044,.93);
return uv;
}
vec3 skyGlass(vec2 sky,vec3 tint,float fr){
vec3 sun=mix(uSkyTint,tint,.41)*(.21+.13*fr)*(.03+.97*sky.r*sky.r);
vec3 lights=mix(vec3(1.,.59,.28),vec3(.41,.75,1.),sky.r);
vec3 night=lights*(.26+.16*fr)*sky.g*sky.g+vec3(.002,.005,.011)*sky.r;
return mix(sun,night,uNight);
}
#else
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
#endif
/* /dayGlass */
