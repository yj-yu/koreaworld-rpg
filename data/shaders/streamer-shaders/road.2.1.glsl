vec3 stPbr=vec3(0.);
#ifdef USE_ROUGHNESSMAP
stPbr=(texelRoughness.rgb-.502)*(stNear*stRoad);
stPbr.xy=mix(stPbr.xy,roadScan.xy*1.65,.74*grainMix);
#endif
if(stRoad>.0){
  float polish=stNear*(.04+.085*rdWt+.075*mac);
  rdRough=clamp(rdRough+.32*stPbr.b+roadScan.z-stRoad*(polish+.22*stOil),.56,1.);
}
float rdFilm=mix(.60,.26,rdPud);
// The sheet in the gutter is deep enough to hide the stones: nearly smooth (estimate).
rdFilm=max(rdFilm-.14*rdGut,.08);
if(rdRough>=0.)roughnessFactor=mix(mix(rdRough,.82-.11*walkSeal,stPaved),mix(.64,rdFilm,stRoad),wetHere);
if(isWalk>.5){
  float pores=clamp(-stGrain*1.25-walkHeight*.44+dot(walkSlope,walkSlope),-.12,.18);
  roughnessFactor=clamp(roughnessFactor+stPaved*(pores+.16*(mac-.5))+wetHere*(.07-.10*walkSeal-.12*rdPud),.36,.98);
}
roughnessFactor=mix(roughnessFactor,mix(.69,.37,wetHere)+.21*chips,coat);
roughnessFactor=mix(mix(roughnessFactor,.44,rdSl),.88,rdSn);
/* dry asphalt */
roughnessFactor=mix(roughnessFactor,.9+.1*roughnessFactor,clamp(stRoad,0.,1.)*(1.-coat)*(1.-max(wetHere,uSnow)));
