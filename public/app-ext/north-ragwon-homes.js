import {slate,brick,wood,pebble,pair,view} from './north-ragwon-paint.js';
import {tiled,roofDeck} from './north-ragwon-gables.js';
import {window,entrance,veranda,trellis,ivory} from './north-ragwon-windows.js';

const shell=0xe5ddce,stone=0xa1988f,blue=0x718291;
const roofs=[0xbc6758,0xb45c55,0x7d8a99,0x9f544c,0x748593,0xc27560];

export function plots(land){
  const list=[];
  function add(x,z,angle,type,tint,rich=false,open=false){
    const r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const w=type===1?11.21:10.38,d=type===0?8.68:9.41;
    const pt=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const level=(u,v)=>land(...pt(u,v));
    const y=Math.max(level(-w/2,0),level(w/2,0),level(0,-d/2),level(0,d/2))+.241;
    list.push({x,z,angle,type,roof:roofs[tint],rich,open,w,d,y,pt,level});
  }
  // The foremost three gables look towards the steps and the bay.
  add(-12,33.51,-1.5,0,0,true);
  add(0,33,0,0,1,true,true);
  add(12,33.12,1,0,0,true);
  for(let i=0;i<3;i++){
    add(33+i*14,33+i*1.4,6,1,0,i<2);
    add(i*12-12,-2,-1.5,2,5,i===1);
    add(32+i*12,-2,2,0,2,i===1);
    add(33+i*12,-28,1,1,0);
    add(-12+i*12,-28,0,0,2);
  }
  add(-43,34,-7,0,4,true);
  add(-30,32.4,-6,0,4,true);
  add(-37,6,-10,1,0);
  add(-24,4,-10,1,0);
  add(83,38,11,0,1);
  add(96,40,11,0,0);
  add(89,11,9,2,3);
  add(103,13,9,2,3);
  return list;
}

function windows(k,w,d,rich,oak){
  for(const s of [-1,1]){
    const q=s*w*.282;
    window(k,q,1.643,d/2,2.063,1.606,rich,s>0);
    window(k,q,4.836,d/2,2.11,1.681,rich,s<0);
    for(const h of [1.535,4.769]){
      k.face([q+1.1,h-.77,-d/2-.055],[q-1.1,h-.77,-d/2-.055],
        [q-1.1,h+.77,-d/2-.055],[q+1.1,h+.77,-d/2-.055],ivory,pair);
      for(const v of [-2.59,1.472]){
        const u=s*(w/2+.042),r=s*.544;
        k.face([u,h-.786,v+r],[u,h-.786,v-r],[u,h+.761,v-r],[u,h+.761,v+r],ivory,pair);
      }
    }
    if(oak)k.box(q,2.671,d/2+.16,2.309,.211,.33,0x84563c,wood);
  }
}

function modern(k,w,d,rich){
  const q=w/2,f=d/2;
  k.box(0,1.598,0,w,3.2,d,0xd09b79,brick);
  k.box(0,4.687,.692,w+.094,3.053,d+1.381,ivory);
  for(const s of [-1,1]){
    const x=s*(q-.89);
    k.box(x,3.14,f+.906,1.935,6.62,1.84,0x888a83);
    for(let j=0;j<4;j++){
      k.front(x,.654+j*1.654,f+1.835,1.937,1.654,0xfaf6ef,slate);
    }
    k.box(x,.144,f+.996,2.017,.313,1.929,0x979694);
    k.box(x,6.462,f+.996,2.041,.12,1.941,ivory);
  }
  for(const x of [-1.521,1.828])window(k,x,4.812,f+1.392,2.94,1.711,rich,x>0);
  for(const x of [-1.73,2.075])window(k,x,1.612,f,2.601,1.407,rich,x<0);
  for(const s of [-1,1]){
    const x=s*(q+.063);
    k.face([x,0,1.993*s],[x,0,-2.274*s],[x,6.49,-2.274*s],[x,6.49,1.993*s],0xd0ccbf,slate);
    for(const h of [1.693,4.956]){
      const u=x+s*.04;
      k.face([u,h-.725,.673*s],[u,h-.725,-.673*s],[u,h+.725,-.673*s],[u,h+.725,.673*s],ivory,pair);
      k.face([3.45*s+1.096,h-.737,-f-.052],[3.45*s-1.096,h-.737,-f-.052],
        [3.45*s-1.096,h+.737,-f-.052],[3.45*s+1.096,h+.737,-f-.052],ivory,view);
    }
  }
  entrance(k,0,0,f,rich);
  roofDeck(k,w+.082,d+2.72,6.178);
}

// Finish the casing above the accessible floor. The openings and the
// collision outline downstairs are built together in the room module.
export function home(k,b,block){
  const {x,z,angle,w,d,y,type,roof,rich,open}=b;
  const porch=type===0,oak=type===2;
  const bottom=-Math.max(1.31,y-b.level(w/2,d/2)+1.1,y-b.level(0,-d/2)+1);
  k.place(x,y,z,angle);
  k.box(0,bottom/2,porch?.716:.17,w+.24,-bottom,d+(porch?1.834:.754),stone,pebble);
  const f=d/2;
  if(!open){
    block(0,bottom,.043,w+.357,d+.313,6.73-bottom);
    for(const s of [-1,1]){
      if(porch)block(s*(w/2-.6),bottom,f+1.39,.53,.531,6.73-bottom);
      else if(!oak)block(s*(w/2-.89),bottom,f+.987,2.012,1.941,6.73-bottom);
      else if(rich)block(s*1.817,bottom,f+1.014,.17,.157,2.617-bottom);
    }
  }
  if(type===1)return modern(k,w,d,rich);
  if(!open)k.box(0,1.557,0,w,3.118,d,oak?0xfff9eb:0xebe6df,oak?null:brick);
  k.box(0,4.778,0,w,3.325,d,oak?0xb08362:0xe7e0d3,oak?wood:brick);
  k.box(0,3.133,0,w+.121,.186,d+.16,oak?0x835638:ivory);
  windows(k,w,d,rich,oak);
  if(!open)entrance(k,0,0,f,rich);
  if(porch){
    entrance(k,0,3.248,f,false);
    veranda(k,w,f,shell,rich);
  }else if(rich)trellis(k,0,f,0x8a5841);
  else k.box(0,2.478,f+.498,3.9,.214,1.204,0x845539,wood);
  tiled(k,w,d,6.396,roof,oak,rich,porch);
}
