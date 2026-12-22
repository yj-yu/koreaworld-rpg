
vCollar=1.-smoothstep(.002,.155,position.y);
#if defined(USE_INSTANCING) && defined(USE_MAP) && defined(USE_NORMALMAP)
vec2 offset=fract(instanceMatrix[3].xz*vec2(.171875,.234375));
vMapUv+=offset;
vNormalMapUv+=offset;
#endif

