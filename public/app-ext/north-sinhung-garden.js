// The dandelion in the forecourt is dry in the March photograph.
// Summer water and planting, stair heights and pool size are estimates.
import {bay} from './north-sinhung-form.js';
import {paving,leaves,basin,grass} from './north-sinhung-paint.js';

const {PI,sin,cos,sqrt,abs,max}=Math,tau=PI*2;
const ivory=0xe7d8b8,tan=0xb4ac98,bronze=0x756a51,black=0x343933,silver=0x989e95;
const porch=50.46,tread=.439,centre=bay(4.5),half=20.831;

function floorAt(x,z){
  const j=max(0,Math.ceil((z-porch)/tread));
  if(j<=8&&abs(x-centre)<=half+.03&&z>=47.475)return .06-j*.154;
}

// The hill falls across the last step. Land on a run of sloping
// paving slabs so the outer end of the staircase has no high drop.
// The foot sampler uses the same diagonal as each visible slab.
export function landing(ground){
  const width=half*2/18,start=porch+8*tread,depth=4.56;
  const lip=.06-8*.154-.093;
  const end=Array.from({length:19},(_,i)=>ground(centre-half+width*i,start+depth)+.089);
  return (x,z)=>{
    const u=(x-centre+half)/width,v=(z-start)/depth;
    if(u<-.001||u>18.001||v>1.0001)return;
    if(v<=0)return floorAt(x,z);
    const i=Math.max(0,Math.min(17,Math.floor(u))),a=u-i;
    return lip+(end[i+1]-lip)*v+(end[i]-end[i+1])*Math.min(v,1-a);
  };
}

function banks({face},ground,floor){
  const point=(x,z)=>[x,ground(x,z)+.093,z];
  function sheet(p,q,r,s,col,art){
    face(p,q,r,null,col,art);
    const [x,y,w,h]=art;
    face(r,s,p,null,col,[x+w,y+h,-w,-h]);
  }
  const start=porch+8*tread;
  function slab(i,far){
    const u=centre-half+i*(half*2/18),v=start+(far?4.56:0);
    return [u,floor(u,v+(far?-1:1)*.0001),v];
  }
  for(let i=0;i<18;i++)sheet(slab(i,1),slab(i+1,1),slab(i+1,0),slab(i,0),0xf9f5f1,paving);
  for(const side of [-1,1]){
    const a=slab(side<0?0:18,1),b=slab(side<0?0:18,0);
    face(a,b,[b[0],b[1]-1,b[2]],[a[0],a[1]-1,a[2]],tan);
  }
  // Keep a path between the clipped hedges and off the trolley road.
  for(let i=0;i<7;i++)for(let j=0;j<4;j++){
    const u=centre-6+i*12/7,v=start+4.56+j*3.59;
    sheet(point(u,v+3.59),point(u+12/7,v+3.59),point(u+12/7,v),point(u,v),0xebe7df,paving);
  }
  for(const side of [-1,1]){
    const edge=side<0?-19.86:1.47;
    const inside=(u,v)=>side>0&&Math.hypot(u-16.42,v-55.82)<3.56;
    for(let j=0;j<10;j++)for(let i=0;i<13;i++){
      const x=edge+side*i*2.47,z=42.26+2.688*j;
      if(j<5&&i<5||j<2&&side<0&&i<7)continue;
      const r=x+side*2.47,t=z+2.688;
      const nodes=[[x,t],[r,t],[r,z],[x,z]].map(([u,v])=>{
        const p=point(u,v);
        if(inside(u,v))p[1]-=.179;
        return p;
      });
      const list=side>0?nodes:[nodes[1],nodes[0],nodes[3],nodes[2]];
      sheet(...list,(i+j)%3?0xe9e9bd:0xe7e4b9,grass);
      for(const k of [0,1,2,3]){
        if(!(k===0&&j===9||k===1&&i===12||k===3&&(i===0||j<5&&i===5)||k===2&&(j===0||j===5&&i<5)))continue;
        const p=nodes[k],q=nodes[(k+1)%4],up=(a,h)=>[a[0],a[1]+h,a[2]];
        face(up(p,-.221),up(q,-.221),up(q,.031),up(p,.031),ivory);
      }
    }
  }
}

function stairs({face,box},block){
  for(let i=0;i<=8;i++){
    const z=porch+i*tread,b=i?z-tread:47.416,h=.06-.154*i;
    box(centre,h-.843,(b+z)*.5,half*2,1.61,z-b,i%2?0xb0a68e:0xc3bba3);
    box(centre,h-.043,z,.087+half*2,.067,.088,ivory);
    for(let k=0;k<18;k++){
      const l=centre-half+half*k/9,r=l+half/9;
      face([l,h,z],[r,h,z],[r,h,b],[l,h,b],0xf3eee2,i?[455,7,51,18]:paving);
    }
  }
  for(let i=0;i<10;i++)block(bay(i),49.16,.462,.46,-.22,4.21);
}

