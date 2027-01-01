// Offline shader bake. One shared river and one shared light batch.
// Run node scripts/patches/han-water.mjs --write after moving a tower.
// The two railway colours follow the Dangsan Railway Bridge night view.
// Source and visual limits are documented in docs/ASSETS.md.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {riverRipples,lakeRipples} from './water-ripples.mjs';
import {rings} from './rain-rings.mjs';
import {corners as bends} from '../../src/han-geo.js';
import {halls,spans} from '../../src/landmarks/sebit-site.js';

import {pierStations} from '../../public/app-ext/han-parts.js';
import {bankLighting} from './han-banks.mjs';

const beamVertex=`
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
}`;
const beamFragment=`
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
}`;
const vertex=`
#include <fog_pars_vertex>
uniform vec4 uA[NB],uB[NB];
varying vec3 vW;
varying float vU,vIndex;
varying vec4 vBank;
void main(){
  const vec4 section[BANK_N]=vec4[BANK_N](BANK_AXES);
  vBank=section[int(uv.y+.5)];
  vU=uv.x;
  vec4 w=modelMatrix*vec4(position,1.);
  vW=w.xyz;
  // Ordered west to east. Reduce 24 spans to three local candidates
  // in each fragment using the river vertices as anchors.
  float best=1.e8;
  vIndex=0.;
  for(int i=0;i<NB;i++){
    float d=abs(vW.x-uA[i].x-uA[i].z*(uB[i].x+uB[i].y)*.5);
    if(d<best){best=d;vIndex=float(i);}
  }
  vec4 mvPosition=viewMatrix*w;
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}`;
// Bake the same four lattice corners on the rendering GPU. Keep interpolation
// and analytic derivatives live so time, wind and footprint filtering agree.
const corners=`
vec4 corners(vec2 i){
  vec4 j=mod(vec4(i,i+1.),289.);
  return fract(sin(j.xzxz*127.1+j.yyww*311.7)*43758.5);
}`;
const lattice=corners+`
void main(){gl_FragColor=corners(floor(gl_FragCoord.xy));}`;
const common=`
#define S smoothstep
#define C(x) clamp(x,0.,1.)
#include <fog_pars_fragment>
uniform vec3 uF,uL,uC[4],uP[NB];
uniform vec3 uBanpo;
uniform samplerCube uRiverSky;
uniform vec3 uRiverLight;
${rings}
${riverRipples}
uniform vec4 uA[NB],uB[NB];
varying vec3 vW;
varying float vU,vIndex;
#ifdef RIVER_LATTICE
uniform highp sampler2D uLattice;
#else
${corners}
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
uniform vec4 uRows[ROWS_COUNT];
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
  int first=facing>0.?ROWS_SPLIT:0, last=facing>0.?ROWS_COUNT:ROWS_SPLIT;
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
`;

