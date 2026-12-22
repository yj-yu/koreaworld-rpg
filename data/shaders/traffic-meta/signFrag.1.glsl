#include <map_fragment>
#ifdef USE_MAP
vec2 grainCell=floor(vMapUv*8192.);
float bead=fract(52.982*fract(dot(grainCell,vec2(.06711056,.00583715))));
float clarity=1.-smoothstep(.35,1.6,length(fwidth(vMapUv*8192.)));
float grime=.92-.15*pow(abs(fract(vMapUv.y*16.)-.5)*2.,5.)+.10*(bead-.5)*clarity;
diffuseColor.rgb*=vec3(.91,.90,.86)*grime;
#endif
diffuseColor.rgb=mix(vec3(.04,.06,.09),diffuseColor.rgb,vSF);
