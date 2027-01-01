float stHeight=.013*stGrain*(1.-walkSeal)+.018*walkHeight;
vec2 stSlope=vec2(dFdx(stHeight),dFdy(stHeight));
vec3 dxP=-dFdx(vViewPosition),dyP=-dFdy(vViewPosition);
if(stPaved>.001){
  vec3 tx=cross(dyP,normal),ty=cross(normal,dxP);
  float area=dot(dxP,tx);
  vec3 grade=(stSlope.x*tx+stSlope.y*ty)*sign(area)/max(abs(area),.000001);
  float damp=stPaved*(1.-rdSn)*(1.-.44*rdPud);
  normal=normalize(normal-grade*(damp*inversesqrt(1.+9.*dot(grade,grade))));
}else if(rdAsp>.1){
float rdFade=(1.-S(.025,.11,rdFw))*rdAsp*(1.-.5*rdWt)*(1.-.85*max(rdPud,rdSn));
if(rdFade>.01){
#ifdef USE_ROUGHNESSMAP
vec3 bump=mat3(viewMatrix)*vec3(stPbr.x,0.,-stPbr.y);
float relief=uTrace>1.5 ? mix(1.64,1.08,rdWt) : 1.12;
normal=normalize(normal+(bump-normal*dot(bump,normal))*rdFade*relief);
#else
vec2 ep=r03(vR01L.xz,6.5,1024.);\
float h0=trN(ep);\
vec3 pw=normalize(vec3((trN(ep+vec2(.18,0.))-h0)*.32*rdFade,1.,(trN(ep+vec2(0.,.18))-h0)*.32*rdFade));\
normal=normalize(mix(normal,normalize((viewMatrix*vec4(pw,0.)).xyz),.7));
#endif
}}
if(rdSn>.01&&rdFw<.12){
  vec3 lx=cross(dyP,normal),ly=cross(normal,dxP);
  float la=dot(dxP,lx);
  vec3 lg=(dFdx(rdLie)*lx+dFdy(rdLie)*ly)*sign(la)/max(abs(la),.000001);
  normal=normalize(normal-lg*((1.-S(.03,.12,rdFw))*inversesqrt(1.+4.*dot(lg,lg))));
}
/* rain film */
if(poreMix>.001){
  vec3 bump=mat3(viewMatrix)*vec3(walkSlope.x,0.,walkSlope.y);
  normal=normalize(normal+(bump-normal*dot(bump,normal))*(1.-.6*wetHere));
}
float rdFresnel=0.,rdGloss=0.;
if(coat>.001)normal=normalize(normal+mat3(viewMatrix)*vec3(beadSlope.x,0.,beadSlope.y));
if(rdWater>.001){
  // A filled depression levels the gravel normal but retains the rain waves.
  vec3 up=normalize(mat3(viewMatrix)*vR01N);
  rdGloss=S(.59,.82,1.-roughnessFactor)*rdWater;
  normal=normalize(mix(normal,up,rdGloss*(.42+.43*rdPud))+mat3(viewMatrix)*vec3(rdRing.x,0.,rdRing.y)*(.41*rdWater));
  float g=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
  // Schlick water/air interface, n = 1.333. Dampen grazing microfacets
  // on coarse asphalt. This response drives both probes and screen rays.
  rdFresnel=.02037+(.97963-.58*roughnessFactor)*g*g*g*g*g;
}