// Metres in Hangang Bridge coordinates. The silhouette covers the main
// landmass from the terrain tiles, not individual trees or structures.
export const island = {centre:468, lateral:-17, skew:.07, a:106, b:373};
export const range = {bright:960, standard:580};
// Estimated formwork sizes. Project along each face to keep grain in
// metres on tapered columns without stretching the roadway atlas.
const concrete = [`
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
`,`
float castRough=.94;
if(vCast.z>.5){
  // Kinds and faces are written by src/han-parts.js: 1 pier concrete, 2 deck concrete,
  // 3 painted steel, plus 8 on horizontal faces. The fraction runs from the top edge down.
  bool plan=vCast.z>8.;
  float kind=plan ? vCast.z-8. : vCast.z, t=fract(kind);
  vec2 at=vCast.xy, wide=fwidth(at);
  float px=max(.001,max(wide.x,wide.y));
  float close=1.-smoothstep(.07,.32,px), mid=1.-smoothstep(.3,1.6,px);
  float cloud=castNoise(at*.21)-.5, grain=castNoise(at*2.3)-.5;
  float grit=(castHash(floor(at*144.))-.5)*(1.-smoothstep(.004,.022,px));
  vec3 base=vColor.rgb;
  if(kind<2.){
    // Cast concrete. Lifts of 1.8 m and boards of 1.14 m are estimates.
    vec3 tone=vec3(.60,.605,.585);
    vec2 cell=at/vec2(1.8,1.14), edge=abs(fract(cell+.5)-.5)*vec2(1.8,1.14);
    float joint=castLine(min(edge.x,edge.y),.006,px);
    float lift=castHash(floor(cell))-.5;
    base*=tone*(.95+.22*cloud+close*(.18*grain+.10*lift+.2*grit)-.3*joint*mid);
    if(!plan){
      vec2 m=vec2(at.x,at.y-riverLevel);
      float stain=castNoise(m*vec2(1.7,.21)), runoff=castNoise(m*vec2(3.3,.24)+stain);
      float hole=length((fract(cell*2.)-.5)*vec2(.90,.57));
      base*=1.-.3*close*(1.-smoothstep(.012,.023+px,hole))*(1.-smoothstep(.02,.06,px));
      // Soot and rainwater run down from the cap. Lime leaves paler tracks.
      float drip=smoothstep(.5,.95,.6*runoff+.5*stain);
      base*=1.-(.36*drip*mid+.08)*(1.-.75*t);
      base+=vec3(.035,.035,.032)*mid*smoothstep(.74,.97,castNoise(m*vec2(1.9,.11)+31.));
      // Flood level band, algae and the wet skirt above the water.
      float high=m.y-.34*stain-.12*runoff-.05*grain;
      base*=mix(vec3(1.),vec3(.74,.71,.63),1.-smoothstep(.45,1.5,high));
      float algae=(1.-smoothstep(.04,.50,high))*(.65+.35*runoff);
      base=mix(base,base*vec3(.42,.47,.33),algae);
      float level=m.y;
      if(close>0. && m.y<1.2){
        // Run-up on the exposed face. The river level itself stays fixed.
        float w=riverClock.x;
        level-=close*(.018+.063*(.5+.5*sin(2.6*m.x-2.9*w+2.4*stain))
          +.049*(.5+.5*sin(5.4*m.x+4.5*w+runoff))+.032*(runoff-.5));
      }
      float wet=1.-smoothstep(.03,.24,level-.1*runoff);
      base*=mix(1.,.42,wet);
      castRough=mix(.93,.32,wet);
      if(close>0. && m.y<.35){
        float froth=castNoise(m*vec2(34.,54.)-vec2(riverClock.x*1.7,0.));
        float swash=level+.046*(froth-.5);
        float rim=1.-smoothstep(.0,.029+px,abs(swash));
        vec3 film=vec3(.006,.013,.016)*(.38+1.37*froth);
        base=mix(base,film,close*(1.-smoothstep(-.038,.028+px,swash)));
        base+=vec3(.049,.070,.071)*close*rim*smoothstep(.39,.79,.73*froth+.27*runoff);
      }
    }
  }else if(kind<3.){
    // Slab edges, parapets and soffits. A joint every 10 m, drips under it.
    vec3 tone=vec3(.63,.635,.62);
    float bay=abs(fract(at.x/10.+.5)-.5)*10.;
    float runoff=castNoise(vec2(at.x*1.7,at.y*.25)), stain=castNoise(vec2(at.x*.55,3.7));
    base*=tone*(.96+.2*cloud+close*(.16*grain+.2*grit));
    base*=1.-.45*castLine(bay,.02,px);
    float drip=smoothstep(.45,.85,.55*runoff+.4*stain+.35*exp(-bay*2.2));
    base*=1.-(plan ? .14 : .34)*drip*mid;
    if(plan) base*=1.-.18*close*castLine(abs(fract(at.x/2.4)-.5)*2.4,.012,px);
  }else{
    // Painted plate: stiffeners every 2.5 m, a bolted splice every 15 m, chalked paint,
    // soot under the slab and rust where water stands.
    float bay=(fract(at.x/2.5)-.5)*2.5, seam=abs(fract(at.x/15.)-.5)*15.;
    float streak=castNoise(vec2(at.x*1.9,at.y*.3)), fade=castNoise(vec2(at.x*.17,at.y*.5+7.));
    base*=.9+.24*(fade-.5)+.1*cloud+close*.06*grain;
    if(!plan){
      base*=1.-mid*.42*castLine(abs(bay-.06),.05,px)+mid*.16*castLine(abs(bay+.05),.03,px);
      base*=1.-.2*mid*smoothstep(.5,.95,streak)*(1.-t);
      base*=1.-.3*(1.-smoothstep(.0,.28,t));
    }
    float plate=1.-smoothstep(.34,.36+px,seam);
    base*=1.-.12*plate*mid;
    vec2 bolt=fract(vec2(at.x,at.y)/.13)-.5;
    base*=1.+.35*plate*(1.-smoothstep(.01,.03,px))*(.5-smoothstep(.12,.3,length(bolt)));
    float rust=smoothstep(.68,1.,castNoise(at*vec2(1.3,2.9)+11.)*.45+streak*.25+.12*grain
      +.3*exp(-seam*1.6)+(plan ? 0. : .16*smoothstep(.6,.9,t)));
    base=mix(base,vec3(.135,.058,.026)*(.7+.6*streak),.5*rust*mid);
    castRough=mix(.46+.16*fade,.9,rust);
  }
  diffuseColor.rgb=base;
  // Street lamps and the water throw a little light back at night. Estimated.
  totalEmissiveRadiance+=base*vec3(1.,.83,.6)*.075*riverClock.z;
}
`,`
roughnessFactor=castRough;
`,`
{
  // Steel members in the open: ribs, trusses, cables, railings.
  vec3 p=vCast;
  vec2 at=vec2(p.x+p.z,p.y);
  float px=max(.001,length(fwidth(p))), close=1.-smoothstep(.05,.4,px), mid=1.-smoothstep(.3,1.6,px);
  float fade=castNoise(at*vec2(.23,.31)), streak=castNoise(at*vec2(3.1,.42)), grain=castNoise(at*9.);
  float grime=castNoise(p.xz*.9+p.y*.37);
  diffuseColor.rgb*=.86+.22*(fade-.5)-mid*.22*smoothstep(.5,.9,streak)+close*.07*(grain-.5);
  float rust=mid*smoothstep(.77,.93,.5*grime+.3*streak+.28*fade);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.066,.028),.55*rust);
  castRough=mix(.42+.2*fade,.88,rust);
  totalEmissiveRadiance*=diffuseColor.rgb*2.;
}
`];
const bridge=`
  // Cast the planar reflected view onto the near edge of each deck. The
  // signed longitudinal coordinate follows the view as the observer moves.
  int first=min(max(0,int(vIndex+.5)-1),NB-3);
  vec3 shine=vec3(0.);
SEVIT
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
    float reach=beacon?${range.bright}.:${range.standard}.;
    if(dist>reach)continue;
    float station=dot(rel,u);
    #ifndef TONE_MAPPING
    // Piers come in even runs: first station, spacing, last index. The
    // uniform array omits some rail bridges, so bridges are known by origin.
    if(dist<57.&&pixel<.32&&b.z>0.&&!(SKIP_PIERS)){
      float centre=0., across=1e3, c, q;
      PIER_RUNS
      if(across<13.){
        float lateral=side;
        PIER_OFFSETS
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
    if(abs(o.x-NODEUL_X)<1.){
      vec2 centre=vec2(${island.centre}.,${island.lateral}.);
      vec2 axes=vec2(${island.a}.,${island.b}.);
      vec2 a=(vec2(station-${island.skew}*side,side)-centre)/axes;
      vec2 leg=vec2(span-station,signEye*hw-side);
      vec2 ray=vec2(leg.x-${island.skew}*leg.y,leg.y)/axes;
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
    if(abs(o.x-SEONGSAN_X)<1.){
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
}`;

