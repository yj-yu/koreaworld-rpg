
#ifdef USE_MAP
diffuseColor.a*=1.+.42*smoothstep(.002,.022,length(fwidth(vMapUv)));
#endif

