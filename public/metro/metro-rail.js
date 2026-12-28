import { deckFloors } from './metro-grades.js';
import { alignment, conductorRail, fitSurface, structure } from './metro-surface.js';
import { WALK } from './metro-path.js';
import { platformFinishes } from './platform-finishes.js';

// World-space railway. Y is the carriage floor, yaw rotates local +X
// into the direction of travel. Times are seconds, lengths are metres.
export const DWELL=10, LIMIT=300/3.6, ACCEL=15;
const {sin,cos,atan2,hypot,min,max,PI}=Math;
// A track occupies -1.25 to +3.8 m about the carriage floor. The
// intermediate transfer level carries a 3.26 m tall pedestrian tunnel.
export const DECK=12, HALF_TRACKS=2.2;
// Only pair through services. At a terminal or on a one-way loop there
// may be no reverse train to put on the other side of this floor.
export function sharedIsland(station,line) {
  return platformFinishes[station.id+'/'+line]?.[0]==='N';
}
const priority=['1','2','3','4','경의중앙','경춘','수인분당','5','6','7','8','9','우이신설','신림','공항','신분당','GTX-A'];
// Relative order in station diagrams. Keep separate game decks when
// the real line is stacked by direction or shares a floor with another.
const byDepth={
  'gimpo-airport':['5','김포골드','9','공항','서해'],
  hongik:['경의중앙','2','공항'],
  'ov-174':['8','수인분당'],
  'ov-191':['수인분당','3','GTX-A']
};
export function levels(s) {
  const order=byDepth[s.id] || priority;
  const rank=id=>order.includes(id)?order.indexOf(id):order.length;
  return s.lines.slice().sort((a,b)=>structure(s,b)-structure(s,a) || rank(a)-rank(b));
}
// Local allowances (m) for sharp DEM steps near Mangwolsa, Byeollae,
// Sareung, Obin, Sinwon, Unyeon and the Hoeryong to Beomgol viaduct.
// Both directions share the same platform. Do not introduce a tunnel to clear a DEM seam.
const allowance={"osm-355172791":7.8,"osm-5884250514":6.4,"osm-2859438901":4.5,
      "osm-355172790":5.4,"osm-1793029885":5.4,"osm-5889529469":.6,
      "osm-5889529434":.85,"osm-5426080900":2.8};
const wrap=a=>atan2(sin(a),cos(a));
export const shift=(p,x,z)=>({x:p.x+cos(p.yaw)*x+sin(p.yaw)*z,
  y:p.y,z:p.z-sin(p.yaw)*x+cos(p.yaw)*z,yaw:p.yaw});

export function measure(points) {
  let length=0, prev;
  for (const p of points) {
    if (prev) length+=hypot(p.x-prev.x,p.y-prev.y,p.z-prev.z);
    p.d=length;
    prev=p;
  }
  function at(d) {
    if (d<=0) return points[0];
    if (d>=length) return points.at(-1);
    let lo=0,hi=points.length-1;
    while (hi-lo>1) {
      const mid=(lo+hi)>>1;
      if (points[mid].d<=d) lo=mid;
      else hi=mid;
    }
    const a=points[lo],b=points[hi],u=(d-a.d)/(b.d-a.d);
    const lerp=k=>a[k]+u*(b[k]-a[k]);
    return {half:a.half && lerp('half'),kind:u<.5?a.kind:b.kind,gap:a.gap && lerp('gap'),
      farX:a.gap && lerp('farX'),farZ:a.gap && lerp('farZ'),x:a.x+u*(b.x-a.x),y:a.y+u*(b.y-a.y),z:a.z+u*(b.z-a.z),
      yaw:a.yaw+u*wrap(b.yaw-a.yaw)};
  }
  return {points,length,at};
}

