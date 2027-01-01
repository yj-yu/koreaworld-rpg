#include <begin_vertex>
vSU=uv;vSL=color.rgb;vLP=(position.xy-vec2(3.72,5.79))/.134;
#ifdef USE_INSTANCING_COLOR
vSC=instanceColor;
#else
vSC=vec3(0.,1.,0.);
#endif
