// The serving window sits on the deck of the loaded Folk Street model.
// Only its own small props and visitors belong to this layer.
import {workshop,footprint} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {paint,plain,height} from './north-sariwon-ink.js';
import {shops,paving} from './north-sariwon-counter.js';
import {game,slab} from './north-sariwon-janggi.js';
import {cook} from './north-sariwon-cook.js';

const {PI,sin,cos}=Math;

export function createScenery({T,scene,collider,sites:[site]}){
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let fixtures,people,pose,limit,closed=false,active=false,open=false;
  const angle=site.angle*PI/180,c=cos(angle),s=sin(angle);
  const placed=(u,v,w,d,h)=>footprint({...site,x:site.x+u*c-v*s,z:site.z+u*s+v*c},w,-d,d,h);
  const dress=[placed(10.941,4.827,.853,.565,.68)];
  const staff=[placed(-3.925,4.007,.19,.259,1.69)];
  function* openShops(){
    const hall=workshop(T,height,plain);
    yield* shops(hall);
    slab(hall);yield;
    const floor=hall.count;
    paving(hall);yield;
    const kit=workshop(T,height,plain),groups=[];
    const makeCook=yield* cook(T,kit,groups);
    const makePlayers=yield* game(T,kit,groups);
    const map=yield* paint(T);
    const rig=skinned(T,kit,groups,map,'KP Sariwon visitors',new T.Vector3(3.9,1,4.451),8.59);
    const work=makeCook(rig.joints),play=makePlayers(rig.joints);
    pose=(ms,u,v)=>{
      work(ms,u,v);play(ms);
      rig.root.updateMatrixWorld(true);
    };
    const material=rig.mesh.material;
    material.alphaHash=false;
    material.alphaTest=.419;
    fixtures=new T.Mesh(hall.finish(),material);
    limit=fixtures.geometry.index.array.indexOf(floor);
    fixtures.name='KP Sariwon food row';
    people=rig.mesh;
    for(const obj of [fixtures,people]){
      obj.position.set(site.x,site.y,site.z);
      obj.rotation.y=-angle;
      obj.castShadow=obj.receiveShadow=true;
      obj.visible=false;
      obj.updateMatrix();obj.matrixAutoUpdate=false;
      scene.add(obj);
    }
  }
  const job=openShops();
  let ready;
  if(globalThis.__koopWork)ready=globalThis.__koopWork.run(job);
  else while(!job.next().done){ /* preview */ }
  function support(show,was,boxes,u,v){
    if(show===was)return was;
    if(show){
      if(boxes.some(b=>u>b.x0-.38&&u<b.x1+.38&&v>b.z0-.38&&v<b.z1+.38))return false;
      collider?.addExtra(boxes);
    }else collider?.removeExtra(boxes);
    return show;
  }
  function watch(loaded,hour,pos,now=performance.now()){
    if(!fixtures)return;
    const x=pos.x-site.x,z=pos.z-site.z,d=x*x+z*z;
    const h=hour??globalThis.__game?.clockH?.()??12,wx=globalThis.__game?.weather?.mode;
    active=support(!!loaded&&d<107**2,active,dress,pos.x,pos.z);
    open=support(active&&d<66**2&&h>=9&&h<18.5&&wx!=='storm',open,staff,pos.x,pos.z);
    fixtures.visible=active;people.visible=open;
    const geo=fixtures.geometry,n=d<46**2?geo.index.count:limit;
    if(geo.drawRange.count!==n)geo.setDrawRange(0,n);
    if(open)pose(still?.matches?0:now,x*c+z*s,z*c-x*s);
  }
  return {ready,watch,dispose(){
    if(closed)return;
    closed=true;
    if(!fixtures){job.return();return;}
    if(active)collider?.removeExtra(dress);
    if(open)collider?.removeExtra(staff);
    people.skeleton.dispose();
    for(const obj of [fixtures,people]){
      scene.remove(obj);
      globalThis.__koopRest?.discard?.(obj.geometry);
      obj.geometry.dispose();
    }
    fixtures.material.map.dispose();
    fixtures.material.dispose();
    fixtures=people=pose=null;
  }};
}
