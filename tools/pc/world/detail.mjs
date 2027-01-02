// Simulation work is independent of UE's graphics settings. These modules
// live outside the production browser build, including the look-ahead grid.
import { availableParallelism, totalmem } from 'node:os';
import { STY } from '../../../public/npc/walk-style.js';
import { installConversations,cues } from './conversations.mjs';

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
  const stats={ticks:0,tracks:0,queries:0,candidates:0,slowed:0,stops:0,paths:0,risks:0,
    encounters:0,neighbours:0};
  const history=new WeakMap(), cells=new Map(), bins=[];
  const span=12, key=(x,z)=>x*1048576+z;
  let used=0, epoch=0,west,east,north,south,reachPad;
  // Resolve the actual neighbour chosen by pedestrianFlow.steer. A
  // stroller, street prop or far-crowd proxy has no speaking partner here.
  const walkers=budget.level>=2 ? new WeakMap() : null;
  let clock=0;
  // Read even a fallen pedestrian who no longer has a traffic track.
  let fallen=null,contact=null;
  function frame(npc,dt,sample,offset) {
    if (stepping?.size) stepping.clear();
    if (aside?.size) aside.clear();
    fallen=contact=null;
    stats.ticks++;
    sampleEdge=sample;
    ownOffset=offset;
    // An empty district must not retain old tracks (and the walker
    // chains they point to) in bins we no longer visit.
    for (let i=0;i<used;i++) bins[i].length=0;
    cells.clear();
    used=0;
    epoch++;
    if (!npc || !(dt>0 && dt<=.2)) return;
    clock+=dt;
    west=north=Infinity;
    east=south=-Infinity;
    let tracks=0,fastest=0;
    for (const group of [npc.active,npc.crowd]) for (const a of group||[]) {
      if (!a || a.ab || a.sit || !Number.isFinite(a.x+a.y+a.z)) continue;
      if (a.kdT>0) {
        if (budget.level>=2 && a.shv?.fall && Number.isFinite(a.shv.t) && a.npc?.uuid && (!contact || a.shv.t<contact.t)) {
          fallen=a;
          contact=a.shv;
        }
        continue;
      }
      let t=history.get(a);
      if (!t) history.set(a,t={});
      if (t.epoch===epoch) continue;
      const dx=a.x-t.x,dz=a.z-t.z;
      // Reject a teleport, a changed deck, a gap or a new track.
      const ok=t.epoch===epoch-1 && t.id===a.npc?.uuid && dx*dx+dz*dz<=36*dt*dt && Math.abs(a.y-t.y)<1;
      if (walkers) {
        if (!ok || t.walk!==a._walk) {
          if (t.pass) t.pass.over=true;
          t.behind=null;
          t.nextPass=t.epoch ? clock+.35 : 0;
          if (a._walk) walkers.set(a._walk,a);
          t.walk=a._walk;
        }
        if (t.pass && (t.pass.over || clock-t.pass.start>1.3)) t.pass=null;
      }
      t.id=a.npc?.uuid;
      // Use last tick's closest oncoming vehicle. Turning and relaxing
      // follow simulation time, even if several views read the same face.
      if (!ok) { t.look=0; t.cross=0; t.passing=null; }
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
      t.walker=budget.level>=2 && ok && t.id && !occupied(a) && !a.shv && !a.chat &&
        !a.say && !a.xg && !a.st?.peer && !(a.talkT>0 || a.nodWeight>0 || a.lauW>0);
      t.vx=ok?dx/dt:0;
      t.vz=ok?dz/dt:0;
      t.x=a.x; t.y=a.y; t.z=a.z; t.epoch=epoch;
      if (walkers && ok && (a._rd===2 || a._rd===10)) atOpening(a,a._rd===2);
      const idx=key(Math.floor(a.x/span),Math.floor(a.z/span));
      let list=cells.get(idx);
      if (!list) {
        list=bins[used]??=[];
        used++;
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
  // Clip relative motion in lane coordinates to one bounded interval.
  // Giving the pedestrian 350 ms of lateral uncertainty never extends
  // the vehicle's path past a junction or into another deck.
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
      if (closing<=.1 || at < -half) continue;
      let enter=Math.max(begin,begin+(at-half)/closing);
      let leave=Math.min(end,budget.horizon,begin+(at+half)/closing);
      if (leave<enter) continue;
      const across=dx*fz-dz*fx,sideways=t.vx*fz-t.vz*fx;
      if (Math.abs(sideways)<1e-6) {
        if (Math.abs(across)>width) continue;
      } else {
        const centre=-across/sideways,radius=width/Math.abs(sideways);
        if (centre+radius<0 || centre-radius>budget.horizon) continue;
        enter=Math.max(enter,centre-radius-.35);
        leave=Math.min(leave,centre+radius+.35);
        if (leave<enter) continue;
      }
      const dy=path[i+1]-path[i-3],h=t.y-path[i-3];
      if (h<Math.min(0,dy)-1.65 || h>Math.max(0,dy)+1.65) continue;
      // Compare against the road under the pedestrian, including a
      // moving pedestrian on a sloping span, not the vehicle's centre.
      if (Math.abs(dy)>1e-6) {
        const lo=Math.min((h-1.65)*len/dy,(h+1.65)*len/dy);
        const hi=Math.max((h-1.65)*len/dy,(h+1.65)*len/dy);
        if (Math.abs(forward)<1e-6) {
          if ((lo>0 && along<lo) || (hi<len && along>hi)) continue;
        } else {
          if (lo>0) {
            const hit=(lo-along)/forward;
            if (forward>0) enter=Math.max(enter,hit);
            else leave=Math.min(leave,hit);
          }
          if (hi<len) {
            const hit=(hi-along)/forward;
            if (forward>0) leave=Math.min(leave,hit);
            else enter=Math.max(enter,hit);
          }
          if (leave<enter) continue;
        }
      }
      return enter;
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
    const range=Math.min(55-half,speed*budget.horizon,a.edge.L-m[0]);
    if (!(range>0)) return limit;
    // Distant vehicles must not sample roads for an empty neighbourhood.
    const padding=width+half+reachPad;
    const radius=range+padding+Math.abs(a.lo||0)+Math.abs(a.edge.w||0)+2;
    if (x<west-radius || x>east+radius || z<north-radius || z>south+radius) return limit;
    let n=trace(a,range);
    if (!n) {
      path[0]=x; path[1]=y; path[2]=z; path[3]=0;
      path[4]=x+range*fx; path[5]=y; path[6]=z+range*fz; path[7]=range;
      n=8;
    }
    let x0=x,x1=x,z0=z,z1=z;
    for (let i=4;i<n;i+=4) {
      x0=Math.min(x0,path[i]); x1=Math.max(x1,path[i]);
      z0=Math.min(z0,path[i+2]); z1=Math.max(z1,path[i+2]);
    }
    const pad=padding;
    const ax=Math.floor((x0-pad)/span),bx=Math.floor((x1+pad)/span);
    const az=Math.floor((z0-pad)/span),bz=Math.floor((z1+pad)/span);
    let target=limit;
    for (let i=ax;i<=bx;i++) for(let j=az;j<=bz;j++) {
      const list=cells.get(key(i,j));
      if (!list) continue;
      for (const t of list) {
        stats.candidates++;
        if (t.x<x0-pad || t.x>x1+pad || t.z<z0-pad || t.z>z1+pad) continue;
        const eta=meet(t,n,speed,half,width);
        if (!Number.isFinite(eta)) continue;
        const gap=eta*speed;
        const dx=t.x-x,dz=t.z-z;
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
  // Read only the partner already selected by the game. Keep all timing
  // here, outside citizen records, and never sample the content of a line.
  const exchanges=new WeakMap();
  const reach2=budget.level===3 ? 24*24 : 12*12;
  const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  const pulse=(age,start,len)=>smooth(1-Math.abs((age-start)*2/len-1));
  const occupied=a=>a.ab || a.kdT>0 || a.sit || a.wv>0 || a.gaitMode<0 || a.grT>0 ||
    a.gesture && a.gesture!=='none' || a.wsPh || a.re || a._crossWalk || a.act;
  // Posture has separate encodings for bending forward and back.
  // Add a small lean in radians, leaving an untouched pose bit for bit.
  function tiltPose(posture,amount) {
    if (!amount) return posture;
    const tilt=(posture<.5 ? -posture*.14 : (posture-.5)*.44)+amount;
    return tilt<0 ? Math.min(.49,-tilt/.14) : Math.min(.99,.5+tilt/.44);
  }
  // A close pass merits a short glance before people reach one another.
  // Reuse the traffic grid. No contacts, steering commands or relationships
  // are created. Near a packed platform skip the search as a whole, so the
  // result cannot depend on the order of a truncated list.
  function passing(t,time,viewer,owner,head,posture,smile) {
    if (!t.walker || t.id===owner || !Number.isFinite(t.yaw) ||
        (t.x-viewer.x)**2+(t.z-viewer.z)**2>=reach2 || Math.abs(t.y-viewer.y)>1.6 ||
        t.vx*t.vx+t.vz*t.vz<.09 || t.eta<Infinity) {
      t.passing=null;
      return;
    }
    let last=t.passing;
    if (last && (owner!==last.owner || time<last.at || time-last.at>.45)) last=t.passing=null;
    if (!last || last.epoch!==epoch) {
      const delta=last?time-last.at:0;
      if (!last) last=t.passing={owner,yaw:0,until:0,rest:0};
      let target=0;
      if (time>=last.rest || time<last.until) {
        const radius=3.5;
        const ax=Math.floor((t.x-radius)/span),bx=Math.floor((t.x+radius)/span);
        const az=Math.floor((t.z-radius)/span),bz=Math.floor((t.z+radius)/span);
        let count=0,best=Infinity,peer;
        const fx=Math.sin(t.yaw),fz=Math.cos(t.yaw);
        for (let i=ax;i<=bx;i++) for (let j=az;j<=bz;j++) count+=cells.get(key(i,j))?.length??0;
        if (count<=(budget.level===3?96:48)) {
          for (let i=ax;i<=bx;i++) for (let j=az;j<=bz;j++) {
            const list=cells.get(key(i,j));
            if (!list) continue;
            for (const b of list) {
              stats.neighbours++;
              if (!b.walker || b.id===t.id || b.id===owner || Math.abs(b.y-t.y)>.6 ||
                  b.vx*b.vx+b.vz*b.vz<.09 || b.cross || b.eta<Infinity) continue;
              const x=b.x-t.x,z=b.z-t.z,d2=x*x+z*z;
              if (d2<.25 || d2>radius*radius || x*fx+z*fz<.26*Math.sqrt(d2)) continue;
              const vx=b.vx-t.vx,vz=b.vz-t.vz,v2=vx*vx+vz*vz;
              if (v2<.64) continue;
              const eta=-(x*vx+z*vz)/v2;
              if (eta<.08 || eta>1.55) continue;
              const miss=(x+eta*vx)**2+(z+eta*vz)**2;
              if (miss>1.15**2 || (time<last.until && b.id!==last.peer)) continue;
              const score=miss+.34*eta;
              if (score>best || (score===best && b.id>=peer.id)) continue;
              best=score;
              peer=b;
            }
          }
        }
        if (peer) {
          if (time>=last.rest) {
            stats.encounters++;
            last.peer=peer.id;
            last.until=time+.74;
            last.rest=time+1.9;
          }
          const x=peer.x-t.x,z=peer.z-t.z;
          const angle=Math.atan2(x*fz-z*fx,x*fx+z*fz);
          target=Math.max(-.54,Math.min(.54,angle))*.84*smooth((last.until-time)/.22);
        }
      }
      last.yaw+=(target-last.yaw)*(1-Math.exp(-delta*(target?10:7)));
      last.at=time;
      last.epoch=epoch;
    }
    if (Math.abs(last.yaw)>.006)
      return [head+last.yaw*(1-Math.abs(head)/.32),posture,smile];
  }
  function exchange(a,time,head,posture,smile,viewer,owner) {
    const id=a.npc?.uuid;
    const talking=a.talkT>0 && a.w;
    const free=!(a.talkT>0) && !a.chat && !a.say && !a.shv;
    const yielding=free && (a.ntX||0)**2+(a.ntZ||0)**2>.025;
    const witness=free && !yielding && fallen && !fallen.ab && fallen.kdT>0 &&
      fallen.shv===contact && !!fallen.npc?.uuid;
    const peer=talking || (yielding && viewer) || (witness && fallen);
    const other=talking && peer!==viewer;
    let last=exchanges.get(a);
    if (!peer && !last) return;
    const dx=a.x-viewer.x,dz=a.z-viewer.z;
    if (!id || id===owner || !(dx*dx+dz*dz<reach2) || Math.abs(a.y-viewer.y)>2 ||
        occupied(a) || a.xg || a.gaitMode===2 || a.st?.peer || !Number.isFinite(a.yaw) ||
        (other && (peer===a || !peer.npc?.uuid || peer.w!==a || !(peer.talkT>0) || occupied(peer)))) {
      if (last) exchanges.delete(a);
      return;
    }
    // The shader clock is wall time. Local playback and the walkers
    // can advance several steps between renders, or pause together.
    const now=globalThis.__seoulsim?.so?.t;
    if (Number.isFinite(now)) time=now;
    // Identities may change in place during a body switch. A new session,
    // a time wrap or a gap in sampling must not replay a stranger's reply.
    if (last && (last.id!==id || last.owner!==owner || time<last.at || time-last.at>1)) {
      exchanges.delete(a);
      if (!peer) return;
      last=null;
    }
    let yaw=0,bend=0,joy=0;
    if (peer) {
      const x=peer.x-a.x,z=peer.z-a.z,d2=x*x+z*z;
      const range=witness ? 3.5 : yielding ? 4 : 5;
      if (!(d2>.04 && d2<range*range && Math.abs(peer.y-a.y)<(witness ? .85 : 1.35))) {
        if (last) exchanges.delete(a);
        return;
      }
      const angle=Math.atan2(x,z)-a.yaw,turn=Math.atan2(Math.sin(angle),Math.cos(angle));
      if (Math.abs(turn)>(witness ? 1.4 : 1.9)) {
        exchanges.delete(a);
        return;
      }
      const key=peer===viewer ? null : peer.npc.uuid;
      const role=witness ? (peer.shv.held ? 'help' : 'fall') : yielding ? 'pass' : a.say ? 'speak' : 'listen';
      if (!last || last.peer!==key) {
        last={id,owner,peer:key,start:time,at:time,yaw:0,bend:0,joy:0};
        exchanges.set(a,last);
      }
      if (last.role!==role) { last.role=role; last.start=time; last.reply=-Infinity; }
      const age=time-last.start, seed=(a.hs0>>>0)%13/13;
      // A short look at a passer they actually make room for. In a
      // conversation look aside briefly to think, then meet the other
      // person's eyes again. Timing and amplitudes are estimates.
      const target=Math.max(-.87,Math.min(.87,turn));
      if (witness) {
        // Only the actual helping hand releases the concerned look.
        // Use contact time so arriving late never replays the fall.
        const helped=role==='help';
        const k=helped ? pulse(age,0,.95) : pulse(peer.shv.t,.07+seed*.22,2.3);
        yaw=(target-head)*(helped ? .42 : .8)*k;
        bend=(helped ? .035 : .085)*k;
        if (!helped) joy=-.32*k;
      } else if (yielding) {
        const k=pulse(age,.04,1.15);
        yaw=(target-head)*.66*k;
        bend=-.036*k;
      } else {
        const speaking=role==='speak';
        const beat=pulse(age,speaking ? .08 : .42+seed*.25,speaking ? .54 : .72);
        const glance=pulse(age,1.1+seed*.6,.85);
        yaw=(target-head)*(speaking ? .32 : .48)+(seed<.5?-1:1)*glance*(speaking ? .18 : .065);
        bend=(speaking ? .029 : .055)*beat;
        // A listener can return a smile or a laugh, never force one
        // during an argument. The speaker sees a quieter response.
        const laughing=other && peer.lauW>.05;
        if (laughing && !last.laughing) last.reply=time;
        last.laughing=laughing;
        const reply=pulse(time-last.reply,.18+seed*.16,1.1);
        const friendly=other && (peer.mo>0 || peer.nodWeight>.05);
        if (smile>=0 && !(other && peer.mo<0)) joy=Math.max((friendly ? .18 : .08)*beat,.28*reply);
      }
    } else last.role=null;
    const follow=1-Math.exp(-(time-last.at)*(peer?10:6));
    last.at=time;
    last.yaw+=(yaw-last.yaw)*follow;
    last.bend+=(bend-last.bend)*follow;
    last.joy+=(joy-last.joy)*follow;
    if (!peer && Math.abs(last.yaw)+Math.abs(last.bend)+Math.abs(last.joy)<.002) {
      exchanges.delete(a);
      return;
    }
    // Preserve authored nods and laughter.
    if (a.nodWeight>0 || a.lauW>0 || Math.abs(head)>.95 || Math.abs(smile)>=.65) return;
    const q=tiltPose(posture,last.bend);
    return [head+last.yaw*(1-Math.abs(head)/.95),q,smile+last.joy*(1-Math.abs(smile)/.65)];
  }
  // Walkers have already chosen a passing side. Let the one making
  // room look over first and the other acknowledge it a beat later.
  // Only their local faces change. Durations and angles are estimates.
  function ready(a,t,viewer,owner) {
    return t?.epoch===epoch && t.id && t.id===a.npc?.uuid && t.id!==owner &&
      t.walk && t.walk===a._walk && !t.walk.pair && !exchanges.has(a) &&
      (a.x-viewer.x)**2+(a.z-viewer.z)**2<reach2 && Math.abs(a.y-viewer.y)<2 &&
      !occupied(a) && !a.st && !a.stall && !a.xg && !a._cp && !a._rd && !a._rb && !a.shv && !a.hH &&
      !(a.talkT>0 || a.lauW>0 || a.nodWeight>0) && !a.chat && !a.say && !a.hl &&
      !a.strl && !a._escort && !a.snack && !a.task && !a.drunk && !a.cmp &&
      (a.ntX||0)**2+(a.ntZ||0)**2<.01 && a.gaitMode===1 &&
      Number.isFinite(a.yaw) && !risk(a);
  }
  const effort=w=>1-w.scale+Math.abs(w.lean)*.6;
  // A faster walker sees the person ahead, not the other way round.
  // Look for an actual sidestep from behind, then for a closing gap.
  // Keep no extra references to either walker or the street's linked list.
  function overtaking(t,u,bx,bz,x,z) {
    const gap=x*bx+z*bz,side=x*bz-z*bx;
    if (gap>.5 && gap<1.7 && Math.abs(t.walk.lean)>.12) {
      t.behind=u.id;
      t.approach=clock;
    }
    if (t.behind!==u.id || clock-t.approach>1.5 || !(gap>0 && Math.abs(side)>.58 && Math.abs(side)<1.06)) return;
    const pace=u.vx*bx+u.vz*bz,closing=t.vx*bx+t.vz*bz-pace;
    if (pace>.58 && closing>.4 && closing<1.6 && gap<closing*.32) return Math.sign(side);
  }
  // Feet can finish a sidestep in one tick. Give the head time to
  // settle. Multiple views in a tick get the same turn.
  function glanceTurn(t,wanted) {
    const limit=1.7*(clock-t.turnAt);
    t.turnAt=clock;
    t.turn+=Math.max(-limit,Math.min(limit,wanted-t.turn));
    return t.turn;
  }
  function acknowledge(a,viewer,owner,head,posture,smile) {
    const t=history.get(a),w=a._walk;
    if (!t || !t.pass && !w?.by) return;
    let pass=t.pass;
    if (!pass) {
      if (w.by.by && w.by.by!==w || w.by.tick!==w.tick || t.nextPass>clock || !ready(a,t,viewer,owner)) return;
      const b=walkers.get(w.by),u=b && history.get(b),q=b?._walk;
      if (b===a || !u || u.pass || u.nextPass>clock || !ready(b,u,viewer,owner) ||
          t.id===u.id || w.by!==q) return;
      const x=b.x-a.x,z=b.z-a.z,d2=x*x+z*z;
      const ax=w.intentX??w.headingX,az=w.intentZ??w.headingZ;
      const bx=q.intentX??q.headingX,bz=q.intentZ??q.headingZ;
      const seed=(Math.imul(a.hs0^b.hs0,2654435761)>>>0)/4294967296;
      if (w.by.by!==w) {
        if (!(ax*bx+az*bz>.94 && Math.abs(a.y-b.y)<.35)) return;
        const side=overtaking(t,u,bx,bz,x,z);
        if (!side) return;
        t.pass=u.pass=pass={first:w,second:q,owner,start:clock,seed,side};
      } else {
        if (!(d2>.75 && d2<10 && Math.abs(a.y-b.y)<.65 &&
              ax*x+az*z>.15 && bx*x+bz*z<-.15 && ax*bx+az*bz<.25)) return;
        // A clear crossing or an oncoming walker, never just a queue.
        const diff=effort(w)-effort(q);
        if (!(Math.max(effort(w),effort(q))>.025)) return;
        const first=diff>.04 || Math.abs(diff)<=.04 && t.id<u.id ? a : b;
        const closing=(t.vx-u.vx)*x+(t.vz-u.vz)*z;
        const duration=closing>.2 ? Math.max(.70,Math.min(1.1,d2/closing)) : 1;
        t.pass=u.pass=pass={first:first._walk,second:first===a?q:w,owner,start:clock,seed,duration,
          nod:Math.abs(diff)>.15 || seed<.3};
      }
      t.turn=u.turn=0;
      t.turnAt=u.turnAt=clock;
      t.behind=u.behind=null;
      t.nextPass=u.nextPass=clock+5+seed*4;
    }
    if (pass.over) return;
    const first=pass.first===w,b=walkers.get(first?pass.second:pass.first),u=history.get(b);
    if (pass.owner!==owner || u?.pass!==pass || !ready(a,t,viewer,owner) ||
        !ready(b,u,viewer,owner) || Math.abs(a.y-b.y)>.75) {
      pass.over=true;
      return;
    }
    const age=clock-pass.start,{duration,seed}=pass;
    // The first walker's face can be turned away or absent from
    // the view. Never answer before there was a glance to see.
    if (!first && pass.seen==null) return;
    if (pass.side) {
      const p=pass.first,q=pass.second;
      // Walk records still hold the positions before the step. Both
      // people see the same gap from the new positions in this frame.
      const x=first ? b.x-a.x : a.x-b.x,z=first ? b.z-a.z : a.z-b.z;
      const gap=x*q.intentX+z*q.intentZ,side=x*q.intentZ-z*q.intentX;
      if (p.tick!==q.tick || p.by && p.by!==q || q.by && q.by!==p || Math.abs(a.y-b.y)>.4 ||
          !(p.intentX*q.intentX+p.intentZ*q.intentZ>.84 && side*pass.side>.4 && side*pass.side<1.22)) {
        pass.over=true;
        return;
      }
      // Wait until the passer comes abreast. Never answer someone who
      // stopped behind, or look back over a shoulder to follow them.
      if (!first && pass.reply==null) {
        if (gap>0 || age>.61 || age-pass.seen<.1) return;
        pass.reply=age;
      }
      const glance=first ? pulse(age,0,.5+.1*seed)*smooth((gap+.34)/.29) :
        pulse(age,pass.reply,.46+.12*seed)*smooth((.05-gap)/.12);
      // Keep an existing expression and yield to the walker's own gaze.
      const weight=glance*smooth((.36-Math.abs(head))/.19)*smooth((.5-Math.abs(smile))/.2);
      if (!weight && !t.turn) return;
      if (first && weight>.03) pass.seen??=age;
      const angle=pass.side*(first ? .18+.05*seed : -.17+.04*seed);
      return [head+glanceTurn(t,(angle-head)*weight),posture,smile];
    }
    const beat=first ? 0 : Math.max(.14+seed*.13,pass.seen+.11);
    const x=b.x-a.x,z=b.z-a.z,forward=x*Math.sin(a.yaw)+z*Math.cos(a.yaw);
    const ahead=smooth((forward+.1)/.8);
    const look=pulse(age,beat,duration*.87)*ahead;
    if (!first && age<beat+.06 && effort(pass.first)>effort(w)+.12) pass.nod=true;
    const nod=pass.nod && !first ? pulse(age,beat+.06,.52)*ahead : 0;
    if (!(look || nod || t.turn) || Math.abs(head)>.75 || Math.abs(smile)>.55) return;
    if (first && look>.025) pass.seen??=age;
    const delta=Math.atan2(x,z)-a.yaw;
    const angle=Math.max(-.76,Math.min(.76,Math.atan2(Math.sin(delta),Math.cos(delta))));
    const yaw=head+glanceTurn(t,(angle-head)*look*(first ? .46 : .42));
    const q=tiltPose(posture,nod*(.043+.022*seed));
    return [yaw,q,smile+(smile<0?0:(first ? .065 : .13)*Math.max(nod,look))];
  }
  // A stop has its own small line, with one place per rider. A new
  // arrival can acknowledge the neighbour who watches them settle in.
  // Key the memory by the assigned place. Never retain a queue in a face.
  const waits=walkers && new WeakMap();
  function atRest(a,t,viewer,owner) {
    return t?.epoch===epoch && t.id && t.id===a.npc?.uuid && t.id!==owner &&
      a._rd===10 && !a._bus && a.gaitMode===0 && (a.st.x-a.x)**2+(a.st.z-a.z)**2<.04 &&
      (a.x-viewer.x)**2+(a.z-viewer.z)**2<reach2 && Math.abs(a.y-viewer.y)<2 &&
      Number.isFinite(a.yaw) && Math.cos(a.st.yaw-a.yaw)>.94 &&
      !occupied(a) && !risk(a) && !exchanges.has(a) && !a.st.peer &&
      !a.chat && !a.say && !a.shv && !a.hl && !a.task && !a.snack && !a._cp && !a.xg &&
      !a.cmp && !a._escort && !a.hH && !a.stall && !a.strl &&
      !(a.talkT>0 || a.nodWeight>0 || a.lauW>0);
  }
  function stopTurn(a,b) {
    const angle=Math.atan2(b.x-a.x,b.z-a.z)-a.yaw;
    return Math.atan2(Math.sin(angle),Math.cos(angle));
  }
  function atShelter(a,viewer,owner,head,posture,smile) {
    const place=a.st,line=place?.qk?.line,t=history.get(a);
    if (!line) return;
    if (place.qk.serving || !t || t.epoch!==epoch || !t.id || t.id!==a.npc?.uuid || t.id===owner ||
        !((a.x-viewer.x)**2+(a.z-viewer.z)**2<reach2) || Math.abs(a.y-viewer.y)>2) {
      waits.delete(place);
      return;
    }
    let s=waits.get(place);
    if (!s || s.id!==t.id || s.owner!==owner || clock-s.at>.45) {
      s={id:t.id,owner,met:-Infinity};
      waits.set(place,s);
    }
    s.at=clock;
    if (!s.still) {
      const dx=place.x-a.x,dz=place.z-a.z,d2=dx*dx+dz*dz;
      if (a.gaitMode===1 && d2<4 && d2>.04 && dx*t.vx+dz*t.vz>.12) s.walk=clock;
      if (a.gaitMode!==0 || !(d2<.04)) return;
      s.still=clock;
    }
    let pair=s.pair;
    if (!pair) {
      // Read the queue once on arrival. No polling or repeat greetings
      // from people who have been standing here all along. Allow the
      // four-second watch check on arrival to finish first.
      if (!(s.still-s.walk<.8) || clock-s.still<.25 || clock-s.still>5.6 ||
          !atRest(a,t,viewer,owner) || Math.abs(head)>.8) return;
      s.walk=undefined;
      const index=line.indexOf(a);
      if (index<0) return;
      let best=2.2*2.2,j=-1;
      for (let i=0;i<line.length;i++) {
        const b=line[i];
        if (b._rd===11) return;
        if (b===a || b.st?.qk!==place.qk || Math.abs(b.y-a.y)>.35) continue;
        const r=waits.get(b.st),d=(b.x-a.x)**2+(b.z-a.z)**2;
        if (!r || !(d>.55*.55 && d<best && clock-r.still>.6 && clock-r.at<.25 &&
            clock-r.met>5 && r.owner===owner && r.id===b.npc?.uuid && r.id!==t.id &&
            atRest(b,history.get(b),viewer,owner) && Math.abs(stopTurn(b,a))<2.12 && Math.abs(stopTurn(a,b))<2.25)) continue;
        best=d;j=i;
      }
      if (j<0) return;
      const b=line[j],r=waits.get(b.st);
      r.walk=undefined;
      s.met=r.met=clock;
      const seed=((a.hs0^b.hs0)>>>0)%17/17;
      pair=s.pair=r.pair={start:clock,lead:r.id,first:j,second:index,seed};
    }
    const first=pair.lead===t.id,b=line[first?pair.second:pair.first];
    const r=b && waits.get(b.st),age=clock-pair.start;
    if (age>1.28 || pair.over) { s.pair=null; return; }
    if (line[first?pair.first:pair.second]!==a || b?.st?.qk!==place.qk || r?.pair!==pair ||
        r.id!==b.npc?.uuid || Math.abs(b.y-a.y)>.35 || !atRest(a,t,viewer,owner) ||
        !atRest(b,history.get(b),viewer,owner) || Math.abs(head)>.84 || Math.abs(smile)>.6) {
      pair.over=true;
      return;
    }
    if (!first && pair.seen==null) return;
    const start=first ? 0 : Math.max(pair.seen+.1,.26+pair.seed*.12);
    const weight=pulse(age,start,first ? .82 : .78);
    if (!weight) return;
    const angle=stopTurn(a,b);
    const target=Math.max(-.87,Math.min(.87,angle));
    const yaw=Math.max(-.38,Math.min(.38,target-head))*weight;
    if (first && Math.abs(yaw)>.022) pair.seen??=age;
    const nod=first ? 0 : pulse(age,start+.1,.5)*(.025+.018*pair.seed);
    const pose=tiltPose(posture,nod);
    return [head+yaw,pose,smile+(smile<0 ? 0 : weight*(first ? .04 : .08))];
  }
  // Only the current frame holds actor references. Match the waiter's
  // actual detour to the passenger using the same opening, without a
  // second walk over the crowd. One acknowledgement per stop and bus.
  const stepping=walkers && new Map(),aside=walkers && new Map();
  const thanks=walkers && new WeakMap();
  function atOpening(a,leaving) {
    const place=a.st,gate=leaving?a._rb?.exit:place?.avoid;
    if (!gate || !a.npc?.uuid || !Number.isFinite(a.y) || !Number.isFinite(a.yaw) ||
        occupied(a) || risk(a)) return;
    const pair=thanks.get(gate);
    if (pair && (clock-pair.start>1.12 || pair.done ||
        a.npc.uuid!==(leaving?pair.lead:pair.reply))) return;
    if (leaving) {
      if (a.buskLift || a.pts!==a._rb.exitPath || a.vi!==1 && !(a.vi===2 && pair)) return;
    } else if (!place.side || !place.qk?.serving || a.gaitMode!==0 ||
        !((place.x-place.qx)**2+(place.z-place.qz)**2>.2**2) ||
        !((place.x-a.x)**2+(place.z-a.z)**2<.04)) return;
    if (pair) {
      const turn=leaving?'off':'wait';
      if (epoch-pair[turn]>1) { pair.done=true; return; }
      pair[turn]=epoch;
    }
    const group=leaving?stepping:aside,other=group.get(gate);
    if (other) {
      const d=(a.x-gate.x)**2+(a.z-gate.z)**2,old=(other.x-gate.x)**2+(other.z-gate.z)**2;
      if (d>old || d===old && a.npc.uuid>=other.npc.uuid) return;
    }
    group.set(gate,a);
  }
  function atDoor(a,viewer,owner,head,posture,smile) {
    const lead=a._rd===2,gate=lead?a._rb?.exit:a.st?.avoid;
    if (!gate) return;
    const rider=stepping.get(gate),neighbour=aside.get(gate);
    if (!rider || !neighbour || a!==(lead?rider:neighbour)) return;
    let pair=thanks.get(gate);
    const t=history.get(rider),u=history.get(neighbour);
    const gap=(rider.x-neighbour.x)**2+(rider.z-neighbour.z)**2;
    if (neighbour.st?.avoid!==gate || !neighbour.st.qk?.serving ||
        !atRest(neighbour,u,viewer,owner) || !t?.id || t.id!==rider.npc?.uuid || t.id===owner || t.id===u.id ||
        t.epoch!==epoch || rider.buskLift || rider._rd!==2 || rider._rb?.exit!==gate || rider.pts!==rider._rb.exitPath ||
        occupied(rider) || risk(rider) || rider.st || rider.talkT>0 || rider.chat || rider.say ||
        rider.shv || rider._cp || rider.xg || rider.nodWeight>0 || rider.task ||
        rider.hl || rider.hH || rider._escort || rider.snack || exchanges.has(rider) ||
        Math.abs(rider.y-neighbour.y)>.45 || gap<.45**2 || gap>2.6**2 ||
        !((rider.x-viewer.x)**2+(rider.z-viewer.z)**2<reach2) ||
        Math.abs(head)>.76 || Math.abs(smile)>.55) {
      if (pair) pair.done=true;
      return;
    }
    if (!pair) {
      // Let them step down first. Keep looking ahead if either person
      // would have to turn around to see the other.
      if (gap>2.1**2 || Math.abs(stopTurn(rider,neighbour))>1.48 ||
          Math.abs(stopTurn(neighbour,rider))>1.65) return;
      const seed=((rider.hs0^neighbour.hs0)>>>0)%19/19;
      pair={lead:t.id,reply:u.id,owner,start:clock,at:clock,off:epoch,wait:epoch,seed};
      thanks.set(gate,pair);
    }
    if (pair.done || pair.owner!==owner || clock-pair.at>.24 || pair.lead!==t.id || pair.reply!==u.id) {
      pair.done=true;
      return;
    }
    pair.at=clock;
    if (!lead && pair.seen==null) return;
    const age=clock-pair.start;
    const start=lead?0:Math.max(.28+.08*pair.seed,pair.seen+.11);
    const turn=stopTurn(a,lead?neighbour:rider);
    const weight=pulse(age,start,lead ? .68 : .63)*smooth((2.3-Math.abs(turn))/.72);
    if (!weight) return;
    if (lead && weight>.1) pair.seen??=age;
    const yaw=head+Math.max(-.31,Math.min(.31,turn-head))*weight;
    const tilt=tiltPose(posture,weight*(lead ? .038 : .024));
    return [yaw,tilt,smile+(smile<0?0:weight*(lead ? .055 : .08))];
  }
  function risk(actor,holdingHands=false) {
    const t=history.get(actor);
    // A routine left-right check only needs the head. An oncoming
    // vehicle still takes priority over every social pose.
    return t?.epoch===epoch && t.id===actor.npc?.uuid &&
      (Math.abs(t.look)>.006 || !holdingHands && t.cross>0);
  }
  function react(actor,time,head,posture,smile,viewer,owner) {
    const id=actor.npc?.uuid,row=minds.get(id);
    const t=history.get(actor),alert=risk(actor);
    if (budget.level>=2 && viewer && Number.isFinite(time) && !alert) {
      const answer=exchange(actor,time,head,posture,smile,viewer,owner) ||
        (actor._rd===2 || actor._rd===10) && atDoor(actor,viewer,owner,head,posture,smile) ||
        (actor._rd===10 ? atShelter(actor,viewer,owner,head,posture,smile) :
          acknowledge(actor,viewer,owner,head,posture,smile));
      if (answer) { if (t) t.passing=null; gestures.delete(actor); return answer; }
    } else {
      exchanges.delete(actor);
      if (actor._rd===10) waits?.delete(actor.st);
      const pass=history.get(actor)?.pass;
      if (pass) pass.over=true;
    }
    if (!Number.isFinite(time) || actor.ab || actor.kdT>0 || actor.sit ||
        actor.wv>0 || actor.say || actor.chat || actor.nodWeight>0 || actor.gaitMode<0 ||
        Math.abs(smile)>=.65 || Math.abs(head)>.32) {
      if (t) t.passing=null;
      gestures.delete(actor);
      return;
    }
    if (t?.epoch===epoch && t.id===id && budget.level>=2) {
      // Reciprocal steering owns the whole acknowledgement, including
      // its fade. Predict a passing glance only without a steering record.
      if (actor._walk || alert || !viewer || occupied(actor) || actor.shv || actor.xg || actor.st?.peer ||
          actor.talkT>0 || actor.lauW>0 || actor.gaitMode===2) t.passing=null;
      else {
        const glance=passing(t,time,viewer,owner,head,posture,smile);
        if (glance) return glance;
      }
    }
    if (alert && !t.cross && !occupied(actor) && !actor.xg && !actor.st?.peer) {
      const weight=(1-Math.abs(head)/.32)*(1-Math.abs(smile)/.65);
      return [head+history.get(actor).look*weight,posture,smile];
    }
    if (!row || occupied(actor) || actor.talkT>0 || actor.lauW>0) { gestures.delete(actor); return; }
    let ref=gestures.get(actor);
    if (!ref || ref.id!==id || ref.cue!==row.cue || time<ref.start) {
      ref={id,cue:row.cue,start:time};
      gestures.set(actor,ref);
    }
    const age=time-ref.start;
    if (age>=3.6) return;
    const weight=smooth(age/.5)*smooth((3.6-age)/1.4);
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
  globalThis.__koopDetail=Object.freeze({budget,stats,frame,approach,minds,recall,react,alert:risk,calendar:{},
    count:(kind,count)=>kinds.has(kind)?Math.round(count*budget.cars):count});
}

export async function attachDetail(page,url,budget) {
  if (!budget.level) return;
  if (!/^http:\/\/127\.0\.0\.1:\d+\/$/.test(url)) throw Error('Expected loopback');
  const origin=new URL(url).origin;
  await page.addInitScript(installDetail,{origin,budget});
  if (budget.level>=2) await page.addInitScript(installConversations,{origin,budget,cues,
    styles:{call:STY.call,screen:STY.screen}});
}