// Circular bends and a common tangent connect any street stair bearing
// to the platform, including entrances facing away from the tracks.
export function bends(a,b,radius,inner=true) {
  const tau=2*PI;
  let best;
  // Also try the two internal tangents. Offset parallel entrances can
  // then use a shallow S instead of making an almost complete circle.
  for(const r of [-radius,radius]) for(const q of inner ? [r,-r] : [r]) {
    const c=shift(a,r,0),e=shift(b,q,0);
    const distance=hypot(e.x-c.x,e.z-c.z);
    if(distance<Math.abs(q-r)) continue;
    const angle=atan2(e.x-c.x,e.z-c.z)-Math.asin((q-r)/(distance || 1));
    const arc=(x,k)=>Math.abs(wrap(x))<1e-8 ? 0 : ((x*Math.sign(k)%tau)+tau)%tau*radius;
    const first=arc(angle-a.yaw,r),last=arc(b.yaw-angle,q);
    const straight=Math.sqrt(max(0,distance*distance-(q-r)**2));
    const total=first+last+straight;
    if(!best || total<best.total) best={c,e,r,q,angle,first,last,straight,total};
  }
  return best;
}

export function passage(a,b,radius=4.6,inner=false) {
  const {c,e,r,q,angle,first,last,straight}=bends(a,b,radius,inner);
  const points=[{...a}];
  function part(length,sample) {
    const count=Math.ceil(length/.65);
    for(let i=1;i<=count;i++) points.push(sample(length*i/count));
  }
  part(first,d=>shift({...c,yaw:a.yaw+d/r},-r,0));
  part(straight,d=>shift({...c,yaw:angle},-r,d));
  part(last,d=>shift({...e,yaw:angle+d/q},-q,0));
  if(points.length===1) points.push({...b});
  for (let i=1;i<points.length;i++) points[i].y=a.y+(b.y-a.y)*i/(points.length-1);
  return measure(points);
}

export function speedProfile(length,limit=LIMIT) {
  const top=min(limit,Math.sqrt(ACCEL*length)), ramp=top/ACCEL;
  const duration=length/top+ramp;
  function sample(time) {
    const t=max(0,min(duration,time)),left=duration-t;
    if (t<ramp) return {distance:.5*ACCEL*t*t,speed:ACCEL*t};
    if (left<ramp) return {distance:length-.5*ACCEL*left*left,speed:ACCEL*left};
    return {distance:(t-.5*ramp)*top,speed:top};
  }
  return {duration,sample};
}

