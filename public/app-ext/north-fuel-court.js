import {kit} from './north-fuel-tools.js';
import {hedge} from './north-fuel-firs.js';
import {fence} from './north-fuel-fence.js';
import {store} from './north-fuel-store.js';
import {workshop} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {sheet,white,finish} from './north-fuel-ink.js';
import {spans} from './north-fuel-dimensions.js';
import {barriers} from './north-fuel-stops.js';
import {deck,paving} from './north-fuel-apron.js';
import {canopy} from './north-fuel-canopy.js';
import {masts} from './north-fuel-masts.js';
import {dispensers} from './north-fuel-pumps.js';
import {stores} from './north-fuel-drums.js';

// The two stops in Wonsan are 407 m apart. The approach radius and
// the return margin keep only one court in the scene at a time.
export function createScenery({T,scene,sites:[site],collider}){
  const style=spans(site.court),hits=[],block=barriers(site,hits);
  const {surface,active}=deck(site,style);
  let mesh,dead=false;
  function* build(){
    const k=workshop(T,sheet,white);
    yield* paving(k,style);
    yield* canopy(k,style,block);
    yield* masts(k,style,block);
    yield* dispensers(k,style,block);
    yield* stores(k,style,block);
    yield* kit(k,style,block);
    yield* store(k,style,block);
    yield* hedge(k,style,block);
    yield* fence(k,style,block);
    const g=k.finish();
    let data,ink;
    try{
      data=yield* parkMesh(T,g);
      ink=yield* finish(T);
    }finally{
      if(!ink){data?.mesh.material.dispose();g.dispose();}
    }
    mesh=data.mesh;
    mesh.name='KP fuel court';
    mesh.material.map=ink;mesh.material.alphaTest=.411;
    mesh.position.set(site.x,site.y,site.z);
    mesh.rotation.y=-site.angle*Math.PI/180;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);collider?.addExtra(hits);active.live=true;
  }
  const job=build();
  let ready;
  if(globalThis.__koopWork)ready=globalThis.__koopWork.run(job);
  else while(!job.next().done){ /* offline */ }
  return {surface,ready,dispose(){
    if(dead)return;
    dead=true;job.return();active.live=false;
    if(!mesh)return;
    collider?.removeExtra(hits);scene.remove(mesh);
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.map.dispose();
    mesh.material.dispose();mesh=null;
  }};
}
