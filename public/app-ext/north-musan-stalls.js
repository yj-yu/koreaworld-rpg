// Goods are added only inside the Musan street display radius. The
// building worker owns the permanent counters and all their contacts.
import {workshop,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {blank,paint} from './north-musan-paint.js';
import {yard,slope} from './north-musan-yard.js';
import {barrow} from './north-musan-barrow.js';
import {stock} from './north-musan-goods.js';
import {vendor} from './north-musan-vendor.js';

export function createScenery({T,scene,sites:[site],collider}){
  const {x,z,y,angle}=site,r=angle*Math.PI/180;
  let mesh,map,merchant,gone=false;
  const c=Math.cos(r),s=Math.sin(r);
  const cart={x:x+5.882*c-31.331*s,z:z+5.882*s+31.331*c,y:y+.037,angle:angle+58};
  const bounds=[footprint(cart,.738,-.828,.868,1.584),footprint(cart,.489,.868,2.121,.9)];
  const surface={x0:x-58,x1:x+58,z0:z-61,z1:z+62,floor(X,Z){
    if(!mesh)return;
    const dx=X-x,dz=Z-z;
    const h=slope(dx*c+dz*s,dz*c-dx*s);
    if(h!=null)return y+h;
  }};
  function* build(){
    const k=workshop(T,224,blank);
    yield* yard(k);
    barrow(k);
    yield* stock(k);
    const g=k.finish();
    yield;
    const packed=yield* parkMesh(T,g);
    map=yield* paint(T);
    mesh=packed.mesh;
    mesh.name='KP Musan stalls';
    mesh.material.map=map;
    mesh.position.set(x,y,z);mesh.rotation.y=-r;
    mesh.receiveShadow=mesh.castShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);collider?.addExtra(bounds);
    merchant=yield* vendor(T,scene,collider,site);
  }
  const job=build();
  let ready;
  if(globalThis.__koopWork)ready=globalThis.__koopWork.run(job);
  else while(!job.next().done){ /* offline */ }
  function watch(season,light,pos,ms){
    merchant?.watch(pos,ms);
  }
  return {ready,watch,surface,dispose(){
    if(gone)return;
    gone=true;
    job.return();merchant?.dispose();merchant=null;
    if(mesh){
      collider?.removeExtra(bounds);scene.remove(mesh);
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }
    map?.dispose();map=mesh=null;
  }};
}