// Project the mapped major office masses only, not annexes and antennas.
// Values for colour and apparent widths are estimates, not photometry.
const json=path=>JSON.parse(readFileSync(new URL('../../public/'+path,import.meta.url)));
export function hanWater(){
  const {origin,mapRoads}=json('chunks/manifest.json');
  const {bridges,packed,spine}=json('data/han-river.json');
  const key=bridges.findIndex(([name])=>name==='한강대교');
  const nodeul=packed[key]?.[2];
  const seongsan=packed[bridges.findIndex(([name])=>name==='성산대교')][2];
  assert.ok(Number.isFinite(nodeul) && packed.filter(q=>Math.abs(q[2]-nodeul)<1).length===1);
  const {landmarkDemY,heroLandmarks}=json('data/world-static.json');
  const {farShapes,meta}=json('data/landmarks-meta.json');
  const number=n=>n.toFixed(2);
  const cluster=[];
  function block(id,index,tint,crown){
    const record=meta.find(m=>m.id===id);
    const site=record.inline?record:heroLandmarks.find(m=>m.id===id);
    const [kind,a,b,c,w,h,d]=farShapes[id][index];
    const x=(site.lon-origin.lon)*origin.kx+a,z=(origin.lat-site.lat)*origin.kz+c;
    const tall=kind==='f';
    const height=landmarkDemY[id]+(tall?(id==='63-building'?249.6:site.h):b+h)-3.55;
    assert.ok(height>150 && (tall||kind==='b'&&w>20&&d>20));
    const radius=tall?w*.94:Math.hypot(w,d)*.465;
    if(id==='parc1'||id==='ifc-parc1')cluster.push([x,z,radius]);
    return 'skyline(col,vec4('+[x,z,radius,height].map(number).join(',')+'),vec3('+tint+'),vec3('+crown+'),view,slope,wave,glass);';
  }
  const west=[
    block('63-building',0,'.96,.56,.18','1.,.72,.34'),
    block('parc1',0,'.94,.37,.32','1.,.09,.074'),block('parc1',7,'.78,.39,.38','.94,.11,.09'),
    ...[0,1,2].map(i=>block('ifc-parc1',i,'.27,.45,.64','.98,.66,.28'))
  ],east=block('lotte-tower',0,'.48,.59,.78','1.,.81,.49');
  // A side-on ray cannot reach the five Yeouido towers outside their
  // projected disk. Include both the edge feather and maximum lateral wave.
  const centreOf=k=>cluster.reduce((sum,row)=>sum+row[k],0)/cluster.length;
  const cx=centreOf(0),cz=centreOf(1);
  const reach=Math.ceil(Math.max(...cluster.map(([x,z,r])=>Math.hypot(x-cx,z-cz)+r))
                         +44.2*(1+1.6*Math.SQRT2)+1);
  const city=`
  if(glass>.001){
    if(vW.x<1600.&&vW.x> -8200.){
      ${west[0]}
      vec2 offset=vec2(${number(cx)},${number(cz)})-vW.xz;
      if(abs(dot(offset,vec2(view.y,-view.x)))<${reach}.){
        ${west.slice(1).join('')}
      }
    }else if(vW.x>6200.&&vW.x<15300.){${east}}
  }
`;
  const island=heroLandmarks.find(m=>m.id==='sebit');
  const centre=[(island.lon-origin.lon)*origin.kx,(origin.lat-island.lat)*origin.kz].map(number);
  const lights=halls.map(([x,z,a,b,t,h],i)=>{
    const axis=[Math.cos(t),Math.sin(t)].map(n=>n.toFixed(5));
    const bays=[88,72,36][i];
    return `    sevit(shine,nearest,site-vec2(${number(x)},${number(z)}),view,slope,ripple,vec2(${axis}),vec2(${number(a)},${number(b)}),${number(h+1.95)},${bays}.);`;
  }).join('\n');
  const walk=spans.map(({at,len,w,h})=>{
    const start=at(0,0), axis=at(len,0).map((v,i)=>((v-start[i])/len).toFixed(6));
    return `    shine+=walkway(site-vec2(${start.map(number)}),vec2(${axis}),vec3(${number(len)},${number(w/2)},${h(1).toFixed(6)}),view,slope,ripple,nearest);`;
  }).join('\n');
  const sevit=`  vec2 site=vW.xz-vec2(${centre});
  if(uF.z>.01 && dot(site,site)<160000. && dm<1800. && eye>.01){
    float radius=length(site);
    vec2 chop=vn(vW.xz*2.9+vec2(t*1.75,-t*1.85)).yz;
    vec2 ripple=wave+vec2(spk-.5,dot(g,view)*.21)+chop*.51;
    float nearest=500.;
${lights}
    if(radius<240.){
${walk}
    }
    shine*=(1.-S(180.,400.,radius))*(1.-S(1000.,1800.,dm));
  }`;
  const atPier=i=>'abs(o.x-('+number(packed[i][2])+'))<1.';
  // The bridge mesh offsets each pier from its chord at the pier station.
  const offsets=[5,8,9,23].map(i=>{
    const points=bends[i]; // the arcs stay within a metre of these, too little to show in a reflection
    const pieces=points.slice(1).map(([b,q],j)=>{
      const [a,p]=points[j];
      return '('+number(q-p)+')*C((centre-('+number(a)+'))/'+number(b-a)+')';
    });
    return 'if('+atPier(i)+')lateral-=('+number(points[0][1])+'+'+pieces.join('+')+');';
  });
  // Even runs of the stations in han-parts.js, a metre of rounding allowed.
  const pierRuns=packed.flatMap((row,i)=>{
    if([1,6,10,20,11,13,18].includes(i))return [];
    const at=pierStations(i,{sa:row[11],sb:row[12]}).filter(s=>s>row[6]-40&&s<row[7]+60), runs=[];
    for(let k=0;k<at.length;){
      const d=at.length>k+1?at[k+1]-at[k]:88; let n=1;
      while(k+n<at.length&&Math.abs(at[k]+n*d-at[k+n])<1)n++;
      runs.push('c='+number(at[k])+'+'+number(d)+'*clamp(floor((station-('+number(at[k])+'))/'+number(d)+'+.5),0.,'+(n-1)+'.);q=abs(station-c);if(q<across){across=q;centre=c;}'); k+=n;
    }
    return ['if('+atPier(i)+'){'+runs.join(' ')+'}'];
  }).join('\n      ');
  const deck=bridge.replace('PIER_OFFSETS',offsets.join('\n        ')).replace('SKIP_PIERS',[11,13,18].map(atPier).join('||'))
                    .replace('PIER_RUNS',pierRuns);
  const {sections,shore,split}=bankLighting(spine,origin,mapRoads);
  const table=sections.map(row=>'vec4('+row.map(number).join(',')+')').join(',');
  const v=vertex.replaceAll('BANK_N',sections.length).replace('BANK_AXES',table);
  assert.ok(split>=5 && shore.length-split>=5);
  const rows=shore.flatMap(([[x,,z],[u,,v]])=>[x,z,u,v]);
  const surface=common.replaceAll('ROWS_SPLIT',split).replaceAll('ROWS_COUNT',shore.length);
  return {concrete,lattice,shore,rows,v, f:surface+city+deck.replace('SEVIT',sevit).replace('NODEUL_X','('+number(nodeul)+')').replace('SEONGSAN_X','('+number(seongsan)+')'), beam:[beamVertex,beamFragment]};
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const url=new URL('../../public/data/streamer-shaders.json',import.meta.url);
  const source=readFileSync(url,'utf8'), {hanWater:row,lake}=JSON.parse(source);
  const fragment=lakeRipples(lake[1]);
  const lakeVertex=lake[0].replace('void main(){vec4 w=', 'varying vec2 lakeBed;void main(){lakeBed=uv;vec4 w=');
  const fresh=hanWater();
  const rowText=JSON.stringify(row);
  delete row.bank; // the ribbon itself now reaches under the shore
  if (process.argv.includes('--write')) {
    const patched=source.replace(JSON.stringify(lake[0]),()=>JSON.stringify(lakeVertex)).replace(JSON.stringify(lake[1]),()=>JSON.stringify(fragment))
      .replace(rowText,()=>JSON.stringify({...row,...fresh}));
    assert.deepEqual(JSON.parse(patched).hanWater,{...row,...fresh});
    writeFileSync(url,patched);
  } else {
    assert.equal(lake[0],lakeVertex);
    assert.equal(lake[1],fragment);
    for (const key of Object.keys(fresh)) assert.deepEqual(row[key],fresh[key]);
  }
}
