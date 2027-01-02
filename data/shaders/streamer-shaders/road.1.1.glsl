float lanePaint=0.,rdClear=0.;\
float pathEdge=1.;\
float rdDet=vR01D,rdRough=-1.,rdAsp=0.,rdWt=0.,rdPud=0.,rdGut=0.,rdRut=0.,rdRun=0.,rdSn=0.,rdGrime=0.,rdLie=0.,rdShade=1.,rdAx=fwidth(vRdUv.x*5.),rdAz=fwidth(vRdUv.y*5.),rdAa=clamp(rdAx,.002,.9),rdFw=length(fwidth(vR01L.xz)),mac=trN(r03(vR01L.xz,.14,1024.))*.65+trN(r03(vR01L.xz,.52,1024.)+7.1)*.35;
vec3 rdStud=vec3(0.),rdSpill=vec3(0.);
vec2 uvDx=dFdx(vRdUv)*5.,uvDy=dFdy(vRdUv)*5.;
float isWalk=step(.5,rdDet)*(1.-step(1.5,rdDet));
vec2 stPos=vR01L.xz,stDx=dFdx(stPos),stDy=dFdy(stPos);
float stNear=1.-S(.045,.16,rdFw),stGrain=0.,stWear=0.,stOil=0.;
float stRoad=step(9.5,rdDet)+step(abs(rdDet),.005),stPaved=0.;
#ifdef USE_MAP
vec3 stTex=sampledDiffuseColor.rgb;
stGrain=((isWalk>.5?stTex.g:(rdDet<-.5?stTex.b:stTex.r))-.502)*stNear;
if(uRoadAge*uTrace>.5&&stRoad>.5&&rdFw<.014){
  float close=1.-S(.004,.014,rdFw);
  float stones=surfaceRead(map,mat2(0.,1.625,-1.625,0.)*stPos,mat2(0.,1.625,-1.625,0.)*stDx,mat2(0.,1.625,-1.625,0.)*stDy).r-.502;
  stGrain=mix(stGrain,.4*stGrain+.85*stones,close);
}
stPaved=isWalk*stNear;if(isWalk>.5)stGrain=0.;
diffuseColor.rgb=vColor.rgb;
#endif
if(stRoad>.5&&uStreetWear>.5&&stNear>.001){

vec2 cell=stPos*.125,seed=mod(floor(cell),1024.);
float pick=trH(seed+3.7);
if(pick<.54){
vec2 flip=mix(vec2(-1.),vec2(1.),step(vec2(.5),vec2(trH(seed+8.),trH(seed+19.))));
vec2 uv=(fract(cell)-.5+vec2(trH(seed+4.),trH(seed+12.))*.33-.165)*flip*1.55+.5;
float extent=max(abs(uv.x-.5),abs(uv.y-.5));
if(extent<.5){
vec2 mark=roadProjection(tStreetWear,uv,stDx,stDy,flip*.19375);
float fade=(1.-S(.42,.5,extent))*stNear;
stWear=fade*(pick<.35?mark.r*.49:mark.g*.46);
stOil=pick<.35?0.:stWear;
}
}
}
// Sidewalk ribbon in metres. Keep the existing herringbone field.
float walkHeight=0.,walkSeal=0.;
if(isWalk>.5&&vRdUv.x< -8.){
  bool wood=vRdUv.x> -24.;
  float grain=trN(vRdUv*vec2(1.4,31.));
  float tone=wood ? .89+.22*grain : .94+.12*trN(vR01L.xz*11.);
  diffuseColor.rgb=vColor.rgb*mix(1.,tone,1.-S(.014,.055,rdFw));
  if(vRdUv.x< -40.){
    // The king's stone way in a palace (chunk-worker.js): granite slabs a metre long, a raised middle lane marked by its two seams.
    vec2 foot=max(.2*vec2(rdAx,rdAz),vec2(.0001)),at=vec2(vRdUv.x+60.,mod(vRdUv.y,4096.));
    vec2 slab=pavers(at*.6,2.,foot*.6);
    diffuseColor.rgb=vColor.rgb*(.9+.2*mac)*slab.x*(1.-.45*slab.y);
  }
  stPaved=0.;
  rdRough=wood ? .71 : .85;
  rdSn=(.75+.25*mac);
}else if(isWalk>.5){
  float cw=vRdUv.x,cl=vRdUv.y;
  vec2 footprint=max(.2*vec2(rdAx,rdAz),vec2(.0001));
  float ax=clamp(footprint.x*.5,.003,.14),az=footprint.y;
  // Neighbourhoods renew their pavements together, so one kind covers a few blocks.
  float kind=floor(trH(floor(vR01W.xz/430.)+vec2(6.,2.))*2.999);
  vec4 profile;
  vec2 slab=pavers(vec2(cw,cl),kind,footprint,profile);
  float block=slab.x*(1.-.56*slab.y);
  // Lighter worn edges give way to dirt at the bottom of the groove.
  float bevel=profile.x;
  block*=(1.+bevel*(.46-.63*slab.y))*(1.+.27*profile.y);
  if(uRoadAge>.5){
    vec2 at=vec2(cl,cw),ax2=uvDx.yx*.2,ay2=uvDy.yx*.2;
    vec3 dirt=surfaceRead(tRoadAge,at/7.3,ax2/7.3,ay2/7.3).rgb-.502;
    block*=1.+.62*dirt.r+.34*dirt.b;
    // Spilled drinks and leaking bin bags: a torn dark patch every few metres, running off toward the kerb.
    float spill=floor(cl/3.3),lot=trH(vec2(mod(spill,512.),floor(kind)+61.));
    if(lot<.4&&rdFw<.25){
      vec2 q=vec2((fract(cl/3.3)-.5)*3.3-1.2*(trH(vec2(mod(spill,512.),67.))-.5),cw-.8-2.6*trH(vec2(mod(spill,512.),71.)));
      q.x*=q.y<0.?2.1:1.;
      q.y*=q.y<0.?.42:1.;
      float d=length(q)/(.3+1.2*lot)+1.7*dirt.r+1.1*dirt.b;
      block*=1.-.42*(1.-S(.72,1.08,d))*(1.-S(.12,.25,rdFw))*(.8+.5*S(.6,.9,d));
    }
    // Soot gathers along the kerb. One slab in fourteen has cracked under a delivery van.
    block*=1.-.24*(1.-S(.2,.75,cw+1.4*dirt.b));
    if(kind>.5&&uTrace>.5&&rdFw<.05){
      float broken=step(.93,trH(mod(floor(vec2(cw,cl)/(kind>1.5?vec2(.3,.6):vec2(.3))),512.)+37.));
      block*=1.-.7*broken*surfaceRead(tRoadAge,vec2(cw,cl)/2.9,uvDx/14.5,uvDy/14.5).g;
    }
  }
  // Trodden chewing gum, a hand's width to a metre apart.
  if(rdFw<.03){
    vec2 g=stPos*2.3,gi=mod(floor(g),1024.);
    float r=length(fract(g)-.2-.6*vec2(trH(gi+5.),trH(gi+13.)))/2.3;
    block*=1.-.46*step(.45,trH(gi+29.))*(1.-S(.011,.017+rdFw,r))*(1.-S(.012,.03,rdFw));
  }
  // Trodden concrete block is grey, not cream: aged concrete reflects .20 to .30 of sunlight
  // (https://www.epa.gov/heatislands/using-cool-pavements-reduce-heat-islands). Granite slab is paler. Both tints are estimates (추정).
  // Green over 4: a surveyed cycle track runs in this pavement (public/structs/footways/worker.js), 8 m plus its distance from the
  // kerb. Blue is its width. The paving around it keeps the colour of every other pavement (SIDE, src/worker-tables.js).
  bool tracked=vColor.g>4.;
  vec3 paving=tracked?vec3(.4009,.3619,.325):vColor.rgb;
  vec3 wCol=paving*(kind<1.5?vec3(.65,.685,.735):vec3(.76,.80,.86))*(.91+.18*mac)*block;
  float isEdge=1.-S(.22-ax,.22+ax,cw);
  float isTac=1.-S(.15-ax,.15+ax,abs(cw-2.35));
  walkHeight=-.11*slab.y;
  walkHeight-=bevel*(.078+.045*profile.y);
  if(cw<.32+ax||abs(cw-2.35)<.35+ax){
    // Estimate metre kerbs and 30 cm guidance tiles. Filter joints along
    // the street independently of the ribs across it at grazing angles.
    float pitch=cw<.32?1.:.30;
    float section=cl/pitch;
    float endGap=(.5-abs(fract(section)-.5))*pitch;
    float cut=(1.-S(.002,.008+.5*az,endGap))*min(1.,.013/az);
    float rim=(1.-S(.003,.012+ax,abs(cw-.22)))*min(1.,.016/footprint.x);
    float speck=.86+.14*trH(vec2(floor(section),2.1))*(1.-S(.13,.5,az))+.12*mac;
    vec3 kerb=vec3(.41,.405,.38)*speck*(1.-.6*cut+.1*rim);
    float soil=uRoadAge*uTrace>.5?surfaceRead(tRoadAge,vec2(cl,cw)/3.7,uvDx.yx/18.5,uvDy.yx/18.5).b-.502:0.;
    kerb*=(.80+.24*trH(vec2(mod(floor(cl),512.),9.)))*clamp(1.+1.1*soil,.55,1.15)*(1.-.28*(1.-S(.0,.09,cw)));
    wCol=mix(wCol,kerb,isEdge)*(1.-.29*rim);
    // A single stone course borders each side of the tactile strip.
    float border=(1.-isTac)*(1.-S(.35-ax,.35+ax,abs(cw-2.35)))*(1.-isEdge);
    float bandJ=(1.-S(.002,.009+.5*az,(.5-abs(fract(cl/.4)-.5))*.4))*min(1.,.015/az);
    vec3 band=paving*vec3(.61,.64,.69)*(.90+.20*mac+.55*stGrain)*(1.-.41*bandJ);
    wCol=mix(wCol,band,border);
    float ribDist=abs(fract((cw-2.2)/.075)-.5)*.075;
    float rib=(1.-S(.009,.018,ribDist))*(1.-S(.009,.041,footprint.x));
    vec3 guide=vec3(.56,.38,.035)*(.91+.20*rib)*(1.-.42*cut)*(.76+.28*trH(vec2(mod(floor(cl/.3),512.),4.)))*clamp(1.+1.2*soil,.5,1.12);
    wCol=mix(wCol,guide,isTac);
    walkHeight=.22*isTac*rib-.16*((isTac+isEdge)*cut+rim+border*bandJ);
    walkSeal=.64*isEdge+isTac;
  }
  if(tracked&&vColor.b>.25){
    // Red-brown in two districts of three, else plain asphalt: the survey has no colour, so this is an estimate. A white line marks each
    // side except along the kerb stone.
    float ta=cw-vColor.g+8.,tb=vColor.b-ta,ed=max(ax,.004),onIt=S(-ed,ed,ta)*S(-ed,ed,tb)*S(.23,.25+ax,cw);
    vec3 skin=(kind<.5?vec3(.135,.14,.147):vec3(.205,.074,.05))*(.86+.28*mac)*(1.+stGrain*.6);
    float side=max(vColor.g>8.3?1.-S(.05-ed*.5,.05+ed,abs(ta-.07)):0.,1.-S(.05-ed*.5,.05+ed,abs(tb-.07)))*min(1.,.1/footprint.x);
    skin=mix(skin,vec3(.56,.55,.52)*(.84+.2*mac),side*.88);
    wCol=mix(wCol,skin,onIt);
    walkHeight*=1.-onIt;
    walkSeal*=1.-onIt;
  }
  diffuseColor.rgb=wCol;
  rdRough=.84-.11*walkSeal;
  rdAsp=.6;
  rdSn=(.75+.25*mac)*(1.-.6*isEdge)*(1.-.45*isTac);
  // Old snow: feet and shovels cleared the middle. Heaps stay behind the kerb, scraps along the walls.
  if(uSnowAge>0.){
    rdSn=mix(rdSn,1.3*S(.2,.5,cw)*(1.-S(.45,1.4,cw+.9*(trN(vec2(cl*.9,8.3))-.3)))*S(.42,.7,trN(vec2(cl*.21,3.7)))+.75*S(2.9,4.2,cw)*S(.42,.7,mac),uSnowAge);
  }}