// Straight platforms, cubic centreline between them. Use the same sampled
// profile for rail meshes and odometry, including under rivers and valleys.
export function trackBetween(a,b,ground,survey) {
  const distance=hypot(a.x-b.x,a.z-b.z);
  // The stacked Seoul Station stairwell needs a longer straight lead.
  const throat=min(survey?.line==='1' && (a.id==='seoul-stn' || b.id==='seoul-stn')?72:30,distance*.12), handle=min(245,distance*.29);
  const start=shift(a,throat,0),end=shift(b,-throat,0);
  const c=shift(start,handle,0),e=shift(end,-handle,0);
  const points=[{...a},start], n=Math.ceil(distance/(survey?.spacing || 5));
  for(let i=1;i<n;i++) {
    const t=i/n,u=1-t;
    const value=k=>u*u*u*start[k]+3*t*u*u*c[k]+3*t*t*u*e[k]+t*t*t*end[k];
    const x=value('x'),z=value('z');
    points.push(survey ? survey.sample(t,x,z) :
      {x,z,y:0,yaw:0});
  }
  points.push(end,{...b});
  // Round off chord joins from the simplified survey before measuring
  // chainage. This also keeps the cab from snapping between headings.
  if (survey) for(let pass=0;pass<(survey.spacing?32:8);pass++) {
    let px=start.x,pz=start.z;
    for(let i=2;i<points.length-2;i++) {
      const p=points[i],q=points[i+1];
      const x=p.x,z=p.z;
      p.x=(px+x*2+q.x)*.25; p.z=(pz+z*2+q.z)*.25;
      px=x; pz=z;
    }
  }
  survey?.fit?.(points);
  // Ease into level platforms over at most 15% of the horizontal run.
  // On short links between different decks, shorten that easing distance
  // so the middle of the grade stays within 8% in both directions.
  const grade=.08;
  let length=0;
  for(let i=2;i<points.length-1;i++) {
    const p=points[i],prev=points[i-1];
    length+=hypot(p.x-prev.x,p.z-prev.z);
    p.d=length;
  }
  // Both directions sample the same median. Offset along its normal,
  // opening the spacing only at an island, without a crossover.
  for(let i=2;i<points.length-2;i++) points[i].yaw=tangent(points[i-1],points[i+1]);
  const offsets=points.map((p,i)=>{
    const fan=(d,island)=>{
      if(!island) return 0;
      const t=max(0,1-d/min(185,length*.46));
      return (11.1-HALF_TRACKS)*t*t*(3-2*t);
    };
    const d=i<2?0:i>=points.length-2?length:p.d;
    const half=HALF_TRACKS+fan(d,a.island)+fan(length-d,b.island);
    const left=shift(p,0,-half),right=shift(p,0,half);
    p.x=left.x; p.z=left.z; p.gap=half*2;
    p.farX=right.x; p.farZ=right.z;
    const l=ground(left.x,left.z),r=ground(right.x,right.z),low=min(l,r);
    p.ground=p.kind ? max(l,r) : low;
    if(!survey && i>1 && i<points.length-2) p.y=low-8;
    return right;
  });
  // Use the shorter arc on curves for both grade limits. Measure actual
  // odometry on each rail after fitting their common vertical profile.
  length=0;
  for(let i=2;i<points.length-1;i++) {
    const p=points[i],prev=points[i-1],q=offsets[i],r=offsets[i-1];
    length+=min(hypot(p.x-prev.x,p.z-prev.z),hypot(q.x-r.x,q.z-r.z));
    p.d=length;
    if(i<points.length-2) p.yaw=tangent(prev,points[i+1]);
  }
  if (survey) {
    fitSurface(points,grade,survey);
    const track=measure(points);
    const structureAt=d=>{
      const p=track.at(d);
      return p.kind && p.y>ground(p.x,p.z)+.7?p.kind:0;
    };
    // The bore is open when either end of a span is above ground.
    // Keep even short openings between tunnels visible from either cab.
    const openings=[];
    for(let j=1;j<points.length;j++) {
      const a=points[j-1],b=points[j];
      if(!a.kind && !b.kind) continue;
      const prev=openings.at(-1);
      if(prev?.end===a.d) prev.end=b.d;
      else openings.push({start:a.d,end:b.d});
    }
    const daylightAt=d=>openings.some(o=>o.start<=d+240 && o.end>=d-180);
    const thirdRail=conductorRail(survey.line);
    return {...track,...speedProfile(track.length,survey.limit),exposed:true,structureAt,daylightAt,thirdRail,ground,shallow:survey.shallow,truss:survey.truss,
      outdoor:d=>structureAt(d)>0};
  }
  const height=end.y-start.y;
  const ease=max(0,min(.15*length,length-Math.abs(height)/grade));
  const slope=height/(length-ease);
  for(let i=2;i<points.length-2;i++) {
    const p=points[i],left=length-p.d;
    const y=p.d<ease ? start.y+slope*p.d*p.d/(2*ease)
      : left<ease ? end.y-slope*left*left/(2*ease) : start.y+slope*(p.d-ease/2);
    p.y=min(p.y,y);
  }
  start.d=0;
  // Spread abrupt DEM drops over the neighbouring tunnel sections.
  for(const dir of [1,-1]) for(let i=2;i<points.length-2;i++) {
    const k=dir>0?i:points.length-1-i, p=points[k],prev=points[k-dir];
    p.y=min(p.y,prev.y+grade*Math.abs(p.d-prev.d));
  }
  const track=measure(points);
  return {...track,...speedProfile(track.length),exposed:false,outdoor:()=>false,structureAt:()=>0};
}

