// Simulation work is independent of UE's graphics settings. These modules
// live outside the production browser build, including the look-ahead grid.
import { availableParallelism, totalmem } from 'node:os';

export function profile(name='auto',threads=availableParallelism(),memory=totalmem()) {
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
  const stats={ticks:0,tracks:0,queries:0,candidates:0,slowed:0,stops:0};
  const history=new WeakMap(), cells=new Map(), bins=[];
  const span=12, key=(x,z)=>x*1048576+z;
  let used=0, epoch=0;
  function frame(npc,dt) {
    stats.ticks++;
    cells.clear();
    used=0;
    epoch++;
    if (!npc || !(dt>0 && dt<=.2)) return;
    let tracks=0;
    for (const group of [npc.active,npc.crowd]) for (const a of group||[]) {
      if (!a || a.ab || a.sit || a.kdT>0 || !Number.isFinite(a.x+a.y+a.z)) continue;
      let t=history.get(a);
      if (!t) history.set(a,t={});
      if (t.epoch===epoch) continue;
      const dx=a.x-t.x,dz=a.z-t.z;
      // Reject a teleport, a changed deck, a gap or a new track.
      const ok=t.epoch===epoch-1 && dx*dx+dz*dz<=36*dt*dt && Math.abs(a.y-t.y)<1;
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
      tracks++;
    }
    stats.tracks=Math.max(stats.tracks,tracks);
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
    // A tangent is reliable only on the current road. Do not brake for
    // someone beyond a turn, on an elevated walk or behind the vehicle.
    const range=Math.min(55,speed*budget.horizon+half+1,a.edge.L-m[0]+half);
    if (!(range>0)) return limit;
    const endX=x+range*fx,endZ=z+range*fz,pad=width+Math.min(12,4*budget.horizon);
    const ax=Math.floor((Math.min(x,endX)-pad)/span),bx=Math.floor((Math.max(x,endX)+pad)/span);
    const az=Math.floor((Math.min(z,endZ)-pad)/span),bz=Math.floor((Math.max(z,endZ)+pad)/span);
    let target=limit;
    for (let i=ax;i<=bx;i++) for(let j=az;j<=bz;j++) {
      const list=cells.get(key(i,j));
      if (!list) continue;
      for (const t of list) {
        stats.candidates++;
        if (Math.abs(t.y-y)>1.65) continue;
        const dx=t.x-x,dz=t.z-z, along=dx*fx+dz*fz, across=dx*fz-dz*fx;
        if (along<=0 || along>range) continue;
        const closing=speed-t.vx*fx-t.vz*fz;
        if (!(closing>.1)) continue;
        const eta=Math.max(0,(along-half)/closing);
        if (eta>budget.horizon) continue;
        const sideways=t.vx*fz-t.vz*fx;
        const near=across+sideways*Math.max(0,eta-.35);
        const far=across+sideways*Math.min(budget.horizon,eta+a.len/closing+.35);
        if (near*far>0 && Math.min(Math.abs(near),Math.abs(far))>width) continue;
        // Allow 1.4 m at rest, reaction time and 2.4 m/s² comfortable deceleration.
        const free=along-half-1.4-Math.max(0,m[1])*.45;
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
    if (!row || !Number.isFinite(time) || actor.ab || actor.kdT>0 || actor.sit ||
        actor.wv>0 || actor.say || actor.chat || actor.nodWeight>0 || actor.gaitMode<0 ||
        Math.abs(smile)>=.65 || Math.abs(head)>.32) {
      gestures.delete(actor);
      return;
    }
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
