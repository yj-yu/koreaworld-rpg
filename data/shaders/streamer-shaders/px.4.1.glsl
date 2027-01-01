#ifdef USE_MAP
{\
vec3 tf=vPxW-cameraPosition;\
float d2=dot(tf,tf),pm=gPm*(1.-gRf);\
ivec4 wCl=t45Cell(vMapUv);\
bool tgd=vMapUv.y>=512.;\
int pRow=tgd?wCl.z:int(floor(vPxW.y/2.9)),pKind=tgd?wCl.w:0;\
vec2 pBlk=floor(vPxW.xz*.04);\
int pSd=tgd?wCl.x:int(pBlk.x)*37+int(pBlk.y)*97,pBay=int(floor(vMapUv.x*uRS.x));\
float cLt=r11Lit(pSd,pBay,pRow,pKind),nP=S(.16,.95,uNight),nB=nP*mix(.34,1.,nP);\
vec3 lt=r11Col(pSd,pBay,pRow,pKind);
/* eveningPalette */
if(uNight>.5&&cLt>.01){
  float phase=float(wCl.x)*.73+float(pRow)*.271;
  float level=fract(phase*(phase+.87));
  vec3 tint=mix(vec3(1.),mix(vec3(.76,.95,1.17),vec3(.98,1.,.97),fract(phase*1.57)),float(pKind));
  lt*=mix(vec3(1.),(.32+.68*lt)*tint*(.45+.65*level),S(.5,.95,uNight));
}
#ifndef USE_ROUGHNESSMAP
if(uNight>.5&&gWm>.01){
  float urban=max(float(pKind),S(1.7,6.,float(pRow)));
  gReflect*=1.+.77*(.32+.68*urban)*S(.5,.95,uNight)/max(.04,1.-.96*uNight);
}
#endif
if(uNight>.5&&cLt>.01&&gPm<1.&&gLod<1.&&gRf<.5&&pRow!=0){
  float lip=1.-S(.012,.126,abs(fract(vMapUv.y)-.14));
  gReflect+=lt*(.007+.053*lip)*gWm*(1.-gPm)*(1.-gLod)*S(.5,.95,uNight);
}
/* /eveningPalette */
if(gRf>.5)totalEmissiveRadiance=vec3(0.);\
else if(d2<122500.&&pm>.001){\
float df=1.-S(57600.,122500.,d2);\
vec3 N=normalize(vPxN),cr=cross(vec3(0.,1.,0.),N),T=length(cr)>1e-4?normalize(cr):vec3(1.,0.,0.),B=normalize(cross(N,T)),V=tf*inversesqrt(max(d2,1e-6)),r=vec3(dot(V,T),dot(V,B),-dot(V,N));\
float rx=abs(r.x)<1e-4?(r.x>=0.?1e-4:-1e-4):r.x,ry=abs(r.y)<1e-4?(r.y>=0.?1e-4:-1e-4):r.y,rz=max(.05,r.z);\
vec2 su=vMapUv*uRS,cid=vec2(floor(su.x),float(pRow)),lu=fract(su);\
float tx=((rx>0.?1.:0.)-lu.x)/rx,ty=((ry>0.?1.:0.)-lu.y)/ry,tz=uRD/rz,th=min(min(tx,ty),tz);\
vec3 hp=vec3(lu.x+rx*th,lu.y+ry*th,rz*th);\
float dz=clamp(hp.z/uRD,0.,1.);\
float h1=t45Sample(pSd,pBay,pRow+203),h2=t45Sample(pSd,pBay,pRow-83),h3=t45Sample(pSd,pBay,pRow+97),cl=0.;\
vec3 rc;\
if(ty<=tx&&ty<=tz){\
if(ry>0.){\
rc=vec3(.74,.76,.78);\
float lx=fract(hp.x*2.),lz=fract(dz*2.);\
cl=step(.3,lx)*step(lx,.7)*step(.22,lz)*step(lz,.78);\
}\
else rc=mix(vec3(.18,.19,.21),vec3(.32,.26,.2),h2);\
}\
else if(tz<=tx&&tz<=ty){\
rc=mix(vec3(.54,.56,.59),vec3(.64,.6,.54),h1)*mix(1.,.62,step(hp.y,.3));\
}\
else rc=mix(vec3(.46,.49,.53),vec3(.56,.52,.47),h1);\
rc*=mix(.44,1.,S(0.,.22,min(hp.x,1.-hp.x))*.5+.5)*mix(.56,1.,S(0.,.18,min(hp.y,1.-hp.y)))*mix(1.,.5,dz);\
float bd=h3<.38?mix(.22,.72,fract(h3*7.3)):0.,ib=step(1.-bd,lu.y);\
if(tgd&&pRow==0&&d2<19600.){
// The hall behind the glass runs on along the wall, 4.4 m deep: a stone tiled floor, square lamps in the ceiling and a panelled
// back wall with, every 7.6 m, two lifts, a floor directory and a plant. One ray in metres finds it. Sizes and colours are estimates.
float hallT=min(4.4/rz,ry>0.?(3.-lu.y*3.6)/ry:lu.y*3.6/-ry),hx=dot(vPxW,T)+rx*hallT,hy=lu.y*3.6+ry*hallT,hz=rz*hallT/4.4;
float w=.0011*sqrt(d2)+.0014*hallT,seen=1.-S(.05,.16,w);
vec3 warm=mix(vec3(1.,.72,.47),vec3(1.,.92,.8),h2),wallC=mix(vec3(.36,.31,.255),vec3(.50,.505,.49),t45Sample(pSd,3,11));
float lamps=0.;
if(hz>.995){
rc=wallC*(.93+.1*t45Sample(int(floor(hx/1.2)),int(floor(hy/.75)),pSd));
vec2 cut=vec2(abs(fract(hx/1.2)-.5)*1.2,abs(fract(hy/.75)-.5)*.75);
rc*=1.-.45*seen*S(-w,w,max(cut.x-.596,cut.y-.371));
float q=mod(hx,7.6),lift=abs(abs(q-1.85)-.85);
// lifts: dark surround, two brushed leaves, a lit number over the door
rc=mix(rc,vec3(.055,.052,.05),S(-w,w,.56-lift)*S(-w,w,2.2-hy));
rc=mix(rc,vec3(.33,.335,.34)*(.8+.3*S(0.,2.1,hy)+.12*cos(lift*9.))*(1.-.7*seen*(1.-S(.004,.01+w,lift))),S(-w,w,.45-lift)*S(-w,w,2.1-hy));
lamps+=.5*seen*S(-w,w,.11-lift)*S(-w,w,.035-abs(hy-2.32));
// directory: a dark board with rows of small names
vec2 o=vec2(4.55-q,hy-1.65);
float board=S(-w,w,.42-abs(o.x))*S(-w,w,.52-abs(o.y)),row=step(.55,fract(hy*11.))*step(-.33,o.x)*step(o.x,-.05+.3*t45Sample(int(floor(hy*11.)),pSd,5));
rc=mix(rc,mix(vec3(.05,.055,.065),vec3(.42),row*seen*step(abs(o.y),.42)),board);
// plant: a pale pot and a fan of long leaves
vec2 l=vec2(q-6.3,hy-.45);
float a=atan(l.x,l.y)*2.9+.5,reach=.62+.5*t45Sample(int(floor(a)),pSd,17),r1=length(l);
float blade=.02+.075*sin(3.1416*min(1.,r1/reach))-abs(fract(a)-.5)/2.9*r1;
rc=mix(rc,vec3(.045,.085,.035)*(.6+.9*t45Sample(int(floor(a)),pSd,29)+.5*r1),S(-w,w,blade)*S(-w,w,reach-r1)*step(-.05,l.y));
rc=mix(rc,vec3(.5,.49,.46),S(-w,w,.19-abs(l.x))*S(-w,w,.48-hy));
// light from the ceiling lies on the upper wall, a dark skirting closes it below
rc*=(.72+.42*S(1.,2.9,hy))*(1.-.6*S(-w,w,.1-hy));
}else if(ry>0.){
rc=vec3(.66,.655,.64);
vec2 c=abs(fract(vec2(hx/1.6,hz*4.4/1.45))-.5)*vec2(1.6,1.45);
lamps=S(-w,w,.17-max(c.x,c.y));
}else{
vec2 c=abs(fract(vec2(hx,hz*4.4)/.6)-.5)*.6;
rc=mix(vec3(.30,.29,.27),wallC,.4)*(1.-.35*seen*S(-w,w,max(c.x,c.y)-.295));
// daylight falls in by the glass
rc*=1.+1.6*(1.-nP)*(1.-S(.05,.5,hz));
}
rc*=1.-.35*nP;
cl=lamps;
gReflect+=warm*(rc*mix(.27,.10,nP)+lamps*.42)*pm*(1.-S(6400.,19600.,d2));
// Lobbies stay lit after dark, warmer and stronger than the rooms above them (level by eye).
float dusk=S(.5,.95,uNight);
cLt=max(cLt,dusk);
lt=mix(lt,warm*.85,dusk);
ib=0.;
}if(ib>.5)rc=mix(rc,mix(vec3(.64,.66,.68),vec3(.7,.67,.61),h2)*(.86+.14*sin(lu.y*95.)),.85);
/* eveningRoom */
if(uNight>.5&&cLt>.01&&gLod<1.&&(!tgd||pRow!=0)){
  float detail=S(.5,.95,uNight)*(1.-gLod)*df;
  float u=mix(dz,hp.x,step(.999,dz));
  float desk=(1.-S(.26,.32,hp.y+.19*h2-.12))*(1.-S(.22,.27,abs(u-.27-.47*h3)));
  float cove=(1.-S(.011,.053,abs(hp.y-.83)))*(.16+.38*h1);
  float x=abs(u-.24-.51*h1);
  float panel=step(.29,h2)*(1.-S(.093,.13,x))*(1.-S(.047,.072,abs(hp.y-.42)));
  float wall=.58+.54*S(.18,.81,hp.y)-.38*desk-.37*panel+cove;
  if(hp.y>.998){
    vec2 lamp=abs(fract(vec2(hp.x,dz)*2.)-.5);
    float tube=1.-S(.031,.116,lamp.y);
    wall=.45+.52*(1.-S(.14,.39,lamp.x))*(1.-S(.07,.36,lamp.y));
    cl*=1.+(.99*tube-.91)*detail;
  }
  rc*=1.+(mix(wall*(.78+.44*h2),.39+.38*lu.y,ib)-1.)*detail;
  #ifdef ROOM_LAYER
  if(uTrace>1.5 && ib<.5){
    vec4 furniture=furnishedRoom(vViewPosition);
    rc=mix(rc,furniture.rgb*.8,furniture.a);
    cl*=1.-furniture.a;
  }
  #endif
}
/* /eveningRoom */
float il=cLt,rv=.56+.62*h1,om=1.-clamp(dot(N,-V),0.,1.),fr=om*om*om,pmd=pm*df;\
diffuseColor.rgb=mix(diffuseColor.rgb,rc*mix(vec3(.2,.215,.235),vec3(.86,.9,.95),il*.5*nP),pmd*(.78-fr*.5));\
vec3 farE=lt*il*rv*pm*nB*.62;\
totalEmissiveRadiance=mix(farE,(rc*lt*1.35+lt*cl*1.02*(1.-ib))*il*rv*nB,pmd*(1.-fr*.45));\
}\
else{\
float rv=.56+.62*t45Sample(pSd,pBay,pRow+203);\
totalEmissiveRadiance=lt*cLt*rv*pm*nB*.62;\
}\
}
#endif


