{\
vec3 d=vTrW-cameraPosition;\
float d2=dot(d,d);\
if(wM>.001){\
float sp=wD<=0.?0.:(trN(r03(vTrL.xz,.55,1024.)+vec2(uTime*.9,-uTime*.65))-.5)*.15*wD;\
normal=normalize(mix(normal,normalize((viewMatrix*vec4(normalize(vec3(wX+sp,1.,wZ-sp)),0.)).xyz),wM));\
}\
else{\
vec3 pN=tN;\
float pW=0.;\
if(d2<102400.){\
float f=1.-S(25600.,102400.,d2),h0=trH2L(vTrL.xz,1.,vec2(0.)),ba=mix(mix(.18,.32,tG),1.15,max(tRk,gM))*f;\
pN+=vec3((h0-trH2L(vTrL.xz,1.,vec2(vec2(.35,0.))))*ba,0.,(h0-trH2L(vTrL.xz,1.,vec2(vec2(0.,.35))))*ba);\
pW=max(pW,f*.82);\
pN+=vec3(turfSlope.x,0.,turfSlope.y)*(1.-trSn)*(1.-gM)*(1.-tRk)*1.45;\
}\
if(gM>.01&&d2<2250000.){\
float gf=(1.-S(810000.,2250000.,d2))*gM,gh=trH2L(vTrL.xz,.36,vec2(0.)),gStep=sin(gJw*6.28318)*(.55+.45*gEx)+(.5-gFr)*.45;\
pN+=vec3((gh-trH2L(vTrL.xz,.36,vec2(vec2(.25,0.))))*1.15,gStep*.48,(gh-trH2L(vTrL.xz,.36,vec2(vec2(0.,.25))))*1.15)*gf;\
pW=max(pW,gf*.85);\
}\
pN=mix(pN,tN,.7*sandK)+vec3(sandSlope.x,0.,sandSlope.y);pW=max(pW,sandK);
/* wood */
if(canopyK>.002){pN=mix(pN,tN,canopyK)+crownN;pW=max(pW,canopyK);}
/* /wood */
if(pW>.001)normal=normalize(mix(normal,normalize((viewMatrix*vec4(normalize(pN),0.)).xyz),pW));}}
