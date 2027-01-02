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
import { shelter } from './shelter.js';
import { pavement } from './pavement.js';
import { tyres } from './tyres.js';
import { chains } from './chains.js';
import { ice_abs } from './ice-abs.js';
import { arches } from './arches.js';
import { splash } from './splash.js';
import { demister } from './demister.js';
import { wash } from './wash.js';
import { shops } from './shops.js';
import { estates } from './estates.js';
import { stops, winterQueue } from './stops.js';
import { mats } from './mats.js';
import { eaves } from './eaves.js';
import { heated } from './heated.js';
import { pipes } from './pipes.js';
import { awning } from './awning.js';
import { coat } from './coat.js';
import { help } from './help.js';
import { families } from './families.js';
import { goods } from './goods.js';
import { chill } from './chill.js';
export function winterField(T,scene,g){
  const ctx={T,scene,g,time:0,cover:0,fall:0,burial:0,at};
  ctx.fx=grains(ctx);
  ctx.controls=new Map();ctx.people=[];
  ctx.touch=()=>!!globalThis.document?.body?.classList?.contains('mb-touch');
  const bodies=[],origins=[];
  const limit=g.env?.quality==='low'?12:32;
  function collect(a,body,origin){
    if(ctx.people.length>=limit||a.ab||a.sit||a.inside||!Number.isFinite(a._gy))return;
    const p=ctx.p;
    if(Math.abs(a._gy-p.y)>=3||(a.x-p.x)**2+(a.z-p.z)**2>=225)return;
    const i=ctx.people.length;
    ctx.people.push(a);bodies[i]=body;origins[i]=origin;
  }
  ctx.walkers=visit=>{
    for(let i=0;i<ctx.people.length;i++)visit(ctx.people[i],bodies[i],origins[i]);
  };
  const effects = [
    chill(ctx),
    goods(ctx),
    families(ctx),
    help(ctx),
    coat(ctx),
    awning(ctx),
    pipes(ctx),
    heated(ctx),
    eaves(ctx),
    mats(ctx),
    stops(ctx),
    estates(ctx),
    shops(ctx),
    wash(ctx),
    demister(ctx),
    splash(ctx),
    arches(ctx),
    ice_abs(ctx),
    chains(ctx),
    tyres(ctx),
    pavement(ctx),
    shelter(ctx),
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
  function use(code){
    const a=g.st;
    if(g.modalOpen)return;
    if(a.mode==='drive'){
      if(!g.fleet?.isBoat&&!g.fleet?.isAircraft)ctx.controls.get(code)?.();
      return;
    }
    if(a.mode!=='walk'||!a.onGround||a.seat||a.bike||g.traffic?.riding)return;
    if(code==='BracketRight')ctx.salt();
    if(code==='BracketLeft')ctx.throwSnow();
  }
  function action(e){
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented||g.modalOpen)return;
    if(e.target?.closest?.('input,textarea,select,[contenteditable]'))return;
    use(e.code);
  }
  globalThis.addEventListener?.('keydown',action);
  const q=new T.Vector3();
  function at(x,y,z){
    if(ctx.sheltered(x,y,z))return {snow:0,wet:0,ice:false,clean:true,roof:true,mu:1};
    const clean=g.streamer.collider.clearedAt?.(q.set(x,y,z)) || swept(g.streamer.snowPaths,x,y,z);
    const state={snow:clean?0:ctx.cover,wet:clean?Math.max(ctx.cover,g.weather?.groundWet||0):0,ice:!clean && !!g.weather?.icy,clean:!!clean};
    for(const e of effects)e.sample?.(state,x,y,z);
    state.mu=state.ice?.2:state.snow>.35?.4:state.wet>.3?.91:1;
    return state;
  }
  return {rescueStats:ctx.rescueStats,
    get moist(){return !!ctx.moist;},use,queueSlot:winterQueue,warmStop:(x,z)=>ctx.warmStop(x,z),goods:()=>ctx.goods(),equip:name=>ctx.equip(name),shake:()=>ctx.shake?.(),traction:s=>ctx.traction(s),get depth(){return ctx.cover;},sheltered:ctx.sheltered,at,climb:ctx.climb,stranded:a=>ctx.stranded(a),delay:(a,stop)=>ctx.delay(a,stop),waitTaxi:(...args)=>ctx.waitTaxi?.(...args),enter:(...args)=>ctx.enter?.(...args),glass:(...args)=>ctx.glass?.(...args),
    contact(x,y,z,dx,dz,side,len){
      for(const e of effects)e.contact?.(x,y,z,dx,dz,side,len);
    },
    update(dt,p,cover,fall){
      ctx.time+=dt;ctx.p=p;ctx.cover=cover;ctx.fall=fall;ctx.burial+=dt*fall;
      ctx.fx.start();
      ctx.people.length=0;
      if(g.npc?.nearAv?.walkers)g.npc.nearAv.walkers(collect);
      else if(g.npc?.active)for(const a of g.npc.active)collect(a);
      bodies.length=origins.length=ctx.people.length;
      for(const e of effects)e.update?.(dt);
      ctx.fx.finish();
    },
    dispose(){globalThis.removeEventListener?.('keydown',action);ctx.fx.dispose();for(const e of effects)e.dispose?.();}
  };
}
