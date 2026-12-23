if(wFc>.01&&wWs>.5&&wWm<.5&&wLod<.99){\
float ny=(S(.8,.84,wFu.y)-S(.84,.88,wFu.y))*.26-(S(.18,.22,wFu.y)-S(.22,.26,wFu.y))*.24+(wRf>.01?cos(wFu.y*56.)*.24*wRf:0.),nx=wA==1?(S(.18,.21,wFu.x)-S(.79,.82,wFu.x))*.28:(wA==0||wA==5)?(S(0.,.05,wFu.x)-S(.95,1.,wFu.x))*.24:(S(0.,.02,wFu.x)-S(.02,.04,wFu.x))*.16;\
if(abs(nx)+abs(ny)>.005)normal=normalize(mix(normal,normalize((viewMatrix*vec4(normalize(rN+wT*nx+vec3(0.,1.,0.)*ny),0.)).xyz),.65*(1.-wLod)));\
}\
if(rRf>.001)normal=normalize(mix(normal,r01Pv(surfaceRead(tR01Data,vec3(rfU,0.),rfX,rfY).xyz,vec3(1.,0.,0.),vec3(0.,0.,-1.),vec3(0.,1.,0.),1.),rRf*(1.-wS*.75)));\
if(rPl>.001)normal=normalize(mix(normal,r01Pv(surfaceRead(tR01Data,vec3(wlU,1.),wlX,wlY).xyz,wT,vec3(0.,1.,0.),rN,1.),rPl));\
if(wQb*(1.-wWm)>.01)normal=normalize(mix(normal,normalize((viewMatrix*vec4(r02Bp(wqM*1.0625,vec2(.5,0.),wqX*1.0625,wqY*1.0625,1.6,wT,rN),0.)).xyz),wQb*(1.-wWm)*(1.-wS*.75)));\
if(wQt*(1.-wWm)>.01)normal=normalize(mix(normal,normalize((viewMatrix*vec4(r02Bp(wqM*.625,vec2(0.),wqX*.625,wqY*.625,1.4,wT,rN),0.)).xyz),wQt*(1.-wWm)*.8));
/* finishNormals */
vec2 gradFinish=vec2(dFdx(stRelief),dFdy(stRelief));
vec3 finishX=-dFdx(vViewPosition),finishY=-dFdy(vViewPosition);
if(stMix>.001){
vec3 tx=cross(finishY,normal),ty=cross(normal,finishX);
float area=dot(finishX,tx);
vec3 grade=(gradFinish.x*tx+gradFinish.y*ty)*sign(area)/max(abs(area),1e-8);
vec3 bump=mat3(viewMatrix)*vec3(stAxis.x*wallSlope.x,wallSlope.y,stAxis.y*wallSlope.x);
grade-=bump-normal*dot(normal,bump);
float damp=stMix*(1.-.55*wSp);
normal=normalize(normal-grade*(damp*inversesqrt(1.+6.*dot(grade,grade))));
}
/* /finishNormals */
/* bay light */
// Parking bay: turn the normal to the surface seen inside. Where the storey above keeps the sun off it, the normal is
// laid square to the sun, so only the light of the sky and the street is left.
if(dot(wBn,wBn)>.1){
vec3 n=normalize(wT*wBn.x+vec3(0.,wBn.y,0.)-rN*wBn.z);
#if NUM_DIR_LIGHTS>0
vec3 toSun=directionalLights[0].direction;
toSun=vec3(dot(viewMatrix[0].xyz,toSun),dot(viewMatrix[1].xyz,toSun),dot(viewMatrix[2].xyz,toSun));
float street=dot(toSun,rN),lit=step(.03,street)*(1.-S(2.25,2.45,wBh.y+toSun.y*(wBh.z+.8)/max(street,.03)));
vec3 off=n-toSun*max(dot(n,toSun),0.);
n=normalize(mix(off+wT*.02,n,lit));
#endif
normal=normalize(mat3(viewMatrix)*n);
}
/* /bay light */
if(abs(slatN)>.001)normal=normalize(normal+slatN*viewMatrix[1].xyz);
