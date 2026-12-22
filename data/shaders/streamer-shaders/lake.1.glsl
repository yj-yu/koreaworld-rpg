uniform float uTime,uNight,uFogNear,uFogFar;\
uniform vec3 uHC[4];\
uniform vec3 uSkyTint,uSunDir,uSunCol,uFogCol;\
varying float vMoj;\
varying vec3 vW;
vec2 windRipples(vec2 p,float t,vec2 foot,vec2 drift){
  vec3 kx=vec3(4.7,-4.9,15.1), kz=vec3(7.2,16.8,19.);
  vec3 pixel=abs(kx)*foot.x+kz*foot.y;
  vec3 resolved=1.-smoothstep(vec3(.75),vec3(3.),pixel);
  // Offset neighbouring packets with slowly advected, non-periodic
  // gradients. Fixed crossing wave trains otherwise form a diamond grid.
  vec2 q=p+drift;
  vec3 phase=kx*q.x+kz*q.y-vec3(9.18,13.1,15.41)*t;
  vec3 ridge=cos(phase)*resolved*vec3(.018,.009,.007);
  vec2 tilt=vec2(dot(kx,ridge),dot(kz,ridge));
  // Longer wind waves survive beyond the capillary band. Use the
  // projected wavelength on both axes to suppress distant moire.
  vec2 phaseLong=vec2(dot(q,vec2(-1.24,2.13)),dot(q,vec2(.74,3.7)))
                -vec2(4.92,6.08)*t+drift.yx*1.4;
  vec2 width=foot.x*vec2(1.24,.74)+foot.y*vec2(2.13,3.7);
  vec2 swell=cos(phaseLong)*(1.-smoothstep(vec2(.62),vec2(2.8),width));
  tilt+=mat2(-.041,.070,.012,.062)*swell;
  if(resolved.z>.001){
    // Short crosswind wavelets. Bend their fronts over the crests instead
    // of adding an independent grain that looks fixed to the screen.
    vec3 ax=vec3(-31.,17.,67.), az=vec3(26.,58.,45.);
    vec3 band=1.-smoothstep(vec3(.72),vec3(3.),abs(ax)*foot.x+az*foot.y);
    vec2 crest=q+tilt*.091+drift.yx*.61;
    vec3 fine=cos(ax*crest.x+az*crest.y-vec3(19.94,24.35,28.12)*t);
    vec3 slope=fine*band*vec3(.0047,.0032,.0019);
    tilt+=vec2(dot(ax,slope),dot(az,slope))*resolved.z;
  }
  return tilt;
}
// Peak-normalised GGX distribution. Broaden unresolved glints while
// reducing peak radiance. Sky and direct light use the same surface normal.
float waterGlint(float nh,float pixel){
  float a2=.0016+.009*smoothstep(.004,.14,pixel);
  float lobe=a2/(1.-nh*nh*(1.-a2));
  return lobe*lobe*(.0016/a2);
}

