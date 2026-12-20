// Offline shader bake. One shared river and one shared light batch.
// Run node scripts/patches/han-water.mjs --write after moving a tower.
// The two railway colours follow the Dangsan Railway Bridge night view.
// Source and visual limits are documented in docs/ASSETS.md.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {halls,spans} from '../../src/landmarks/sebit-site.js';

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
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
const common=`
#define S smoothstep
#define C(x) clamp(x,0.,1.)
uniform vec3 uF,uL,uC[4],uP[NB];
uniform vec4 uA[NB],uB[NB];
varying vec3 vW;
varying float vU,vIndex;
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
    trail+=tone*brightness*spot*(.087+2.32*grain*grain)/(1.+tail*tail);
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
  vec4 j=mod(vec4(i,i+1.),289.),h=fract(sin(j.xzxz*127.1+j.yyww*311.7)*43758.5);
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
  float jitter=2.2+min(23.,.033*along);
  float edge=abs(dot(ray,vec2(view.y,-view.x))+wave.x*jitter);
  float mask=1.-S(b.z*.67,b.z+jitter,edge);
  if(mask<=0.)return;
  float head=(y+wave.y*jitter*1.5)/b.w;
  mask*=S(-.03,.09,head)*(1.-S(.88,1.18,head))*(1.-S(1800.,3800.,along));
  vec3 day=mix(vec3(.105,.161,.22),tint,.44+.17*head);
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
void main(){
  float t=uF.x,dm=length(cameraPosition-vW),a=.52;
  vec2 q=vW.xz*.13;
  vec3 w=vec3(0.);
  mat2 R=mat2(.8,-.6,.6,.8),M=mat2(1.);
  for(int i=0;i<4;i++){
    vec3 n=vn(q+vec2(t*(i==1?-.34:.38),t*(i==2?-.28:.24)));
    w+=vec3(n.x*a,(n.yz*M)*a);
    q=R*q*2.1+17.3;M=R*M*2.1;a*=.6;
  }
  float h=w.x*2.-.93,spk=vn(vW.xz*.55+vec2(t*.9,-t*.65)).x;
  float de=exp(-dm*.0017),ea=S(.004,.18,min(vU,1.-vU)+(h-.07)*.032),wb=1.-ea;
  vec2 g=w.yz*de+vn(vW.xz*1.9+vec2(t*1.1,-t*.8)).yz*.5*exp(-dm*.035);
  vec3 N=normalize(vec3(g.x*.16,1.,g.y*.16));
  vec3 N2=normalize(N+vec3((spk-.5)*.22*de,0.,h*.14));
  vec3 V=normalize(cameraPosition-vW),H=normalize(normalize(uL)+V);
  float fr=.04+.96*pow(1.-max(dot(N,V),0.),3.4),nh=max(dot(N,H),0.),nh2=max(dot(N2,H),0.);
  vec3 col=mix(mix(uC[0],uC[1],C(.5+.3*h)),uC[2],min(fr*(.74+uF.z*.12),.84))*mix(1.,.94,wb);
  vec2 camera=cameraPosition.xz-vW.xz;
  float dl=max(.05,length(camera)), eye=cameraPosition.y-vW.y;
  vec2 view=-camera/dl;
  float slope=max(.00001,eye/dl);
  float aa=max(.02,min(5.,fwidth(dm)));
  float glass=(1.-S(.45,1.15,slope))*S(.02,1.3,eye)*(.68-.32*S(400.,1900.,dl))*ea;
  vec2 wave=clamp(g*.34+vec2(h*.61+(spk-.5)*.33,h*.31+spk-.5),vec2(-1.),vec2(1.));
`;