else if(rdDet<-1.5){\
float pf=clamp(1.-S(.05,.09,abs(fract(vRdUv.y*.4)-.5)*2.5)+step(.92,vRdUv.x)+step(vRdUv.x,.08),0.,1.);\
diffuseColor.rgb=mix(vColor.rgb*(.92+.08*sin(vR01W.y*34.)),vec3(.16,.18,.20),pf);\
rdRough=mix(.4,.55,pf);\
}
else if(rdDet<-.5){\
// The slope offset for asphalt can pull an almost edge-on underground
// wall through the road. The distance to the nearer portal is packed
// in the masonry code. Leave the view through either mouth intact.
if(rdDet < -1.001){
  vec3 ray=cameraPosition-vR01W;
  float run=(-1.-rdDet)*128.;
  if(ray.y>3.&&ray.y*run>3.*length(ray.xz))discard;
}
float gr=.93+.13*trN(r03(vR01L.xz,4.8,1024.)+vR01W.y*6.5),jt=1.-.16*(1.-S(.012,.032,abs(fract(vRdUv.y)-.5)*2.)),ny=normalize(vR01N).y;\
diffuseColor.rgb=vColor.rgb*gr*jt*(1.+stGrain*.65*S(.3,.8,ny))*(1.+.10*S(.7,.98,ny)*S(0.,.35,vRdUv.x))*(1.-.24*(1.-S(0.,.34,vRdUv.x))*(1.-abs(ny)))*(1.+.65*max(0.,-ny));\
rdRough=mix(.84,.72,S(.7,.98,ny));\
// Covered tunnel decks and lane paint use -.75. Keep open approaches exposed.
rdSn=step(rdDet,-.875)*S(.55,.9,ny)*.5;\
}
else if(rdDet>1.5&&rdDet<3.5&&vColor.b<-.39){\
float h=-vColor.b,t=rdDet<2.5?abs(vColor.g-h):h*abs(vRdUv.y-1.8)/1.8,x=abs(vRdUv.x),aa=clamp(rdAx*.2,.01,.1),edge=S(h-.25-aa,h-.25+aa,t)*(1.-S(.24-aa,.24+aa,abs(fract(x+.5)-.5)));\
if(t>h)discard;\
float wr=.88+.15*trN(r03(vR01L.xz,3.,1024.));\
diffuseColor.rgb=mix(vec3(.255,.068,.044),vec3(.67,.66,.62),edge)*wr;\
rdRough=.8;\
}
else if(rdDet>1.5&&rdDet<2.5){\
float ac=vRdUv.x,al=vRdUv.y,hw=vColor.r*30.,ow=step(.5,vColor.g),ha=step(.5,vColor.b),aa=clamp(max(fwidth(ac),.016),.016,.11),pnt=0.;\
// Whole bars, stretched a little so that the outermost ones end 10 cm from the kerb. Negative green brings its own grid (hd-paint.js).
if(al>=0.&&al<=3.6&&abs(ac)<hw-.1){
float zn=floor((hw+.385)/.48),zs=vColor.g<-.5?ac+vColor.g+4.:ac*(.48*zn-.24)/(hw-.1),zf=abs(fract(abs(zs)/.96+.5*zn)-.5);
pnt=max(pnt,(1.-S(.24-aa,.24+aa,zf))*S(0.,.05,al)*(1.-S(3.55,3.6,al)));\
}\
if(ha>.5&&al>=5.05&&al<=5.52){\
pnt=max(pnt,ow>.5?(1.-S(hw-.45-aa,hw-.45+aa,abs(ac))):(S(.24-aa,.24+aa,ac)*(1.-S(hw-.45-aa,hw-.45+aa,ac))));\
}\
if(ha>.5&&al>=7.&&al<=11.8&&hw>=4.){\
float x0=ow>.5?-(hw-.5):.2,x1=hw-.5,sp=max(2.2,x1-x0);\
if(ac>x0&&ac<x1){\
float nl=rdCount(vColor.g,sp,ow>.5?3.2:3.15),lw=sp/nl,li=floor((ac-x0)/lw),ak=(nl>=2.&&li<.5)?1.:((nl>=3.&&li>nl-1.5)?2.:0.);\
pnt=max(pnt,rdArr(vec2((ac-x0)-(li+.5)*lw,al-7.),ak));\
}\
}\
if(vColor.g>32.){\
float q=abs(vColor.g-64.)-vColor.b;\
pnt=q<.08?step(-.08,q):pnt*step(.3,q);\
}\
if(vColor.g<-.5&&abs(vColor.b-4.)>1.)discard;\
// Bars narrower than a pixel cannot be cut out one by one: they would come and go as the view moves. Show their share instead.
float zFar=S(.6,1.5,rdAx);
if(al<=3.6)pnt=mix(pnt,.5*S(-.05,.05,al)*(1.-S(3.55,3.65,al))*step(abs(ac),hw-.1),S(1.75,4.,rdAx));
if(pnt<mix(.48,.03,zFar))discard;
float wr=.84+.12*trN(r03(vR01L.xz,1.3,1024.))+.06*trN(r03(vR01L.xz,6.5,1024.));\
// The bars of a crossing in a school zone are yellow since July 2023, the stop line stays white. The whole crossing goes by its middle,
// found from this pixel through the slopes of the two maps.
vec3 bars=vec3(.67,.66,.62);
if(al<=3.6){
  float det=uvDx.x*uvDy.y-uvDx.y*uvDy.x;
  vec2 off=vec2(ac,al-1.8)*5.,mid=abs(det)<1e-12?vec2(0.):(stDx*(off.x*uvDy.y-off.y*uvDy.x)+stDy*(uvDx.x*off.y-uvDx.y*off.x))/det;
  if(rdYellow(vR01W.xz-mid)>.5)bars=vec3(.74,.43,.04);
}
diffuseColor.rgb=bars*wr;\
rdRough=.77+.05*(1.-wr);
if(uRoadAge>.5){
  float tread=1.-S(.05,.52,abs(abs(fract(ac/3.2)-.5)*3.2-.75));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.102,.097)*(1.+1.2*stGrain),zebraLoss(vec2(ac,al)/5.1,uvDx/5.1,uvDy/5.1,tread,stGrain));
}
diffuseColor.rgb=mix(vec3(.105,.102,.097),diffuseColor.rgb,mix(1.,clamp(pnt,0.,1.),zFar));
rdSn=S(hw-1.35,hw-.55,abs(ac))*(1.-S(hw-.4,hw-.2,abs(ac)));}
else if(rdDet>2.5&&rdDet<5.5){
float dFar=0.;
if(rdDet>3.5&&rdDet<4.5){
  dFar=S(7.5,20.,rdAz);
  if(dFar<.5&&mod(vRdUv.y,8.)>(vRdUv.x>1.?4.:3.))discard;
}
diffuseColor.rgb=rdDet>4.5?mix(vec3(.78,.47,.03),vec3(.68,.67,.63),step(.5,fract((vRdUv.x+vRdUv.y)*.82))):vColor.rgb;
rdRough=.74;
if(uRoadAge>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.102,.097),paintLoss(stPos/5.12,stDx/5.12,stDy/5.12,.10-1.1*stGrain));
// A line drawn wider than it is, because a pixel is (misc.gl.5), covers only its share.
diffuseColor.rgb=mix(vec3(.105,.102,.097),diffuseColor.rgb,(dFar<.5?1.:.4)/max(1.,vRdControl.z));
}
else if(abs(rdDet-9.)<.5){
  // Across from the left and up the lane, as the driver sees it. Four rows of letters fill 9.6 m.
  vec2 q=vec2(-vRdUv.x*5.,vRdUv.y*5.)*vec2(.2,.232);
  float row=clamp(floor(q.y/2.9),0.,3.);
  float ink=busWord(vec2(q.x,q.y-row*2.9-1.2),3.-row,clamp(vec2(rdAx*.2,rdAz*.232),.004,1.2));
  if(ink<.05)discard;
  if(uRoadAge>.5)ink*=1.-paintLoss(stPos/5.12,stDx/5.12,stDy/5.12,.12-1.1*stGrain);
  // The worn red coat shows through, and softens the edges of the letters.
  diffuseColor.rgb=mix(vec3(.13,.07,.06),vColor.rgb,ink);
  rdRough=.76;
}
else if(abs(rdDet-8.)<.5){\
float x=abs(vRdUv.x),w=vColor.g-x;\
float stripe=max(1.-S(.15,.2,w),S(.28,.34,w)*(1.-S(.065,.082,abs(fract((vRdUv.y-.8*x)*.46+.5)-.5))));\
diffuseColor.rgb=mix(mix(vec3(.041,.046,.059),vec3(.082,.08,.077),step(.5,vColor.b)),mix(vec3(.63,.63,.59),vec3(.74,.43,.045),step(.5,vColor.r)),stripe);\
rdRough=.76;\
}
else if(abs(rdDet-7.)<.5){\
float d=min(min(vRdUv.x,vRdUv.y),(vColor.r-vRdUv.x-vRdUv.y)*.707107);\
if(d<-.001)discard;\
float aa=clamp(fwidth(d),.012,.09);\
float line=1.-S(.145-aa,.145+aa,abs(fract((d-.09)*.96+.5)-.5));\
diffuseColor.rgb=mix(vec3(.041,.046,.059),vec3(.74,.43,.045),line);\
rdRough=.74;\
}
else if(abs(rdDet-6.)<.5){\
if(vRdUv.x>.16&&abs(fract(vRdUv.y-vRdUv.x+.5)-.5)>.105)discard;\
diffuseColor.rgb=vColor.rgb;\
rdRough=.74;\
}
else if(rdDet>=9.5){\
if(vColor.g<-.45)discard;\
float code=floor(rdDet+.5),flg=mod(code,16.),ow=step(.5,mod(flg,2.)),isBus=step(.5,mod(floor(flg*.5),2.)),isRbt=step(.5,mod(floor(flg*.25),2.)),isExp=step(.5,floor(flg*.125)),fullW=floor(code/16.)*.1,narrow=max(0.,64.*(rdDet-code-.375)),hw=fullW-.5*narrow,ac=vRdUv.x*5.*(hw/fullW),al=vRdUv.y*5.,aa=rdAa,absA=abs(ac),jDist=vColor.g*24.-6.;
if(uNight>.3&&hw>3.){
  float distanceToEye=length(vR01W-cameraPosition);
  float stationMix=S(300.,430.,distanceToEye);
  vec3 ambient=vec3(.013,.010,.008)*(.84+.32*mac);
  rdSpill=ambient;
  if(stationMix>.0){
    // Beyond the lamp light map the carriageway gets what the map gives it inside: the same two lamp colours by width (lampWhite in
    // public/app-ext/street-glow.js) and the same level. Fitted on screen at High, 21 h, to asphalt medians by distance: Gangnam-daero
    // (22 m) read 50 to 64 inside and 115, orange, beyond (the old values were fitted to lamps four times as strong); now 48 to 50.
    // A 9 m street read 62 to 74 inside, 1.75 times the boulevard's lamp light (its utility poles carry alley lamps too): the 1.85.
    // Estimates (추정) from those two streets; tests/night-street-light.mjs ties the level to STRENGTH.
    // Since then a mast throws a core below itself (POOL in street-glow.js), which lifts the mean on a boulevard by a fifth: the level
    // is a fifth up and the 1.85 is 1.54, so a 9 m street stays where it was. Worked out from the lamp formula, not read off the screen again.
    float widthK=S(3.,10.,hw),edge=absA/max(hw,1.);
    float farK=S(95.,470.,distanceToEye);
    float pool=abs(fract(al/34.+.16)-.5)*2.;
    float d=pool*pool*3.6+(edge-.77)*(edge-.77)*6.;
    float light=mix(1./(1.+d*d),.34,S(5.,26.,rdAz));
    vec3 tint=mix(vec3(1.,.80,.58),vec3(1.,.91,.78),.5*step(4.25,hw)+.5*step(8.5,hw));
    float blend=S(3.,13.,jDist);
    float local=.0053+blend*light*.0122;
    vec3 estimate=tint*(mix(1.54,1.,widthK)*(local+farK*(.036+.111*light)));
    rdSpill=mix(ambient,estimate,stationMix);
  }
}
float isCb=isBus*isRbt,extra=.5*vRdControl.z;\
fullW+=extra;\
hw+=extra;\
ac+=extra;\
absA=abs(ac);\
float med=max(0.,-.05*(vRdLine.w+1.)),origin=.5;\
isBus-=isCb;\
isRbt-=isCb;\
bool sharedRoad=med>=.49&&ow>.5&&isExp<.5;\
float ribbonX=ac;\
if(sharedRoad){\
origin=med;\
ac=abs(ac+hw-med)-hw+med;\
absA=abs(ac);\
if(vRdControl.x< -1.5){\
origin=med-.05*vRdControl.x;\
isBus=1.;\
}\
}
float grit=stNear>.99&&stRoad>.5?.5+stGrain:rdGrit(rdFw),agg=(.90+.14*mac)*(.93+.14*grit),gtr=S(hw-.45,hw,absA)*S(0.,2.,jDist);
if(uTrace>1.5){
  float inset=hw-absA;
  float trough=S(.01,.16,inset)*(1.-S(.18,.48,inset));
  gtr=trough*S(1.,5.,jDist)*S(.23,.71,mac+.35*stGrain);
}
vec3 col=vec3(1.03,1.,.96)*(vColor.r*.78*agg)*(1.-(.32-.14*uNight)*gtr);
float isOne=max(ow,isRbt),island=(1.-isOne)*med*step(.5,vHdPaint.x),sideW=max(2.2,hw-.5-island),useW=max(2.8,2.*fullW-1.),nL=rdCount(rdDet,isOne>.5?useW:sideW,isOne>.5?3.2:3.15),lw=sharedRoad?3.15:(isOne>.5?useW:sideW)/nL,xL=ac+hw-origin,laneF=isOne>.5?(xL/lw):((absA-island)/lw),laneU=fract(laneF),inRoad=step(absA,hw-.45);
if(sharedRoad)nL=min(nL+max(0.,floor(vRdControl.z/lw+.5)),floor((useW+.5-origin)/lw+.35));\
float wheel=(abs(laneU-.5)-.23)*3.38,track=max(0.,1.-wheel*wheel),wt=inRoad*mix(track*track*track,.54,S(.22,.82,rdAx))*(1.-max(0.,vRdLine.w))*S(-1.,2.,jDist),boxW=(1.-S(0.,2.,jDist))*(.35+.35*trN(r03(vR01L.xz,.45,1024.)));
float rdDrain=gtr*(.26+.08*mac);rdPud=wt*.23+rdDrain;
// Standing water in the gutter. The carriageway falls from the crown to the kerb (cross slope 1.5 to 2.0 % for asphalt in the
// Rules on Structure and Facilities Standards for Roads, cross slope article, https://www.law.go.kr; article number not
// rechecked here), so rain runs to the kerb and stands there, deepest at the kerb face. The sheet thins out toward the lane, so its edge is a ragged line that follows the kerb, wide where the gutter sags
// between two drains and narrow elsewhere. Widths (.2 to 1.5 m), the 20 m sag and the ragged edge are estimates: no survey of
// gutter levels or drain inlets is packed. As the road dries the sheet narrows and is the last water left.
if(uWet>.01){
  float gIn=hw-absA,gSag=trN(vec2(mod(al,4096.)*.05,ac<0.?3.3:11.7)+floor(vR01W.xz/400.));
  float gW=(.2+1.3*S(.3,.78,.62*gSag+.38*mac))*(.25+.75*uWet);
  float gRag=.34*(trN(r03(vR01L.xz,1.1,1024.)+5.3)-.5)+.2*(trN(r03(vR01L.xz,4.7,1024.)+1.9)-.5)+.12*stGrain;
  gRag*=1.-S(.06,.2,rdFw);
  rdGut=(1.-S(.55,1.,gIn/gW+gRag))*S(1.5,5.,jDist)*S(.02,.22,uWet);
  if(uSnow>.01){
    float inletDist=length(vec2((gIn-.23)*2.,mod(al+(ac<0.?9.:0.),20.)-10.));
    float drainBand=1.-S(.22,1.65,inletDist);
    rdGut=max(rdGut,.75*drainBand*S(.01,.22,uWet))*S(.07,.33,inletDist);
    col*=1.-.24*(1.-S(.18,.28,inletDist))*(1.-S(.018,.09,rdFw));
  }
  // Rain by day: water stands in the two wheel ruts of each lane and mirrors the bright overcast sky as two pale bands, while the
  // crown of the lane between them and the lane edges shed their water into the ruts and stay a darker thin film. Rut positions
  // come from the lane frame the lane lines are drawn with (laneU; wheel paths at .23 of the lane width either side of its
  // centre, the same paths the tyre wear uses), so they are an estimate (추정) wherever the real lanes differ. Band width about
  // .7 m, the 22 m stretches where a rut is deep enough to hold water, the ragged edge, and ruts growing from none on an alley
  // (half width 2.2 m, no lane discipline) to full on roads of half width 3.6 m and more are estimates: no rut depth survey is
  // packed. Rutting of asphalt in the wheel paths under heavy traffic and ponding in it: FHWA Distress Identification Manual
  // for the Long-Term Pavement Performance Program (FHWA-HRT-13-092), rutting; not rechecked here. Day only: the night road is lit by lamp streaks fitted
  // without ruts and is left as it was (simplification). Only on a fully wet road: on a drying one tyres empty the ruts first.
  rdRun=inRoad*S(1.5,5.,jDist)*S(2.2,3.6,hw)*(1.-S(.05,.5,uNight))*S(.55,.9,uWet);
  if(rdRun>.001){
    float rDeep=S(.2,.62,.6*trN(vec2(mod(al,4096.)*.045,floor(laneF)*3.7+(laneU<.5?0.:1.9)+(ac<0.?7.3:0.))+floor(vR01W.xz/400.))+.4*mac);
    float rBand=track*track*track;rBand*=rBand;
    rdRut=rdRun*(1.-max(0.,vRdLine.w))*mix(S(.3,.7,rBand*(.3+.9*rDeep)+.6*gRag),.3,S(.22,.82,rdAx));
  }
}
RoadAge age=RoadAge(1.,0.,0.,0.);
if(uRoadAge>.5){
  // Lanes are counted from the middle on both sides. Keep the side, or cracks and tar on the centre line come out mirrored.
  float jl=(laneF-floor(laneF+.5))*lw,roadSide=(sharedRoad?ribbonX+hw-med:isOne>.5?1.:ac)<0.?-1.:1.;
  age=roadAge(vec2(ribbonX,al),uvDx,uvDy,-hw+.6,hw-.6,jl*roadSide,floor(laneF+.5)*roadSide,1.-isExp);
  // Oil drips between the wheels, tyres scrub the stone pale either side.
  float oil=(1.-S(.05,.52,abs(laneU-.5)*lw))*inRoad*S(-1.,2.,jDist)*(1.+1.1*(1.-S(5.,20.,jDist)));
  col*=1.32*age.tone*(1.-(.13+.22*S(.02,.3,-age.loss))*oil)*(1.+.17*wt);
  col=mix(col,vec3(.021,.021,.022),.82*age.seam);
  col*=1.-.8*age.crack;
}
col*=(1.-.19*wt-.05*boxW)*(1.+stGrain*1.85*(1.-.85*uScans*stRoad))*(1.-stWear);\
rdRough=clamp(.93-.15*wt-.03*boxW+(grit-.5)*.05-.34*age.seam,.55,.96);\
rdAsp=1.;\
rdWt=max(wt,boxW*.6);
// Streets with a kerb end in a concrete channel .3 m wide that carries rain to the drains. Which streets have one is an
// estimate: those with more than two lanes, away from junctions and expressways.
if(uRoadAge>.5&&hw>4.6&&isExp<.5){
  float inset=hw-absA,soft=max(rdFw,.004),lip=.3+.018*(mac-.5);
  float channel=(1.-S(lip-soft,lip+soft,inset))*step(-.02,inset)*S(1.,3.,jDist)*(1.-step(.5,vRdControl.y))*(1.-S(.06,.2,rdFw));
  if(channel>.001){
    // Silt darkens the middle of the channel, tyres and water leave it paler or browner in long stretches
    vec3 slab=vec3(.31,.302,.283)*(.72+.34*mac+.5*stGrain)*(1.-.30*gtr)*(1.-.22*S(.35,.75,trN(vec2(al*.31,3.7+step(0.,ac)*9.))));
    slab*=1.-.45*(1.-S(.006,.012+soft,abs(inset-lip+.012)))*(1.-S(.01,.04,rdFw));
    col=mix(col,slab,channel);
    wt*=1.-channel;
  }
}
if(hw<8.&&inRoad>.5){float sz=rdSZ(vR01W.xz);if(sz>.001)col=mix(col,vec3(.46,.12,.1)*agg*(1.-.12*wt),sz*.9);}
if(inRoad>.5&&jDist>3.){\
float mhN=floor(al/23.),mhL=floor(laneF),mhI=isOne<.5&&ac<0.?-mhL-1.:mhL,mhH=trH(vec2(mhN,mhI)+floor(vR01W.xz/400.));\
if(mhH<.2){\
float mhD=length(vec2(laneF-mhL-.5-.9*(mhH-.1),(al-(mhN+.3+.4*trH(vec2(mhI,mhN)))*23.)/lw)*lw);\
float mhA=min(aa,.16),mhM=1.-S(.31-mhA,.31+mhA,mhD);\
if(mhM>.001){\
col=mix(col,mix(vec3(.105,.1,.095)*(.8+.35*trN(r03(vR01L.xz,11.,1024.))),vec3(.19,.18,.17),S(.23,.27,mhD)),mhM);\
rdRough=mix(rdRough,.84,mhM);\
rdWt*=1.-mhM;\
stRoad*=1.-mhM;\
}\
}\
}
float edgeF=(isRbt>.5?1.:S(.6,1.3,jDist))*(1.-step(.5,vRdControl.y)),yF=isRbt>.5?1.:S(4.3,4.75,jDist),busF=isRbt>.5?0.:S(4.6,5.05,jDist),dashF=isRbt>.5?1.:S(5.5,5.95,jDist);
float busActive=isBus*(1.-isRbt)*(1.-isExp)*max(step(6.5,hw),step(1.5,-vRdControl.x))*busF,blueLine=0.;
if(busActive>.01){\
float bRef=ow>.5?xL:absA,inBus=max(S(.4,.7,med),S(ow>.5?.14:.30,ow>.5?.20:.36,bRef))*(1.-S(lw-.20,lw-.14,bRef)),dB=abs(bRef-lw);\
blueLine=max(1.-S(.065-aa,.065+aa,abs(dB-.12)),1.-S(.065-aa,.065+aa,abs(dB+.12)))*busF;\
col=mix(col,vec3(.28,.085,.072)*agg*(1.-.10*wt),inBus*.44*busF*(1.-clamp(.36*wt+.5*S(.05,.5,age.loss),0.,.55)*step(.5,uRoadAge)));\
}\
if(isCb>.5&&isExp<.5&&nL>=2.)blueLine=max(blueLine,(1.-S(.075-aa,.075+aa,abs((ow>.5?xL:absA)-(nL-1.)*lw)))*busF);
float laneKeep=1.-S(-.5,0.,min(vRdDash.z,vRdDash.w));yF*=laneKeep;dashF*=laneKeep;blueLine*=laneKeep;
float yMask=0.,dCStud=99.;
if(isOne<.5){\
if((nL>=2.&&vRdControl.x<.5)||vHdPaint.x>.5){\
dCStud=abs(absA-max(.145,island));\
yMask=1.-S(.075-aa,.075+aa,dCStud);\
}\
else if(hw>=3.2||vHdPaint.x>.125){\
dCStud=absA;\
yMask=1.-S(.08-aa,.08+aa,dCStud);\
}\
if(yMask>0.&&(ac<0.?vRdDash.x:vRdDash.y)>.5)yMask*=rdDash(al,8.,.375,rdAz);\
}
else if(isRbt<.5&&(hw>=6.5||sharedRoad)&&vRdLine.w<.5&&vRdControl.x<.5&&(med>0.||ac+hw>=0.)){\
dCStud=abs(abs(ac+hw-med)-max(max(.145,.52-med),-.05*vRdControl.x));\
yMask=1.-S(.085-aa,.085+aa,dCStud);\
}
yMask*=yF*(1.-step(.5,vRdLine.w));
float wMask=0.,dLnStud=99.;\
if((sharedRoad&&vRdControl.x>=.5&&vHdPaint.x>.125)||(isOne<.5&&vRdControl.x>=1.5)){\
yMask=0.;\
dCStud=99.;\
wMask=yF*(1.-S(.08-aa,.08+aa,sharedRoad?abs(ac+hw-med):absA))*rdDash(al-.5,4.,.5,rdAz);\
}
// The line along the kerb. On a city street of four lanes or more it is the yellow no stopping or parking line (marking 516
// in attached table 6 of the Enforcement Rule of the Road Traffic Act, https://www.law.go.kr), on expressways, bridges and
// roundabouts the white edge line (505). In Seoul an estimate: the rule is the width (13 m) inside the box of its line survey
// (traffic-ext/hd-roads.js cityLines), always one solid line of the old 17 cm. Elsewhere the national survey says where the line is
// yellow and whether it is solid, dashed or double (traffic-ext/road-marks/kerb-lines.js): vRdControl.w is 1, -1 or 3 at that kerb.
// Estimates there: the 17 cm, the two lines of 14 cm with as much between them, and dashes of 3 m every 6 m.
float kMask=0.;
if((hw>=3.||hw>=2.65&&ow>.5)&&(ow<.5||vRdDash.x+2.*vRdDash.y<1.25)){
  float kerbAt=abs(ac-(hw-.52));
  if(isOne<.5||isRbt>.5||hw<6.5&&!sharedRoad)kerbAt=min(kerbAt,abs(ac+(hw-.52)));
  if(vRdControl.w>1.5)kerbAt=abs(kerbAt-.14)+.015;
  float kerbLine=1.-S(.085-aa,.085+aa,kerbAt);
  if(vRdControl.w<-.5)kerbLine*=rdDash(al,6.,.5,rdAz);
  // It stops before a zebra, estimated (a street of 6 m or more has one at each junction, up to 4.1 m) or surveyed (laneKeep).
  kerbLine*=hw<6.5&&isExp<.5?min(edgeF,yF):edgeF*laneKeep;
  if(abs(vRdControl.w)>.5||hw>=6.5&&isExp+isRbt<.5&&abs(vR01W.x)<20100.&&abs(vR01W.z)<16100.)kMask=kerbLine;
  else wMask=max(wMask,kerbLine);
}
if(isOne<.5&&vRdLine.w<-.5&&vHdPaint.x<.5){\
yMask=0.;\
dCStud=abs(absA-.52);\
wMask=max(wMask,(1.-S(.08-aa,.08+aa,dCStud))*yF);\
float mA=min(aa,.16),m=1.-S(.3-mA,.3+mA,absA);\
col=mix(col,vec3(.21,.17,.12)*(.82+.28*S(.14,.29,absA)),m*yF);\
}
float nr=floor(laneF+.5),slot=mod((isOne>.5||ac<0.)?nr-1.:-nr,3.),hdW=slot<.5?vHdPaint.y:slot<1.5?vHdPaint.z:vHdPaint.w;\
if(vRdLine.w<.5&&hdW<.5&&nL>=2.&&inRoad>.5&&abs(laneF-nr)*lw<max(.3,.075+aa)){\
float style=slot<.5?vRdLine.x:slot<1.5?vRdLine.y:vRdLine.z,isIn=step(.5,nr)*step(nr,nL-.5-narrow/lw),skipB=(1.-isExp)*max(isBus*max(step(6.5,hw),step(1.5,-vRdControl.x))*step(abs(nr-1.),.1),isCb*step(abs(nr-nL+1.),.1)),dLn=abs(laneF-nr)*lw,pt=isRbt>.5?4.4:8.,du=isRbt>.5?.45:.375;\
wMask=max(wMask,isIn*(1.-skipB)*max(rdDash(al,pt,du,rdAz),style>.5?1.:style<-.5?0.:(1.-isRbt)*(1.-S(11.5,13.5,jDist)))*dashF*(1.-S(.075-aa,.075+aa,dLn)));\
if(isIn>.5&&skipB<.5)dLnStud=dLn;\
}
if(max(max(wMask,blueLine),max(yMask,kMask))>0.){
// Spread over a pixel wider than itself, a 16 cm line keeps the amount of paint, not its strength.
float pThin=max(0.,.5-.04/aa);
float pChip=.86+.14*grit-.11*wt,pAlpha=(.90+.10*S(.25,.72,grit))*(aa>.08?.04/(aa*(.5-pThin+pThin*pThin*pThin*(1.-.5*pThin))):1.);
if(uRoadAge>.5){
  // Every dash has its own age. Paint goes first where tyres cross it.
  float own=trH(vec2(mod(floor(al/8.),512.),floor(laneF+.5)+40.));
  pAlpha*=1.-clamp(.06-1.1*stGrain+.24*own+.62*S(.05,.5,age.loss)*(.4+own)*(.3+1.4*mac)+.35*age.crack,0.,.8);
  pAlpha*=1.-.55*age.seam;
}
col=mix(col,vec3(.66,.65,.61)*pChip,wMask*pAlpha);
col=mix(col,vec3(.70,.44,.03)*pChip,max(yMask,kMask)*pAlpha);
col=mix(col,vec3(.055,.22,.62)*pChip,blueLine*pAlpha);
}
// Studs show within .3 m of a line.
float dEd=(isExp>.5||hw>=8.5)?abs(absA-(hw-.52)):99.;
if((hw>=5.5||isExp>.5)&&min(dCStud,min(dLnStud,dEd))<.3){\
float sFw=clamp(max(rdAz,rdAx),.03,.24),alA=abs(fract(al/8.)-.5)*8.,alW=abs(fract(al/8.-.6875)-.5)*8.;\
float sR=.06,sK=sR*sR/((sR+sFw)*(sR+sFw)),cS=(1.-S(.03,sR+sFw,length(vec2(dCStud,alA))))*yF*sK,wS=(1.-S(.03,sR+sFw,length(vec2(min(dLnStud,dEd),alW))))*dashF*sK;\
col=mix(col,vec3(.22,.23,.25),max(cS,wS)*.4);\
rdStud=vec3(1.6,.75,.08)*cS+vec3(1.,1.25,1.6)*wS;\
}
float anyP=clamp(max(max(wMask,max(yMask,kMask)),blueLine),0.,1.);
lanePaint=anyP;\
stRoad*=1.-anyP;\
stOil*=1.-anyP;\
{\
float edge=S(hw-1.35,hw-.55,absA)*(1.-S(hw-.4,hw-.2,absA))*(isRbt>.5?1.:S(.6,3.,jDist));\
if(uSnow>.001){
  // Wheels wander inside the lane, so their tracks widen, fray and refill.
  float weave=trN(vec2(absA*1.7,mod(al,4096.)*.11)),smear=trN(vec2(absA*5.,mod(al,4096.)*.33)+5.);
  float tyre=mix(S(.3,.72,wt+.7*(weave-.5)+.3*(smear-.5)),.5,S(.22,.82,rdAx));
  tyre=max(tyre,min(1.,boxW*(.9+1.1*weave)));
  // Lanes with more traffic or salt are down to slush. Snow holds longest on the lane lines.
  float busy=S(.36,.66,trN(vec2(absA*.31,mod(al,4096.)*.012)+3.)),mid=1.-S(.1,.34,abs(laneU-.5));
  // Beside the lane lines and on the junction the cover follows laidOver, as the paint on top does.
  busy=mix(busy,.5,S(.36,.47,abs(laneU-.5)));
  float cross=1.-S(5.,14.,jDist);
  rdSn=max(edge,mix(mix(.82-.16*mid-.3*busy,.26+.2*smear-.08*busy,tyre),laidOver(vR01L.xz),cross))*(1.-.85*S(hw-.4,hw-.2,absA)*(1.-isRbt));
  // Old snow: the carriageway is ploughed and salted. What was pushed aside lies behind the kerb, on the pavement.
  rdSn*=1.-max(uSnowAge,0.);
  float dirtyRidge=edge*(1.-max(0.,uSnowAge))*(.63+.37*cross);
  rdSn=max(rdSn,dirtyRidge*(.8+.2*weave));
  rdGrime=.74*dirtyRidge+(1.-edge)*mix(clamp(.4+.25*mid+.4*busy+.4*tyre,0.,1.),.7,cross);
  // Match busyRoad in road-snow.js. Regular traffic and treatment keep
  // the carriageway wet even before a nearby service vehicle arrives.
  float signedLanes=floor((rdDet-code)*32.+.5);
  if(isExp>.5 || (signedLanes>=2. && signedLanes<=11.) || fullW>=(ow>.5?3.:5.5))
    rdClear=1.-S(hw-.55,hw-.15,absA);
}
}\
rdRough=mix(rdRough,.77+.05*(1.-grit),anyP);\
diffuseColor.rgb=col;\
}
else if(rdDet>=-.5&&rdDet<=.5){\
if(rdDet>.005){\
float pe=rdDet*25.-abs(vRdUv.x)*5.,pn=trN(r03(vR01L.xz,.9,1024.))*.72+trN(r03(vR01L.xz,3.7,1024.)+2.3)*.28;\
pathEdge=pe-(pn*.3-.06);\
if(pathEdge<0.)discard;\
if(rdDet>.25){pathEdge=pe-6.25;if(pathEdge<0.)discard;}\
}\
// Asphalt that fills a rounded junction corner (sidewalk-corners.js) belongs to the carriageways it joins: same tone and age.
bool fillet=rdDet>=-.005&&rdDet<=.005&&vRdUv.y<-8.;
diffuseColor.rgb=vColor.rgb*.68;\
float grit=stNear>.99&&stRoad>.5?.5+stGrain:rdGrit(rdFw);\
// Alleys under 5 m have no lane code and land here too. They are the same asphalt as the street they open on: at half its tone
// their ends lay on it as dark squares. Brown lanes for people keep their colour.
bool lane=fillet||(abs(rdDet)<=.005&&vColor.r-vColor.b<.05);
if(lane)diffuseColor.rgb=vec3(1.03,1.,.96)*(min(vColor.r,.2)*.78*(uRoadAge>.5?1.32:1.)*(.90+.14*mac)*(.93+.14*grit));
else diffuseColor.rgb*=(.76+.08*mac)*(.94+.12*grit);
// Unsealed access roads use their original fitted ribbon. A negative
// length code identifies earth, compacted gravel and loose sand. Paint
// fades by footprint so a pair of tyre tracks never beats at a distance.
if(rdDet>.04&&rdDet<.1&&vRdUv.y< -16.){
  float kind=-16.-vRdUv.y, soil=1.-step(1.5,kind);
  float spread=trN(r03(stPos,.41,1024.)+5.2)-.5;
  float scattered=trN(r03(stPos,2.7,1024.)-1.1)-.5;
  float noise=mac-.5, blur=max(.019,.61*rdAx);
  float transverse=abs(vRdUv.x*5.+.37*spread+.052*scattered);
  float axle=min(.82,10.8*rdDet)+.15*noise;
  float offset=abs(transverse-axle);
  float band=.13+.118*noise+.053*scattered;
  float wear=1.-S(band-blur,band+blur,offset);
  float rim=1.-S(band+.04-blur,band+.126+blur,offset);
  float spine=1.-S(.05+noise*.17,.39+noise*.33+blur,transverse);
  float grass=soil*spine*S(.28,.71,.5+spread+.34*scattered);
  float close=1.-S(.22,.54,rdFw);
  vec3 dirt=diffuseColor.rgb*(1.+.38*noise+.32*scattered);
  dirt*=1.+close*((.33+.15*soil)*wear-.216*rim);
  vec3 weeds=vec3(.096,.106,.031)*(.84+.61*grit+scattered*.74);
  diffuseColor.rgb=mix(dirt,weeds,grass*.83*close);
}else if(uRoadAge>.5&&rdDet>=-.005){
  vec2 rp=fillet?stPos:vRdUv*5.;
  RoadAge age=roadAge(rp,fillet?stDx:uvDx,fillet?stDy:uvDy,-1.7,1.7,fillet?9.:rp.x,3.,step(rdDet,.005));
  diffuseColor.rgb*=age.tone;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.026),.75*age.seam);
  diffuseColor.rgb*=1.-.72*age.crack;
}
// Cycle path on a river bank (.25 more than a footpath, river-path-colours.js): asphalt, a solid yellow centre line and white lines along both
// edges, as road views of 2025 and 2026 show. A tone with more blue than red: red bands across, 1.5 m of every 3. Over .4: a one-way path, 2.1 m wide, without the centre line.
if(rdDet>.25&&rdDet<.5){
  float across=abs(vRdUv.x)*5.,along=vRdUv.y*5.,soft=max(rdAx,.012),wear=.62+.3*S(.25,.6,mac)+.08*grit;
  float centre=(1.-S(.05,.05+soft,across))*step(rdDet,.4);
  float rim=1.-S(.05,.05+soft,abs(across-(rdDet>.4?.86:1.36)));
  float thin=min(1.,.1/soft);
  float band=step(vColor.r+.008,vColor.b)*mix(S(0.,max(rdFw,.05),abs(fract(along/3.)-.5)*3.-.75),.5,S(.6,1.5,rdFw));
  diffuseColor.rgb*=mix(vec3(1.),vec3(2.5,.78,.55),band);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.41,.03),centre*wear*thin);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.56,.54),rim*wear*thin);
}
diffuseColor.rgb*=(1.+stGrain*1.85*(1.-.85*uScans*stRoad))*(1.-stWear);
rdRough=.88+.06*(grit-.5);
// Hillside alleys. Asphalt creeps on a steep grade and tyres slip on it, so Seoul's hill lanes are cast in concrete and stamped
// with rings while it is still wet. Estimates (추정): no survey of alley surfacing is packed, so the rule is the plain narrow
// road (class 5 and below or under 5 m, no lane paint) with a grade from 11 % (all concrete from 14 %); rings 9 cm across in
// rows 12.5 cm apart, every other row shifted by half, a sawn joint every 3.6 m. Aged concrete reflects .20 to .30 of sunlight
// (https://www.epa.gov/heatislands/using-cool-pavements-reduce-heat-islands). Use the running grade of the strip (pavement.js).
// Wider roads share this branch beyond the near tiles (900 m), so the concrete fades back before them (a limit, not a fact).
// Snow in a lane without markings: the two wheel tracks are driven by many cars, none on the line of the last, so each track
// swells and narrows along the road (rdFy) and its rims are ragged at the size of a stride (rdFz) instead of running ruled,
// and the wheels throw grey slush a few hands to either side. Sizes and tone are estimates (추정) by eye from winter
// photographs. Without snow nothing is looked up.
float rdFy=0.,rdFz=0.;
if(uSnow>.001&&rdDet<=.005){rdFy=(trN(r03(vR01L.xz,.6,1024.)+4.3)-.5)*.3;rdFz=(trN(r03(vR01L.xz,3.1,1024.)+8.7)-.5)*.26*(1.-S(.03,.12,rdFw));}
if(abs(rdDet)<.005){
  vec3 fn=vR01N;
  float ramp=S(.11,.14,length(fn.xz)/max(abs(fn.y),.0001))*(1.-S(600.,850.,length(vR01W-cameraPosition)));
  if(ramp>.001){
    vec2 rp=vec2(vRdUv.x*5.,mod(vRdUv.y*5.,4096.))*8.;
    rp.x+=.5*mod(floor(rp.y),2.);
    float rf=max(rdAx,rdAz)*8.,rd=abs(length(fract(rp)-.5)-.36);
    // A ring thinner than a pixel leaves its share of shade (about a fifth of the cell), not a flicker.
    float ring=mix(1.-S(.049-.5*rf,.051+.5*rf,rd),.22,S(.22,.6,rf));
    float saw=1.-S(.008,.008+rdAz,abs(fract(vRdUv.y*5./3.6)-.5)*3.6);
    // Rain runs down the fall line and leaves long streaks.
    float run=trN(vec2(vRdUv.x*13.,mod(vRdUv.y*5.,4096.)*.13)+9.);
    vec3 conc=vec3(.315,.305,.28)*(.84+.3*mac)*(.93+.14*grit)*(.9+.2*run)*(1.-.42*ring)*(1.-.55*saw);
    diffuseColor.rgb=mix(diffuseColor.rgb,conc,ramp);
    rdRough=mix(rdRough,.9,ramp);
    stRoad*=1.-ramp;
  }
}
rdAsp=.7;\
float rdCx=abs(vRdUv.x)*5.+(mac-.5)*.5,rdTw=rdFy+rdFz,rdTk=1.-S(max(.02,.12+rdTw),max(.08,.36+rdTw),abs(rdCx-.85));\
rdSn=(.75+.25*mac)*(rdDet>.005?1.:clamp(1.-.45*(1.-S(.9,2.,rdCx))-.45*rdTk,0.,1.));\
if(rdDet<=.005)rdGrime=.8*(1.-S(.3,.8,abs(rdCx-.85)));\
float sz=rdSZ(vR01W.xz);\
if(sz>.001)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.12,.1)*(.76+.08*mac)*(.94+.12*grit),sz*.9);\
}
// Frost whitens no asphalt that cars and salt keep warm, only a breath of it lies on the paving.
if(uSnowAge<0.){
  rdSn=isWalk*uSnow*S(.35,.75,mac)*.5;
}else if(uSnow>.001){
  bool paint=rdDet>1.5&&rdDet<9.4;
  // Lane lines lie where few wheels pass.
  if(paint)rdSn=max(rdSn,(rdDet>2.5&&rdDet<5.5&&abs(vRdUv.x)<.3?.55:.9*laidOver(vR01L.xz))*(1.-uSnowAge));
  // Snow lies where wheels and feet do not press it away. The noise breaks the
  // rim of thin cover into patches. Amounts are estimates from winter photographs.
  float snFar=S(.03,.3,rdFw),lump=mix(trN(r03(vR01L.xz,1.9,1024.)),.5,snFar);
  float crumb=mix(trN(r03(vR01L.xz,11.,1024.)),.5,S(.012,.06,rdFw));
  // Feet pack the pavement snow from about a metre off the kerb: thinner and greyer, the blocks showing through in places,
  // while the strip by the kerb and quiet stretches stay white. Widths and amounts are estimates by eye.
  float tread=isWalk*S(.7,1.5,vRdUv.x+.6*(lump-.5))*(.5+.5*S(.3,.7,mac)),calm=S(.84,.98,rdSn);
  float depth=mix(uSnow,.3+.7*uSnow,max(uSnowAge,0.))*rdSn*(1.-.38*tread)+(mac-.5)*.22+(lump-.5)*.26+(crumb-.5)*.2;
  // Two sizes of grain, each gone before it is smaller than a pixel.
  float grit=.55*(trN(r03(vR01L.xz,43.,1024.))-.5)*(1.-S(.007,.022,rdFw))+.45*(trN(r03(vR01L.xz+vR01L.zx*vec2(.37,-.37),89.,1024.))-.5)*(1.-S(.003,.011,rdFw));
  // Up close a rim is crumbs and grains, not a soft shadow.
  float near=1.-S(.006,.022,rdFw);
  depth+=grit*.34;
  rdSn=S(.22+.05*near,.46-.05*near,depth)*S(0.,.06,uSnow*rdSn);
  // Each shovel leaves a damp strip and a broken ridge of loose snow on its sides.
  if(isWalk>.5 && uSweep[1].z+uSweep[3].z+uSweep[5].z+uSweep[7].z>0.){
    for(int i=0;i<6;i++){
      if(i==3 && uSweep[7].z==0.)break;
      vec4 path=uSweep[2*i], passData=uSweep[2*i+1];
      vec2 delta=vR01L.xz-(path.xy-uR01O.xz);
      float along=dot(delta,path.zw), across=abs(dot(delta,vec2(path.w,-path.z)));
      if(passData.z>0. && along>=0. && along<=passData.z && abs(vR01W.y-passData.w)<1.5){
        float edge=across+.09*(crumb-.5)+.06*(lump-.5);
        float cleared=1.-S(passData.x-.07,passData.x+.07,along);
        cleared=mix(passData.y,1.,cleared);
        rdSn=mix(rdSn,max(rdSn,uSnow),cleared*S(.4,.5,edge)*(1.-S(.54,.69,edge)));
        rdSn*=1.-cleared*(1.-S(.35,.45,edge));
      }
    }
  }
  // Covered paint gives way to the snow on the asphalt below it, so both show the same tracks.
  // Its own rim breaks into grains, so no line of paint ends as if cut. Too far for grains, only paint swept bare stays.
  if(isWalk<.5 && (rdAsp>=.65 || paint)){
    if(rdDet>1.5 && rdDet<2.5 && vColor.b>=-.39 && vColor.r*30.>=(vColor.g>.5?3.:5.5))rdClear=1.;
    if(rdClear<1. && uPlough[0].w>0.){
      for(int i=0;i<16;i++){
        vec4 a=uPlough[i*2],b=uPlough[i*2+1];
        if(a.w<=0.)break;
        vec2 ab=b.xz-a.xz,ap=vR01L.xz-(a.xz-uR01O.xz);
        float t=clamp(dot(ap,ab)*b.w,0.,1.);
        // Stop at the angled cutting edge, not a round cap ahead of it.
        vec2 tip=ap-ab;
        float past=dot(tip,ab+.47*vec2(ab.y,-ab.x))*sqrt(b.w);
        if(past<.08 && abs(vR01W.y-mix(a.y,b.y,t))<1.25)
          rdClear=max(rdClear,a.w*(1.-S(1.26,1.64,length(ap-t*ab)+.14*(crumb-.5))));
      }
    }
    rdSn*=1.-rdClear;
  }
  if(paint&&rdClear<.95&&rdSn+grit*1.1+(crumb-.5)*.5>mix(.12,.45,near))discard;
  rdGrime=clamp(rdGrime*(.55+.9*lump)*(1.25-.6*rdSn),0.,1.);
  // Feet press the pavement snow flat and grey along the middle.
  if(isWalk>.5)rdGrime=max(max(.55*S(.42,.7,lump*.6+crumb*.4),tread*(.75+.25*crumb))*S(.3,1.,uSnow),uSnowAge*S(.35,.7,lump*.5+crumb*.5)*.8);
  rdShade=mix(1.,.74+.26*lump+.26*crumb+.24*grit,rdSn);
  rdLie=rdSn*(.035+.03*lump+.014*crumb);
  // Wheels churn carriageway snow into grey slush, lane lines included, so only deep snow nobody drives on (calm: the band
  // by the kerb) stays white. The bare tracks run with melt water and are darker than dry asphalt. Frost is dry and keeps out of both.
  // Tones are estimates: wet asphalt reflects about half of dry, slush lies between it and clean snow.
  float thaw=S(.25,.6,uSnow)*step(.65,rdAsp),slush=thaw*S(.62,1.,rdAsp)*(1.-mix(.3,1.,calm)*S(.55,.95,depth));
  rdGrime=mix(rdGrime,1.,slush);
  rdShade*=1.-max(.3*slush,.22*tread*S(.3,1.,uSnow));
  diffuseColor.rgb*=1.-.4*thaw*(1.-rdSn);
}else rdSn=0.;
// A road dries in patches: wheel tracks first, hollows last. Fully wet and fully dry stay as they are.
float wetHere=S(0.,.4,uWet*1.4-1.+clamp(.55+3.2*(mac-.5)-.35*rdWt,0.,1.));
float rdSl=uSnow*max(1.-abs(uSnowAge),0.)*rdAsp*(rdWt*.85+.25)*(1.-rdSn),rdWet=max(wetHere,rdSl*.5);\
if(uFrostGrid[0].w>0.){
  vec3 d=vR01W-uFrostGrid[0].xyz;
  float weight=1.-smoothstep(3.9,6.2,max(abs(d.x),abs(d.z)));
  if(weight>0. && abs(d.y)<1.7){
    vec2 q=d.xz*.5+3.5;
    ivec2 j=ivec2(floor(q));vec2 t=fract(q);
    vec3 localSnow=mix(mix(frostCell(j),frostCell(j+ivec2(1,0)),t.x),
                       mix(frostCell(j+ivec2(0,1)),frostCell(j+ivec2(1)),t.x),t.y);
    rdSn*=mix(1.,localSnow.x,weight);
    rdWet=max(rdWet,weight*localSnow.y);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.79,.845,.9),weight*localSnow.z);
  }
}
rdPud=max(S(.50,.70,mac+rdPud)*wetHere,rdSl*.45);
if(isWalk>.5)rdPud*=.45+.25*walkSeal;
// The gutter sheet outlasts the lanes as the road dries.
rdGut*=1.-rdSn;wetHere=max(wetHere,rdGut);rdWet=max(rdWet,rdGut);rdPud=max(rdPud,rdGut);
// By day the ruts hold the water (see rdRut) and the rest of the lane keeps fewer hollows (.38 of them, estimate).
rdPud=max(rdPud*(1.-.62*rdRun),rdRut*wetHere*(1.-rdSn));
// Wet asphalt is clearly darker than dry: water fills the pores, so light scattered in the surface is reflected back down at
// the water to air boundary and absorbed (Lekner and Dorf 1988, Why some things are darker when wet, Applied Optics 27(7),
// https://doi.org/10.1364/AO.27.001278). .64 under a film and .52 under standing water are estimates inside the range that
// model gives for a dark rough surface; .78 left a rained-on lane looking nearly dry from close by.
diffuseColor.rgb=mix(diffuseColor.rgb*mix(1.,mix(.64,.52,rdPud),rdWet*rdAsp*(1.-.35*uNight)),mix(WSN,mix(vec3(.385,.385,.38)*mix(vec3(1.),vec3(.78,.78,.8),uNight),vec3(.357,.305,.257)*(1.-.22*uNight),S(.13,.96,uSnowAge)*S(.19,.8,mac)*rdGrime*(1.-isWalk)),mix(.72,.5,uNight)*rdGrime)*(.94+.12*mac)*rdShade,rdSn);
/* rain film */
if(uTrace>1.5 && pathEdge<.5 && rdFw<.13){
  float grit=trN(r03(stPos,21.,1024.));
  float patchiness=trN(r03(stPos,6.25,1024.));
  // A small, world-locked fringe exposes the actual grass underneath.
  // Coarse grit fades before it becomes subpixel at grazing angles.
  float detail=1.-S(.009,.041,rdFw);
  float chips=trN(r03(stPos,53.,1024.));
  float shoulder=pathEdge+.17*(grit-.5)+.24*(patchiness-.5)+detail*.11*(chips-.5);
  if(shoulder<.048*detail && pathEdge<.19*detail)discard;
  float edge=1.-S(.012,.29,shoulder);
  vec3 fines=mix(vec3(.10,.065,.037),vec3(.26,.208,.139),grit);
  fines*=.8+.4*chips+.41*S(.68,.83,chips);
  vec3 shoots=vec3(.068,.111,.032)*(.37+.75*grit+.55*chips);
  vec3 verge=mix(fines,shoots,1.-S(-.038,.11,shoulder));
  diffuseColor.rgb=mix(diffuseColor.rgb,verge,edge*(1.-rdSn)*(1.-S(.05,.13,rdFw)));
}
// The road mask already excludes paint, utility lids and sidewalk paving.
// Bitumen stays smoother between the stones under a rain film.
vec3 roadScan=vec3(0.);
vec2 walkSlope=vec2(0.);
vec2 sight=groundView(cameraPosition-vR01W,normalize(vR01N));
float grainMix=uScans*stRoad*rdAsp*(1.-rdSn)*(1.-S(.023,.12,rdFw));
if(grainMix>.001){
  // Finer aggregate. Match both gradients to the new repeat distance so
  // that subpixel chips fade smoothly at a grazing angle.
  SurfaceSample aggregate=groundScan(vec2(0.),stPos*.55,stDx*.55,stDy*.55,sight,.58*(1.-rdPud));
  float grit=dot(aggregate.tint,vec3(.25,.6,.15))-1.;
  roadScan=vec3(aggregate.slope,aggregate.rough-.35*grit)*grainMix;
  diffuseColor.rgb*=mix(vec3(1.),clamp(aggregate.tint-.12*grit,.68,1.36),grainMix);
}
// Concrete aggregate sits under the existing herringbone and tactile ribs.
float poreMix=uScans*stPaved*(1.-rdSn)*(1.-.8*walkSeal)*(1.-S(.017,.085,rdFw));
if(poreMix>.001){
  SurfaceSample pores=groundScan(vec2(1.,0.),stPos,stDx,stDy,sight,.92);
  walkSlope=pores.slope*poreMix;
  if(uTrace>1.5){
    // Recessed joints retain dirt after the paving faces have worn clean.
    float joint=1.-S(-.33,-.035,walkHeight);
    vec3 paving=mix(vec3(.91,.935,.96),vec3(.56,.53,.49),joint);
    diffuseColor.rgb*=mix(vec3(1.),paving,poreMix);
  }
  diffuseColor.rgb*=mix(vec3(1.),clamp(pores.tint,.56,1.4),.86*poreMix);
}
// Pigment wears off the peaks of the aggregate. Lock pits and scuffs to
// the street rather than the camera, fading each scale at its pixel size.
float coat=0.,chips=0.;
vec2 beadSlope=vec2(0.);
if(uTrace>1.5 && rdFw<.14 && vR01N.y>.85){
  float decal=step(1.5,rdDet)*(1.-step(6.5,rdDet));
  coat=max(lanePaint,decal)*(1.-rdSn)*(1.-S(.044,.14,rdFw));
  if(coat>.001){
    float tooth=trN(r03(stPos,45.,1024.));
    float flakes=trN(r03(stPos,12.,1024.));
    float fade=1.-S(.008,.035,rdFw);
    float grain=mix(.5,tooth,fade);
    float worn=trN(r03(stPos,2.75,1024.));
    float pits=.42*flakes+.38*grain+.20*worn+stGrain*.47;
    chips=S(.61,.82,pits)*mix(.26,.78,fade);
    vec3 pigment=diffuseColor.rgb*(.66+.24*worn+.18*grain);
    vec3 base=vec3(.071,.067,.063)*(1.+stGrain);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(pigment,base,chips),coat);
    beadSlope=vec2(grain-.5,flakes-.5)*coat*(.24+.31*chips)*(1.-S(.018,.064,rdFw));
    // Painted crossings share the rain film but retain a different lobe.
    rdAsp=max(rdAsp,coat);
    stRoad=max(stRoad,coat*.76);
  }
  if(stRoad>.1 && rdAsp>.5 && coat<.01){
    float splotch=trN(r03(stPos,.75,1024.));
    float fines=trN(r03(stPos,7.5,1024.));
    float scar=S(.57,.83,splotch*.67+fines*.33)*rdWt*stNear;
    diffuseColor.rgb*=1.-.32*scar;
    rdPud=clamp(rdPud+wetHere*stNear*(.37*(splotch-.5)+.25*scar),0.,1.);
    rdRough-=.13*scar;
  }
}
// Bitumen between the aggregate stays dark. Abrasion exposes mineral
// faces on the wheel paths. The same filtered grain drives colour and relief.
if(uTrace>1.5 && stRoad>.001 && rdAsp>.1){
  float asphalt=clamp(stRoad*(1.-coat)*(1.-rdSn),0.,1.);
  float exposed=S(-.11,.16,stGrain+.31*roadScan.z);
  float binder=(1.-exposed)*stNear*(1.-.36*rdWt);
  float scrub=rdWt*(.05+.12*exposed)*stNear;
  // Aggregate is close to neutral grey. A cold tint here turned dry asphalt navy in the shade.
  vec3 stone=vec3(.69,.7,.715)*(.93+.14*mac+scrub-.24*binder);
  // Night pools and wet patches already absorb some of the skylight.
  float dry=1.-max(.58*rdWet,.55*uNight);
  diffuseColor.rgb*=mix(vec3(1.),stone,asphalt*dry);
  // Water collects between the stones before it covers the high points.
  rdPud=clamp(rdPud+wetHere*asphalt*(.22*binder+.14*rdWt),0.,1.);
}
float rdWater=0.;
vec2 rdRing=vec2(0.);
if(wetHere>.001&&rdAsp>.1&&vR01N.y>.8){
  float edge=(mac-.5)*.4+stGrain+roadScan.z;
  float pool=clamp(rdPud*(1.+edge*1.24+stWear*.7),0.,1.);
  // Micro hollows retain a little water. No standing pools on steep roads.
  pool*=S(.946,.999,vR01N.y);
  if(uTrace>1.5){
    float rim=1.-S(.028,.17,rdFw);
    // Linked hollows at two scales. Preserve dry stone peaks through
    // the light film and let water mask their relief only inside a pool.
    float basin=trN(r03(stPos,.44,1024.)+vec2(17.,4.));
    float worn=trN(r03(stPos,3.25,1024.));
    float fill=S(.48,.68,basin*.49+mac*.24+worn*.27+.14*stWear-.23*roadScan.z);
    float standing=fill*S(.985,.999,vR01N.y)*S(.18,.77,wetHere);
    float ridges=clamp(.77+.65*(worn-.5)+.33*fill-.43*roadScan.z,.38,1.);
    pool=mix(pool,max(standing,S(.22,.87,pool)*(.54+.46*fill))*ridges,rim*.94);
    diffuseColor.rgb*=1.-rim*(.19*pool+.14*(1.-worn));
    // Worn wheel paths displace the shallow film onto the shoulders.
    // Keep full pools in deep hollows and the continuous gutter below.
    float path=clamp(rdWt,0.,1.)*(1.-isWalk)*rim;
    float drain=(1.-S(.46,.94,standing))*path;
    float islands=S(.28,.72,worn+.27*roadScan.z-.14*fill);
    pool*=1.-drain*(.32+.52*islands);
    pool*=1.-.28*islands*rim*(1.-standing);
    rdPud=mix(rdPud,pool,rim*.69);
  }
  // The gutter sheet is one body of water, not hollows between stones.
  pool=max(pool,rdGut);rdPud=max(rdPud,rdGut);
  float film=.16+.19*S(-.21,.19,edge);
  if(uTrace>1.5)film*=1.-.48*clamp(rdWt,0.,1.)*(1.-isWalk)*(1.-S(.026,.13,rdFw));
  rdWater=wetHere*rdAsp*(1.-rdSn)*mix(film,1.,pool)*(1.-S(.14,.65,rdFw));
  // Rained-on paving blocks carry a film of water over the whole face and more in the joints and low blocks, so the pavement
  // has a sheen toward the sky and the lit fronts and rain rings like the road, and reads darker (with road.4 about .44 of dry,
  // .31 in the joints). Film .42, pooled +.30, joint +.28 are estimates: no survey of paving levels is packed.
  if(isWalk>.5)rdWater=max(rdWater,wetHere*(1.-rdSn)*(.42+.30*rdPud+.28*clamp(-9.*walkHeight,0.,1.))*(1.-S(.14,.65,rdFw)));
  if(uRain>.001&&rdWater>.05&&rdFw<.072){
    rdRing=rainSlope(vR01L.xz,uTime,rdFw*.5)*uRain*(1.-S(.014,.072,rdFw));
  }
  diffuseColor.rgb*=1.-.22*rdWater;
}

