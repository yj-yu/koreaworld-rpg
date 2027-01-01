import {worker,picker,moving} from './north-chonsam-picker.js';
import {picking} from './north-chonsam-grip.js';
import {fruit,persimmon} from './north-chonsam-fruit.js';
import {plots} from './north-chonsam-slope.js';

// Put the two fruit in the summer draw range, just before the
// pickers. Each keeps its own place on the tree when nobody works.
export function* pair(k,site,tiles,people,crop){
  const land=plots(site,tiles,people);
  const group=[worker(land,crop,false),worker(land,crop,true)];
  yield* fruit(k,crop.filter(([x])=>group.every(a=>x!==a.tip)));
  const start=k.count;
  for(const at of group){
    const i=k.count;
    persimmon(k,0,0,0,.064,at.rose?3:1);
    at.fruit=[i-start,k.count-start];
  }
  const limit=k.count;
  // Group the moving parts together. Never upload both coats,
  // baskets and feet again just to move a hand.
  for(const at of group){
    const part=yield* moving(k,at);
    at.moving=part.map(v=>v-start);
  }
  const end=k.count;
  for(const at of group)yield* picker(k,land,at);
  return {start,limit,end,group};
}

export function animate(T,mesh,site,first,local,group){
  const p=mesh.geometry.attributes.position;
  const r=site.angle*Math.PI/180;
  const u=(group[0].u+group[1].u)*.5,v=(group[0].v+group[1].v)*.5;
  const X=site.x+u*Math.cos(r)-v*Math.sin(r);
  const Z=site.z+u*Math.sin(r)+v*Math.cos(r);
  const [a,b]=group.map(at=>picking(T,mesh,at,first,local));
  let start,last,quiet;
  function set(t){
    a(t);b(Math.max(0,t-.924));
    p.clearUpdateRanges();p.addUpdateRange(first*3,local.length);p.needsUpdate=true;
  }
  function reset(){
    if(start!=null)set(0);
    start=last=undefined;
  }
  set(0);
  function frame(ms,pos){
    if(!pos)return;
    const d=(pos.x-X)**2+(pos.z-Z)**2;
    if(d>34**2)return reset();
    if(d>17**2)return;
    const still=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if(start==null||ms<start||quiet!==still){start=ms;last=undefined;}
    else if(still||last-start>=6912||ms>=last&&ms-last<39)return;
    quiet=still;last=ms;
    set(still?2.517:(ms-start)*.001);
  }
  return {frame,reset};
}
