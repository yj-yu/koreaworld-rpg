attribute float aType;varying vec2 vP;varying vec3 vW;void main(){vP=position.xz;vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;\
if(position.z>1.5) {\
vec4 center=modelMatrix*vec4(instanceMatrix[3].xyz+vec3(0.,aType,0.),1.);\
vec4 eye=viewMatrix*center;\
float dist=-eye.z;\
float above=center.y-cameraPosition.y;\
if(aType<.5 || dist<=1.5 || dist>=240. || above<=0.){\
gl_Position=vec4(2.,2.,2.,1.);\
return;\
}\
vP=position.xy+vec2(4.,0.);\
vW=vec3(smoothstep(0.,3.,above)*(1.-smoothstep(68.,240.,dist)),0.,0.);\
vW.x*=smoothstep(1.5,7.,dist);\
eye.xy+=position.xy*(1.65+.008*dist);\
eye.z+=.085;\
gl_Position=projectionMatrix*eye;\
return;\
}
#endif
vec4 wp=modelMatrix*p;vW=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}
