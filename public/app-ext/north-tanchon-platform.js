// Local platform furniture, street entrance and clock. The ticket
// hall itself travels with the wall worker for tile (340, -641).
import {footprint,workshop} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {blank,print,signsAtHall} from './north-tanchon-paint.js';
import {pave,floor} from './north-tanchon-aprons.js';
import {clock,hands,lighting} from './north-tanchon-clock.js';
import {waiting} from './north-tanchon-passenger.js';
import {garden} from './north-tanchon-yard.js';

export function createScenery({T,scene,sites:[site],collider}){
  const {x,z,y,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const fixtures=[];
  let mesh,map,update,passenger,gone=false;
  const surface={x0:x-52,x1:x+52,z0:z-28,z1:z+35,floor(X,Z){
    if(!mesh)return;
    const dx=X-x,dz=Z-z;
    const h=floor(dx*c+dz*s,dz*c-dx*s);
    if(h!=null)return y+h;
  }};
  function block(u,v,w,d,h,turn=0){
    const b={x:x+u*c-v*s,z:z+u*s+v*c,y:y+.491,angle:angle+turn};
    fixtures.push(footprint(b,w,-d,d,h));
  }
  function* build(){
    const k=workshop(T,256,blank);
    yield* pave(k);
    signsAtHall(k);
    yield* garden(k,block);
    const pivot=k.count;
    hands(k);
    yield;
    const g=k.finish();
    yield;
    const packed=yield* parkMesh(T,g,pivot);
    map=yield* print(T);
    mesh=packed.mesh;
    mesh.name='KP Tanchon platform';
    update=clock(mesh,packed.first);
    const mat=mesh.material;
    mat.map=map;mat.alphaTest=.436;
    mesh.position.set(x,y,z);mesh.rotation.y=-r;
    mesh.receiveShadow=mesh.castShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    lighting(mesh);watch();
    scene.add(mesh);collider?.addExtra(fixtures);
    passenger=yield* waiting(T,scene,collider,site);
  }
  const job=build();
  let ready;
  if(globalThis.__koopWork)ready=globalThis.__koopWork.run(job);
  else while(!job.next().done){ /* offline */ }
  function watch(light,pos,ms){
    if(!mesh)return;
    const hour=globalThis.__game?.clockH?.()??12;
    update(hour);
    passenger?.watch(pos,hour,ms);
    const h=light??hour;
    mesh.material.emissiveIntensity=h<6||h>=18.5?1.437:0;
  }
  return {ready,watch,surface,dispose(){
    if(gone)return;
    gone=true;
    job.return();passenger?.dispose();passenger=null;
    if(mesh){
      collider?.removeExtra(fixtures);
      scene.remove(mesh);globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }
    map?.dispose();map=mesh=update=null;
  }};
}
