roughnessFactor=mix(max(roughnessFactor,.31),mix(max(gSr,.4),.18+.18*gLod,gPm),gWm);
/* sharedGlass */
#ifdef USE_ROUGHNESSMAP
#undef vRoughnessMapUv
gReflect*=skyGlass(texelRoughness.rb,gTint.rgb,gTint.a);
#endif
vec3 paneN=normalize(vPxN);
paneN=normalize(paneN+vec3(paneN.z*paneTilt.x,paneTilt.y,-paneN.x*paneTilt.x));
gReflect=streetReflection(uBlock,gReflect,vPxW,paneN,gWm*gPm*(1.-gLod));
roughnessFactor+=.14*glassDust;
if(uTrace>1.5){
float lum=dot(gReflect,vec3(.21,.72,.07));
gReflect=mix(gReflect,vec3(lum),.22*(1.-uNight)*gPm);
}
gReflect*=1.-.47*glassDust;
gReflect+=gTrim;
/* /sharedGlass */
