#ifdef USE_MAP
vT45=floor(uv.y/512.)*512.;vMapUv.y-=vT45;
#ifdef USE_EMISSIVEMAP
vEmissiveMapUv.y-=vT45;
#endif
#ifdef USE_ROUGHNESSMAP
vRoughnessMapUv.y-=vT45;
#endif
#endif
