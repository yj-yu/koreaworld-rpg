#include <emissivemap_fragment>
float under=1.-smoothstep(3.2,4.,abs(vStop.x));\
float lift=under*(.18+.46*smoothstep(.35,2.62,vStop.y));\
float lit=isKind(2.)*2.6+isKind(3.)*.38+isKind(4.)*.45+isKind(5.)*.74+isKind(6.)*.42+isKind(8.)*.33+isKind(9.)*.42;\
totalEmissiveRadiance+=diffuseColor.rgb*(lit+lift*vec3(1.,.84,.69))*uGlow;
