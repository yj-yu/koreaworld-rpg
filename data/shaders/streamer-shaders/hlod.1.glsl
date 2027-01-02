#define KR_SKYLINE
float vAir=smoothstep(80.,330.,cameraPosition.y-vHw.y);
float hS=1.-step(.5,abs(vHn.y)), hB=vBlock.x;
float home=float(vBlock.y==1.||vBlock.y==2.);
float office=float(vBlock.y==3.);
float bay=mix(2.1+1.35*hB,3.3+1.7*hB,home);
float floorH=mix(3.25+.65*hB,2.85+.33*hB,home);
vec2 hP=vec2(dot(vHw.xz,normalize(vec2(-vHn.z,vHn.x)+1e-5))/bay+hB*17.,(vBlock.z-1.5)/floorH);
vec2 hF=fract(hP), hFw=fwidth(hP);
float hA=1.-smoothstep(.36,.96,max(hFw.x,hFw.y));
float halfBay=mix(.42,.29+.09*hB,home);
vec2 pane=vec2(halfBay,.0952/halfBay);
vec2 hEdge=clamp((pane-abs(hF-vec2(.5,.54)))/max(hFw,vec2(.001))+.5,0.,1.);
  vec2 cell=floor(hP);
  vec3 ids=vec3(cell.x,floor(cell.x/3.),0.)+cell.y*vec3(151.,173.,191.)+hB*3271.;
  vec3 hash=fract(ids*vec3(.1031,.11369,.13787));
  hash=fract((hash+17.31)*hash*(hash+11.77));
  float hR=hash.x, suite=hash.y, level=hash.z;
float hG=hEdge.x*hEdge.y,hK=mix(.3808,hG,hA)*hS;
vec3 roofTint=clamp(diffuseColor.rgb*2.9,vec3(.44),vec3(1.38));float hL=dot(diffuseColor.rgb,vec3(.299,.587,.114));
diffuseColor.rgb=mix(mix(vec3(hL),diffuseColor.rgb,.7),vec3(.18,.21,.25)*(1.+.34*(hR-.5)*hA)*(1.-uNight*.5),hK*.85);
diffuseColor.rgb*=1.-.6*uNight;
// Roofs by day in the shares of the near city (ROOF_PALETTE, estimate): green urethane on low blocks, pale coating, bare concrete, faded brown.
// They had the colour of the walls, and the blocks were darker than the same buildings seen from near.
float roofPick=fract(hB*7.13+.37),lowRoof=1.-smoothstep(26.,44.,vBlock.w);
vec3 roofDay=roofPick<.27*lowRoof?vec3(.069,.188,.133):roofPick<.60?vec3(.45,.455,.434):roofPick<.84?vec3(.254,.266,.275):roofPick<.93?vec3(.243,.126,.084):vec3(.107,.116,.133);
roofDay=mix(roofDay,vec3(.38,.39,.41),(1.-lowRoof)*.7)*(.9+.22*fract(hB*23.7));
diffuseColor.rgb=mix(diffuseColor.rgb,roofDay,(1.-hS)*(1.-uNight));
/* distant floors */
vec2 roofPixel=max(fwidth(vRoof.xy),vec2(.001));
float levelPixel=max(hFw.y,.001);
float groupBand=sin(hP.y*1.49)*(.16+.065*sin(hP.x*.88));
float ledge=1.-smoothstep(.018,.041+levelPixel,abs(fract(hP.y)-.89));
float storeys=mix(groupBand,-.35*ledge+.064,hA)*(1.-smoothstep(.8,2.6,levelPixel));
float roofEdge=min(.5-abs(vRoof.x-.5),.5-abs(vRoof.y-.5));
float parapet=1.-smoothstep(.015,.035+max(roofPixel.x,roofPixel.y),roofEdge);
float deck=step(.18,vRoof.x)*step(vRoof.x,.55)*step(.33,vRoof.y)*step(vRoof.y,.64);
float roofDetail=(1.-smoothstep(.09,.28,max(roofPixel.x,roofPixel.y)))*(.18*parapet-.24*deck);
diffuseColor.rgb*=(1.+mix(roofDetail-.13,storeys,hS)*(1.-uNight))*(.78+.22*uNight);
// No shadow map reaches this far. Neighbours shade the lower floors, so walls darken towards the street.
diffuseColor.rgb*=1.-.42*hS*(1.-uNight)*(1.-smoothstep(1.,16.+14.*hB,vBlock.z));

