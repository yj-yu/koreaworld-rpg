// Shade frames and the cultivated earth survive the winter cut.
import {workshop,plotHeight,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {paint,plain} from './north-insam-paint.js';
import {beds} from './north-insam-beds.js';
import {porch} from './north-insam-porch.js';
import {roof} from './north-insam-shade.js';
import {earth} from './north-insam-soil.js';
import {walks} from './north-insam-footway.js';
import {greens,crowns,foliage} from './north-insam-crop.js';
import {bench} from './north-insam-bench.js';
import {wall} from './north-insam-wall.js';
import {cycle} from './north-insam-cycle.js';
import {trees} from './north-insam-trees.js';
import {yard} from './north-insam-yard.js';
import {visit} from './north-insam-visitors.js';

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,y,z,angle}=site,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  let live=false,gone=false,job,mesh,map,path,actors,steps;
  let winter,leaves,colour,season,day,source,active;
  const bounds=[],surface=footprint(site,42,-67,73,13);
  surface.floor=(u,v)=>{
    if(!live)return;
    const i=(u-x)*c+(v-z)*s,j=(v-z)*c-(u-x)*s;
    const h=path.cross(i,j)??steps(i,j);
    if(h!=null)return h+y;
  };
  function block(u,h,v,w,d,top,r=0){
    const q={x:x+c*u-s*v,y:y+h,z:z+s*u+c*v,angle:angle+r};
    bounds.push(footprint(q,w*.5,-d*.5,d*.5,top));
  }
  function* create(read){
    const k=workshop(T,312,plain);
    path=walks(read);
    yield* path.build(k);
    for(const q of beds()){
      earth(k,read,block,q);
      roof(k,read,q);
      yield;
    }
    steps=yield* porch(k,site,block);
    yield* wall(k,read,block);
    yield* cycle(k,read,block);
    yield* bench(k,read,block);
    yield* yard(k,read,path);
    yield* trees(k,read,block);
    const first=k.count;
    yield* trees(k,read);
    yield* greens(k,read);
    const last=k.count;
    yield* crowns(k,read);
    const g=k.finish();
    winter=g.index.array.indexOf(first);
    leaves=g.index.array.indexOf(last);
    const packed=yield* parkMesh(T,g,first);
    colour=foliage(g,packed.first,g.index.array[leaves]);
    mesh=packed.mesh;
    map=yield* paint(T);
    mesh.material.map=map;
    mesh.material.alphaTest=.4;
    mesh.name='KP Kaesong ginseng';
    mesh.material.shadowSide=T.BackSide;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=-a;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    yield;
    actors=yield* visit(T,scene,site,read,collider);
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=terrain(-36,-48).then(tile=>{
    if(gone||!tile)return;
    const floor=plotHeight(-36,-48,tile);
    job=create((u,v)=>floor(x+u*c-v*s,z+v*c+u*s)-y);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read){
    if(!live)return;
    const now=Date.now(),stamp=Math.floor((now+32400000)/86400000);
    if(stamp!==day||source!==read){
      source=read;day=stamp;
      season=typeof read==='function'?read(now,site.lat,y)?.k:read?.k;
      const g=mesh.geometry;
      colour(season);
      const n=season==='bare'?winter:season==='summer'?g.index.count:leaves;
      if(g.drawRange.count!==n)g.setDrawRange(0,n);
    }
    const w=globalThis.__game?.weather?.mode;
    active=season!=='bare'&&w!=='storm'&&w!=='snow'&&w!=='rain';
    if(!active)actors?.close();
  }
  function frame(ms,pos,hour){
    if(live&&active&&pos)actors?.frame(ms,pos,hour);
  }
  return {ready,surface,watch,frame,dispose(){
    if(gone)return;
    gone=true;job?.return();actors?.dispose();actors=null;
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }
    map?.dispose();job=mesh=map=path=steps=colour=null;
  }};
}
