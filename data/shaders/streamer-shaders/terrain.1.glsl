for(int i=0;i<16;i++){\
vec4 a=uHo[i*2],b=uHo[i*2+1];\
vec2 d=vTrW.xz-a.xy;\
if(b.x>0.&&abs(dot(d,a.zw))<b.x&&abs(dot(d,vec2(-a.w,a.z)))<b.y)discard;\
}\
// tFld: farmland (cover 11) is the only ground with red and green both nearly twice its blue. Its yellow patches are soil, never paving.
vec3 tN=normalize(vTrN);\
float wB=vColor.b-max(vColor.r,vColor.g),w0=S(.004,.078,wB),tW=w0*mix(S(.94,.99,tN.y),1.,S(.068,.085,wB)),tG=clamp((vColor.g-max(vColor.r,vColor.b))*9.,0.,1.),tGs=1.-S(.04,.25,length(fwidth(vTrL.xz))),tGq=tG+(trN(r03(vTrL.xz,.6,1024.))*.7+trN(r03(vTrL.xz,2.3,1024.)+5.1)*.3-.5)*mix(.006,.04,S(.1,.15,vColor.r-vColor.b))-.5,tGw=max(fwidth(tGq),1e-4),tGx=(tG=mix(tG,clamp(tGq/tGw+.5,0.,1.),tGs*step(.02,tG)*step(tG,.98))),tFld=S(1.82,1.9,vColor.g/max(vColor.b,.001))*S(1.8,1.87,vColor.r/max(vColor.b,.001)),tFd=max(clamp((vColor.r-vColor.b-.12)*7.,0.,1.),tFld)*(1.-tG)*(1.-w0),tU=(1.-tG)*(1.-w0)*(1.-tFd)*(1.-tFld),tMc=mix(trFL(vTrL.xz,.032,vec2(0.)),.5,S(.6,2.,.032*length(fwidth(vTrL.xz)))),tMs=trFL(vTrL.xz,.18,vec2(31.7)),tMi=trN(r03(vTrL.xz,1.45,1024.))*.62+trN(r03(vTrL.xz,4.2,1024.)+13.1)*.38,tLw=S(.37,.54,vColor.g);\
/* paddy */
// Rice paddies and dry fields through the year. All of it is skipped in Seoul, on Jeju and on every ground but farmland, and while uPad is zero.
float padK=0.,padW=0.,padTall=0.;
if(uPad[0].z>.5&&tFld>.01&&w0<.5&&vTrW.z<430000.&&length(vTrL.xz+uR01O.xz)>13000.){
  vec2 padUv;
  float padEdge,padPx=length(fwidth(vTrL.xz));
  int look=padAt(vTrL.xz,padPx,tN.y,padUv,padEdge);
  if(look>27){
    look-=28;
    highp vec4 two=uPad[2+(look>>1)];
    highp uvec2 bits=uvec2(((look&1)==0?two.xy:two.zw)+.5);
    vec3 root=padBytes(bits.x).rgb;
    // height of the plants, contrast of the ridges, film, distance of the rows
    vec4 b=vec4(uvec4(bits.y,bits.y>>6u,bits.y>>12u,bits.y>>18u)&63u)/63.;
    float inside=mix(clamp((padEdge-.7+.8*(tMi-.5))/max(padPx,.06)+.5,0.,1.),.95,S(6.,24.,padPx));
    padK=tFld*(1.-w0)*S(.93,.96,tN.y)*inside;
    vec3 field=root*root;
    float pitch=max(b.w*2.4,.2),ridge=abs(fract(padUv.y/pitch)-.5)*2.,fine=1.-S(.09,.42,padPx/pitch);
    field*=1.+b.y*(.62*(.5-ridge)+.34*(tMi-.5))*fine;
    field*=1.+b.z*(.4-.7*(1.-S(.5,.65,ridge)))*fine;
    field*=.9+.2*tMs;
    field*=1.-.4*S(.3,.8,b.x)*(1.-S(25.,55.,distance(vTrW,cameraPosition)));
    diffuseColor.rgb=mix(diffuseColor.rgb,field,padK);
    padTall=b.x;
    tG*=1.-padK;
    tGq-=2.*padK;
    tFd=max(tFd,padK);
    tU*=1.-padK;
  }else if(look>=0){
    highp uvec4 pair=uPadLook[look>>1];
    highp uvec2 bits=(look&1)==0?pair.xy:pair.zw;
    vec4 a=padBytes(bits.x),b=padBytes(bits.y);
    // Dikes and tracks keep the grass and soil of the farmland around them. From afar they only thin the colour of the plain.
    float inside=mix(clamp((padEdge-.55+.3*(tMi-.5))/max(padPx,.06)+.5,0.,1.),.93,S(6.,24.,padPx));
    padK=tFld*(1.-w0)*S(.985,.997,tN.y)*inside;
    vec3 field=a.rgb*a.rgb;
    // Rows 30 cm apart, and the straw that a combine drops every 1.8 m, both along the paddy.
    field*=1.+.4*b.x*tMi*sin(padUv.y*20.943951)*(1.-S(.03,.13,padPx));
    field*=1.+b.y*(.12-.36*S(.12,.3,abs(fract(padUv.y/1.8)-.5)+.16*(tMi-.5)))*(1.-S(.35,1.3,padPx));
    field*=1.+b.w*1.1*(tMi-.5)*(1.-S(.3,1.5,padPx));
    // Little light reaches the ground between tall plants, which stand there up to 60 m from the player (rows.js).
    field*=1.-.4*S(.3,.8,b.z)*(1.-S(25.,55.,distance(vTrW,cameraPosition)));
    diffuseColor.rgb=mix(diffuseColor.rgb,field,padK);
    padW=a.a*padK;
    padTall=b.z;
    tG*=1.-padK;
    tGq-=2.*padK;
    tFd=max(tFd,padK);
    tU*=1.-padK;
  }
}
/* /paddy */
// Soil of school yards (cover 4) fades into the paving over a whole 10 m cell. Near the viewer it gets an edge and the sand of the palace courts
// below. How far a point is on the way from paving (0) to soil (1) shows in red minus blue; its green has to fit, so farmland, sand and tartan stay out.
float yardMix=(vColor.r-vColor.b-.02)/.24,yardSoil=0.,yardPx=length(fwidth(vTrL.xz));
if(uRoadAge>.5&&yardMix>.06&&tG<.99){
  float here=(1.-S(.04,.065,abs(vColor.g-.245-.035*yardMix)))*S(.06,.14,yardMix)*(1.-w0)*(1.-tFld)*(1.-S(550.,900.,distance(vTrW,cameraPosition)));
  yardSoil=here*(1.-tG)*clamp((yardMix-.5+.05*(tMs-.5)+.02*(tMi-.5))/max(.15*yardPx,.004)+.5,0.,1.);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.25,.245,.23)/max(vColor.rgb,vec3(.01)),here);
  tFd*=1.-here;
  tU=(1.-tG)*(1.-w0)*(1.-tFd)*(1.-tFld);
}
vec3 nG=mix(vec3(.048,.056,.028),vec3(.072,.13,.04),clamp(tMc*.82+tMs*.48,0.,1.));\
nG=mix(nG,vec3(.112,.152,.07),S(.36,.76,tMc*.64+tMs*.36+tLw*.34));\
nG=mix(nG,vec3(.118,.088,.046),S(.6,.86,tMs)*(1.-tLw*.7)*.52)*(.78+.42*tMi);\
// Woods floor: dark green ground, but not farmland, whose red is about twice its blue.
float tFm=tG*(1.-S(.38,.44,vColor.g))*(1.-S(1.5,1.8,vColor.r/max(vColor.b,.001))),tCn=.5,tCf=1.-S(.5,1.6,length(fwidth(vTrL.xz*.19)));\
// Grass and its clumps count only near a green, on wet or snowy ground and at the highest level.
bool grassy=tG>0.||abs(tGq)<.23;
if(grassy||uWet>0.||uSnow>0.||uTrace>1.5)tCn=trN(r03(vTrL.xz,.19,1024.))*.55+trN(r03(vTrL.xz,.53,1024.)+3.7)*.3+trN(r03(vTrL.xz,1.6,1024.)+9.1)*.15;
nG=mix(nG,nG*mix(.8,mix(.46,1.1,S(.28,.72,tCn)),tCf)*vec3(.9,1.,1.06),tFm);\
totalEmissiveRadiance*=1.-.72*tFm;\
{\
{\
float gF2=1.-S(.04,.16,length(fwidth(vTrL.xz)));
if(gF2>.001&&grassy){
  float gm=trN(r03(vTrL.xz,8.,1024.)+trN(r03(vTrL.xz,1.9,1024.)+2.)*1.4)*.6+trN(r03(vTrL.xz,15.,1024.)+3.3)*.4;
  nG*=mix(1.,1.-.55*.5+.55*gm,gF2);
}}}
// Reconstruct a worn transition before the terrain and path colours mix.
// Keep the footpath core clear and vary its shoulder at soil and tuft scales.
if(uTrace>1.5 && abs(tGq)<.23 && tGs>.1){
  float sand=trN(r03(vTrL.xz,5.2,1024.));
  float fleck=trN(r03(vTrL.xz,24.,1024.));
  float d=tGq+.11*(sand-.5)+.064*(fleck-.5);
  float verge=1.-S(.012,.17,abs(d));
  tG=mix(tG,S(-.084,.084,d),tGs);
  tU=(1.-tG)*(1.-w0)*(1.-tFd)*(1.-tFld);
  tFm=tG*(1.-S(.38,.44,vColor.g))*(1.-S(1.5,1.8,vColor.r/max(vColor.b,.001)));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.108,.072)*(.55+.82*fleck),verge*.85*tGs);
  nG=mix(nG,vec3(.14,.11,.048)*(.62+.81*sand),verge*.82*tGs);
}
// Woods and lawn stop short of a house: a strip of poured concrete runs round its walls, as on any Korean lot, so doors and steps
// do not open onto the forest floor. Its width of about 2.8 m is an estimate. The distance comes from src/wall-map.js.
float apron=0.,apronEdge=0.;
if(uRoadAge>.5&&tG>.01&&distance(vTrW,cameraPosition)<900.){
  float fade=1.-S(600.,900.,distance(vTrW,cameraPosition));
  vec3 wallAt=surfaceRead(tWall,vTrW.xz/2000.,vec2(0.),vec2(0.));
  float wallD=wallAt.r*8.-2.;
  if(wallD<3.2){
    float edge=2.8-wallD+.22*(tMs-.5)+.1*(tMi-.5),soft=max(length(fwidth(vTrL.xz)),.02);
    apron=clamp(edge/soft+.5,0.,1.)*tG*(1.-tW)*fade;
    apronEdge=1.-S(.0,.35,edge);
    tG-=apron;
    tFm*=1.-apron;
  }
}
float groundRough=0.;
vec2 turfSlope=vec2(0.);
{
  vec2 coord=vTrL.xz*.5,dx=dFdx(coord),dy=dFdy(coord);
  float bank=tFm*S(.008,.075,1.-tN.y)*(1.-tW);
  float amount=(1.-S(.01,.055,length(abs(dx)+abs(dy))))*uTurf*tG*(1.-tW)*(1.-.38*tFm);
  if(amount>.001){
    mat2 rot=mat2(.75,.5,-.5,.75);
    vec3 a=textureGrad(tTurf,coord,dx,dy).rgb-.502;
    vec3 b=textureGrad(tTurf,rot*coord,rot*dx,rot*dy).rgb-.502;
    float weight=.18+.56*tMi;
    float blade=mix(a.g,b.g,weight)*amount;
    nG*=clamp(1.+blade*vec3(2.45,2.1,1.55),.42,1.98);
    turfSlope=mix(a.rb,b.rb*rot,weight)*amount;
    // Exposed earth below the canopy, broken up at turf and pebble scales.
    if(bank>.002){
      float humus=S(.32,.69,.47*tCn+.31*tMs+.22*tMi+blade*.7);
      float fleck=S(.12,.29,a.g-b.g);
      vec3 earth=mix(vec3(.057,.041,.024),vec3(.16,.113,.061),tMi);
      earth*=clamp(.91+2.4*blade+.66*fleck,.4,2.);
      nG=mix(nG*(.74+.46*tCn),earth,bank*amount*humus*.92);
      turfSlope*=1.+bank*(.52+fleck);
    }
  }
  // Keep both plant layers in metres. Use different orientations so leaf
  // clumps do not repeat in lockstep with the smaller grass features.
  float footprint=max(length(dx),length(dy));
  float area=sqrt(abs(dx.x*dy.y-dx.y*dy.x));
  float closeUp=uScans*tG*(1.-tW)*(1.-S(.012,.064,max(.39*footprint,area)));
  if(closeUp>.001){
    mat2 turn=mat2(.625,.625,-.625,.625);
    vec2 sight=groundView(cameraPosition-vTrW,tN);
    SurfaceSample lawn=groundScan(vec2(0.,1.),coord,dx,dy,sight,1.32);
    SurfaceSample fall=groundScan(vec2(1.,1.),turn*coord,turn*dx,turn*dy,turn*sight,1.64);
    float canopy=clamp(.85*tFm+.46*bank,0.,1.);
    float debris=S(.41,.72,.5*tCn+.27*tMi+.23*tMs+.18*(fall.tint.r-lawn.tint.g));
    float cover=canopy*debris;
    vec3 green=mix(nG,vec3(.093,.145,.043),.43)*lawn.tint*lawn.tint;
    vec3 litter=vec3(.105,.062,.025)*fall.tint*mix(vec3(.76),fall.tint,.38);
    // Mown and sparse patches must remain visible beyond the blade LOD.
    float thin=S(.50,.74,tMs*.47+tCn*.29+tMi*.24);
    green=mix(green,vec3(.116,.092,.048)*lawn.tint,thin*.52);
    vec3 floorColor=mix(green,litter,cover);
    // Darken the gaps below the grass tips, not the entire lawn.
    float root=S(.37,.79,1.-dot(lawn.tint,vec3(.24,.59,.17)));
    floorColor*=1.-.28*root*(1.-cover);
    // Reintroduce the macro canopy shade in filtered mips.
    floorColor*=mix(1.,.7+.53*tMs,S(.009,.04,footprint));
    // Sample the same cut lawn from root to tip along the sight line.
    // Restrict relief to the existing grass mask. The path, snow, litter
    // and rocks use separate layers, including at tile boundaries.
    float blades=(1.-S(.002,.012,area))*(1.-cover)*(1.-tFm)*amount;
    if(uTrace>1.5 && blades>.001){
      vec2 gust=vec2(.003,.0015)*sin(uTime*2.1+dot(vTrL.xz,vec2(1.53398,.76699))+tMs*4.);
      vec2 parallax=clamp(sight,vec2(-2.),vec2(2.))*(.023-.015*thin);
      vec3 stalks=vec3(0.);
      float occluded=0.;
      for(int j=0;j<6;j++){
        float h=(5.5-float(j))/6.;
        vec2 patchUV=coord+h*(parallax-h*gust);
        vec3 sprig=textureGrad(tTurf,patchUV,dx,dy).rgb;
        float alpha=S(.46,.58,sprig.g-(.112+.066*thin)*h)*(.91-.25*h)*(1.-occluded);
        stalks+=alpha*mix(vec3(.29,.38,.23),vec3(1.95,1.87,1.16),h)*(.72+.56*sprig.g);
        occluded+=alpha;
      }
      floorColor*=mix(vec3(1.),stalks+vec3(.58)*(1.-occluded),blades*.85);
    }
    nG=mix(nG,floorColor*(.68+.52*tCn),closeUp*.94);
    turfSlope=mix(turfSlope,mix(lawn.slope,fall.slope*turn,cover),closeUp*.85);
    groundRough=closeUp*(mix(lawn.rough,fall.rough,cover)-.13);
  }
}
vec3 tB=mix(mix(diffuseColor.rgb,nG,tG),vec3(diffuseColor.r,min(diffuseColor.g,max(diffuseColor.r,diffuseColor.b)*1.02),diffuseColor.b)*(.85+.15*tMc)*(.9+.2*tMi),tU);\
tB=mix(tB,diffuseColor.rgb*(.92+.14*tMc)*(.94+.12*tMi),tFd);\
vec2 lotSlope=vec2(0.);
float lotAsphalt=0.,lotGroove=0.,lotWalk=0.;
{\
float tAs=(1.-S(.152,.166,max(vColor.r,max(vColor.g,vColor.b))+uRoadAge*(.014*(tMi-.5)+.012*(tMs-.5))))*step(vColor.r,vColor.b),uF=tU*(1.-S(.03,.12,length(fwidth(vTrL.xz))));\
vec2 uQ=r03(vTrL.xz,1./vec2(3.,1.5),1024.);
vec2 lotFoot=max(fwidth(vTrL.xz),vec2(.0001));
float uFw=length(lotFoot);
float uG=.5; // the car park grain below reads it too
if(uF>0.){
  uG=trN(r03(vTrL.xz,7.3,1024.))*.6+trN(r03(vTrL.xz,23.1,1024.)+5.3)*.4;
  float uSt=S(.55,.8,trFL(vTrL.xz,.41,vec2(2.3)));
  tB*=mix(1.,(.9+.2*uG)*(1.-.12*uSt)*(1.-tAs*.14*S(.62,.9,uG)),uF);
}
vec2 stUv=vTrL.xz*vec2(.5,-.5),stDx=dFdx(stUv),stDy=dFdy(stUv);
lotAsphalt=tAs;
// Land without houses, such as depots and storage yards: old asphalt and gravel in ragged fields, with the
// tracks of lorries and dry weeds. What really lies there is not known, so this is an estimate.
float bare=0.,court=0.,far=distance(vTrW,cameraPosition);
// Railway yards (cover 33 in src/chunk-format.js, dark with r / b = 1.23): crushed stone, browner under brake dust and oil.
float hue=vColor.r/max(vColor.b,1e-3),ballast=S(1.13,1.18,hue)*(1.-S(1.29,1.36,hue))*(1.-S(.16,.2,vColor.r+.03*(tMi-.5)))*tU;
// Earth of palace courts and folk villages (cover 34, scripts/paint-palace-grounds.mjs): r / b = 1.53, read only inside their grounds.
float earth=S(1.36,1.42,hue)*(1.-S(1.58,1.64,hue))*tU;
if(earth>.001)earth*=S(.0,.06,textureGrad(tLots,vTrW.xz/4000.,vec2(0.),vec2(0.)).a);
if(uRoadAge>.5&&far<900.&&tU>.01&&tAs<.5&&ballast<.5){
  // Paved squares (cover 6, green 1.2 % above red) are swept: no gravel and weeds, however few houses stand around them.
  vec4 lotAt=textureGrad(tLots,vTrW.xz/4000.,vec2(0.),vec2(0.));
  float swept=tU*(1.-S(550.,900.,far))*(1.-S(1.003,1.009,vColor.g/max(max(vColor.r,vColor.b),1e-3)));
  // Courts of palaces and tombs: raked sand of weathered granite, darker where feet have packed it. The edge is ragged, not a line.
  court=S(.27,.45,lotAt.a+.3*(tMs-.5)+.1*(tMi-.5))*swept;
  court=max(court,earth*(1.-S(550.,900.,far)));
  court=max(court,yardSoil);
  bare=S(.12,.5,lotAt.b)*swept*(1.-court);
  if(court>.001){
    // The grain is that of a scanned surface, read twice at sizes and angles that never meet, so no repeat shows and it thins
    // out by itself with distance. Drawn lattices looked woven here.
    float pack=S(.42,.62,tMs+.15*(tMi-.5)),grit=0.;
    vec2 sandX=stDx*vec2(2.,-2.),sandY=stDy*vec2(2.,-2.);
    if(uFw<.12){
      mat2 fineLay=mat2(.8,.6,-.6,.8)*1.15,wideLay=mat2(.28,.96,-.96,.28)*.31;
      float fine=readScan(vec2(0.),fineLay*r03(vTrL.xz,1.,1024.),fineLay*sandX,fineLay*sandY).tint.g-1.;
      float wide=readScan(vec2(0.),wideLay*r03(vTrL.xz,1.,1024.),wideLay*sandX,wideLay*sandY).tint.g-1.;
      grit=uScans*(3.2*fine+2.4*wide)*(1.-S(.05,.12,uFw));
    }
    if(uFw<.03){
      // Small stones, a few to the square metre, each lit on one side.
      vec2 bed=mat2(.96,.28,-.28,.96)*r03(vTrL.xz,6.,1024.)+1500.,cel=floor(bed);
      float pick=trH(cel+7.);
      vec2 off=bed-cel-.25-.5*vec2(trH(cel+19.),trH(cel+43.));
      float size=.05+.09*fract(pick*37.);
      grit+=step(.8,pick)*(1.-S(size*.7,size,length(off)))*(.35+4.*off.x+.8*(fract(pick*91.)-.5))*(1.-S(.006,.025,uFw));
    }
    // Faint strokes of the broom.
    vec2 stroke=mat2(.8,-.6,.6,.8)*r03(vTrL.xz,1.,1024.)+1500.;
    grit+=.09*(trN(stroke*vec2(.45,9.)+tMs*2.)-.5)*(1.-pack)*(1.-S(.02,.06,uFw));
    tB=mix(tB,mix(vec3(.305,.262,.202),vec3(.235,.197,.148),pack)*(.86+.2*tMc+.1*tMi)*(1.+.6*grit),court);
  }
  if(bare>.001){
    float old=S(.40,.45,tMc+.2*(tMs-.5)+.07*(tMi-.5));
    float way=abs(trN(r03(vTrL.xz,.023,1024.))-.5),ruts=(1.-S(.004,.012+.02*uFw,abs(way-.017)))*(1.-S(1.,4.,uFw));
    vec3 yard=mix(vec3(.80,.77,.71)*(.78+.44*tMi),vec3(.42,.43,.45)*(.84+.32*tMs),old);
    yard*=1.-.24*ruts*(.4+tMi);
    tB=mix(tB,tB*yard,bare);
    float weeds=S(.52,.64,tMs+.25*(tMi-.5))*(1.-.75*old);
    tB=mix(tB,vec3(.19,.165,.095)*(.7+.6*tMi),.7*weeds*bare);
    lotAsphalt=max(tAs,bare*old);
  }
}
float aged=step(.5,uRoadAge);
// Sealed lots leave out the picture of the city ground, whose slabs and hard-edged stains showed through. Fine stone and dust
// take its place, bleached in broad fields.
// The rim between two covers is a dark mix of both colours: lift it to the tone of the ground outside.
if(aged>.5){
  float rim=clamp(.205/max(max(vColor.r,vColor.b),.12),1.,1.6);
  tB*=mix(1.,rim,tU*(1.-max(max(tAs,court),ballast))*(1.-S(1.24,1.3,hue)));
  if(tAs>.001){
    float chip=uFw<.022?(trN(r03(vTrL.xz,61.,1024.))-.5)*(1.-S(.006,.022,uFw)):0.;
    tB=mix(tB,vColor.rgb*vec3(.95,.97,1.)*(.8+.28*tMc+.2*(tMi-.5)+.1*(tMs-.5))*(1.+.62*chip+.34*(uG-.5)*uF),tAs);
  }
}
if(ballast>.001){
  float grit=1.-S(.01,.06,uFw),bank=(trN(r03(vTrL.xz,5.,1024.))-.5)*(1.-S(.06,.25,uFw)),lump=trN(r03(vTrL.xz,23.,1024.))-.5,chip=trH(floor(r03(vTrL.xz,41.,1024.)+lump))-.5;
  vec3 bed=mix(vec3(.122,.108,.094),vec3(.09,.076,.062),S(.35,.7,tMs))*(.88+.24*tMi);
  tB=mix(tB,bed*(1.+grit*(.7*chip+.9*lump)+.5*bank),ballast);
}
float paving=uStreetGrain*uF*(1.-tAs)*(1.-ballast)*(1.-aged)*(1.-earth)*(1.-yardSoil);
// The same ground at any distance, for the snow that feet pack on it.
lotWalk=tU*(1.-tAs)*(1.-ballast)*(1.-earth)*(1.-yardSoil);
if(paving>.001){
  float paver=textureGrad(tStreetGrain,stUv,stDx,stDy).g-.502;
  lotGroove=paving*clamp(-paver*1.2,0.,1.);
  tB*=1.+paving*(.42*paver-.025);
}
// Nobody lays paving on a bank steeper than some 20 degrees: thin grass, ivy and bare soil hold it instead. An estimate, no survey.
// The normals at the grid points round off the foot of a bank, so the face itself counts for more.
float bluff=0.;
vec3 bluffN=cross(dFdx(vec3(vTrL.x,vTrW.y,vTrL.z)),dFdy(vec3(vTrL.x,vTrW.y,vTrL.z)));
if(tU>.01&&tN.y<.995){
  float level=mix(tN.y,abs(bluffN.y)/max(length(bluffN),1e-9),.75);
  bluff=tU*(1.-S(.925,.955,level+.02*(tMs-.5)+.014*(tMi-.5)))*(1.-tAs)*(1.-ballast)*(1.-max(court,earth));
}
if(bluff>.001){
  float clump=trN(r03(vTrL.xz,.53,1024.)+3.7)*.6+tMi*.4,blade=(trN(r03(vTrL.xz,15.,1024.))-.5)*(1.-S(.03,.12,uFw));
  vec3 soil=vec3(.15,.118,.08)*(.75+.5*tMi),green=mix(vec3(.046,.066,.026),vec3(.092,.1,.046),tMs)*(.75+.5*tMi);
  tB=mix(tB,mix(soil,green,S(.36,.56,clump))*(1.+.7*blade),bluff);
}
// Illustrative 750 x 375 mm stone courses on hard forecourts.
// Keep the road ribbon, parking lines and tactile guidance independent.
float lotStone=tU*(1.-tAs)*S(.82,.96,tN.y)*(1.-S(.24,1.35,uFw));
lotStone*=(1.-S(0.,.4,max(bare,max(court,earth))))*(1.-ballast)*(1.-bluff);
if(lotStone>.001){
  float mortar;
  vec3 stone;
  if(aged<.5){
    vec2 tile=uQ*4.;
    tile.x+=.5*mod(floor(tile.y),2.);
    vec2 face=vec2(.75,.375);
    vec2 gap=(.5-abs(fract(tile)-.5))*face;
    vec2 seam=clamp((.005+.5*lotFoot-gap)/lotFoot,0.,1.)*min(.014/lotFoot,vec2(1.));
    mortar=max(seam.x,seam.y);
    float detail=1.-S(.075,.44,uFw);
    float flake=trH(floor(tile))-.5;
    float course=abs(fract(uQ.y*.25)-.5)*6.;
    float border=clamp((.1875+.5*lotFoot.y-course)/lotFoot.y,0.,1.)*min(.375/lotFoot.y,1.);
    stone=vec3(1.,.983,.958)+vec3(.31,.245,.176)*flake*detail;
    stone*=1.-.39*mortar;
    stone=mix(stone,stone*vec3(.68,.72,.79),border);
  }else{
    // Laid along the walls around it (src/lot-grid.js), so the joints meet the buildings squarely.
    vec2 lot=surfaceRead(tLots,(floor(vTrW.xz/125.)+.5)/32.,vec2(0.),vec2(0.)).rg*255.;
    float turn=lot.x*.00616;
    mat2 lay=mat2(cos(turn),-sin(turn),sin(turn),cos(turn));
    vec2 at=lay*(r03(vTrL.xz,5./3.,1024.)*.6),gx=lay*(stDx*vec2(2.,-2.)),gy=lay*(stDy*vec2(2.,-2.)),foot=max(abs(gx)+abs(gy),vec2(.0001));
    vec3 dirt=surfaceRead(tRoadAge,stUv*.25,stDx*.25,stDy*.25).rgb-.502;
    float grey=dot(tB,vec3(.3,.59,.11));
    tB=mix(tB,vec3(grey)*vec3(1.01,1.,.975),.55*lotStone);
    // Crystals of flamed granite and the sand in concrete, a few centimetres down to millimetres.
    float fleck=uTrace<.5||uFw>.02?0.:(trN(r03(vTrL.xz,71.,1024.))-.5)*(1.-S(.006,.02,uFw))+(trN(r03(vTrL.xz,190.,1024.))-.5)*(1.-S(.002,.007,uFw));
    if(lot.y>.5&&lot.y<1.5){
      // Concrete poured in bays of 3 m with sawn joints. It cracks from the corners and stays dark where water sits.
      vec2 gap=(.5-abs(fract(at/3.)-.5))*3.;
      mortar=.8*max(ageLine(gap.x,.008,foot.x),ageLine(gap.y,.008,foot.y));
      float split=uFw<.12?surfaceRead(tRoadAge,at/3.7,gx/3.7,gy/3.7).g*S(.44,.62,tMs):0.;
      float sat=S(-.04,.3,-dirt.b-.5*dirt.r+.3*(tMi-.5));
      stone=vec3(1.05,1.03,.985)*(1.+.26*fleck)*(1.-.5*mortar)*(1.+.5*dirt.r+.25*dirt.b)*(1.-.16*sat)*(1.-.6*split);
    }else{
      // The two noise bands already resolve the grains. Threshold them
      // smoothly so a chip does not fill a whole square at close range.
      if(uTrace>.5&&uFw<.008)fleck+=.42*S(-.12,.42,fleck)*(1.-S(.002,.008,uFw));
      // Blocks around houses. Granite 600 x 300 mm, or 300 mm squares, one kind for a few streets of offices.
      // Rough granite of the palace courts (public/app-ext/lot-lay.js): wide uneven slabs, some cut short, with open joints.
      bool rough=lot.y>2.5;
      float kind=rough?2.:lot.y>1.5?0.:1.+step(.36,trH(floor(vTrW.xz/430.)+vec2(17.,3.)));
      if(rough)at=at.yx*.7+.05*vec2(trN(at*.9),trN(at*.9+7.));
      vec4 profile;
      vec2 slab=pavers(at,kind,rough?foot.yx*.7:foot,profile);
      if(rough){tB*=vec3(1.34,1.27,1.14);slab.x=1.+(slab.x-1.)*1.5;}
      if(!rough){
        lotSlope=(profile.zw*lay)*lotStone*(.84+.44*profile.y);
        slab.x*=(1.+profile.x*(.46-.63*slab.y))*(1.+.27*profile.y);
      }
      mortar=slab.y;
      stone=vec3(slab.x*(1.+.29*fleck)*(1.-.5*slab.y)*(1.+.46*dirt.r+.3*dirt.b));
    }
  }
  tB*=mix(vec3(1.),stone,lotStone);
  lotGroove=max(lotGroove,lotStone*mortar);
}
float pL=0.;
if(tAs>.001){
float pR=vColor.b/max(vColor.r,1e-3),pT=clamp(floor((pR-1.001)*750.+.5)/16.,0.,1.)*1.5707963;\
vec2 pD=vec2(cos(pT),sin(pT)),pP=r03(vTrL.xz,vec2(1.),1024.);\
float pU=dot(pP,pD),pW=mod(dot(pP,vec2(-pD.y,pD.x)),16.),pDu=(.5-abs(fract(pU/2.5)-.5))*2.5;
pL=max(clamp((.06+uFw*.5-pDu)/uFw,0.,1.)*step(pW,10.),clamp((.06+uFw*.5-abs(pW-5.))/uFw,0.,1.))*min(.12/uFw,1.)*tAs*step(1.0005,pR)*uF;
// Engines drip where they stop: a soft dark spot in some stalls, none alike
if(aged>.5&&uFw<.3){
  vec2 bay=vec2(floor(pU/2.5),floor(pW/5.));
  float drip=trH(bay+floor(pP/64.)),reach=length(vec2(mod(pU,2.5)-1.25-.5*(drip-.5),(mod(pW,5.)-1.3-1.4*step(5.,pW))*.8))+.35*(tMi-.5);
  tB*=1.-.34*tAs*step(1.0005,pR)*step(pW,10.)*S(.35,.9,drip)*(1.-S(.1,.75,reach));
}
}
tB=mix(tB,vec3(.6,.6,.56),pL);\
// The foot of walls: the building hides half the sky there, rain splashes soot and soil against it, and moss and dry weeds
// hold on where nobody walks. The distance to the wall comes from src/wall-map.js.
if(uRoadAge>.5&&far<900.&&tU>.01){
  vec3 wallAt=surfaceRead(tWall,vTrW.xz/2000.,vec2(0.),vec2(0.));
  float wallD=wallAt.r*8.-2.,here=tU*(1.-S(600.,900.,far));
  if(wallD<4.&&here>.001){
    float rag=wallD+(tMs-.5)*.9+(tMi-.5)*.35;
    float footDirt=1.-S(-.1,.8+.9*tMs,rag),footShade=1.-S(-.6,4.,wallD);
    tB*=1.-here*(.38*footDirt+.3*footShade);
    float moss=(1.-S(.05,.3,rag))*S(.5,.68,tMs)*(1.-ballast);
    tB=mix(tB,vec3(.075,.078,.045)*(.6+.8*tMi),.55*moss*here);
  }
}
}\
{\
float kP=length(fwidth(vTrL.xz)),kD=tGq/tGw*kP,kB=S(-.23,-.17,kD)*(1.-S(-.05,-.01,kD))*(1.-S(.06,.16,kP))*tGs*tU;\
// Edging stones of about a metre, laid end to end: a joint between them and a dark line where the soil begins. The joints count along the axis the edge follows most.
vec2 kX=dFdx(vTrL.xz),kY=dFdy(vTrL.xz);
float kE=vColor.g-vColor.r,kU=dFdx(kE),kV=dFdy(kE);
vec2 kN=abs(kU*vec2(kY.y,-kY.x)-kV*vec2(kX.y,-kX.x));
if(kB>.001){
  float run=kN.x>kN.y?vTrL.z:vTrL.x,stone=floor(run),gap=abs(fract(run)-.5),fine=1.-S(.012,.05,kP);
  float joint=S(.5-.008-kP,.5-.004,gap)*fine,foot=S(-.075,-.03,kD)*fine;
  float tone=.9+.2*trH(vec2(stone,floor(vTrL.x*.02)+7.));
  tB=mix(tB,vec3(.235,.23,.218)*tone*(.86+.2*tMi)*(.96+.08*tMc)*(1.-.5*joint)*(1.-.45*foot),kB);
}
}\
float tRk=max(max((1.-S(.72,.9,tN.y+(tMc-.5)*.07))*(1.-tU),(1.-S(.58,.74,tN.y+(tMc-.5)*.05))*tU)*(1.-w0)*(1.-tFd),(1.-S(.86,.945,tN.y))*S(.58,.78,tMc)*tG*.65);\
float gAlt=S(65.,118.,vTrW.y),gHi=S(210.,430.,vTrW.y),gM=gAlt*(1.-S(.91,.94,tN.y))*(1.-w0)*(1.-tFd)*clamp(max(1.-S(.71,.885,tN.y+(tMc-.5)*.07),(1.-S(.82,.915,tN.y+(tMc-.5)*.045))*S(.42,.74,tMc+gHi*.3)),0.,1.);\
// Seoul's low wooded hills keep their trees on steep ground too (seoulRock in src/streamer.js), so rock needs a cliff there.
float woodLow=(1.-S(240.,430.,vTrW.y))*(1.-S(15500.,17500.,max(abs(vTrW.x),abs(vTrW.z))))*clamp((length(vTrW.xz+vec2(1800.,2050.))-800.)/300.,0.,1.);
float tFs=mix(1.,max(1.-S(mix(.6,.34,woodLow),mix(.76,.48,woodLow),tN.y+(tMc-.5)*.08),S(mix(210.,240.,woodLow),430.,vTrW.y)),tFm);
gM*=tFs;\
// Jeju: the cones and the coast are turf over scoria and tuff. No pale granite there below Hallasan's cliffs, only on what is steeper than some 50 degrees.
float tJj=mix(1.,1.-S(.5,.66,tN.y+(tMc-.5)*.08),step(430000.,vTrW.z)*(1.-S(1100.,1400.,vTrW.y)));gM*=tJj;
tRk*=tFs*tJj;\
// Only cut faces from meter-seams have horizontal normals. On an
// upright surface the usual ground projection would stretch one
// texel all the way up. Illustrative stone courses, not survey data.
if(tN.y==0.&&tRk>.99){
  vec2 run=vec2(dot(abs(tN.zx),vTrL.xz),vTrW.y);
  vec2 px=max(fwidth(run),vec2(.001));
  vec2 cell=run*vec2(1.,2.);
  cell.x+=.5*mod(floor(cell.y),2.);
  vec2 edge=(.5-abs(fract(cell)-.5))*vec2(1.,.5);
  vec2 line=(1.-smoothstep(vec2(.005),vec2(.005)+px,edge))*min(vec2(1.),.012/px);
  float farEdge=max(px.x,px.y);
  float block=(trH(floor(cell))-.5)*(1.-S(.06,.36,farEdge));
  float sand=(trN(run*45.)-.5)*(1.-S(.006,.029,farEdge));
  float stain=trN(run*vec2(1.,.25));
  tB=vec3(.435,.421,.392)*(.91+.19*stain+.27*block+.42*sand)*(1.-.6*max(line.x,line.y));
  tRk=0.;gM=0.;
}
// The grain of rock is worked out only where rock shows: flat city ground has none.
float jointLip=0.,fissure=0.,feldspar=0.,basin=0.;
float tSt=.5,tCk=1.,gEx=.5,gBn=.5,gGr=.5,gJw=0.,gJf=0.,gJn=0.,gFr=0.,gCr2=0.,gRn=0.;
if(tRk>0.){
  tSt=.5+.5*sin(vTrW.y*1.15+trFL(vTrL.xz,.09,vec2(0.))*5.2);
  tCk=S(.04,.18,abs(trN(r03(vTrL.xz,.28,1024.)+vec2(vTrW.y*.14,-vTrW.y*.11))-.5));
}
// Kilometres away one pixel spans metres of rock. Its grain would only sparkle there, so it settles on its mean and costs nothing.
float gPx=length(fwidth(vec3(vTrL.x,vTrW.y,vTrL.z))),gFar=S(2.,6.,gPx);
if(max(gM,tRk)>0.&&gFar<1.){
  gEx=trFL(vTrL.xz,.055,vec2(vec2(vTrW.y*.025,-vTrW.y*.02)));
  gBn=.5+.5*sin(vTrW.y*.65+gEx*6.8+ridgeNoise(r03(vTrL.xz,.16,1024.))*2.4);
  // Shear the two scales in opposite directions and rotate the fine grid.
  // Integer coefficients preserve the 1024-cell repeat across origin shifts.
  vec2 fineRock=mat2(1.,1.,-1.,1.)*r03(vTrL.xz,5.6,1024.)+vec2(vTrW.y*3.4,-vTrW.y*2.1);
  float mineral=ridgeNoise(r03(vTrL.xz,1.9,1024.)+vec2(-vTrW.y*.64,vTrW.y*.7));
  gGr=mix(mineral,ridgeNoise(fineRock+vec2(.87,-.63)*mineral),.32*(1.-S(.04,.17,gPx)));
  // Break up the strata. Expose short joints on weathered patches only.
  gJw=vTrW.y*.32+trFL(vTrL.xz,.08,vec2(0.))*2.1+.14*mineral;
  gJf=fract(gJw);
  gJn=(1.-S(.015,.085,abs(gJf-.5)))*S(.43,.71,.54*gEx+.46*mineral);
  float split=ridgeNoise(r03(vTrL.xz,.32,1024.)+vec2(vTrW.y*.22,-vTrW.y*.18));
  float vein=ridgeNoise(r03(vTrL.xz,.92,1024.)+vec2(-vTrW.y*.65,vTrW.y*.52));
  gFr=S(.45,.76,vein)*(1.-S(.01,.064,abs(split+.17*mineral-.54)));
  gCr2=S(.46,.81,split)*(1.-S(.015,.07,abs(vein+.13*mineral-.52)));
  gRn=S(.46,.78,trFL(vTrL.xz,.32,vec2(vec2(vTrW.y*.018,-vTrW.y*.015)))*.65+trN(r03(vTrL.xz,.95,1024.)+vec2(vTrW.y*.035,vTrW.y*.025))*.35)*(1.-S(.84,.915,tN.y));
  if(uTrace>1.5){
    // Long dipping sheets cross the shorter splits. Use the existing
    // mineral field to weather their edges without repeated horizontal lines.
    vec2 dip=r03(vTrL.xz,.016,1024.);
    float shelf=fract(vTrW.y*.091+dip.x+dip.y+.31*gEx+.046*split+.011*mineral)-.5;
    float span=S(.24,.57,.6*split+.4*gEx);
    float rim=1.-S(.008,.04+.033*gPx,abs(shelf));
    float edge=S(-.09,-.014,shelf)*(1.-S(-.014,.016,shelf));
    float joint=1.-S(.005,.024+.018*gPx,abs(split+.035*mineral-.54));
    fissure=max(rim*span,.52*joint*S(.39,.69,vein))*(1.-S(.26,1.25,gPx));
    jointLip=edge*span*(1.-S(.18,1.18,gPx));
    basin=S(.4,.78,.44*split+.34*gEx+.22*vein+.24*fissure+.12*gRn);
    float detail=1.-S(.012,.068,gPx);
    if(detail>.001){
      vec2 chip=r03(vTrL.xz,38.,1024.)+vec2(vTrW.y*22.,-vTrW.y*17.);
      feldspar=(trN(chip+mineral)-.5)*detail;
    }
  }
}
vec4 gLines=mix(vec4(gJn,gFr,gCr2,gRn),vec4(.05,.1,.1,.2),gFar);
gEx=mix(gEx,.5,gFar);gBn=mix(gBn,.5,gFar);gGr=mix(gGr,.5,gFar);gJn=gLines.x;gFr=gLines.y;gCr2=gLines.z;gRn=gLines.w;
float gMs=S(.02,.24,gM)*(1.-S(.32,.68,gM))*(.45+.55*tG)*(.5+.5*tMs),gLdg=gM*S(.56,.88,tN.y)*S(.04,.16,gJf)*(1.-S(.2,.38,gJf)),trSn=uSnow*(1.-w0)*clamp(S(.45,.88,tN.y+(tMc-.5)*.14)*(1.-max(tRk,gM)*.88)*(.75+.25*tMs)+gLdg*.72,0.,1.);\
/* wood */
// Trees hold and shade the snow of the cold heights: patches on the floor, whole cover only while it snows.
trSn*=mix(1.,.12+.6*S(.5,.7,tMs*.6+tCn*.4),tFm*(1.-uSnow));
/* /wood */
// Days after a fall the cover breaks up: the lawn keeps it longest, paved ground keeps scraps. Frost whitens grass, hardly any stone.
if(uSnow>.001&&uSnowAge!=0.){
  if(uSnowAge<0.)trSn*=mix(.22,1.5,tG)*(.55+.9*tMi);
  else{
    float px=length(fwidth(vTrL.xz)),near=1.-S(.01,.05,px);
    float rag=(trN(r03(vTrL.xz,6.7,1024.))-.5)*.12*(1.-S(.04,.16,px))+((trN(r03(vTrL.xz,29.,1024.))-.5)*.12+(trN(r03(vTrL.zx,71.,1024.))-.5)*.1)*near;
    float hold=uSnow*mix(.4,1.25,tG)-(tCn*.6+tMc*.3+tMi*.1)+.14+rag;
    trSn=mix(trSn,min(1.,trSn/max(uSnow,.05))*S(-.05+.03*near,.06-.03*near,hold)*(.82+.18*S(0.,.2,hold)),uSnowAge);
  }
}
// A wind-polished face sheds snow before a sheltered ledge does.
float exposed=max(gM,tRk)*(1.-w0)*step(1.5,uTrace);
trSn*=1.-exposed*clamp(.52*(1.-S(.58,.92,tN.y))+.46*fissure+.3*basin-.32*jointLip,0.,.94);
vec3 gCol=mix(vec3(.16,.164,.162),vec3(.345,.322,.288),clamp(gBn*.48+gEx*.26+gGr*.26,0.,1.));\
gCol*=(.74+.48*gGr)*mix(1.,.44,gRn*.85)*(1.-.52*gJn)*(1.-.36*gFr)*(1.-.22*gCr2);\
gCol+=vec3(.045,.042,.036)*S(.52,.62,gJf)*(1.-S(.62,.76,gJf))*(1.-gRn*.7);\
vec3 gMsC=mix(vec3(.058,.076,.028),vec3(.112,.078,.034),tMs)*(.78+.42*tMi);\
/* wood */
float woodBare=step(2.,uSgT.x),woodFall=(1.-woodBare)*clamp(uSgA*2.857,0.,1.);
if(tFm>.001){
  // Oak leaves of past autumns cover the floor in every season. Moss, sedge and soil show in patches.
  float px=length(fwidth(vTrL.xz)),near=1.-S(.03,.12,px);
  float tone=clamp(dot(tB,vec3(.3,.55,.15))*13.,.4,1.9);
  float leaf=trN(r03(vTrL.xz,11.,1024.))*.55+trN(r03(vTrL.xz,23.,1024.)+4.7)*.45;
  vec3 litter=mix(vec3(.092,.062,.04),vec3(.172,.123,.082),tMi*.5+tMs*.5);
  litter=mix(litter,litter*mix(vec3(.45,.4,.36),vec3(1.5,1.52,1.56),leaf),near);
  litter=mix(litter,vec3(.07,.05,.034)*(.7+.6*tMi),S(.62,.82,tCn)*.6);
  tB=mix(tB,litter*mix(1.,tone,.55),tFm*mix(mix(.62,.9,woodFall),.95,woodBare)*(1.-.45*(1.-woodBare)*S(.5,.72,tMs)));
}
/* /wood */
if(apron>.001){
  // Bays with sawn joints, stained by rain and by soil that washes over the edge.
  float px=length(fwidth(vTrL.xz)),near=1.-S(.02,.12,px);
  vec2 bay=mat2(.8,-.6,.6,.8)*(r03(vTrL.xz,1./3.,1024.)),gap=(.5-abs(fract(bay)-.5))*3.;
  float joint=(1.-S(.006,.014+px,min(gap.x,gap.y)))*near;
  float sand=(trN(r03(vTrL.xz,61.,1024.))-.5)*(1.-S(.006,.022,px));
  vec3 slab=vec3(.272,.262,.243)*(.8+.22*tMc+.2*tMi)*(1.+.4*sand)*(1.-.5*joint)*(1.-.22*S(.5,.75,tMs));
  slab=mix(slab,vec3(.115,.09,.062)*(.7+.6*tMi),apronEdge*S(.3,.62,tMi*.6+tMs*.4)*.85);
  tB=mix(tB,slab,apron);
}
float wetHere=S(0.,.4,uWet*1.4-1.+clamp(.5+3.2*(tCn-.5),0.,1.));
vec3 tL=mix(tB,mix(vec3(.14,.135,.128),vec3(.3,.29,.27),tSt*.64+tMi*.36)*(.66+.34*tCk),tRk);\
tL=mix(tL,gMsC,gMs*.84);\
tL=mix(tL,gCol,gM);\
if(exposed>.001){
  vec3 crystal=mix(vec3(.74,.81,.87),vec3(1.08,.96,.87),S(.28,.68,.7*gEx+.3*gGr));
  float ledge=S(.5,.84,tN.y)*basin*S(.32,.8,basin+.36*gGr);
  vec3 face=tL*crystal*(.89+.58*(gGr-.5)+.84*feldspar);
  face=mix(face,vec3(.078,.087,.047)*(.58+.73*tMi),.76*ledge);
  tL=mix(tL,face*(1.-.63*fissure)*(1.+.24*jointLip),exposed);
}
tL=mix(tL,mix(vec3(.038,.048,.034),vec3(.062,.072,.052),tMc)*(.82+.34*tMi),S(0.,.65,w0));\
// Feet pack the snow on the paved ground of the city as they do on a pavement (road.1.1): wide trodden stretches turn grey and
// flat while it still lies white where few walk. No count of footfall is at hand here: where the stretches lie is noise and
// their tone is that of the pavement's trodden snow, an estimate (추정) by eye from winter photographs. Lawns, soil and yards stay white.
float trTread=trSn*lotWalk*(1.-tG)*(1.-max(gM,tRk))*S(.3,1.,uSnow)*S(.4,.54,trN(r03(vTrL.xz,.23,1024.)+2.3)*.7+trN(r03(vTrL.xz,1.3,1024.)+6.1)*.3)*(.7+.3*tMi);
tL=mix(tL*mix(1.,mix(.78,.62,gM),wetHere*(1.-w0)*(1.-.35*uNight)),mix(WSN,vec3(.385,.385,.38)*mix(vec3(1.),vec3(.78,.78,.8),uNight),mix(.62,.44,uNight)*trTread)*(.94+.12*tMi)*(1.-.16*trTread),trSn);\
/* wood */
float canopyK=0.;
vec3 crownN=vec3(0.);
{
  float away=length(cameraPosition-vTrW);
  // Lanes, yards and the shade between houses are not drawn far off. Their mean tone there is
  // an estimate by eye, so that the city does not stand on pale, empty ground.
  tL*=mix(vec3(1.),vec3(.55,.58,.62),tU*(1.-w0)*(1.-max(gM,tRk))*(1.-trSn)*(1.-uNight)*S(900.,2000.,away));
  if(uTrace>1.5){
    // North-facing folds retain moisture. Thin soils expose warmer dry
    // grass on ridges, while sheltered hollows collect darker green turf.
    float shelter=S(.24,.8,.48*tMc+.32*tMs+.2*tCn-.32*tN.z);
    float clearGround=(1.-trSn)*(1.-w0)*(1.-woodBare);
    float grass=tG*(1.-tFm)*(1.-max(gM,tRk))*clearGround;
    tL*=mix(vec3(1.),mix(vec3(.91,.84,.72),vec3(.47,.77,.68),shelter),grass*(1.-woodFall));
    // Reduce direct light through forest gaps before distant crowns take
    // over. Keep bare rock visible on steep, exposed faces.
    float rock=max(gM,tRk);
    float under=tFm*(1.-rock)*(1.-S(300.,690.,away));
    float cover=S(.15,.82,.42*tMc+.34*tCn+.24*tMs);
    tL*=mix(vec3(1.),vec3(.57,.69,.60)*(1.-.46*cover),under*clearGround);
    float granite=rock*(1.-w0)*(1.-trSn);
    vec3 coolStone=mix(vec3(.81,.83,.85),vec3(.43,.52,.49),shelter);
    tL*=mix(vec3(1.),coolStone*(.84+.24*gEx),granite);
  }
  canopyK=tFm*S(400.,760.,away)*(1.-.9*max(tRk,gM));
  if(canopyK>.002){
    float px=length(fwidth(vTrL.xz))/7.5,fine=1.-S(.2,.75,px);
    float stand=S(.5,.66,trFL(vTrL.xz,.0061,vec2(3.1))+.1*(tN.y-.9)+.0002*vTrW.y);
    float share=mix(.07,.72,stand),pine=share;
    vec2 pick=vec2(.5);
    vec3 dome=vec3(0.,0.,.62);
    if(fine>.002){dome=crowns(r03(vTrL.xz,1./7.5,1024.),pick);pine=mix(share,step(pick.y,share),fine);}
    float clump=trN(r03(vTrL.xz,.041,1024.)),v=mix(.5,pick.x,fine)*.65+clump*.35;
    vec3 oak=mix(vec3(.03,.056,.016),vec3(.07,.104,.03),v);
    vec3 gold=mix(mix(vec3(.118,.041,.016),vec3(.158,.078,.023),S(.2,.55,v)),vec3(.066,.074,.026),S(.58,.8,v));
    oak=mix(oak,gold,woodFall);
    oak=mix(oak,mix(vec3(.056,.046,.038),vec3(.1,.081,.065),v),woodBare);
    vec3 tree=mix(oak,mix(vec3(.02,.04,.021),vec3(.036,.062,.03),v),pine);
    float gap=mix(.36,.58,woodBare*(1.-pine));
    tree*=mix(.86,mix(gap,1.16,S(0.,.85,dome.z)),fine)*(.86+.28*tMc);
    float white=trSn*mix(.5,.42,pine)*mix(.8,S(.35,.95,dome.z),fine);
    tree=mix(tree,WSN*.9,white);
    if(uTrace>1.5){
      // Shade the overlap between neighbouring crowns, not the tips.
      float gapShade=(1.-S(.03,.78,dome.z))*fine;
      tree*=mix(vec3(1.),vec3(.69,.76,.82),gapShade*(1.-white));
    }
    tL=mix(tL,tree*mix(1.,.72,wetHere),canopyK);
    crownN=vec3(dome.x,0.,dome.y)*fine*mix(.95,.6,woodBare)*canopyK;
  }
}
/* /wood */
// The open sea outside Seoul has its own look, further down.
vec4 seaS=vec4(0.);
float seaK=0.,seaRough=.2,seaWet=0.;
if(uSea[0].w>0.&&vTrW.y<3.){seaS=seaAt(vTrW.xz);seaK=seaS.w*(1.-S(1.6,2.8,vTrW.y));}
vec3 wFo=vec3(0.);\
float wX=0.,wZ=0.,wD=0.,wM=S(.06,.72,tW),wA=1.-S(.3,.8,length(fwidth(vTrL.xz))*.37);\
if(wM>.001&&seaK<1.){\
wD=exp(-length(cameraPosition-vTrW)*.0017)*wA;\
float h0=trWvL(vTrL.xz,uTime),wh=(h0*2.-.93)*wA;\
wX=(h0-trWvL(vTrL.xz+vec2(.45,0.),uTime))*3.2*wD;\
wZ=(h0-trWvL(vTrL.xz+vec2(0.,.45),uTime))*3.2*wD;\
float wF=.04+.96*pow(1.-clamp(dot(normalize(vec3(wX,1.,wZ)),normalize(cameraPosition-vTrW)),0.,1.),3.4);\
vec3 wC=mix(vec3(.014,.025,.026),mix(vec3(.009,.018,.02),vec3(.02,.036,.038),clamp(.5+.45*wh,0.,1.)),S(.25,.92,tW));\
tL=mix(tL,mix(wC,mix(uSkyTint,vec3(dot(uSkyTint,vec3(.3,.59,.11))),.88)*vec3(.9,1.03,1.)*mix(.15,.06,uNight),min(wF*.6,.66)),wM);\
float fN=trN(r03(vTrL.xz,.32,1024.)+vec2(uTime*.04,-uTime*.03)),fB=S(.02,.3,wM)*(1.-S(.45,.9,wM)),fW=S(.62,.92,fract(wM*1.6+uTime*.09+fN*.5))*S(0.,.3,wM)*(1.-S(.8,1.,wM))*S(.35,.65,fN),fo=clamp(fB*(.45+.55*fN)+fW*.6,0.,1.)*wA*(1.-S(1.5,2.2,vTrW.y)*(1.-S(3.6,4.2,vTrW.y)));\
tL=mix(tL,vec3(.62,.64,.62),fo*.8);\
wFo=uNight*(vec3(.05,.055,.06)*fo+wM*(1.-fo)*min(wF,.85)*(uSkyTint*1.2+vec3(.018,.012,.006)));\
}\
/* ice */
// Ice on inland water (public/nature/lake-ice.js). The map of the sea is free there: uSea[0] holds the corner and 1 / width of the ice map, below 0 for on.
if(uSea[0].w<0.&&uSea[0].w>-1.5&&wM>.001){
  vec2 iq=(vTrW.xz-uSea[0].xy)*uSea[0].z+.5/192.,ie=abs(iq-.5);
  float inMap=1.-S(.44,.49,max(ie.x,ie.y));
  if(inMap>0.){
    vec2 l=vTrL.xz;
    float ip=length(fwidth(l)),fineI=1.-S(.5,2.,ip),cm=textureGrad(tSea,iq,vec2(0.),vec2(0.)).r*50.*inMap;
    // Springs, currents and wind leave it uneven: the edge of the ice is ragged and holes stay open a little longer
    float big=trN(r03(l,.021,1024.)),mid=trN(r03(l,.11,1024.)+4.7),grit=trN(r03(l,1.9,1024.));
    float ice=S(.5,2.2,cm+(big*.65+mid*.35-.5)*min(cm,5.)*1.5)*S(.02,.2,wM);
    if(ice>0.){
      // Thin ice is clear and dark, thick ice grey with bubbles, and old snow lies on it in drifts
      float thick=S(2.,16.,cm),snowI=S(.48,.78,big*.55+mid*.33+.12*grit+.30*thick-.10)*S(4.,11.,cm);
      vec3 clear=mix(vec3(.045,.066,.072),vec3(.30,.36,.38),thick*(.65+.35*mid));
      // Cracks: long white seams where two sheets work against each other, finer ones between them
      vec2 bend=vec2(mid,trN(r03(l,.11,1024.)+19.3));
      float seam=abs(2.*trN(r03(l+bend*9.,.017,1024.)+7.1)-1.),hair=abs(2.*trN(r03(l+bend*3.,.09,1024.)+2.3)-1.);
      float wide=.0035+ip*.012,crack=max(1.-S(wide*.4,wide*1.6,seam),fineI*.7*(1.-S(.006,.022,hair)))*S(3.,8.,cm);
      vec3 iceC=mix(clear,vec3(.56,.62,.64),crack*.75);
      iceC=mix(iceC,vec3(.66,.69,.72)*(.93+.12*grit),snowI);
      float iF=.04+.96*pow(1.-clamp(normalize(cameraPosition-vTrW).y,0.,1.),4.);
      iceC=mix(iceC,mix(uSkyTint,vec3(dot(uSkyTint,vec3(.3,.59,.11))),.5)*mix(1.,.4,uNight),min(iF,.6)*(1.-.85*snowI));
      tL=mix(tL,iceC,ice);wFo*=1.-ice;wX*=1.-ice;wZ*=1.-ice;
      wM*=1.-ice*mix(.45,1.,snowI);
    }
  }
}
/* /ice */
/* beach sand */
// Sand (cover 8) close up: trodden hollows, footprints, wind ripples where nobody walks, grains, and a line of shells and weed that the last
// high water left. uSea[5]: tone of the beach one is at (public/beach/index.js), w 0 none, 1 sand, 2 pebbles. All of it is estimated.
// Its colour tells it from other ground. Towards the sea it runs over into the blue of the water: there the map of the sea says that the shore is sand.
vec2 sandSlope=vec2(0.);
float sandK=0.,ebb=0.;
vec3 beach=vec3(.34,.285,.2);
if(vColor.r>vColor.b&&uSnow<.99){
  float rb=vColor.r/max(vColor.b,.001),gb=vColor.g/max(vColor.b,.001);
  sandK=S(1.71,1.79,rb)*(1.-S(1.93,2.1,rb))*(1.-S(1.62,1.74,gb))*S(1.44,1.5,gb)*S(.2,.28,vColor.r)*(1.-w0);
}
if(seaK>.001&&seaS.x>-20.&&seaS.x<6.){
  float t=clamp((.46-vColor.r)/.445,0.,1.);
  vec2 off=abs(vColor.gb-vec2(.39-.342*t,.25-.115*t));
  sandK=max(sandK,(1.-S(.03,.07,max(off.x,off.y)))*S(.35,.7,seaS.z)*(1.-S(1.8,3.,vTrW.y)));
}
if(uSea[5].w>.5)beach=uSea[5].rgb;
if(uSea[4].w>.5&&seaK>.001){vec4 fl=flatAt(vTrW.xz);ebb=S(.02,.2,fl.w)*S(-.04,.08,1.-fl.x-uSea[4].x)*(1.-S(.86,1.,uSea[4].x));}
if(sandK>.001){
  vec2 l=vTrL.xz;
  float px=length(fwidth(l)),inland=seaK>.001?-seaS.x:30.,close=1.-S(.05,.2,px),fine=1.-S(.012,.05,px);
  float broad=tMc*.6+tMs*.4,dune=trN(r03(l,.09,1024.)+17.),used=S(.3,.62,trN(r03(l,.047,1024.)+5.3)*.7+.3*tMs)*S(3.,9.,inland);
  // Seen from farther off the trodden parts are a shade darker, in patches as wide as a few steps
  float patches=trN(r03(l,.8,1024.)+11.)*.6+trN(r03(l,.27,1024.))*.4;
  vec3 col=beach*(.8+.3*broad)*mix(vec3(1.),vec3(.97,1.,1.05),S(.35,.75,dune))*(1.+(patches-.5)*.3*(.4+.6*used)*(1.-S(.25,1.4,px)));
  if(uSea[5].w>1.5){
    // Rounded stones of 3 to 10 cm, each with a shade of its own
    if(close>.001){
      vec2 p=r03(l,13.,1024.),i=floor(p),f=p-i;float a=9.,b=9.,tone=.5;vec2 to=vec2(0.);
      for(int v=-1;v<2;v++)for(int u=-1;u<2;u++){vec2 c=vec2(float(u),float(v)),q=i+c;float n=trH(q);vec2 r=c+vec2(n,trH(q+37.))*.7+.15-f;float e=dot(r,r)*(.8+.7*trH(q+71.));if(e<a){b=a;a=e;tone=n;to=r;}else b=min(b,e);}
      float gap=S(.0,.16,sqrt(b)-sqrt(a));
      col*=mix(1.,(.62+.8*tone)*mix(.32,1.,gap),close);
      col=mix(col,vec3(.3,.29,.27)*(.7+.5*tone),step(.93,tone)*gap*close*.8);
      sandSlope=-to*1.5*close*gap;
    }
  }else{
    if(close>.001){
      vec2 p=r03(l,2.7,1024.),q=r03(l,6.3,1024.)+3.1;
      float a=trN(p),b=trN(q),e=.3;
      vec2 lump=vec2(a-trN(p+vec2(e,0.)),a-trN(p+vec2(0.,e)))+.45*vec2(b-trN(q+vec2(e,0.)),b-trN(q+vec2(0.,e)));
      float walked=.22+.78*used;
      // Trodden sand has shallow ridges, not steep rock facets. Keep a
      // little grain under the foot even where footprints overlap.
      sandSlope=lump*.92*walked*close;
      col*=1.+(a*.6+b*.4-.5)*.38*walked*close;
      // Hollows left by feet: soft bowls about a foot long that overlap, in two sizes. Loose dry sand keeps no sharp print.
      float deep=0.;
      for(int k=0;k<2;k++){
        vec2 c=k==0?r03(l,2.2,1024.):r03(l,3.3,1024.)+23.7,i=floor(c-.5);
        for(int v=0;v<2;v++)for(int u=0;u<2;u++){
          vec2 q=i+vec2(float(u),float(v));float n=trH(q+float(k)*19.),w=trH(q+41.);
          vec2 g=c-q-.5-(vec2(trH(q+7.),w)-.5)*.6;
          float t=6.2832*w,co=cos(t),si=sin(t);
          g=vec2(co*g.x+si*g.y,(co*g.y-si*g.x)*1.5);
          float r=clamp(1.-dot(g,g)*(2.4+1.6*n),0.,1.),h=r*r*S(.75-.7*used,1.,n+.25);
          deep+=h;vec2 dh=g*vec2(1.,1.5)*r*step(.001,h)*h/max(r*r,.001);
          sandSlope-=vec2(co*dh.x-si*dh.y,si*dh.x+co*dh.y)*.44*close;
        }
      }
      col*=1.-.115*min(deep,1.4)*close;
      // Ripples of the wind, 12 cm apart
      float calm=(1.-used)*S(7.,14.,inland)*S(.4,.6,dune),wave=l.x*21.+l.y*47.+9.*trN(r03(l,.6,1024.)),rip=1.-S(.02,.06,px);
      sandSlope+=vec2(.41,.91)*cos(wave)*.16*calm*rip;
      col*=1.+.05*sin(wave)*calm*rip;
      if(fine>.001){float g=trH(floor(r03(l,260.,1024.))),h=trH(floor(r03(l,140.,1024.))+9.);col*=1.+fine*((g-.5)*.3+(h-.5)*.16);col=mix(col,vec3(.55,.52,.46),fine*step(.99,g)*.3);}
    }
    // Broken shells and dry weed where the highest waves ended
    float line=abs(inland-9.-4.5*trN(r03(l,.045,1024.))+.8*trN(r03(l,.9,1024.))),bits=trN(r03(l,9.,1024.)+3.)*.55+trN(r03(l,23.,1024.))*.45;
    float wrack=(1.-S(.1,.9,line))*S(.62,.76,bits+.2*trN(r03(l,.31,1024.)))*(1.-S(.03,.16,px));
    col=mix(col,mix(vec3(.10,.085,.05),vec3(.55,.52,.46),step(.93,trH(floor(r03(l,83.,1024.))))),wrack*.6);
  }
  // Damp from the tide: darker and browner towards the water, with a ragged upper edge
  float moist=1.-S(2.5,8.5,inland+4.*(trN(r03(l,.13,1024.)+2.)-.5)+1.4*(tMi-.5));
  moist*=1.-.7*ebb;
  col*=mix(vec3(1.),vec3(.50,.46,.43),moist*(1.-.35*S(3.,8.,inland)));
  sandSlope*=1.-.75*moist;
  beach=col/mix(vec3(1.),vec3(.50,.46,.43),moist*.6);
  col*=mix(1.,.66,wetHere*(1.-moist));
  tL=mix(tL,mix(col,WSN*(.94+.12*tMi),trSn),sandK);
  sandSlope*=sandK*(1.-trSn);
}
/* /beach sand */
/* sea */
if(seaK>.001&&(wM>.001||seaS.x>-14.)){
  vec2 l=vTrL.xz;
  vec3 eye=cameraPosition-vTrW;
  float away=length(eye),foot=max(sqrt(abs(dFdx(l.x)*dFdy(l.y)-dFdx(l.y)*dFdy(l.x))),.0001),spread=length(fwidth(l));
  vec3 view=eye/away;
  float d=seaS.x,surge=seaS.y*uSea[1].w,sandy=S(.35,.7,seaS.z)*(1.-S(1.4,2.4,vTrW.y));
  // With the tide out no wave breaks at the line of high water
  sandy*=1.-ebb;
  if(sandK<=.001)beach*=(.85+.15*tMc)*(.88+.2*tMi);
  // Waves run up the sand and drain back. Neighbouring stretches of beach are out of step.
  float shift=0.,beat=0.,cover=wM,late=0.;
  if(d<120.){
    shift=2.2*trN(r03(l,.0137,1024.)+2.3)+.7*trN(r03(l,.061,1024.)+9.1);
    beat=uTime*.13+shift;
  }
  if(sandy>.001&&d<20.){
    float s=fract(beat),reach=(1.2+5.*surge)*(.75+.5*trN(r03(l,.031,1024.)+floor(beat)*7.3));
    // Keep the fingers of the run-up attached to the beach as the next
    // line arrives. The wet front rounds off into a thin contact edge.
    float tongue=trN(r03(l,2.7,1024.));
    float run=reach*S(0.,.24,s)*(1.-S(.22,1.,s))+.74*(trN(r03(l,.62,1024.)+2.4)-.5);
    run+=.17*(tongue-.5)*(1.-S(.08,.34,foot));
    float edge=d+run-.4*reach,soft=.055+.65*spread;
    float film=S(-soft,soft,edge);
    late=(1.-S(.055,.32+spread,abs(edge-.105)))*(.64+.36*tongue)*(1.-.58*S(.32,1.,s));
    cover=mix(wM,film,sandy);
    // The strip that the last waves reached stays dark until it dries.
    float damp=(1.-S(.55*reach,.8*reach+1.2,-d))*sandy;
    tL=mix(tL,beach,sandy*S(0.,.1,w0));
    float contact=(1.-S(.01,.074+spread,abs(edge+.035)))*(1.-S(.07,.32,foot));
    tL*=(1.-.49*damp*(1.-.5*film))*(1.-.35*contact*sandy);
    seaWet=.8*damp*(1.-film);
    beach*=1.-.2*damp;
    if(uTrace>1.5 && foot<.34){
      // The last crest leaves an irregular capillary front behind the
      // draining sheet. Keep grains anchored to the beach as water recedes.
      float lastReach=(1.2+5.*surge)*(.75+.5*trN(r03(l,.031,1024.)+(floor(beat)-1.)*7.3));
      float high=mix(lastReach,reach,S(.04,.34,s))*.59;
      float grit=trN(r03(l,15.7,1024.)+tongue);
      float runnel=trN(r03(l,.78,1024.)+6.2);
      float mark=d+high+.37*(runnel-.5)+.09*(tongue-.5)+.048*(grit-.5);
      float exposed=sandy*(1.-film)*(1.-S(.09,.34,foot))*(1.-trSn);
      float tide=S(-.34,.14+spread,mark);
      float seam=1.-S(.028,.144+spread,abs(mark));
      float coarse=S(.63,.85,grit)*(1.-S(.018,.081,foot));
      float residue=exposed*seam*S(.16,.75,tongue)*(.4+.6*runnel);
      tL*=1.-exposed*tide*vec3(.18,.21,.23)-residue*(.29+.38*coarse);
      tL+=vec3(.083,.072,.046)*coarse*exposed*(.24+.76*seam);
      seaWet=clamp(seaWet+exposed*(.21*tide-.48*seam-.32*coarse),0.,1.);
      // The backwash breaks into islands instead of a solid white rim.
      late*=mix(1.,.35+.65*S(.18,.76,tongue*.56+grit*.44),1.-S(.055,.28,foot));
    }
  }
  // The tide: ground above the level of the water is mud or wet sand, cut by creeks that drain it.
  float bare=0.,overM=0.,flatK=0.;vec3 mud=vec3(.1),riverBed=tL;
  if(uSea[4].w>.5&&wM>.001){
    vec4 fl=flatAt(vTrW.xz);
    flatK=fl.w*(1.-S(.96,1.,fl.x));
    if(flatK>.001){
      float big=trN(r03(l,.0057,1024.)+3.1),mid=trN(r03(l,.037,1024.)+8.7),low=S(.02,.2,fl.x);
      vec2 bend=vec2(trN(r03(l,.0131,1024.)),trN(r03(l,.0131,1024.)+5.7));
      float r1=abs(2.*trN(r03(l,.0041,1024.)+bend*.8)-1.),r2=abs(2.*trN(r03(l,.0173,1024.)+bend.yx*1.3+2.9)-1.);
      float creek=max(1.-S(.01,.05+.09*fl.x,r1),.6*(1.-S(.0,.07,r2))*S(.35,.6,big))*fl.z*low;
      float up=1.-fl.x+((big-.5)*.2+(mid-.5)*.08)*low-.26*creek,over=up-uSea[4].x;
      overM=over*uSea[4].y;
      float soft=.004+.0009*spread;
      bare=S(-soft,soft,over)*flatK;
      // Fresh out of the water it shines, higher up it dries. Hollows keep their pools.
      float fine=1.-S(.12,.7,foot),close=1.-S(.03,.15,foot),grit=mix(trN(r03(l,.83,1024.)+1.7),trN(r03(l,6.3,1024.)+2.2),.55*close),rip=mix(.5,.5+.5*sin(l.x*2.1+l.y*3.3+11.*trN(r03(l,.17,1024.))),S(.4,.65,trN(r03(l,.071,1024.)+4.4)));
      float wet=1.-S(.0,.34,over),pool=S(.46,.84,.3*mid+.35*trN(r03(l,.19,1024.)+6.1)+.35*trN(r03(l,.61,1024.)+3.3))*(.35+.65*wet);
      vec3 ooze=mix(vec3(.062,.058,.050),vec3(.112,.103,.086),clamp(.25+.5*mid+.5*S(.05,.4,over),0.,1.));
      vec3 grains=(uSea[5].w>.5?uSea[5].rgb:vec3(.34,.29,.21))*mix(vec3(.46),vec3(.86),clamp(mid*.6+.6*S(.05,.4,over),0.,1.))*mix(1.,.86+.24*rip,fine);
      mud=mix(grains,ooze,S(.25,.65,fl.y))*mix(1.,.72+.56*grit,fine)*(1.-.35*S(.05,.0,r2)*fl.z);
      // Red seepweed on the highest mud
      float weed=S(.45,.7,fl.y)*(1.-S(.03,.10,fl.x))*S(.5,.62,mix(big,mid,.45))*S(.35,.6,mix(.6,grit,fine));
      mud=mix(mud,vec3(.17,.062,.048)*(.8+.4*mid),.75*weed);
      float gleam=pow(1.-clamp(view.y,0.,1.),3.)*mix(.25,1.,pool)*(.35+.65*wet)*bare;
      mud=mix(mud,uSkyTint*vec3(.80,.84,.88)*mix(.8,.3,uNight),.5*gleam+.13*pool*bare);
      // The river side has no refracted seabed. Tint it only where
      // mud is actually exposed, and keep reflected light off dry ground.
      float mudEdge=S(0.,.1,w0);
      riverBed=mix(tL,mud,bare*mudEdge);
      tL=mix(tL,mud,flatK*mudEdge);
      wFo*=1.-bare;
      cover*=1.-bare;
      seaWet=max(seaWet,bare*(.45+.5*max(wet,pool)));
    }
  }
  // Open water: three swells from the south east, then wind waves of 9 m, 3 m and 0.8 m, each until a pixel is wider than the wave.
  float gust=trN(r03(l,.0043,1024.)+vec2(uTime*.011,-uTime*.008))*.6+trN(r03(l,.0171,1024.)+vec2(-uTime*.02,uTime*.013)+5.)*.4;
  float calm=S(-5.,30.,d)*mix(.25,1.,seaS.y),f1=1.-S(3.,9.,foot),f2=1.-S(.9,2.8,foot),f3=1.-S(.25,.8,foot);
  vec2 slope=(.62*seaSwell(l,vec2(118.,71.),.95)+.46*seaSwell(l,vec2(77.,-149.),1.11)+.3*seaSwell(l,vec2(231.,162.),1.42))*uSea[1].w*calm*S(.25,.75,gust)*1.3*(1.-S(3.,14.,foot))*(1.-S(10.,45.,spread));
  float lift=.5,tall=.35+.9*gust;
  if(f1>.001){vec3 c=seaCrest(l,vec2(.093,.141),vec2(uTime*.13,uTime*.09));slope-=c.xy*.42*tall*f1*(.35+.65*calm);lift=mix(lift,c.z,.5*f1);}
  if(f2>.001){vec3 c=seaCrest(l,vec2(.39,.31),vec2(uTime*.21,-uTime*.26));slope-=c.xy*.13*tall*f2*(.5+.5*calm);lift=mix(lift,c.z,.35*f2);}
  if(f3>.001){vec3 c=seaN(r03(l,vec2(1.31,1.17),1024.)+vec2(-uTime*.7,uTime*.55));slope-=(c.yz)*.075*tall*f3;}
  float f4=1.-S(.06,.22,foot);
  if(f4>.001){vec3 c=seaN(r03(l,vec2(3.9,4.7),1024.)+vec2(uTime*1.1,uTime*1.5));slope-=c.yz*.034*tall*f4;}
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  float lost=1.-(f1+f2+f3)/3.,c=clamp(dot(n,view),0.,1.);
  c=c+(1.-c)*(.07+.1*lost);
  float fres=.02+.98*pow(1.-c,5.);
  // Light that comes back out of the water: the bed shows through the shallows, then the colour of the deep takes over.
  // Rocks drop off faster than sand. The two run into each other over a wide strip, or the shallows would end along a line.
  float bank=S(.05,.95,seaS.z);
  float bed=max(d+.8,0.)*uSea[2].w*(1.+.35*(gust-.5))*exp2(2.4*(1.-bank));
  bed+=.00012*d*d;
  bed=mix(bed,max(-overM,0.),flatK);
  vec3 fade=exp(-uSea[3].xyz*bed*2.);
  vec3 floorC=mix(vec3(.075,.078,.06)*(.7+.6*tMs),uSea[5].w>.5?uSea[5].rgb*mix(1.2,.7,S(.0,.2,uSea[3].w)):mix(vec3(.56,.52,.41),beach*.8,S(.0,.2,uSea[3].w)),sandy);
  floorC=mix(floorC,mud,flatK);
  vec3 deep=uSea[2].xyz*(.84+.34*gust)*(.8+.42*lift);
  deep=mix(deep,vec3(.17,.21,.17),uSea[3].w*(1.-S(10.,150.,d))*sandy*(.55+.45*seaS.y));
  vec3 water=mix(deep,floorC,fade);
  // The sky it mirrors is pale near the horizon and deeper blue overhead.
  float up=reflect(-view,n).y;
  vec3 pale=mix(uSkyTint,vec3(dot(uSkyTint,vec3(.3,.59,.11))),.5)*1.12;
  vec3 skyC=mix(pale,uSkyTint*vec3(.72,.8,.92),S(.02,.55,up));
  // At dusk uSkyTint is the glow around the sun. Most of the sky is grey blue then, and the sun draws its own path.
  float dusk=4.*uNight*(1.-uNight);
  skyC=mix(skyC,vec3(.125,.155,.215)*dot(uSkyTint,vec3(.3,.59,.11))+.05*uSkyTint,.95*dusk);
  // A grey sky has no blue in it. The sea under it is darker than the sky.
  float top=max(uSkyTint.x,max(uSkyTint.y,uSkyTint.z)),grey=(1.-S(.03,.4,(top-min(uSkyTint.x,min(uSkyTint.y,uSkyTint.z)))/max(top,.001)))*(1.-uNight);
  skyC*=1.-.55*grey;water*=1.-.4*grey;
  vec3 sea=mix(water,skyC*mix(1.,.45,uNight),min(fres,.72));
  float foam=0.,grain=.5;
  if(d<120.&&d>-6.){
    // Crests arrive with the run-up: s is the time since one passed here.
    float at=beat+d/(11.+.06*d),s=fract(at),line=floor(at);
    float where=trN(r03(l,.021,1024.)+line*17.3),fine=1.-S(.12,.6,foot);
    float zone=max(surge*(12.+44.*where),.5),broken=(1.-S(.55*zone,zone,d))*S(-1.,2.,d);
    // The leading edge breaks up first. As the wash drains, the same
    // two noise fields leave thin, interconnected strands further back.
    float lace=0.;
    if(broken>.001||late>.001||surge*(1.-sandy)>.01){
      vec2 q=r03(l,1.55,1024.),q2=r03(l,5.3,1024.);
      float a=abs(2.*trN(q+vec2(uTime*.05,0.))-1.),b=abs(2.*trN(q2-vec2(0.,uTime*.08))-1.);
      lace=mix(.5,1.-(.58*a+.42*b),fine);
      if(foot<.13)grain=mix(.5,trN(r03(l,12.4,1024.)+vec2(4.,uTime*.27)),1.-S(.022,.13,foot));
    }
    float advance=s+(.086*(lace-.58)+.031*(grain-.5))*S(0.,.07,s);
    float body=(1.-S(.045,.29+.24*where,advance))*S(0.,.046,advance);
    float amount=broken*(.8*body+.21*(1.-s)*S(0.,.06,s));
    float froth=S(.83-.49*amount,1.03-.46*amount,lace+.37*(grain-.5));
    float wash=(.26*amount+.79*froth)*S(.008,.34,amount)*(.72+.19*body+.12*grain);
    foam=mix(amount*.66,wash,fine)*sandy*S(.02,.1,surge);
    // The face of the wave before it breaks is steep: dark green, with light through its top.
    float face=S(.5,.93,s)*(1.-S(.96,1.,s))*(1.-.75*S(.3,2.,foot))*sandy*surge*S(4.,14.,d)*(1.-S(.9*zone+12.,1.3*zone+30.,d));
    sea=mix(sea,water*vec3(.62,.86,.8),.75*face);
    // Rocks and cliffs: white water that swells and sinks.
    float pulse=.5+.5*sin(uTime*.82+shift*5.),rock=surge*(1.-sandy)*(1.-S(1.5,6.+7.*pulse,d))*(1.-S(1.5,2.5,vTrW.y));
    foam=max(foam,mix(rock*.6,S(1.-rock*1.1,1.3-rock,lace+.1),fine)*S(.12,.3,seaS.y));
    foam=max(foam,late*sandy*cover);
  }
  // A thin seam of foam runs along the edge of the tide where there is surf. On slopes of 1 in 500 two centimetres of height are ten metres of ground.
  foam*=1.-.8*flatK*(1.-S(.0,1.2,-overM));
  if(flatK>.001)foam=max(foam,.2*flatK*seaS.y*(1.-S(.004,.022,abs(overM+.014)))*S(.42,.8,trN(r03(l,2.7,1024.)+vec2(uTime*.2,0.)))*(1.-S(.3,1.2,foot)));
  // A few whitecaps where the wind is stronger.
  if(d>60.&&f2>.001&&seaS.y>.3)foam=max(foam,.7*S(.8,.95,lift)*S(.62,.8,gust)*f2*seaS.y);
  foam=clamp(foam,0.,1.);
  sea=mix(sea,vec3(.71,.786,.84)*(.61+.6*grain),foam);
  // The last film of water over the sand is thin and clear.
  float thin=sandy*(1.-S(-1.5,3.5,d));
  sea=mix(sea,mix(tL,skyC,min(fres*1.17,.46)),thin*(1.-foam)*.75);
  tL=mix(riverBed,mix(tL,sea,cover),seaK);
  wFo=mix(wFo,uNight*uNight*uNight*(vec3(.05,.055,.06)*foam+(1.-foam)*min(fres,.6)*(uSkyTint*.95+vec3(.01,.008,.006)))*cover,seaK);
  wM=mix(wM*(1.-bare),cover,seaK);
  wX=mix(wX,slope.x*(1.-.7*foam),seaK);wZ=mix(wZ,slope.y*(1.-.7*foam),seaK);wD*=1.-seaK;
  seaRough=mix(.13+.24*lost+.095*thin,.85,foam);
}
/* /sea */
/* paddy */
if(padK>0.){
  // No sheen and no winter tint of the lawns on the crops: they have the colour of their day.
  canopyK=max(canopyK,S(0.,.2,padK));
  float film=padW*(1.-trSn);
  if(film>.002){
    // Still water over mud mirrors the sky. The lower one looks, the more the seedlings hide it.
    float up=clamp(normalize(cameraPosition-vTrW).y,0.,1.);
    film=pow(film,1.+.7*padTall*(1./max(up,.06)-1.));
    float air=.94+.12*trN(r03(vTrL.xz,.06,1024.)+vec2(uTime*.05,uTime*.03)),mirror=.03+.97*pow(1.-up,4.);
    vec3 pale=mix(uSkyTint,vec3(dot(uSkyTint,vec3(.3,.59,.11))),.5)*1.12;
    vec3 skyP=mix(pale,uSkyTint*vec3(.72,.8,.92),S(.02,.55,up))*air;
    tL=mix(tL,skyP*mix(1.,.45,uNight),film*min(mirror,.8));
    wFo+=uNight*uNight*uNight*film*min(mirror,.6)*(uSkyTint*.95+vec3(.01,.008,.006));
    wM=max(wM,film*mirror);
    canopyK*=1.-film;
  }
}
/* /paddy */
/* slopes */
// Prepared snow of a ski resort (public/visit/east/ski/slopes.js). Its map takes the place of the one of the sea as the ice does: uSea[0] holds
// the corner and 1 / width, -2 for on, uSea[1] the floodlights and width / depth. Red is the snow, green the light of the masts on it.
if(uSea[0].w<-1.5){
  vec2 sq=(vTrW.xz-uSea[0].xy)*uSea[0].z*vec2(1.,uSea[1].y),sr=abs(sq-.5);
  if(max(sr.x,sr.y)<.498){
    vec4 sl=textureGrad(tSea,sq,vec2(0.),vec2(0.));
    float px=length(fwidth(vTrL.xz)),near=1.-S(.06,.3,px);
    float rag=(trN(r03(vTrL.xz,.31,1024.))-.5)*.34+(trN(r03(vTrL.xz,1.7,1024.)+5.3)-.5)*.2*near;
    float made=S(.4,.6,sl.r+rag*(1.-abs(2.*sl.r-1.)));
    if(made>.002){
      // Edges have turned the packed surface over: soft ridges and scraped, slightly bluer patches (by eye, ESTIMATE)
      float turned=trN(r03(vTrL.xz,.09,1024.)+1.9),grain=trN(r03(vTrL.xz,3.1,1024.)+8.3);
      vec3 packed=WSN*(.965+.05*turned+(grain-.5)*.07*near)*mix(vec3(1.),vec3(.93,.965,1.),S(.6,.8,turned)*.6);
      tL=mix(tL,packed,made);
      trSn=max(trSn,made);canopyK*=1.-made;crownN*=1.-made;wM*=1.-made;wFo*=1.-made;
      // Near the player the light map of the street carries the floodlights. Farther off they are added here.
      float lit=sl.g*uSea[1].x*made*S(.3,.92,uNight)*S(120.,175.,distance(vTrW,cameraPosition));
      reflectedLight.indirectDiffuse+=vec3(1.35,1.33,1.27)*tL*lit;
    }
  }
}
/* /slopes */
/* far town */
if(uTown.w>.5&&uNight<.3){
  vec2 fcW=vTrL.xz+uR01O.xz,fcS=(fcW+vec2(20992.,19968.))/40960.,fcC=floor(fcW/500.)-uTownAt;
  float fcK=tU*(1.-max(gM,tRk))*S(.8,.95,tN.y)*(1.-S(.15,.3,uNight));
  if(fcC.x>=0.&&fcC.x<16.&&fcC.y>=0.&&fcC.y<16.){
    int row=int(fcC.y);
    fcK*=1.-mod(floor(uTownMask[row/4][row%4]*exp2(-fcC.x)),2.);
  }
  if(fcK>.01&&all(greaterThan(fcS,vec2(.001)))&&all(lessThan(fcS,vec2(.999)))){
    float cover=texture2D(tSeoulNight,vec2(fcS.x,1.-fcS.y)).r;
    if(cover>.03)tL=mix(tL,fcTown(fcW,normalize(vTrW-cameraPosition),cover,tL,uTown.xyz),fcK);
  }
}
/* /far town */
diffuseColor.rgb=tL;
if(uNight>.3){
  vec2 st=(vTrL.xz+uR01O.xz+vec2(20992.,19968.))/40960.;
  float range=length(cameraPosition-vTrW);
  // Yards and passages between the houses catch some of the alley lamps, as in the road shader (estimate).
  float high=S(120.,260.,range)*S(20.,90.,cameraPosition.y-vTrW.y)*tU*(1.-w0)*(1.-max(gM,tRk));
  if(high>.01){
    float lane=trN(r03(vTrL.xz,1./19.,1024.)+3.7);
    reflectedLight.indirectDiffuse+=vec3(1.,.74,.48)*min(tL*4.,vec3(1.))*(S(.30,.92,uNight)*high*(.03+.40*lane*lane));
  }
  if(range>240.&&all(greaterThan(st,vec2(.001)))&&all(lessThan(st,vec2(.999)))){
    vec3 glow=texture2D(tSeoulNight,vec2(st.x,1.-st.y)).rgb;
    float k=S(.30,.92,uNight)*S(240.,830.,range)*(1.-wM)*S(.55,.96,tN.y);
    vec3 lit=vec3(1.,.51,.20)*glow.r*glow.r*(.95+.95*uWindowRates.w)
             +vec3(.72,.87,1.)*glow.g*(.075+.72*uWindowRates.z)
             +vec3(1.,.74,.42)*glow.b*(uWindowRates.x+uWindowRates.y*.5)*.56;
    // Above street level the coarse road field is only the reflected spill.
    float air=S(110.,440.,cameraPosition.y-vTrW.y);
    vec2 city=glow.gb;
    vec3 pools=vec3(.52,.73,1.)*city.x*(.14+.52*uWindowRates.z)
              +vec3(1.,.56,.28)*city.y*(.10+.39*uWindowRates.x);
    lit=mix(lit,lit*vec3(.24,.19,.14)+pools,air);
    reflectedLight.indirectDiffuse+=lit*min(tL*6.,vec3(1.5))*k*(1.-gM);
  }
}
