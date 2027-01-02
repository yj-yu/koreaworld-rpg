import {wind} from './north-sunchon-breeze.js';
import {foliage} from './north-sunchon-season.js';
import {court} from './north-sunchon-yard.js';
import {workshop} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {rows,form} from './north-sunchon-rows.js';
import {pigment,blank} from './north-sunchon-ink.js';
import {joinery} from './north-sunchon-join.js';
import {cap} from './north-sunchon-ridge.js';

export function createScenery({T,scene,terrain,collider,sites:[site]}){
  const {x,y,z,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const hits=[];
  let house,ink,walls,recolor,swing,live=false,dead=false;
  function* build(tile){
    const k=workshop(T,128,blank);
    for(const [i,row] of rows.entries()){
      const [,,,,a,b,dir,,,base]=row,shape=form(row,i);
      const u=a-89557-x,v=b-207908-z;
      k.place(c*u+s*v,base-y,c*v-s*u,dir-angle);
      cap(k,shape,i);
      joinery(k,shape,i);
      yield;
    }
    house=(yield* parkMesh(T,k.finish())).mesh;
    const {mesh,first,winter,clothes,dry,weights}=yield* court(T,site,tile,hits);
    walls=mesh;
    recolor=foliage(mesh.geometry,first,winter,clothes,dry,site);
    swing=wind(mesh,clothes,weights,site);
    ink=yield* pigment(T);
    walls.material.dispose();walls.material=house.material;
    house.material.map=ink;house.material.alphaTest=.31;
    house.name='KP Ryonpho roofs';walls.name='KP Ryonpho courtyards';
    for(const mesh of [house,walls]){
      mesh.position.set(x,y,z);mesh.rotation.y=-r;
      mesh.receiveShadow=true;
      mesh.updateMatrix();mesh.matrixAutoUpdate=false;
      scene.add(mesh);
    }
    collider?.addExtra(hits);live=true;
  }
  let job;
  const ready=Promise.resolve(terrain(-90,-208)).then(tile=>{
    if(dead||!tile)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function frame(now,pos){
    if(live&&walls.geometry.drawRange.count===walls.geometry.index.count)swing(now,pos);
  }
  return {ready,frame,watch(read,light){if(live)recolor(read,light);},dispose(){
    if(dead)return;
    dead=true;job?.return();
    if(live)collider?.removeExtra(hits);
    for(const mesh of [house,walls])if(mesh){
      scene.remove(mesh);globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();
    }
    if(walls&&walls.material!==house.material)walls.material.dispose();
    house?.material.dispose();ink?.dispose();
    live=false;house=walls=ink=recolor=swing=null;
  }};
}
