varying vec3 vRp;varying float vRk;uniform float uNight;
float rdH(vec3 v){v=fract(v*.1031);v+=dot(v,v.zyx+31.32);return fract((v.x+v.y)*v.z);}
float rdN(vec3 v){
vec3 a=floor(v),t=fract(v);t=t*t*(3.-2.*t);vec2 e=vec2(0.,1.);
return mix(mix(mix(rdH(a),rdH(a+e.yxx),t.x),mix(rdH(a+e.xyx),rdH(a+e.yyx),t.x),t.y),mix(mix(rdH(a+e.xxy),rdH(a+e.yxy),t.x),mix(rdH(a+e.xyy),rdH(a+1.),t.x),t.y),t.z);
}