function tangent(a,b) {return atan2(a.z-b.z,b.x-a.x);}
export function createRailway(stations,services,ground,survey=alignment) {
  const byId=new Map(stations.map(s=>[s.id,s]));
  const cache=new Map(), foundations=new Map();
  const ring=new Set(services?.find(s=>s.line==='2' && s.stops[0]===s.stops.at(-1))?.stops);
  // Services sharing a trunk alternate slots, including on the return
  // journey where the two trains have different distances to the merge.
  const slots=new Map();
  // At a junction use the shared side as tangent, even where only a
  // subset of the trains continues. Otherwise switching the next train
  // rotates the waiting platform and changes the shared running time.
  const axes=new Map();
  for (const service of services || []) {
    const overlap=services.filter(s=>s.line===service.line &&
      s.stops.filter(id=>service.stops.includes(id)).length>1);
    if (overlap.length>1) {
      const common=overlap[0].stops.filter(id=>id!=='ov-090' && overlap.every(s=>s.stops.includes(id)));
      slots.set(service.stops,{anchor:byId.get(common[0]),slot:overlap.indexOf(service),size:overlap.length});
      for(const id of service.stops) {
        const previous=new Set(),next=new Set();
        for(const other of overlap) {
          const i=other.stops.indexOf(id);
          if(i<0) continue;
          previous.add(other.stops[i-1]);
          next.add(other.stops[i+1]);
        }
        const side=previous.size>1 && next.size===1 ? next : next.size>1 && previous.size===1 ? previous : null;
        if(side) axes.set(service.line+'/'+id,byId.get(side.values().next().value));
      }
    }
  }
  function foundation(s) {
    const old=foundations.get(s);
    if (old && old.x===s.x && old.z===s.z) return old;
    // Cover the whole station box and both running tunnels, including
    // the straight approaches beyond the platform on a hillside.
    let y=ground(s.x,s.z)-max(12,min(30,s.depth || 15))-7;
    for (let x=-36;x<=36;x+=6) for(let z=-36;z<=36;z+=6)
      if (x*x+z*z<=36*36) y=min(y,ground(s.x+x,s.z+z)-12);
    const lines=levels(s), outside=lines.filter(l=>structure(s,l));
    let surface=ground(s.x,s.z)+1.95;
    // Include straight approaches and side-by-side platforms. Limit the
    // influence of unrelated hills on the far side of the station.
    if(outside.length || s.id==='ov-090') {
      const ceiling=surface+3;
      for(let x=-96;x<=96;x+=8) for(let z=-96;z<=96;z+=8)
        if(x*x+z*z<=96*96) surface=max(surface,min(ceiling,ground(s.x+x,s.z+z)+1.65));
    }
    surface+=allowance[s.id] || 0;
    const value={x:s.x,z:s.z,y,lines,outside,surface};
    foundations.set(s,value);
    return value;
  }
  // A whole service is up to 100 curved tracks. The street view takes one track at a time (planSteps), a journey all at once (plan).
  function* compile(order,line,id,shared,only) {
    const loop=line==='2' && order[0]===order.at(-1);
    const local=line==='경의중앙' && order.some(s=>s.id==='sinchon-rail');
    function deckAt(s,i) {
      const prev=order[i-1] || (loop && order.at(-2)),next=order[i+1] || (loop && order[1]);
      let yaw=prev && next ? tangent(prev,s)+wrap(tangent(s,next)-tangent(prev,s))*.5
        : prev ? tangent(prev,s) : tangent(s,next);
      // The throat at a junction is shared by both branches.
      if (shared) {
        const adjacent=axes.get(line+'/'+s.id);
        if (adjacent && adjacent===prev) yaw=tangent(prev,s);
        if (adjacent && adjacent===next) yaw=tangent(s,next);
      }
      // The one-way loop forks beyond Eungam, not across its platforms.
      if(line==='6' && s.id==='ov-089') yaw=prev?.id==='ov-085'?tangent(prev,s):tangent(s,next);
      // The same surveyed track serves both directions. Keep the direction
      // of travel given by the neighbouring stops, even across the angle wrap.
      const bearing=s.hub?.trackYaw;
      if(bearing!=null) yaw=cos(bearing-yaw)<0 ? bearing+PI : bearing;
      const base=foundation(s);
      // Seongsu and Sindorim have a branch platform in addition to the
      // two ring directions. Munsan has a separate Imjingang shuttle.
      const branch=(line==='2' && !loop && ring.has(s.id)) ||
        (line==='경의중앙' && s.name==='문산' && !shared);
      const level=branch ? base.lines.length : max(0,base.lines.indexOf(line));
      const kind=local && s.id==='ov-090' ? 1 : structure(s,line);
      const peers=base.outside.filter(l=>structure(s,l)===kind);
      const stacked=kind===2 && base.outside.some(l=>structure(s,l)===1);
      const height=kind===2 ? (stacked?DECK:9) : 0;
      const y=kind ? max(base.surface+height,(deckFloors[s.id]??-Infinity)+(stacked?DECK:0))+(!branch && (s.name==='성수' || s.name==='문산')?DECK:0)
        : base.y-DECK*(level-base.outside.length);
      // Parallel lines use platforms side by side at the same height.
      // Orient both services about one axis even on the reverse journey.
      let centre={x:s.x,y,z:s.z,yaw};
      // Station 727 is under Neungdong-ro, east of the Line 2 pin.
      // 37.54088,127.07110 from k-raildex.com/stations/stn-konkuk-univ/
      // Use a relative offset so a shifted world origin moves both decks.
      if(s.id==='konkuk' && line==='7') {
        centre.x+=167.8;
        centre.z-=53.3;
      }
      // The pin of Wangsimni stands over Line 2 on the square. The surface tracks pass 80 m east of it, under the station building
      // (public/rail/s_1_0.json and wangsimniGaps in props-ext/railways.js), so their hall must not span the avenue.
      if(s.id==='wangsimni' && kind) {
        centre.x+=78.6;
        centre.z+=13.2;
      }
      if(peers.length>1) {
        const ref=services.find(r=>r.line===peers[0] && r.stops.includes(s.id)).stops;
        const j=ref.indexOf(s.id);
        const axis=tangent(byId.get(ref[j-1]) || s,byId.get(ref[j+1]) || s);
        centre=shift({...centre,yaw:axis},0,42*(peers.indexOf(line)-(peers.length-1)/2));
        centre.yaw=cos(axis-yaw)<0?axis+PI:axis;
      }
      // Opposite directions run on separate tracks.
      const island=!!(prev && next && !branch && sharedIsland(s,line));
      // Platform coordinates always look towards the track. The travel
      // axis is reversed in that frame at islands, where doors are on +Z.
      const axis={...centre,kind,island,id:s.id};
      const deck=shift(axis,0,island?-11.1:-HALF_TRACKS);
      if(island) deck.yaw+=PI;
      return {...deck,axis,id:s.id,level,kind,openAir:!!kind,
        covered:s.id==='sinchon-rail' || s.id==='osm-5426080900',elevated:kind===2,island,name:s.name};
    }
    // The exterior needs just one platform. Do not compile a whole service
    // (or evict an active train) when a station enters the street view.
    if(only!=null) return deckAt(order[only],only);
    const platforms=order.map(deckAt);
    const fork=line==='6' ? order.findIndex(s=>s.id==='ov-089') : -1;
    const join=fork<0?-1:order.lastIndexOf(order[fork]);
    const times=[0],tracks=[],metres=[0];
    for(let i=1;i<order.length;i++) {
      const a=platforms[i-1].axis,b=platforms[i].axis;
      const track=trackBetween(a,b,ground,survey(a,b,line,local));
      track.single=i>fork && i<=join;
      tracks.push(track);
      metres.push(metres.at(-1)+track.length);
      times.push(times.at(-1)+DWELL+track.duration);
      yield;
    }
    const lap=loop && times[(order.length-1)/2];
    const headway=loop && lap ? lap/Math.round(lap/24) : 24*(shared?.size || 1);
    if (shared) {
      const offset=(shared.slot*24-times[order.indexOf(shared.anchor)]%headway+headway)%headway;
      for (let i=0;i<times.length;i++) times[i]+=offset;
    }
    const lapTrains=loop ? Math.round(lap/headway) : 0;
    return {order,id,local,platforms,tracks,metres,times,headway,lapTrains,lap};
  }
  function plan(leg,deckOnly) {
    const steps=planSteps(leg,deckOnly);
    let r;
    do r=steps.next(); while(!r.done);
    return r.value;
  }
  // One laid out service holds 1 to 3 MB. Drop those nobody asked for in the last minute, whoever still follows one keeps it alive.
  let sweeping=0;
  function sweep() {
    if(sweeping) return;
    sweeping=setTimeout(()=>{
      sweeping=0;
      const old=performance.now()-60000;
      for(const [id,run] of cache) if(run.used<old) cache.delete(id);
      if(cache.size) sweep();
    },15000);
    sweeping.unref?.();
  }
  function* planSteps(leg,deckOnly=false) {
    const service=services?.findIndex(s=>s.stops===leg.service) ?? -1;
    const pattern=services?.[service];
    const stops=leg.stops || [leg.from,leg.to];
    let order=pattern ? pattern.stops.map(id=>byId.get(id)) : stops;
    // Eungam is a one-way loop followed by the same trunk going out.
    const loopEnd=leg.line==='6' ? order.lastIndexOf(order[0]) : 0;
    if (loopEnd>0) order=order.slice(loopEnd+1).reverse().concat(order);
    let start=-1,reverse=0;
    for (;reverse<2;reverse++) {
      if (reverse) order=order.slice().reverse();
      const loop=leg.line==='2' && order[0]===order.at(-1);
      if (loop && order.length===pattern.stops.length) order=order.concat(order.slice(1));
      start=order.findIndex((s,i)=>s===stops[0] && stops.every((v,k)=>v===order[i+k]));
      if (start>=0) break;
    }
    if (start<0) throw Error('Invalid stop sequence: '+leg.from.name+' → '+leg.to.name);
    const id=service<0 ? 'z'+leg.from._i.toString(36)+'x'+leg.to._i.toString(36) : (order[0].intercity ? "ic" : order[0].regional ? "k" : "")+(service*2+reverse).toString(36);
    let run=cache.get(id);
    const old=run=>!run || run.order[0].x!==run.originX || run.order[0].z!==run.originZ;
    if (old(run)) {
      if(deckOnly) return yield* compile(order,leg.line,id,slots.get(leg.service),start);
      const {x,z}=order[0];
      run=yield* compile(order,leg.line,id,slots.get(leg.service));
      run.originX=x; run.originZ=z;
      // A passenger may have planned the same service meanwhile. Keep that one, trains are running on it.
      const other=cache.get(id);
      if(!old(other)) run=other;
      else {
        if (cache.size>=12) cache.delete(cache.keys().next().value);
        cache.set(id,run);
      }
    }
    run.used=performance.now();
    sweep();
    return deckOnly ? run.platforms[start] : {...run,start,end:start+stops.length-1};
  }
  return {plan,planSteps};
}

