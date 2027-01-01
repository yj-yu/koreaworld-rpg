import {workshop,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {street,apron} from './north-mart-stairs.js';
import {wing,foot} from './north-mart-form.js';
import {pave} from './north-mart-paving.js';
import {handcart} from './north-mart-cart.js';
import {nameplate} from './north-mart-letters.js';
import {garments} from './north-mart-clothing.js';
import {counters} from './north-mart-cabinet.js';
import {goods} from './north-mart-goods.js';
import {enamel,tubes,blank,height} from './north-mart-ink.js';
import {lights} from './north-mart-lights.js';
import {crowd,winter} from './north-mart-queue.js';
import {moving} from './north-mart-arms.js';
import {perform} from './north-mart-exchange.js';
import {hours} from './north-mart-trade.js';

export function createScenery({T,scene,terrain,collider,sites:[site]}){
  const hits=[],people=[];
  const {x,y,z,angle}=site;
  let mesh,job,run,sill,live=false,gone=false;

  function* build(tile){
    const k=workshop(T,height,blank);
    const land=street(site,tile,hits);
    yield* apron(k,land);
    yield* pave(k,land);
    nameplate(k);
    yield;
    const facade=k.count;
    yield* lights(k,land);
    yield* counters(k,land,goods);
    yield* garments(k,land);
    const stock=k.count;
    const opened=land.contacts(people);
    yield* handcart(k,opened);
    const hoods=yield* crowd(k,opened.stop,opened.ground);
    const start=k.count,offsets=[];
    yield* moving(k,start,offsets);
    const light=k.count;
    yield* winter(hoods);
    const g=k.finish(),v=g.attributes.position;
    const local=v.array.slice(3*start,3*light);
    const limits=[facade,stock,light].map(first=>g.index.array.findIndex(p=>p>=first));
    const packed=yield* parkMesh(T,g,start);
    mesh=packed.mesh;
    const ink=yield* enamel(T);
    mesh.name='KP Rajin Market';
    Object.assign(mesh.material,{map:ink,alphaTest:.36,emissiveMap:tubes(T),shadowSide:T.BackSide});
    mesh.material.emissive.setHex(0xeefff8);
    mesh.position.set(x,y,z);mesh.rotation.y=-angle*Math.PI/180;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    const pose=perform(T,mesh,packed.first,local,offsets);
    pose(0);
    run=hours(site,mesh,collider,people,limits,pose);
    sill=land.deck(()=>live);
    scene.add(mesh);collider?.addExtra(hits);live=true;
  }
  const ready=terrain(294,-520).then(tile=>{
    if(gone||!tile)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  const surface={...footprint(site,wing,-24.01,foot,4.4),floor:(a,b)=>sill?.floor(a,b)};
  return {ready,surface,
    frame(ms,pos,hour){run?.frame(ms,pos,hour);},
    watch(read,hour,pos){run?.watch(read,hour,pos);},
    dispose(){
      if(gone)return;
      gone=true;job?.return();
      run?.clear();
      if(live)collider?.removeExtra(hits);
      if(mesh){
        scene.remove(mesh);globalThis.__koopRest?.discard?.(mesh.geometry);
        mesh.geometry.dispose();
        mesh.material.map?.dispose();mesh.material.emissiveMap?.dispose();
        mesh.material.dispose();
      }
      run=sill=mesh=job=null;live=false;
    }
  };
}
