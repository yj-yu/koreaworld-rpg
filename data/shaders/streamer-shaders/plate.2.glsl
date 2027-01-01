#ifdef CAR_COAT
uniform float uWet,uVSnow;
float ctH(vec3 v){v=fract(v*.1031);v+=dot(v,v.zyx+31.32);return fract((v.x+v.y)*v.z);}
float ctN(vec2 v){
vec2 a=floor(v),t=fract(v);t=t*t*(3.-2.*t);
return mix(mix(ctH(vec3(a,1.)),ctH(vec3(a+vec2(1.,0.),1.)),t.x),mix(ctH(vec3(a+vec2(0.,1.),1.)),ctH(vec3(a+1.,1.)),t.x),t.y);
}
vec2 ctDrop(vec2 v){
vec2 a=floor(v);float h=ctH(vec3(a,7.)),r=.13+.27*fract(h*17.);
vec2 d=(fract(v)-.5-.3*vec2(fract(h*31.)-.5,fract(h*57.)-.5))/r;
return h<.62?vec2(0.):d*(1.-smoothstep(.55,1.,dot(d,d)));
}
varying vec3 vCar;
#endif
