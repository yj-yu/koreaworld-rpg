// The service lane ends east of the farmyard. Keep the tractor and
// cloth shelter year round. Bring the crop out only after the harvest.
import {border} from './north-kaesong-verge.js';
import {skinned} from './north-pedestrian.js';
import {worker,inspect} from './north-kaesong-worker.js';
import {workshop,footprint,plotHeight} from './north-display-kit.js';
import {grain,plain} from './north-kaesong-kernels.js';
import {stack} from './north-kaesong-mat.js';
import {ears,scatter} from './north-kaesong-ears.js';
import {yard} from './north-kaesong-shade.js';
import {parked} from './north-kaesong-trailer.js';

export function createScenery({T,scene,terrain,sites:[site],collider}){
  const {x,z,angle,y}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000),bounds=[];
  const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
  let task,mesh,crop,mat,map,gone=false,drying=false,level,cut,total;
  const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let day,read,key,verge,flowers=false;
  let pose,working=false,still,last=-Infinity,mid,complete=false;
  function attach(item){
    item.position.set(x,y,z);
    item.rotation.y=-r;
    item.updateMatrix();item.matrixAutoUpdate=false;
    item.receiveShadow=true;
    scene.add(item);
  }
  function* build(ground){
    const k=workshop(T,128,plain);
    function block(u,v,w,d,h){
      const [a,b]=at(u,v);
      bounds.push(footprint({x:a,z:b,y:y+ground(u,v),angle},w,-d,d,h));
    }
    yield* parked(k,ground,block);
    yield* yard(k,ground,block);
    yield;
    map=yield* grain(T);
    const end=k.count;
    yield* border(k,ground);
    const inBloom=k.count;
    level=stack(k,ground);
    const parts=[['yard',[0,0,0],0]],done=k.count;
    const seat=yield* worker(k,parts,ground(-3.519,-6.013));
    yield;
    const rig=skinned(T,k,parts,map,'KP Kaesong tractor and field shelter',new T.Vector3(0,.9,-2),14.8);
    mesh=rig.mesh;mat=mesh.material;
    pose=inspect(T,rig,seat);
    const g=mesh.geometry;
    total=g.index.count;cut=g.index.array.indexOf(end);
    verge=g.index.array.indexOf(inBloom);mid=g.index.array.indexOf(done);
    g.setDrawRange(0,cut);
    attach(mesh);
    collider?.addExtra(bounds);
    yield;
    crop=ears(T,mat);
    yield* scatter(T,crop,(a,b)=>level(a,b)??ground(a,b));
    crop.visible=false;attach(crop);
    complete=true;
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(gone)return;
    const read=plotHeight(tx,tz,tile);
    task=build((u,v)=>read(x+c*u-s*v,z+s*u+c*v)-y);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(task);
    while(!task.next().done){ /* preview and checks */ }
  });
  const surface={x0:x-11,x1:x+11,z0:z-11,z1:z+11,floor(X,Z){
    if(!drying)return;
    const a=X-x,b=Z-z,h=level(a*c+b*s,b*c-a*s);
    return h===undefined?undefined:y+h+.021;
  }};
  function watch(season,hour,pos){
    if(!complete||gone||!season)return;
    const game=globalThis.__game,wx=game?.weather?.mode;
    const now=Date.now(),stamp=Math.floor((now+32400000)/86400000);
    if(day!==stamp||season!==read){
      day=stamp;read=season;
      key=season(now,37.964,16).k;
    }
    const bloom=key==='autumn';
    const on=bloom&&wx!=='snow'&&wx!=='rain'&&wx!=='storm';
    const dist=(x-pos.x)**2+(z-pos.z)**2;
    const near=game?.mobile?.lowSpecActive?24:46;
    crop.visible=on&&dist<(near+(crop.visible?8:0))**2;
    const t=hour??12,person=on&&t>=7.5&&t<17.5&&dist<(near+12+(working?8:0))**2;
    if(on!==drying||person!==working||flowers!==bloom){
      flowers=bloom;drying=on;working=person;
      if(person){pose(0);last=-Infinity;}
      mesh.geometry.setDrawRange(0,person?total:on?mid:bloom?verge:cut);
    }
  }
  function frame(now,pos){
    if(!working||gone)return;
    const freeze=!!quiet?.matches;
    const far=(x-pos.x)**2+(z-pos.z)**2>361;
    if(last!==-Infinity&&still===freeze&&(freeze||now-last<(far?142:39)))return;
    pose(freeze?0:now);
    still=freeze;last=now;
  }
  return {surface,ready,watch,frame,dispose(){
    if(gone)return;
    gone=true;drying=false;task?.return();
    if(mesh)collider?.removeExtra(bounds);
    mesh?.skeleton.dispose();
    for(const item of [mesh,crop])if(item){
      scene.remove(item);
      globalThis.__koopRest?.discard?.(item.geometry);
      item.geometry.dispose();item.dispose?.();
    }
    mat?.dispose();map?.dispose();
    mesh=crop=mat=map=task=level=pose=null;
  }};
}
