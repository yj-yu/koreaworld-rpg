
vec4 corners(vec2 i){
  vec4 j=mod(vec4(i,i+1.),289.);
  return fract(sin(j.xzxz*127.1+j.yyww*311.7)*43758.5);
}
void main(){gl_FragColor=corners(floor(gl_FragCoord.xy));}
