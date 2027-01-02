// A possible household workshop behind the existing Musu facade. Its
// dimensions and arrangement are estimates, see NORTH_PHOTOS.md#sinuiju-fuel.
import {workshop,footprint} from './north-display-kit.js';
import {white,fibres} from './north-musu-grain.js';
import {briquettes} from './north-musu-coal.js';
import {skids,rack} from './north-musu-rack.js';
import {apron,cover} from './north-musu-apron.js';
import {rear} from './north-musu-rear.js';
import {tools} from './north-musu-press.js';

export function createScenery({T,scene,sites:[site],collider}){
  const angle=site.angle+180,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const x=site.x-15.1*c-12.88*s,z=site.z-15.1*s+12.88*c,y=site.y;
  const solid=[];
  let gone=false,shed,map,batch,open,autumn=false,cold=false,read,today;
  const world=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
  function block(u,v,w,d,h){
    const [a,b]=world(u,v);
    const bound=footprint({x:a,z:b,y,angle},w,-d,d,h);
    solid.push(bound);
    return bound;
  }
  function* build(){
    const k=workshop(T,64,white);
    map=yield* fibres(T);
    yield* apron(k);
    yield* rear(k,block);
    yield* skids(k,block);
    yield* rack(k,block);
    const canopy=block(2.7675,1.1305,2.0305,1.0575,2.661);
    canopy.low=y+2.016;
    canopy.walkableRoof=true;
    canopy.ridge=[...world(.737,.073),...world(4.798,.073),.41454,2.115,0];
    yield* tools(k,block);
    const last=k.count;
    yield* cover(k);
    const body=k.finish();
    open=body.index.array.indexOf(last);body.setDrawRange(0,open);
    const material=new T.MeshLambertMaterial({map,vertexColors:true});
    shed=new T.Mesh(body,material);
    shed.name='KP Musu fuel yard';
    shed.position.set(x,y,z);shed.rotation.y=-r;
    shed.updateMatrix();shed.matrixAutoUpdate=false;
    shed.receiveShadow=true;
    batch=briquettes(T,material);
    batch.mesh.receiveShadow=true;
    shed.add(batch.mesh);
    batch.mesh.count=0;
    collider?.addExtra(solid);
    scene.add(shed);
  }
  const job=build();
  const ready=(async()=>{
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* static previews */ }
  })();
  function watch(season,hour,pos){
    if(!batch||gone||!season)return;
    const now=Date.now(),day=Math.floor((now+32400000)/86400000);
    if(day!==today||season!==read){
      today=day;read=season;
      const key=season(now,40.098,y).k;
      autumn=key==='autumn';cold=autumn||key==='bare'||key==='winter';
    }
    const g=globalThis.__game,mode=g?.weather?.mode,h=hour??g?.clockH?.()??12;
    const dry=autumn&&h>=8&&h<17&&mode!=='rain'&&mode!=='storm'&&mode!=='snow';
    const count=cold&&!dry?shed.geometry.index.count:open;
    if(shed.geometry.drawRange.count!==count)shed.geometry.setDrawRange(0,count);
    const range=batch.mesh.count?42:36;
    const far=pos&&(pos.x-x)**2+(pos.z-z)**2>range*range;
    batch.mesh.count=!cold||far?0:dry?batch.full:batch.covered;
  }
  return {ready,watch,dispose(){
    if(gone)return;
    gone=true;job.return();
    if(shed){
      scene.remove(shed);collider?.removeExtra(solid);
      for(const item of [shed,batch.mesh]){
        globalThis.__koopRest?.discard?.(item.geometry);
        item.geometry.dispose();
      }
      batch.mesh.dispose();
      shed.material.dispose();
    }
    map?.dispose();
    shed=batch=map=null;
  }};
}
