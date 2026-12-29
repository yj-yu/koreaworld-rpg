// Inferred colours, spacing and intensity from waterfront photographs.
// Local metres, Y up. See docs/ASSETS.md for the reference images.
// Rebuild with node scripts/patches/han-towers.mjs --write.
import { readFileSync,writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const v=`
uniform sampler2D anchors;
uniform vec3 gain;
varying vec3 tint;
varying vec4 span;
void main(){
  int n=textureSize(anchors,0).x;
  int k=int(uv.y*.5)*4+3;
  vec3 centre=texelFetch(anchors,ivec2(k%n,k/n),0).xyz;
  vec3 q=(modelViewMatrix*vec4(position+centre,1.)).xyz;
  vec3 line=mat3(modelViewMatrix)*normal;
  float d=max(.01,length(q)), r=abs(uv.x);
  vec2 beam=line.xy-q.xy*(line.z/min(-.1,q.z));
  float len=max(length(beam),.001);
  vec2 axis=len>.002?beam/len:vec2(0.,1.);
  float tip=mod(uv.y,2.), side=sign(uv.x);
  float spread=r*2.8+min(13.,.0029*d);
  vec2 offset=vec2(side,2.*tip-1.)*spread;
  q.xy+=mat2(vec2(axis.y,-axis.x),axis)*offset;
  // Small optical spill across the metal trim. Keep nearer buildings opaque.
  q*=1.-min(.002,1.22/d);
  span=vec4(offset.x,offset.y+tip*len,len,r);
  float view=smoothstep(125.,460.,d)*(1.-smoothstep(3300.,8600.,d));
  tint=color*(gain.r*view/255.);
  gl_Position=projectionMatrix*vec4(q,1.);
}`;
const f=`
varying vec3 tint;
varying vec4 span;
void main(){
  float x=length(vec2(span.x,span.y-clamp(span.y,0.,span.z)));
  float pixel=max(.025,length(fwidth(span.xy))*.7);
  float w=span.w+.51*pixel;
  float t=x/w;
  float glow=x/(w+pixel*1.48);
  float core=1.-smoothstep(.14,1.18,t);
  float power=.68+.32*min(1.,span.w/pixel);
  gl_FragColor=vec4(tint*(core*1.23+.31*exp(-glow*glow))*power,1.);
}`;
// The scene fog reaches full opacity before the towers leave the skyline.
// Scatter a little light from lit windows beyond that point, with the same
// extinction distance as the trim. Unlit surfaces keep the normal fog.
const haze=`#include <fog_fragment>
#ifdef USE_FOG
 if(vUv.x< -64. && totalEmissiveRadiance.r>0.){
  float depth=length(vViewPosition);
  float spill=fogFactor*(1.-smoothstep(3300.,8600.,depth));
  gl_FragColor.rgb+=spill*(totalEmissiveRadiance/(1.+totalEmissiveRadiance))*.79;
 }
#endif`;
const highlights=`
   // Light visible across the Han. A bay is several metres wide at this
   // distance. Fade to the average over a storey before it becomes subpixel.
   if(s==18.||s==17.||s==7.||s==8.||s==15.){
    float level=fract(floor(v*1.37)*.618+seed);
    float zone=fract(floor(v*.274)*.757+seed);
    float openPlan=smoothstep(.16,.71,slot*.52+level*.48+.23*zone);
    vec3 suite=mix(vec3(.66,.82,1.),vec3(1.,.78,.54),smoothstep(.48,.84,zone));
    vec3 office=suite*mix(.13+.3*level,pane*(.075+1.72*openPlan*openPlan),detail);
    if(s==15.){
     float height=v*6.;
     float deck=1.-smoothstep(1.,3.1,abs(height-239.));
     lamp=office*vec3(1.32,.94,.48)*(.76+.55*level)+amber*(1.75*deck+.065);
    }else if(s==8.){
     lamp=lamp*1.9+office*.44;
     float seam=min(abs(v-49.1),abs(v-72.7));
     lamp+=amber*.62*(1.-smoothstep(.11,.48,seam));
    }else if(s==7.){
     float fan=max(.01,1.-v*.043);
     vec2 braid=abs(fract(vec2(u,u)*1.34/fan+v*vec2(.24,-.24))-.5);
     float rib=1.-smoothstep(.04,.23,min(braid.x,braid.y));
     lamp=mix(office,vec3(1.,.67,.28)*(.37+rib*2.8),1.-smoothstep(2.2*fan,2.2*fan+.26,abs(u)));
    }else lamp=office;
   }
   if(s==3.)lamp=vec3(2.35,.023,.065);
   if(s==5.)lamp*=vec3(4.,3.33,1.96);
   if(s==16.){
    float h=v*6.;
    vec3 blue=vec3(.028,.32,1.);
    lamp=blue*(.34+1.35*smoothstep(4.,133.,h));
    if(h>=138.) lamp=blue*.82+cool*(.07+1.5*pane*step(.29,slot));
    if(h>170.) lamp=mix(cool,vec3(1.,.047,.025),step(221.,h))*.86;
   }
`;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const rotate=(x,y,z,yaw=.66)=>[x*Math.cos(yaw)+z*Math.sin(yaw),y,z*Math.cos(yaw)-x*Math.sin(yaw)];
// Allocate a fixed eight straight lights to one half of the curtain.
// A uniform angle cuts through the round corners at the base. Measure
// how far a chord cuts inside each intermediate bay, along its radius,
// and minimise the worst cut over all partitions of the 64 bays.
// This runs at data generation time. The draw and vertex counts stay fixed.
function beltCuts(points){
  const end=points.length-1;
  const cross=([x,,z],[u,,v])=>x*v-z*u;
  const error=points.map((a,i)=>points.map((b,j)=>{
    if(i>=j)return Infinity;
    const d=[b[0]-a[0],0,b[2]-a[2]];
    const area=cross(a,d);
    let worst=0;
    for(let k=i+1;k<j;k++){
      const p=points[k];
      const ratio=area/cross(p,d);
      worst=Math.max(worst,(1-ratio)*Math.hypot(p[0],p[2]));
    }
    return worst;
  }));
  let best=[{gap:0,cuts:[0]}];
  for(let n=1;n<=8;n++){
    const next=[];
    for(let j=n;j<=end-(8-n);j++){
      for(let i=n-1;i<j && i<best.length;i++){
        const gap=Math.max(best[i].gap,error[i][j]);
        if(!next[j] || gap<next[j].gap)next[j]={gap,cuts:[...best[i].cuts,j]};
      }
    }
    best=next;
  }
  return best[end].cuts;
}

function lines(shapes){
  const out={};
  let target;
  const light=(a,b,c,r)=>target.push([...a,...b].map(x=>+x.toFixed(2)||0).concat(c,r));
  const beacon=([x,y,z],r=.87)=>light([x,y,z],[x,y+.36,z],0xff1340,r);
  const gold=0xffa13d, red=0xf20310, white=0xfff0d1;
  target=out.parc1=[];
  // Each exposed corner has two narrow enamel strips flanking a service bay.
  for(const i of [0,7]){
    const [,x,y,z,w,h,d,angle]=shapes.parc1[i],top=y+h;
    const pos=(a,b,c)=>rotate(a,b,c,angle).map((q,k)=>q+[x,0,z][k]);
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const corner=t=>pos(sx*(w/2-.86),t,sz*(d/2+.64));
      light(corner(9),corner(top),red,.61);
      light(pos(sx*(w/2+.56),8,sz*(d/2-.88)),pos(sx*(w/2+.56),top,sz*(d/2-.88)),red,.55);
      for(const p of [.22,.49,.75,1])beacon(corner(top*p),p===1?1.42:.81);
      light(corner(top),pos(sx*(w/2-4.75),top,sz*(d/2+.64)),red,.59);
    }
    for(const sz of [-1,1]){
      light(pos(-8,top+4,sz*11),pos(8,top+4,sz*11),0xf21c4b,1.31);
      light(pos(-18,top-5,sz*(d/2+.2)),pos(-7,top-5,sz*(d/2+.2)),white,.81);
    }
  }

  // Match the folded faces of station_yeouido.py. Each pair of diagonals
  // starts on a much narrower part of the bevel than it ends on.
  target=out['ifc-parc1']=[];
  function fan([a,b,c,d],flare,base,rim){
    const diff=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
    const q=mix(c,d,flare);
    const p=mix(b,a,cross(diff(q,b),diff(c,b))/cross(diff(a,b),diff(c,b)));
    const face=(s,t)=>mix(mix(b,c,s),mix(p,q,s),t);
    const pt=(s,t)=>{
      const [x,z]=mix(face(.43+.14*s,.46),face(s,1),t);
      return rotate(x,base+(rim-base)*(.46+.54*t),z);
    };
    for(let i=0;i<5;i++)for(let j=0;j<4;j++){
      const left=(i+j)%2;
      light(pt((i+left)/5,j/4),pt((i+1-left)/5,(j+1)/4),gold,.54);
    }
    const x=face(.5,0);
    light(rotate(x[0],base,x[1]),pt(.5,0),gold,.65);
    for(const k of [0,1])beacon(pt(k,1));
  }
  fan([[95,12.3],[93.3,-43.6],[89.6,-47],[61.8,-46.9]],.91,12.8,173.95);
  fan([[-43.1,-47.4],[-53.7,-47.5],[-83.1,-21.5],[-83,12.6]],0,12.5,165.65);
  fan([[-32.5,31.7],[-32.6,66.2],[-29,69.6],[31.8,68.8]],.31,15,272.15);

  target=out['63-building']=[];
  for(const side of [-1,1]){
    const cap=x=>rotate(x,239.65,side*11.2,.669);
    light(cap(-21),cap(21),0xffbb66,.92);
    beacon(rotate(side*19,250,side*7,.669),1.1);
  }
  beacon([16.47,274,-13.02]);
  target=out['lg-twin-towers']=[];
  for(const i of [0,6]){
    const [,x,y,z,w,h,d,a]=shapes['lg-twin-towers'][i];
    for(const s of [-1,1]){
      const edge=u=>rotate(u,y+h-.6,s*d*.5,a).map((v,k)=>v+[x,0,z][k]);
      light(edge(-w*.45),edge(w*.45),0xffdaa3,.42);
      beacon(edge(s*w*.42),.89);
    }
  }

  // Follow the two open petals and setbacks in station_jamsil.py. Leave
  // the gap at the top open, even when seen from the opposite bank.
  target=out['lotte-tower']=[];
  for(const wing of [-1,1]){
    const at=(u,y,offset=.33)=>{
      const h=(y-8.7)/(555-8.7), r=35.63-25.3*h**2.2;
      const gap=Math.asin((1.42+1.97*h*h+1.44*Math.max(0,(y-498)/57))/r);
      const a=gap+u*(Math.PI-2*gap)+23*Math.PI/180;
      const dx=Math.cos(a),dz=Math.sin(a),p=2+7.6*(1-h)**3.9;
      const radius=r/(Math.abs(dx)**p+Math.abs(dz)**p)**(1/p)+offset;
      return [wing*dx*radius,y,wing*dz*radius];
    };
    for(const y of [72,256,294,436,498]){
      const cuts=beltCuts(Array.from({length:65},(_,i)=>at(i/64,y,0)));
      for(let i=1;i<cuts.length;i++)
        light(at(cuts[i-1]/64,y),at(cuts[i]/64,y),y>=436?gold:0xc1dbff,.49);
      for(const i of [.01,.5,.99]) beacon(at(i,y+.84),.64);
    }
    for(const u of [0,.12,.32,.5,.68,.88,1]){
      const end=554.72-2.09*Math.sin(Math.PI*u)**2;
      for(const [y,b] of [[498,525],[525,end]])light(at(u,y),at(u,b),0xffb555,.76);
      if(u===0||u===1)beacon(at(u,end));
    }
    for(let i=0;i<6;i++)for(let j=0;j<3;j++){
      const k=(i+j)%2;
      light(at((i+k)/6,436+20.5*j),at((i+1-k)/6,456.5+20.5*j),0xffeece,.49);
    }
  }
  target=out['namsan-tower']=[];
  // Slab edges of the observation drum in gen_hero_namsan_tower.py, centre (2,.3).
  for(const [y,r] of [[111,13.9],[124.8,14.8],[133.6,11.6]]){
    const p=i=>[2+r*Math.cos(i*Math.PI/8),y,.3+r*Math.sin(i*Math.PI/8)];
    for(let i=0;i<16;i++)light(p(i),p(i+1),y===124.8?0xe4f5ff:0x2784ff,.89);
  }
  beacon([2,236,.3],1.1);
  return out;
}

