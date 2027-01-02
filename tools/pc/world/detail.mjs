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
  const stats={ticks:0,tracks:0,queries:0,candidates:0,slowed:0,stops:0,paths:0,risks:0,
    encounters:0,neighbours:0};
  const history=new WeakMap(), cells=new Map(), bins=[];
  const span=12, key=(x,z)=>x*1048576+z;
  let used=0, epoch=0,west,east,north,south,reachPad;
  // One recent fall during player contact. Read it on the existing
  // pedestrian pass, even though the fallen person has no traffic track.
  let fallen=null,contact=null;
  function frame(npc,dt,sample,offset) {
    fallen=contact=null;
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
    // Apply the small lean in radians. Posture has separate encodings
    // for bending forward and back. Preserve authored nods and laughter.
    if (a.nodWeight>0 || a.lauW>0 || Math.abs(head)>.95 || Math.abs(smile)>=.65) return;
    const lean=posture<.5?-posture*.14:(posture-.5)*.44;
    const tilt=lean+last.bend;
    const q=last.bend===0?posture:tilt<0?Math.min(.49,-tilt/.14):Math.min(.99,.5+tilt/.44);
    return [head+last.yaw*(1-Math.abs(head)/.95),q,smile+last.joy*(1-Math.abs(smile)/.65)];
  }
  function react(actor,time,head,posture,smile,viewer,owner) {
    const id=actor.npc?.uuid,row=minds.get(id);
    const t=history.get(actor);
    const alert=t?.epoch===epoch && t.id===id && (Math.abs(t.look)>.006 || t.cross>0);
    if (budget.level>=2 && viewer && Number.isFinite(time) && !alert) {
      const answer=exchange(actor,time,head,posture,smile,viewer,owner);
      if (answer) {
        if (t) t.passing=null;
        gestures.delete(actor);
        return answer;
      }
    } else exchanges.delete(actor);
    if (!Number.isFinite(time) || actor.ab || actor.kdT>0 || actor.sit ||
        actor.wv>0 || actor.say || actor.chat || actor.nodWeight>0 || actor.gaitMode<0 ||
        Math.abs(smile)>=.65 || Math.abs(head)>.32) {
      if (t) t.passing=null;
      gestures.delete(actor);
      return;
    }
    if (t?.epoch===epoch && t.id===id && budget.level>=2) {
      if (alert || !viewer || occupied(actor) || actor.shv || actor.xg || actor.st?.peer ||
          actor.talkT>0 || actor.lauW>0 || actor.gaitMode===2) t.passing=null;
      else {
        const glance=passing(t,time,viewer,owner,head,posture,smile);
        if (glance) return glance;
      }
    }
    if (alert && !t.cross && !occupied(actor) && !actor.xg && !actor.st?.peer) {
      const weight=(1-Math.abs(head)/.32)*(1-Math.abs(smile)/.65);
      return [head+t.look*weight,posture,smile];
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
  globalThis.__koopDetail=Object.freeze({budget,stats,frame,approach,minds,recall,react,calendar:{},
    count:(kind,count)=>kinds.has(kind)?Math.round(count*budget.cars):count});
}

export async function attachDetail(page,url,budget) {
  if (!budget.level) return;
  if (!/^http:\/\/127\.0\.0\.1:\d+\/$/.test(url)) throw Error('Expected loopback');
  await page.addInitScript(installDetail,{origin:new URL(url).origin,budget});
}