// All clients share one service clock. Later stops include the full
// running and dwell times since the service started.
// The waiting hall needs just the clock, never a track or a sampled pose.
export const DOOR_TIME=.8;
export function platformClock(phase,headway,now) {
  const cycle=Math.floor((now/1000-phase+5)/headway);
  const arrival=(cycle*headway+phase)*1000;
  const age=(now-arrival)/1000;
  const doors=max(0,min(1,age/DOOR_TIME,(DWELL-age)/DOOR_TIME));
  const canBoard=doors===1 && age<DWELL-1;
  return {cycle,arrival,age,doors,canBoard,offset:0,pose:null,depart:arrival+DWELL*1000,
    wait:Math.ceil((age>=DWELL-1 ? headway : 0)+DOOR_TIME-age)};
}

export function platformTrain(run,now,index=run.start) {
  const train=platformClock(run.times[index],run.headway,now);
  const {age}=train;
  const d=age<0 ? age : max(0,age-DWELL);
  const offset=.5*ACCEL*d*Math.abs(d);
  const deck=run.platforms[index];
  let pose=shift({...deck,yaw:deck.axis.yaw},offset,0);
  if (age<0 && (index>0 || run.lap)) {
    const inbound=run.tracks.at(index-1);
    pose=inbound.at(inbound.sample(inbound.duration+age).distance);
  } else if (age>DWELL && run.tracks[index]) {
    const outbound=run.tracks[index];
    pose=outbound.at(outbound.sample(age-DWELL).distance);
  }
  train.pose=pose;
  train.offset=offset;
  return train;
}

