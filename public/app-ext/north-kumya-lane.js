import {shelter} from './north-kumya-shelter.js';
import {details} from './north-kumya-trim.js';
import {borders,shoots} from './north-kumya-verge.js';
import {ridges,stand} from './north-kumya-plots.js';
import {paint,blank} from './north-kumya-paint.js';
import {crops} from './north-kumya-season.js';
import {workshop,plotHeight,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {onTrack,level} from './north-kumya-loop.js';
import {train} from './north-kumya-pull.js';
import {tracks} from './north-kumya-ruts.js';

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,y,z,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const surface=footprint(site,25,-25,39,3);
  let map,seasonal,earth,cart,land,job,live=false,dead=false,active=false;
  surface.floor=(a,b)=>{
    if(!live)return;
    const u=(a-x)*c+(b-z)*s,v=(b-z)*c-(a-x)*s;
    if(onTrack(u,v))return y+land(u,v)+level(u);
  };
  function* build(tile){
    const field=plotHeight(21,-220,tile);
    land=(u,v)=>field(x+c*u-s*v,z+s*u+c*v)-y;
    const k=workshop(T,128,blank);
    yield* tracks(k,land);
    yield* borders(k,land);
    yield* ridges(k,land);
    yield* shelter(k,land);
    yield* details(k,site,land);
    const start=k.count;
    yield* shoots(k,land);
    yield* stand(k,land);
    const raw=k.finish();
    const bare=raw.index.array.findIndex(i=>i>=start);
    const packed=yield* parkMesh(T,raw,start);
    earth=packed.mesh;
    map=yield* paint(T);
    earth.material.map=map;earth.material.alphaTest=.343;
    seasonal=yield* crops(earth,land,packed.first,bare);
    earth.name='KP Kumya maize lane';
    earth.position.set(x,y,z);earth.rotation.y=-r;
    earth.receiveShadow=true;earth.updateMatrix();earth.matrixAutoUpdate=false;
    const wheelway=(u,v)=>{
      const base=land(u,v),ramp=base+level(u);
      // At the two field entrances the cart climbs the bank. Elsewhere
      // it runs on the actual road triangles while that tile is resident.
      if(u< -7.64)return ramp;
      const road=collider?.roadAt?.(x+c*u-s*v,z+s*u+c*v,y+base+.51);
      if(!Number.isFinite(road))return ramp;
      return onTrack(u,v)?Math.max(ramp,road-y):road-y;
    };
    cart=yield* train(T,site,wheelway);
    scene.add(earth);scene.add(cart.mesh);live=true;
  }
  const ready=Promise.resolve(terrain(21,-220)).then(tile=>{
    if(!tile||dead)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read,light){
    if(!live)return;
    const season=(typeof read==='function'?read(Date.now(),site.lat,y):read)?.k;
    const weather=globalThis.__game?.weather?.mode;
    const hour=globalThis.__game?.clockH?.()??light??12;
    seasonal(season??'summer');
    active=hour>=6.5&&hour<18&&season!=='bare'&&
      weather!=='snow'&&weather!=='rain'&&weather!=='storm';
    if(!active)cart.mesh.visible=false;
  }
  function frame(ms,pos){
    if(live&&active)cart.frame(ms,pos);
  }
  return {ready,watch,frame,surface,dispose(){
    if(dead)return;
    dead=true;live=false;job?.return();
    if(cart){
      scene.remove(cart.mesh);globalThis.__koopRest?.discard?.(cart.mesh.geometry);
      cart.release();cart=null;
    }
    if(earth){
      scene.remove(earth);globalThis.__koopRest?.discard?.(earth.geometry);
      earth.geometry.dispose();earth.material.dispose();map?.dispose();earth=null;
      map=seasonal=null;
    }
  }};
}
