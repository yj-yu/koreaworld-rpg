
varying vec3 vCast;
uniform float riverLevel;
uniform vec3 riverClock;
float castHash(vec2 x){
  vec3 p=fract(x.xyx*vec3(.1031,.11369,.13787));
  p+=dot(p,p.yzx+19.19);
  return fract((p.x+p.y)*p.z);
}
float castNoise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(castHash(i),castHash(i+vec2(1,0)),f.x),
             mix(castHash(i+vec2(0,1)),castHash(i+vec2(1)),f.x),f.y);
}
// A thin line that keeps its average weight when it is narrower than a pixel.
float castLine(float d,float w,float px){return (1.-smoothstep(w,w+px,d))*min(1.,2.*w/px);}

