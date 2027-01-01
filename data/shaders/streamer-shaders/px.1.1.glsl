float gLod=0.,gPm=0.,gRf=0.,gSr=.44,gSm=.36,gWm=0.;vec3 gReflect=vec3(0.),gTrim=vec3(0.);
vec2 paneTilt=vec2(0.);
float glassDust=0.;
#ifdef USE_ROUGHNESSMAP
vec2 gProbeUV=vRoughnessMapUv;
vec4 gTint=vec4(0.);
#define vRoughnessMapUv gProbeUV
#endif
#ifdef USE_MAP
{\
vec3 gN=normalize(vPxN);\
gWm=S(.35,.75,1.-abs(gN.y));\
vec2 gUV=vMapUv*vec2(uRS.x*2.,uRS.y),gFw=fwidth(gUV);\
gLod=S(.13,.48,max(gFw.x,gFw.y));
vec2 vx=vec2(dFdx(vMapUv.y),dFdy(vMapUv.y)),yx=vec2(dFdx(vPxW.y),dFdy(vPxW.y));
if(gWm>.01){\
vec2 pu=fract(gUV);\
float fl=float(t45Cell(vMapUv).z),aa=1.-gLod;\
vec3 bc=vec3(.35,.52,.72);
#ifdef USE_COLOR
bc=vColor.rgb;
#endif
vec3 ch=bc/max(bc.r+bc.g+bc.b,1e-4);\
int gs=ch.g>.35?1:ch.b>.49?4:ch.r>=.285?3:ch.r>=.25?2:0;\
float rK=mod(float(gs)*2.,5.),r0=20.+rK;\
gRf=step(r0,fl)*(1.-step(.5,mod(fl-r0,22.+rK)));\
vec3 gEye=normalize(cameraPosition-vPxW);\
float gR=1.-clamp(dot(gN,gEye),0.,1.),gFr=.04+.96*(gR*gR)*(gR*gR),skB=1.-uNight*.42;\
if(gRf>.5){\
float sl=.7+.3*sin(pu.y*56.)*aa,tr=clamp(bandShare(gUV.y+.1,.2,gFw.y)+bandShare(gUV.x+.05,.1,gFw.x),0.,1.);\
diffuseColor.rgb=mix(vec3(.145,.165,.192)*sl,vec3(.24,.265,.3),tr)+uSkyTint*.18*gFr*skB*sl;\
gSr=mix(.35,.28,tr);\
gSm=mix(.58,.46,tr);\
gPm=0.;\
}\
else{\
float mm=1.,sm=1.,sh=1.;\
vec3 spC=vec3(.11,.13,.16),glT=vec3(.12,.21,.32),skT=vec3(.36,.52,.68);\
if(gs==0){\
mm=S(.04,.08,pu.x)*S(.04,.08,1.-pu.x);\
sm=S(.14,.18,pu.y)*S(.015,.04,1.-pu.y);\
spC=mix(vec3(.095,.102,.112),vec3(.21,.22,.235),step(.92,pu.x)+step(pu.x,.08));\
glT=vec3(.105,.132,.162);\
skT=vec3(.40,.45,.51);\
gSr=.38;\
gSm=.48;\
}\
else if(gs==1){\
float gy=max(gFw.y*.5,.012);
float sill=fl==0.?.052:.18;
sm=S(sill-gy,sill+gy,pu.y)*(1.-S(.941-gy,.941+gy,pu.y));
sh=1.-.18*S(.82,.94,pu.y);
spC=vec3(.039,.077,.089);
glT=vec3(.053,.154,.156);
skT=vec3(.31,.58,.60);
gSr=.28;
gSm=.24;\
}\
else if(gs==2){\
float bp=abs(fract(vMapUv.x*.5)-.5);\
mm=(1.-S(.41,.44,bp))*mix(1.,S(.018,.04,pu.x)*S(.018,.04,1.-pu.x),aa);\
sm=S(.19,.23,pu.y)*S(.02,.05,1.-pu.y);\
sh=1.-.26*S(.88,.96,pu.y);\
spC=mix(vec3(.14,.115,.095),vec3(.07,.06,.052),step(.41,bp));\
glT=vec3(.12,.11,.095);\
skT=vec3(.46,.42,.36);\
gSr=.4;\
gSm=.38;\
}\
else if(gs==3){\
mm=S(.04,.08,pu.x)*S(.04,.08,1.-pu.x)*mix(1.,S(.1,.2,fract(pu.x*2.)),aa*.82);\
sm=S(.2,.24,pu.y)*S(.03,.06,1.-pu.y);\
spC=vec3(.34,.36,.39)*(.92+.14*S(0.,.22,pu.y));\
glT=vec3(.08,.11,.15);\
skT=vec3(.42,.5,.58);\
gSr=.34;\
gSm=.5;\
}\
else{\
float b3=1.-step(.5,mod(fl,3.));\
mm=mix(1.,S(.015,.035,pu.x)*S(.015,.035,1.-pu.x),aa);\
sm=S(mix(.12,.22,b3),mix(.15,.25,b3),pu.y)*S(.015,.035,1.-pu.y);\
spC=mix(vec3(.078,.088,.102),vec3(.175,.192,.215),b3);\
glT=vec3(.084,.112,.148);\
skT=vec3(.36,.42,.50);\
gSr=.36;\
gSm=.45;\
}\
gPm=mix(mm*sm,.68,gLod)*gWm;\
float light=fract(float(t45Cell(vMapUv).x)*.7+fl*.618);
vec3 gSk=mix(skT,mix(vec3(dot(uSkyTint,vec3(.3,.59,.11))),uSkyTint,.52),.46)*skB;
vec3 pane=mix(glT,gSk*(.62+.56*S(-.16,.4,-gEye.y)),clamp(.22+gFr*.76,0.,.94))*sh;
vec3 steel=spC*(.92+.12*light);
// The pressure bow displaces only the reflection. The mullions,
// blinds and interiors stay aligned with the original storey grid.
vec2 bay=floor(gUV);
float variation=pxH(bay+vec2(13.4,5.1));
vec2 bow=pu-.5;
paneTilt=bow*(.003+.011*dot(bow,bow))*(.62+variation)*(1.-gLod);
pane*=mix(vec3(.86,.89,.96),vec3(1.07,1.058,1.03),variation);
// The enclosed balconies of apartment blocks: the chunk worker gives them this one tint and rows .2 to .96.
bool home=vT45<256.&&vMapUv.y>.19&&vMapUv.y<.97&&abs(bc.r-.78)+abs(bc.g-.85)+abs(bc.b-.92)<.004;
if(uTrace>1.5){
float floorTone=pxH(vec2(bay.y,17.));
float grey=dot(pane,vec3(.25,.6,.15));
float elevation=pxH(vec2(floor(vPxW.y/3.8),floor(vPxW.x*.016)+floor(vPxW.z*.016)));
pane=mix(pane,vec3(grey),.26+.16*floorTone);
pane*=mix(vec3(.86,.93,.97),vec3(1.1,1.045,.94),elevation);
vec2 strip=min(pu,1.-pu);
float gasket=home?0.:1.-S(.006,.02+gFw.x,strip.x);
float headShadow=S(.82,.99,pu.y);
float shade=(1.-gLod)*(1.-S(.04,.16,max(gFw.x,gFw.y)));
pane*=1.-shade*(.29*headShadow+.46*gasket);
}
#ifdef USE_ROUGHNESSMAP
gProbeUV=glassUV(gEye,gN,vPxW,pu,fl)+paneTilt*vec2(.31,.60)+(vec2(variation,pxH(bay+vec2(41.3,7.9)))-.5)*vec2(.016,.05)*(1.-gLod)*(1.-uNight);
gTint=vec4(skT,gFr);
gReflect=vec3(1.);
#else
gReflect=skyGlass(gEye,gN,vPxW,skT,gFr,aa,fl+pu.y);
#endif
gReflect*=(.8+.25*light)*(1.-gLod*(home?1.:mix(.3,1.,uNight)));
// Every pane sits a little out of true, so the reflection breaks into facets. Low floors mirror the street, high ones the sky.
float day=1.-uNight,storey=fl+pu.y;
if(!home)gReflect*=mix(1.,(.72+.56*pxH(bay+vec2(3.7,29.1)))*mix(.72,1.45,S(2.,24.,storey)),day);
/* balcony sashes */
if(home){
// One flat after the other instead of a ribbon of glass: a wide living room sash, a bedroom sash, the louvre of the
// outdoor unit and painted wall between them. Neighbours are mirrored around their shared wall, the back of a block has
// smaller windows. The bearing of a wall picks flat width and proportions, so the blocks of a complex agree.
// Every edge is a box filter over the pixel: far away the bays melt into their mean and do not shimmer.
// Widths, shares and colours are estimated (추정). One unit across is a pane of about 1.6 m.
// public/props/apt-blocks.js puts the party wall fins on the same lines, so wide comes from whole numbers only.
vec2 bearing=floor(abs(gN.xz)*97.+.5);
float plan=pxH(bearing+vec2(3.7,8.1)),wide=5.+mod(bearing.x+bearing.y*2.,3.),unit=floor(vMapUv.x/wide);
float s=vMapUv.x-unit*wide,w=max(gFw.x,.002),hw=max(gFw.y,.002);
if(mod(unit,2.)>.5)s=wide-s;
bool back=gN.z<-.3;
// living room from a.x to a.y, bedroom from a.z to a.w, louvre from b.x to b.y
vec4 a=back?wide*vec4(.10,.34,.56,.78):vec4(.17,wide*(.50+.06*fract(plan*7.)),0.,wide-.82);
if(!back)a.z=a.y+.24;
vec2 b=back?vec2(wide-.62,wide-.26):vec2(wide-.72,wide-.22);
vec4 at=clamp((s-a)/w+.5,0.,1.);
vec2 lv=clamp((s-b)/w+.5,0.,1.);
float living=at.x-at.y,bed=at.z-at.w,slats=lv.x-lv.y;
float room=s>.5*(a.y+a.z)?1.:0.;
// The height of the floor in metres names the flat. It is the same all over one strip.
float rise=clamp(dot(vx,yx)/max(dot(vx,vx),1e-12),1.2,2.6),row=floor((vPxW.y-(vMapUv.y-.2)*rise)/1.5+.37);
float own=pxH(vec2(unit*3.+11.,mod(row,512.)*7.+plan*50.)),two=pxH(vec2(unit*5.+room*2.+29.,mod(row,512.)*3.+plan*70.));
float lod=S(.10,.42,w);
// Sash frames: white or silver aluminium, some bronze. A leaf is about 0.9 m wide.
float from=room>.5?a.z:a.x,span=room>.5?a.w-a.z:a.y-a.x,leaves=max(2.,floor(span/.58+.5));
float leaf=span/leaves,d=abs(fract((s-from)/leaf+.5)-.5)*leaf;
float post=clamp((.026-d)/w+.5,0.,1.)*min(1.,.052/w);
vec2 e=vec2(.2+.045,.96-.035),ry=clamp((vMapUv.y-e)/hw+.5,0.,1.);
float glass=(living+bed)*(ry.x-ry.y),sash=(living+bed)*(1.-(1.-post)*(ry.x-ry.y));
glass*=1.-post;
vec3 metal=own<.56?vec3(.63,.635,.62):own<.80?vec3(.34,.35,.355):vec3(.085,.062,.048);
metal=mix(metal,vec3(.45,.45,.44),lod);
float up=clamp((vMapUv.y-.2)/.76,0.,1.),in1=(s-from)/span;
// Behind the glass: sheer curtains, a blind let down part of the way, one curtain drawn, or nothing.
float end=.15+.6*fract(two*13.7),soft=hw*1.3+.01;
float veil=two<.17?1.:two<.40?S(end-soft,end+soft,up):two<.58?1.-S(end-w/span,end+w/span+.01,fract(own*9.)<.5?in1:1.-in1):0.;
vec3 cloth=fract(two*31.)<.6?vec3(.36,.355,.335):fract(two*31.)<.85?vec3(.27,.245,.205):vec3(.16,.19,.205);
cloth*=(two>=.17&&two<.40?1.:.92+.10*sin(s*42.)*(1.-S(.02,.07,w)))*(.80+.25*up);
veil=mix(veil,.36,lod);
cloth=mix(cloth,vec3(.30,.293,.27),lod);
vec3 look=pane*mix(vec3(.88,1.02,1.),vec3(1.05,1.,.94),own)*(.72+.42*fract(own*17.));
look=mix(look,cloth*(1.-.62*uNight),veil*.62*(1.-.55*gFr));
// The slab above and the wall beside shade what lies behind them.
float hood=1.-.38*S(.70,.96,vMapUv.y);
look*=hood;
float line=abs(fract((vMapUv.y-.2)*19.)-.5)*2.;
vec3 fins=vec3(.47,.47,.455)*mix(.56,mix(.30,.86,S(.25,.6,line)),1.-S(.012,.04,hw));
vec3 wall=vec3(.70,.69,.665)*(.95+.08*pxH(vec2(row,unit)))*(1.-.16*S(.72,.96,vMapUv.y));
float solid=clamp(1.-glass-sash-slats,0.,1.);
diffuseColor.rgb=wall*solid+look*glass+metal*(1.-.25*S(.7,.96,vMapUv.y))*sash+fins*hood*slats;
gPm=glass*(1.-.72*veil)*gWm;
gReflect*=glass*(1.-.30*veil)*hood;
gSr=mix(.46,.88,clamp(solid+.5*slats,0.,1.));
gSm=.05;
paneTilt*=glass;
}else
/* /balcony sashes */
if(gs==1){
vec3 pitch=max(gFw.xyy,vec3(.002));
vec3 width=vec3(.09,.022,.022);
vec3 dist=abs(pu.xyy-(fl==0.?vec3(0.,.035,.775):vec3(0.,.055,.195)));
vec3 cover=max(vec3(0.),min(min(width,pitch),.5*(width+pitch)-min(dist,1.-dist)))/pitch;
vec2 detail=1.-S(vec2(.18,.09),vec2(.46,.27),gFw);
float joint=cover.x*detail.x;
float rails=(cover.y+cover.z)*detail.y;
float open=(1.-joint)*(1.-rails);
gPm*=open;
diffuseColor.rgb=mix(steel,pane,gPm)*(1.-.60*joint)+vec3(.26,.266,.252)*rails;
gReflect*=1.27*mix(.74,1.,gPm)*mix(.14,1.,open);
gTrim=vec3(.078,.083,.084)*rails*(1.-.96*uNight);
}else{
float top=1.-S(.0,.058,abs(pu.y-.965));
float frame=1.-S(.002,.017+gFw.y*.5,abs(pu.y-.27));
float mullion=1.-S(.001,.021+gFw.x*.5,min(pu.x,1.-pu.x));
float fine=1.-S(.05,.18,max(gFw.x,gFw.y));
float bar=frame*fine*min(1.,.02/max(.001,gFw.y));
float seal=max(mullion*min(1.,.052/max(.001,gFw.x)),top)*fine;
gPm*=1.-.9*bar;
steel=mix(steel,vec3(.056,.065,.067),bar*.74);
float edge=1.-S(.001,.022+gFw.y*.5,abs(pu.y-.285));
diffuseColor.rgb=mix(steel,pane,gPm)*(1.-.4*seal)+vec3(.106,.11,.114)*(edge*.8+top*.37)*fine;
gReflect*=mix(.15,1.,gPm)*(1.-.75*max(seal,bar));
}
/* office skins */
// Each tower has its own skin by day: glass tint, opaque panels in front of the floor slabs, and piers every second or third bay.
// Shares and colours are estimated. The panels end at the painted rail, so the bars of tower-fins.js close them.
if(!home&&vT45>=256.&&day>.01&&fl>0.){
int id=t45Cell(vMapUv).x;
// steps of the golden ratio keep neighbours, which follow each other in the tile, apart in tone and panel
float skin=fract(float(id)*.754878+.35),dye=fract(float(id)*.618034),beat=t45Sample(id,-41,-31);
if(gs!=1&&gs!=2){
vec3 glassDye=dye<.30?vec3(1.02,1.01,.97):dye<.48?vec3(.80,1.,1.2):dye<.64?vec3(.80,1.07,1.02):dye<.76?vec3(1.15,.98,.80):dye<.90?vec3(1.28,1.27,1.25):vec3(.58,.6,.64);
glassDye=mix(vec3(1.),glassDye,day);
// Clear, bronze, silver and smoked glass is grey in itself, only the blue and green panes colour the sky they show.
float ash=(dye<.30?.62:dye<.48?.12:dye<.64?.3:.78)*day;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.21,.72,.07))),ash);
gReflect=mix(gReflect,vec3(dot(gReflect,vec3(.21,.72,.07))),ash);
diffuseColor.rgb*=glassDye;
gReflect*=glassDye;
}
// aluminium, white panel, granite, dark metal, back-painted glass, or none: the glass runs past the slab
vec4 face=skin<.24?vec4(.40,.415,.43,.35):skin<.40?vec4(.60,.60,.585,.05):skin<.56?vec4(.41,.385,.345,0.):skin<.68?vec4(.075,.08,.088,.3):vec4(diffuseColor.rgb*1.35+.035,.1);
if(gs==2&&skin<.40)face=vec4(.30,.265,.225,0.);
float tall=gs==1?.195:.27;
float slab=skin<.84?bandShare(gUV.y,tall,gFw.y):0.;
// ribbon windows on a third of them: the panel also hangs down from the slab above
if(fract(skin*17.)<.34&&skin<.68)slab=max(slab,bandShare(gUV.y+.24,.24,gFw.y));
float every=beat<.40?0.:beat<.70?2.:3.,wide=skin>=.40&&skin<.56?.36:.24;
float pier=every<1.||gs==2||skin>=.68&&skin<.84?0.:bandShare((gUV.x+.5*wide)/every,wide/every,gFw.x/every);
float cover=(1.-(1.-slab)*(1.-pier))*day;
// a dirty upper edge below the rail, and panels that never match exactly
float grime=1.-.16*S(.4,1.,pu.y/tall)*(1.-gLod)*step(pu.y,tall);
vec3 plate=face.rgb*(.94+.12*pxH(bay+vec2(19.3,2.6)))*grime;
diffuseColor.rgb=mix(diffuseColor.rgb,plate,cover);
gReflect*=1.-(skin>=.68?.55:.92)*cover;
gTrim*=1.-cover;
gPm*=1.-cover;
gSr=mix(gSr,.62,cover);
gSm=mix(gSm,face.a,cover);
}
/* /office skins */
// Brushed metal cap, gasket and contact shade on the existing grid.
// Work from the bay rather than a new world grid to avoid double frames.
float closeUp=home?0.:1.-S(.022,.093,max(gFw.x,gFw.y));
if(closeUp>.001){
if(uTrace>1.5){
// Narrow deposits collect under the top seal and above the sill.
float run=pxH(vec2(floor(pu.x*28.),variation));
float film=S(.60,.94,run)*(1.-S(.18,.8,1.-pu.y))*(1.-S(.009,.035,gFw.x));
glassDust=(.22*film+.51*(1.-S(.0,.086,abs(pu.y-.28)))+.18*(1.-pu.y))*gPm*closeUp;
paneTilt+=vec2(pu.x-.5,.5-pu.y)*(.018*variation*closeUp);
}
float edgeX=pu.x<.5?pu.x:pu.x-1.;
float post=gs==1?.045:gs==2?.028:gs==4?.024:.058;
float border=abs(edgeX)-post;
float px=max(.002,gFw.x*.48);
float rubber=1.-S(.005,.011+px,abs(border));
float bevel=1.-S(.003,.011+px,abs(edgeX+post-.014));
float shadow=(1.-S(.012,.066,border))*S(-.003,.012,border);
float rail=1.-S(.001,.016+gFw.y*.42,abs(pu.y-.949));
float lip=max(rubber*min(1.,.012/px),rail);
float visible=max(lip,bevel*min(1.,.01/px))*closeUp;
float block=(.5*shadow+.62*lip)*closeUp;
diffuseColor.rgb*=1.-block;
diffuseColor.rgb+=vec3(.205,.217,.22)*bevel*closeUp*min(1.,.01/px);
gPm*=1.-.95*visible;
// Reveal the aluminium return on the side facing the camera.
float facing=dot(gEye.xz,vec2(gN.z,-gN.x));
float returnWidth=.012+.037*abs(facing);
float side=S(.0,.01,border)*(1.-S(returnWidth,returnWidth+px,border));
side*=closeUp*S(-.13,.09,sign(edgeX)*facing);
float seat=1.-S(.012,.09,1.-pu.y);
float recess=closeUp*seat*(1.-rail);
// Partly drawn roller shades one layer behind the exposed glass.
// Mask off the opaque slab, top rail and the night room schedule.
float blindEnd=.17+.65*fract(variation*5.19);
// Back wall sits behind the mullions. A shared floor shade keeps
// adjacent bays related while vertical partitions move with parallax.
float facingRoom=max(.32,dot(gN,gEye));
float sideRay=dot(gEye.xz,vec2(gN.z,-gN.x))/facingRoom;
float backX=pu.x-.38*sideRay;
float recessLight=S(.03,.23,min(backX,1.-backX));
float room=closeUp*gPm*(1.-gFr)*(1.-uNight);
if(uTrace>1.5 && room>.01){
// Adjacent half-bays share the same office behind their mullion.
vec2 coord=gUV*vec2(.5,1.);
vec2 slope=vec2(sideRay,gEye.y/facingRoom);
float seed=pxH(floor(coord)+vec2(9.71,7.5));
vec3 interior=officeInterior(fract(coord),slope,seed,max(px,gFw.y));
diffuseColor.rgb*=mix(vec3(1.),interior,.75*room);
}else{
diffuseColor.rgb*=1.-room*(1.-recessLight)*.31;
}
float screenY=pu.y-.097*gEye.y/max(.32,dot(gN,gEye));
float cover=S(blindEnd-gFw.y,blindEnd+gFw.y+.004,screenY);
float curtain=step(.62,variation)*step(.5,abs(fl))*gPm*(1.-uNight)*closeUp*(1.-gFr);
float weighted=curtain*cover;
float hem=1.-S(.004,.014+gFw.y,abs(screenY-blindEnd));
vec3 fabric=mix(vec3(.15,.166,.165),vec3(.27,.244,.202),light);
diffuseColor.rgb=mix(diffuseColor.rgb,fabric*(1.-.58*hem),weighted*.61);
gReflect*=1.-weighted*.31;
diffuseColor.rgb*=1.-.46*recess;
diffuseColor.rgb=mix(diffuseColor.rgb,steel*.43,side);
gReflect*=1.-block;
gReflect*=1.-max(.8*side,.52*recess);
}}}}
#endif
