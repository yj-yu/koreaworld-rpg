import {footprint,plotHeight,workshop} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {white,paint,stride} from './north-songgok-palette.js';
import {cluster} from './north-songgok-trees.js';
import {visit} from './north-songgok-crew.js';
import {apron} from './north-songgok-distance.js';
import {packing,filled} from './north-songgok-cases.js';
import {carrier} from './north-songgok-lorry.js';
import {grove} from './north-songgok-grove.js';

// The four crowns share one sheet and use the same branch positions.
// Shift just the tree UVs at a season change. The final range contains
// the fruit that can be seen up close at harvest.
function seasons(g,cut){
  const uv=g.attributes.uv,step=Math.round(stride*65535/512);
  let stage=0;
  g.setDrawRange(0,cut);
  return next=>{
    if(next===stage)return;
    const add=(next-stage)*step;
    for(let i=0;i<uv.array.length;i+=2){
      if(uv.array[i]<4*step)uv.array[i]+=add;
    }
    stage=next;uv.needsUpdate=true;
    g.setDrawRange(0,next===2?g.index.count:cut);
  };
}
export function createScenery({T,scene,sites:[site],collider,terrain}){
  const {x,z,y,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const bounds=[];
  let mesh,map,job,dead=false,live=false,change,source,day,actors,ripe=false,active=false;
  function block(u,h,v,w,d,top,a=0){
    const p={x:x+u*c-v*s,z:z+v*c+u*s,y:y+h,angle:angle+a};
    bounds.push(footprint(p,w*.5,-d*.5,d*.5,top));
  }
  function* build(data){
    const floor=plotHeight(-178,-95,data);
    const land=(u,v)=>floor(x+u*c-v*s,z+u*s+v*c)-y;
    const k=workshop(T,128,white),fruit=[];
    yield* grove(k,land,block,fruit);
    yield* apron(k,land,block);
    const cargo=[];
    yield* packing(k,land,block,cargo);
    const truck=yield* carrier(k,land,block);
    const end=k.count;
    yield* truck;
    yield* filled(k,cargo);
    for(let i=0;i<fruit.length;i++){
      cluster(k,fruit[i]);if(i%6===0)yield;
    }
    const g=k.finish(),cut=g.index.array.indexOf(end);
    mesh=(yield* parkMesh(T,g)).mesh;
    change=seasons(mesh.geometry,cut);
    map=yield* paint(T);
    mesh.material.map=map;mesh.material.alphaTest=.434;
    mesh.material.shadowSide=T.DoubleSide;
    mesh.name='KP Songgok orchard';
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=-r;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    yield;
    actors=yield* visit(T,scene,site,land,collider);
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=terrain(-178,-95).then(data=>{
    if(dead)return;
    job=build(data);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read){
    if(!live||!read)return;
    const now=Date.now(),stamp=Math.floor((now+32400000)/86400000);
    if(read!==source||day!==stamp){
      source=read;day=stamp;
      const {k,a}=typeof read==='function'?read(now,site.lat,y):read;
      const month=new Date(now+32400000).getUTCMonth();
      ripe=(k==='autumn'&&!(a>.56))||(k==='summer'&&month>=8&&month<=9);
      change(k==='bare'?3:ripe?2:k==='spring'?1:0);
    }
    const weather=globalThis.__game?.weather?.mode;
    active=ripe&&weather!=='snow'&&weather!=='storm'&&weather!=='rain';
    if(!active)actors.close();
  }
  function frame(ms,pos,hour){
    if(live&&active&&pos)actors.frame(ms,pos,hour);
  }
  return {ready,watch,frame,dispose(){
    if(dead)return;
    dead=true;job?.return();actors?.dispose();actors=null;
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }
    map?.dispose();mesh=job=map=source=change=null;bounds.length=0;
  }};
}
