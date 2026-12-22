
attribute vec3 axis;
varying vec3 vColour;
varying vec3 vTube;
void main(){
  vec3 q=(modelViewMatrix*vec4(position,1.)).xyz;
  float d=max(length(q),.01);
  vec3 line=mat3(modelViewMatrix)*axis, side=cross(q,line);
  float radius=.5*abs(uv.x), spread=min(5.,.15+d*.0019)+1.55*radius;
  // A 1 cm ribbon marks a bank road. Expand it only for distant views,
  // beyond the detailed street lamps. The two ends share a whole lamp count.
  bool bank=abs(uv.x)<.02;
  if(bank)spread=clamp(.0048*d,1.,12.);
  q+=side*inversesqrt(max(dot(side,side),1.e-8))*sign(uv.x)*spread;
  vTube=vec3(sign(uv.x),radius/spread,uv.y);
  vColour=color*(1.-smoothstep(1450.,4900.,d));
  if(bank){
    vTube.z=-1.-uv.y*max(2.,floor(length(axis)/34.+.5));
    vColour*=smoothstep(180.,380.,d)*(1.-smoothstep(1600.,3100.,d));
  }
  gl_Position=projectionMatrix*vec4(q,1.);
}
