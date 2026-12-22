varying vec2 vP;varying vec3 vW;void main(){vP=position.xz;vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
vec4 wp=modelMatrix*p;vW=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}
