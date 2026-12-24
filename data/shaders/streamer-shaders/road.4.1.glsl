
/* Wet asphalt is as dark by lamp light as by day: road.1 eases the wet darkening by .35 at night, which left a rained-on road pale grey under the lamps. Restore the day ratio (.64 film, .52 puddle) before the night light reads the colour. */
diffuseColor.rgb*=1.-uNight*uWet*rdAsp*(1.-rdSn)*mix(.16,.24,rdPud);
/* Rained-on paving blocks and kerbs: porous concrete soaks water and reads about a third darker (road.1 alone takes off 22 %, so the pavement looked dry beside a wet road). .18 film to .24 pooled is an estimate; with road.1 the wet block is about .64 of dry. */
if(isWalk>.5)diffuseColor.rgb*=1.-uWet*(1.-rdSn)*mix(.18,.24,rdPud);
/* Soaked blocks: with the film above a wet face is about .44 of dry, uneven from block to block, and the joints hold water after the faces have shed it (about .31). Wet to dry albedo near one half for porous concrete follows Lekner and Dorf 1988 (https://doi.org/10.1364/AO.27.001278); .24, its .2 spread and .2 for the joints are estimates. */
if(isWalk>.5)diffuseColor.rgb*=(1.-wetHere*(1.-rdSn)*(.24+.2*(mac-.5)))*(1.-.2*wetHere*(1.-rdSn)*clamp(-9.*walkHeight,0.,1.));
if(uNight>.3){
  float wash=S(.30,.93,uNight);
  float rdFill=rdDet>=9.5?1.:0.;
  if(rdDet>1.5&&rdDet<5.5)rdFill=mix(.70,.52,rdWet)*(1.-.25*rdSn);
  // Sky glow on asphalt and paint, on top of the ground fill every surface takes (environment.js groundFill). At .049,.055,.071 an
  // unlit carriageway read 54 on screen, blue, beside 30 to 33 for a yard with the fill alone, and Gangnam-daero under its lamps 76
  // against 35 to 69 on a night photograph (https://commons.wikimedia.org/wiki/File:Gangnam-daero.jpg). Now 39 and 60. The wide road
  // term of road.1 (ambient) came down with it. Estimates (추정).
  rdSpill+=vec3(.015,.017,.021)*(.43+.65*mac)*rdFill;
  // From the air: alleys and pavements beyond the reach of the placed alley lamps (estimate, one weak lamp every 35 m or so).
  if(rdDet<.5){
    float away=S(120.,260.,length(vR01W-cameraPosition))*S(20.,90.,cameraPosition.y-vR01W.y),lane=trN(r03(vR01L.xz,1./19.,1024.)+3.7);
    rdSpill+=vec3(1.,.74,.48)*(away*(.10+.95*lane*lane));
  }
  // Light that paving takes back from lit walls and windows beside it, lamp or no lamp. Fitted when lamps were four times as strong
  // (street-glow.js STRENGTH 18): unlit paving read 49 to 56, as bright as asphalt under an alley lamp. Half of it leaves unlit
  // paving at 42 to 48, just above unlit asphalt (estimate, 추정).
  vec3 bounce=mix(vec3(.046,.0315,.0215),vec3(.0335,.0395,.0505),mac)*isWalk;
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

