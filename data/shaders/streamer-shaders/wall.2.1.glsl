#ifdef USE_MAP
if(uWallRough>.5){
  float wallGrain=texture(tR01Data,vec3(vMapUv,2.)).g;
  if(wPoint)wallGrain=textureLod(tR01Data,vec3(vMapUv,2.),0.).g;
  roughnessFactor*=wallGrain;
}
#endif
roughnessFactor=mix(mix(mix(mix(mix(mix(roughnessFactor,mix(mix(max(wRg,.46),.18,wWm),.58,wLod),wFc),.8,rRf),.58,rPl),rRg,rCo),mix(.56,.18,wWm),wSp),.55,wS);
/* finishRoughness */
roughnessFactor=mix(roughnessFactor,clamp(stRough,uTrace>1.5?.27:.50,.94),.84*stMix*(1.-wSp));
roughnessFactor=mix(roughnessFactor,.32,sillProfile.x);
/* /finishRoughness */
