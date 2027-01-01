import {workshop} from './north-display-kit.js';
import {worker} from './north-foreshore-pose.js';
import {basin,creel} from './north-foreshore-tools.js';
import {sand} from './north-foreshore-stones.js';

export function pair(T){
  const k=workshop(T),bones=[],spans=[];
  function part(root,fn){
    const joint=new T.Object3D();
    if(root)root.add(joint);
    bones.push(joint);fn();
    spans.push(k.count);
    return joint;
  }
  const left=worker(T,k,part,true),right=worker(T,k,part,false);
  const fish=part(null,()=>basin(k)),box=part(null,()=>creel(k));
  const g=k.finish(),n=k.count;
  g.deleteAttribute('uv');
  const ids=new Uint8Array(n*4),weights=new Uint8Array(n*4);
  let step=0;
  for(let i=0;i<spans.length;i++){
    while(step<spans[i]){
      ids[4*step]=i;
      weights[4*step++]=255;
    }
  }
  g.setAttribute('skinIndex',new T.BufferAttribute(ids,4));
  g.setAttribute('skinWeight',new T.BufferAttribute(weights,4,true));
  const mesh=new T.SkinnedMesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  mesh.name='KP Jangdok workers';
  mesh.castShadow=mesh.receiveShadow=true;
  mesh.bindMode='detached';
  mesh.bind(new T.Skeleton(bones));
  mesh.boundingSphere=new T.Sphere(new T.Vector3(2,1,-.5),4.7);
  left.place();right.place();
  fish.position.set(.662,sand(-3.409),-3.409);fish.rotation.x=.141;
  box.position.set(2.975,.478,1.187);
  fish.updateMatrixWorld(true);box.updateMatrixWorld(true);
  function pose(t){
    left.pose(t);right.pose(t+.618);
    left.origin.updateMatrixWorld(true);right.origin.updateMatrixWorld(true);
  }
  return {mesh,pose,dispose(){
    mesh.removeFromParent();mesh.skeleton.dispose();
    g.dispose();mesh.material.dispose();
  }};
}
