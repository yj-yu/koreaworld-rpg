
float inkHash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float inkNoise(vec2 p){
  vec2 a=floor(p), t=fract(p);
  t=t*t*(3.-2.*t);
  return mix(mix(inkHash(a),inkHash(a+vec2(1.,0.)),t.x),
             mix(inkHash(a+vec2(0.,1.)),inkHash(a+1.),t.x),t.y);
}
