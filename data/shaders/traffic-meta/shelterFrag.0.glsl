#include <common>
uniform float uGlow;\
varying float vKind;\
varying vec2 vBisUv;\
varying vec4 vStop;\
float isKind(float k){\
return 1.-step(.5,abs(vKind-k));\
}\
float rect(vec2 uv,vec2 r){\
return 1.-smoothstep(-.004,.004,max(abs(uv.x)-r.x,abs(uv.y)-r.y));\
}
