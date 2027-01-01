{\
vec3 d=vTrW-cameraPosition;\
float d2=dot(d,d);\
// Estimate the surface gradient of the visible stone. Local metres keep the
// differences small away from Seoul. Evaluate derivatives before branching.
vec3 rockAt=vec3(vTrL.x,vTrW.y,vTrL.z);
vec3 rockX=dFdx(rockAt),rockY=dFdy(rockAt);
float relief=.022*gGr+.095*gEx-.017*gJn-.008*gFr-.003*gCr2;
relief+=.088*jointLip-.06*fissure+.0032*feldspar;
vec2 rockDH=vec2(dFdx(relief),dFdy(relief));
if(wM>.001){\
float sp=wD<=0.?0.:(trN(r03(vTrL.xz,.55,1024.)+vec2(uTime*.9,-uTime*.65))-.5)*.15*wD;\
normal=normalize(mix(normal,normalize((viewMatrix*vec4(normalize(vec3(wX+sp,1.,wZ-sp)),0.)).xyz),wM));\
}\
else{\
vec3 pN=tN;\
float pW=0.;\
float bedrock=max(gM,tRk);
if(d2<102400.&&bedrock<1.){\
float f=1.-S(25600.,102400.,d2),h0=trH2L(vTrL.xz,1.,vec2(0.)),ba=mix(.18,.32,tG)*f*(1.-bedrock)*(1.-.8*trSn);\
pN+=vec3((h0-trH2L(vTrL.xz,1.,vec2(vec2(.35,0.))))*ba,0.,(h0-trH2L(vTrL.xz,1.,vec2(vec2(0.,.35))))*ba);\
pW=max(pW,f*.82);\
pN+=vec3(turfSlope.x,0.,turfSlope.y)*(1.-trSn)*(1.-gM)*(1.-tRk)*1.45;\
}\
if(bedrock>.001&&d2<2250000.){
  // A ledge under snow has a more subdued profile than bare granite. Limit
  // steepness at grazing angles and where a footprint crosses a sharp joint.
  vec3 along=cross(rockY,tN),across=cross(tN,rockX);
  float area=dot(rockX,along);
  vec3 grad=(along*rockDH.x+across*rockDH.y)*sign(area)/max(abs(area),1e-8);
  float gf=(1.-S(810000.,2250000.,d2))*bedrock;
  pN-=grad*inversesqrt(1.+16.*dot(grad,grad))*gf*(1.-.76*trSn);
  pW=max(pW,gf*.85);
}
pN=mix(pN,tN,.7*sandK)+vec3(sandSlope.x,0.,sandSlope.y);pW=max(pW,sandK);
// Forecourt blocks use the direction of the local wall grid.
if(dot(lotSlope,lotSlope)>.000001){
  pN=mix(tN,pN,pW)+vec3(lotSlope.x,0.,lotSlope.y)*(1.-trSn);
  pW=1.;
}
/* wood */
if(canopyK>.002){pN=mix(pN,tN,canopyK)+crownN;pW=max(pW,canopyK);}
/* /wood */
if(pW>.001)normal=normalize(mix(normal,normalize((viewMatrix*vec4(normalize(pN),0.)).xyz),pW));}}