function tube({face},pole,i){
  // Stagger the copper tubes on the sphere. Each one has a dark bore
  // and a brass rim that catches the light from the side.
  const a=i*2.39996323,b=1-2*(i+.5)/113,h=sqrt(1-b*b),c=cos(a),s=sin(a);
  const pt=(d,j,w)=>{
    const m=cos(j*tau/4)*w,n=sin(j*tau/4)*w;
    return [h*c*d-s*m-b*c*n,pole+b*d+h*n,h*s*d+c*m-b*s*n];
  };
  for(let j=0;j<4;j++){
    const l=pt(1.79,j,.061),r=pt(1.79,j+1,.061);
    face(pt(.138,j,.032),pt(.138,j+1,.032),r,l,[silver,bronze,black,0x9b875f][j]);
    face(l,r,pt(1.79,j+1,.034),pt(1.79,j,.034),0xe0c48a);
  }
  face(pt(1.786,0,.036),pt(1.786,1,.036),pt(1.786,2,.036),pt(1.786,3,.036),black);
}

function* fountain(kit,ground,block){
  const {place,barrel,face}=kit;
  const x=16.42,z=55.82,base=ground(x,z),r=4.677,n=32;
  const q=block(x,z,r,r,base-.87,base+.631);
  const [a,b,c,d]=q.pts;
  q.pts.length=0;
  place(x,base,z,0);
  const p=(i,y,w=r)=>[w*cos(i*tau/n),y,w*sin(i*tau/n)];
  const mid=[0,.218,0];
  for(let i=0;i<n;i++){
    const [u,,v]=p(i,0);
    q.pts.push(a+((u+r)*(c-a)-(v+r)*(d-b))/(2*r),b+((u+r)*(d-b)+(v+r)*(c-a))/(2*r));
    face(p(i+1,-.74),p(i,-.74),p(i,.571),p(i+1,.571),tan,basin,.61);
    face(p(i+1,.571,r+.071),p(i,.571,r+.071),p(i,.631,r+.071),p(i+1,.631,r+.071),ivory);
    face(p(i+1,.631,r+.071),p(i,.631,r+.071),p(i,.631,r-.34),p(i+1,.631,r-.34),i%2?ivory:0xddcdb2);
    face(p(i,.218,r-.34),p(i+1,.218,r-.34),p(i+1,.631,r-.34),p(i,.631,r-.34),tan,basin);
    face(mid,p(i+1,.218,r-.34),p(i,.218,r-.34),null,0x958570);
  }
  barrel(0,0,[[.207,.97,tan],[.48,.891,bronze],[.55,.929,black],[.59,.364,silver],
    [2.19,.163,bronze],[3.44,.104,black],[3.62,.26,bronze],[3.88,.154,bronze]],12);
  yield;
  for(let i=0;i<113;i++){
    tube(kit,3.653,i);
    if(i%24===0)yield;
  }
  return ()=>{
    place(x,base,z,0);
    for(let i=0;i<n;i++)
      face([0,.491,0],p(i+1,.491,r-.337),p(i,.491,r-.337),null,i%5?0x669390:0x76a098);
    barrel(0,0,[[.492,.729,0xa0b8a8],[.496,.785,0x588487]],24);
  };
}

// Clipped, round shrubs. The light and dark faces use the same small
// leaf drawing. Ground each row on the actual slope beside the steps.
function shrub({face,barrel},w,h,i){
  const n=8,profile=[[.115,.46],[.383,.95],[.735,.91],[.962,.44]],color=i%3?0xfbfff1:0xb8dfad;
  barrel(0,0,[[-.237,.118,bronze],[h*.32,.106,bronze]],5);
  function p(j,[y,r]){
    const a=-tau*j/n+i*.847;
    return [w*r*cos(a),h*y,w*r*sin(a)];
  }
  for(let j=0;j<n;j++){
    for(let k=1;k<4;k++){
      const a=profile[k-1],b=profile[k];
      face(p(j,a),p(j+1,a),p(j+1,b),p(j,b),color,leaves,k===1?.47:.815);
    }
    face(p(j,profile[3]),p(j+1,profile[3]),[0,h,0],null,color,leaves);
    face(p(j+1,profile[0]),p(j,profile[0]),[0,.077*h,0],null,0xaab395,leaves);
  }
}

export function* garden(kit,ground,block,floor){
  kit.place(0,0,0,0);
  stairs(kit,block);
  yield;
  banks(kit,ground,floor);
  yield;
  const water=yield* fountain(kit,ground,block);
  const bushes=[[22,46,1.81,3.7],[24.44,47.17,1.61,2.6],[20.24,47.17,1.24,2.1],
    [23.79,51.17,1.67,2.25],[24.86,52.78,1.29,1.73],[6,59.6,1.238,1.83],
    [-36,46.9,1.82,3.21],[-39,46.3,1.84,3.61],[-38.5,47.8,1.538,2.25],
    [-33.81,48.2,1.519,1.81],[-33.91,58.2,1.31,2.13],[-32.08,59.31,1.42,1.65]];
  for(let j=0;j<9;j++){
    bushes.push([3.51+2.8*j,65.5-.018*j*j,.692,.934]);
    bushes.push([-27.61-2.8*j,65.5-.076*j*j,.707,.831]);
  }
  for(const [i,[x,z,w,h]]of bushes.entries()){
    const y=ground(x,z);
    kit.place(x,y,z,0);shrub(kit,w,h,i);
    block(x,z,w*.712,w*.712,y-.373,y+h*.921);
    if(i%5===0)yield;
  }
  return water;
}
