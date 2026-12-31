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
import { defrost } from './defrost.js';
import { slips } from './slips.js';
import { banks } from './banks.js';
import { drift } from './drift.js';
import { branches } from './branches.js';
import { icicles } from './icicles.js';
import { doorsteps } from './doorsteps.js';
import { roofSlide } from './roof-slide.js';
import { brush } from './brush.js';
import { salt } from './salt.js';
import { snowballs } from './snowballs.js';
import { busDelays } from './bus-delays.js';
import { rescue } from './snow-rescue.js';
export function winterField(T,scene,g){
  const ctx={T,scene,g,time:0,cover:0,fall:0,burial:0,at};
  ctx.fx=grains(ctx);
  const effects = [
    rescue(ctx),
    busDelays(ctx),
    snowballs(ctx),
    salt(ctx),
    brush(ctx),
    roofSlide(ctx),
    doorsteps(ctx),
    icicles(ctx),
    branches(ctx),
    drift(ctx),
    banks(ctx),
    slips(ctx),
    defrost(ctx),
    wipers(ctx),
    depth(ctx),
    thaw(ctx),
    compression(ctx),
  ];
  function action(e){
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented||g.modalOpen||g.st.mode!=='walk'||!g.st.onGround||g.st.seat||g.st.bike||g.traffic?.riding)return;
    if(e.target?.closest?.('input,textarea,select,[contenteditable]'))return;
    if(e.code==='BracketRight')ctx.salt();
    if(e.code==='BracketLeft')ctx.throwSnow();
  }
  globalThis.addEventListener?.('keydown',action);
  const q=new T.Vector3();
  function at(x,y,z){
    const clean=g.streamer.collider.clearedAt?.(q.set(x,y,z)) || swept(g.streamer.snowPaths,x,y,z);
    const state={snow:clean?0:ctx.cover,wet:clean?1:0,ice:!clean && !!g.weather?.icy,clean:!!clean};
    for(const e of effects)e.sample?.(state,x,y,z);
    state.mu=state.ice?.2:state.snow>.35?.4:state.wet>.3?.91:1;
    return state;
  }
  return {at,stranded:a=>ctx.stranded(a),delay:(a,stop)=>ctx.delay(a,stop),waitTaxi:(...args)=>ctx.waitTaxi?.(...args),enter:(...args)=>ctx.enter?.(...args),glass:(...args)=>ctx.glass?.(...args),
    contact(x,y,z,dx,dz,side,len){
      for(const e of effects)e.contact?.(x,y,z,dx,dz,side,len);
    },
    update(dt,p,cover,fall){
      ctx.time+=dt;ctx.p=p;ctx.cover=cover;ctx.fall=fall;ctx.burial+=dt*fall;
      ctx.fx.start();
      for(const e of effects)e.update?.(dt);
      ctx.fx.finish();
    },
    dispose(){globalThis.removeEventListener?.('keydown',action);ctx.fx.dispose();for(const e of effects)e.dispose?.();}
  };
}
