
#ifdef USE_MAP
float bladeTone=dot(sampledDiffuseColor.rgb,vec3(.25,.63,.12));
vec2 roll=vec2(dFdx(bladeTone),dFdy(bladeTone));
float bladeDetail=1.-smoothstep(.002,.014,length(fwidth(vMapUv)));
// Folded ribs and a diffuse underside break up broad coplanar highlights.
normal=normalize(normal+vec3(roll,0.)*bladeDetail*1.24);
diffuseColor.rgb*=1.+bladeDetail*(.19*(bladeTone-.36)-(gl_FrontFacing?0.:.082));
float film=uWet*bladeDetail*smoothstep(.002,.035,diffuseColor.g-diffuseColor.b);
roughnessFactor=mix(roughnessFactor,.53+.28*(1.-bladeTone),bladeDetail);
roughnessFactor=mix(roughnessFactor,.22+.12*bladeTone,film);
diffuseColor.rgb*=1.-.16*film;
#endif