export function trainRoom(run,cycle,index) {
  // A passenger boarding across the Line 2 seam still meets the same train.
  const lap=index>=(run.order.length-1)/2 ? run.lapTrains : 0;
  return 'r'+run.id+'x'+((cycle+lap)%1679616).toString(36);
}

export function rideAt(run,cycle,now) {
  // The timetable contains two copies of the ring. Fold long absences
  // into the second copy, retaining the same train as new riders see.
  let time=now/1000-cycle*run.headway;
  const laps=run.lap ? max(0,Math.floor(time/run.lap)-1) : 0;
  if (laps) time-=laps*run.lap;
  const activeCycle=cycle+laps*run.lapTrains;
  let i=run.start;
  const terminal=run.order.length-1;
  while (i<terminal && time>=run.times[i+1]) i++;
  const age=time-run.times[i];
  if (age<=DWELL || i===terminal) {
    const doors=max(0,min(1,age/DOOR_TIME,(DWELL-age)/DOOR_TIME));
    const pose=run.platforms[i],before=run.tracks[i-1],after=run.tracks[i];
    const daylight=pose.openAir || !!before?.daylightAt?.(before.length) || !!after?.daylightAt?.(0);
    return {activeCycle,index:i,stop:i,age,doors,pose,speed:0,distance:0,ahead:null,
      bridge:pose.elevated,daylight,outdoor:pose.openAir};
  }
  const track=run.tracks[i], {distance,speed}=track.sample(age-DWELL);
  const kind=track.structureAt(distance);
  const daylight=!!kind || !!track.daylightAt?.(distance);
  // Match the world streamer's 2.5 second horizon along the actual
  // curve, including braking. Never feed this into passenger physics.
  const pose=track.at(distance), ahead=track.at(track.sample(age-DWELL+2.5).distance);
  return {activeCycle,index:i,stop:distance<track.length/2?i:i+1,age,doors:0,
    pose,distance,ahead,speed,outdoor:!!kind,daylight,bridge:kind===2};
}

