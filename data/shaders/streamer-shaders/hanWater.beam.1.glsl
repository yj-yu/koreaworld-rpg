
uniform vec3 uF;
varying vec3 vTube,vColour;
void main(){
  float x=abs(vTube.x), r=vTube.y;
  float aa=max(.01,min(.68,fwidth(x)*.55));
  if(vTube.z<0.){
    float u=-vTube.z;
    float lamp=fract(floor(u)*.618);
    float du=max(.001,fwidth(u));
    vec2 point=vec2((fract(u)-.5)/du,vTube.x/max(.01,fwidth(vTube.x)));
    float r2=dot(point,point);
    vec3 tone=mix(vColour*vColour,vColour*vec3(.84,1.17,1.96),smoothstep(.68,.89,lamp));
    float hot=exp(-1.23*r2),glow=exp(-.135*r2)*(1.-smoothstep(.6,1.,x));
    gl_FragColor=vec4(tone*uF.z*(.83+.42*lamp)*(3.5*hot+.85*glow)*(1.-smoothstep(.25,1.,du)),1.);
    return;
  }
  float core=(1.-smoothstep(max(0.,r-aa),r+aa,x))*min(1.,r/max(.01,aa)+.36);
  float halo=max(0.,1.-x);
  vec3 c=mix(vColour,vColour*vColour,.55);
  gl_FragColor=vec4(uF.z*(c*(.54*halo*halo+.86*core)+vColour*.28*core),1.);
}
