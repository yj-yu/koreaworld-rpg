
/* Wet asphalt is as dark by lamp light as by day: road.1 eases the wet darkening by .35 at night, which left a rained-on road pale grey under the lamps. Restore the day ratio (.78 film, .66 puddle) before the night light reads the colour. */
diffuseColor.rgb*=1.-uNight*uWet*rdAsp*(1.-rdSn)*mix(.09,.15,rdPud);
/* Rained-on paving blocks and kerbs: porous concrete soaks water and reads about a third darker (road.1 alone took off 13 %, so the pavement looked dry beside a wet road). .26 film to .32 pooled is an estimate; with road.1 the wet block is about .64 of dry. */
if(isWalk>.5)diffuseColor.rgb*=1.-uWet*(1.-rdSn)*mix(.26,.32,rdPud);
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
vec2 vd=rdV.xz/rdH,wP=vR01L.xz;\
/* wet night streaks: each far light is mirrored at its own bearing from the eye, so the streak is a column on screen that runs toward the viewer and moves with the viewer, not a patch fixed to the road.\
   Slope s of the wet surface spreads the mirror image by 2s up and down but only 2s*sin(elevation) sideways (glitter path geometry), which is why low far lights give long thin streaks and near high lamps short wide ones.\
   Bearings, elevations and colours of the lights are a hash (estimate), not the real lamps; the stones of the road break the streak up close; lights differ in strength (.25 to 1, estimate) so the streaks do not read as an even comb; slope spread .10 in a puddle to .19 on a thin film over the stones is an estimate. */\
float rip=(trN(r03(wP,1.35,1024.))-.5)*.72+(trN(r03(wP,4.2,1024.))-.5)*.26*aaS;\
float az=atan(vd.y,vd.x)*.159155,el=clamp(-rdV.y/rdL,0.,1.),sd=mix(.19,.10,rdPud),sh=mix(.88,(.64+.52*trN(r03(wP,2.6,1024.)+11.))*clamp(1.+2.6*stGrain,.4,1.8),aaS);\
for(int ly=0;ly<2;ly++){\
  float nc=ly==0?52.:88.,u=az*nc,cf=fract(u),c0=(u-cf)*.731+float(ly)*17.3;\
  float h1=trH(vec2(c0,3.7)),h3=trH(vec2(c0,21.4)),ch=trH(vec2(c0,33.3));\
  if(trH(vec2(c0,9.1))>(ly==0?.72:.58))continue;\
  float b=ly==0?.045/(1.-.85*h3):.012/(1.-.85*h3),w=sd*b+(ly==0?.006:.009);\
  float dA=(cf-.25-.5*h1)*(6.28318/nc)+rip*w*(ly==0?1.5:1.1),dE=(el-b)/sd;\
  float st=exp(-dA*dA/(w*w)-dE*dE)*S(0.,.1,min(cf,1.-cf));\
  if(st<.001)continue;\
  vec3 lc=ly==0?mix(vec3(1.,.68,.26),vec3(.82,.90,1.),S(.52,.78,ch)):ch<.22?vec3(1.,.10,.06):ch<.62?mix(vec3(1.,.48,.18),vec3(1.,.78,.40),ch*2.5-.55):ch<.96?vec3(.80,.90,1.):vec3(.15,1.,.55);\
  float pw=fract(h1*13.7+ch*7.1);\
  nRef+=lc*st*sh*(.25+.75*pw*pw)*(ly==0?2.7:1.9);\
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

