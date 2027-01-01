import {workshop,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {rings} from './north-arm-poses.js';
import {frame} from './north-kimchaek-kit.js';
import {blank} from './north-changgwang-art.js';
import {table,counter} from './north-changgwang-stall.js';
import {vendor,customer} from './north-changgwang-dress.js';

function dish(k,cold){
  if(cold){
    rings(k,[[0,0,0,.063,.063],[0,.014,0,.067,.067,0x3c6e44],
      [0,.132,0,.101,.101,0xe2d1a6],[0,.134,0,.081,.081,0x583829]],13);
  }else{
    rings(k,[[0,0,0,.069,.069],[0,.013,0,.069,.069,0x4f847e],
      [0,.089,0,.133,.133,0x99bd72],[0,.1,0,.12,.12,0xfaf7db],
      [0,.133,0,.109,.109,0xffeee5],[0,.172,0,.061,.061,0xf3dedf],
      [0,.183,0,.036,.036,0xd14347]],13);
    for(let i=0;i<7;i++){
      const u=.058*Math.sin(i*3.877),v=.052*Math.cos(i*3.877);
      k.box(u,.167,v,.031,.034,.027,i%3?0xb6373a:0xe29635);
    }
  }
}

// Both servings are fitted to the same counter. At closing time the street
// lights use the draw previously occupied by the attendant and customer.
export function* service(T,floor,point,collider){
  const k=workshop(T,128,blank);
  const [x,z]=counter,h=floor(x,z);
  const [a,b]=table,l=floor(a,b);
  const v=z+1.166,c=floor(x,v);
  const atTable=footprint(point(a+.411,l,b+.775),.222,-.176,.161,1.364);
  const atHatch=footprint(point(x,c,v),.228,-.173,.159,1.691);
  let start;
  for(const cold of [false,true]){
    if(cold)start=k.count;
    vendor(frame(k,[x,h+.112,z+.087]),cold);
    dish(frame(k,[x,h+.985,z+.659]),cold);
    yield;
    if(cold)customer(frame(k,[x,c,v],180),true);
    else{
      customer(frame(k,[a+.411,l,b+.775],180),false);
      dish(frame(k,[a+.411,l+.798,b+.211]),false);
    }
    yield;
  }
  const g=k.finish(),edge=g.index.array.indexOf(start);
  const {mesh}=yield* parkMesh(T,g);
  mesh.name='KP Changgwang counter';
  mesh.castShadow=mesh.receiveShadow=true;
  mesh.visible=false;
  let active;
  function show(open,cold){
    const next=open?(cold?atHatch:atTable):null;
    if(active===next)return;
    if(active)collider?.removeExtra([active]);
    if(next)collider?.addExtra([next]);
    active=next;mesh.visible=!!next;
    g.setDrawRange(cold?edge:0,cold?g.index.count-edge:edge);
  }
  return {mesh,show};
}
