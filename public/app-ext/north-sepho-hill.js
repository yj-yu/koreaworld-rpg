// White posts follow the grazing boundary in the Sepho photographs.
// Leave both ends open and keep the dirt path free between the folds.
import {both} from './north-sepho-roofs.js';
import {blades,leaf} from './north-sepho-paint.js';
import {rod} from './north-moorings.js';

const {sin,cos,abs,PI}=Math;
const post=0xe2dac9,wire=0x897869;

export function* fence(k,ground,block){
  for(const s of both){
    const gap=s<0?-26.75:36.125;
    let last;
    for(let i=0;i<=18;i++){
      const x=gap+.379*i,v=23.901+i*3.35,y=ground(x,v);
      k.box(x,y+.457,v,.158,1.224,.149,post);
      k.box(x,y+.982,v,.166,.095,.157,0xac9e8e);
      block(x,y-.161,v,.176,.163,1.248);
      if(last&&i!==5&&i!==13){
        const [u,h,z]=last;
        for(const l of [.373,.811])rod(k,[u,h+l,z],[x,y+l,v],.019,wire);
        block((u+x)/2,(y+h)*.5-.352,(z+v)/2,.067,3.33,1.284,-6.45);
      }
      last=[x,y,v];
      if(i%6===0)yield;
    }
  }
}

export function* grass(k,ground){
  let seed=382014;
  const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  function tuft(x,z,w,h,art){
    const a=PI*rnd(),dx=w*.53*cos(a),dz=w*.53*sin(a);
    const y=ground(x-dx,z-dz),b=ground(x+dx,z+dz);
    const tone=art===leaf?0xffffff:[0xffffda,0xe7efcf,0xf7fbd7,0xe6fcd1][Math.floor(rnd()*4)];
    k.face([x-dx,y-.021,z-dz],[x+dx,b-.022,z+dz],
      [x+dx+.046,b+h,z+dz],[x-dx+.048,y+h,z-dz],tone,art,.828);
  }
  // Taller grass outside the worn strip. The members of the flock
  // feeding close to their dams can still see across the short grass.
  for(let i=0;i<2112;i++){
    const x=rnd()*39-11,z=23.59+34.6*rnd();
    if(abs(x+.0067*(z-17.399)**2)<1.648)continue;
    const flower=i%28===0;
    const h=.227+.277*rnd()+.092*cos(x)*sin(z);
    tuft(x,z,flower?.238:1.134+rnd()*.621,flower?.439:h,flower?leaf:blades);
    if(i%86===0)yield;
  }
  // Long raised strips of cut fodder beside the worker. Leave a
  // short break at the stroke of the rake and the worn footway.
  for(let i=0;i<460;i++){
    const u=.981+rnd()*.368+(i%2?3.735:0),v=rnd()*12.167-4.284;
    if(u<2&&abs(v-.52)<.55)continue;
    const x=-7.742+.9523*u+.3051*v,z=29.332-.3051*u+.9523*v;
    tuft(x,z,.736,.116+.171*rnd(),blades);
    if(i%60===0)yield;
  }
  for(let i=0;i<811;i++){
    const x=153*rnd()-67,z=24.256+52.181*rnd();
    if(abs(x+.0067*(z-17.399)**2)<1.58)continue;
    tuft(x,z,1.63,.31+rnd()*.29,blades);
    if(i%84===0)yield;
  }
  for(let i=0;i<194;i++){
    const x=(2.431+8.9*rnd())*(i%2?1:-1),z=-8.472+8.757*rnd();
    tuft(x,z,.78,.184+.189*rnd(),blades);
    if(i%80===0)yield;
  }
  for(const s of both){
    for(let i=0;i<139;i++){
      const x=i*1.67-120;
      if([-62,0,62].some(u=>abs(x-u)<2.5||abs(x-u-12.6)<1.92))continue;
      const z=-39+s*(2+.59*rnd());
      tuft(x,z,1.459,.365+.147*rnd(),blades);
      if(i%5===0)tuft(x,z,.361,.523,leaf);
      if(i%66===0)yield;
    }
  }
}