#ifdef USE_MAP
if(uNight>.32&&gWm>.01&&gRf<.5){
  float office=float(t45Cell(vMapUv).w);
  vec3 tone=mix(vec3(1.,.73,.45),vec3(.82,.91,1.),office);
  float duty=mix(uWindowRates.x+.5*uWindowRates.y,uWindowRates.z,office);
  float wash=S(.32,.94,uNight);
  totalEmissiveRadiance*=1.+wash*(.95+office*.81);
  totalEmissiveRadiance=mix(totalEmissiveRadiance,tone*duty*gWm*wash*.16,gLod*.68);
}
#endif
totalEmissiveRadiance=max(totalEmissiveRadiance,uFacadeFill*vec3(.68,.75,.86));

/* eveningBounce */
#ifdef USE_MAP
if(uNight>.5&&gWm>.01){
  float dusk=S(.5,.95,uNight);
  ivec4 cell=t45Cell(vMapUv);
  float height=vT45>=256.?float(cell.z)+fract(vMapUv.y):7.;
  float urban=max(float(cell.w),S(1.7,6.,height));
  float salt=fract(float(cell.x)*.714+.13);
  float turn=(.95+.34*dot(vPxN.xz,vec2(-.85,.52)))*(.62+.38*urban);
  vec3 air=vec3(1.54,1.92,2.61)+vec3(.57,.94,1.26)*S(.5,11.,height);
  vec3 warm=mix(vec3(1.12,.9,.65),vec3(2.54,1.40,.37),salt);
  air+=warm*(1.-S(.1,3.6,height))*(.31+.69*urban);
  vec3 ambient=uFacadeFill*air*(.65+1.32*diffuseColor.rgb)*turn*(1.-.47*gPm);
  totalEmissiveRadiance=mix(totalEmissiveRadiance,max(totalEmissiveRadiance,ambient),dusk);
#ifdef USE_ROUGHNESSMAP
  float sky=texelRoughness.r;
  float horizon=1.-S(.08,.38,abs(gProbeUV.y-.41));
  float shade=.62+.47*fract(vMapUv.y)+.43*fract(float(cell.y)*.317+float(cell.z)*.271);
  vec3 tint=mix(vec3(.048,.103,.118),vec3(.068,.088,.15),salt);
  gReflect+=tint*sky*sky*(.53+.59*gTint.a+.52*horizon)*shade*gPm*(1.-gLod)*dusk*(.32+.68*urban);
#endif
}
#endif
/* /eveningBounce */
/* dayReflection */
totalEmissiveRadiance+=gReflect;
/* /dayReflection */
