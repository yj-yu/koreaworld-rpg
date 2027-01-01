
#if defined(USE_MAP) && defined(USE_NORMALMAP_TANGENTSPACE)
vec3 fibre=texture2D(normalMap,barkUv).xyz*2.-1.;
normal=normalize(normal+tbn*vec3(fibre.xy,0.)*(.43*closeBark));
#endif

