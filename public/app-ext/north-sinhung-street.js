// Load the close view only on the few blocks around the restaurant.
// Its raised entrance uses the local tread index for all eight steps.
import {site,bay} from './north-sinhung-form.js';
import {workshop,footprint,plotHeight} from './north-display-kit.js';
import {joinery} from './north-sinhung-joinery.js';
import {paint,white} from './north-sinhung-paint.js';
import {landing,garden} from './north-sinhung-garden.js';

const {x,y,z,angle}=site,rad=angle*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);
const centre=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v,angle});

export function createScenery({T,scene,collider,terrain}){
  let floorAt,mesh,job,gone=false,dry,summer=false,placed=false;
  const bounds=[];
  const surface=footprint({...centre(bay(4.5),0),y},21,47,58.72,0);
  surface.floor=(a,b)=>{
    if(!placed)return;
    const h=floorAt(c*(a-x)+s*(b-z),c*(b-z)-s*(a-x));
    if(h!=null)return y+h;
  };
  function block(u,v,w,r,b,t){
    const q=footprint({...centre(u,v),y:y+b},w,-r,r,t-b);
    bounds.push(q);
    return q;
  }
  function* build(tile){
    const read=plotHeight(48,-261,tile);
    const ground=(u,v)=>{
      const p=centre(u,v);
      return read(p.x,p.z)-y;
    };
    const kit=workshop(T,256,white);
    yield* joinery(kit);
    floorAt=landing(ground);
    const warm=yield* garden(kit,ground,block,floorAt);
    const last=kit.count;
    warm();
    yield;
    const map=yield* paint(T);
    const material=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.31});
    mesh=new T.Mesh(kit.finish(),material);
    mesh.name='KP Sinhung balcony and fountain';
    mesh.position.set(x,y,z);mesh.rotation.y=-rad;mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    mesh.castShadow=mesh.receiveShadow=true;
    dry=mesh.geometry.index.array.indexOf(last);
    mesh.geometry.setDrawRange(0,summer?mesh.geometry.index.count:dry);
    scene.add(mesh);collider?.addExtra(bounds);placed=true;
  }
  const ready=terrain(48,-261).then(tile=>{
    if(gone)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline viewer */ }
  });
  function watch(read,now=Date.now()){
    if(gone)return;
    const full=read?.(now,site.lat,y)?.k==='summer';
    if(full===summer)return;
    summer=full;
    if(mesh)mesh.geometry.setDrawRange(0,full?mesh.geometry.index.count:dry);
  }
  function dispose(){
    if(gone)return;
    gone=true;job?.return();
    if(placed){
      placed=false;
      collider?.removeExtra(bounds);
      scene.remove(mesh);
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    }
    bounds.length=0;mesh=job=null;
  }
  return {ready,watch,surface,dispose};
}
