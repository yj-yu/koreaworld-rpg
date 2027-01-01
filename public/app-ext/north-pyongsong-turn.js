import {loading} from './north-pyongsong-people.js';
import {workshop} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {plot} from './north-pyongsong-ground.js';
import {finish,sheet,white} from './north-pyongsong-paint.js';
import {fleet} from './north-pyongsong-yard.js';

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,y,z,angle}=site,hits=[];
  let job,dead=false,mesh,people,reader,day,foliage;
  let season='summer';
  function* build(tile){
    const k=workshop(T,sheet,white),land=plot(site,tile,hits);
    const split=yield* fleet(k,land);
    const g=k.finish();
    const start=g.index.array.indexOf(split);
    let ink,packed;
    try{
      packed=yield* parkMesh(T,g);
      ink=yield* finish(T);
      people=yield* loading(T,scene,site,land.ground);
    }finally{
      if(!people){g.dispose();packed?.mesh.material.dispose();ink?.dispose();}
    }
    mesh=packed.mesh;mesh.material.map=ink;mesh.material.alphaTest=.362;
    const leaf=g.index.array[start],rgb=g.attributes.color;
    const save=rgb.array.slice(3*leaf);
    foliage=()=>{
      g.setDrawRange(0,season==='bare'?start:g.index.count);
      if(season==='bare')return;
      const fall=season==='autumn',spring=season==='spring';
      for(let i=0;i<save.length;i+=3){
        const j=3*leaf+i;
        rgb.array[j]=Math.min(255,save[i]*(fall?3.23:spring?1.23:1));
        rgb.array[j+1]=save[i+1]*(fall?.835:spring?1.153:1);
        rgb.array[j+2]=save[i+2];
      }
      rgb.needsUpdate=true;
    };
    foliage();
    mesh.name='KP Pyongsong coaches';
    mesh.position.set(x,y,z);mesh.rotation.y=-angle*Math.PI/180;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);collider?.addExtra(hits);
  }
  const ready=terrain(-99,-187).then(tile=>{
    if(dead||!tile)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function frame(ms,pos,hour=globalThis.__game?.clockH?.()??12){
    people?.show(ms,pos,hour);
  }
  function watch(read){
    if(!read)return;
    const now=Date.now(),d=Math.floor((now+32400000)/86400000);
    if(read===reader&&day===d)return;
    day=d;reader=read;
    const next=read(now,site.lat,y).k;
    if(next!==season){season=next;foliage?.();}
  }
  return {ready,frame,watch,dispose(){
    if(dead)return;
    dead=true;job?.return();people?.dispose();people=null;
    if(!mesh)return;
    collider?.removeExtra(hits);
    scene.remove(mesh);globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=null;foliage=null;
  }};
}