export function platformFlight(path,height,dock) {
  const climb=path.datum!=null ? dock.y-height+path.bottom : dock.openAir ? Math.max(7,dock.y-height+path.bottom) : -7;
  const steps=Math.ceil(Math.max(0,Math.abs(climb)-1e-8)/.166);
  const top=shift(dock,0,-steps*.32-(path.edge-path.platform)-1.7);
  top.y-=climb;
  return {top,steps,climb};
}

// Walk distance is continuous from the street lip to the screen door.
// A new access tunnel starts after the last tread and ends at the rear
// of the station's actual platform, independent of the chosen exit.
export function connectStairs(path,base,yaw,dock) {
  const stairEnd=path.platform;
  const start=shift({x:base.x,y:base.y-path.bottom,z:base.z,yaw},0,stairEnd);
  // Cross over the rails first, then descend on a separate ramp on the
  // platform side. Keep the final approach clear of the running tunnel.
  const span=path.edge-path.platform;
  const {top,steps,climb}=platformFlight(path,base.y,dock);
  // At a switchback the two tangent circles coincide. Solving for
  // their common tangent would sometimes add a whole extra revolution.
  const centre=shift(start,-2.45,0);
  const folded=shift({...centre,yaw:yaw-PI},2.45,0);
  const points=hypot(folded.x-top.x,folded.z-top.z)<.01 && cos(yaw-top.yaw)<-.999
    ? Array.from({length:17},(_,i)=>shift({...centre,yaw:yaw-i*PI/16},2.45,0))
    : passage(start,top,2.6,true).points;
  for(let i=1;i<=steps;i++) {
    const p=shift(top,0,i*.32);
    p.y+=climb*i/steps;
    p.step=true;
    points.push(p);
  }
  const link=measure(points);
  const platform=stairEnd+link.length, edge=platform+span;
  function frame(z) {
    if (z<=stairEnd) return shift({x:base.x,y:base.y+path.floor(z),z:base.z,yaw},0,z);
    if (z<platform) return link.at(z-stairEnd);
    return shift(dock,0,z-edge-1.7);
  }
  return {...path,link,stairEnd,platform,edge,frame,
    floor:z=>z>stairEnd ? frame(z).y-base.y : path.floor(z),
    width:z=>z>stairEnd ? (z<platform+.32?1.32:WALK) : path.width(z)};
}
