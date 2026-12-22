
#ifdef USE_MAP
vec2 barkUv=vMapUv*vec2(3.,1.93);
float closeBark=1.-smoothstep(.018,.074,length(fwidth(barkUv)));
vec3 flakes=texture2D(map,barkUv).rgb;
float grain=dot(flakes,vec3(.3,.57,.13));
float fissure=1.-smoothstep(.04,.23,grain);
float stain=smoothstep(.11,.43,grain)*vCollar;
diffuseColor.rgb*=mix(vec3(1.1,1.09,1.035),vec3(.89,1.15,.82),stain);
diffuseColor.rgb*=1.+closeBark*(.41*(grain-.19)-.21*fissure);
#endif