// Recessed twin windows on the hotel/residential finish while the model loads.
// Use the night bays and existing UV derivatives. Fade to the original bands
// when either axis has fewer than six pixels, or the evening lights take over.
const bands='   diffuseColor.rgb*=mix(.82,.71+.21*pane,detail);';
const daylight=`
   float bandShade=mix(.82,.71+.21*pane,detail);
   float footprint=max(aa.x*1.23,aa.y*1.37);
   if(s==2.&&footprint<.18&&totalEmissiveRadiance.r<.35){
    float x=abs(fract(bay.x)-.5),w=max(.012,aa.x*.74);
    float glass=smoothstep(.035-w,.035+w,x)*(1.-smoothstep(.35-w,.35+w,x));
    float nearBay=(1.-smoothstep(.07,.18,footprint))*(1.-smoothstep(0.,.35,totalEmissiveRadiance.r));
    vec3 wall=mix(vec3(.98),vec3(.42,.54,.67),glass*pane);
    diffuseColor.rgb*=mix(vec3(bandShade),wall,nearBay);
   }else diffuseColor.rgb*=bandShade;`.slice(1);

export function nightTowers(data) {
  const {lights,walls}=data.skyline;
  const old=lights.indexOf('   // Light visible across the Han.');
  const end=lights.indexOf('   totalEmissiveRadiance*=lamp;');
  assert.ok(end>0);
  let base=lights.slice(0,old<0?end:old).trimEnd();
  if(!base.includes(daylight)){
    assert.equal(base.split(bands).length,2,'Expected one skyline wall finish');
    base=base.replace(bands,daylight);
  }
  const finishes={...walls,'63-building':[-15,-15,-15,0,0],'namsan-tower':[-16,-16,-16]};
  for(const id of ['parc1','lg-twin-towers'])finishes[id]=walls[id].map(t=>t===12?18:t);
  finishes['ifc-parc1']=walls['ifc-parc1'].map(face=>Array.isArray(face)?face.map(t=>t===1?17:t):face);
  return {...data.skyline,walls:finishes,haze,lights:base+highlights+lights.slice(end),
    gain:{parc1:2.25,'ifc-parc1':2.35,'63-building':1.35,'lg-twin-towers':1.72,'lotte-tower':2.75},
    trim:{v,f,lines:lines(data.farShapes)}};
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const file=new URL('../../public/data/landmarks-meta.json',import.meta.url);
  const raw=readFileSync(file,'utf8'),data=JSON.parse(raw);
  const next=nightTowers(data);
  if(process.argv.includes('--write')){
    const text=raw.replace(JSON.stringify(data.skyline),()=>JSON.stringify(next));
    assert.deepEqual(JSON.parse(text).skyline,next);
    writeFileSync(file,text);
  }else assert.deepEqual(data.skyline,next);
}
