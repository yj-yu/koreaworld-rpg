import {plotHeight} from './north-display-kit.js';
import {operating} from './north-pegae-route.js';
import {lane} from './north-pegae-slalom.js';
import {field} from './north-pegae-field.js';

export function createScenery({T,scene,terrain,sites:[{base}]}){
  const {x,y,z,angle,lat}=base,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  let current,job,dead=false,open=false;
  function* build([west,east]){
    const ground=(u,v)=>{
      const a=x+c*u-s*v,b=z+s*u+c*v;
      return (a<117000?west:east)(a,b)-y;
    };
    const left=yield* lane(ground,-1);
    const right=yield* lane(ground,1);
    current=yield* field(T,ground,[left,right]);
    const m=current.mesh;
    m.position.set(x,y,z);m.rotation.y=-r;
    m.updateMatrix();m.matrixAutoUpdate=false;
    scene.add(m);
  }
  const ready=Promise.all([116,117].map(async i=>plotHeight(i,-471,await terrain(i,-471)))).then(tiles=>{
    if(dead)return;
    job=build(tiles);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(season,light){
    open=operating(season,globalThis.__game?.clockH?.()??light??12,lat,y);
  }
  function frame(ms,pos){
    if(!current||!pos)return;
    const a=pos.x-x,b=pos.z-z;
    current.ski(ms,open,a*c+b*s,b*c-a*s);
  }
  return {ready,watch,frame,dispose(){
    if(dead)return;
    dead=true;job?.return();job=null;
    if(!current)return;
    const m=current.mesh;
    scene.remove(m);
    globalThis.__koopRest?.discard?.(m.geometry);
    m.geometry.dispose();m.material.dispose();m.dispose();
    current=null;
  }};
}
