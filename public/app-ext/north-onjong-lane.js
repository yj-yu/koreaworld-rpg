import {lines} from './north-onjong-laundry.js';
import {garden} from './north-onjong-garden.js';
import {fences} from './north-onjong-concrete.js';
import {seasons} from './north-onjong-season.js';
import {yard} from './north-onjong-yard.js';
import {welcome} from './north-onjong-party.js';
import {court,grade,way} from './north-onjong-court.js';
import {lorry} from './north-onjong-lorry.js';
import {ramp} from './north-onjong-walk.js';
import {workshop,footprint,plotHeight} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {paint,glow,blank} from './north-onjong-paint.js';
import {plots,wing,sides} from './north-onjong-plots.js';
import {ridges} from './north-onjong-ridges.js';
import {joinery} from './north-onjong-joinery.js';
import {stair,base} from './north-onjong-stairs.js';

export function createScenery({T,scene,sites:[site],collider,terrain}){
  const {x,y,z}=site;
  const surface=footprint(site,161,-74,129,14),bounds=[],rows=[];
  const weather=seasons(site);
  let winter,rain,active;
  let mesh,map,job,actors,live=false,gone=false;
  surface.floor=(a,b)=>{
    if(!live)return;
    for(const row of rows){
      const h=row.floor(a,b);
      if(h!=null)return h;
    }
  };
  function* create(height){
    const k=workshop(T,256,blank);
    let courtSite,read;
    for(const p of plots){
      const row=yard(k,p,site,height,bounds);
      const path=ramp(p,row.place(site.y).level);
      yield* path.paving(k);
      row.steps.push([path.floor,site.y]);
      for(const s of sides){
        const part=wing(p,s),{solid}=row.place(part.y);
        const level=(u,v)=>path.level(u,v)+site.y-part.y;
        yield* ridges(k,part,s,p.index);
        yield* joinery(k,part,s);
        base(k,part,s,solid);
        row.steps.push([stair(k,part,level,solid),part.y]);
        yield;
      }
      if(p.index===2){
        const {level,solid}=row.place(y);
        yield* court(k,level);
        row.steps.push([(u,v)=>way(level,u,v),y]);
        courtSite={...p,y};
        read=(u,v)=>grade(level,u,v);
        yield* lorry(k,read,solid);
      }
      rows.push(row);
    }
    yield* fences(k,rows,y);
    const first=k.count;
    yield* garden(k,rows,y);
    const last=k.count;
    yield* lines(k,plots,rows);
    const g=k.finish();
    winter=g.index.array.indexOf(first);
    rain=g.index.array.indexOf(last);
    const packed=yield* parkMesh(T,g);
    mesh=packed.mesh;
    map=yield* paint(T);
    mesh.material.map=map;
    mesh.material.emissiveMap=glow(T);
    mesh.material.emissive.setHex(0xffebca);
    mesh.material.emissiveIntensity=0;
    mesh.material.alphaTest=.36;
    mesh.name='KP Onjong lane';
    mesh.material.shadowSide=T.DoubleSide;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    yield;
    actors=yield* welcome(T,scene,courtSite,read,collider);
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=Promise.all([terrain(-15,-182),terrain(-14,-182)]).then(([west,east])=>{
    if(gone||!west||!east)return;
    const left=plotHeight(-15,-182,west),right=plotHeight(-14,-182,east);
    job=create((a,b)=>(a< -14000?left:right)(a,b));
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read,hour){
    if(!live)return;
    active=weather(read,hour,mesh,winter,rain);
    if(!active)actors.close();
  }
  function frame(ms,pos,hour){
    if(live&&active&&pos)actors.frame(ms,pos,hour);
  }
  return {ready,surface,watch,frame,dispose(){
    if(gone)return;
    gone=true;job?.return();actors?.dispose();actors=null;
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();
      mesh.material.emissiveMap?.dispose();
      mesh.material.dispose();
    }
    map?.dispose();job=mesh=map=null;
  }};
}
