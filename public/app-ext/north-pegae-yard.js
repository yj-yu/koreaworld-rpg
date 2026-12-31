import {firs} from './north-pegae-pines.js';
import {nets} from './north-pegae-nets.js';
import {rest} from './north-pegae-street.js';
import {walkway} from './north-pegae-paving.js';
import {racks} from './north-pegae-racks.js';
import {print} from './north-pegae-print.js';
import {doors} from './north-pegae-doors.js';
import {signage} from './north-pegae-signs.js';
import {lamps} from './north-pegae-lights.js';
import {joinery} from './north-pegae-carpentry.js';
import {traceCable} from './north-lift-path.js';
import {workshop,plotHeight,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {way} from './north-pegae-route.js';
import {line} from './north-pegae-wire.js';
import {stations} from './north-pegae-deck.js';
import {seats} from './north-pegae-lift.js';

export function createScenery({T,scene,terrain,collider,sites:[{base}]}){
  const {x,y,z,angle,lat}=base,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const placed=(u,h,v,a=0)=>({x:x+c*u-s*v,y:y+h,z:z+s*u+c*v,angle:angle+a});
  const bounds=[],levels=[];
  function add(...level){levels.push(level);}
  function block(u,h,v,w,d,top,a=0){
    bounds.push(footprint(placed(u,h,v,a),w/2,-d/2,d/2,top));
  }
  let map,lights,hourNow=12,sky=12,fixed,car,readyState=false,job,dead=false,open=false;
  const surface={
    zones:[footprint(placed(35,0,0),94,-95,54,16),footprint(placed(-796,203,0),52,-29,19,12)],
    floor(X,Z){
      if(!readyState)return;
      const u=c*(X-x)+s*(Z-z),v=c*(Z-z)-s*(X-x);
      for(const [l,b,w,d,h,x0=0,z0=0,C=1,S=0]of levels){
        const a=(u-x0)*C+(v-z0)*S,e=(v-z0)*C-(u-x0)*S;
        if(a>=l&&a<=b&&e>=w&&e<=d)return y+h;
      }
    }
  };
  function* build(grid){
    const sample=new Map(grid);
    function ground(u,v){
      const a=x+c*u-s*v,b=z+s*u+c*v;
      return sample.get(Math.floor(a/1000)*10+Math.floor(b/1000))(a,b)-y;
    }
    const k=workshop(T,128,[2,2,0,0]),path=traceCable(way);
    yield* line(k,path,ground,block);
    yield* stations(k,ground,block,add);
    yield* joinery(k);
    yield* doors(k,ground,block,add);
    signage(k,ground,block);
    yield* racks(k,ground,block);
    yield* walkway(k,ground);
    yield* rest(k,ground,block);
    yield* nets(k,ground,block);
    yield* firs(k,ground,block);
    const geometry=k.finish();
    geometry.translate(360,-95,42);
    const packed=yield* parkMesh(T,geometry);
    fixed=packed.mesh;
    map=print(T);fixed.material.map=map;fixed.material.alphaTest=.34;
    lights=lamps(fixed.material);lights(sky,hourNow);
    fixed.name='KP Pegaebong ski centre';
    const origin=placed(-360,95,-42);
    fixed.position.set(origin.x,origin.y,origin.z);
    car=seats(T,path);
    car.mesh.position.set(x,y,z);
    for(const m of [fixed,car.mesh]){
      m.castShadow=m.receiveShadow=true;
      m.rotation.y=-r;
      m.updateMatrix();m.matrixAutoUpdate=false;
      scene.add(m);
    }
    collider?.addExtra(bounds);
    readyState=true;
  }
  const grid=[[116,-471],[117,-471],[116,-470],[117,-470]];
  const ready=Promise.all(grid.map(async([i,j])=>[i*10+j,plotHeight(i,j,await terrain(i,j))])).then(tiles=>{
    if(dead)return;
    job=build(tiles);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(season,light){
    const hour=globalThis.__game?.clockH?.()??light??12;
    hourNow=hour;sky=light??hour;lights?.(sky,hour);
    const now=Date.now(),weather=globalThis.__game?.weather;
    const bare=(typeof season==='function'?season(now,lat,y):season)?.k==='bare';
    const snow=bare&&(weather?.snowLine?.(now,lat,128.307)??9999)+94<=1397;
    open=snow&&hour>=8&&hour<17&&weather?.mode!=='storm'&&weather?.mode!=='rain';
  }
  function frame(ms){
    if(readyState)car.ride(ms,open);
  }
  return {ready,surface,watch,frame,dispose(){
    if(dead)return;
    dead=true;job?.return();
    if(readyState){
      scene.remove(fixed,car.mesh);collider?.removeExtra(bounds);readyState=false;
    }
    for(const m of [fixed,car?.mesh])if(m){
      globalThis.__koopRest?.discard?.(m.geometry);
      m.geometry.dispose();m.material.dispose();
    }
    map?.dispose();lights=map=null;
    car?.mesh.dispose();fixed=car=job=null;
    bounds.length=levels.length=0;
  }};
}
