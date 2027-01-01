
#ifdef USE_MAP
float shrunk=length(fwidth(vMapUv));
// Small mips of a leafy card lose their cover: without this a crown a few hundred metres off fails the alpha test and is gone.
diffuseColor.a*=1.+.42*smoothstep(.002,.022,shrunk)+2.2*smoothstep(.012,.05,shrunk);
#endif

