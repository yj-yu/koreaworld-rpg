vW=vec3(0);\
if(wF>0.){\
vec2 d=vec2(transformed.z-wZ,transformed.y-uW.x);\
vW=vec3(d,uW.y);\
transformed.zy=vec2(wZ,uW.x)+vec2(d.x*wC+d.y*wS,d.y*wC-d.x*wS);\
if(wF>1.5){\
vec2 q=vec2(transformed.x-wX,transformed.z-wZ);\
transformed.xz=vec2(wX,wZ)+vec2(q.x*wK+q.y*wN,q.y*wK-q.x*wN);\
}\
}
#ifdef USE_INSTANCING
if(wM>.5){
// the body rides on its springs, the wheels stay on the road: src/traffic/index.js packs its tilt (pitch, roll) into the x and y scale
vec2 ti=vec2(length(instanceMatrix[0].xyz)-1.,length(instanceMatrix[1].xyz)-1.)*100.;
if(max(abs(ti.x),abs(ti.y))<.09)transformed+=vec3(ti.y*transformed.y,ti.x*transformed.z-ti.y*transformed.x,-ti.x*transformed.y);
}
#endif
/* car snow */
#ifdef CAR_CABIN
if(uVSnow>0.&&uCab[3]==1.&&mod(vS,32.)>23.5)transformed.y+=.07*uVSnow*smoothstep(uCab[1]-.24,uCab[1]-.04,position.y)*(1.-smoothstep(.55*uCab[0],1.02*uCab[0],abs(position.x)));
#endif
/* car snow end */
