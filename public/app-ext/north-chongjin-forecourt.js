import {delivery} from './north-chongjin-porter.js';
import {returns} from './north-chongjin-returns.js';
import {workshop,plotHeight,footprint} from './north-display-kit.js';
import {links} from './north-chongjin-links.js';
import {garden} from './north-chongjin-circle.js';
import {seasons} from './north-chongjin-beds.js';
import {shrubs} from './north-chongjin-shrubs.js';
import {flowers} from './north-chongjin-flowers.js';
import {lights} from './north-chongjin-globes.js';
import {parkMesh} from './north-park-kit.js';
import {white,paint,glow} from './north-chongjin-yard-paint.js';
import {stall} from './north-chongjin-soda.js';
import {shelter} from './north-chongjin-shelter.js';
import {boards} from './north-chongjin-wayboards.js';
import {parked} from './north-chongjin-luggage.js';
import {platforms} from './north-chongjin-platforms.js';

export function createScenery({T,scene,collider,sites:[p],terrain}){
  const {x,z,angle,y}=p,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const bounds=[],steps=[],surface=footprint(p,149,-54,78,12);
  let mesh,job,tint,trip,live=false,gone=false;
  const at=(u,h,v,a=0)=>({x:x+u*c-v*s,y:y+h,z:z+u*s+v*c,angle:angle+a});
  const block=(u,h,v,w,d,top,a)=>bounds.push(footprint(at(u,h,v,a),w*.5,-d*.5,d*.5,top));
  surface.floor=(a,b)=>{
    if(!live)return;
    const u=(a-x)*c+(b-z)*s,v=(b-z)*c-(a-x)*s;
    for(const read of steps){
      const h=read(u,v);
      if(h!=null)return y+h;
    }
  };
  function* create(lo,hi){
    const south=plotHeight(248,-469,lo),north=plotHeight(248,-470,hi);
    function land(u,v){
      const a=x+u*c-v*s,b=z+u*s+v*c;
      return (b< -469000?north:south)(a,b)-y;
    }
    const k=workshop(T,128,white);
    const tracks=yield* platforms(k,land,steps);
    yield* boards(k,tracks,block);
    yield* parked(k,block);
    yield* stall(k,block);
    yield* shelter(k,block);
    const read=yield* garden(k,land,steps);
    yield* links(k,land,steps);
    const join=yield* returns(k,land,steps);
    yield* lights(k,read,block);
    yield* shrubs(k,read,block);
    const annuals=yield* flowers(k,read);
    const g=k.finish();
    mesh=(yield* parkMesh(T,g)).mesh;
    const m=mesh.material;
    m.map=yield* paint(T);
    m.emissiveMap=glow(T);m.emissive.setHex(0xffebbb);m.emissiveIntensity=.19;
    m.alphaTest=.438;m.shadowSide=T.DoubleSide;
    tint=seasons(mesh,y,p.lat,g.index.count-annuals);
    mesh.name='KP Chongjin forecourt';
    mesh.position.set(x,y,z);mesh.rotation.y=-r;
    mesh.matrixAutoUpdate=false;mesh.updateMatrix();
    mesh.castShadow=mesh.receiveShadow=true;
    trip=yield* delivery(T,scene,p,land,join);
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=Promise.all([terrain(248,-469),terrain(248,-470)]).then(data=>{
    if(gone)return;
    job=create(...data);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read,preset){
    if(!live)return;
    tint(read);trip.watch(read);
    const h=preset??globalThis.__game?.clockH?.()??12;
    mesh.material.emissiveIntensity=h<6||h>=18?1.116:.192;
  }
  return {ready,watch,surface,frame(ms,pos,h){
    trip?.frame(ms,pos,h);
  },dispose(){
    if(gone)return;
    gone=true;job?.return();
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.map?.dispose();
      mesh.material.emissiveMap?.dispose();mesh.material.dispose();
    }
    trip?.dispose();trip=mesh=job=tint=null;bounds.length=steps.length=0;
  }};
}
