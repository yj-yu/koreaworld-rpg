// Shared contact query. Depth and friction are gameplay estimates.
export function swept(paths,x,y,z) {
  if(!paths)return false;
  for(let i=0;i<paths.length;i+=8){
    if(!paths[i+6] || Math.abs(paths[i+7]-y)>1.5)continue;
    const dx=x-paths[i],dz=z-paths[i+1],u=paths[i+2],v=paths[i+3],s=dx*u+dz*v;
    if(s>=0 && s<=paths[i+6] && (s<=paths[i+4] || paths[i+5]>.5) && Math.abs(dx*v-dz*u)<.42)return true;
  }
  return false;
}
import { compression } from './compression.js';
import { thaw } from './thaw.js';
import { depth } from './depth.js';
import {grains} from './grains.js';
import { wipers } from './wipers.js';
export function winterField(T,scene,g){
  const ctx={T,scene,g,time:0,cover:0,fall:0,burial:0,at};
  ctx.fx=grains(ctx);
  const effects = [
    wipers(ctx),
    depth(ctx),
    thaw(ctx),
    compression(ctx),
  ];
  const q=new T.Vector3();
  function at(x,y,z){
    const clean=g.streamer.collider.clearedAt?.(q.set(x,y,z)) || swept(g.streamer.snowPaths,x,y,z);
    const state={snow:clean?0:ctx.cover,wet:clean?1:0,ice:!clean && !!g.weather?.icy,clean:!!clean};
    for(const e of effects)e.sample?.(state,x,y,z);
    state.mu=state.ice?.2:state.snow>.35?.4:state.wet>.3?.91:1;
    return state;
  }
  return {at,glass:(...args)=>ctx.glass?.(...args),
    contact(x,y,z,dx,dz,side,len){
      for(const e of effects)e.contact?.(x,y,z,dx,dz,side,len);
    },
    update(dt,p,cover,fall){
      ctx.time+=dt;ctx.p=p;ctx.cover=cover;ctx.fall=fall;ctx.burial+=dt*fall;
      ctx.fx.start();
      for(const e of effects)e.update?.(dt);
      ctx.fx.finish();
    },
    dispose(){ctx.fx.dispose();for(const e of effects)e.dispose?.();}
  };
}
