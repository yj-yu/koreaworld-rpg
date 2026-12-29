// Local to the two breakwaters at Phungo. The camera and the collision
// queries use world metres, all vertex buffers stay near the pier origin.
import { workshop, footprint } from './north-display-kit.js';
import { floorAt, quay, y } from './north-sinpho-piers.js';
import { workboat } from './north-sinpho-boat.js';
import { lines } from './north-sinpho-lines.js';
import { yard } from './north-sinpho-shore.js';
import { bench, sorters } from './north-sinpho-workers.js';
import { paint, white } from './north-sinpho-paint.js';

export function createScenery({T,scene,collider,sites:[site]}){
  const {x,z,angle}=site;
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const at=(u,v,base,turn=0)=>({x:x+c*u-s*v,z:z+s*u+c*v,y:base,angle:angle+turn});
  const bounds=[],boats=[],crew=[];
  let closed,working=false;
  const surface=footprint(at(17,0,y),86,-52,199,0);
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const pose=new T.Object3D(),centre=at(24,79,0);
  let dock,fleet,gone=false,rest=false,previous=-Infinity;
  surface.floor=(u,v)=>{
    if(!dock)return;
    return floorAt((u-x)*c+(v-z)*s,(v-z)*c-(u-x)*s);
  };
  function block(u,v,w,d,base,h,turn){
    bounds.push(footprint(at(u,v,base,turn),w/2,-d/2,d/2,h));
  }

  // A boat riding its lines can heave a little, with very little surge.
  // The far view and reduced motion keep the same waterline, at rest.
  function watch(pos,ms=performance.now(),hour){
    if(!fleet)return;
    const game=globalThis.__game,h=hour??game?.clockH?.()??12;
    const weather=game?.weather?.mode;
    const open=h>=8&&h<17&&weather!=='storm'&&weather!=='rain'&&weather!=='snow';
    if(working!==open){
      working=open;
      dock.geometry.setDrawRange(0,open?dock.geometry.index.count:closed);
      if(open)collider?.addExtra(crew);
      else collider?.removeExtra(crew);
    }
    const calm=!!(still?.matches||pos&&(pos.x-centre.x)**2+(pos.z-centre.z)**2>139**2);
    if(calm===rest&&(calm||ms-previous<42))return;
    previous=ms;rest=calm;
    for(let i=0;i<boats.length;i++){
      const p=boats[i],t=ms*.0014+p.phase;
      const h=calm?0:.039*Math.sin(t)+.012*Math.cos(t*2.3);
      pose.position.set(p.x,h,p.z);
      pose.rotation.set(calm?0:.019*Math.cos(t*1.3),-p.a,calm?0:.008*Math.sin(t*.82),'YXZ');
      pose.updateMatrix();fleet.setMatrixAt(i,pose.matrix);
    }
    fleet.instanceMatrix.needsUpdate=true;
  }

  function* build(){
    const k=workshop(T,128,white),hull=workshop(T,128,white);
    yield* quay(k,block);
    yield* yard(k,block);
    yield* lines(k,boats);
    bench(k,block);workboat(hull);yield;
    const end=k.count;
    yield* sorters(k);
    for(const v of [89.039,90.535])crew.push(footprint(at(5.19,v,y),.269,-.26,.26,1.68));
    const map=yield* paint(T);
    const material=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
    dock=new T.Mesh(k.finish(),material);
    closed=dock.geometry.index.array.indexOf(end);
    dock.geometry.setDrawRange(0,closed);
    dock.position.set(x,0,z);dock.rotation.y=-a;
    dock.name='KP Sinpho breakwaters';
    fleet=new T.InstancedMesh(hull.finish(),material,boats.length);
    fleet.name='KP Sinpho workboats';
    fleet.instanceMatrix.setUsage(T.DynamicDrawUsage);
    for(let i=0;i<boats.length;i++){
      const tint=[0xfbf3ea,0xedede8,0xf1f5ff,0xffffff,0xffeadb][i%5];
      fleet.setColorAt(i,new T.Color(tint));
    }
    watch();
    fleet.computeBoundingSphere();fleet.boundingSphere.radius+=.19;
    for(const m of [dock,fleet]){
      m.receiveShadow=m.castShadow=true;
      m.updateMatrix();m.matrixAutoUpdate=false;
    }
    dock.add(fleet);scene.add(dock);
    collider?.addExtra(bounds);
  }
  const job=build();
  const ready=Promise.resolve().then(()=>{
    if(gone)return;
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline viewer */ }
  });
  return {surface,ready,watch,dispose(){
    if(gone)return;
    gone=true;job.return();
    if(dock){
      if(working)collider?.removeExtra(crew);
      collider?.removeExtra(bounds);
      scene.remove(dock);dock.remove(fleet);
      for(const m of [dock,fleet]){
        globalThis.__koopRest?.discard?.(m.geometry);
        m.geometry.dispose();
      }
      fleet.dispose();dock.material.map.dispose();dock.material.dispose();
    }
    dock=fleet=null;bounds.length=boats.length=crew.length=0;
  }};
}
