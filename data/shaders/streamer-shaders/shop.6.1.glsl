float sG=S(.16,.94,uNight),sLum=dot(totalEmissiveRadiance,vec3(.3,.59,.11)),sCt=shTemp;
vec3 sCol=sCt<.38?vec3(1.,.77,.53):sCt<.70?vec3(1.,.91,.77):vec3(.88,.94,1.);
vec3 sSig=shFc*mix(.19,.61,shLtP)*shPan+shAcc*shAccC*.72;
vec3 sFront=sG*shLedOn*shF*(sLum*sSig+.052*shPan);
vec3 sBounce=shG*shRoom*(1.-sG)*.34;
totalEmissiveRadiance=max(sFront+sBounce,uFacadeFill*vec3(.68,.75,.86));
#ifdef USE_MAP
totalEmissiveRadiance+=shG*shStreet;
totalEmissiveRadiance+=sG*(shLip*sCol+shRef*vec3(.60,.76,1.));
if(shG*shOcc>.001&&uNight>.24){
float amt=shG*shOcc*S(.24,.88,uNight);
vec3 tint=mix(vec3(1.,.84,.665),sCol,S(.40,.88,uNight));
float bounce=1.+S(.32,.92,uNight)*(.32+2.32*shLamp);
totalEmissiveRadiance+=amt*tint*shRoom*(1.16+.74*sLum)*bounce;
}
#endif
