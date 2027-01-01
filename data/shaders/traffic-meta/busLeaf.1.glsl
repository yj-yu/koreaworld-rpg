vec3 bLeaf=vec3(0.);
#ifdef USE_INSTANCING
bLeaf=busLeaf(position,instanceMatrix[3].xz);
#endif
float bLC=cos(bLeaf.z),bLS=sin(bLeaf.z)*bLeaf.y;
if(bLeaf.z>0.)objectNormal.xz=vec2(objectNormal.x*bLC+objectNormal.z*bLS,objectNormal.z*bLC-objectNormal.x*bLS);