varying vec2 lakeBed;
uniform float uLakeValid;
uniform mat4 uLakeClip;
uniform sampler2D uLakeFrame;
// Intersect the reflected ray with the previous view's linear depth.
// Use a distant starting plane to avoid sampling the water itself. A
// disocclusion, the sky or an offscreen hit falls back to the sky tint.
vec4 lakeMirror(vec3 ray){
  vec4 origin=uLakeClip*vec4(vW,1.);
  vec4 dir=uLakeClip*vec4(ray,0.);
  if(dir.w<.15 || ray.y<.015)return vec4(0.);
  float t=125.;
  vec4 hit;
  float edge=0.;
  for(int i=0;i<4;i++){
    vec4 p=origin+dir*t;
    vec2 uv=.5+.5*p.xy/p.w;
    edge=.5-max(abs(uv.x-.5),abs(uv.y-.5));
    if(edge<0.)return vec4(0.);
    hit=textureLod(uLakeFrame,uv,0.);
    float dt=(hit.a-p.w)/dir.w;
    if(abs(dt)<.75+.018*t)
      return vec4(min(hit.rgb,vec3(3.)),smoothstep(0.,.055,edge)*smoothstep(2.,10.,t));
    t+=dt;
    if(t<1. || t>600.)break;
  }
  return vec4(0.);
}
vec3 lwN(vec2 p){\
vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);\
vec4 j=mod(vec4(i,i+1.),289.),h=fract(sin(j.xzxz*127.1+j.yyww*311.7)*43758.5);\
float a=h.y-h.x,b=h.z-h.x,k=h.w-h.z-a;\
return vec3(h.x+a*u.x+(b+k*u.x)*u.y,6.*f*(1.-f)*vec2(a+k*u.y,b+k*u.x));\
}\
void main(){\
float t=uTime,dm=length(cameraPosition-vW),de=exp(-dm*.0015),a=.52;\
vec2 q=vW.xz*.095;\
vec3 w=vec3(0.);\
mat2 R=mat2(.8,-.6,.6,.8),M=mat2(1.);\
for(int i=0;i<3;i++){\
vec3 n=lwN(q+vec2(t*(i==1?-.32:.36),t*(i==2?-.25:.22)));\
w+=vec3(n.x*a,(n.yz*M)*a);\
q=R*q*2.08+17.3;\
M=R*M*2.08;\
a*=.52;\
}\
float h=w.x*2.-.93,spk=lwN(vW.xz*.62+vec2(t*.85,-t*.6)).x;\
vec2 g=w.yz*de*.51;
vec2 pixel=fwidth(vW.xz);
float footprint=max(pixel.x,pixel.y);
if(footprint<.55){
  vec3 chop=lwN(vW.xz*2.72+vec2(t*1.1,-t*.8));
  vec2 drift=vec2(h,spk)*.21+vec2(chop.x-.5,chop.y*.25)*.115;
  g+=(windRipples(vW.xz,t,pixel,drift)*.85+chop.yz*.24)*(1.-smoothstep(.075,.55,footprint));
}
// Sheltered water has a shorter fetch than the open river.
g*=mix(.38,1.,vMoj);
vec3 N=normalize(vec3(g.x*.44,1.,g.y*.44));
vec3 V=normalize(cameraPosition-vW),L=normalize(uSunDir),H=normalize(L+V);
float fr=.0204+.9796*pow(1.-clamp(dot(N,V),0.,1.),5.);
vec3 body=mix(uHC[0],uHC[1],clamp(.51+.23*h,0.,1.));
vec3 sky=mix(uHC[2],uSkyTint,.32*(1.-uNight));
float shelf=lakeBed.y*exp(-2.9*max(0.,lakeBed.x));
body=mix(body,vec3(.26,.235,.15)*(.78+.34*spk),shelf*(1.-uNight));
vec3 col=mix(body,sky,.052+.78*fr);
if(uLakeValid>.5 && vMoj<.01 && dm<450.){
  vec3 ray=reflect(-V,normalize(vec3(N.x*.41,1.,N.z*.41)));
  vec4 hit=lakeMirror(ray);
  // This shader decodes the display-like lake palette below. Convert the
  // linear history back to that palette before mixing in the reflection.
  col=mix(col,sqrt(hit.rgb*.87),hit.a*(.23+.62*fr)*(1.-smoothstep(200.,450.,dm)));
}
float nh=clamp(dot(N,H),0.,1.);
float sunVis=smoothstep(-.05,.12,L.y)*(1.-uNight*.72)+uNight*.22;
float glint=waterGlint(nh,footprint);
col+=mix(uSunCol,vec3(.55,.72,1.),uNight)*sunVis*(glint*3.8+pow(nh,108.)*.42+pow(nh,12.)*.095*fr);
if(vMoj>0.){
vec2 rel=vW.xz-vec2(114.267,-292.6);
float x=dot(rel,vec2(.99834,.05752));
float z=dot(rel,vec2(-.05752,.99834));
float clipM=abs(x)-13.75;
float wallM=1.-smoothstep(-2.,2.5,clipM);
float inner=1.-smoothstep(14.,55.,dm);
float chop=0.;
if(inner>0.){
vec3 capillary=lwN(vec2(x*8.75+z*.91-t*1.9+h,z*3.48-x*.76-t*.6+spk));
chop=inner*(capillary.x-.5+.18*capillary.y);
}
float ripple=clamp(.48+.29*g.x+.14*g.y+.5*(spk-.5)+.69*chop,0.,1.);
vec3 rayM=reflect(-V,normalize(vec3(N.x*.19+chop*.13,1.,N.z*.27)));
float slopeM=1./max(.065,rayM.y);
float mouth=x+rayM.x*(3.6*slopeM);
float bankM=smoothstep(7.58,9.2,abs(z+rayM.z*(4.8*slopeM)));
float edgeM=abs(abs(mouth)-13.75);
float bM=1./(1.+edgeM*edgeM*.075);
float foamM=1.-smoothstep(-59.,-37.,x);
float rimM=1./(1.+clipM*clipM*.029);
float sideM=smoothstep(1.7,5.4,abs(z+1.5+g.y*.55));
float m=.45*spk+.49*ripple+.061+.19*h+chop*.56;
float glints=smoothstep(.48,1.06,m);
vec3 ribbon=mix(vec3(.38,.65,1.),vec3(.98,.61,.83),smoothstep(-2.,3.,z+2.*g.y));
vec3 litStone=ribbon*(rimM*(.083+.54*glints)+bM*(.24+.32*ripple));
litStone+=vec3(.84,.91,1.)*foamM*(.076+.44*glints)+vec3(.37,.29,.54)*sideM*(.07+.19*ripple);
litStone+=vec3(1.,.72,.45)*glints*glints*(.11+.23*sideM);
vec3 openM=col*.83+vec3(.036,.031,.029);
vec3 stoneM=vec3(.169,.191,.181)+ripple*vec3(.13,.115,.092);
vec3 dayM=mix(openM,stoneM,bankM);
dayM*=1.-wallM*.53;
float sheenM=glints*glints;
dayM+=vec3(.93,.93,.86)*sheenM*(.16+.16*foamM+.15*(1.-bankM)*sheenM)*(1.-wallM*.86);
vec3 nightM=col*(1.-wallM*.61)+vec3(.028,.038,.061)+litStone*.82;
vec3 localC=mix(dayM,nightM,uNight);
col=mix(col,localC*max(.58,1.+(.46+.27*uNight)*chop),vMoj);
}\
float fg=smoothstep(uFogNear,uFogFar,dm);\
{\
float gap=max(dm-55.,0.);\
float a=1.-fg;\
float b=a*a;\
fg+=.45*b*b*gap/(gap+.35*uFogFar);\
}\
if(uFogNear<0.)fg=1.-exp(dm/uFogNear);\
col=mix(col,pow(uFogCol,vec3(.4545)),fg);
#ifndef TONE_MAPPING
col=max(col,vec3(0.));
col=col*col*(.92+.59*min(col,vec3(1.)));
#endif
gl_FragColor=vec4(col,mix(.94,.98,fr)*(1.-fg*.15));}
