import {workshop} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {lattice} from './north-kangbuk-screen.js';
import {pack} from './north-kangbuk-pack.js';

// Group the screens by house. When a tile is unloaded remove its
// panels, even when the adjoining stretch of the street stays visible.
export function* courtyard(T,site,ink){
  const k=workshop(T,96,[506,2,0,0]),groups=[];
  for(let id=0;id<24;id++){
    groups.push(['gate'+id,[0,0,0],k.count]);
    yield* lattice(k,id);
  }
  const centre=new T.Vector3(74,0,-82);
  const {mesh,joints,root}=skinned(T,k,groups,ink,'KP Kangbuk yard',centre,151);
  mesh.position.set(site.x,site.y,site.z);
  mesh.material.alphaHash=false;mesh.material.alphaTest=.46;mesh.material.flatShading=true;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  function dispose(){
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.dispose();mesh.skeleton.dispose();
  }
  let complete=false;
  try{
    yield* pack(T,mesh.geometry);
    complete=true;
  }finally{
    if(!complete)dispose();
  }
  function update(cache){
    for(let i=0;i<24;i++)joints['gate'+i].scale.setScalar(0);
    for(const list of cache){
      if(!list)continue;
      for(const part of list){
        if(!part.kangbuk)continue;
        const [x,y,z,c,s,id]=part.kangbuk;
        const joint=joints['gate'+id];
        joint.scale.setScalar(1);
        joint.position.set(x-site.x,y-site.y,z-site.z);
        joint.rotation.y=-Math.atan2(s,c);
      }
    }
    root.updateMatrixWorld(true);
  }
  return {mesh,update,dispose};
}
