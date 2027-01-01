import {workshop,plotHeight,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {willows,colours} from './north-jongju-trees.js';
import {blank,paint,plate} from './north-jongju-stone.js';
import {stairs,forecourt} from './north-jongju-floor.js';
import {badminton} from './north-jongju-net.js';
import {seats} from './north-jongju-seats.js';
import {evergreens} from './north-jongju-planters.js';
import {drains} from './north-jongju-drains.js';
import {line} from './north-jongju-lines.js';
import {match} from './north-jongju-match.js';

export function createScenery({T,scene,terrain,collider,sites:[site]}){
  const {x,y,z,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const bounds=[];
  const point=(u,h,v,a=0)=>({x:x+c*u-s*v,y:y+h,z:z+s*u+c*v,angle:angle+a});
  const block=(u,h,v,w,d,top,a)=>bounds.push(footprint(point(u,h,v,a),w*.5,-d*.5,d*.5,top));
  const surface=footprint(site,37,35,61,4);
  let game,play,foliage,floor,job,mesh,map,live=false,disposed=false;
  surface.floor=(a,b)=>{
    if(!live)return;
    const h=floor(c*(a-x)+s*(b-z),c*(b-z)-s*(a-x));
    if(h!=null)return y+h;
  };
  function* build(tile){
    const land=plotHeight(-157,-236,tile);
    const read=(u,v)=>land(x+c*u-s*v,z+s*u+c*v)-y;
    const k=workshop(T,64,blank);
    const level=yield* forecourt(k,read);
    const step=stairs(k,block);
    const mat=yield* badminton(k,block);
    floor=(u,v)=>step(u,v)??mat(u,v)??level(u,v);
    k.box(0,5.301,38.852,4.03,.968,.241,0x414033);
    k.front(0,5.301,39.016,3.944,.901,0xffffff,plate);
    yield* seats(k,floor,block);
    yield* line(k,floor,block);
    yield* drains(k,floor);
    yield* evergreens(k,floor,block);
    const cut=yield* willows(k,level,block);
    const g=k.finish(),bare=g.index.array.indexOf(cut);
    const packed=yield* parkMesh(T,g,cut);mesh=packed.mesh;
    foliage=colours(mesh,packed.first,bare);
    map=yield* paint(T);mesh.material.map=map;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=-r;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    mesh.name='KP Jongju gym courtyard';
    game=yield* match(T,scene,site,collider);
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=terrain(-157,-236).then(tile=>{
    if(disposed)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read){
    if(!live)return;
    const phase=typeof read==='function'?read(Date.now(),site.lat,y)?.k:read?.k;
    const mode=globalThis.__game?.weather?.mode;
    play=phase!=='winter'&&phase!=='bare'&&mode!=='rain'&&mode!=='storm'&&mode!=='snow';
    if(!play)game.hide();
    foliage(phase);
  }
  function frame(ms,pos,hour){
    if(live&&play)game.frame(ms,pos,hour);
  }
  return {ready,surface,watch,frame,dispose(){
    if(disposed)return;
    disposed=true;job?.return();game?.dispose();game=null;
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }
    map?.dispose();bounds.length=0;foliage=mesh=map=job=floor=null;
  }};
}
