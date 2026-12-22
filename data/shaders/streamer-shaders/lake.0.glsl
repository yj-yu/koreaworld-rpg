varying float vMoj;\
varying vec3 vW;\
varying vec2 lakeBed;\
void main(){\
lakeBed=uv;\
vec4 w=modelMatrix*vec4(position,1.);\
vW=w.xyz;\
vec3 dMoj=abs(w.xyz-vec3(109.,35.1,-292.5));
vMoj=1.-smoothstep(.78,1.,max(dMoj.x/67.,max(dMoj.y/1.6,dMoj.z/13.)));\
gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));\
}
