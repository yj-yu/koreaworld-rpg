import {farmers} from './north-rice-farmers.js';
import {harvest} from './north-rice-work.js';
import {stackBounds} from './north-rice-stacks.js';
import {plotsAt} from './north-rice-plots.js';
import {field} from './north-rice-crop.js';
import {tread} from './north-rice-tread.js';

export function createScenery({T,scene,sites:[site],collider}){
  const plots=plotsAt(site.west),{x,y,z,angle}=site;
  const work=harvest(plots.at(-1)),hay=stackBounds(site,work);
  const {surface,live}=tread(site,plots);
  let gone=false,rice,crew,stamp,reader,season,active=false;
  function* make(){
    rice=yield* field(T,plots,work);
    crew=yield* farmers(T,site,work);
    const m=rice.mesh;
    m.position.set(x,y,z);
    m.rotation.y=-angle*Math.PI/180;
    m.updateMatrix();m.matrixAutoUpdate=false;
    scene.add(m,crew.mesh);live.on=true;
  }
  const job=make();
  let ready;
  if(globalThis.__koopWork)ready=globalThis.__koopWork.run(job);
  else while(!job.next().done){ /* offline */ }
  function watch(read,hour,pos){
    if(!live.on)return;
    const now=Date.now(),day=Math.floor((now+32400000)/86400000);
    const prev=season;
    if(day!==stamp||reader!==read){
      stamp=day;reader=read;
      season=read?.(now,site.lat,y)?.k??'bare';
    }
    const open=season==='autumn'&&(active||!pos||!hay.some(b=>
      pos.x>b.x0-.451&&pos.x<b.x1+.451&&pos.z>b.z0-.451&&pos.z<b.z1+.451));
    if(open!==active){
      if(open)collider?.addExtra(hay);
      else collider?.removeExtra(hay);
      active=open;
    }else if(prev===season)return;
    rice.dress(season,active);
  }
  function frame(ms,pos,hour){
    if(live.on)crew.frame(ms,pos,hour,season);
  }
  return {surface,ready,watch,frame,dispose(){
    if(gone)return;
    gone=true;job.return();live.on=false;
    if(active)collider?.removeExtra(hay);
    if(crew){
      scene.remove(crew.mesh);
      globalThis.__koopRest?.discard?.(crew.mesh.geometry);
      crew.dispose();
    }
    if(!rice)return;
    scene.remove(rice.mesh);
    globalThis.__koopRest?.discard?.(rice.mesh.geometry);
    rice.dispose();
  }};
}
