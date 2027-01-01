vStreetLamp=0.;if(uLamp[0].w>0.){vec4 lw=vec4(transformed,1.);
#ifdef USE_INSTANCING
lw=instanceMatrix*lw;
#endif
lw=modelMatrix*lw;\
vec2 lo=lw.xz-uLamp[0].xz;\
if(dot(lo,lo)<52900.){\
vec3 ln=inverseTransformDirection(transformedNormal,viewMatrix);\
for(int i=0;i<16;i++){\
vec4 l=uLamp[i];\
if(l.w<=0.)break;\
vec3 d=l.xyz-lw.xyz;\
float q=dot(d,d),r=sqrt(q+.01);\
vStreetLamp+=l.w*max(d.y,0.)/((q+9.)*r)*(.3+.7*max(dot(ln,d)/r,0.));\
}\
}\
}
