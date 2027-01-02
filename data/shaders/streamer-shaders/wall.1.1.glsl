vec3 rN=normalize(vR01N);\
float rRf=uR01Giwa*(1.-step(-5000.,vR01D)),rBa=clamp(fwidth(vR01D),1e-4,.25),rPl=uR01Granite*(1.-step(.3,abs(rN.y)))*(1.-S(1.-rBa,1.+rBa,vR01D));\
vec2 rfU=r03(vR01L.xz,1./3.,1.)*vec2(1.,-1.),rfX=dFdx(rfU),rfY=dFdy(rfU);\
vec3 wT=normalize(cross(vec3(0.,1.,0.),rN)+vec3(1e-5,0.,0.));\
vec2 wlU=vec2(dot(vR01L,wT),vR01W.y)/1.80,wlX=dFdx(wlU),wlY=dFdy(wlU);\
vec2 wqM=vec2(dot(vR01L,wT),vR01L.y),wqX=dFdx(wqM),wqY=dFdy(wqM),rqM=vec2(vR01L.x,-vR01L.z)*.390625,rqX=dFdx(rqM),rqY=dFdy(rqM);\
float wFinish=step(.5,abs(vR01D-5000.));\
float wQb=0.,wQt=0.,rCo=0.,rRg=.86;\
float tG=step(vT45,-256.),wFc=wFinish*(1.-step(.45,abs(rN.y)))*(1.-max(rRf,rPl))*(1.-tG),wLod=0.,wWm=0.,wWs=0.,wRf=0.,wRg=.86,wMt=.03,w1=.5,w2=.5;\
int wA=1;\
vec3 wLight=vec3(0.);\
float wTrim=0.;\
vec3 sillProfile=vec3(0.);\
ivec4 wCl=ivec4(0);\
vec3 wBk=vColor.rgb;\
vec2 wFu=vec2(.06,.5);\
vec3 wEye=vec3(0.),wSpill=vec3(0.);\
vec4 wCov=vec4(1.,1.,1.,0.);\
vec3 wBn=vec3(0.),wBh=vec3(0.);
float wNr=0.,wAa=0.,wRim=0.,slatN=0.,poured=0.,wKind=-1.,painted=0.;
// An opening of the ground floor. Asked first, so that the card can drop it before the long part.
if(tG>.5)discard;
#ifdef USE_MAP
vec2 wfw=fwidth(vMapUv);\
// Pier and coping triangles point at one texel. At zero footprint some
// anisotropic samplers return NaN. Keep the implicit read in uniform
// control flow for the rest of the wall, including window frames.
bool wPoint=max(wfw.x,wfw.y)<1e-5;
if(wPoint){
  diffuseColor=vec4(diffuse*vColor.rgb,opacity)*textureLod(map,vMapUv,0.);
#ifdef USE_COLOR_ALPHA
  diffuseColor.a*=vColor.a;
#endif
}
if(wFc>.01){\
wFu=fract(vMapUv);\
wCl=t45Cell(vMapUv);\
vec2 wC=vec2(wCl.yz),wB=floor(vR01W.xz*.065);\
float wU=dot(vR01L,wT);\
wWs=step(1e-5,wfw.x)*step(1e-5,wfw.y);\
w1=t45Sample(wCl.x,wCl.y,wCl.z+203);
w2=t45Sample(wCl.x,wCl.y,wCl.z-83);\
if(wWs>.5){\
vec3 bC=vColor.rgb;\
float wOv=step(5500.,vR01D)*(1.-step(8500.,vR01D)),rb=(bC.r-bC.b)/max(bC.r+bC.g+bC.b,1e-4);\
// Registered buildings may name their window pattern: the tens of the cladding code (src/worker-init-data.js).
// Round before taking the remainder. Interpolated 5999.999 must give pattern 0, never 100.
int wPt=wOv>.5?int(vR01D*.1+.5)%100:0;
wA=wPt>8?8:wPt>0?wPt-1:wOv>.5?(vR01D<6500.?6:vR01D<7500.?1:4):(rb<-.055?cladClass(rb):rb<.018?5:rb<.048?3:rb<.088?1:rb<.125?2:4);\
if(wOv<.5){\
int rA;\
vec3 rC=r12Rg(bC,wCl.x,vR01W.y-vR01D,rA);\
if(rA>0){\
bC=rC;\
wA=rA;\
}\
}\
if(wA==4||vR01D>7500.&&wOv>.5&&wA<8)wBk=bC=mix(brickTone(bC),bC,wOv*.5);\
if(wOv<.5&&wBk.r==bC.r&&(wA==1||wA==2||wA==5)){\
vec4 f=rb<-.055?claddingOf(bC):finishOf(bC);\
wBk=bC=f.rgb;\
wKind=f.a;\
}\
int aS=wOv<.5&&wA==3?aptScheme(bC):-1;
if(aS>=0){
bC=aptBay(aS,wCl.y,wCl.z)*(bC.r+bC.g+bC.b)/2.31;
painted=1.;
}
wEye=normalize(cameraPosition-vR01W);\
float wR=1.-clamp(dot(rN,wEye),0.,1.);\
float aa=1.-S(.1,.36,wfw.x),fl=wC.y,st=.94+.08*pxH(vec2(floor(wU*1.4),wB.x)),mc=.96+.08*pxH(floor(vec2(wU,vR01W.y)*5.5)),rK=wA==5?4.:mod(float(wA)*2.+1.,5.),r0=20.+rK,isR=(wPt<1&&wA!=3&&wA!=4&&wA!=6)?step(r0,fl)*(1.-step(.5,mod(fl-r0,22.+rK))):0.,wFr=.04+.96*(wR*wR)*(wR*wR);\
vec3 wlC=bC*st*mc,gBs=vec3(.04,.055,.075),skT=vec3(.34,.46,.6);\
float gMk=0.,shd=1.;
/* buried windows */
#ifndef FACADE_RELIEF
if(vR01D<4.5&&vR01D>-9.){
float g=vR01L.y-vR01D,ux=dFdx(vMapUv.x),uy=dFdy(vMapUv.x),vx=dFdx(vMapUv.y),vy=dFdy(vMapUv.y);
float along=(dFdx(g)*ux+dFdy(g)*uy)/max(1e-12,ux*ux+uy*uy),storey=(dFdx(vR01L.y)*vx+dFdy(vR01L.y)*vy)/max(1e-12,vx*vx+vy*vy);
vec2 pane=wA==0?vec2(.16,.90):wA==1?vec2(.23,.80):wA==2?vec2(.24,.79):wA==3?vec2(.41,.82):wA==4?vec2(.23,.79):wA==5?vec2(.20,.84):wA==6?vec2(.24,.76):vec2(.24,.92);
if(vR01D+(pane.y-wFu.y)*storey-along*(.5-wFu.x)<1.+.5*((pane.y-pane.x)*storey+abs(along))||vR01D-max(-along*wFu.x,along*(1.-wFu.x))<1.)wFu=vec2(.5,.12);
}
#endif
/* /buried windows */
if(isR>.5){\
float sl=.7+.3*sin(wFu.y*56.)*aa,tr=clamp(step(wFu.y,.1)+step(.9,wFu.y)+step(wFu.x,.05)+step(.95,wFu.x),0.,1.);\
wlC=mix(vec3(.145,.162,.186)*sl,vec3(.24,.26,.29),tr)+uSkyTint*.18*wFr*(1.-uNight*.45)*sl;\
wRg=mix(.35,.28,tr);\
wMt=mix(.56,.44,tr);\
wRf=aa;\
}\
else if(wA==0){\
gMk=step(.07,wFu.x)*step(wFu.x,.93)*step(.16,wFu.y)*step(wFu.y,.9);\
vec4 clad=wOv>.5?vec4(bC,vR01D<6500.?1.:.5):claddingOf(bC);
wlC=clad.rgb*mix(1.,1.09,clamp(step(wFu.x,.07)+step(.93,wFu.x),0.,1.))*st;\
gBs=vec3(.068,.084,.104);\
skT=vec3(.38,.44,.51);\
wBk=clad.rgb;
wKind=clad.a;
}\
else if(wA==1){\
gMk=step(.21,wFu.x)*step(wFu.x,.79)*step(.23,wFu.y)*step(wFu.y,.8);\
wlC=bC*(1.-.05*S(.78,.84,wFu.y)*step(.18,wFu.x)*step(wFu.x,.82))*(.95+.02*step(.82,wFu.y))*mc;\
shd=1.-.24*S(.72,.8,wFu.y);\
wRg=.74;\
wMt=.04;\
}\
else if(wA==2){\
gMk=step(.24,wFu.y)*step(wFu.y,.79)*step(.02,wFu.x)*step(wFu.x,.98);\
shd=1.-.34*S(.71,.79,wFu.y);\
wlC=bC*(.94+.1*S(0.,.24,wFu.y))*st;\
gBs=vec3(.04,.06,.08);\
skT=vec3(.36,.48,.6);\
wRg=.46;\
wMt=.22;\
}\
else if(wA==3){\
float rl=step(.12,wFu.x)*step(wFu.x,.88)*step(.16,wFu.y)*step(wFu.y,.41),cpH=pxH(floor(vR01W.xz/140.)+9.2),iBd=step(3.,float(wCl.z)+wFu.y)*(1.-step(.5,mod(fl,5.)))*(1.-step(.16,wFu.y)*step(wFu.y,.84));\
gMk=step(aptSide(aS,wCl.y),wFu.x)*step(wFu.x,1.-aptSide(aS,wCl.y))*step(.41,wFu.y)*step(wFu.y,.82);\
wlC=mix(bC*vec3(.98,.97,.94)*mc,cpH<.34?vec3(.11,.145,.2):cpH<.68?vec3(.24,.135,.095):vec3(.15,.17,.14),aS>=0?0.:iBd*.72);\
if(aS>=0)rl=0.;
if(rl>.5)wlC=mix(bC*.64,vec3(.18,.21,.24),.38)*(.86+.14*sin(wFu.x*52.)*aa);\
wRg=mix(.84,.44,rl);\
wMt=mix(.02,.18,rl);\
}\
else if(wA==4){\
float lnt=step(.2,wFu.x)*step(wFu.x,.8)*step(.79,wFu.y)*step(wFu.y,.87),bR=floor(vR01W.y*14.9);\
vec2 bU=vec2(wU*5.+mod(bR,2.)*.5,vR01W.y*14.9),bf=fract(bU),bW=fwidth(bU);\
float bFd=1.-S(.18,.5,max(bW.x,bW.y)),mrt=(1.-S(.04,.1,min(bf.x,1.-bf.x))*S(.08,.17,min(bf.y,1.-bf.y)))*bFd;\
gMk=step(.24,wFu.x)*step(wFu.x,.76)*step(.23,wFu.y)*step(wFu.y,.79);\
wlC=mix(mix(bC*mix(.82,.94,wOv)*mix(.97,.86+.24*pxH(floor(bU)),bFd),vec3(.24,.22,.2),mrt*.55),vec3(.27,.245,.215),lnt);\
if(uR01Fac>.5){\
wlC=mix(r02Brk(bC*mix(.82,.94,wOv),wqM,wqX,wqY),vec3(.27,.245,.215),lnt);\
wQb=1.-lnt;\
poured=lnt;\
}\
wRg=.9;\
wMt=.02;\
}\
else if(wA==8){
// Apartment towers built since about 2015: light and dark columns from the ground to the roof, four bays to a rhythm, on a stone
// foot. The cladding names the dark tone. estateTone() in facade-relief.js holds the same numbers. Colours are estimates.
wBk=bC=estateTone(bC,vR01D,wPt,wCl.y,int(fl));
float wide=estateWide(wCl.y),side=mix(.27,.10,wide);
gMk=step(side,wFu.x)*step(wFu.x,1.-side)*step(.26,wFu.y)*step(wFu.y,.82);
shd=1.-.24*S(.74,.82,wFu.y);
// A pale line every fifth storey ties the frames together.
if(wPt==9&&wCl.z>=3&&(wCl.z%5)==3)bC=mix(bC,vColor.rgb,1.-S(.13,.13+max(wfw.y,.01),wFu.y));
wlC=bC*(1.-.07*(1.-S(.0,.03+wfw.y,wFu.y))*aa)*mc;
gBs=vec3(.05,.06,.075);
skT=vec3(.38,.45,.53);
wRg=.72;
wMt=.03;
}
else if(wA==7){
// Upright piers from ground to roof. Between them the glass and a dark spandrel sit back.
float pier=step(wFu.x,.18)+step(.82,wFu.x);
gMk=(1.-pier)*step(.24,wFu.y)*step(wFu.y,.92);
wlC=mix(bC*.34+vec3(.018,.02,.022),bC*st*mc*(1.-.10*S(.12,.18,min(wFu.x,1.-wFu.x))),pier);
gBs=vec3(.05,.064,.082);
skT=vec3(.36,.43,.51);
wRg=mix(.42,.7,pier);
wMt=.22*(1.-pier);
}
else if(wA==6){\
gMk=step(.12,wFu.x)*step(wFu.x,.88)*step(.24,wFu.y)*step(wFu.y,.76);\
float pj=1.-.11*(1.-S(.02,.055,min(abs(fract(wU*.75)-.5)*2.,abs(fract(vR01W.y*.65)-.5)*2.)))*aa;\
wlC=bC*pj*(.95+.07*S(0.,.24,wFu.y))*st*mc;\
gBs=vec3(.06,.072,.09);\
skT=vec3(.39,.44,.51);\
shd=1.-.26*S(.68,.76,wFu.y);\
wRg=.34;\
wMt=.24;\
}\
else{\
gMk=step(.09,wFu.x)*step(wFu.x,.91)*step(.2,wFu.y)*step(wFu.y,.84);\
wlC=bC*(.92+.14*S(0.,.22,wFu.y))*st;\
gBs=vec3(.04,.06,.085);\
skT=vec3(.4,.5,.62);\
wRg=.4;\
wMt=.36;\
}\
if(wPt>0&&wPt<9&&isR<.5){
if(vR01D>7500.){
wlC=r02Brk(wlC*.94,wqM,wqX,wqY);
wQb=1.;
wRg=.9;
wMt=.02;
}else{
wRg=vR01D<6500.?.34:.72;
wMt=vR01D<6500.?.24:.03;
}
}
if(wKind>=0.&&isR<.5){\
wRg=wKind<.3?.5:wKind<.7?.72:wKind<1.5?.42:.84;\
wMt=wKind>.7&&wKind<1.5?.24:.03;\
if(wKind>1.1){
// Perforated sheet: holes on a 4 cm grid whose size drifts along the wall. Concrete: 2 by 1 m form boards with tie holes.
// Both melt into their mean before they alias. Sizes are estimates.
float px=max(length(vec2(wqX.x,wqY.x)),length(vec2(wqX.y,wqY.y)));
if(wKind<1.5){
vec2 h=wqM*24.;
h.x+=.5*mod(floor(h.y),2.);
float s=px*24.,r=.2+.24*S(.25,.75,trN(wqM*.5)),hole=1.-S(r-.6*s,r+.6*s,length(fract(h)-.5));
wlC*=1.-.8*mix(hole,3.14*r*r,S(.35,.8,s));
}else if(wKind>1.9){
vec2 b=wqM*vec2(.5,1.),e=(.5-abs(fract(b)-.5))*vec2(2.,1.);
float joint=(1.-S(.004,.008+px,min(e.x,e.y)))*min(1.,.012/px),tie=(1.-S(.013,.017+px,length(fract(wqM*2.)-.5)*.5))*min(1.,.0006/(px*px));
wlC*=(.90+.2*trH(mod(floor(b),vec2(4096.,8192.))))*(1.-.35*joint-.45*tie);
}
}
if(uR01Fac>.5&&wKind<.3){\
float tq=r02At(wqM*.625,vec2(0.),wqX*.625,wqY*.625,.5);\
wlC*=.92+.16*tq;\
wRg=mix(.5,.86,1.-S(.3,.44,tq));\
wQt=1.;\
}\
}\
if(uR01Fac>.5&&isR<.5&&(wA==3||wKind<0.&&wA==1))wlC*=r02Pl(wqM,wqX,wqY);\
/* ground storey */
// Homes with rendered or pale walls: in about three of five the street side of the ground storey is clad in granite slabs or
// brick (brick only under single windows, never between ribbon windows), up to a pale moulding at the first floor. Shares and
// colours are estimates. Blank side walls stay render, as they do in reality.
if(fl<1.&&wOv<.5&&wCl.w!=1&&wA!=0&&wA!=4&&wA!=6&&min(bC.b,wBk.b)>.26&&t45Sample(wCl.x,-71,11)<.62){
float m=t45Sample(wCl.x,-71,13),n=fract(m*37.);
bool band=wFu.y>.945;
if(!band&&(wA!=1||m<.4)){
wlC=(n<.45?vec3(.40,.388,.365):n<.72?vec3(.185,.18,.172):vec3(.40,.34,.285))*st;
wKind=.5;
wRg=.72;
wMt=.03;
}else if(!band){
wBk=n<.5?vec3(.185,.098,.066):n<.8?vec3(.275,.118,.076):vec3(.115,.088,.075);
wlC=wBk;
if(uR01Fac>.5)wlC=r02Brk(wlC,wqM,wqX,wqY);
wQb=1.;
wQt=0.;
wKind=-1.;
wRg=.9;
wMt=.02;
}
// The moulding: lit on its face, with the shadow and the dirt it leaves on the cladding.
wlC*=band?1.05:1.-.42*(1.-S(.0,.022+wfw.y,.945-wFu.y));
}
/* /ground storey */
wWm=gMk*wFc;\
float edgeX=min(wFu.x,1.-wFu.x);
float frame=wA==8?mix(.27,.10,estateWide(wCl.y)):wA==3?aptSide(aS,wCl.y):wA==0?.07:wA==1?.21:wA==2?.02:wA==3||wA==6?.12:wA==4?.24:wA==7?.18:.09;
float sill=wA==8?.26:wA==7?.24:wA==0?.16:wA==1||wA==4?.23:wA==3?.41:wA==5?.20:.24;
float lintel=wA==7?.92:wA==8?.82:wA==0?.90:wA==1?.80:wA==3?.82:wA==6?.76:wA==5?.84:.79;
float span=lintel-sill;
/* relief openings */
#ifndef FACADE_RELIEF
if(isR<.5&&fl<12.&&wFc>.5&&vR01D>1.&&edgeX>frame&&wFu.y>sill&&wFu.y<lintel&&reliefCell(floor(vR01W.xz*.03125))){discard;return;}
#endif
/* /relief openings */
float yd=wFu.y-sill;
float salt=fract(float(wCl.x)*.618+.27);
float clear=1.-S(.06,.2,max(wfw.x,wfw.y));
if(wOv<.5&&wA!=4&&wA!=3&&isR<.5)wlC*=mix(.93,1.07,fract(salt*4.3));
if(wWm>.5){
// Glass has no masonry courses. Without this the frame bars carried the relief of the brick around them.
wQb=wQt=0.;
float y=yd/span;
float paneY=min(yd,lintel-wFu.y);
float shade=1.-S(.01,.11,min(paneY,edgeX-frame));
// Recess the glass behind the outer opening. The offset is in bay
// units, capped at grazing angles. Sills catch more light than heads.
vec2 slope=vec2(dot(wEye,wT),wEye.y)/max(.35,dot(wEye,rN));
vec2 inset=wFu-slope*(wA==0?.023:.046);
/* relief panes */
#ifdef FACADE_RELIEF
inset=wFu;
#endif
/* /relief panes */
vec2 margin=vec2(min(inset.x,1.-inset.x)-frame,min(inset.y-sill,lintel-inset.y));
vec2 fw=max(wfw*.52,vec2(.002));
float gap=min(margin.x,margin.y);
float width=margin.x<margin.y?fw.x:fw.y;
float jamb=1.-S(.007-width,.007+width,gap);
float resolved=1.-S(.018,.076,max(wfw.x,wfw.y));
float face=margin.y<margin.x?(inset.y<.5?.90:.42):.72;
float reveal=jamb*resolved;
// Glass colour per building (estimated shares): mostly clear float glass, some
// bronze, and green reflective coating on a few, as on older office blocks.
float coat=fract(salt*7.7);
vec3 deepTone=coat<.13?vec3(.047,.105,.1):coat<.25?vec3(.085,.07,.055):vec3(.058,.066,.074);
vec3 paleTone=coat<.13?vec3(.33,.5,.51):coat<.25?vec3(.46,.42,.37):vec3(.41,.46,.51);
gBs=mix(gBs,deepTone,.85);
skT=mix(skT,paleTone,.85);
vec3 wSk=mix(skT,mix(vec3(dot(uSkyTint,vec3(.3,.59,.11))),uSkyTint,.54),.50);
float az=clamp(.22+wFr*.76,0.,.94);
vec3 view=mix(gBs*(.66+.77*w1),wSk*(.38+.87*wFr)*(.62+.56*S(-.16,.4,-wEye.y))*(1.-uNight*.42),az)*shd;
wLight=skyGlass(wEye,rN,vR01W,skT,wFr,clear,fl+wFu.y)*(.85+.25*w2);
if(uWallRough>.5&&clear>.01){
// Project the opposing elevation in metres. A slight pane bow bends
// the reflection at its edges without bending the frame or the sign.
float facing=max(.25,dot(wEye,rN));
vec2 projected=r03(vR01L.xz,wT.xz,112.);
vec2 at=vec2(projected.x+projected.y,(fl+wFu.y)*3.35);
vec2 ray=vec2(dot(wEye,wT),wEye.y);
vec2 bow=vec2(wFu.x-.5,y-.5);
vec2 hit=at-ray*(24./facing)+bow*(.15+dot(bow,bow)*.32);
vec2 probeUV=(hit+vec2(435.75,6.))/vec2(112.,56.);
probeUV.y=clamp(probeUV.y,.035,.947);
float footprint=clamp(max(wfw.x,wfw.y)*6./facing,.32,4.);
vec2 blur=footprint/vec2(112.,56.);
vec2 tower=surfaceRead(tR01Data,vec3(probeUV,2.),vec2(blur.x,0.),vec2(0.,blur.y)).rb;
float sky=tower.r*tower.r;
vec3 reflected=mix(uSkyTint,skT,.38)*(.025+.31*sky)*(.6+1.35*wFr);
vec3 lit=vec3(1.,.65,.33)*tower.g*tower.g*.096;
wLight=mix(wLight,mix(reflected,lit,uNight),clear*.86);
view*=1.-clear*(1.-uNight)*(.31-.22*sky);
}
// The picture of the street is coarse. In the small panes of homes it stood as mottled patches, so they take half of it.
if(uCladding>.5)wLight=mix(wLight,streetReflection(tR01BrickA,wLight,vR01W,rN,clear),wCl.w==1?1.:.5);
if(clear>.01){
// A dark rubber gasket, the brushed sill and a narrow opening light.
// The bar follows the bay, not a coarse world-space coordinate.
float aw=clamp(wfw.y*.48,.002,.1);
float line=y-.245;
float transom=(wA==0||wA==7||wA==5||wA==6||wA==2)?1.:0.;
float bar=transom*(1.-S(max(0.,.012-aw),.012+aw,abs(line)*span))*min(1.,.015/aw);
float seal=1.-S(.002,.018+aw,min(paneY,edgeX-frame));
float opening=step(.78,w1)*(1.-S(-.02,.02,line))*transom;
float light=1.-S(0.,.018+aw,abs(line*span-.014));
float cover=fract(w2*7.31+w1*3.7);
float blind=step(cover,wCl.w==1?.61:.34);
float endY=mix(.86,.25,fract(cover*1.67));
// Offset recessed blinds separately from the metal frame.
float innerY=y-.071*slope.y;
float height=S(endY-.016-aw,endY+aw,innerY);
float slats=step(.82,fract(innerY*23.))*(1.-S(.15,.5,wfw.y*23./span));
float pull=1.-S(.005,.017+aw,abs(innerY-endY)*span);
vec3 fabric=mix(vec3(.34,.37,.37),vec3(.61,.55,.46),fract(w1*5.3));
float shut=blind*height;
// What hangs in front of the room lamps after dark. Read by the nightRoom section.
vec3 lace=fabric*(1.10-.17*slats-.60*pull);
view=mix(view,fabric*(1.-.24*slats-.48*pull)*(1.-uNight*.6),
shut*.74*(1.-.65*wFr)*clear);
// Homes: about one window in five has curtains parted by hand, one in four obscured glass, whole or only its
// lower half. Shares and colours are estimated.
if(wCl.w!=1&&(wA==1||wA==3||wA==4)){
float pick=fract(cover*17.3),thin=1.-S(.012,.05,wfw.x),veil=0.;
vec3 cloth=vec3(0.);
if(cover>.34&&cover<.56){
float x=wFu.x-.05*slope.x;
float part=(.5-frame)*.75*pick*S(.2,.4,pick);
float fold=sin(x*155.+3.*sin(x*21.+w1*9.));
veil=S(part-aw,part+.006+aw,abs(x-.5));
cloth=mix(pick<.35?vec3(.50,.47,.41):pick<.7?vec3(.57,.56,.53):vec3(.31,.33,.35),vec3(.46,.39,.33),step(.86,w2))*(1.+.16*fold*thin)*(.74+.26*y);
}else if(cover>.56&&cover<.80){
veil=pick<.62?1.:1.-S(.5-aw,.5+aw,y);
cloth=mix(vec3(.30,.345,.335),vec3(.40,.425,.42),w1)*(.80+.28*y);
}
view=mix(view,cloth*(1.-uNight*.6),veil*.80*(1.-.65*wFr)*clear);
wLight*=1.-.45*veil*clear*step(.56,cover);
shut=max(shut,veil);
if(veil>.0)lace=cloth*mix(vec3(1.2),vec3(2.2,2.02,2.),step(.56,cover));
// Small panes face the houses opposite, not the open sky.
float grey=.5*clear*(1.-uNight);
vec3 lum=vec3(.3,.59,.11);
view=mix(view,vec3(dot(view,lum))*vec3(.99,1.01,1.),grey);
wLight=mix(wLight,vec3(dot(wLight,lum))*vec3(.99,1.01,1.),grey);
}
wCov=vec4(lace,shut);
wNr=clear*S(.32,.7,uNight);
wAa=.004+.6*max(wfw.x,wfw.y);
float head=S(.62,.95,innerY);
float corner=S(.32,.48,abs(wFu.x-.5-.09*slope.x));
float openRoom=(1.-shut)*resolved*(1.-wFr)*(1.-uNight);
view*=1.-.34*shade*clear;
view*=1.+openRoom*(.53*head-.37*corner-.16);
if(uTrace>1.5 && openRoom>.01){
vec2 size=vec2(1.-2.*frame,span);
vec2 uv=(wFu-vec2(frame,sill))/size;
vec3 light=officeInterior(uv,slope/size,w2,max(.003,aw));
vec3 roomTone=mix(vec3(.087,.105,.126),vec3(.22,.19,.15),w1);
view=mix(view,light*roomTone,openRoom*.64);
view*=1.-openRoom*.39*S(.74,.95,y);
}
// Shops and small offices by day: every floor is one tenant, so its blinds share one cloth. What stands behind clear
// glass differs along the floor: mostly nothing, else chair backs, a monitor, a plant or a blind let down over one sash.
// Blinds hang exactly where the night picture has them. After dark this fades out. Shares and colours are estimated.
float sun=clear*(1.-uNight);
if(sun>.01&&(wA==0||wA==2||wA==5||wA==6||wA==7)){
float tenant=t45Sample(wCl.x,-71,wCl.z),item=t45Sample(wCl.x,wCl.y,wCl.z+601),free=(1.-shut)*sun;
vec2 mb=(abs(wqX)+abs(wqY))/max(wfw,vec2(1e-6)),pa=max(abs(wqX)+abs(wqY),vec2(.002));
bool small=(wA==2||wA==6)&&wCl.z<8;
float see=1.-.6*wFr;
// True angle in metres: the capped slope of the reveals would bend straight rows of lamps.
vec2 way=vec2(dot(wEye,wT),wEye.y)/max(.06,dot(wEye,rN));
// Two or three blinds side by side, with a slit between them.
float slit=abs(fract(wFu.x*4.)-.5)*mb.x*.25,cut=(1.-S(.006,.010+pa.x,slit))*min(1.,.02/pa.x)*step(.4,fract(tenant*5.7));
// roller blinds are plain cloth, the others keep their slats
float dye=fract(tenant*7.31),roll=step(.45,fract(tenant*13.7));
vec3 own=dye<.36?vec3(.62,.62,.59):dye<.62?vec3(.56,.50,.40):dye<.84?vec3(.36,.38,.39):vec3(.13,.18,.23);
view=mix(view,own*(1.-.26*slats*(1.-roll)-.45*pull)*(.80+.24*y)*(1.-.5*cut),shut*sun*.88*see);
if(tenant<.40){
// Lamps on the ceiling, seen from the street through clear glass: tubes, or small square panels on some floors.
float rise=max(-way.y,.02),d=(.95-wFu.y)*3.35/rise;
vec2 at=vec2((wU-way.x*d)*.55,d*.52+tenant*9.);
vec2 soft=vec2(pa.x+pa.y*abs(way.x)/rise,pa.y/rise)*vec2(.55,.52)+.012;
vec2 lamp=tenant<.14?vec2(.10,.09):vec2(.34,.06),box=clamp((lamp-abs(fract(at)-.5))/soft+.5,0.,1.)*min(vec2(1.),2.*lamp/soft);
float roof=(1.-S(5.,7.,d))*step(.02,-way.y)*free;
view=mix(view,vec3(.21,.215,.21)*(1.-.07*d),roof*.8*see);
wLight*=1.-.35*free;
wLight+=vec3(.30,.315,.32)*box.x*box.y*roof*see;
}
// Things stand along the wall in steps of 2.4 m, seen through whichever pane is in front: the position in metres is
// steady close up, a bay width taken from derivatives is not. It moves with the eye by the distance from the pane.
if(wCl.w==1&&free>.01){
vec2 at=vec2(wU,yd*3.35)-slope*.34;
float place=floor(at.x/2.4),what=t45Sample(wCl.x,int(place),wCl.z+777),vary=fract(what*977.3),fine=max(pa.x,pa.y),solid=0.;
vec2 q=vec2(at.x-(place+.5)*2.4-(vary-.5)*1.3,at.y);
vec3 thing=vec3(0.);
if(what<.20){
// The back of an office chair.
solid=clamp(.5-(length(max(abs(q)-vec2(.13,.18+.10*vary),0.))-.09)/fine,0.,1.);
thing=(what<.12?vec3(.075,.08,.088):vec3(.15,.165,.19))*(.8+.35*S(.0,.35,q.y));
}else if(what<.34){
// A monitor on a desk at the window.
float d=max(abs(q.x)-.27,abs(q.y-.29)-.165),leg=max(abs(q.x)-.035,q.y-.2);
solid=clamp(.5-min(d,leg)/fine,0.,1.);
thing=what<.28?vec3(.055,.058,.063):vec3(.28,.29,.295);
}else if(what<.42){
// A pot plant.
q.y=(q.y-.16-.16*vary)*.8;
float leaf=abs(sin(atan(q.y,q.x)*3.5+vary*9.)),len=length(q);
solid=clamp(.5-(len-(.20+.16*vary)*(.45+.55*sqrt(leaf)))/fine,0.,1.);
thing=mix(vec3(.045,.075,.035),vec3(.13,.19,.075),leaf*S(.02,.3,len))*(.8+.5*S(-.2,.3,q.y));
}else if(small&&wCl.z<6&&what>.94&&t45Sample(wCl.x,-71,-9)<.3){
// Now and then an older small building has a few cartons left at the window.
float x=q.x/.45+.5*step(.5,vary),col=floor(x),n=fract(vary*37.7+col*.383),lay=.26+.09*fract(n*5.);
float level=floor(at.y/lay),h=fract(n*17.3+level*.37),gap=(.40+.10*h-abs(x-col-.5))*.45,rung=fract(at.y/lay)*lay;
solid=clamp((lay*floor(1.+n*2.4)-at.y)/fine+.5,0.,1.)*clamp(gap/fine+.5,0.,1.)*step(-1.5,col)*step(col,.5);
thing=(h<.75?vec3(.33,.245,.16)*(.8+.4*h):vec3(.42,.42,.40))*(1.-.45*(1.-S(.004,.012+fine,min(rung,lay-rung))));
}
if(item>.42&&item<.55){
// One roller blind let down in front of one sash only.
float drop=(yd-span*mix(.15,.75,fract(item*61.7)))*3.35,lean=step(.485,item)*2.-1.;
float cloth=clamp(drop/fine+.5,0.,1.)*clamp(((wFu.x-.5)*lean*mb.x-.02)/fine+.5,0.,1.);
thing=mix(thing,own*(.72+.2*y)*(1.-.4*(1.-S(.012,.02+fine,drop))),cloth);
solid=max(solid,cloth);
}
solid*=free;
view=mix(view,thing,solid*.92*see);
wLight*=1.-.5*solid;
}
if(small&&item>.90){
// One sash pushed aside: no pane there, so no reflection either.
float gapW=.12+2.*(item-.90),gone=clamp((gapW-(wFu.x-frame))*mb.x/pa.x+.5,0.,1.)*S(-.01,.01,line)*sun;
view*=1.-.45*gone*(1.-shut);
wLight*=1.-.93*gone;
}else if(item>.78&&item<.86){
// a pane replaced later, with glass from another batch
vec3 batch=item<.82?vec3(1.06,.98,.88):vec3(.80,.97,.95);
view*=mix(vec3(1.),batch,free);
wLight*=mix(vec3(1.),batch,free);
}
}
if(clear>.01&&wCl.w==1&&wCl.z==0&&(wA==0||wA==2||wA==5||wA==6||wA==7)){
// Offices at street level keep the looks of passers-by out, day and night: frosted film to eye height that ends in
// stripes, film over the whole pane, or blinds let down to the sill. One in six stays clear. Shares, sizes and colours are estimates.
float keep=t45Sample(wCl.x,-71,31),h=yd*3.35,fine=max(.002,abs(wqX.y)+abs(wqY.y)),film=0.,day=1.+.35*uNight;
if(keep<.55){
float top=keep<.36?1.85:9.,bar=(.5-abs(fract(h/.07)-.5))*.07;
film=clamp((top-h)/fine+.5,0.,1.)*mix(1.,mix(.6,clamp((bar-.014)/fine+.5,0.,1.),1.-S(.012,.03,fine)),step(top-.28,h))*.86;
view=mix(view,vec3(.40,.43,.425)*(.74+.2*wFu.y+.06*sin(wU*.9+keep*9.))*day,film*clear);
}else if(keep<.84){
film=(1.-shut)*.9;
view=mix(view,mix(vec3(.62,.62,.59),vec3(.40,.41,.41),step(.7,keep))*(.80+.2*wFu.y)*(1.-(1.-S(.015,.05,fine))*.34*(1.-S(0.,.35,fract(h/.05))))*day,film*clear);
}
// Film scatters what a bare pane would mirror.
wLight*=1.-mix(.62,.95,uNight)*film*clear;
}
// After dark, lit windows across the street stand in the panes as pale patches, not as bright as lamps.
wLight/=1.+uNight*clear*40.*max(0.,max(wLight.r,max(wLight.g,wLight.b))-.012);
// Glass sits behind the projecting head. Occlusion falls off into
// the reveal and is independent of the street reflection.
float hood=(1.-S(.008,.095+aw,lintel-wFu.y))*resolved;
float sideShade=S(.34,.49,abs(wFu.x-.5))*resolved;
float occlusion=(.57*hood+.25*sideShade)*(1.-.74*uNight);
view*=1.-occlusion;
wLight*=(1.-.65*shut*clear)*(1.-occlusion);
wLight*=mix(.70,1.18,w2);
view=mix(view,vec3(.026,.032,.037),max(bar,seal*.8)*clear);
view+=vec3(.12,.128,.125)*light*transom*clear;
wLight*=1.-.63*max(bar,seal)*clear;
wLight*=1.-.6*opening*clear;
// The sides of the opening are the wall itself, in the shades of the drawn reveals (facade-relief.js), so
// that windows do not change from black outlines to pale stone where the drawn parts take over.
view=mix(view,wlC*face,jamb*resolved);
float joined=0.;
#ifndef FACADE_RELIEF
// The joinery of facade-relief.js in short: frame and sash in metres, with the same finish and the insect
// screen on the same side, so a window keeps its look where the drawn parts take over. Thin bars melt into their mean.
{
vec2 mp=abs(wqX)+abs(wqY),mb=mp/max(wfw,vec2(1e-6)),q=margin*mb,pa=max(mp,vec2(.001));
bool sashes=wA!=0&&wA!=5&&wA!=7;
float pick=t45Sample(wCl.x,-53,-59);
vec3 tone=(!sashes?pick>.3:wA==2||wA==6?pick>.6:pick>.9)?vec3(.05,.053,.058)
:sashes&&(wA==2||wA==6?pick<.25:pick<.5)?vec3(.7,.69,.66)
:sashes&&wA!=2&&wA!=6&&pick>=.68?vec3(.105,.068,.045):vec3(.36,.37,.38);
vec2 edge=clamp((vec2(sashes?.094:.045)-q)/pa+.5,0.,1.)*clamp(q/pa+.5,0.,1.)*min(vec2(1.),.13/pa);
float at=wA==3?.13:wA==5?.1667:0.,off=(abs(inset.x-.5)-at)*mb.x,d=abs(off);
float post=clamp((.028-d)/pa.x+.5,0.,1.)*min(1.,.056/pa.x);
if(wA==1)post=max(post,clamp((.026-abs(inset.y-.64)*mb.y)/pa.y+.5,0.,1.)*min(1.,.052/pa.y));
float solid=1.-(1.-edge.x)*(1.-edge.y)*(1.-post);
float open=clamp(min(q.x/pa.x,q.y/pa.y)+.5,0.,1.);
solid*=open;
if(sashes){
float run=wqX.x*dFdx(vMapUv.x)+wqY.x*dFdy(vMapUv.x),x=run<0.?1.-inset.x:inset.x;
float behind=clamp((.5-at-x)*mb.x/pa.x+.5,0.,1.)*open;
// the front sash shades the pane behind it
view*=1.-.45*behind*(1.-S(.02,.12,(.5-at-x)*mb.x))*clear;
float net=w2<.78?behind*clear:0.;
view=mix(view,vec3(.075,.08,.085),.45*net);
wLight*=1.-.6*net;
// groove between the outer frame and the sash
float groove=1.-S(.004,.006+pa.x,abs(min(q.x,q.y)-.042));
tone*=1.-.55*groove*min(1.,.012/pa.x);
tone*=mix(1.,.72,behind*(1.-edge.x)*(1.-edge.y)*S(0.,.02,-off));
}
view=mix(view,tone*(1.-.4*hood),solid);
wRg=mix(wRg,.5,solid);
joined=solid;
wLight*=1.-solid;
}
#endif
wTrim=max(max(reveal,joined),max(bar,seal*.77)*clear);
wLight*=1.-reveal;
wWm*=1.-.985*wTrim;
}
diffuseColor.rgb=view;
}else{
if(isR<.5&&clear>.001){
float fx=max(wfw.x,.003),fy=max(wfw.y,.003);
float col=edgeX-frame;
float vert=S(-.05,.0,yd)*(1.-S(span,span+.045,yd));
float post=1.-S(.001,.04+fx,abs(col));
float line=1.-S(.001,.024+fy,min(abs(yd),abs(wFu.y-lintel)));
float within=S(-.025,.012,col);
// One profile per real opening. Below the edge the exposed metal
// folds down, with a narrower highlight and a shaded underside.
float apron=S(-.033-fx,-.019+fx,col);
float ym=-yd;
float lip=apron*(1.-S(.035,.088+fy,ym))*S(.016,.038,ym);
float cap=apron*(1.-S(.006,.012+.5*fy,abs(ym-.012)))*min(1.,.016/fy);
// The two ends of one sill drain unequally. A narrow core runs inside a wider damp stain.
// Keep the falloff inside the storey so it cannot wrap onto the lintel below.
float flow=wFu.x<.5?w2:w1;
float spread=abs(col+.009);
float cornerRun=1.-S(.004,.024+fx,spread);
float halo=1.-S(.013,.054+.043*flow+fx,spread);
float wetEdge=S(.012,.045,ym)*(1.-S(.045+.12*flow,.22+.53*flow,ym));
sillProfile=vec3(cap,lip,(.46*cornerRun+.54*halo)*wetEdge)*clear;
wTrim=max(wTrim,cap*clear);
float pocket=max(post*vert,line*within);
float middle=within*step(0.,yd)*step(wFu.y,lintel);
wTrim=max(wTrim,max(middle*.3,pocket*.5)*clear);
float relief=1.-.37*pocket;
wlC=mix(wlC,wlC*relief,clear);
wlC=mix(wlC,vec3(.054,.065,.074),middle*clear*.3);
if(wA==6||wA==5||wA==1){
float seam=1.-S(.004,.018+fy,abs(wFu.y-.055));
float lit=1.-S(.006,.022+fx,abs(col+.051));
wlC*=1.+((wA==6?.21:0.)*lit-.33*seam)*clear;
}
}
diffuseColor.rgb=wlC;
}{float fF=S(.14,.46,max(wfw.x,wfw.y));wLod=fF;
/* eveningSill */
if(uNight>.5&&wWm<.5&&isR<.5&&wLod<1.){
  float lip=1.-S(.006,.126,abs(yd+.012));
  float edge=S(-.071,.093,edgeX-frame);
  wRim=(1.-wLod)*(.044+.046*w2)*lip*edge;
}
/* /eveningSill */
if(fF>.001)diffuseColor.rgb=mix(diffuseColor.rgb,mix(wlC,mix(gBs,skT*.42,.3)*(1.-uNight*.42),.42),fF);\
}\
}\
else{\
diffuseColor.rgb*=(.95+.1*pxH(wB+3.1))*(.96+.08*pxH(floor(vec2(wU,vR01W.y)*6.)));
/* roof edge */
#ifdef FACADE_RELIEF
// Heads and sills of brick windows: one piece of cast stone, no tile or brick pattern. So are all parts that are not brick.
if(abs(vColor.r-.27)+abs(vColor.b-.215)<.004||(vColor.r-vColor.b)<.125*(vColor.r+vColor.g+vColor.b))poured=1.;
#endif
if(vR01D>9000.){
vec3 eB=vColor.rgb,eC=eB;
float eS=eB.r+eB.g+eB.b,eH=(eB.r-eB.b)/max(eS,1e-4);
wA=eH<-.055?0:eH<.018?5:eH<.048?3:eH<.088?1:eH<.125?2:4;
if(eS<(wA==0?1.07:1.25))diffuseColor.rgb*=wA==0?.42:1.;
else if(wA!=4){
float eA=.5;
// The reveals of the drawn windows already carry the finished colour.
#ifndef FACADE_RELIEF
if(wA==3)eC*=vec3(.96,.95,.92);
else{
vec4 eF=wA==0?claddingOf(eB):finishOf(eB);
eC=eF.rgb;
eA=eF.a;
}
#endif
diffuseColor.rgb=eC*(.94+.08*pxH(vec2(floor(wU*1.4),wB.x)));
wRg=wA==3||eA>1.5?.84:mix(.74,.42,min(eA,1.));
wMt=eA>1.5?0.:.24*step(.9,eA);
// The same slabs, tiles or sheets as on the wall below. Reveals, sills and copings are single pieces.
#ifdef FACADE_RELIEF
poured=1.;
#else
if(wA!=3&&wA!=0){
wKind=eA;
wBk=eC;
if(eA<.3&&uR01Fac>.5)wQt=1.;
}
#endif
}
}
/* /roof edge */
vec3 pC=vColor.rgb;\
if(vR01D<5000.){\
int rA;\
vec3 rC=r12Rg(pC,wCl.x,vR01W.y-vR01D,rA);\
if(rA>0){\
diffuseColor.rgb*=rC/max(pC,vec3(.02));\
pC=rA==1?vec3(.5):rC;\
}\
}\
if(uR01Fac>.5&&(pC.r-pC.b)/max(pC.r+pC.g+pC.b,1e-4)>=.125&&!(vR01D>5500.&&vR01D<7500.)){\
wBk=brickTone(pC);\
diffuseColor.rgb*=wBk/max(pC,vec3(.02));\
diffuseColor.rgb=r02Brk(diffuseColor.rgb,wqM,wqX,wqY);\
wQb=1.;\
}\
else if(uR01Fac>.5)diffuseColor.rgb*=r02Pl(wqM,wqX,wqY);
/* workshop front */
// The street side of a workshop comes in three flat colours: the bays, the band above them and the posts between.
// Read the bays as roller shutters (about two walls in three) or cement render. Which one, its paint and its rust
// are estimated. They follow the plane of the wall, so the posts and the band agree with their bays.
/* painted ends */
// Balcony fronts carry the storey in uv.y with .1 behind it, the piers between flats .2, the end wall its number of storeys in uv.x.
int aS=-1;
#ifndef FACADE_RELIEF
aS=abs(rN.y)<.3&&(vR01D<5000.||vR01D>9000.)?aptScheme(vColor.rgb):-1;
#endif
if(aS>=0){
float part=fract(vMapUv.y),light=(vColor.r+vColor.g+vColor.b)/2.31;
vec3 c=aptInk(aS,0);
if(vR01D>9000.)c=aptInk(aS,aS-aS/3*3==1?1:2);
else if(vMapUv.x>.0805&&vMapUv.x<.2&&wfw.x<1e-5&&wfw.y>1e-6){
float n=floor((vMapUv.x-.08)*1000.+.004);
c=aptGable(aS,clamp((vMapUv.x-.08-n*.001)*25000.,0.,1.),float(wCl.z)+wFu.y,n,vec2(max(length(vec2(wqX.x,wqY.x))*.09,.002),max(wfw.y,.004)));
}else if(abs(vR01D-2.)<.01&&wfw.y<1e-5){
if(abs(part-.1)<.01&&wfw.x>1e-6)c=aptBay(aS,int(floor(vMapUv.x)),int(vMapUv.y));
else if(abs(part-.2)<.01)c=aptInk(aS,vMapUv.y>1.&&aS-aS/3*3==0?2:0);
}
diffuseColor.rgb=c*light*(.97+.05*pxH(floor(vec2(wU,vR01W.y)*2.)));
painted=1.;
}
// Rendered side walls of villas (RENDER in house-types.js) are smooth plaster, not cast concrete.
else{
float rH=(vColor.r-vColor.b)/max(vColor.r+vColor.g+vColor.b,1e-4);
if(rH>.0676&&rH<.0737&&vR01D<5000.)painted=1.;
}
/* /painted ends */
vec3 fc=vColor.rgb;
float bay=1.-step(.004,abs(fc.r-.2)+abs(fc.b-.22)),band=1.-step(.004,abs(fc.r-.5)+abs(fc.g-.5)+abs(fc.b-.48)),post=1.-step(.004,abs(fc.r-.03)+abs(fc.b-.03));
bool front=vR01D>9000.&&abs(rN.y)<.1&&bay+band+post>.5,blank=vR01D<5000.&&wfw.x<1e-5&&wfw.y>1e-5&&!(wQb>.5);
if(front||blank){
vec2 at=vec2(wU,vR01W.y),fw=vec2(length(vec2(wqX.x,wqY.x)),length(vec2(wqX.y,wqY.y)));
float px=max(max(fw.x,fw.y),1e-4),plane=dot(vR01L.xz,rN.xz),k=trN(vec2(plane*.37,3.));
if(front&&k>.4){
float t=trN(vec2(plane*.29+9.,1.)),g=trN(at*vec2(.7,.45)+k*31.),r=trN(at*vec2(8.3,1.7)+5.)*.6+trN(at*vec2(23.,7.))*.4;
vec3 paint=mix(vec3(.36,.365,.355),vec3(.43,.405,.33),S(.36,.38,t));
paint=mix(mix(paint,vec3(.17,.235,.205),S(.52,.54,t)),vec3(.185,.222,.255),S(.66,.68,t));
float worn=S(.56,.80,g*.5+r*.5);
if(bay>.5){
// Slats 75 mm high: a rounded face, a dark lap under each. They melt into their mean before they alias.
float s=fract(at.y/.075),a=fw.y/.075,near=1.-S(.30,.75,a);
float lap=1.-S(.10,.16+a,min(s,1.-s));
slatN=(s-.5)*.9*near*(1.-lap);
paint*=mix(.86,(.82+.30*s)*(1.-.52*lap),near);
worn=clamp(worn*(.55+.45*lap)+.45*lap*near*S(.4,.7,g*.6+r*.4),0.,1.);
wRg=mix(.48,.86,worn);
wMt=.30*(1.-worn);
}else{
float seam=abs(fract(at.x/2.4+k*5.)-.5)*2.4,w=.004+px*.6;
paint=mix(paint,vec3(.40,.40,.38),.35)*(post>.5?.62:1.04)*(1.-band*.4*S(1.2-w*1.5,1.2-w*.5,seam)*min(1.,.012/px));
wRg=.6;
wMt=.2;
}
diffuseColor.rgb=mix(paint*(.88+.24*g),vec3(.105,.058,.034)*(.7+.6*r),worn*(bay>.5?.55:.28));
wTrim=1.;
}else{
if(front){
diffuseColor.rgb*=(bay>.5?vec3(.255,.253,.242):band>.5?vec3(.37,.36,.34):vec3(.17,.167,.16))/max(fc,vec3(.02));
}
poured=1.;
// Bright gables are mostly repainted apartment blocks: keep them cleaner.
diffuseColor.rgb*=mix(vec3(1.),cementWear(at,px,k),front?1.:1.-max(.6*S(.55,.68,fc.b),.8*painted));
if(blank)diffuseColor.rgb*=1.-vec3(.24,.26,.30)*(1.-S(.05,.25+.7*trN(vec2(at.x*2.3,7.)),vR01D));
}
}
/* /workshop front */
/* parking bay */
// The open ground floor of a villa: the worker draws one sheet and gives the height of the ground along it in uv.x.
// Look through the sheet into a bay 4.6 m deep: concrete floor with stall lines and wheel stops, a rendered back wall
// with the lit entrance door, letter boxes and meters, columns with yellow and black corner guards, a slatted ceiling
// with a pipe and slim LED tubes, a car in about every other stall. Daylight comes in from the street side only:
// wBn and wBh hand the surface found here to the normal stage, which keeps the sun off whatever the storey above shades.
// Layout, cars and colours are estimated (추정); nothing here is measured.
if(wfw.y<1e-4&&abs(vR01D-2.)<.01&&abs(vMapUv.y-.06)<1e-3&&abs(vMapUv.x-.06)>1e-4&&abs(vColor.r-vColor.g)<.003&&abs(vColor.b/max(vColor.r,1e-3)-1.053)<.02){
// The window branch above did not run for this sheet, so the view ray is made here.
wEye=normalize(cameraPosition-vR01W);
vec3 dr=vec3(-dot(wEye,wT),-wEye.y,max(dot(wEye,rN),.02)),po=vec3(wU,clamp(vR01W.y-vMapUv.x-.16,.0,2.55),0.);
// The floor follows the street: lean the whole bay with it, so lines, stops and cars stand on the slope.
float du=abs(wqX.x)>abs(wqY.x)?wqX.x:wqY.x,rise=abs(wqX.x)>abs(wqY.x)?dFdx(vMapUv.x):dFdy(vMapUv.x);
if(abs(du)>1e-6)dr.y-=clamp(rise/du,-.35,.35)*dr.x;
float far=4.6/dr.z,fl=dr.y>0.?(2.56-po.y)/dr.y:-po.y/min(dr.y,-1e-4),th=min(far,fl);
vec3 hp=po+dr*th,nn=vec3(0.,0.,-1.),c;
float px=max(length(vec2(wqX.x,wqY.x)),1e-4)*(1.+hp.z*.12),pl=dot(vR01L.xz,rN.xz),em=0.,glow=0.;
float kin=fract(sin(floor(pl*.7)*7.1)*913.7),way=floor(kin*4.),wall=fract(kin*37.);
float cell=floor(hp.x/2.5),lx=hp.x-(cell+.5)*2.5,turn=mod(cell-way,4.);
if(far<fl){
float n=trN(hp.xy*vec2(1.3,.8)+pl);
c=(wall<.45?vec3(.52,.51,.48):wall<.8?vec3(.40,.385,.35):vec3(.30,.31,.32))*(.80+.28*n);
c*=1.-.30*(1.-S(1.02-px,1.02+px,hp.y));
c*=.55+.45*S(.0,.35,hp.y+.12*n);
// Conduit under the ceiling and a drain pipe.
c*=1.-.45*(1.-S(.03,.03+px,abs(hp.y-2.28)));
c=mix(c,vec3(.46,.46,.44)*(1.-.5*S(.02,.055,abs(lx+1.02))),(1.-S(.055,.055+px,abs(lx+1.02)))*step(.5,turn));
if(turn<.5){
// The way in: stone surround, aluminium door with a pane, letter boxes beside it.
float ax=abs(lx+.25);
c=mix(c,vec3(.20,.195,.185)*(.9+.2*n),(1.-S(.80-px,.80+px,ax))*(1.-S(2.38-px,2.38+px,hp.y)));
if(ax<.52&&hp.y<2.1){
float rim=min(min(.52-ax,2.1-hp.y),min(ax+.03,hp.y));
float pane=S(.05-px,.05+px,rim);
c=mix(vec3(.34,.35,.36),vec3(.10,.095,.08)*(.7+.5*S(.3,1.9,hp.y)),pane);
c=mix(c,vec3(.55),(1.-S(.02,.02+px,abs(ax-.12)))*(1.-S(.45-px,.45+px,abs(hp.y-1.1))));
glow=pane*(.35+.65*S(.1,1.9,hp.y));
}
vec2 lb=vec2(lx-.86,hp.y-1.35),lg=abs(fract(lb/vec2(.24,.15))-.5)*vec2(.24,.15);
if(abs(lb.x)<.24&&abs(lb.y)<.30)c=mix(vec3(.10),vec3(.50,.51,.52),S(-px,px+.004,min(.112-lg.x,.066-lg.y))*(1.-.6*step(lg.y,.012)*step(lg.x,.07)));
em=(1.-S(.17,.17+px,length(vec2(lx+.25,(hp.y-2.27)*2.))))*.8;
c=mix(c,vec3(.75,.74,.70),em);
}else if(turn<1.5){
// Row of meters in grey cases.
vec2 mb=vec2(lx+.1,hp.y-1.55),mg=vec2(abs(fract(mb.x/.36)-.5)*.36,abs(mb.y));
if(abs(mb.x)<.72)c=mix(c,mix(vec3(.44,.45,.44),vec3(.06,.07,.07),(1.-S(.075-px,.075+px,length(vec2(mg.x,mb.y-.05))))),S(-px,px,min(.135-mg.x,.20-mg.y)));
}
}else if(dr.y>0.){
nn=vec3(0.,-1.,0.);
c=vec3(.50,.50,.47)*(1.-.45*(1.-S(.012,.012+px*1.5,abs(fract(hp.z/.3)-.5)*.3))*min(1.,.03/px));
c=mix(c,vec3(.36,.36,.35)*(1.15-6.*abs(hp.z-3.1)),(1.-S(.06,.06+px,abs(hp.z-3.1))));
em=(1.-S(.62-px,.62+px,abs(hp.x-(floor(hp.x/5.)+.5)*5.)))*(1.-S(.045,.045+px,abs(hp.z-1.9)));
c=mix(c,vec3(.80),em);
}else{
nn=vec3(0.,1.,0.);
float gr=trN(hp.xz*.9+pl);
// Where the pavement lies lower, the edge of the slab shows.
bool lip=vR01W.y-vMapUv.x<.155;
c=vec3(.27,.265,.25)*(.72+.5*gr);
c=mix(c,vec3(.58,.58,.55)*(.75+.3*gr),(1.-S(.055,.055+px*1.5,1.25-abs(lx)))*(lip?0.:.85)*min(1.,.05/px));
if(lip)nn=vec3(0.,0.,-1.);
c*=1.-.45*S(.55,.8,trN(hp.xz*vec2(1.7,1.3)+9.));
c*=.6+.4*(1.-S(4.0,4.6,hp.z));
}
// Wheel stops: two rubber blocks a stall, 11 cm high.
vec3 qp=po+dr*(3.86/dr.z);
float qc=floor(qp.x/2.5);
bool stop=qp.y>0.&&qp.y<.11;
if(!stop&&nn.y>.5&&hp.z>3.86&&hp.z<4.02){stop=true;qp=hp;}
if(stop&&mod(qc-way,4.)>.5&&abs(abs(qp.x-(qc+.5)*2.5)-.55)<.27&&3.86/dr.z<th+.3){
th=qp.z/dr.z;hp=qp;em=glow=0.;
c=mix(vec3(.03),vec3(.60,.42,.04),step(.5,fract(qp.x*5.)));
}
// Column on every second stall line, near the back, with foam guards that wrap its corners down to the floor.
vec3 ci=1./(abs(dr)+1e-4)*sign(dr+1e-6),cl=po-vec3(floor((po.x+dr.x/dr.z*3.4)/5.+.5)*5.,0.,3.6);
if(nn.y>.5&&hp.z>3.)c*=.55+.45*S(.2,.55,max(abs(hp.x-floor(hp.x/5.+.5)*5.),abs(hp.z-3.6)));
vec2 ca=(vec2(-.22)-cl.xz)*ci.xz,cb=(vec2(.22)-cl.xz)*ci.xz,cn=min(ca,cb),cx=max(ca,cb);
float ct=max(cn.x,cn.y);
if(ct>0.&&ct<min(cx.x,cx.y)&&ct<th){
th=ct;hp=po+dr*ct;em=glow=0.;
vec3 g=cl+dr*ct;
bool face=cn.y>cn.x;
nn=face?vec3(0.,0.,-1.):vec3(-sign(dr.x),0.,0.);
c=vec3(.50,.49,.46)*(.85+.2*trN(hp.xy*vec2(3.,1.1)));
float side=.22-abs(face?g.x:g.z);
c=mix(c,mix(vec3(.02),vec3(.72,.47,.02),S(.5-px*3.,.5+px*3.,abs(fract((hp.y+side)*2.6)-.5)*2.)),(1.-S(.095,.095+px,side))*(1.-S(1.2,1.2+px,hp.y)));
}
// Cars: sedan, tall SUV, light hatchback or small van, each a body and a cabin cut from planes in the frame of the car
// (z runs from its front bumper to the back). The nearest hit is kept and painted once. Proportions are estimates (추정).
float id=floor(po.x/2.5+dr.x/dr.z*.55/2.5),part=-1.,ce=1.,cq=0.;
vec4 A=vec4(0.),B=A,cA=A,cB=A;
vec3 cg=vec3(0.),cr=cg,cm=cg;
for(int q=0;q<2;q++){
float stall=id+(q==0?0.:sign(dr.x+1e-5)),h=fract(sin(stall*41.3+floor(pl*.7)*17.7)*4375.85);
if(h>.55||mod(stall-way,4.)<.5)continue;
float kind=fract(h*83.7);
// Half width, height, length, nose height; cowl height, cowl depth, roof from, roof to.
if(kind<.36){A=vec4(.90,1.46,4.15,.76);B=vec4(.95,1.10,1.95,2.95);}
else if(kind<.68){A=vec4(.92,1.67,4.10,.94);B=vec4(1.08,1.02,1.72,3.62);}
else if(kind<.88){A=vec4(.80,1.52,3.60,.82);B=vec4(.98,.72,1.42,3.12);}
else{A=vec4(.90,1.90,4.10,.98);B=vec4(1.12,.55,1.20,3.80);}
float e=fract(h*131.)<.66?1.:-1.,off=.30+.25*fract(h*19.);
vec3 co=vec3(po.x-(stall+.5)*2.5-(h-.27)*.4,po.y,e>0.?-off:A.z+off),cd=vec3(dr.xy,dr.z*e),fg=co+cd*th;
if(hp.y<.02)c*=1.-.93*(1.-S(A.x-.22,A.x+.20,abs(fg.x)))*(1.-S(A.z*.5-.25,A.z*.5+.22,abs(fg.z-A.z*.5)));
vec3 iv=1./(cd+vec3(1e-5)),a=(vec3(-A.x-.2,0.,0.)-co)*iv,b=(vec3(A.x+.2,A.y,A.z)-co)*iv,n=min(a,b),x=max(a,b);
if(max(max(n.x,n.y),n.z)>min(min(x.x,x.y),min(x.z,th)))continue;
float t0=0.,t1=99.,hit=-1.,rear=kind<.36?3.62:A.z-.06;
vec3 m;
for(int u=0;u<2;u++){
t0=0.;t1=99.;
for(int j=0;j<3-u;j++){
int k=u*3+j;
vec4 X=vec4(0.),Y=X,Z=X,D=X;
if(k==0){Y=vec4(0.,B.y-.1,1.,0.);Z=vec4(-1.,A.w-B.x,0.,1.);D=vec4(0.,Y.y*A.w+Z.y*.1,B.x+.02,A.z);}
else if(k==1){X=vec4(0.,0.,1.,-1.);Y=vec4(.62,-1.,.10,.10);Z=vec4(-.78*e,0.,0.,0.);D=vec4(.62*(e>0.?A.w-.03:B.x)-.78*(e>0.?.05:.05-A.z),-.15,A.x+.06,A.x+.06);}
else if(k==2){X=vec4(.42,-.42,0.,0.);Y=vec4(0.,0.,-.5,1.);Z=vec4(-.9*e,-.9*e,-.86*e,0.);D=vec4(.42*A.x-.9*(e>0.?.13:.13-A.z),0.,-.12-.86*(e>0.?.02:.02-A.z),9.);D.y=D.x;}
else if(k==3){Y=vec4(B.z-B.y,1.,rear-B.w,B.z-B.y+.55);Z=vec4(B.x-A.y,0.,A.y-B.x,B.x-A.y);D=vec4(Y.x*B.x+Z.x*B.y,A.y,Y.z*B.x+Z.z*rear,Y.w*(A.y-.015)+Z.w*B.z);}
else{X=vec4(1.,-1.,0.,0.);Y=vec4(.36,.36,-1.,1.);D=vec4(A.x-.04+.36*B.x,0.,-B.x,9.);D.y=D.x;}
vec4 dn=X*cd.x+Y*cd.y+Z*cd.z+vec4(1e-6),tt=(D-X*co.x-Y*co.y-Z*co.z)/dn,go=step(vec4(0.),dn),en=mix(tt,vec4(-9.),go),ex=mix(vec4(99.),tt,go);
float t=max(max(en.x,en.y),max(en.z,en.w));
if(t>t0){t0=t;vec4 w=step(vec4(t),en);m=vec3(dot(X,w),dot(Y,w),dot(Z,w));}
t1=min(min(t1,th),min(min(ex.x,ex.y),min(ex.z,ex.w)));
if(t0>=t1)break;
}
if(t0>0.&&t0<t1){th=t0;hit=float(u);cm=normalize(m);}
}
// Door mirrors, then the tyres below the sill: treads seen from the end, side walls from beside.
float s=-sign(cd.x),tm=(B.y+.34-co.z)*iv.z;
vec3 g=co+cd*tm;
if(tm>0.&&tm<th&&abs(abs(g.x)-A.x-.02)<.10&&abs(g.y-B.x-.08)<.06){th=tm;hit=2.;cm=vec3(0.,0.,-e);}
tm=((e>0.?.46:A.z-.40)-co.z)*iv.z;
g=co+cd*tm;
if(tm>0.&&tm<th&&abs(abs(g.x)-A.x+.14)<.10&&g.y<.26&&g.y>0.){th=tm;hit=3.;cm=vec3(0.,0.,-e);}
tm=(s*(A.x-.03)-co.x)*iv.x;
g=co+cd*tm;
if(tm>0.&&tm<th&&length(vec2(abs(g.z-A.z*.5)-A.z*.5+.76,g.y-.32))<.32){th=tm;hit=3.;cm=vec3(s,0.,0.);}
if(hit<0.)continue;
part=hit;cA=A;cB=B;ce=e;cq=h;cg=co+cd*th;cr=cd;
}
if(part>-.5){
A=cA;B=cB;hp=po+dr*th;em=glow=0.;
float tone=fract(cq*57.3),ax=abs(cg.x),sx=sign(cg.x),y=cg.y,ends=max(cm.z*-ce,0.),beside=S(.6,.8,abs(cm.x));
bool nose=ce>0.;
vec3 body=tone<.36?vec3(.70,.70,.68):tone<.60?vec3(.020,.021,.024):tone<.76?vec3(.13,.135,.14):tone<.90?vec3(.37,.38,.39):tone<.94?vec3(.03,.05,.11):tone<.97?vec3(.17,.028,.025):vec3(.27,.25,.21);
vec2 wh=vec2(abs(cg.z-A.z*.5)-A.z*.5+.76,y-.32);
float wheel=length(wh),wide=part>.5&&part<1.5?A.x-.04-.36*(y-B.x):A.x;
// Bend the normal toward the neighbouring face, so that edges read as pressed sheet and not as cut blocks.
vec3 bn=cm;
if(part<1.5){
bn.x+=sx*(1.-beside)*.85*(1.-S(.0,.34,wide-ax));
bn.y+=part<.5?beside*mix(-.30,.55,S(.30,B.x,y)-.35*(1.-S(.0,.02,abs(y-B.x+.26))))+ends*(.45*(1.-S(.0,.22,A.w-y))-.25*(1.-S(.2,.45,y))):.5*(1.-S(.0,.16,A.y-y))*(1.-step(.95,cm.y));
bn=normalize(bn);
}
c=body;
float glass=0.;
if(part>2.5){
c=mix(vec3(.016),vec3(.33,.34,.35)*(.45+.55*S(-.2,.5,cos(atan(wh.y,wh.x)*5.))),beside*(1.-S(.21-px,.21+px,wheel)));
}else if(part>.5){
if(part>1.5)c=mix(vec3(.02),body*.7,S(.045-px,.045+px,y-B.x));
else if(cm.y<.93){
// Glass between the pillars, with a black frit edge below; a middle pillar and a frame along the doors.
float edge=min(wide-ax-.055,min(A.y-.075-y,y-B.x-.045));
if(beside>.5){float post=abs(cg.z-(B.z+B.w)*.5+.05);edge=min(min(A.y-.10-y,y-B.x-.045),min(post-.04,min(cg.z-B.y-(y-B.x)*(B.z-B.y)/(A.y-B.x)-.10,(A.z-.35-cg.z)-(y-B.x)*.8)));}
glass=S(-px,px,edge);
c=mix(c,vec3(.012,.014,.016),glass);
}
}else{
// Black sill and bumper foot.
float foot=1.-S(.27-px,.27+px,y);
if(beside>.5){
float seam=min(abs(cg.z-B.y-.28),min(abs(cg.z-(B.z+B.w)*.5+.05),abs(cg.z-A.z+.98)));
c*=1.-.75*(1.-S(.008,.008+px,seam))*min(1.,.012/px)*step(.33,y)*step(.40,wheel);
// Arch, tyre and rim.
c=mix(mix(c,vec3(.02),foot),vec3(.010),1.-S(.375-px,.375+px,wheel));
c=mix(c,vec3(.035),1.-S(.32-px,.32+px,wheel));
c=mix(c,vec3(.36,.37,.38)*(.35+.65*S(-.2,.5,cos(atan(wh.y,wh.x)*5.))),1.-S(.215-px,.215+px,wheel));
}else if(cm.y<.93){
float ly=nose?A.w-.17:B.x-.22,lens=min(min(ax-A.x+(nose?.36:.34),A.x-.03-ax),(nose?.055:.075)-abs(y-ly-(nose?.10*(ax-A.x+.2):0.)));
c=mix(c,vec3(.02),foot);
if(nose){
// Bonnet gap, grille with slats, lower intake.
c*=1.-.6*(1.-S(.007,.007+px,abs(y-A.w+.05)))*min(1.,.012/px);
float gy=fract(cq*29.)<.4?ly-.045:mix(.47,.40,step(.9,A.w)),grille=min(.40-.25*abs(y-ly)-ax,min(ly+.05-y,y-gy));
c=mix(c,vec3(.018)+vec3(.05)*(1.-S(.1,.3,abs(fract(y*18.)-.5)))*min(1.,.02/px),S(-px,px,grille));
c=mix(c,vec3(.015),S(-px,px,min(A.x-.24-ax,.035-abs(y-.335))));
c=mix(c,mix(vec3(.05,.055,.06),vec3(.80,.83,.86),S(.010,.026+px,lens)*(.22+.78*(1.-S(.03,.05+px,abs(abs(ax-A.x+.19)-.07))))),S(-px,px,lens));
}else{
c*=1.-.6*(1.-S(.007,.007+px,abs(y-.58)))*min(1.,.012/px);
c=mix(c,mix(vec3(.30,.012,.010),vec3(.42,.30,.26),1.-S(.0,.012,abs(y-ly+.02))),S(-px,px,lens));
}
// White plate in a dark frame, blue strip left out: 52 by 11 cm.
float plate=min(.26-ax,.055-abs(y-(nose?.44:.50)));
c=mix(c,mix(vec3(.03),vec3(.74,.75,.74)*(1.-.75*step(abs(y-(nose?.44:.50)),.028)*step(ax,.21)*step(.45,fract(cg.x*11.))*min(1.,.02/px)),S(.0,.006+px,plate)),S(-.012-px,-.012+px,plate));
}
}
// Lacquer and glass mirror what lies that way: the bright street, or the dark ceiling and the wall behind.
vec3 vd=normalize(cr),rr=reflect(vd,bn);
float outward=S(-.05,.25,-rr.z*ce),high=hp.y+rr.y*(hp.z+.8)/max(-rr.z*ce,.05),fres=1.-min(1.,abs(dot(vd,bn)));
vec3 env=mix(vec3(.05),mix(mix(vec3(.30,.29,.27),vec3(.62,.72,.84),S(.2,2.3,high)),vec3(.07),S(2.4,3.0,high)),outward);
c+=env*(part>2.5?0.:mix(.05,.10,glass)+.55*fres*fres*fres*fres);
c+=glass*vec3(.035,.046,.058)*(1.-S(B.x,A.y,y));
nn=normalize(vec3(bn.xy,bn.z*ce));
}
// Daylight is what each surface sees of the opening: walls that face the street get most, floor and ceiling fade fast.
float zz=hp.z+.8,open=1.25/sqrt(zz*zz+1.6);
float sky=.30+.70*min(1.,max(-nn.z,0.)*open+abs(nn.x)*.55*open+abs(nn.y)*(nn.y>0.?1.:.62)*(1.-zz/sqrt(zz*zz+6.)));
// After dark the ceiling tubes burn in about half of the bays, the lamp over the door in all.
vec3 tube=hp-vec3((floor(hp.x/5.)+.5)*5.,2.5,1.9),door=vec3(mod(hp.x-(way+.4)*2.5+5.,10.)-5.,hp.yz-vec2(2.1,4.2));
tube.x=max(abs(tube.x)-.6,0.);
float on=step(.5,fract(kin*11.));
// The bright street throws light back in: strongest on the first two metres of floor and on what faces out.
diffuseColor.rgb=min(c*sky*(1.+(part>-.5?.7:.45)*exp(-max(hp.z-.3,0.)*.6)),vec3(.86));
wLight=uNight*(on*vec3(.88,.96,1.)*c*1.2/(.7+dot(tube,tube)*.8)+vec3(1.,.80,.52)*(c*.55/(.5+dot(door,door)*1.3)+glow*.40)+em*(dr.y>0.&&nn.y<-.5?on*vec3(1.,1.05,1.1):vec3(1.,.84,.60))*1.1);
wBn=nn;wBh=hp;
wRg=.9;wTrim=1.;
}
/* /parking bay */
}\
}
#endif
if(rRf>.001)diffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb*(surfaceRead(tR01Colour,vec3(rfU,0.),rfX,rfY).r/0.1128),rRf);\
if(rPl>.001)diffuseColor.rgb=mix(diffuseColor.rgb,(surfaceRead(tR01Colour,vec3(wlU,1.),wlX,wlY).rgb/0.1091)*mix(vec3(.23,.225,.22),vColor.rgb*.62,.25),rPl);\
rCo=uR01Fac*S(.9,.97,rN.y)*step(9000.,vR01D)*(1.-rRf)*(1.-tG);\
if(rCo>.001){\
vec3 vC=vColor.rgb;\
float cL=pow(r02At(rqM,vec2(0.,.5),rqX,rqY,.41),2.2),cM=S(.3,.7,trN(r03(vR01L.xz,.06,1024.)+3.7)),cG=S(.012,.035,vC.g-max(vC.r,vC.b)),cW=S(.19,.34,cL)*(.35+.65*cM);\
vec3 cB=diffuseColor.rgb*(1.+(.3+.2*cM)*(clamp(cL/.1362,.5,1.8)-1.))*(1.+.12*cW*(1.-cG));\
float cK=cW*cG*.75;\
diffuseColor.rgb=mix(diffuseColor.rgb,mix(cB,vec3(.28,.28,.27)*(.85+.3*clamp(cL/.3,0.,1.5)),cK),rCo);\
rRg=mix(mix(.86,.62,cG),.88,cK);\
}\
{\
float rH=step(9000.,vR01D)*(1.-rRf)*(1.-tG),rT=S(.9,.97,rN.y)*rH;rH*=S(.5,.7,rN.y);\
if(rH>.001){\
vec2 rl=vR01L.xz;\
float rB=trN(rl*.17+7.7),rC=trN(rl*.29),rQ=trN(rl*.07+vec2(3.1,9.4))*.65+rC*.35,rG=trN(rl*.6+2.);
float rM=trN(rl*.045+1.3)*.6+rB*.4,rS=S(.5,.8,rQ),rP=rG*.5+trN(rl*2.1)*.5;
/* flat roof wear */
// Painted hip roofs (rH) fade the same way, without the standing water.
// Urethane membrane (green or oxide red): it chalks and fades in the sun, is rolled again in patches, and wears
// through to grey cement where water stands. Bare and white roofs carry
// black algae instead. How far gone each roof is follows its own colour. All of it is estimated from aerial photographs.
vec3 rc=vColor.rgb,c=diffuseColor.rgb*(.86+.28*rM)*(.93+.14*rP);
float px=2.56*max(length(rqX),length(rqY)),near=1.-S(.12,.6,px);
float green=S(.012,.035,rc.g-max(rc.r,rc.b)),red=S(1.6,2.2,rc.r/max(rc.g,.01)),coat=max(green,red);
float age=.5+.5*sin(rc.g*150.),hue=.5+.5*sin(rc.g*233.+1.),L=dot(c,vec3(.2126,.7152,.0722));
c*=mix(vec3(1.),mix(vec3(.80,1.03,1.05),vec3(1.12,1.06,.78),hue),green*.8*rT);
c=mix(c,vec3(L)*vec3(1.16,1.15,1.08),coat*(.12+.24*age+.24*rS));
c=mix(c,vec3(L)*vec3(1.22,1.03,.90),red*rT*.5);
float aa=.012+px*.3,rn=mix(.5,trN(rl*1.7+4.),near),grit=mix(.5,trN(rl*6.1+rn*2.),1.-S(.035,.15,px)),patch_=rB*.8+rG*.2+(grit-.5)*.05;
float fresh=S(.60-aa,.60+aa,patch_)*(1.-.6*age);
c*=1.-coat*fresh*vec3(.32,.20,.25);
float tide=1.-S(.012,.03+aa,abs(rQ-.60)),pool=S(.59,.66,rQ);
c*=1.-vec3(.17,.19,.23)*pool*rT;
c+=(vec3(.055,.052,.044)+.10*L)*tide*(.35+.65*rP)*near*rT;
// Bare cement where the coat is gone, with a lifted dark rim
float e=rQ*.60+rC*.08+rG*.14+rn*.18+(grit-.5)*.13,lim=mix(.66,.555,age),worn=S(lim-aa,lim+aa,e);
c*=1.-.26*coat*rT*near*(1.-S(.0,.022+aa,abs(e-lim)));
c=mix(c,vec3(.27,.262,.24)*(.66+.40*rn+.28*grit),coat*worn*rT*.72);
// Algae and soot
float moss=S(.46,.68,rB*.36+rG*.22+rn*.42+(grit-.5)*.30);
c*=1.-vec3(.40,.39,.43)*moss*rT*(1.-.55*coat)*(.45+.55*hue);
diffuseColor.rgb=mix(diffuseColor.rgb,c,rH);
/* /flat roof wear */
rRg=mix(rRg,.95,rS*rT);\
}\
}\
float wD=wFinish*step(-.5,vR01D)*(1.-step(.45,abs(rN.y))),wUp=S(.55,.9,rN.y),wSp=uWet*max(wUp,wD*(1.-S(0.,2.5,vR01D))),wSn=uSnow>0.?trN(r03(vR01L.xz,.14,1024.)):.5,wS=uSnow*wUp*(.75+.25*wSn);\
if(wD>.5&&(vR01D<5000.||vR01D>9000.)){\
/* rain runs */
float wu=dot(vR01L,wT),grey=.65*trN(vec2(wu*.7,vR01W.y*.31))+.35*trN(vec2(wu*2.3+5.,vR01W.y*1.1));
diffuseColor.rgb*=mix(.84,1.,S(0.,22.,max(vR01D,0.)))*(1.-(.13-.09*wWm)*S(.4,.8,grey));
// Rain carries roof dust over the coping. On the band above the top floor it leaves thin dark runs, 1 to 5 cm wide, in
// loose groups, each fading at its own height. Below a pixel they keep their mean, so they do not flicker (estimated).
#ifndef FACADE_RELIEF
if(vR01D>9000.){
float px=max(length(vec2(wqX.x,wqY.x)),.001),group=S(.42,.8,trN(vec2(wu*.43+4.,1.5))),run=0.;
for(int i=0;i<2;i++){
float rate=i==0?5.:11.,c=wu*rate+.45*trN(vec2(wu*1.9,vR01W.y*1.3+float(i)*7.)),n=mod(floor(c),1024.),h=trH(vec2(n,3.+float(i)*4.));
float w=(.18+.5*fract(h*13.))*.22/rate,d=abs(fract(c)-.3-.4*fract(h*7.))/rate;
run=max(run,step(h,.06+.42*group)*(1.-S(w*.3,w+px,d))*min(1.,w/px)*S(.25,.85,trN(vec2(n*3.7,vR01W.y*1.6))+.3*fract(h*29.)));
}
diffuseColor.rgb*=1.-vec3(.40,.41,.43)*run-.05*group;
}
#endif
/* /rain runs */
}\
diffuseColor.rgb*=mix(1.,mix(mix(.68,.9,uNight),1.,S(0.,1.35,max(vR01D,0.))),wD);\
if(wSp>0.)diffuseColor.rgb*=mix(1.,.78-.07*trN(r03(vR01L.xz,3.,1024.)+vR01W.y*.3),wSp*(1.-.35*uNight));\
if(wS>0.)diffuseColor.rgb=mix(diffuseColor.rgb,WSN*(.94+.12*wSn),wS);
/* masonry */
float stBase=max(0.,vR01D),footBase=stBase;
#ifdef USE_MAP
// Columns of an open ground floor carry a fixed tag here and the height of the ground in uv.x.
if(wfw.y<1e-4&&abs(vR01D-2.)<.01&&abs(vMapUv.x-.06)>1e-4&&abs(vR01W.y-vMapUv.x-3.)<4.)footBase=max(0.,vR01W.y-vMapUv.x);
#endif
vec2 stAxis=abs(rN.x)>abs(rN.z)?vec2(0.,1.):vec2(1.,0.);
vec2 stFacade=vec2(dot(vR01L.xz,stAxis),vR01L.y);
vec2 stFX=dFdx(stFacade),stFY=dFdy(stFacade);
float stFoot=max(length(stFX),length(stFY));
vec2 wallSlope=vec2(0.);
float stMix=0.,stRough=.8,stRelief=0.;
if(wD>.5&&wWm<.99&&uExterior>.5&&stFoot<.065){
vec2 lay=vec2(float(wCl.x),floor(vColor.r*83.));
#ifdef FACADE_RELIEF
// A reveal carries the number and the colour of its wall (facade-relief.js), so both are laid with the same bricks.
if(vPane.w<-.5){lay.y=floor(vPane.y+.5);lay.x=floor(lay.y/128.);lay.y-=lay.x*128.;}
#endif
float seed=trH(lay);
float id;
if(rPl>.5)id=seed<.52?4.:5.;
else if(wQb>.5)id=seed<.64?0.:1.;
else if(wQt>.5)id=wBk.r>wBk.b*1.35?3.:2.; // brown tile is laid like brick, pale tile in squares (estimated)
else if(poured>.5)id=6.;
else if(wA==0){float a=claddingOf(vColor.rgb).a;id=a>1.5?6.:a>.9?8.:a>.4?4.:3.;}
else if(wKind>=0.)id=wKind>1.5?6.:wKind>.7?8.:4.;
else if(wA==6)id=8.;
else if(painted>.5)id=6.;
else id=seed<.33?9.:(seed<.66?6.:3.);
// Courses per repeat, counted in the atlas: cell 0 has 20 courses of 8 bricks, cell 1 has 21 of 6, cell 3 has 10 of 4 tiles.
// A Korean brick is 190 by 57 mm with 10 mm joints. These rates give courses of 73, 66 and 73 mm.
float k=id==0.?.6875:id==1.?.71875:id==3.?1.375:id==4.?.84375:id==5.?1.25:(id==6.||id==7.?.25:1.);
stMix=(1.-S(.012,.052,stFoot*max(1.,k)))*(1.-wWm)*(1.-wS)*(1.-wTrim);
#ifdef FACADE_RELIEF
// Reveals, sills and copings are 5 to 20 cm wide. A scan made for whole walls only speckles them.
if(poured>.5)stMix*=.15;
#endif
// Further away the scan is gone, but the slab joints still draw a faint grid. Their share of a pixel sets how dark they are.
if(id==4.&&stMix<.99){
vec2 slab=stFacade*vec2(.875,1.75)+vec2(.31,.06),cut=min(fract(slab),1.-fract(slab))/vec2(.875,1.75);
vec2 px=max(vec2(length(vec2(stFX.x,stFY.x)),length(vec2(stFX.y,stFY.y))),vec2(.004));
vec2 line=(1.-S(px*.4,px,cut))*min(vec2(1.),.011/px);
float far=(1.-stMix)*(1.-S(.045,.065,stFoot))*(1.-wWm)*(1.-wTrim)*(1.-wS);
diffuseColor.rgb*=1.-far*(.7*max(line.x,line.y)-.14*(trH(mod(floor(slab),vec2(7168.,14336.))+1.3)-.5));
}
if(stMix>.001){
// Granite slabs take the plain grain cell. The joints are drawn below, one straight grid (about 1.14 by 0.57 m, estimated).
vec2 finish=exteriorCell(id==4.?7.:id,stFacade*k,stFX*k,stFY*k);
float relief=finish.r-.502;
// Joints are the bright parts of cells 0 and 1, but they lie behind the face of the brick.
stRelief=id<2.?.012*min(relief,.1)-.006*S(.12,.28,relief):relief*.016;
stRough=finish.g;
vec3 body=diffuseColor.rgb;
if(rPl>.5)body=mix(body,mix(vec3(.20,.195,.19),vColor.rgb*.60,.35),.80);
else if(wQb>.5)body=mix(body,wBk*vec3(.88,.82,.79),.84);
else if(wQt>.5)body=mix(body,wBk,.74);
vec3 finishColor=body*max(.38,1.+relief*(wQt>.5?1.:id<6.&&id!=4.?2.75:1.85));
if(id<2.)finishColor=mix(finishColor,vec3(.45,.414,.374),S(.17,.31,relief));
// Pores, mineral flecks and vertical weathering follow the same
// scanned coordinates, including the dominant-axis frame on side walls.
vec2 panelRate=id==4.?vec2(.875,1.75):id==7.?vec2(.5,.625):vec2(.75,1.);
vec2 panel=stFacade*panelRate+vec2(id==4.?.31:seed,.06);
vec2 panelID=mod(floor(panel),8192.*panelRate);
if(uCladding>.5){
// Preserve contiguous brick courses. Granite can change at panel cuts.
// Quantised metres per repeat avoid a pop when the 8192 m anchor moves.
bool brick=id<2., stone=id==4.||id==5., render=id==6.||id==9.||id==3.;
// The scan of split stone brings its own small joints: they broke every slab into rubble. Slabs take the plain scan.
vec2 tile=brick?vec2(0.,1.):id==5.?vec2(1.):render||stone?vec2(0.):vec2(1.,0.);
float scale=brick?1.:stone?.43505859375:render?.5:.462890625;
vec2 phase=vec2(seed,fract(seed*13.7));
if(id==4.)phase+=vec2(trH(panelID+1.3),trH(panelID+8.1));
SurfaceSample finishScan=readScan(tile,stFacade*scale+phase,stFX*scale,stFY*scale);
if(id==4.)finishScan.tint*=1.+.3*relief;
float influence=(1.-S(.018,.06,stFoot))*(wQt>.5?.28:1.);
vec3 mineral=clamp(finishScan.tint*finishScan.tint,.24,2.45);
vec3 base=brick?mix(body,vec3(.255,.142,.1),.5):body;
if(brick){
base=mix(base,vec3(.34,.295,.257),.55*S(1.32,2.45,mineral.b));
mineral=clamp(mix(vec3(1.),mineral,.59),.56,1.46);
}
finishColor=mix(finishColor,base*mineral,influence*(brick?.96:stone?.90:.77-.5*painted));
wallSlope=finishScan.slope*influence*(brick?1.22:.92-.6*painted);
stRelief*=1.-.95*influence;
stRough=mix(stRough,(stone?.56:brick?.76:.79)+finishScan.rough,influence);
}else if(uScans>.5&&id>=4.&&id!=5.){
vec2 rate=id==8.?vec2(.5,.375):vec2(.5);
// Change the texture origin at actual panel cuts. Mortar hides the
// discontinuity while uninterrupted render keeps a continuous sample.
vec2 shift=id==6.||id==9.?vec2(seed):vec2(trH(panelID+1.3),trH(panelID+8.1));
SurfaceSample cement=readScan(vec2(1.,0.),stFacade*rate+shift,stFX*rate,stFY*rate);
float amount=(id==4.?.31:id==8.?.48:.62)*(1.-S(.014,.047,stFoot));
vec3 grain=mix(vec3(dot(cement.tint,vec3(.25,.6,.15))),cement.tint,.72);
finishColor*=mix(vec3(1.),clamp(grain*grain,.39,1.78),amount);
wallSlope=cement.slope*amount;
stRough+=amount*(cement.rough+.28*(1.-grain.g));
}
// Split granite, precast panels and ribbed concrete. Only the opaque
// material gets joints. Existing brick and mosaic courses keep their scale.
if(id==4.||id==7.||id==8.){
vec2 cell=panelID;
vec2 uv=fract(panel);
vec2 edge=min(uv,1.-uv)/panelRate;
float joint=min(edge.x,edge.y);
float aw=max(.001,.5*length((edge.x<edge.y?vec2(stFX.x,stFY.x):vec2(stFX.y,stFY.y))));
float width=id==4.?.005:.009;
float grout=(1.-S(width-aw,width+aw,joint))*min(1.,width/aw);
float bevel=1.-S(width,width+.016+aw,joint);
float cut=trH(cell)-.5;
float tint=trH(cell+3.7)-.5;
float drip=trN(vec2(stFacade.x*4.,mod(cell.y,1024.)));
float trail=S(.48,.88,drip)*(1.-S(.01,.64,1.-uv.y));
// Break the uniform grey with stone grain and oxidised vertical runs.
finishColor*=vec3(1.+.14*tint,1.+.044*tint,1.-.08*tint)*(1.+(id==4.?.11:.21)*cut);
finishColor*=1.-trail*vec3(.18,.21,.24);
// Opposed bevels catch different light at each panel joint.
vec2 dir=sign(.5-uv);
vec2 normalCut=edge.x<edge.y?vec2(dir.x,0.):vec2(0.,dir.y);
float flank=bevel*(1.-grout)*min(1.,.014/aw);
wallSlope-=normalCut*.49*flank;
finishColor*=1.-.64*grout-.13*bevel-.17*flank*normalCut.y;
stRelief-=.007*bevel+.003*grout;
stRough+=.13*cut+.18*grout+.08*trail;
}
// Low-frequency exposure remains legible when the scan mips out.
float weathering=trN(stFacade*vec2(.875,.5)+seed*31.);
float erosion=trN(stFacade*vec2(13.,.75)+seed*11.);
// Keep wear on the opaque finish. Use the same two metre-space noise fields as the
// original wall, so even a long facade needs no extra sampler or screen-space history.
float porous=id<2.?1.:id==6.||id==9.?.82:id==4.||id==5.?.33:.51;
float exposure=(.56+.44*fract(seed*7.43))*(.48+.52*porous);
float runoff=sillProfile.z*(.32+.68*S(.19,.80,erosion*.67+weathering*.33));
float dust=S(.41,.79,weathering*.75+erosion*.25);
float track=S(.49,.82,erosion)*(.32+.68*dust);
float soil=exposure*(.44*dust+.48*track);
float wash=runoff*(.76+.24*exposure);
finishColor*=1.+(.28*weathering+.095*erosion-.1875)*(id<2.?.46:1.);
finishColor*=(1.-vec3(.60,.72,.82)*soil)*(1.-vec3(.60,.66,.71)*wash);
// Light mineral residue surrounds a drying streak and collects on recessed mortar.
// Damp surfaces lose the pale edge before they lose the dark centre.
float mortar=id<2.?S(.045,.23,relief):0.;
float crust=porous*exposure*(1.-clamp(uWet,0.,1.))*(.58*mortar*dust+1.12*runoff*(1.-runoff)+.21*track);
finishColor=mix(finishColor,vec3(.52,.482,.413),crust*.58);
stRough+=.13*runoff+.11*(weathering-.5)+.18*crust+.09*soil;
if(uTrace>1.5){
// Wind-driven rain follows cap ends and panel edges. Porous mortar
// darkens more than a sealed slab and retains a rougher finish.
float seam=min(fract(panel.x),1.-fract(panel.x))/panelRate.x;
float bead=1.-S(.004,.023+stFoot,seam);
float dirt=trN(vec2(stFacade.x*5.,stFacade.y*.375)+seed*17.);
float wick=S(.31,.83,.68*dirt+.32*erosion);
float splash=1.-S(.09,.52+.41*weathering,stBase);
float wet=uWet*clamp(.22+.58*wick+.34*splash+.51*runoff+.34*bead,0.,1.);
float absorb=S(.42,.86,stRough);
finishColor*=1.-vec3(.16,.18,.19)*(bead*wick+splash*.74)
-wet*(.15+.23*absorb);
stRough=mix(stRough,.28+.22*absorb,wet);
wallSlope+=vec2((dirt-.5)*.16,(erosion-.5)*.06)*(wet+.38)*wick;
}
diffuseColor.rgb=mix(diffuseColor.rgb,finishColor,stMix*(1.-.30*wSp));
}
if(stBase<3.6&&stMix>.001){
vec2 q=vec2(stFacade.x*.25,stBase*.25);
float patina=trH(vec2(mod(floor(q.x),2048.)*.703125,13.+stAxis.x*31.));
float mark=10.+floor(patina*6.);
float stretch=mix(1.,1.55,fract(patina*19.))*(mark==10.||mark==13.?1.75:1.);
float span=mark==11.?1.65:1.;
vec2 uv=vec2((fract(q.x)-.5)*span+.5,q.y*stretch*span);
float edge=abs(uv.x-.5);
float contact=.32*(1.-S(0.,.48,stBase));
float fade=(1.-S(.38,.49,edge))*(1.-S(.74,.89,uv.y));
vec2 scale=vec2(.25,.25*stretch)*span;
float stain=exteriorCell(mark,uv,stFX*scale,stFY*scale).r*fade;
vec3 aged=mark==11.?mix(diffuseColor.rgb,vec3(.55,.53,.48),stain*.19):
diffuseColor.rgb*(1.-stain*(mark==14.?vec3(.87):vec3(.49,.42,.53)));
diffuseColor.rgb=mix(diffuseColor.rgb,aged*(1.-contact),stMix);
}
// Foot of the wall. footBase follows the ground along the wall, so nothing here climbs on a slope: all of it stays
// below 0.65 m, and window glass and trims are left out. Heights, shares and colours are estimated.
// Lanes are drawn 9 to 12 cm above the bare ground, so y counts from the lane surface.
float footMix=(1.-S(.03,.065,stFoot))*(1.-wWm)*(1.-wTrim);
if(footBase<.65&&footMix>.001){
float x=stFacade.x,y=footBase-.10,fine=trN(vec2(x*7.,seed*9.+3.)),damp=trN(vec2(x*.25,seed*5.+11.));
float grit=trN(vec2(x*31.,y*24.)),near=1.-S(.006,.02,stFoot),kind=footBase==stBase?trH(vec2(float(wCl.x)*1.7,9.)):0.;
vec3 c=diffuseColor.rgb;
// Two houses in three have a cement band trowelled over the joint, 5 to 20 cm high, its top edge by hand.
float lip=kind<.34?-1.:.05+.20*(kind-.34)+.022*(trN(vec2(x*1.5,seed*3.))-.5)+.012*(fine-.5);
float edge=.003+stFoot*.6,band=1.-S(lip-edge,lip+edge,y);
c*=1.-.40*step(0.,lip)*(1.-S(lip,lip+.018+stFoot,y))*(1.-band);
c=mix(c,vec3(.235,.228,.212)*(.78+.22*damp+.4*(grit-.5)*near),band*.92);
wallSlope.y+=.7*band*S(lip-.03-edge,lip,y);
// Street dirt thrown up by the rain: a ragged edge 15 to 50 cm high. It dulls dark stone and darkens light render.
float top=.13+.26*trN(vec2(x*1.125,seed*7.))+.12*fine;
float soil=S(0.,1.,1.-y/top)*(.86+.5*(grit-.5)*near);
c=mix(c,mix(c,vec3(.085,.077,.064),.5)*.72,clamp(soil,0.,.9));
float moss=S(.60,.78,damp)*(1.-S(.03,.14+.26*fine,y))*S(.25,.6,grit*.55+fine*.45);
c=mix(c,vec3(.074,.080,.043)*(.6+.8*grit),moss*.55);
// Where wall and ground meet little sky light arrives.
c*=1.-.5*(1.-S(0.,.17+stFoot,footBase));
// Dry weeds rooted in the joint, in short runs.
float tuft=S(.62,.78,trN(vec2(x*.875+3.,seed*13.)))*near;
if(tuft>.01&&footBase<.3)for(int k=0;k<2;k++){
float h=footBase,s=(x+h*h*(k==0?1.6:-2.1))*(k==0?34.:23.),n=mod(floor(s),1024.),g=trH(vec2(n,float(k)+7.));
float tall=tuft*(.06+.24*g*g),blade=1.-S(.55,1.,abs(fract(s)-.5)*2.+h/tall);
c=mix(c,mix(vec3(.10,.125,.045),vec3(.27,.225,.115),trH(vec2(n,float(k)+19.)))*(.35+2.5*h),blade);
}
diffuseColor.rgb=mix(diffuseColor.rgb,c,footMix);
}
}
wQb*=1.-stMix;
wQt*=1.-stMix;
/* /masonry */
/* sillEdge */
diffuseColor.rgb*=1.-.58*sillProfile.y;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.38,.39),.85*sillProfile.x);
/* /sillEdge */
