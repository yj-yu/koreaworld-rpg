import { footprint,plotHeight,workshop } from './north-display-kit.js';
import { plain } from './north-hoeryong-walk-type.js';
import { printShop } from './north-hoeryong-walk-print.js';
import { conifer } from './north-hoeryong-walk-pine.js';
import { pier } from './north-hoeryong-walk-stone.js';
import { apron } from './north-hoeryong-walk-steps.js';
import { frame,willows } from './north-hoeryong-walk-shade.js';

export function createScenery({T,scene,collider,terrain,sites:[site]}){
  const {x,y,z,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const ramps=[],bounds=[];
  let live=false,dead=false,stone,trees;
  const surface=footprint(site,25.74,14.98,81.1,1);
  surface.floor=(a,b)=>{
    if(!live)return;
    const u=(a-x)*c+(b-z)*s,v=(b-z)*c-(a-x)*s;
    const h=ramps[u<0?0:1](u,v);
    if(h!=null)return h+y;
  };
  function* build(tile){
    const read=plotHeight(244,-541,tile);
    const height=(u,v)=>read(x+u*c-v*s,z+u*s+v*c)-y;
    const k=workshop(T,160,plain),roots=[];
    function block(u,h,v,b,t){
      bounds.push(footprint({x:x+c*u-s*v,y:y+h,z:z+s*u+c*v,angle},b,-b,b,t));
    }
    for(const d of [-1,1]){
      const u=d*22.36,v=18.682,h=height(u,v)+.19;
      pier(k,u,h,v);
      block(u,h,v,1.973,14.729);
      for(let j=0;j<2;j++){
        const m=d*(23.342+j*.118),n=25.916+j*7.358,b=height(m,n);
        conifer(k,m,b,n,1-.171*j+.069*d,j+(d>0?2:0));
        block(m,b,n,.235,7.156);
      }
      yield;
      const level=apron(k,d,height);
      ramps.push(level);
      for(let i=0;i<6;i++){
        const a=d*17.728,b=27.242+i*9.784,l=level(a,b);
        frame(k,a,l,b);
        roots.push([a,l,b]);
        block(a,l,b,.318,6.9);
      }
      yield;
    }
    const map=printShop(T)??null;
    const material=new T.MeshLambertMaterial({map,vertexColors:true});
    stone=new T.Mesh(k.finish(),material);
    stone.name='KP Hoeryong piers';
    trees=willows(T,map,roots);
    for(const m of [stone,trees.mesh]){
      m.position.set(x,y,z);m.rotation.y=-r;
      m.receiveShadow=m.castShadow=true;
      m.updateMatrix();m.matrixAutoUpdate=false;
      scene.add(m);
    }
    collider?.addExtra(bounds);
    live=true;
  }
  let job;
  const ready=terrain(244,-541).then(tile=>{
    if(dead)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* synchronous probes */ }
  });
  return {ready,surface,watch(season){if(live)trees.watch(season);},dispose(){
    if(dead)return;
    dead=true;job?.return();
    if(!live)return;
    live=false;collider?.removeExtra(bounds);
    stone.material.map?.dispose();
    trees.mesh.dispose();
    for(const m of [stone,trees.mesh]){
      m.removeFromParent();m.geometry.dispose();m.material.dispose();
    }
  }};
}
