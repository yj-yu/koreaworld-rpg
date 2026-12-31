import {workshop,plotHeight,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {blank,paint} from './north-songo-cloth.js';
import {crew} from './north-songo-crew.js';
import {apron,level,stain} from './north-songo-apron.js';
import {willows,seasons} from './north-songo-trees.js';
import {wagon,load} from './north-songo-wagon.js';
import {stooks} from './north-songo-stooks.js';
import {beds} from './north-songo-drying.js';
import {tracks} from './north-songo-tracks.js';
import {stack} from './north-songo-bags.js';
import {mast,measure} from './north-songo-grain.js';

export function createScenery({T,scene,terrain,collider,sites:[site]}){
  const {x,y,z,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const bounds=[],seasonal=[];
  let solid=false;
  let actors,work,update,floor,job,mesh,map,live=false,disposed=false;
  const point=(u,h,v,a=0)=>({x:x+c*u-s*v,y:y+h,z:z+s*u+c*v,angle:angle+a});
  const add=set=>(u,h,v,w,d,top,a)=>set.push(footprint(point(u,h,v,a),w/2,-d/2,d/2,top));
  const block=add(bounds);
  const surface=footprint(site,50,-41,45,5);
  surface.floor=(a,b)=>{
    if(!live)return;
    const h=floor(c*(a-x)+s*(b-z),c*(b-z)-s*(a-x));
    if(h!=null)return y+h;
  };
  function* build(tile,north){
    const south=plotHeight(-129,-88,tile),back=plotHeight(-129,-89,north);
    const land=(u,v)=>{
      const a=x+c*u-s*v,b=z+s*u+c*v;
      return (b< -88000?back:south)(a,b)-y;
    };
    const k=workshop(T,64,blank);
    floor=yield* apron(k,land);
    const edge=k.count;
    yield* tracks(k,floor);
    yield* stack(k,block,-4.791,level,-6.901,7,2,4,3341);
    yield* stack(k,block,-9.751,level,-3.554,2,3,2,3411);
    yield* measure(k,-4.817,level,-4.192,block);
    mast(k,-.462,floor(-.462,-15.415),-15.415,block);
    yield* wagon(k,floor,block);
    const leaves=yield* willows(k,floor,block);
    const grain=k.count;
    yield* load(k,floor);
    yield* beds(k,floor);
    yield* stooks(k,floor,add(seasonal));
    const geometry=k.finish();
    yield* stain(geometry,edge);
    const bare=geometry.index.array.indexOf(leaves),cut=geometry.index.array.indexOf(grain);
    mesh=(yield* parkMesh(T,geometry)).mesh;
    update=seasons(mesh,bare,cut);
    map=yield* paint(T);
    mesh.material.map=map;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=-r;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    mesh.name='KP Songo yard';
    actors=yield* crew(T,scene,site,floor,collider);
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=Promise.all([terrain(-129,-88),terrain(-129,-89)]).then(tiles=>{
    if(disposed)return;
    job=build(...tiles);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function clear(){
    if(solid)collider?.removeExtra(seasonal);
    solid=false;
  }
  function watch(read){
    if(!live)return;
    const phase=typeof read==='function'?read(Date.now(),site.lat,y)?.k:read?.k;
    const mode=globalThis.__game?.weather?.mode;
    const fine=mode!=='rain'&&mode!=='storm'&&mode!=='snow';
    work=(phase==='summer'||phase==='autumn')&&fine;
    if(!work){actors.hide();clear();}
    update(phase,work);
  }
  function frame(ms,pos,hour){
    if(!live||!work)return;
    if(!solid&&!seasonal.some(p=>pos.x>p.x0-.41&&pos.x<p.x1+.41&&
        pos.z>p.z0-.41&&pos.z<p.z1+.41)){
      collider?.addExtra(seasonal);solid=true;
    }
    actors.frame(ms,pos,hour);
  }
  return {ready,surface,watch,frame,dispose(){
    if(disposed)return;
    disposed=true;job?.return();actors?.dispose();actors=null;
    if(live){clear();scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }
    map?.dispose();bounds.length=seasonal.length=0;mesh=update=map=job=floor=null;
  }};
}
