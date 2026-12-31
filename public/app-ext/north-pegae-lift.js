import {workshop} from './north-display-kit.js';
import {cablePosition} from './north-lift-path.js';
import {chair} from './north-pegae-chair.js';
import {skier} from './north-pegae-coats.js';
import {way} from './north-pegae-route.js';

export function seats(T,path){
  const k=workshop(T);
  chair(k);
  const marks=[k.count];
  for(let j=0;j<2;j++){
    skier(k,j);
    marks.push(k.count);
  }
  const g=k.finish(),p=g.attributes.position;
  g.deleteAttribute('uv');
  // The return line is empty. Fold each unoccupied figure to a point
  // under the cushion with one relative position target per seat.
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[0,1].map(i=>{
    const off=new Float32Array(p.count*3);
    for(let j=marks[i];j<marks[i+1];j++){
      off[j*3]=-p.getX(j);off[j*3+1]=-2.46-p.getY(j);off[j*3+2]=-p.getZ(j);
    }
    return new T.BufferAttribute(off,3);
  });
  const n=way.count,frame=new T.Matrix4(),pose={morphTargetInfluences:[1,1]};
  const mesh=new T.InstancedMesh(g,new T.MeshLambertMaterial({vertexColors:true}),n);
  let bare=0;
  while(g.index.array[bare]<marks[0])bare++;
  mesh.name='KP Pegaebong double chairs';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.boundingSphere=new T.Sphere(new T.Vector3(-400,101,0),429);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const step=path.period/n,grip={},occupied=new Int8Array(n).fill(-1);
  let epoch=3.113,last=-1,moving=false,hadPeople;
  function ride(ms,open){
    const run=open&&!reduced?.matches;
    if(run===moving&&open===hadPeople&&(!run||ms>=last&&ms-last<1000/30))return;
    if(run&&moving&&last>=0)epoch+=Math.max(0,Math.min(.25,(ms-last)*.001));
    if(open!==hadPeople)g.setDrawRange(0,open?g.index.count:bare);
    moving=run;last=ms;hadPeople=open;
    let change=false;
    for(let i=0;i<n;i++){
      const q=cablePosition(path,epoch+i*step,grip);
      frame.makeRotationY(q.yaw).setPosition(q.x,q.y,q.z);
      mesh.setMatrixAt(i,frame);
      // Skiers ride uphill. Board and leave inside the covered ends.
      const uphill=Math.sin(q.yaw)<0&&q.x<-2.1&&q.x>-799.5;
      const mask=open&&uphill?(i%7===3?0:i%4===1?1:i%3===2?2:3):0;
      if(mask===occupied[i])continue;
      occupied[i]=mask;
      pose.morphTargetInfluences[0]=+!(mask&1);
      pose.morphTargetInfluences[1]=+!(mask&2);
      mesh.setMorphAt(i,pose);
      change=true;
    }
    mesh.instanceMatrix.needsUpdate=true;
    if(change)mesh.morphTexture.needsUpdate=true;
  }
  ride(0,false);
  return {mesh,ride};
}
