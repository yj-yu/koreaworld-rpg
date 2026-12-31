import {company} from './north-hyesan-fans-company.js';
import {terrace,pave} from './north-hyesan-fans-paving.js';
import {workshop} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';

const {min,max,hypot}=Math;
const shelter=new Set(['rain','snow','storm']);
export function createScenery({T,scene,sites:[site]}){
  let tiles,live=false,dead=false,companyView,play=false;
  const surface=terrace(site);
  const height=surface.floor;
  surface.floor=(x,z)=>live?height(x,z):undefined;
  const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  function* build(){
    const k=workshop(T);
    yield* pave(k);
    tiles=(yield* parkMesh(T,k.finish())).mesh;
    tiles.geometry.deleteAttribute('uv');
    tiles.name='KP Hyesan theatre paving';
    tiles.position.set(site.x,site.y,site.z);
    tiles.rotation.y=-site.angle*Math.PI/180;
    tiles.receiveShadow=true;
    tiles.updateMatrix();tiles.matrixAutoUpdate=false;
    companyView=yield* company(T,site);
    scene.add(tiles);
    scene.add(companyView.mesh);live=true;
  }
  const job=build();
  const ready=Promise.resolve().then(()=>{
    if(dead)return;
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read,light){
    if(!live)return;
    const key=(typeof read==='function'?read(Date.now(),site.lat,site.y):read)?.k;
    const weather=globalThis.__game?.weather?.mode;
    const hour=globalThis.__game?.clockH?.()??light??12;
    play=hour>=8&&hour<18&&key!=='bare'&&!shelter.has(weather);
    if(!play)companyView.mesh.visible=false;
  }
  let last=-Infinity,frozen;
  function frame(ms,pos){
    if(!live||!play)return;
    const {mesh,people,c,s,root}=companyView;
    if(!pos){mesh.visible=false;return;}
    const u=c*(pos.x-site.x)+s*(pos.z-site.z),v=c*(pos.z-site.z)-s*(pos.x-site.x);
    const dist=hypot(u+19.54,v-49.78);
    if(dist>86){mesh.visible=false;return;}
    const fixed=!!motion?.matches;
    const move=!mesh.visible||fixed!==frozen||!fixed&&(
      ms<last||ms-last>=(dist<24?14:dist<54?32:67));
    mesh.visible=true;
    const far=min(1,(86-dist)/16);
    for(const p of people){
      p.fade(max(0,min(far,(hypot(u-p.x,v-p.z)-.727)/.867)));
      if(move)p.act(fixed?2.503:ms*.001,fixed);
    }
    if(move){last=ms;frozen=fixed;root.updateMatrixWorld(true);}
  }
  return {ready,watch,frame,surface,dispose(){
    if(dead)return;
    dead=true;job.return();
    if(live){
      const {mesh,release}=companyView;
      scene.remove(mesh);globalThis.__koopRest?.discard?.(mesh.geometry);
      release();live=false;
    }
    if(tiles){
      scene.remove(tiles);globalThis.__koopRest?.discard?.(tiles.geometry);
      tiles.geometry.dispose();tiles.material.dispose();tiles=null;
    }
    companyView=null;
  }};
}
