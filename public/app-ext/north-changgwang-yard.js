import {workshop,plotHeight,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {paint,blank} from './north-changgwang-art.js';
import {balconies} from './north-changgwang-balconies.js';
import {shopfronts} from './north-changgwang-shops.js';
import {promenade} from './north-changgwang-paving.js';
import {trees,colours} from './north-changgwang-trees.js';
import {curb} from './north-changgwang-curb.js';
import {stall} from './north-changgwang-stall.js';
import {service} from './north-changgwang-service.js';
import {spill} from './north-changgwang-spill.js';
import {hall} from './north-changgwang-hall.js';

export function createScenery({T,scene,terrain,collider,sites:[site]}){
  const {x,y,z,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const bounds=[];
  const point=(u,h,v,a=0)=>({x:x+c*u-s*v,y:y+h,z:z+s*u+c*v,angle:angle+a});
  const block=(u,h,v,w,d,top,a)=>bounds.push(footprint(point(u,h,v,a),w*.5,-d*.5,d*.5,top));
  const surface=footprint(site,144,-16,10.63,4);
  let leaves,currentFloor;
  surface.floor=(a,b)=>{
    if(!live)return;
    const h=currentFloor(c*(a-x)+s*(b-z),c*(b-z)-s*(a-x));
    if(h!=null)return h+y;
  };
  let people,job,mesh,glow,map,live=false,disposed=false;
  function* build(tile){
    const land=plotHeight(-110,-161,tile);
    const read=(u,v)=>land(x+c*u-s*v,z+s*u+c*v)-y;
    const k=workshop(T,128,blank),lit=workshop(T,128,blank);
    currentFloor=yield* promenade(k,read);
    const floor=(u,v)=>currentFloor(u,v)??read(u,v);
    yield* balconies(k);
    yield* shopfronts(k,floor);
    yield* hall(k,lit,block);
    spill(lit,floor);
    yield* stall(k,floor,block);
    yield* curb(k,lit,floor,block);
    const cut=yield* trees(k,floor,block);
    const g=k.finish(),bare=g.index.array.indexOf(cut);
    const packed=yield* parkMesh(T,g,cut);
    mesh=packed.mesh;leaves=colours(mesh,packed.first,bare);
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.name='KP Changgwang restaurants';
    glow=(yield* parkMesh(T,lit.finish())).mesh;
    glow.material.dispose();
    glow.material=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,
      transparent:true,forceSinglePass:true,depthWrite:false});
    glow.name='KP Changgwang tubes';
    glow.visible=false;
    people=yield* service(T,floor,point,collider);
    map=yield* paint(T);
    for(const m of [mesh,glow,people.mesh]){
      m.material.map=map;m.material.alphaTest=m===glow ? .013 : .42;
      m.position.set(x,y,z);m.rotation.y=-r;
      m.updateMatrix();m.matrixAutoUpdate=false;
      scene.add(m);
    }
    collider?.addExtra(bounds);live=true;
  }
  const ready=terrain(-110,-161).then(tile=>{
    if(disposed)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read,light,pos){
    if(!live)return;
    const season=typeof read==='function'?read(Date.now(),site.lat,y)?.k:read?.k;
    leaves(season);
    const hour=light??globalThis.__game?.clockH?.()??12;
    const weather=globalThis.__game?.weather?.mode;
    const dry=weather!=='rain'&&weather!=='snow'&&weather!=='storm';
    const here=!pos||(pos.x-x)**2+(pos.z-z)**2<79**2;
    people.show(here&&dry&&hour>=8&&hour<18,season==='winter'||season==='bare');
    glow.visible=(hour>=18||hour<6)&&(!pos||(pos.x-x)**2+(pos.z-z)**2<175**2);
  }
  return {ready,surface,watch,dispose(){
    if(disposed)return;
    disposed=true;job?.return();
    if(live){people.show(false);scene.remove(mesh,glow,people.mesh);collider?.removeExtra(bounds);live=false;}
    for(const m of [mesh,glow,people?.mesh]){
      if(!m)continue;
      globalThis.__koopRest?.discard?.(m.geometry);
      m.geometry.dispose();m.material.dispose();
    }
    map?.dispose();bounds.length=0;mesh=glow=map=job=currentFloor=leaves=people=null;
  }};
}
