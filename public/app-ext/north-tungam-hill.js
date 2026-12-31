// Load the hillside only at walking distance. The dry field, hedges
// and baskets all share one opaque, alpha-tested draw.
import {workshop,plotHeight,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {paint,plain} from './north-tungam-paint.js';
import {fields} from './north-tungam-hedge.js';
import {tips} from './north-tungam-tips.js';
import {flowers} from './north-tungam-flowers.js';
import {mulch,flanks,verge} from './north-tungam-edges.js';
import {bench,teaBreak} from './north-tungam-break.js';
import {pickers} from './north-tungam-pick.js';
import {lanes} from './north-tungam-trail.js';

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,y,z,angle}=site,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  let live=false,gone=false,job,mesh,map,path,actors;
  let winter,leaves,season,day,source,active;
  const bounds=[],surface=footprint(site,90,-87,0,31);
  surface.floor=(u,v)=>{
    if(!live)return;
    const h=path.cross((u-x)*c+(v-z)*s,(v-z)*c-(u-x)*s);
    if(h!=null)return h+y;
  };
  function block(u,h,v,w,d,top,r=0){
    const q={x:x+c*u-s*v,y:y+h,z:z+s*u+c*v,angle:angle+r};
    bounds.push(footprint(q,w*.5,-d*.5,d*.5,top));
  }
  function* create(read){
    const k=workshop(T,256,plain);
    path=lanes(read);
    yield* path.make(k);
    yield* fields(k,read,block);
    yield* mulch(k,read);
    bench(k,read,block);
    const first=k.count;
    yield* teaBreak(k,read);
    yield* flanks(k,read);
    yield* verge(k,read);
    yield* tips(k,read);
    const last=k.count;
    yield* flowers(k,read);
    const g=k.finish();
    winter=g.index.array.indexOf(first);
    leaves=g.index.array.indexOf(last);
    const packed=yield* parkMesh(T,g);
    mesh=packed.mesh;
    map=yield* paint(T);
    mesh.material.map=map;
    mesh.material.alphaTest=.4;
    mesh.name='KP Tungam tea';
    mesh.material.shadowSide=T.BackSide;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=-a;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    yield;
    actors=yield* pickers(T,scene,site,read,collider);
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=terrain(-144,-18).then(tile=>{
    if(gone||!tile)return;
    const floor=plotHeight(-144,-18,tile);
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
      const n=season==='bare'?winter:season==='autumn'?g.index.count:leaves;
      if(g.drawRange.count!==n)g.setDrawRange(0,n);
    }
    const w=globalThis.__game?.weather?.mode;
    active=season!=='bare'&&w!=='storm'&&w!=='snow'&&w!=='rain';
    if(!active)actors.close();
  }
  function frame(ms,pos,hour){
    if(live&&active&&pos)actors.frame(ms,pos,hour);
  }
  return {ready,surface,watch,frame,dispose(){
    if(gone)return;
    gone=true;job?.return();actors?.dispose();actors=null;
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }
    map?.dispose();job=mesh=map=path=null;
  }};
}
