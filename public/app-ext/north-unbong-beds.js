import {branches} from './north-unbong-canopy.js';
import {leaf,heart,rose} from './north-unbong-leaves.js';
import {soil} from './north-unbong-clay.js';

const {sin,cos,ceil}=Math;
const plots=[
  [.697,11.048,11.767,5.901,12],
  [-33.86,-17.646,16.482,33.503,16],
  [16.458,-13.77,13.032,26.762,12],
  [-34.497,-42.426,8.274,20.984,8]
];
const straw=0xd9be83;
const heads=[0xe6efb4,0xcfe1b0,0xfcfbd2,0xe0eee5,0xf1efbd];

export function* furrows(k,{ground}){
  for(const [x,z,w,d,n] of plots){
    for(let j=0;j<n;j++){
      const m=ceil(d/2.56);
      const at=(t,side)=>{
        const v=z+d*t/m,u=x+(j+.5+side)*w/n+.061*sin(v*.661);
        return [u,ground(u,v)+(side===0?.136:.055),v];
      };
      for(const a of [-.498,0])for(let t=0;t<m;t++){
        const left=a?0:.498;
        k.face(at(t+1,a),at(t+1,left),at(t,left),at(t,a),a?0xb9ad91:0xa9947d,soil);
      }
      yield;
    }
  }
}

// Broad wrinkled outside leaves give way to a straighter, pale centre.
function cabbage(k,x,y,z,r,seed,col,standing,stage){
  if(stage===1)r*=.438;
  const p=(t,d,h)=>[x+sin(t)*d*r,y+h*r,z+cos(t)*d*r];
  const ground=(i,j)=>[x+i*r,y+.113*r,z+j*r];
  if(stage===1||stage===2)k.face(ground(-1,1),ground(1,1),ground(1,-1),ground(-1,-1),col,rose);
  if(stage===1)return;
  if(stage===2)for(let i=0;i<standing;i++){
    const t=seed+i*6.283185/standing;
    const h=1.047+.201*sin(seed+4.921*i);
    k.face(p(t-1.22,.428,.017),p(t+1.22,.428,.017),
      p(t+.847,.79,h),p(t-.847,.79,h),col,leaf,.811);
  }
  if(stage!==3)return;
  const turn=seed*3.213;
  if(standing>2){
    for(let i=0;i<3;i++){
      const t=turn+i*2.0944;
      k.face(p(t-1.32,.451,.409),p(t+1.32,.451,.409),
        p(t+1.169,.432,1.326),p(t-1.169,.432,1.326),0xfffee8,heart,.814);
    }
    const cap=(i,j)=>[x+i*r,y+1.148*r,z+j*r];
    k.face(cap(-.403,.403),cap(.403,.403),cap(.403,-.403),cap(-.403,-.403),0xfbf4cf,rose);
  }else{
    for(let i=0;i<2;i++){
      const t=turn+i*1.571;
      k.face(p(t,.504,.039),p(t+3.142,.504,.039),p(t+3.142,.413,1.207),p(t,.413,1.207),col,heart);
    }
  }
}

function* rows(k,{ground},stage){
  for(const [i,[x,z,w,d,n]]of plots.entries()){
    for(let j=0;j<n;j++){
      const m=ceil(d/.759);
      for(let a=0;a<m;a++){
        const seed=j*3.934+a*2.214+i*11.063;
        const v=z+d*(a+.514+.137*sin(seed*2))/m;
        const u=x+(j+.503)*w/n+.061*sin(v*.661)+.076*cos(seed*.72);
        // The eastern roadside tree stands in the outer plot.
        if(i===2&&(u-24.183)**2+(v+6.138)**2<1.166)continue;
        const y=ground(u,v)+.113;
        const close=i===0||i===1&&a>m-6&&j>7;
        const cut=i===1?(j>10&&a>m-17||j<3&&a<22):i===2?j%3===0||a<18:i===3||j===0;
        if(sin(seed*17)>.874||cut){
          if(stage||cos(seed)>-.49)continue;
          k.face([u-.228,y+.02,v+.182],[u+.209,y+.043,v+.221],
            [u+.117,y+.036,v-.233],[u-.19,y+.041,v-.232],straw,rose);
          continue;
        }
        if(!stage)continue;
        const r=.318+.059*sin(seed*4.17);
        cabbage(k,u,y,v,r,seed,heads[(a+3*j)%5],close?5:1,stage);
      }
      yield;
    }
  }
}

// Every patch past the winter cut is a quad. The late leaves
// are last in the index buffer so all four stages take one draw.
export function* field(k,land){
  const cuts={};
  for(const [i,key]of ['bare','spring','summer','autumn'].entries()){
    yield* rows(k,land,i);
    yield* branches(k,land,i);
    cuts[key]=k.count;
  }
  return cuts;
}
