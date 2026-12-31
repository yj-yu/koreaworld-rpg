import {workshop} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {bindActors} from './north-rigid-skin.js';
import {worker} from './north-rice-dress.js';
import {seedlings} from './north-rice-seedlings.js';
import {sheaf} from './north-rice-sheaf.js';
import {rig} from './north-rice-tying.js';
import {shifts} from './north-rice-shift.js';
import {flood} from './north-rice-tread.js';

export function* farmers(T,site,work){
  const k=workshop(T),slots=[];
  const pair=[0,1].map(i=>{
    const body=new T.Object3D(),keys=[];
    const add=key=>{
      slots.push([i+key,[0,0,0],k.count,body]);keys.push(key);
    };
    return {keys,body,add};
  });
  for(const person of pair)for(const s of [-1,1]){
    person.add('starts'+s);yield* seedlings(k,s);
  }
  const spring=k.count;
  for(const i of [0,1])yield* worker(k,pair[i].add,i);
  const autumn=k.count;
  for(const i of [0,1]){
    pair[i].add('load');yield* sheaf(k,127+i,1,true);
  }
  const {mesh,root,joints}=skinned(T,k,slots,null,'KP rice workers',
    new T.Vector3(0,.72,.21),3.316);
  const g=mesh.geometry;
  const first=g.index.array.indexOf(spring),last=g.index.array.indexOf(autumn);
  g.setDrawRange(0,0);
  function dispose(){
    g.dispose();mesh.material.dispose();mesh.skeleton.dispose();
  }
  let frame;
  try{
    const fade=yield* bindActors(T,mesh,0);
    const ops=pair.map(({keys,body},i)=>{
      const bones=Object.fromEntries(keys.map(key=>[key,joints[i+key]]));
      return rig(T,i,body,bones);
    });
    function show(alpha,fall){
      fade(false,alpha);
      if(fall)g.setDrawRange(first,g.index.count-first);
      else g.setDrawRange(0,last);
    }
    const r=site.angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    mesh.position.set(site.x+work.x*c-work.z*s,site.y+flood,site.z+work.x*s+work.z*c);
    mesh.rotation.y=-r-work.angle;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;mesh.visible=false;
    frame=shifts(mesh,root,ops,show,r+work.angle);
  }finally{
    if(!frame)dispose();
  }
  return {mesh,frame,dispose};
}
