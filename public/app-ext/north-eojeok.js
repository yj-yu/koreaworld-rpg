// Uiju, looking up the raised floors from the fields. Keep the
// colours from the autumn view. Dimensions and doorways are inferred.
import {workshop,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {print,paper,litRooms} from './north-eojeok-print.js';
import {roof} from './north-eojeok-roofs.js';
import {walls,balconies} from './north-eojeok-flats.js';
import {columns,entries} from './north-eojeok-bays.js';
import {arcade} from './north-eojeok-cycle.js';
import {repair} from './north-eojeok-pump.js';
import {verge} from './north-eojeok-verge.js';
import {grounds} from './north-eojeok-grounds.js';

// Local axes follow the two residential streets. The taller silhouette
// has seven window bands above the ground floor. At the bend two rows
// face a different lane. Keep the intervening mapped buildings intact.
const blocks=[
  [25.22,-18.26,18.79,7.54,7,0],
  [-24.89,-15.06,17.81,6.54,3,-4],
  [25.28,14.52,17.67,6.37,3,0],
  [-24.56,13.91,17.65,6.21,3,0],
  [-162.91,10.81,16.86,6.38,3,-13],
  [-174.14,55.89,16.54,6.16,3,0]
];
const {PI,cos,sin}=Math;
const footing=3.186,pitch=3.048;

export function createScenery({T,scene,sites:[site],collider}){
  const {x,y,z,angle}=site,r=angle*PI/180,c=cos(r),s=sin(r);
  const bounds=[],steps=[];
  let mesh,map,rider,gone=false,detail,stage;
  let summer,first,cut,last,season,stamp;
  function block(u,v,w,d,top,turn=0,low){
    const at={x:x+c*u-s*v,z:z+s*u+c*v,y,angle:angle+turn};
    const body=footprint(at,w*.5,-d*.5,d*.5,top);
    if(low!=null)body.low=y+low;
    bounds.push(body);
  }
  function flat([u,v,a,b,n,yaw],index){
    const t=yaw*PI/180,C=cos(t),S=sin(t);
    const eave=footing+pitch*n+.254,rise=n>3?3.292:2.461;
    return {u,v,a,b,n,yaw,index,footing,pitch,eave,rise,
      place:k=>k.place(u,0,v,yaw),
      touch(p,q,w,d,h,low){
        block(u+C*p-S*q,v+S*p+C*q,w,d,h,yaw,low);
      },
      flight(p,q,side,half,count,tread,dy){
        steps.push({u:u+C*p-S*q,v:v+S*p+C*q,C,S,side,half,count,tread,dy});
      }
    };
  }
  const surface={x0:x-218,x1:x+102,z0:z-72,z1:z+205,floor(X,Z){
    if(!mesh)return;
    const dx=X-x,dz=Z-z,u=dx*c+dz*s,v=dz*c-dx*s;
    for(const f of steps){
      const a=u-f.u,b=v-f.v;
      if(Math.abs(a*f.C+b*f.S)>f.half)continue;
      const d=(b*f.C-a*f.S)*f.side;
      if(d<-.011||d>=f.count*f.tread)continue;
      return y+.123+(f.count-Math.max(0,Math.floor(d/f.tread)))*f.dy;
    }
    return stage?.(u,v,y);
  }};
  function* build(){
    const k=workshop(T,208,paper);
    const houses=blocks.map(flat);
    for(const h of houses){
      h.place(k);
      columns(k,h);
      yield;
      yield* walls(k,h);
      h.place(k);
      yield* roof(k,h);
    }
    const trim=k.count;
    for(const h of houses){
      h.place(k);
      yield* balconies(k,h);
      h.place(k);
      yield* entries(k,h);
      yield;
    }
    k.place(0,0,0,0);
    stage=yield* grounds(k,block,houses);
    yield* arcade(k,block,houses);
    const leaf=yield* verge(k,block);
    const g=k.finish();
    cut=g.index.array.indexOf(leaf);
    detail=g.index.array.indexOf(trim);
    yield;
    const packed=yield* parkMesh(T,g,leaf);
    first=packed.first*3;
    summer=g.attributes.color.array.slice(first);
    map=yield* print(T);
    mesh=packed.mesh;
    mesh.name='KP Eojeok apartments';
    mesh.material.map=map;
    mesh.material.emissiveMap=litRooms(T);
    mesh.material.emissive.setHex(0xffedd9);
    mesh.material.emissiveIntensity=0;
    mesh.material.shadowSide=T.BackSide;
    mesh.position.set(x,y,z);mesh.rotation.y=-r;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);collider?.addExtra(bounds);
    rider=yield* repair(T,scene,collider,site);
  }
  const job=build();
  let close=true;
  async function load(){
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  }
  function watch(read,hour,pos,msNow){
    rider?.watch(pos,msNow);
    if(!mesh)return;
    const range=close?304:275;
    close=!pos||(pos.x-x)**2+(pos.z-z)**2<range*range;
    const g=mesh.geometry;
    const h=hour??globalThis.__game?.clockH?.()??12;
    mesh.material.emissiveIntensity=h>=18||h<5.75 ? .815 : 0;
    const ms=Date.now(),day=Math.floor((ms+32400000)/86400000);
    if(close&&(read!==last||day!==stamp)){
      stamp=day;last=read;
      const k=read?.(ms,site.lat,y)?.k??'summer';
      if(season!==k){
        season=k;
        const col=g.attributes.color;
        col.array.set(summer,first);
        if(k==='spring'||k==='autumn'){
          const warm=k==='autumn';
          for(let i=first;i<col.array.length;i+=3){
            const green=col.array[i+1];
            col.array[i]=Math.min(255,green*(warm?1.615:.785));
            col.array[i+1]=Math.min(255,green*(warm?.804:1.328));
            col.array[i+2]=green*(warm?.138:.344);
          }
        }
        col.needsUpdate=true;
      }
    }
    g.setDrawRange(0,close?season==='bare'?cut:g.index.count:detail);
  }
  return {ready:load(),surface,watch,dispose(){
    if(gone)return;
    gone=true;job.return();rider?.dispose();rider=null;
    if(mesh){
      collider?.removeExtra(bounds);scene.remove(mesh);
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.emissiveMap.dispose();
      mesh.material.dispose();map.dispose();
    }
    stage=map=mesh=summer=null;
  }};
}
