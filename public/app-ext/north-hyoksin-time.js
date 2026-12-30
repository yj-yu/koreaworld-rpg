import {wardrobe} from './north-hyoksin-summer.js';
import {standards,stands} from './north-hyoksin-banners.js';
import {workshop,footprint} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {bindActors} from './north-rigid-skin.js';
import {hands,timekeeper} from './north-hyoksin-clock.js';
import {stitch} from './north-hyoksin-flags.js';
import {group} from './north-hyoksin-group.js';
import {sequence} from './north-hyoksin-moves.js';

// The hands always run. Bag, flag and dancer appear together only
// on this apron during a dry morning. The central approach stays open.
export function* shift(T,scene,site,at,collider){
  const k=workshop(T),parts=[];
  const add=(name,parent)=>parts.push([name,[0,0,0],k.count,parent])-1;
  hands(k,add);
  const first=k.count;
  standards(k,at,add);yield;
  const {rows,joins}=yield* group(T,k,add);
  const {mesh,root,joints:j}=skinned(T,k,parts,null,'KP Hyoksin clock',
    new T.Vector3(0,4.139,27.21),15.122);
  const g=mesh.geometry;
  const clock=g.index.array.indexOf(first);
  function release(){
    mesh.skeleton.dispose();g.dispose();mesh.material.dispose();
  }
  let ready=false,dress;
  try{
    stitch(mesh,joins);
    yield* bindActors(T,mesh,first);
    if(g.index.array instanceof Uint32Array&&g.attributes.position.count<65535)
      g.setIndex(new T.BufferAttribute(new Uint16Array(g.index.array),1));
    mesh.material.alphaHash=false;
    dress=yield* wardrobe(T,mesh);
    ready=true;
  }finally{if(!ready)release();}
  const {x,z,y,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  mesh.position.set(x,y,z);mesh.rotation.y=-r;
  mesh.matrixAutoUpdate=false;mesh.updateMatrix();
  const tick=timekeeper(j),boxes=[];
  const poses=rows.map(({i,id,parent,mark})=>{
    const local={};
    for(const joint of mesh.skeleton.bones)
      if(joint.name.startsWith(id))local[joint.name.slice(id.length)]=joint;
    const {u,v}=mark,b=v+.458;
    boxes.push(footprint({x:x+c*u-s*b,z:z+s*u+c*b,y:y+at(u,b)-.17,angle},
      1.032,-.897,.897,2.496));
    return sequence(T,local,parent,at,mark,i);
  });
  for(const [u,v]of stands)
    boxes.push(footprint({x:x+c*u-s*v,z:z+s*u+c*v,y:y+at(u,v)-.114,angle},.26,-.228,.228,2.894));
  const pref=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let open=false,last=-Infinity,frozen=false,prior;
  g.setDrawRange(0,clock);
  tick(12);root.updateMatrixWorld(true);scene.add(mesh);
  function hide(){
    if(open)collider?.removeExtra(boxes);
    g.setDrawRange(0,clock);
    open=false;
  }
  function frame(ms,pos,hour=globalThis.__game?.clockH?.()??12,season){
    const dx=pos.x-x,dz=pos.z-z,u=c*dx+s*dz,v=c*dz-s*dx,d=u*u+(v-28)**2;
    const w=globalThis.__game?.weather?.mode;
    let front=hour>=6.75&&hour<8.75&&d<10920&&season!=='bare'&&
      w!=='storm'&&w!=='rain'&&w!=='snow';
    if(front&&!open){
      front=!rows.some(({mark:m})=>Math.abs(m.u-u)<1.49&&Math.abs(m.v+.458-v)<1.356)&&
        !stands.some(([a,b])=>Math.abs(a-u)<.747&&Math.abs(b-v)<.712);
    }
    const changed=prior!==Math.floor(hour*60);
    if(changed){
      prior=Math.floor(hour*60);tick(prior/60);
    }
    if(!front){
      if(open)hide();
      if(changed)root.updateMatrixWorld(true);
      return;
    }
    dress(season==='summer');
    const hold=!!pref?.matches;
    if(open&&((hold&&frozen)||ms>=last&&ms-last<(d>1681?83:29))){
      if(changed)root.updateMatrixWorld(true);
      return;
    }
    if(!open){
      collider?.addExtra(boxes);
      open=true;g.setDrawRange(0,g.index.count);
    }
    frozen=hold;last=ms;
    for(const pose of poses)pose(hold?1.925:ms*.001);
    root.updateMatrixWorld(true);
  }
  return {frame,dispose(){
    hide();scene.remove(mesh);
    globalThis.__koopRest?.discard?.(g);release();
  }};
}
