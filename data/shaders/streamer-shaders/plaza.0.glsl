
varying vec3 vR01W,vR01N;\
varying float vR01D;\
vec3 r01Pv(vec3 tn,vec3 T,vec3 B,vec3 N,float s){\
tn=tn*2.-1.;\
tn.xy*=s;\
return normalize((viewMatrix*vec4(normalize(T*tn.x+B*tn.y+N*tn.z),0.)).xyz);\
}
uniform float uR01Walk;uniform vec2 uPlazaOrigin;uniform sampler2D tR01WalkA,tR01WalkN;
