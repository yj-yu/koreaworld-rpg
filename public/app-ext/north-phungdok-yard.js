// Small houses share their joinery. The relief, courts, planting and
// taller blocks live in a second batch. Neither batch needs a frame loop.
import {workshop,plotHeight,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {homes,flats,marks,plaster} from './north-phungdok-plans.js';
import {paint,white} from './north-phungdok-paint.js';
import {finishes,lights} from './north-phungdok-windows.js';
import {house} from './north-phungdok-house.js';
import {storeys} from './north-phungdok-flats.js';
import {landings,flight} from './north-phungdok-stone.js';
import {placards,verge} from './north-phungdok-front.js';
import {orchard,foliage} from './north-phungdok-grove.js';
import {bicycle} from './north-parked-bike.js';
import {fixtures,towels,drying} from './north-phungdok-washing.js';
import {furrows,greens} from './north-phungdok-furrows.js';
import {beds,crops,seasons} from './north-phungdok-beds.js';
import {streets} from './north-phungdok-clay.js';
import {courtyard} from './north-phungdok-walls.js';

export function createScenery({T,scene,terrain,collider,sites:[site]}){
  const {x,y,z,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const bounds=[],hour={value:12};
  function block(u,h,v,w,d,top,a=0){
    const p={x:x+c*u-s*v,y:y+h,z:z+s*u+c*v,angle:angle+a};
    bounds.push(footprint(p,w*.5,-d*.5,d*.5,top));
  }
  let mesh,row,leaves,job,map,live=false,disposed=false;
  const banks=landings(),surface=footprint(site,114,-104,39,8);
  surface.floor=(a,b)=>{
    if(!live)return;
    const h=banks.at(c*(a-x)+s*(b-z),c*(b-z)-s*(a-x));
    if(h!=null)return h+y;
  };
  function* build(tile){
    const land=plotHeight(-96,-200,tile);
    const floor=(u,v)=>land(x+c*u-s*v,z+s*u+c*v)-y;
    const k=workshop(T,256,white),kit=workshop(T,256,white);
    for(const [i,[u,v,t,h]]of homes.entries()){
      k.place(u,h,v,0);
      if(!marks.some(a=>a[0]===i)){
        k.box(0,1.551,0,12.8,3.065,6.36,plaster[t]);
        k.box(0,-.524,0,12.8,1.104,6.36,0x928e84);
        block(u,h-1.16,v,12.8,6.36,5.63);
      }
      for(const j of [-1,1])block(u+j*4.29,h-.96,v+3.65,4.27,.99,4.66);
      for(const a of [-1.976,.296])block(u+a,h,v+4.447,.253,.253,2.65);
      yield* courtyard(k,homes[i],i,floor,banks.add,block);
    }
    for(const p of flats){
      yield* storeys(k,p,block);
      const [u,v,,h]=p;
      k.place(u,h,v,0);
      k.box(0,-.624,5.864,3.06,1.248,1.38,0xab9b8b);
      banks.add(u-1.53,u+1.53,v+5.52,v+6.554,h);
      flight(k,u,v,h,0,6.554,1.302,floor,banks.add,block,2);
    }
    yield* streets(k,floor,banks.add);
    placards(k,homes,flats,block);
    yield* verge(k,homes,block,banks.add,floor);
    yield* beds(k,homes);
    k.place(0,0,0,0);
    bicycle(k,floor,-8.561,-15.676,0x33665b);
    block(-8.561,floor(-8.561,-15.676)-.05,-15.676,1.815,.538,1.21);
    yield;
    yield* fixtures(k);
    const plots=yield* furrows(k,floor,banks.add);
    const buds=yield* orchard(k,floor,block,homes);
    const cut=k.count;
    yield* foliage(k,buds);
    const garden=k.count;
    yield* crops(k,homes);
    yield* greens(k,plots);
    const laundry=k.count;
    yield* towels(k);
    const maize=k.count;
    yield* drying(k);
    const terrainMesh=k.finish();
    const [winter,dry,harvest]=[cut,laundry,maize].map(i=>terrainMesh.index.array.indexOf(i));
    const packed=yield* parkMesh(T,terrainMesh,cut);
    leaves=seasons(packed.mesh,packed.first,packed.first+garden-cut,winter,dry,harvest);
    leaves('summer');
    mesh=packed.mesh;mesh.name='KP Phungdok courts';
    yield* house(kit);
    const unit=(yield* parkMesh(T,kit.finish())).mesh;
    unit.material.dispose();
    const g=unit.geometry;
    finishes(T,g,homes);
    row=new T.InstancedMesh(g,mesh.material,homes.length);
    row.name='KP Phungdok cottages';
    const frame=new T.Matrix4().makeScale(...unit.scale.toArray());
    const chalk=[0xfffcfa,0xfdf9ee,0xfbfaf6,0xf6f8fa];
    for(const [i,[u,v,t,h]]of homes.entries()){
      row.setMatrixAt(i,frame.setPosition(u,h,v));
      row.setColorAt(i,new T.Color(chalk[t]));
    }
    row.computeBoundingSphere();
    map=yield* paint(T);
    mesh.material.map=map;mesh.material.alphaTest=.37;
    lights(mesh.material,hour);
    for(const m of [mesh,row]){
      m.castShadow=m.receiveShadow=true;
      m.position.set(x,y,z);m.rotation.y=-r;
      m.updateMatrix();m.matrixAutoUpdate=false;
      scene.add(m);
    }
    collider?.addExtra(bounds);live=true;
  }
  const ready=terrain(-96,-200).then(tile=>{
    if(disposed)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read,light){
    hour.value=light??globalThis.__game?.clockH?.()??12;
    if(live)leaves(typeof read==='function'?read(Date.now(),site.lat,y)?.k:read?.k,hour.value);
  }
  return {ready,surface,watch,dispose(){
    if(disposed)return;
    disposed=true;job?.return();
    if(live){scene.remove(mesh,row);collider?.removeExtra(bounds);live=false;}
    for(const m of [mesh,row]){
      if(!m)continue;
      globalThis.__koopRest?.discard?.(m.geometry);
      m.geometry.dispose();
    }
    row?.dispose();mesh?.material.dispose();map?.dispose();
    bounds.length=0;row=mesh=job=map=leaves=null;
  }};
}
