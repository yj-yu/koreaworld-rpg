import {belongings} from './north-hyesan-fans-case.js';
import {seated,follow} from './north-hyesan-fans-sit.js';
import {blossoms,contact} from './north-hyesan-fans-stitch.js';
import {floor} from './north-hyesan-fans-paving.js';
import {workshop} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {rings} from './north-arm-poses.js';
import {bell,shoes} from './north-hyesan-fans-skirt.js';
import {jeogori,head,arms} from './north-hyesan-fans-top.js';
import {leaf} from './north-hyesan-fans-fold.js';
import {silk} from './north-hyesan-fans-silk.js';
import {dress} from './north-hyesan-fans-fit.js';
import {dance} from './north-hyesan-fans-dance.js';

const {sin,cos,PI}=Math;
export function* company(T,site){
  const groups=[],people=[],k=workshop(T);
  for(let i=0;i<7;i++){
    const body=new T.Object3D(),names=[];
    const add=name=>{
      groups.push([i+name,[0,0,0],k.count,body]);
      names.push(name);
    };
    const start=groups.length;
    if(i>=5){
      const clap=i===5;
      people.push({body,names,start,x:clap?-34.319:-4.164,z:44.222});
      yield* seated(k,add,clap);
      add('kit');belongings(k,clap);yield;
      continue;
    }
    const blue=i%2===1;
    people.push({body,names,start,x:-19.54+(i-2)*2.877,z:blue?48.23:51.34});
    add('gown');add('hem');yield* bell(k,blue);
    yield* blossoms(k,blue);
    add('base');contact(k);
    add('top');jeogori(k,blue);
    add('head');head(k,i);yield;
    for(const s of [-1,1]){
      add('shoe'+s);shoes(k);
      add('shin'+s);
      rings(k,[[0,0,0,.034,.038],[0,.106,0,.041,.039,0xf1eadc],
        [0,.19,0,.046,.052,0xeae4db]],7);
      arms(k,add,s,blue);
      yield;
    }
    yield* leaf(k,add);
    silk(k,add);
    yield;
  }
  const {mesh,joints,root}=skinned(T,k,groups,null,'KP Hyesan fan dance',
    new T.Vector3(-19.54,1.22,49.78),17.462);
  function release(){
    mesh.geometry.dispose();mesh.material.dispose();mesh.skeleton.dispose();
  }
  let ready=false;
  try{
    yield* dress(T,mesh,groups,people);
    for(let i=0;i<people.length;i++){
      const p=people[i],q=Object.fromEntries(p.names.map(n=>[n,joints[i+n]]));
      p.body.position.set(p.x,i<5?floor:0,p.z);
      p.body.rotation.y=i<5?(2-i)*.079:i===5?.386:-.421;
      if(i>=5)q.kit.rotation.y=-p.body.rotation.y;
      p.act=i<5?dance(T,q,i):follow(T,q,i===5);
    }
    const a=site.angle*PI/180,c=cos(a),s=sin(a);
    mesh.position.set(site.x,site.y,site.z);mesh.rotation.y=-a;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    mesh.visible=false;
    ready=true;
    return {mesh,people,c,s,root,release};
  }finally{
    if(!ready)release();
  }
}
