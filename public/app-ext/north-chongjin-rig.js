import {pads} from './north-chongjin-shadows.js';
import {workshop} from './north-display-kit.js';
import {bindActors} from './north-rigid-skin.js';
import {skinned} from './north-pedestrian.js';
import {sides} from './north-chongjin-yard-paint.js';
import {rim} from './north-chongjin-rims.js';
import {dray} from './north-chongjin-dray.js';
import {porter} from './north-chongjin-workday.js';
import {outerwear} from './north-chongjin-outerwear.js';

function follow(j){
  j.head.add(j.hood,j.ties);
  j.chest.add(j.coat);
  for(const d of sides){
    j.cart.add(j['wheel'+d]);
    j['arm'+d].add(j['upper'+d]);
    j['elbow'+d].add(j['lower'+d]);
    j['hand'+d].add(j['mitten'+d]);
    j['foot'+d].add(j['shoe'+d]);
    j['knee'+d].add(j['boot'+d]);
  }
}
export function* rig(T){
  const k=workshop(T),parts=[];
  const add=key=>parts.push([key,[0,0,0],k.count]);
  add('cart');yield* dray(k);
  for(const d of sides){add('wheel'+d);yield* rim(k,d);}
  yield* porter(k,add);
  pads(k,add);
  const change=k.count;
  yield* outerwear(k,add);
  const name='KP Chongjin porter';
  const {mesh,joints,root}=skinned(T,k,parts,null,name,new T.Vector3(-2,1,51),28);
  const g=mesh.geometry,light=g.index.array.indexOf(change);
  function release(){
    mesh.skeleton.dispose();mesh.material.dispose();g.dispose();
  }
  let opacity;
  try{
    opacity=yield* bindActors(T,mesh,0);
  }finally{
    if(!opacity)release();
  }
  follow(joints);
  function draw(fade,cold){
    opacity(false,fade);
    if(fade>0&&!cold)g.setDrawRange(0,light);
  }
  return {mesh,joints,root,draw,release};
}
