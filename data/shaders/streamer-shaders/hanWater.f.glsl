
#define S smoothstep
#define C(x) clamp(x,0.,1.)
#include <fog_pars_fragment>
uniform vec3 uF,uL,uC[4],uP[NB];
uniform vec3 uBanpo;
uniform samplerCube uRiverSky;
uniform vec3 uRiverLight;

vec2 rainSlope(vec2 p,float time,float foot){
  vec2 uv=p*2.;
  vec2 cell=mod(floor(uv),2048.);
  vec3 h=fract(cell.xyx*vec3(.1031,.103,.0973));
  h+=dot(h,h.yzx+33.33);
  h=fract((h.xxy+h.yzz)*h.zyx);
  vec2 q=fract(uv)-.5-(h.xy-.5)*.30;
  float r=length(q), age=fract(h.z+time*1.47);
  float fade=smoothstep(.0,.09,age)*(1.-smoothstep(.23,.93,age));
  float d=(r-.29*age)/(.022+foot);
  float pulse=d*(1.-smoothstep(.12,1.64,abs(d)))*fade;
  return (pulse/max(.001,r))*q*(1.-smoothstep(.255,.345,r));
}


vec2 windRipples(vec2 p,float t,vec2 foot,vec2 drift){
  p*=1.25; foot*=1.25; t*=1.118034;
  vec3 kx=vec3(4.7,-4.9,15.1), kz=vec3(7.2,16.8,19.);
  vec3 pixel=abs(kx)*foot.x+kz*foot.y;
  vec3 resolved=1.-smoothstep(vec3(.75),vec3(3.),pixel);
  // Offset neighbouring packets with slowly advected, non-periodic
  // gradients. Fixed crossing wave trains otherwise form a diamond grid.
  vec2 q=p+drift;
  vec3 phase=kx*q.x+kz*q.y-vec3(9.18,13.1,15.41)*t;
  vec3 ridge=cos(phase)*resolved*vec3(.018,.009,.007);
  vec2 tilt=vec2(dot(kx,ridge),dot(kz,ridge));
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

uniform vec4 uA[NB],uB[NB];
varying vec3 vW;
varying float vU,vIndex;
#ifdef RIVER_LATTICE
uniform highp sampler2D uLattice;
#else

vec4 corners(vec2 i){
  vec4 j=mod(vec4(i,i+1.),289.);
  return fract(sin(j.xzxz*127.1+j.yyww*311.7)*43758.5);
}
#endif
varying vec4 vBank;
uniform sampler2D tSeoulNight;
// Approximate a reflected ray hitting the illuminated bank. Fetch the same
// 40 m field as the terrain, at the shoreline, road and building setbacks.
// Level zero avoids bleeding an intersection across an unlit stretch of park.
vec3 district(vec2 p){
  vec2 st=(p+vec2(20992.,19968.))/40960.;
  if(any(greaterThan(abs(st-.5),vec2(.499))))return vec3(0.);
  return textureLod(tSeoulNight,vec2(st.x,1.-st.y),0.).rgb;
}
uniform vec4 uRows[128];
vec3 shoreLight(vec2 view,float slope,vec2 wave,float spk,float aa){
  float width=length(vBank.xy);
  vec2 normal=vBank.xy/width, tangent=vec2(normal.y,-normal.x);
  float facing=dot(normal,view);
  if(abs(facing)<.16)return vec3(0.);
  float t=width*max(0.,facing>0.?vU:1.-vU)/abs(facing);
  float y=(t+95.)*slope;
  if(t>1950.||y>170.)return vec3(0.);
  vec2 hit=vW.xz+t*view;
  vec2 land=sign(facing)*normal;
  vec3 front=max(district(hit-48.*land),district(hit+27.*land));
  vec3 road=max(front,max(district(hit+99.*land),district(hit+170.*land)));
  vec3 city=max(road*.67,max(district(hit+263.*land),district(hit+384.*land)));
  float angle=S(.16,.53,abs(facing));
  float visibility=angle*(1.-S(760.,1950.,t));
  float grain=S(.32,.91,spk+.55*wave.y+.25*wave.x);
  float start=facing>0.?vBank.w:vBank.z;
  float row=start+dot(view,tangent)*(t+75.)/365.;
  int first=facing>0.?59:0, last=facing>0.?128:59;
  int centre=clamp(int(row+.5),first+2,last-3);
  vec3 trail=vec3(0.);
  vec2 lateral=vec2(-view.y,view.x);
  for(int i=-2;i<=2;i++){
    vec4 ends=uRows[centre+i];
    vec2 line=ends.zw-ends.xy, p=ends.xy-vW.xz;
    float across=dot(line,lateral);
    if(abs(across)<12.)continue;
    float k=-dot(p,lateral)/across;
    if(k<-.07||k>1.07)continue;
    float d=dot(p+line*k,view);
    if(d<0.||d>1900.)continue;
    float dist=d+length(cameraPosition.xz-vW.xz);
    float count=max(2.,floor(length(line)/34.+.5));
    float radius=min(14.,.8+d*.018);
    float u=k*count+(wave.x+.37*(spk-.5))*radius*count/across;
    if(u<0.||u>count)continue;
    float dx=abs((fract(u)-.5)*across)/count;
    float blur=min(4.,aa*.19+d*.004);
    float spot=1.-S(.13,2.3+blur,dx);
    float tail=(d*slope-20.+wave.y*6.)/(5.+.037*d);
    float lamp=fract((floor(u)+1.)*.618);
    vec3 tone=mix(vec3(1.,.53,.16),vec3(.86,.88,1.),S(.68,.89,lamp));
    float brightness=(.57+.78*lamp)*S(180.,380.,dist)*(1.-S(1500.,2900.,dist));
    trail+=tone*brightness*spot*(.34+2.07*grain*grain)/(1.+tail*tail);
  }
  float tail=(y-20.+wave.y*6.)/(5.+.045*t);
  vec3 street=vec3(1.,.55,.22)*road.r*(.026+.26*grain)/(1.+tail*tail);
  float windows=.5+.5*cos(dot(hit,vec2(.093,.071))+wave.y*2.);
  float floors=S(3.,18.,y)*(1.-S(52.,170.,y));
  vec3 glow=city.g*vec3(.47,.73,1.)+city.b*vec3(1.,.74,.47);
  return visibility*(trail+street+glow*floors*(.035+.63*grain*windows*windows));
}
vec3 vn(vec2 p){
  vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
  #ifdef RIVER_LATTICE
  vec4 h=texelFetch(uLattice,ivec2(mod(i,289.)),0);
  #else
  vec4 h=corners(i);
  #endif
  float a=h.y-h.x,b=h.z-h.x,k=h.w-h.z-a;
  return vec3(h.x+a*u.x+(b+k*u.x)*u.y,6.*f*(1.-f)*vec2(a+k*u.y,b+k*u.x));
}
// Project a vertical silhouette onto a horizontal reflector. Distances
// are in the local metre frame of the tower and the water fragment.
void skyline(inout vec3 col,vec4 b,vec3 tint,vec3 crown,vec2 view,float slope,vec2 wave,float glass){
  vec2 ray=b.xy-vW.xz;
  float along=dot(ray,view);
  if(along<5.||along>3800.)return;
  float y=slope*along;
  if(y>1.32*b.w)return;
  float jitter=2.2+min(42.,.056*along);
  // A facet tilted across the sightline moves the image sideways.
  // The longitudinal tilt breaks the column into bands of sky and glass.
  vec2 side=vec2(view.y,-view.x);
  float split=dot(wave,side);
  float edge=abs(dot(ray,side)+split*jitter*1.6);
  float mask=1.-S(b.z*.67,b.z+jitter,edge);
  if(mask<=0.)return;
  float head=(y+dot(view,wave)*jitter*2.4)/b.w;
  mask*=S(-.03,.09,head)*(1.-S(.88,1.18,head))*(1.-S(1800.,3800.,along));
  float face=.5+.5*split;
  vec3 day=mix(vec3(.085,.14,.19),tint,.23+.13*head);
  mask*=mix(.34,1.,S(.02,.88,face));
  float glow=S(.12,.85,wave.y+.43);
  // Bright upper lattice and observation decks fall farther out on the water.
  float high=S(.72,.91,head);
  vec3 night=mix(tint,crown,high)*(.035+glow*glow*(.28+.42*high));
  col=mix(col,mix(day,night,S(.16,.99,uF.z)),mask*glass);
}
// Project a broken image of each facade along the reflected sightline.
// Angular panel spacing follows the glazing atlas in bake-sebit.mjs. The
// smooth colour across panes estimates the optical spread on rough water.
void sevit(inout vec3 light,inout float nearest,vec2 p,vec2 view,float slope,
           vec2 ripple,vec2 axis,vec2 radii,float height,float bays){
  mat2 basis=mat2(axis,vec2(-axis.y,axis.x));
  vec2 q=(p+ripple*.92)*basis/radii, v=view*basis/radii;
  float a=dot(v,v), b=dot(q,v), det=b*b-a*(dot(q,q)-1.);
  if(det<=0.||b>=0.)return;
  float t=(-b-sqrt(det))/a;
  if(t<0.||t>nearest)return;
  nearest=t;
  float spread=min(8.,1.+t*.083);
  float y=t*slope+ripple.y*spread;
  float head=height-1.95;
  float mask=S(0.,2.6,y)*(1.-S(head*.76,height+spread,y))*S(0.,.13,det/a);
  vec2 hit=q+t*v;
  float angle=mod(atan(hit.y,hit.x)+6.2831853,6.2831853);
  // Only Solvit's glass crescent is backlit.
  if(bays<40.){
    mask*=S(1.56,1.87,angle)*(1.-S(5.39,5.71,angle));
    angle=(angle-1.7)*1.632;
  }
  float phase=angle*(bays/64.);
  float row=256.-clamp(y-1.95,0.,19.)*9.143;
  float h=4.03+1.2*sin(phase*2.+row*.032)+.7*cos(row*.052-phase*3.);
  vec3 hue=.5+.5*cos(vec3(h)-vec3(0.,2.094,4.189));
  vec3 lobby=vec3(1.,.66,.29)*(.17+.62*S(-.3,.5,cos(phase*9.-1.)));
  hue=mix(lobby,hue*hue+.014,S(4.,7.,y));
  float glint=S(-.41,.69,ripple.x*.73+ripple.y*.6);
  float transom=.25+.75*S(-.6,.52,cos(phase*14.+.7*ripple.x));
  light=hue*mask*transom*(.16+1.02*glint*glint);
}
// One edge of a footbridge faces the observer. Use the actual lamp spacing
// and deck slope, with a wider reflection at shallow viewing angles.
vec3 walkway(vec2 p,vec2 axis,vec3 deck,vec2 view,float slope,vec2 ripple,float nearest){
  vec2 n=vec2(-axis.y,axis.x);
  float side=dot(n,p), across=dot(n,view);
  if(side*across>=0.||abs(across)<.035)return vec3(0.);
  float t=(abs(side)-deck.y)/abs(across);
  if(t<0.||t>min(nearest,115.))return vec3(0.);
  float s=dot(p+view*t,axis)+ripple.x*min(1.5,.22+t*.022);
  if(s<0.||s>deck.x)return vec3(0.);
  float height=1.95+deck.z*s;
  float spread=.5+t*.089;
  float y=t*slope-height+ripple.y*spread;
  float bulb=abs(mod(s,6.)-3.);
  float core=1.-S(.045,.28+min(1.1,t*.014),bulb);
  float d=(y-1.43)/spread, edge=(y+.12)/spread;
  float ends=S(0.,3.,min(s,deck.x-s))*S(.035,.26,abs(across));
  float spill=ends*(.12/(1.+edge*edge)+core/(1.+d*d));
  return vec3(1.,.65,.3)*spill*(.4+S(-.38,.48,ripple.x))*(1.-S(62.,115.,t));
}
#ifdef RIVER_MIRROR
// What stands across the river, read back from the picture itself: the last
// finished frame, or on phones the opaque part of this one. River water is
// flat, so a reflected ray needs a point to aim at and no search. Depth, where
// the frame has it, moves that point onto what is really there.
uniform highp sampler2D uMirror,uMirrorDepth;
uniform mat4 uMirrorVP;
uniform vec4 uMirrorInfo; // ready, has depth, linear colour, water level
uniform vec2 uMirrorClip;
float mirrorDepth(vec2 at){
  return uMirrorClip.x*uMirrorClip.y/mix(uMirrorClip.y,uMirrorClip.x,textureLod(uMirrorDepth,at,0.).x);
}
// rgb is squared display colour, close to light. a is how far to trust it.
vec4 mirrorRay(vec3 ray,float dist,inout float travel,float fit){
  vec3 at=vW+ray*travel;
  vec4 clip=uMirrorVP*vec4(at,1.);
  if(clip.w<=.1)return vec4(0.);
  vec2 uv=.5+.5*clip.xy/clip.w;
  float trust=1.;
  if(uMirrorInfo.y>.5){
    if(fit>0.){
      float bankTravel=travel;
      // Six strides, each four times the last, find what the ray first passes
      // behind. A short first stride keeps a bank at its own foot.
      float far=max(1.2,.03*dist);
      travel=9000.;
      for(int i=0;i<6;i++){
        vec4 q=uMirrorVP*vec4(vW+ray*far,1.);
        vec2 p=.5+.5*q.xy/max(q.w,.1);
        if(q.w<=.1||p.y>.998)break;
        float z=mirrorDepth(clamp(p,vec2(.002),vec2(.998)));
        // The river itself is in the depth too. Far out one pixel spans many
        // metres of it, so what lies at water level is never an obstacle.
        if(q.w>z*1.0005+.02&&mix(cameraPosition.y,vW.y+ray.y*far,z/q.w)>vW.y+.12){
          travel=length(cameraPosition+(vW+ray*far-cameraPosition)*(z/q.w)-vW);
          break;
        }
        far*=4.;
      }
      // Then slide along the ray onto that surface.
      at=vW+ray*travel;
      clip=uMirrorVP*vec4(at,1.);
      if(clip.w>.1){
        float z=mirrorDepth(clamp(.5+.5*clip.xy/clip.w,vec2(.002),vec2(.998)));
        travel=clamp(length(cameraPosition+(at-cameraPosition)*(z/clip.w)-vW),.4,9000.);
      }
      travel=mix(bankTravel,travel,fit);
      at=vW+ray*travel;
      clip=uMirrorVP*vec4(at,1.);
      if(clip.w<=.1)return vec4(0.);
      uv=.5+.5*clip.xy/clip.w;
    }
    // Someone standing between the eye and this water is not in the mirror.
    float z=mirrorDepth(clamp(uv,vec2(.002),vec2(.998)));
    trust*=S(.72,.94,z*length(at-cameraPosition)/(clip.w*dist));
    // Nor is the river's own surface.
    trust*=S(.05,.3,mix(cameraPosition.y,at.y,z/clip.w)-vW.y);
  }
  // Past the top of the picture, hold its last row for a while.
  trust*=1.-S(1.02,1.75,uv.y);
  trust*=S(-.10,.02,uv.x)*(1.-S(.98,1.10,uv.x))*S(-.02,.02,uv.y);
  vec3 c=textureLod(uMirror,clamp(uv,vec2(.003),vec2(.997,.985)),0.).rgb;
  c=uMirrorInfo.z>.5?min(c,vec3(6.))*.8:c*c;
  return vec4(c,trust);
}
#endif
void main(){
  float t=uF.x,dm=length(cameraPosition-vW),a=.52,seen=0.,painted=1.;
  vec2 foot=fwidth(vW.xz);
  float pixel=max(foot.x,foot.y);
  vec2 q=vW.xz*.13;
  vec3 w=vec3(.5*.52*(1.+.6+.36+.216),0.,0.);
  mat2 R=mat2(.8,-.6,.6,.8),M=mat2(1.);
  // One lattice cell projects to less than one pixel near the horizon.
  // Converge to its mean height, removing the unresolved slope without
  // changing the waterline. Later octaves have even smaller cells.
  // At grazing angles the footprint is long and narrow. Its area keeps
  // cross-view variations that the longest axis alone would erase.
  vec2 dx=dFdx(vW.xz),dy=dFdy(vW.xz);
  float cellWidth=sqrt(abs(dx.x*dy.y-dx.y*dy.x));
  // Limit anisotropy for extremely long footprints. Otherwise a distant
  // wave can change slope several times between adjacent screen rows.
  float footprint=.13*max(cellWidth,pixel*.32);
  for(int i=0;i<4;i++){
    if(footprint>=1.)break;
    vec3 n=vn(q+vec2(t*(i==1?-.34:.38),t*(i==2?-.28:.24)));
    n=(n-vec3(.5,0.,0.))*(1.-S(.25,1.,footprint));
    w+=vec3(n.x*a,(n.yz*M)*a);
    footprint*=2.1;
    q=R*q*2.1+17.3;M=R*M*2.1;a*=.6;
  }
  float h=w.x*2.-.93,spk=.5;
  if(cellWidth<1.82)spk=mix(vn(vW.xz*.55+vec2(t*.9,-t*.65)).x,.5,S(.45,1.82,cellWidth));
  float de=exp(-dm*.0017),ea=S(-79.,-64.,min(vU,1.-vU)*length(vBank.xy)),wb=1.-ea;
  // Keep the broad motion, but reduce its slope to 40% of the old
  // value. Reuse the moving noise to bend and vary short wave packets
  // independently of the camera, without an extra noise lookup.
  vec2 g=w.yz*de*.264;
  if(pixel<.65){
    vec2 drift=vec2(h,spk-.5)*.46+w.yz*.044;
    float packet=.91+.42*(spk-.5)+.22*h;
    g+=windRipples(vW.xz,t,foot,drift)*packet;
  }
  float close=1.-S(.012,.10,pixel);
  if(close>.001){
    vec2 chop=vn(R*vW.xz*11.+vec2(-t*2.2,t*.87)).yz*R;
    g+=chop*(.29*close);
    if(uRiverLight.y>.001)g+=rainSlope(vW.xz,t,min(foot.x,foot.y))*close*uRiverLight.y*1.6;
  }
  vec3 N=normalize(vec3(g.x*.16,1.,g.y*.16));
  vec3 V=normalize(cameraPosition-vW),H=normalize(normalize(uL)+V);
  // Air to water, n = 1.333. Keep crest backs dark at grazing angles.
  float fr=.0204+.9796*pow(1.-C(dot(N,V)),5.);
  float nh=C(dot(N,H));
  vec3 col=mix(mix(uC[0],uC[1],C(.5+.3*h)),uC[2],min(fr*(.74+uF.z*.12),.84))*mix(1.,.94,wb);
  if(uRiverLight.x>.5){
    // Sample the shared filtered sky. Keep rays that dip below the
    // horizon out of the probe's artificial ground hemisphere.
    vec3 ray=reflect(-V,N);
    ray.y=max(.055,ray.y);
    vec3 sky=textureLod(uRiverSky,ray,.62+.75*(1.-de)+.53*uRiverLight.z).rgb;
    sky=sky/(1.+.78*sky);
    float day=1.-S(.58,.98,uF.z);
    sky=mix(sky,vec3(.445,.481,.515),day*uRiverLight.z*.79);
    // Approximate shallow sediment through a refracted ray near the bank.
    // The strip has no measured bed depth or underwater scene texture.
    vec3 body=mix(uC[0],uC[1],C(.47+.36*h));
    float bank=1.-S(.035,.19,min(vU,1.-vU));
    if(bank>.001){
      vec3 under=refract(-V,N,.75);
      float depth=.5+2.*(1.-bank);
      vec2 bed=vW.xz+under.xz*(depth/max(.2,-under.y));
      float silt=vn(bed*.64).x;
      // Attenuate the reflected bed colour over the return path.
      vec3 transmission=exp(-vec3(.89,.59,.72)*depth/max(.28,-under.y));
      float sand=vn(bed*2.24+vec2(silt)).x;
      vec3 bottom=vec3(.24,.205,.128)*(.42+.71*silt+.36*sand);
      body=mix(body,bottom,bank*transmission*(1.-uF.z));
    }
    float mirror=(.115+.83*fr)*S(-.12,.13,V.y);
    vec3 water=mix(body*(1.-.24*uRiverLight.z),sky,mirror);
    col=mix(col,water,.34+.52*day);
  }
  #ifdef RIVER_MIRROR
  if(uMirrorInfo.x>.5){
    vec3 toEye=normalize(vec3(V.x,0.,V.z)+vec3(1.e-5,0.,0.));
    // Waves too small for this pixel still scatter the image, mostly up and
    // down the line of sight. Slope spread follows a light breeze, estimated.
    float blur=mix(.012,.060,S(.012,.55,pixel))*(.55+.45*uWave);
    // A shallow pixel may straddle metres of water and a few centimetres
    // of bank. Fade unreliable depth hits into the geometric bank estimate.
    float depthFit=1.-S(.9,5.,pixel)*(1.-S(.13,.32,V.y));
    // When depth is missing or uncertain, looking along the bank
    // can switch the distance from 40 m to 2600 m in a pixel.
    // Ease both banks towards the horizon in inverse distance.
    float across=dot(normalize(vBank.xy),-toEye.xz);
    float facing=max(.12,abs(across));
    float path=clamp(length(vBank.xy)*(across>0.?vU:1.-vU),40.*facing,2600.*facing);
    if(uMirrorInfo.y<.5||depthFit<1.)facing=mix(path/2600.,facing,S(0.,.12,abs(across)));
    float travel=path/facing;
    vec3 sum=vec3(0.);
    float mirrored=0.;
    for(int i=0;i<6;i++){
      // Three pairs of slopes, packed more tightly near the peak.
      // Aim with the first rising ray. Keep offsets tied to the water
      // normal so that the skyline does not sparkle as the camera pans.
      float ring=floor(float(i)*.5);
      float o=(1.-mod(float(i),2.)*2.)*(.18+.29*ring+.11*ring*ring)*blur;
      vec3 n=normalize(N+toEye*o);
      float c=dot(n,V);
      if(c<.0)n=normalize(n+V*(.01-2.*c)),c=dot(n,V);
      vec3 ray=reflect(-V,n);
      ray.y=abs(ray.y)+.0015;
      ray=normalize(ray);
      float f=.0204+.9796*pow(1.-C(c),5.);
      vec4 hit=mirrorRay(ray,dm,travel,i==0?depthFit:0.);
      vec3 open=uC[2]*uC[2];
      if(uRiverLight.x>.5){
        open=textureLod(uRiverSky,vec3(ray.x,max(.055,ray.y),ray.z),1.).rgb;
        open=open/(1.+.78*open);
        open*=open;
      }
      sum+=f*mix(open,hit.rgb,hit.a);
      mirrored+=f;
      seen+=hit.a/6.;
    }
    // Lamps far across the river are too small for the mirror and stay
    // painted. A bank close by shows only what really stands on it.
    painted=S(250.,520.,travel);
    // Light returned from inside the turbid water, then the mirror on top.
    vec3 body=mix(uC[0],uC[1],C(.47+.36*h));
    body*=body*(1.-.3*uRiverLight.z);
    vec3 image=sqrt(sum/6.+body*(1.-mirrored/6.));
    col=mix(col,image,.35+.65*seen);
  }
  #endif
  vec2 camera=cameraPosition.xz-vW.xz;
  float aerial=S(90.,410.,cameraPosition.y-vW.y)*S(.56,.98,uF.z);
  col=mix(col,vec3(.009,.033,.078)+col*vec3(.34,.47,.62),aerial);
  float dl=max(.05,length(camera)), eye=cameraPosition.y-vW.y;
  vec2 view=-camera/dl;
  float slope=max(.00001,eye/dl);
  float aa=max(.02,min(5.,fwidth(dm)));
  float glass=(1.-S(.45,1.15,slope))*S(.02,1.3,eye)*(.68-.32*S(400.,1900.,dl))*ea*(1.-seen);
  vec2 wave=clamp(N.xz*3.35+vec2(h*.31+(spk-.5)*.25,h*.16+(spk-.5)*.56),vec2(-1.),vec2(1.));

  if(glass>.001){
    if(vW.x<1600.&&vW.x> -8200.){
      skyline(col,vec4(-3328.05,5180.14,34.56,261.06),vec3(.96,.56,.18),vec3(1.,.72,.34),view,slope,wave,glass);
      vec2 offset=vec2(-4557.26,4493.84)-vW.xz;
      if(abs(dot(offset,vec2(view.y,-view.x)))<355.){
        skyline(col,vec4(-4483.26,4414.52,31.32,335.15),vec3(.94,.37,.32),vec3(1.,.09,.074),view,slope,wave,glass);\
skyline(col,vec4(-4427.72,4371.41,31.32,259.20),vec3(.78,.39,.38),vec3(.94,.11,.09),view,slope,wave,glass);\
skyline(col,vec4(-4581.57,4498.40,30.80,191.98),vec3(.27,.45,.64),vec3(.98,.66,.28),view,slope,wave,glass);\
skyline(col,vec4(-4692.96,4584.85,30.18,183.98),vec3(.27,.45,.64),vec3(.98,.66,.28),view,slope,wave,glass);\
skyline(col,vec4(-4600.80,4600.03,33.57,289.98),vec3(.27,.45,.64),vec3(.98,.66,.28),view,slope,wave,glass);
      }
    }\
else if(vW.x>6200.&&vW.x<15300.){\
skyline(col,vec4(10999.58,5986.31,37.52,569.96),vec3(.48,.59,.78),vec3(1.,.81,.49),view,slope,wave,glass);\
}
  }

  // Cast the planar reflected view onto the near edge of each deck. The
  // signed longitudinal coordinate follows the view as the observer moves.
  int first=min(max(0,int(vIndex+.5)-1),NB-3);
  vec3 shine=vec3(0.);
  vec2 site=vW.xz-vec2(1526.51,6035.68);
  if(uF.z>.01 && dot(site,site)<160000. && dm<1800. && eye>.01){
    float radius=length(site);
    vec2 chop=vn(vW.xz*2.9+vec2(t*1.75,-t*1.85)).yz;
    vec2 ripple=wave+vec2(spk-.5,dot(g,view)*.21)+chop*.51;
    float nearest=500.;
    sevit(shine,nearest,site-vec2(-34.00,44.00),view,slope,ripple,vec2(0.57352,-0.81919),vec2(39.80,20.00),28.95,88.);
    sevit(shine,nearest,site-vec2(59.30,-39.80),view,slope,ripple,vec2(0.77757,-0.62879),vec2(24.60,19.30),22.95,72.);
    sevit(shine,nearest,site-vec2(-41.00,-48.60),view,slope,ripple,vec2(0.94924,-0.31457),vec2(16.40,11.70),14.95,36.);
    if(radius<240.){
    shine+=walkway(site-vec2(-9.00,52.00),vec2(0.463498,0.886098),vec3(73.36,3.00,-0.004499),view,slope,ripple,nearest);
    shine+=walkway(site-vec2(78.00,-28.75),vec2(0.971688,0.236267),vec3(75.13,3.00,-0.017570),view,slope,ripple,nearest);
    shine+=walkway(site-vec2(-1.00,24.00),vec2(0.725953,-0.687745),vec3(52.35,3.00,0.000000),view,slope,ripple,nearest);
    shine+=walkway(site-vec2(-29.00,3.00),vec2(-0.293907,-0.955834),vec3(39.40,2.15,0.000000),view,slope,ripple,nearest);
    shine+=walkway(site-vec2(-22.00,-53.00),vec2(0.993653,0.112489),vec3(53.34,2.15,0.000000),view,slope,ripple,nearest);
    }
    shine*=(1.-S(180.,400.,radius))*(1.-S(1000.,1800.,dm));
  }
  if(uF.z>.01 && eye>.01 && slope<.75 && dm<2400.){
    float extent=S(138.,255.,length(site))*(1.-S(1550.,2400.,dm));
    shine+=shoreLight(view,slope,wave,spk,aa)*extent*painted;
  }
  float shade=0., wake=0., pierLight=0.;
  for(int j=0;j<3;j++){
    int i=first+j;
    vec2 o=uA[i].xy,u=uA[i].zw,n=vec2(-u.y,u.x);
    vec4 b=uB[i];
    vec2 rel=vW.xz-o;
    float side=dot(rel,n), hw=abs(b.z), dist=abs(side)-hw;
    // The lit rail piers and the fountain bridge have a longer sheen.
    // Restrict it to these spans. The same three candidates still cover
    // every reflecting triangle in the confluence and on the far bank.
    bool beacon=b.z<0.||b.w<0.;
    float reach=beacon?960.:580.;
    if(dist>reach)continue;
    float station=dot(rel,u);
    #ifndef TONE_MAPPING
    // Piers come in even runs: first station, spacing, last index. The
    // uniform array omits some rail bridges, so bridges are known by origin.
    if(dist<57.&&pixel<.32&&b.z>0.&&!(abs(o.x-(-1916.50))<1.||abs(o.x-(1831.80))<1.||abs(o.x-(7443.70))<1.)){
      float centre=0., across=1e3, c, q;
      if(abs(o.x-(-13795.90))<1.){\
c=96.00+88.00*clamp(floor((station-(96.00))/88.00+.5),0.,1.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
 c=284.00+88.00*clamp(floor((station-(284.00))/88.00+.5),0.,1.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
 c=552.00+180.00*clamp(floor((station-(552.00))/180.00+.5),0.,2.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
 c=1000.00+88.00*clamp(floor((station-(1000.00))/88.00+.5),0.,2.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
}
      if(abs(o.x-(-10564.70))<1.){\
c=75.00+50.00*clamp(floor((station-(75.00))/50.00+.5),0.,5.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
 c=435.00+180.00*clamp(floor((station-(435.00))/180.00+.5),0.,1.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
 c=725.00+50.00*clamp(floor((station-(725.00))/50.00+.5),0.,5.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
}
      if(abs(o.x-(-8409.90))<1.){\
c=78.00+33.00*clamp(floor((station-(78.00))/33.00+.5),0.,1.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
 c=191.00+94.00*clamp(floor((station-(191.00))/94.00+.5),0.,1.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
 c=632.00+103.00*clamp(floor((station-(632.00))/103.00+.5),0.,1.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
 c=820.00+88.00*clamp(floor((station-(820.00))/88.00+.5),0.,0.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
}
      if(abs(o.x-(-7903.40))<1.){\
c=82.00+42.00*clamp(floor((station-(82.00))/42.00+.5),0.,1.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
 c=244.00+120.00*clamp(floor((station-(244.00))/120.00+.5),0.,6.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
}
      if(abs(o.x-(-6849.90))<1.){\
c=64.00+88.00*clamp(floor((station-(64.00))/88.00+.5),0.,5.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
 c=587.00+112.00*clamp(floor((station-(587.00))/112.00+.5),0.,1.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
}
      if(abs(o.x-(-4893.60))<1.){\
c=45.00+60.30*clamp(floor((station-(45.00))/60.30+.5),0.,10.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
}
      if(abs(o.x-(-4152.50))<1.){\
c=55.00+52.50*clamp(floor((station-(55.00))/52.50+.5),0.,20.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
 c=1156.00+88.00*clamp(floor((station-(1156.00))/88.00+.5),0.,0.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
}
      if(abs(o.x-(-3436.00))<1.){\
c=62.00+106.00*clamp(floor((station-(62.00))/106.00+.5),0.,1.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
 c=268.30+100.30*clamp(floor((station-(268.30))/100.30+.5),0.,9.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
}
      if(abs(o.x-(218.80))<1.){\
c=117.00+80.00*clamp(floor((station-(117.00))/80.00+.5),0.,11.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
}
      if(abs(o.x-(3418.30))<1.){\
c=267.00+54.00*clamp(floor((station-(267.00))/54.00+.5),0.,2.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
 c=428.00+54.00*clamp(floor((station-(428.00))/54.00+.5),0.,3.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
 c=643.00+54.00*clamp(floor((station-(643.00))/54.00+.5),0.,2.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
 c=804.00+54.00*clamp(floor((station-(804.00))/54.00+.5),0.,1.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
}
      if(abs(o.x-(4077.10))<1.){\
c=147.00+80.00*clamp(floor((station-(147.00))/80.00+.5),0.,10.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
}
      if(abs(o.x-(4975.70))<1.){\
c=95.00+120.00*clamp(floor((station-(95.00))/120.00+.5),0.,5.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
}
      if(abs(o.x-(6799.60))<1.){\
c=74.50+50.00*clamp(floor((station-(74.50))/50.00+.5),0.,13.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
}
      if(abs(o.x-(10378.50))<1.){\
c=214.00+88.00*clamp(floor((station-(214.00))/88.00+.5),0.,10.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
}
      if(abs(o.x-(11476.20))<1.){\
c=72.00+85.00*clamp(floor((station-(72.00))/85.00+.5),0.,4.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
 c=712.00+85.00*clamp(floor((station-(712.00))/85.00+.5),0.,4.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
}
      if(abs(o.x-(12479.40))<1.){\
c=384.00+88.00*clamp(floor((station-(384.00))/88.00+.5),0.,7.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
}
      if(abs(o.x-(12538.50))<1.){\
c=334.00+88.00*clamp(floor((station-(334.00))/88.00+.5),0.,7.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
}
      if(abs(o.x-(13932.50))<1.){\
c=278.00+77.00*clamp(floor((station-(278.00))/77.00+.5),0.,2.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
 c=580.00+180.00*clamp(floor((station-(580.00))/180.00+.5),0.,1.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
 c=832.00+77.00*clamp(floor((station-(832.00))/77.00+.5),0.,2.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
}
      if(abs(o.x-(16585.60))<1.){\
c=432.00+125.00*clamp(floor((station-(432.00))/125.00+.5),0.,5.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
}
      if(abs(o.x-(22412.30))<1.){\
c=117.60+88.00*clamp(floor((station-(117.60))/88.00+.5),0.,6.);\
q=abs(station-c);\
if(q<across){\
across=q;\
centre=c;\
}\
}
      if(across<13.){
        float lateral=side;
        if(abs(o.x-(-6849.90))<1.)lateral-=(54.00+(-50.00)*C((centre-(-40.00))/292.00)+(-8.00)*C((centre-(252.00))/100.00)+(0.00)*C((centre-(352.00))/63.00)+(26.00)*C((centre-(415.00))/465.00)+(12.00)*C((centre-(880.00))/122.00));
        if(abs(o.x-(-4152.50))<1.)lateral-=(1.00+(1.60)*C((centre-(-75.00))/1217.00)+(1.70)*C((centre-(1142.00))/306.00));
        if(abs(o.x-(-3436.00))<1.)lateral-=(-4.50+(0.40)*C((centre-(-113.00))/198.00)+(7.35)*C((centre-(85.00))/1173.00)+(2.15)*C((centre-(1258.00))/122.00));
        if(abs(o.x-(12538.50))<1.)lateral-=(5.00+(-1.00)*C((centre-(195.00))/258.00)+(-5.00)*C((centre-(453.00))/85.00)+(-2.00)*C((centre-(538.00))/64.00)+(1.00)*C((centre-(602.00))/64.00)+(3.00)*C((centre-(666.00))/63.00)+(1.00)*C((centre-(729.00))/141.00)+(0.00)*C((centre-(870.00))/48.00)+(-2.00)*C((centre-(918.00))/125.00)+(-1.00)*C((centre-(1043.00))/28.00));
        // Intersect the reflected ray with the footing and the closest
        // shaft in deck coordinates. The same normal moves both the
        // outline and the sky; a view parallel to a face stays finite.
        vec3 ray=reflect(-V,N);
        vec2 pos=vec2(station-centre,lateral);
        vec2 dir=vec2(dot(ray.xz,u),dot(ray.xz,n));
        vec2 inv=mix(vec2(-1.),vec2(1.),step(vec2(0.),dir))/max(abs(dir),vec2(.0001));
        vec2 halfBase=vec2(2.30,.604*hw);
        vec2 mid=-pos*inv, extent=halfBase*abs(inv);
        vec2 entry=mid-extent, exitAt=mid+extent;
        float startHit=max(entry.x,entry.y);
        float endHit=min(exitAt.x,exitAt.y);
        float height=ray.y*startHit;
        float baseHit=step(max(.0,startHit),endHit)*step(.0,height)*(1.-S(1.64,1.86,height));
        bool twin=hw>=13.;
        float axis=twin?sign(lateral)*hw*.432:0.;
        mid.y+=axis*inv.y;
        extent=vec2(1.8,twin?1.42:hw*.41)*abs(inv);
        entry=mid-extent;
        exitAt=mid+extent;
        float shaft=max(entry.x,entry.y);
        float yHit=shaft*ray.y;
        float shaftHit=step(.0,shaft)*step(shaft,min(exitAt.x,exitAt.y))*S(1.68,1.92,yHit)
                       *(1.-S(.52*abs(b.w),.86*abs(b.w),yHit))*(1.-S(9.,24.,shaft));
        float clear=(1.-S(7.,13.,across))*(1.-S(.08,.29,pixel))*S(.01,.13,ray.y);
        float image=max(baseHit*mix(.43,.83,S(.05,.59,height)),shaftHit);
        pierLight=max(pierLight,image*clear*(.26+.32*fr));
        float downstream=-sign(n.x)*lateral;
        vec2 delta=vec2(across-2.3,abs(lateral)-.604*hw);
        float edge=length(max(delta,0.))+min(max(delta.x,delta.y),0.);
        float tail=max(0.,downstream-.6*hw);
        float feather=vn(vec2(station,downstream-t*.84)*2.1+w.yz*.08).x;
        // Foam gathers on the upstream edge and breaks into streaks downstream.
        float nose=1.-S(-.61*hw,-.40*hw,downstream);
        float front=edge+.18*h+.16*(feather-.5);
        float bow=exp(-3.6*abs(front))*(.32+.68*nose);
        // Swash stays attached to the footing while the outer crests move.
        // Use the same filtered wind field as the rest of the river.
        float lace=1.-S(.025,.16+pixel,abs(front-.12-.08*wave.x));
        float stipple=S(.16,.8,feather+.25*spk+.21*wave.y);
        float flank=across-2.3-.24*tail+.38*h;
        float trail=exp(-abs(flank)/( .35+.06*tail))*S(.1,1.,tail)*(1.-S(3.,22.,tail));
        float ripple=.5+.5*cos(8.*edge-3.4*t+h*2.);
        float fringe=ripple*exp(-.73*abs(edge))*(1.-S(.09,.29,pixel));
        float bubbles=pixel<.13 ? vn(vW.xz*13.+vec2(t,-t*.71)).x : .5;
        float foam=(.21+.79*stipple)*bow+(.76*trail+.29*fringe+.69*lace)*stipple;
        foam*=1.+1.31*(bubbles-.5)*(1.-S(.03,.13,pixel));
        wake=max(wake,foam*(1.-S(.14,.32,pixel)));
      }
    }
    #endif
    if(dist<25.&&station>b.x&&station<b.y)
      shade=max(shade,1.-S(-5.,18.,dist));
    // Diffuse spill remains visible when looking parallel to a bridge.
    if(aerial>0.&&dist<95.&&station>b.x&&station<b.y){
      float pool=1.-S(0.,95.,abs(dist));
      float post=sin((station-b.x)*.122+wave.y*1.7);
      float ripple=.54+.46*sin(dist*.59+t*1.8+wave.x*4.+station*.13);
      vec3 wash=b.z<0.?vec3(.08,.53,1.):mix(uP[i],vec3(1.,.63,.28),.38);
      shine+=wash*aerial*pool*pool*(.12+.23*ripple+.21*post*post);
    }
    float signEye=sign(dot(cameraPosition.xz-o,n)), facing=-signEye*dot(n,view);
    if(facing<=.035||side*signEye<hw-6.||eye<=.01)continue;
    float along=max(0.,dist)/facing;
    if(along>reach)continue;
    float span=station+dot(view,u)*along;
    if(span<b.x-16.||span>b.y+16.)continue;
    float ends=S(-16.,12.,min(span-b.x,b.y-span));
    // Hangang Bridge crosses Nodeul Island. Fade any reflected path
    // that crosses the island, including rays to the opposite channel.
    // Work in deck station / lateral metres relative to the packed bridge.
    if(abs(o.x-(-1916.50))<1.){
      vec2 centre=vec2(468.,-17.);
      vec2 axes=vec2(106.,373.);
      vec2 a=(vec2(station-0.07*side,side)-centre)/axes;
      vec2 leg=vec2(span-station,signEye*hw-side);
      vec2 ray=vec2(leg.x-0.07*leg.y,leg.y)/axes;
      float t=C(-dot(a,ray)/max(dot(ray,ray),.0001));
      ends*=S(.87,1.03,length(a+ray*t));
    }
    // Cached builds supplied a flag in w instead of deck height.
    // Use their nominal 17.6 m deck and the same water level.
    bool legacy=abs(b.w)<1.1;
    float level=legacy?14.05:abs(b.w),y=along*slope;
    float spread=1.9+min(.071*along,beacon?45.:26.)+.48*aa;
    float tip=(y-level)/spread;
    float line=1./(1.+tip*tip);
    float smear=(1.-S(.42*reach,reach,along))*(1.-S(44.,beacon?210.:98.,y))*ends;
    float flutter=C(.42+wave.y*.84+wave.x*.46);
    if(uF.z==0.){
      shade=max(shade,(.05+.38*line)*smear);
      continue;
    }
    bool rail=b.z<0.;
    vec3 hue=rail?vec3(.079,.64,1.):uP[i];
    if(b.w<0.||(legacy&&b.w>0.)){
      // Deck lights remain on between shows. Only the nozzle span casts
      // the moving colours of the jets. uBanpo.xy uses deck station metres.
      float stationK=(span-uBanpo.x)/max(uBanpo.y-uBanpo.x,1.);
      float jets=uBanpo.z*S(-.04,.04,stationK)*(1.-S(.96,1.04,stationK));
      vec3 lamps=C(abs(mod((span-b.x)/(b.y-b.x)*5.1+vec3(0.,4.,2.),6.)-3.)-1.);
      vec3 spray=C(abs(fract(stationK*2.+(t-1.2)*.05+vec3(0.,.667,.333))*6.-3.)-1.);
      hue=mix(.24*lamps+vec3(.085,.081,.074),.18*lamps+.82*spray,jets);
    }
    float width=rail?40.:52.;
    float caps=0.;
    if(dm<380.)caps=(vn(vW.xz*2.73+vec2(t,-.86*t)).x-.5)*(1.-S(95.,380.,dm));
    float dx=span-b.x+(wave.x+.32*(spk-.5)+.07*dot(g,view)+caps*.87)*min(rail?9.:18.,2.4+.059*along);
    float bulb=abs(fract((dx-(rail?0.:18.))/width+.5)-.5)*width;
    float fleck=1.-S(0.,2.4+aa,bulb);
    float projection=mix(.24,1.,line)*(.47+.53*line);
    // The illuminated pier reaches the water. Its reflection begins
    // at the foot and ends below a fan of blue along the girder.
    float beam=rail?.84:.58;
    vec3 direct=hue*projection*(.1+beam*flutter*flutter);
    float phase=(y-(rail?.52*level:level+8.))/max(4.,spread*1.4);
    vec3 lamps=mix(vec3(.94,.79,.55),vec3(1.,.39,.053),float(rail));
    float lamp=1./(1.+phase*phase);
    if(rail){
      lamp=.62*lamp+.38*(1.-S(.55*level,1.4*level+spread,y));
      direct+=hue*(.07+.17*flutter)*line*line;
      fleck=1.-S(.45,4.+aa,bulb);
    }
    if(beacon){
      // Along the reflected ray, rough facets produce a tail toward the
      // viewer. Separate the warm pier lights from the cooler edge ribbon.
      float tilt=abs(y-level)/(8.+along*.16);
      float fade=1./(1.+tilt*tilt);
      float grain=S(.24,.86,flutter);
      float fan=1.-S(1.2,6.7+aa,bulb);
      direct+=fade*hue*(.044+grain*(.135+.41*fan));
      if(rail){
        direct*=1.-.86*fan;
        lamps=vec3(1.,.435,.063);
        lamp+=fade*(.18+.57*grain);
        fleck=mix(fleck,fan,.55);
      }
    }
    // Seongsan has seven crescent arches. The lamps are 20 m from
    // each springing, with a softer amber wash over the intervening steel.
    if(abs(o.x-(-7903.40))<1.){
      float run=dx-84., pitch=120.;
      float foot=abs(mod(run+60.,pitch)-60.);
      float hot=1.-S(1.3,9.+aa,abs(foot-20.));
      float arch=S(-6.,8.,run)*(1.-S(832.,846.,run));
      float band=1.-S(.49*level+spread,1.26*level+spread,y);
      float spill=(.11+.59*hot+.58*flutter*flutter)*(1.-S(23.,65.,foot));
      direct=mix(direct,vec3(1.,.31,.034)*spill,arch*band);
    }
    // Separate the white deck lamps from the light under the girders.
    // Capillary ripples break the long streaks into shorter highlights.
    float grain=S(.25,.91,spk+.29*wave.y+.17*dot(g,view)+caps*.72);
    float pin=1.-S(.19,1.2+aa+min(4.,along*.013),bulb);
    vec3 white=mix(vec3(1.,.84,.64),vec3(.83,.93,1.),float(!rail));
    float fall=1./(1.+phase*phase*.33);
    // Broaden the reflected lamp lobes in the view direction at altitude.
    float tail=1.-S(12.,105.,abs(y-level));
    float glint=(.13+.87*grain)*(.24+.76*fleck);
    shine+=aerial*smear*tail*glint*(hue*.85+white*.38);
    shine+=smear*S(-6.,14.,dist)*(direct*(.37+.75*grain)+lamps*fleck*(.12+.5*flutter)*lamp
      +white*pin*fall*(.046+.68*grain*grain));
  }
  // The mirror already holds the deck and the piers.
  shade*=1.-.8*seen;
  pierLight*=1.-seen;
  col*=1.-.39*shade;
  col=mix(col,vec3(.39,.41,.42)*(1.-.82*uF.z),pierLight);
  col=mix(col,vec3(.55,.63,.64)*(1.-.76*uF.z),min(.52,wake*.52));
  // Smooth saturated specular peaks to keep some colour at bright centres.
  col+=shine*uF.z*(.84+.16*de)/(1.+.31*shine);
  float glint=waterGlint(nh,pixel);
  float radiance=4.8*glint+pow(nh,94.)*.43+pow(nh,11.)*.105*(.35+.65*fr);
  // The river palette and panorama are display-referred. Decode the
  // body before adding the sun so strong glints retain their headroom.
  #ifndef TONE_MAPPING
  col=max(col,vec3(0.));
  col=col*col*(.92+.59*min(col,vec3(1.)));
  radiance*=1.65;
  #endif
  col+=uC[3]*uF.y*(1.-.97*uRiverLight.z)*radiance*(1.-wb*.5)*(1.-.73*shade);
  gl_FragColor=vec4(col,.96*ea);
  #include <fog_fragment>
}
