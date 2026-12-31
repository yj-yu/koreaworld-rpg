float sG=S(.16,.94,uNight),sLum=dot(totalEmissiveRadiance,vec3(.3,.59,.11)),sCt=shTemp;
vec3 sCol=sCt<.38?vec3(1.,.77,.53):sCt<.70?vec3(1.,.91,.77):vec3(.88,.94,1.);
vec3 sSig=shFc*mix(.55,3.3,shLtP)*shPan+shAcc*shAccC*.72;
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
/* shopBounce */
// The paving before a lit window throws its light back on the jambs, the stair wall and the next shop: strongest near the
// ground, gone after two or three metres. Without it a bright window sits in a black wall. Strength is an estimate (추정).
#ifdef USE_MAP
if(uNight>.3&&shG<.99){
ivec4 bc=t45Cell(vMapUv);
float bx=fract(vMapUv.x),by=fract(vMapUv.y)*4.2,bw=clamp(vShN.y*500.,1.2,40.);
float bs=uNight>.85?mix(.22,.05,S(.80,.92,uWindowRates.w)):.05;
vec3 back=vec3(0.);
for(int k=-1;k<2;k++){
int state=shTrade(bc.y+k);
if(state==1||(state==0&&(r11Lit(bc.x,bc.y+k,bc.z,2)<.5||t45Sample(bc.x,bc.y+k,29)<=bs)))continue;
float ct=t45Sample(bc.x,bc.y+k,31),far=k==0?0.:(k>0?1.-bx:bx)*bw;
back+=(ct<.38?vec3(1.,.77,.53):ct<.70?vec3(1.,.91,.77):vec3(.88,.94,1.))*exp(-.85*far-.12*far*far);
}
totalEmissiveRadiance+=back*diffuseColor.rgb*((1.-shG)*S(.3,.88,uNight)*(.10+.62*exp(-.55*by)));
}
#endif
/* /shopBounce */
