import {workshop} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {paint} from './north-kangbuk-ink.js';
import {sheets} from './north-kangbuk-sheet.js';
import {courtyard} from './north-kangbuk-yard.js';
import {frames} from './north-kangbuk-casement.js';
import {plaster} from './north-kangbuk-plaster.js';

// The worker owns each house. Only place trim on fitted roofs still in
// the near collision set. A survey revision or a tile eviction drops it.
const keys=['-102,-111','-101,-112','-101,-111'];
export function createScenery({T,scene,sites:[site],collider}){
  const tiles=collider?.byChunk;
  let dead=false,mesh,size,yard;
  const cache=[],matrix=new T.Matrix4();
  function refresh(){
    if(!mesh||dead||!tiles)return;
    let changed=false;
    for(let i=0;i<keys.length;i++){
      const row=tiles.get(keys[i]);
      if(cache[i]===row)continue;
      cache[i]=row;changed=true;
    }
    if(!changed)return;
    const {x:a,y:b,z:d}=size;
    let n=0;
    for(const list of cache){
      if(!list)continue;
      for(const part of list){
        if(!part.kangbuk||n===24)continue;
        const [x,y,z,c,s]=part.kangbuk;
        matrix.set(c*a,0,-s*d,x-site.x,0,b,0,y-site.y,
          s*a,0,c*d,z-site.z,0,0,0,1);
        mesh.setMatrixAt(n++,matrix);
      }
    }
    mesh.count=n;
    mesh.visible=n!==0;
    mesh.instanceMatrix.needsUpdate=true;
    if(n)mesh.computeBoundingSphere();
    yard.update(cache);yard.mesh.visible=mesh.visible;
  }
  function* build(){
    const k=workshop(T,96,[506,2,0,0]);
    yield* sheets(k);yield* frames(k);yield* plaster(k);
    yield;
    const geometry=k.finish();
    let core,ink;
    try{
      core=(yield* parkMesh(T,geometry)).mesh;
      size=core.scale;
      ink=yield* paint(T);
      core.material.map=ink;core.material.alphaTest=.46;
      yard=yield* courtyard(T,site,ink);
      mesh=new T.InstancedMesh(geometry,core.material,24);
    }finally{
      if(!mesh){yard?.dispose();geometry.dispose();ink?.dispose();core?.material.dispose();}
    }
    mesh.name='KP Kangbuk trim';
    mesh.position.set(site.x,site.y,site.z);
    mesh.visible=false;mesh.count=0;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    yard.mesh.visible=false;
    refresh();scene.add(mesh);scene.add(yard.mesh);
  }
  const job=build();
  const ready=Promise.resolve().then(()=>{
    if(dead)return;
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  return {ready,frame:refresh,dispose(){
    if(dead)return;
    dead=true;job.return();cache.length=0;
    if(!mesh)return;
    scene.remove(yard.mesh);yard.dispose();yard=null;
    scene.remove(mesh);globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.dispose();mesh.geometry.dispose();mesh.material.map.dispose();
    mesh.material.dispose();mesh=null;
  }};
}
