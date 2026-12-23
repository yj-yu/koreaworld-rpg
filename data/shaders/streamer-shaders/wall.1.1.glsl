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
float wRim=0.,slatN=0.,poured=0.;
#ifdef USE_MAP
vec2 wfw=fwidth(vMapUv);\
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
wA=wOv>.5?(vR01D<6500.?6:vR01D<7500.?1:4):(rb<-.055?0:rb<.018?5:rb<.048?3:rb<.088?1:rb<.125?2:4);\
if(wOv<.5){\
int rA;\
vec3 rC=r12Rg(bC,wCl.x,vR01W.y-vR01D,rA);\
if(rA>0){\
bC=rC;\
wA=rA;\
}\
}\
if(wA==4)wBk=bC=mix(brickTone(bC),bC,wOv*.5);\
wEye=normalize(cameraPosition-vR01W);\
float wR=1.-clamp(dot(rN,wEye),0.,1.);\
float aa=1.-S(.1,.36,wfw.x),fl=wC.y,st=.94+.08*pxH(vec2(floor(wU*1.4),wB.x)),mc=.96+.08*pxH(floor(vec2(wU,vR01W.y)*5.5)),rK=wA==5?4.:mod(float(wA)*2.+1.,5.),r0=10.+rK,isR=(wA!=3&&wA!=4&&wA!=6)?step(r0,fl)*(1.-step(.5,mod(fl-r0,12.+rK))):0.,wFr=.04+.96*(wR*wR)*(wR*wR);\
vec3 wlC=bC*st*mc,gBs=vec3(.04,.055,.075),skT=vec3(.34,.46,.6);\
float gMk=0.,shd=1.;\
if(isR>.5){\
float sl=.7+.3*sin(wFu.y*56.)*aa,tr=clamp(step(wFu.y,.1)+step(.9,wFu.y)+step(wFu.x,.05)+step(.95,wFu.x),0.,1.);\
wlC=mix(vec3(.145,.162,.186)*sl,vec3(.24,.26,.29),tr)+uSkyTint*.18*wFr*(1.-uNight*.45)*sl;\
wRg=mix(.35,.28,tr);\
wMt=mix(.56,.44,tr);\
wRf=aa;\
}\
else if(wA==0){\
gMk=step(.07,wFu.x)*step(wFu.x,.93)*step(.16,wFu.y)*step(wFu.y,.9)*mix(1.,step(.024,abs(wFu.x-.5)),aa);\
vec4 clad=claddingOf(bC);
wlC=clad.rgb*mix(1.,1.09,clamp(step(wFu.x,.07)+step(.93,wFu.x),0.,1.))*st;\
gBs=vec3(.068,.084,.104);\
skT=vec3(.38,.44,.51);\
wRg=mix(.74,.42,clad.a);
wMt=.24*step(.9,clad.a);\
}\
else if(wA==1){\
gMk=step(.21,wFu.x)*step(wFu.x,.79)*step(.23,wFu.y)*step(wFu.y,.8)*mix(1.,step(.022,abs(wFu.x-.5))*step(.016,abs(wFu.y-.64)),aa);\
wlC=bC*vec3(.96,.94,.9)*(1.-.12*(1.-S(.02,.06,abs(fract(vR01W.y*.9)-.5)*2.))*aa)*(1.-.28*S(.78,.84,wFu.y)*step(.18,wFu.x)*step(wFu.x,.82))*(.92+.1*step(.82,wFu.y))*mc;\
shd=1.-.24*S(.72,.8,wFu.y);\
wRg=.74;\
wMt=.04;\
if(uR01Fac>.5&&pxH(vec2(float(wCl.x),7.31))<.62){\
float tq=r02At(wqM*.625,vec2(0.),wqX*.625,wqY*.625,.5);\
wlC*=.55+.9*tq;\
wRg=mix(.5,.86,1.-S(.3,.44,tq));\
wQt=1.;\
}\
}\
else if(wA==2){\
gMk=step(.24,wFu.y)*step(wFu.y,.79)*mix(1.,step(.022,wFu.x)*step(wFu.x,.978)*step(.016,abs(wFu.x-.5)),aa);\
shd=1.-.34*S(.71,.79,wFu.y);\
wlC=mix(bC*.78,vec3(.4,.39,.37),.35)*(.94+.1*S(0.,.24,wFu.y))*st;\
gBs=vec3(.04,.06,.08);\
skT=vec3(.36,.48,.6);\
wRg=.46;\
wMt=.22;\
}\
else if(wA==3){\
float rl=step(.12,wFu.x)*step(wFu.x,.88)*step(.16,wFu.y)*step(wFu.y,.41),cpH=pxH(floor(vR01W.xz/140.)+9.2),iBd=step(3.,float(wCl.z)+wFu.y)*(1.-step(.5,mod(fl,5.)))*(1.-step(.16,wFu.y)*step(wFu.y,.84));\
gMk=step(.12,wFu.x)*step(wFu.x,.88)*step(.41,wFu.y)*step(wFu.y,.82)*mix(1.,step(.018,abs(wFu.x-.37))*step(.018,abs(wFu.x-.63)),aa);\
wlC=mix(bC*vec3(.98,.97,.94)*mc,cpH<.34?vec3(.11,.145,.2):cpH<.68?vec3(.24,.135,.095):vec3(.15,.17,.14),iBd*.72);\
if(rl>.5)wlC=mix(bC*.64,vec3(.18,.21,.24),.38)*(.86+.14*sin(wFu.x*52.)*aa);\
wRg=mix(.84,.44,rl);\
wMt=mix(.02,.18,rl);\
}\
else if(wA==4){\
float lnt=step(.2,wFu.x)*step(wFu.x,.8)*step(.79,wFu.y)*step(wFu.y,.87),bR=floor(vR01W.y*14.9);\
vec2 bU=vec2(wU*5.+mod(bR,2.)*.5,vR01W.y*14.9),bf=fract(bU),bW=fwidth(bU);\
float bFd=1.-S(.18,.5,max(bW.x,bW.y)),mrt=(1.-S(.04,.1,min(bf.x,1.-bf.x))*S(.08,.17,min(bf.y,1.-bf.y)))*bFd;\
gMk=step(.24,wFu.x)*step(wFu.x,.76)*step(.23,wFu.y)*step(wFu.y,.79)*mix(1.,step(.022,abs(wFu.x-.5)),aa);\
wlC=mix(mix(bC*mix(.82,.94,wOv)*mix(.97,.86+.24*pxH(floor(bU)),bFd),vec3(.24,.22,.2),mrt*.55),vec3(.27,.245,.215),lnt);\
if(uR01Fac>.5){\
wlC=mix(r02Brk(bC*mix(.82,.94,wOv),wqM,wqX,wqY),vec3(.27,.245,.215),lnt);\
wQb=1.-lnt;\
}\
wRg=.9;\
wMt=.02;\
}\
else if(wA==6){\
gMk=step(.12,wFu.x)*step(wFu.x,.88)*step(.24,wFu.y)*step(wFu.y,.76)*mix(1.,step(.022,abs(wFu.x-.5)),aa);\
float pj=1.-.11*(1.-S(.02,.055,min(abs(fract(wU*.75)-.5)*2.,abs(fract(vR01W.y*.65)-.5)*2.)))*aa;\
wlC=bC*pj*(.95+.07*S(0.,.24,wFu.y))*st*mc;\
gBs=vec3(.06,.072,.09);\
skT=vec3(.39,.44,.51);\
shd=1.-.26*S(.68,.76,wFu.y);\
wRg=.34;\
wMt=.24;\
}\
else{\
gMk=step(.09,wFu.x)*step(wFu.x,.91)*step(.2,wFu.y)*step(wFu.y,.84)*mix(1.,step(.14,fract(wFu.x*3.)),aa*.85);\
wlC=mix(vec3(.33,.35,.38),bC*.75,.25)*(.92+.14*S(0.,.22,wFu.y))*st;\
gBs=vec3(.04,.06,.085);\
skT=vec3(.4,.5,.62);\
wRg=.4;\
wMt=.36;\
}\
if(uR01Fac>.5&&isR<.5&&wQt<.5&&(wA==1||wA==2||wA==3||wA==5))wlC*=r02Pl(wqM,wqX,wqY);\
wWm=gMk*wFc;\
float edgeX=min(wFu.x,1.-wFu.x);
float frame=wA==0?.07:wA==1?.21:wA==2?.02:wA==3||wA==6?.12:wA==4?.24:.09;
float sill=wA==0?.16:wA==1||wA==4?.23:wA==3?.41:wA==5?.20:.24;
float lintel=wA==0?.90:wA==1?.80:wA==3?.82:wA==6?.76:wA==5?.84:.79;
float span=lintel-sill;
/* relief openings */
#ifndef FACADE_RELIEF
if(isR<.5&&wFc>.5&&vR01D>1.&&edgeX>frame&&wFu.y>sill&&wFu.y<lintel&&reliefCell(floor(vR01W.xz*.03125))){discard;return;}
#endif
/* /relief openings */
float yd=wFu.y-sill;
float salt=fract(float(wCl.x)*.618+.27);
float clear=1.-S(.06,.2,max(wfw.x,wfw.y));
if(wOv<.5&&wA!=4&&wA!=3&&isR<.5){
vec3 stone=salt<.36?vec3(1.14,1.035,.89):salt<.68?vec3(1.03,1.025,.99):vec3(.92,.97,.99);
wlC*=stone*mix(.86,1.13,fract(salt*4.3));
}
if(wWm>.5){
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
float rim=1.-S(.006,.013+width,abs(gap-.013));
float resolved=1.-S(.018,.076,max(wfw.x,wfw.y));
float face=margin.y<margin.x?(inset.y<.5?1.:.19):.39;
float reveal=max(jamb,rim*.86)*resolved;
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
if(uCladding>.5)wLight=streetReflection(tR01BrickA,wLight,vR01W,rN,clear);
if(clear>.01){
// A dark rubber gasket, the brushed sill and a narrow opening light.
// The bar follows the bay, not a coarse world-space coordinate.
float aw=clamp(wfw.y*.48,.002,.1);
float line=y-.245;
float transom=(wA==0||wA==5||wA==6||wA==2)?1.:0.;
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
view=mix(view,fabric*(1.-.24*slats-.48*pull)*(1.-uNight*.6),
blind*height*.74*(1.-.65*wFr)*clear);
float head=S(.62,.95,innerY);
float corner=S(.32,.48,abs(wFu.x-.5-.09*slope.x));
float openRoom=(1.-blind*height)*resolved*(1.-wFr)*(1.-uNight);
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
// Glass sits behind the projecting head. Occlusion falls off into
// the reveal and is independent of the street reflection.
float hood=(1.-S(.008,.095+aw,lintel-wFu.y))*resolved;
float sideShade=S(.34,.49,abs(wFu.x-.5))*resolved;
float occlusion=(.57*hood+.25*sideShade)*(1.-.74*uNight);
view*=1.-occlusion;
wLight*=(1.-.65*blind*height*clear)*(1.-occlusion);
wLight*=mix(.70,1.18,w2);
view=mix(view,vec3(.026,.032,.037),max(bar,seal*.8)*clear);
view+=vec3(.12,.128,.125)*light*transom*clear;
wLight*=1.-.63*max(bar,seal)*clear;
wLight*=1.-.6*opening*clear;
vec3 metal=mix(vec3(.095,.109,.122),wlC*.69,.38);
view=mix(view,metal*face,jamb*resolved);
view+=vec3(.17,.18,.19)*rim*resolved*min(1.,.011/width);
wTrim=max(reveal,max(bar,seal*.77)*clear);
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
float cornerRun=1.-S(.006,.058+fx,abs(col+.009));
float wetEdge=S(.015,.055,ym)*(1.-S(.06,.19+.11*w2,ym));
sillProfile=vec3(cap,lip,cornerRun*wetEdge)*clear;
wTrim=max(wTrim,cap*clear);
float pocket=max(post*vert,line*within);
float middle=within*step(0.,yd)*step(wFu.y,lintel);
wTrim=max(wTrim,max(middle,pocket*.85)*clear);
float relief=1.-.37*pocket;
wlC=mix(wlC,wlC*relief,clear);
wlC=mix(wlC,vec3(.054,.065,.074),middle*clear*.91);
if(wA==6||wA==5||wA==1){
float seam=1.-S(.004,.018+fy,abs(wFu.y-.055));
float lit=1.-S(.006,.022+fx,abs(col+.051));
wlC*=1.+(.21*lit-.33*seam)*clear;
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
if(vR01D>9000.){
vec3 eB=vColor.rgb,eC=eB;
float eS=eB.r+eB.g+eB.b,eH=(eB.r-eB.b)/max(eS,1e-4);
wA=eH<-.055?0:eH<.018?5:eH<.048?3:eH<.088?1:eH<.125?2:4;
if(eS<(wA==0?1.07:1.25))diffuseColor.rgb*=wA==0?.42:1.;
else if(wA!=4){
if(wA==0)eC=claddingOf(eB).rgb;
else if(wA==5)eC=mix(vec3(.33,.35,.38),eB*.75,.25)*1.06;
else if(wA==2)eC=mix(eB*.78,vec3(.4,.39,.37),.35)*1.04;
else eC*=wA==3?vec3(.96,.95,.92):vec3(.94,.92,.88);
diffuseColor.rgb=eC*(.94+.08*pxH(vec2(floor(wU*1.4),wB.x)));
float eA=wA==0?claddingOf(eB).a:0.;
wRg=wA==0?mix(.74,.42,eA):wA==5?.4:wA==2?.46:wA==3?.84:.74;
wMt=wA==0?.24*step(.9,eA):wA==5?.36:wA==2?.22:wA==3?.02:.04;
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
if(uR01Fac>.5&&(pC.r-pC.b)/max(pC.r+pC.g+pC.b,1e-4)>=.125){\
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
diffuseColor.rgb*=mix(vec3(1.),cementWear(at,px,k),front?1.:1.-.6*S(.55,.68,fc.b));
if(blank)diffuseColor.rgb*=1.-vec3(.24,.26,.30)*(1.-S(.05,.25+.7*trN(vec2(at.x*2.3,7.)),vR01D));
}
}
/* /workshop front */
/* parking bay */
// The open ground floor of a villa: the worker draws one dark sheet and gives the height of the ground along it in uv.x.
// Look through the sheet into a bay 4.6 m deep: concrete floor with stall lines, a rendered back wall, a slatted
// ceiling, a car in about two stalls of five. Layout, cars and colours are estimated; nothing here is measured.
if(wfw.y<1e-4&&abs(vR01D-2.)<.01&&abs(vMapUv.y-.06)<1e-3&&abs(vMapUv.x-.06)>1e-4&&abs(vColor.r-vColor.g)<.003&&abs(vColor.b/max(vColor.r,1e-3)-1.053)<.02){
vec3 dr=vec3(-dot(wEye,wT),-wEye.y,max(dot(wEye,rN),.02)),po=vec3(wU,clamp(vR01W.y-vMapUv.x-.16,.0,2.7),0.);
float far=4.6/dr.z,fl=dr.y>0.?(2.72-po.y)/dr.y:-po.y/min(dr.y,-1e-4),th=min(far,fl);
vec3 hp=po+dr*th;
float px=max(length(vec2(wqX.x,wqY.x)),1e-4)*(1.+hp.z*.12),pl=dot(vR01L.xz,rN.xz),em=0.;
float gr=trN(hp.xz*.9+pl),st=abs(fract(hp.x/2.5)-.5)*2.5,li=1.-S(.05,.05+px*1.5,1.25-st);
vec3 c;
if(far<fl){
c=vec3(.40,.39,.36)*(.78+.3*trN(hp.xy*vec2(1.3,.8)+pl))*(.72+.28*S(.05,.5,hp.y));
}else if(dr.y>0.){
c=vec3(.42,.42,.40)*(1.-.4*(1.-S(.012,.012+px*1.5,abs(fract(hp.z/.3)-.5)*.3))*min(1.,.03/px));
em=1.-S(.25,.32,length(hp.xz-vec2(floor(hp.x/7.5)*7.5+3.75,2.3)));
}else{
c=mix(vec3(.23,.228,.22)*(.75+.5*gr),vec3(.55,.55,.52),li*.7*min(1.,.05/px));
c*=1.-.45*S(.55,.8,trN(hp.xz*vec2(1.7,1.3)+9.));
}
// Car: a body and a cabin, both boxes, seen from behind. The nearer hit wins.
float id=floor(po.x/2.5+dr.x/dr.z*.55/2.5);
for(int q=0;q<2;q++){
float cell=id+(q==0?0.:sign(dr.x+1e-5)),h=fract(sin(cell*41.3+floor(pl*.7)*17.7)*4375.85);
if(h>.42)continue;
vec3 o=po-vec3((cell+.5)*2.5+(h-.2)*.5,0.,.55),iv=1./(abs(dr)+1e-4)*sign(dr+1e-6);
for(int k=0;k<2;k++){
vec3 lo=k==0?vec3(-.88,.24,0.):vec3(-.76,.86,.35),hi=k==0?vec3(.88,.90,3.9):vec3(.76,1.42,2.7);
vec3 a=(lo-o)*iv,b=(hi-o)*iv,n=min(a,b),x=max(a,b);
float t0=max(max(n.x,n.y),n.z),t1=min(min(x.x,x.y),x.z);
if(t0<0.||t0>t1||t0>th)continue;
vec3 g=o+dr*t0;
if(k==1&&abs(g.x)>.80-.24*S(.86,1.42,g.y)-.1*S(1.34,1.42,g.y))continue;
th=t0;hp=po+dr*t0;em=0.;
vec3 body=h<.13?vec3(.62,.62,.60):h<.21?vec3(.30,.31,.33):h<.32?vec3(.045,.047,.052):vec3(.16,.17,.19);
bool back=n.z>=max(n.x,n.y),top=n.y>max(n.x,n.z);
c=body*(top?1.1:back?.9:.62);
if(k==1&&!top)c=mix(vec3(.035,.042,.05),body*.8,max(S(.50,.53,g.y-.86),back?S(.58,.62,abs(g.x)):0.));
if(k==0&&back){
c=mix(c,vec3(.26,.022,.018),(1.-S(.10,.11+px,abs(g.y-.70)))*S(.55,.56+px,abs(g.x)));
c=mix(c,vec3(.55),(1.-S(.055,.06+px,abs(g.y-.52)))*(1.-S(.26,.27+px,abs(g.x))));
c=mix(c,vec3(.03),1.-S(.36,.38+px,g.y));
}
if(k==0&&!back&&!top)c=mix(c,vec3(.02),1.-S(.31,.33+px,min(length(g.yz-vec2(.32,.75)),length(g.yz-vec2(.32,3.2)))));
}
}
// Daylight fades inwards and under the ceiling. After dark one lamp in the ceiling is on in about half of the bays.
float deep=exp(-hp.z*.42),lamp=step(.5,fract(sin(floor(pl*.7)*7.1)*913.7)),rl=length(hp-vec3(floor(hp.x/7.5)*7.5+3.75,2.6,2.3));
diffuseColor.rgb=c*(.34+1.05*deep)*(.7+.3*S(2.72,1.6,hp.y));
wLight=uNight*lamp*vec3(1.,.90,.74)*(c*.55/(1.+rl*rl*.55)+em*.9);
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
// Urethane membrane (green or oxide red): it chalks and fades in the sun, is rolled again in patches, and
// keeps a tide line of dust where rain stood. How far gone each roof is follows its own colour (estimated).
vec3 rc=vColor.rgb,c=diffuseColor.rgb*(.86+.28*rM)*(.93+.14*rP);
float px=2.56*max(length(rqX),length(rqY)),near=1.-S(.12,.6,px);
float coat=max(S(.012,.035,rc.g-max(rc.r,rc.b)),S(1.6,2.2,rc.r/max(rc.g,.01)));
float age=.5+.5*sin(rc.g*150.),L=dot(c,vec3(.2126,.7152,.0722));
c=mix(c,vec3(L)*vec3(1.16,1.15,1.08),coat*(.24+.20*age+.30*rS));
float aa=.012+px*.3,patch_=rB*.8+rG*.2;
float fresh=S(.60-aa,.60+aa,patch_)*(1.-.6*age);
c*=1.-coat*fresh*vec3(.26,.19,.21);
float tide=1.-S(.012,.03+aa,abs(rQ-.60)),pool=S(.59,.66,rQ);
c*=1.-vec3(.17,.19,.23)*pool*rT;
c+=(vec3(.055,.052,.044)+.10*L)*tide*(.35+.65*rP)*near*rT;
diffuseColor.rgb=mix(diffuseColor.rgb,c,rH);
/* /flat roof wear */
rRg=mix(rRg,.95,rS*rT);\
}\
}\
float wD=wFinish*step(-.5,vR01D)*(1.-step(.45,abs(rN.y))),wUp=S(.55,.9,rN.y),wSp=uWet*max(wUp,wD*(1.-S(0.,2.5,vR01D))),wSn=trN(r03(vR01L.xz,.14,1024.)),wS=uSnow*wUp*(.75+.25*wSn);\
if(wD>.5&&(vR01D<5000.||vR01D>9000.)){\
float wu=dot(vR01L,wT),sk=trN(vec2(wu*.9,vR01W.y*.045))*.65+trN(vec2(wu*3.1+5.,vR01W.y*.11))*.35;\
diffuseColor.rgb*=mix(.84,1.,S(0.,22.,max(vR01D,0.)))*(1.-(.15-.11*wWm)*S(.45,.85,sk));
// Rain carries roof dust over the coping: thin dark runs on the band above the top floor.
if(vR01D>9000.){
float run=trN(vec2(wu*5.3+2.,vR01W.y*.17))*S(.2,.75,trN(vec2(wu*.31+4.,1.5))),fine=1.-S(.05,.2,length(vec2(wqX.x,wqY.x)));
diffuseColor.rgb*=1.-vec3(.23,.24,.26)*mix(.25,S(.32,.75,run*.6+sk*.4),fine);
}
}\
diffuseColor.rgb=mix(diffuseColor.rgb*mix(1.,mix(mix(.68,.9,uNight),1.,S(0.,1.35,max(vR01D,0.))),wD)*mix(1.,.78-.07*trN(r03(vR01L.xz,3.,1024.)+vR01W.y*.3),wSp*(1.-.35*uNight)),WSN*(.94+.12*wSn),wS);\
if(tG>.5)discard;
/* masonry */
float stBase=max(0.,vR01D);
vec2 stAxis=abs(rN.x)>abs(rN.z)?vec2(0.,1.):vec2(1.,0.);
vec2 stFacade=vec2(dot(vR01L.xz,stAxis),vR01L.y);
vec2 stFX=dFdx(stFacade),stFY=dFdy(stFacade);
float stFoot=max(length(stFX),length(stFY));
vec2 wallSlope=vec2(0.);
float stMix=0.,stRough=.8,stRelief=0.;
if(wD>.5&&wWm<.99&&uExterior>.5&&stFoot<.065){
float seed=trH(vec2(float(wCl.x),floor(vColor.r*83.)));
float id;
if(rPl>.5)id=seed<.52?4.:5.;
else if(wQb>.5)id=seed<.64?0.:1.;
else if(wQt>.5)id=seed<.48?2.:3.;
else if(poured>.5)id=6.;
else if(wA==0){float a=claddingOf(vColor.rgb).a;id=a>.9?8.:a>.4?4.:3.;}
else if(wA==6)id=8.;
else if(wA==2||wA==5)id=seed<.32?8.:(seed<.62?4.:7.);
else id=seed<.33?9.:(seed<.66?6.:3.);
float k=id==0.?.53125:id==1.?.71875:id==3.?1.09375:id==4.?.84375:id==5.?1.25:(id==6.||id==7.?.25:1.);
stMix=(1.-S(.012,.052,stFoot*max(1.,k)))*(1.-wWm)*(1.-wS)*(1.-wTrim);
if(stMix>.001){
vec2 finish=exteriorCell(id,stFacade*k,stFX*k,stFY*k);
float relief=finish.r-.502;
stRelief=relief*(id<2.?.032:.016);
stRough=finish.g;
vec3 body=diffuseColor.rgb;
if(rPl>.5)body=mix(body,mix(vec3(.20,.195,.19),vColor.rgb*.60,.35),.80);
else if(wQb>.5)body=mix(body,wBk*vec3(.88,.82,.79),.84);
else if(wQt>.5)body=mix(body,vColor.rgb,.74);
vec3 finishColor=body*max(.38,1.+relief*(id<6.?2.75:1.85));
if(id<2.)finishColor=mix(finishColor,vec3(.45,.414,.374),S(.17,.31,relief));
// Pores, mineral flecks and vertical weathering follow the same
// scanned coordinates, including the dominant-axis frame on side walls.
vec2 panelRate=id==4.?vec2(.875,1.75):id==7.?vec2(.5,.625):vec2(.75,1.);
vec2 panel=stFacade*panelRate+vec2(seed,.06);
vec2 panelID=mod(floor(panel),8192.*panelRate);
if(uCladding>.5){
// Preserve contiguous brick courses. Granite can change at panel cuts.
// Quantised metres per repeat avoid a pop when the 8192 m anchor moves.
bool brick=id<2., stone=id==4.||id==5., render=id==6.||id==9.||id==3.;
vec2 tile=brick?vec2(0.,1.):stone?vec2(1.):render?vec2(0.):vec2(1.,0.);
float scale=brick?1.:stone?.43505859375:render?.5:.462890625;
vec2 phase=vec2(seed,fract(seed*13.7));
if(id==4.)phase+=vec2(trH(panelID+1.3),trH(panelID+8.1));
SurfaceSample finishScan=readScan(tile,stFacade*scale+phase,stFX*scale,stFY*scale);
float influence=(1.-S(.018,.06,stFoot))*(wQt>.5?.28:1.);
vec3 mineral=clamp(finishScan.tint*finishScan.tint,.24,2.45);
vec3 base=brick?mix(body,vec3(.255,.142,.1),.5):body;
if(brick){
base=mix(base,vec3(.34,.295,.257),.55*S(1.32,2.45,mineral.b));
mineral=clamp(mix(vec3(1.),mineral,.59),.56,1.46);
}
finishColor=mix(finishColor,base*mineral,influence*(brick?.96:stone?.90:.77));
wallSlope=finishScan.slope*influence*(brick?1.22:.92);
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
finishColor*=vec3(1.+.14*tint,1.+.044*tint,1.-.08*tint)*(1.+.21*cut);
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
float weathering=trN(stFacade*vec2(1.25,.25)+seed*31.);
float erosion=trN(stFacade*vec2(13.,.75)+seed*11.);
float runoff=sillProfile.z*S(.21,.82,erosion*.67+weathering*.33);
finishColor*=1.+(.28*weathering+.095*erosion-.1875)*(id<2.?.46:1.);
finishColor*=1.-vec3(.41,.46,.49)*runoff;
stRough+=.13*runoff+.11*(weathering-.5);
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
if(stBase<3.6){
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
}
wQb*=1.-stMix;
wQt*=1.-stMix;
/* /masonry */
/* sillEdge */
diffuseColor.rgb*=1.-.58*sillProfile.y;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.38,.39),.85*sillProfile.x);
/* /sillEdge */
