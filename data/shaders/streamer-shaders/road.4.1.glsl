
if(uNight>.3){
  float wash=S(.30,.93,uNight);
  float rdFill=rdDet>=9.5?1.:0.;
  if(rdDet>1.5&&rdDet<5.5)rdFill=mix(.70,.52,rdWet)*(1.-.25*rdSn);
  rdSpill+=vec3(.049,.055,.071)*(.43+.65*mac)*rdFill;
  // From the air: alleys and pavements beyond the reach of the placed alley lamps (estimate, one weak lamp every 35 m or so).
  if(rdDet<.5){
    float away=S(120.,260.,length(vR01W-cameraPosition))*S(20.,90.,cameraPosition.y-vR01W.y),lane=trN(r03(vR01L.xz,1./19.,1024.)+3.7);
    rdSpill+=vec3(1.,.74,.48)*(away*(.10+.95*lane*lane));
  }
  vec3 bounce=mix(vec3(.092,.063,.043),vec3(.067,.079,.101),mac)*isWalk;
  totalEmissiveRadiance+=wash*(rdSpill*(.18+diffuseColor.rgb*5.6)+bounce*diffuseColor.rgb*2.);
}
totalEmissiveRadiance+=rdStud*S(.12,.65,uNight)*1.45;\
if(rdWet>.01&&rdAsp>.1){\
vec3 rdV=vR01W-cameraPosition;\
float rdL=max(length(rdV),1e-3),rdH=max(length(rdV.xz),1e-3),rdFr=rdFresnel,aaS=1.-S(.14,.75,rdFw);\
vec3 nRef=vec3(0.);\
if(uNight>.15){\
vec2 vd=rdV.xz/rdH,vp=vec2(-vd.y,vd.x),wP=vR01L.xz;\
float rip=(trN(r03(wP,1.35,1024.))-.5)*.72+(trN(r03(wP,4.2,1024.))-.5)*.26*aaS;\
for(int ly=0;ly<2;ly++){\
  float sp=ly==0?14.5:9.2;\
vec2 off=ly==0?vec2(0.):vec2(4.7,3.1),gv=r03(wP+off,1./sp,1024.);\
  vec2 c0=floor(gv),cf=fract(gv),lp=(c0+.32+.36*vec2(trH(c0+off),trH(c0+off+19.7)));\
  float ce=S(0.,.18,min(min(cf.x,1.-cf.x),min(cf.y,1.-cf.y)));\
  vec2 dL=(gv-lp)*sp;\
float dP=dot(dL,vp)+rip*(ly==0?.82:.58),dG=dot(dL,vd);\
  float st=exp(-dP*dP/(ly==0?.78:.40)-dG*dG/(ly==0?18.:9.))*ce;\
  if(st<.001)continue;\
float sh=mix(.88,.64+.52*trN(vec2(dP*2.2,dG*2.8+mac*3.)),aaS);\
  vec2 cK=r03(vec2(0.),1./sp,10240.)-r03(vec2(0.),1./sp,1024.);\
float ch=trH((c0+1024.*floor(cK/1024.+.5))*1.7+off+7.3);\
  vec3 lc=ly==0?mix(vec3(1.,.68,.26),vec3(.82,.90,1.),S(.52,.78,ch)):mix(vec3(1.,.48,.18),vec3(1.,.78,.40),S(.35,.75,ch));\
  nRef+=lc*st*sh*(ly==0?1.45:.96);\
}\
nRef+=mix(vec3(1.,.68,.30),vec3(.55,.72,.92),trN(r03(wP,.06,1024.)))*.09*rdPud;\
}\
totalEmissiveRadiance+=(nRef*(.26+.74*rdFr)*(.28+.72*rdPud)*S(.15,.72,uNight))*rdWet*rdAsp*(1.-rdSn);\
}
/* shop spill */
float shopPaving=isWalk;
if(uNight>.24&&abs(rdDet)<.005&&vR01N.y>.95&&vColor.r>.17)shopPaving=smoothstep(.24,.55,uNight)*smoothstep(.045,.245,abs(vRdUv.x));
if(shopPaving>.001)shopContact(vR01W,shopPaving*(1.-rdSn*.6),diffuseColor.rgb,totalEmissiveRadiance);
/* /shop spill */