// Metres in Hangang Bridge coordinates. The silhouette covers the main
// landmass from the terrain tiles, not individual trees or structures.
export const island = {centre:468, lateral:-17, skew:.07, a:106, b:373};
export const range = {bright:960, standard:580};
const bridge=`
  // Cast the planar reflected view onto the near edge of each deck. The
  // signed longitudinal coordinate follows the view as the observer moves.
  int first=min(max(0,int(vIndex+.5)-1),NB-3);
  vec3 shine=vec3(0.);
SEVIT
  if(uF.z>.01 && eye>.01 && slope<.75 && dm<2400.){
    float extent=S(138.,255.,length(site))*(1.-S(1550.,2400.,dm));
    shine+=shoreLight(view,slope,wave,spk,aa)*extent;
  }
  float shade=0.;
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
    if(dist<25.&&station>b.x&&station<b.y)
      shade=max(shade,1.-S(-5.,18.,dist));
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
    float flutter=C(.47+wave.y*.72+wave.x*.37);
    if(uF.z==0.){
      shade=max(shade,(.05+.38*line)*smear);
      continue;
    }
    bool rail=b.z<0.;
    vec3 hue=rail?vec3(.079,.64,1.):uP[i];
    if(b.w<0.||(legacy&&b.w>0.))hue=C(abs(mod((span-b.x)/(b.y-b.x)*5.1+vec3(0.,4.,2.),6.)-3.)-1.);
    float width=rail?40.:52.;
    float caps=0.;
    if(dm<380.)caps=(vn(vW.xz*2.73+vec2(t,-.86*t)).x-.5)*(1.-S(95.,380.,dm));
    float dx=span-b.x+(wave.x+.32*(spk-.5)+.07*dot(g,view)+caps*.87)*min(rail?9.:18.,2.4+.059*along);
    float bulb=abs(fract((dx-(rail?0.:18.))/width+.5)-.5)*width;
    float fleck=(1.-S(0.,3.2+aa,bulb));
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
      float run=dx-24., pitch=120.;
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
    shine+=smear*S(-6.,14.,dist)*(direct*(.37+.75*grain)+lamps*fleck*(.12+.5*flutter)*lamp
      +white*pin*fall*(.046+.68*grain*grain));
  }
  col*=1.-.39*shade;
  // Smooth saturated specular peaks to keep some colour at bright centres.
  col+=shine*uF.z*(.84+.16*de)/(1.+.31*shine);
  col+=uC[3]*uF.y*(pow(nh2,240.)*(1.7+2.3*S(.42,.86,spk))+
       pow(nh,38.)*.52*S(.05,.72,h+spk*.32)+pow(nh,9.)*.15*(.35+.65*fr))*(1.-wb*.5)*(1.-.73*shade);
  gl_FragColor=vec4(col,.96*ea);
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
  function block(id,index,tint,crown){
    const record=meta.find(m=>m.id===id);
    const site=record.inline?record:heroLandmarks.find(m=>m.id===id);
    const [kind,a,b,c,w,h,d]=farShapes[id][index];
    const x=(site.lon-origin.lon)*origin.kx+a,z=(origin.lat-site.lat)*origin.kz+c;
    const tall=kind==='f';
    const height=landmarkDemY[id]+(tall?(id==='63-building'?249.6:site.h):b+h)-3.55;
    assert.ok(height>150 && (tall||kind==='b'&&w>20&&d>20));
    const radius=tall?w*.94:Math.hypot(w,d)*.465;
    return 'skyline(col,vec4('+[x,z,radius,height].map(number).join(',')+'),vec3('+tint+'),vec3('+crown+'),view,slope,wave,glass);';
  }
  const west=[
    block('63-building',0,'.96,.56,.18','1.,.72,.34'),
    block('parc1',0,'.94,.37,.32','1.,.09,.074'),block('parc1',7,'.78,.39,.38','.94,.11,.09'),
    ...[0,1,2].map(i=>block('ifc-parc1',i,'.27,.45,.64','.98,.66,.28'))
  ],east=block('lotte-tower',0,'.48,.59,.78','1.,.81,.49');
  const city='if(glass>.001){if(vW.x<1600.&&vW.x> -8200.){'+west.join('')+'}else if(vW.x>6200.&&vW.x<15300.){'+east+'}}\n';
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
    // The standard 18 percent bank blend covers the whole Banpo inlet.
    // Fade at the actual edge of the ribbon and keep the terrain depth test.
    float radius=length(site);
    ea=mix(ea,max(ea,S(-.089,-.052,vU)),(1.-S(165.,270.,radius))*uF.z);
    vec2 chop=vn(vW.xz*2.9+vec2(t*1.75,-t*1.85)).yz;
    vec2 ripple=wave+vec2(spk-.5,dot(g,view)*.21)+chop*.51;
    float nearest=500.;
${lights}
    if(radius<240.){
${walk}
    }
    shine*=(1.-S(180.,400.,radius))*(1.-S(1000.,1800.,dm));
  }`;
  // The Banpo shore bows past the coarse river edge. Add a single fan
  // triangle under the dry bank, sharing the two original shore vertices.
  const segment=spine.findIndex((p,i)=>p[1]<=island.lon && spine[i+1]?.[1]>island.lon);
  assert.ok(segment>=0);
  const bank=[2*segment,+centre[0],+centre[1]+180];
  const {sections,shore,split}=bankLighting(spine,origin,mapRoads);
  const table=sections.map(row=>'vec4('+row.map(number).join(',')+')').join(',');
  const v=vertex.replaceAll('BANK_N',sections.length).replace('BANK_AXES',table);
  assert.ok(split>=5 && shore.length-split>=5);
  const rows=shore.flatMap(([[x,,z],[u,,v]])=>[x,z,u,v]);
  const surface=common.replaceAll('ROWS_SPLIT',split).replaceAll('ROWS_COUNT',shore.length);
  return {bank,shore,rows,v, f:surface+city+bridge.replace('SEVIT',sevit).replace('NODEUL_X','('+number(nodeul)+')').replace('SEONGSAN_X','('+number(seongsan)+')'), beam:[beamVertex,beamFragment]};
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const url=new URL('../../public/data/streamer-shaders.json',import.meta.url);
  const source=readFileSync(url,'utf8'), row=JSON.parse(source).hanWater;
  const fresh=hanWater();
  if (process.argv.includes('--write')) {
    const patched=source.replace(JSON.stringify(row),()=>JSON.stringify({...row,...fresh}));
    assert.deepEqual(JSON.parse(patched).hanWater,{...row,...fresh});
    writeFileSync(url,patched);
  } else {
    for (const key of Object.keys(fresh)) assert.deepEqual(row[key],fresh[key]);
  }
}
