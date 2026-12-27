// Simulation work is independent of UE's graphics settings. These modules
// live outside the production browser build, including the look-ahead grid.
import { availableParallelism, totalmem } from 'node:os';

export function profile(name='auto',threads=availableParallelism(),memory=Math.min(totalmem(),process.constrainedMemory?.()||Infinity)) {
  if (name==='auto') {
    name=memory>=48*2**30 && threads>=16 ? 'ultra'
      : memory>=24*2**30 && threads>=8 ? 'full' : 'mini';
  }
  // "shared" is the original reference run. Each increment gives real
  // schedules and road users more slots. Transit capacity stays authoritative.
  const level=['shared','mini','full','ultra'].indexOf(name);
  if (level<0) throw Error('Use --profile auto, shared, mini, full or ultra');
  return Object.freeze({name,level,people:[1,1.25,2,4][level],cars:[1,1.25,2,3][level],
    navMs:[1.5,2,3,5][level],horizon:[0,2,3,4][level]});
}

// Also installed before the first script on the private loopback page.
// Must remain self-contained for Playwright. Never attach to the public game.
export function installDetail({budget,origin}) {
  if (origin && (location.origin!==origin || window!==window.top)) return;
  if (!budget.level) return;
  if (globalThis.__koopDetail) throw Error('A detail layer is already active');
  // Increase everyday traffic only. Keep buses, emergency vehicles,
  // deliveries and special-duty fleets tied to the original service.
  const kinds=new Set(['sedan','sedan_l','ev','suv','suv_mid','kcar_box','hatch','moto']);
  const stats={ticks:0,tracks:0,queries:0,candidates:0,slowed:0,stops:0,paths:0,risks:0};
  const history=new WeakMap(), cells=new Map(), bins=[];
  const span=12, key=(x,z)=>x*1048576+z;
  let used=0, epoch=0,west,east,north,south,reachPad;
  function frame(npc,dt,sample,offset) {
    stats.ticks++;
    sampleEdge=sample;
    ownOffset=offset;
    cells.clear();
    used=0;
    epoch++;
    if (!npc || !(dt>0 && dt<=.2)) return;
    west=north=Infinity;
    east=south=-Infinity;
    let tracks=0,fastest=0;
    for (const group of [npc.active,npc.crowd]) for (const a of group||[]) {
      if (!a || a.ab || a.sit || a.kdT>0 || !Number.isFinite(a.x+a.y+a.z)) continue;
      let t=history.get(a);
      if (!t) history.set(a,t={});
      if (t.epoch===epoch) continue;
      const dx=a.x-t.x,dz=a.z-t.z;
      // Reject a teleport, a changed deck, a gap or a new track.
      const ok=t.epoch===epoch-1 && t.id===a.npc?.uuid && dx*dx+dz*dz<=36*dt*dt && Math.abs(a.y-t.y)<1;
      t.id=a.npc?.uuid;
      // Use last tick's closest oncoming vehicle. Turning and relaxing
      // follow simulation time, even if several views read the same face.
      if (!ok) { t.look=0; t.cross=0; }
      else {
        const alert=t.eta<Infinity;
        const amount=alert?t.angle:0;
        t.look+=(amount-t.look)*(1-Math.exp(-dt*(alert?8:4)));
        t.cross=Math.max(0,t.cross-dt);
      }
      if (a.lrT!=null && a.lrT!==t.lrT) t.cross=1.35;
      t.lrT=a.lrT;
      t.eta=Infinity;
      t.yaw=a.yaw;
      t.vx=ok?dx/dt:0;
      t.vz=ok?dz/dt:0;
      t.x=a.x; t.y=a.y; t.z=a.z; t.epoch=epoch;
      const idx=key(Math.floor(a.x/span),Math.floor(a.z/span));
      let list=cells.get(idx);
      if (!list) {
        list=bins[used]??=[];
        used++;
        list.length=0;
        cells.set(idx,list);
      }
      list.push(t);
      west=Math.min(west,t.x); east=Math.max(east,t.x);
      north=Math.min(north,t.z); south=Math.max(south,t.z);
      fastest=Math.max(fastest,t.vx*t.vx+t.vz*t.vz);
      tracks++;
    }
    reachPad=Math.sqrt(fastest)*budget.horizon;
    stats.tracks=Math.max(stats.tracks,tracks);
  }
  // Follow the very same edge samples used by updateAgentPose. The car
  // may still be pulling out or approaching a stop. Start at its measured
  // position, following changes to the lane without snapping to its centre.
  // No navigation calls, future edges, edits to the car, or per-car arrays.
  const sample=new Float64Array(6);
  const path=new Float64Array(4*32);
  let sampleEdge,ownOffset;
  function trace(a,reach) {
    const m=a.motion,e=a.edge,s=m[0];
    if (!(reach>.01) || !sampleEdge || !ownOffset || !e.pts || !e.cumLen || !(s>=0 && s<e.L) ||
        !Number.isFinite(a.lo) || a.cv || a.swT>0 || (a._le && a._le!==e)) return 0;
    if (e.cumLen.length<=2 && !e.ys && !e.j0 && !e.j1 && !e.hd &&
        !e.crA && !e.clA && !e.taperEnd && !e.forkStart && !e.forkEnd) return 0;
    const nominal=ownOffset(a,e,s);
    if (!Number.isFinite(nominal)) return 0;
    sample[0]=s;
    sampleEdge(e,sample,sample);
    if (Math.abs(m[4]-(sample[0]-sample[3]*a.lo))>1 ||
        Math.abs(m[6]-(sample[1]+sample[2]*a.lo))>1) return 0;
    const lift=e.ys?m[5]-sample[4]:0;
    path[0]=m[4]; path[1]=m[5]; path[2]=m[6]; path[3]=0;
    const end=Math.min(e.L-s,reach);
    // More samples in the more capable profiles. Keep corner points, even
    // if the incoming and outgoing pieces have very different lengths.
    const step=budget.level===3?2.5:budget.level===2?3.5:4.5;
    let i=4,d=0,j=1;
    while (d<end) {
      while (j<e.cumLen.length && e.cumLen[j]<=s+d+.01) j++;
      const corner=j<e.cumLen.length?e.cumLen[j]-s:end;
      // Reserve enough samples for the entire visible range on dense data.
      const left=(path.length-i)/4;
      d=left<=1?end:Math.min(end,d+step,left>Math.ceil((end-d)/step)?corner:end);
      sample[0]=s+d;
      sampleEdge(e,sample,sample);
      const offset=a.lo+(ownOffset(a,e,s+d)-nominal);
      const x=sample[0]-sample[3]*offset,z=sample[1]+sample[2]*offset;
      const y=e.ys?sample[4]+lift:m[5];
      if (!Number.isFinite(x+y+z) || Math.hypot(x-path[i-4],z-path[i-2])>2*(d-path[i-1])+1) return 0;
      path[i++]=x; path[i++]=y; path[i++]=z; path[i++]=d;
    }
    stats.paths++;
    return i;
  }
  // Intersect a walking track with the front and rear of the vehicle
  // during each part of the actual lane, including motion along the road.
  function meet(t,n,speed,half,width) {
    for (let i=4;i<n;i+=4) {
      const ux=path[i]-path[i-4],uz=path[i+2]-path[i-2],len=Math.hypot(ux,uz);
      if (len<.01) continue;
      const fx=ux/len,fz=uz/len;
      const begin=path[i-1]/speed,end=path[i+3]/speed;
      const dx=t.x-path[i-4],dz=t.z-path[i-2];
      const along=dx*fx+dz*fz,forward=t.vx*fx+t.vz*fz;
      if (i===4 && along<=0) continue;
      const closing=len/(end-begin)-forward;
      const at=along+begin*forward;
      if (closing<=.1 || at < -half || at>len+half-forward*(end-begin)) continue;
      const eta=begin+Math.max(0,(at-half)/closing);
      if (eta>budget.horizon) continue;
      const leave=Math.min(end,begin+(at+half)/closing);
      const across=dx*fz-dz*fx,sideways=t.vx*fz-t.vz*fx;
      const near=across+sideways*Math.max(0,eta-.35);
      const far=across+sideways*Math.min(budget.horizon,leave+.35);
      if (near*far>0 && Math.min(Math.abs(near),Math.abs(far))>width) continue;
      const y=path[i-3]+(path[i+1]-path[i-3])*Math.max(0,Math.min(1,(at+forward*(eta-begin))/len));
      if (Math.abs(t.y-y)<=1.65) return eta;
    }
    return Infinity;
  }
  // Anticipate pedestrians moving into the lane. Intersect their measured
  // motion with the swept width of the vehicle at the time it will pass.
  // This only lowers an existing target speed. Signal phases, following
  // distance, right of way and the actual brakes stay in the original loop.
  function approach(a,limit) {
    if (!cells.size || !(limit>0) || a.pursuit || a.sr || !a.edge) return limit;
    const m=a.motion, x=m[4],y=m[5],z=m[6],fx=m[7],fz=m[8];
    const speed=Math.max(m[1],Math.min(3,limit));
    const half=a.len*.5, width=a.wid*.5+.48;
    if (!(speed>0 && Math.abs(fx*fx+fz*fz-1)<.01) || !Number.isFinite(x+y+z+half+width)) return limit;
    stats.queries++;
    // Never extend into another edge. On a simple straight road, or a
    // source without the sampler, retain the original tangent calculation.
    const range=Math.min(55,speed*budget.horizon+half+1,a.edge.L-m[0]+half);
    if (!(range>0)) return limit;
    // Distant vehicles must not sample roads for an empty neighbourhood.
    const padding=width+half+reachPad;
    const radius=range+padding+Math.abs(a.lo||0)+Math.abs(a.edge.w||0)+2;
    if (x<west-radius || x>east+radius || z<north-radius || z>south+radius) return limit;
    const n=trace(a,range-half);
    let x0=x,x1=x,z0=z,z1=z;
    if (n) {
      for (let i=4;i<n;i+=4) {
        x0=Math.min(x0,path[i]); x1=Math.max(x1,path[i]);
        z0=Math.min(z0,path[i+2]); z1=Math.max(z1,path[i+2]);
      }
    } else {
      x0=Math.min(x,x+range*fx); x1=Math.max(x,x+range*fx);
      z0=Math.min(z,z+range*fz); z1=Math.max(z,z+range*fz);
    }
    const pad=n?padding:width+reachPad;
    const ax=Math.floor((x0-pad)/span),bx=Math.floor((x1+pad)/span);
    const az=Math.floor((z0-pad)/span),bz=Math.floor((z1+pad)/span);
    let target=limit;
    for (let i=ax;i<=bx;i++) for(let j=az;j<=bz;j++) {
      const list=cells.get(key(i,j));
      if (!list) continue;
      for (const t of list) {
        stats.candidates++;
        let eta,gap;
        const dx=t.x-x,dz=t.z-z;
        if (n) {
          if (t.x<x0-pad || t.x>x1+pad || t.z<z0-pad || t.z>z1+pad) continue;
          eta=meet(t,n,speed,half,width);
          if (!Number.isFinite(eta)) continue;
          gap=eta*speed;
        } else {
          if (Math.abs(t.y-y)>1.65) continue;
          const along=dx*fx+dz*fz,across=dx*fz-dz*fx;
          if (along<=0 || along>range) continue;
          const closing=speed-t.vx*fx-t.vz*fz;
          if (!(closing>.1)) continue;
          eta=Math.max(0,(along-half)/closing);
          if (eta>budget.horizon) continue;
          const sideways=t.vx*fz-t.vz*fx;
          const near=across+sideways*Math.max(0,eta-.35);
          const far=across+sideways*Math.min(budget.horizon,eta+a.len/closing+.35);
          if (near*far>0 && Math.min(Math.abs(near),Math.abs(far))>width) continue;
          gap=along-half;
        }
        if (m[1]>1.5 && eta<2 && eta<t.eta && dx*dx+dz*dz<400 && Number.isFinite(t.yaw)) {
          const angle=Math.atan2(-dx,-dz)-t.yaw;
          const local=Math.atan2(Math.sin(angle),Math.cos(angle));
          if (Math.abs(local)<2.1) {
            t.angle=Math.max(-.92,Math.min(.92,local));
            t.eta=eta;
            stats.risks++;
          }
        }
        // Allow 1.4 m at rest, reaction time and 2.4 m/s² comfortable deceleration.
        const free=gap-1.4-Math.max(0,m[1])*.45;
        target=Math.min(target,Math.sqrt(4.8*Math.max(0,free)));
      }
    }
    if (target<limit) { stats.slowed++; if (target===0) stats.stops++; }
    return target;
  }
  const minds=new Map();
  // Keep the game's actual pose. Let a recent local observation colour
  // a neutral expression for a moment. Never accumulate changes on the
  // actor, and never redirect a turn, a greeting or a held conversation.
  const gestures=new WeakMap();
  function react(actor,time,head,posture,smile) {
    const id=actor.npc?.uuid,row=minds.get(id);
    if (!Number.isFinite(time) || actor.ab || actor.kdT>0 || actor.sit ||
        actor.wv>0 || actor.say || actor.chat || actor.nodWeight>0 || actor.gaitMode<0 ||
        Math.abs(smile)>=.65 || Math.abs(head)>.32) {
      gestures.delete(actor);
      return;
    }
    const t=history.get(actor);
    if (t?.epoch===epoch && t.id===id && Math.abs(t.look)>.006 && !t.cross &&
        !actor.gesture && !actor.wsPh && !actor.st?.peer) {
      const weight=(1-Math.abs(head)/.32)*(1-Math.abs(smile)/.65);
      return [head+t.look*weight,posture,smile];
    }
    if (!row) { gestures.delete(actor); return; }
    let ref=gestures.get(actor);
    if (!ref || ref.id!==id || ref.cue!==row.cue || time<ref.start) {
      ref={id,cue:row.cue,start:time};
      gestures.set(actor,ref);
    }
    const age=time-ref.start;
    if (age>=3.6) return;
    const fade=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
    const weight=fade(age/.5)*fade((3.6-age)/1.4);
    const q=posture;
    let yaw=0,bend=0,expression=0;
    switch(row.cue) {
      case 'wait':
        if (!actor.xg) return;
        yaw=.24*Math.sin(2.4*age);
        break;
      case 'fam': case 'sch': case 'nb': case 'cow':
        expression=.26;
        break;
      case 'meal': case 'rest': expression=.11;break;
      case 'shift': case 'class': case 'leave':
        yaw=.11*Math.sin(3.1*age);
        break;
      case 'hungry': expression=-.105;break;
      case 'tired':
        expression=-.18;
        // The posture encoding changes sign at .5. Avoid crossing
        // that discontinuity or interfering with a strong lean.
        bend=q<.5?Math.min(.11,.5-q)*.95:Math.min(.105,1-q);
        break;
      default:return;
    }
    const freedom=weight*(1-Math.abs(smile)/.65);
    return [head+yaw*weight*(1-Math.abs(head)/.32),q+bend*freedom,smile+expression*freedom];
  }
  function recall(id,text,english) {
    const row=minds.get(id);
    if (!row || typeof text!=='string' || text.length>56) return;
    // Only answer a direct question about the current thought. A reply
    // comes from witnessed events, never from a prompt or generated text.
    if (!/^(?:(?:지금\s*)?(?:무슨|어떤)\s*생각\s*(?:중|해|하세요|중이에|하고\s*(?:있어|계세요))?(?:요|세요)?|what(?:'s| is) on your mind|what are you thinking(?: about)?)[?!. ]*$/i.test(text.trim())) return;
    return english?row.en:'“'+row.line+'” 하는 생각이 들었어요.';
  }
  globalThis.__koopDetail=Object.freeze({budget,stats,frame,approach,minds,recall,react,calendar:{},
    count:(kind,count)=>kinds.has(kind)?Math.round(count*budget.cars):count});
}

export async function attachDetail(page,url,budget) {
  if (!budget.level) return;
  if (!/^http:\/\/127\.0\.0\.1:\d+\/$/.test(url)) throw Error('Expected loopback');
  await page.addInitScript(installDetail,{origin:new URL(url).origin,budget});
}
