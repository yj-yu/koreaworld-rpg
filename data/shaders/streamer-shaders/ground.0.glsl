varying vec2 vGdW;
#ifndef R03U
#define R03U
uniform vec3 uR01O;
#endif

#ifndef R03F
#define R03F
vec2 r03(vec2 l,vec2 f,float P){\
return l*f+mod(floor(uR01O.xz/8192.+.5)*mod(8192.*f,P),P);\
}\
vec2 r03(vec2 l,float f,float P){\
return r03(l,vec2(f),P);\
}
#endif
float gdH(vec2 p){\
p=fract(mod(p,1024.)*vec2(127.1,311.7));\
p+=dot(p,p+34.23);\
return fract(p.x*p.y);\
}\
float gdN(vec2 p){\
vec2 i=floor(p),f=fract(p);\
f*=f*(3.-2.*f);\
return mix(mix(gdH(i),gdH(i+vec2(1.,0.)),f.x),mix(gdH(i+vec2(0.,1.)),gdH(i+vec2(1.)),f.x),f.y);\
}\
float gdFade(float fw,float s){\
return 1.-smoothstep(s*.12,s*.45,fw);\
}
