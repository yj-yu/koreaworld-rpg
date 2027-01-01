// North of Kilju. Terrain and the road belong to their normal workers.
// The river bank, piers and anonymous passers-by live only on approach.
import {workshop,footprint,plotHeight} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {bridge} from './north-kilju-girders.js';
import {rails,caps} from './north-kilju-parapet.js';
import {print,paper,channel} from './north-kilju-cement.js';
import {bank,trees} from './north-kilju-bank.js';
import {neighbours} from './north-kilju-neighbours.js';
import {fields} from './north-kilju-field.js';
import {commute} from './north-kilju-riders.js';

export function createScenery({T,scene,sites:[site],collider,terrain}){
  const {x,z,y,angle}=site;
  const r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const bounds=[],people=[];
  let visible=false,figures;
  let mesh,map,job,gone=false,cyclists,close=true,leaf,first,trim,summer;
  let stamp,last,season;
  const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
  function block(u,v,w,d,top,low,turn=0){
    const [a,b]=at(u,v);
    const body=footprint({x:a,z:b,y,angle:angle+turn},w/2,-d/2,d/2,top);
    body.low=y+low;bounds.push(body);
  }
  function* build(land){
    const k=workshop(T,128,paper);
    yield* neighbours(k,land,block);
    people.push(...bounds.splice(0));
    const fixed=k.count;
    yield* bridge(k,block);
    yield* rails(k,block);
    const trunks=yield* trees(k,block,land);
    const fine=k.count;
    yield* caps(k);
    yield* bank(k,land);
    const stalks=yield* fields(k,land,block);
    const grain=k.count;
    yield* stalks();
    const buds=k.count;
    yield* trunks();
    const g=k.finish();
    figures=g.index.array.indexOf(fixed);
    leaf=g.index.array.indexOf(buds);
    trim=g.index.array.indexOf(fine);
    yield;
    const packed=yield* parkMesh(T,g,grain);
    first=packed.first*3;
    summer=g.attributes.color.array.slice(first);
    map=yield* print(T);
    channel(map,false);
    mesh=packed.mesh;
    mesh.name='KP Kilju bridge';
    mesh.material.map=map;
    mesh.material.shadowSide=T.BackSide;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=-r;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    g.setDrawRange(figures,g.index.count-figures);
    scene.add(mesh);
    collider?.addExtra(bounds);
    cyclists=yield* commute(T,scene,site,land);
  }
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000);
  const ready=Promise.all([0,1,2,3].map(async i=>{
    const a=tx+(i&1),b=tz+(i>>1);
    const tile=await terrain(a,b);
    if(!gone)return plotHeight(a,b,tile);
  })).then(plots=>{
    if(gone)return;
    job=build((u,v)=>{
      const [a,b]=at(u,v);
      return plots[Math.floor(a/1000)-tx+2*(Math.floor(b/1000)-tz)](a,b)-y;
    });
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read,hour,pos){
    if(!mesh)return;
    const near=close?174:153;
    close=!pos||(pos.x-x)**2+(pos.z-z)**2<near*near;
    const g=mesh.geometry;
    const ms=Date.now(),today=Math.floor((ms+32400000)/86400000);
    if(close&&(last!==read||stamp!==today)){
      last=read;stamp=today;
      const k=read?.(ms,site.lat,y)?.k??'summer';
      if(k!==season){
        if((k==='bare')!==(season==='bare'))channel(map,k==='bare');
        season=k;
        const col=g.attributes.color;
        col.array.set(summer,first);
        if(k==='spring'||k==='autumn'||k==='bare'){
          const warm=k!=='spring';
          for(let i=first;i<col.array.length;i+=3){
            const green=col.array[i+1];
            col.array[i]=Math.min(255,green*(warm?1.883:.817));
            col.array[i+1]=Math.min(255,green*(warm?.795:1.308));
            col.array[i+2]=green*(warm?.157:.389);
          }
        }
        col.needsUpdate=true;
      }
    }
    const h=hour??globalThis.__game?.clockH?.()??12;
    const mode=globalThis.__game?.weather?.mode;
    let on=close&&h>=7.25&&h<18.25&&mode!=='rain'&&mode!=='storm';
    if(on&&!visible&&pos){
      // Never surround a walker when the sky clears.
      for(const b of people)if(pos.x>b.x0-.52&&pos.x<b.x1+.52&&pos.z>b.z0-.52&&pos.z<b.z1+.52)on=false;
    }
    if(on!==visible){
      if(on)collider?.addExtra(people);else collider?.removeExtra(people);
      visible=on;
    }
    const i=visible?0:figures;
    g.setDrawRange(i,(close?season==='bare'?leaf:g.index.count:trim)-i);
  }
  return {ready,watch,frame(now,pos,hour){cyclists?.frame(now,pos,hour);},dispose(){
    if(gone)return;
    gone=true;job?.return();
    cyclists?.dispose();cyclists=null;
    if(mesh){
      if(visible)collider?.removeExtra(people);
      scene.remove(mesh);collider?.removeExtra(bounds);
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();map.dispose();
    }
    mesh=map=summer=null;
  }};
}
