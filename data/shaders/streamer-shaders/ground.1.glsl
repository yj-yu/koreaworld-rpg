vec3 gdC=diffuseColor.rgb;\
float gdMx=max(gdC.r,max(gdC.g,gdC.b)),gdU=1.-smoothstep(.145,.165,(gdMx-min(gdC.r,min(gdC.g,gdC.b)))/max(gdMx,1e-3)),gdP=0.;\
if(gdU>.01){\
vec2 p=vGdW;\
float fw=length(fwidth(p)),k=mix(1.,.86+.24*gdN(r03(p,1./6.,1024.)),gdFade(fw,6.));\
gdP=smoothstep(.66,.72,gdN(r03(p,1./1.4,1024.)+17.))*gdFade(fw,1.4);\
float cr=abs(gdN(r03(p,1./2.6,1024.)+5.3+(gdN(r03(p,1.3,1024.))-.5)*.35+(gdN(r03(p,7.,1024.))-.5)*.05)-.5),crA=max(fwidth(cr),1e-5);\
k*=(1.-.13*gdP)*(1.-.22*clamp((.0015+crA*.5-cr)/crA,0.,1.)*min(.003/crA,1.)*step(.6,gdN(r03(p,1./15.,1024.)+2.)))*mix(1.,.95+.1*gdH(floor(r03(p,5.,1024.))),gdFade(fw,.2));\
diffuseColor.rgb*=mix(1.,k,gdU);\
}
