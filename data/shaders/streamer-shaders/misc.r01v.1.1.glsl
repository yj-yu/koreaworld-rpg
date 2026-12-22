{vec4 r01p=vec4(transformed,1.);
#ifdef USE_INSTANCING
r01p=instanceMatrix*r01p;
#endif
r01p=modelMatrix*r01p;\
vR01W=r01p.xyz;\
vR01N=normalize(mat3(modelMatrix)*objectNormal);\
vR01D=surfaceDetail;\
vR01L=r01p.xyz-uR01O;\
}
