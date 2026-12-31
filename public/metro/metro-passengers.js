// A passenger is a guest of the citizen renderer. Keep the same guest
// across the door threshold, with a pose in the current car or platform
// frame. Only their steps relative to that frame are walking motion.
// Every other seat is free for the player.
import { rows, seatAcross } from './metro-coach.js';
import { isRestDay } from '../lib/kr-holidays.js';
export const benches=[-12,-2.4,2.4,12];
const seats=[[2.92,1.063],[-2.4,-1.063],[-1.88,1.063],[12.52,1.063],[-11.48,-1.063],[1.88,-1.063],
  [1.36,1.063],[-2.92,-1.063],[-12.52,1.063],[11.48,-1.063]];
// Express seats: the row, and the seat centre across the coach.
const coachSeats=[[3.32,1.135],[-2.4,-.675],[-1.48,.675],[12,-1.135],[-11.08,1.135],[1.48,-1.135],
  [1.48,.675],[-3.32,-1.135],[-12.92,1.135],[11.08,-.675]];
// Every seat of a coach: x along the train, z across from the centreline.
const metroPlaces=benches.flatMap(b=>[-2,-1,0,1,2].flatMap(i=>[-1,1].map(s=>({x:b+i*.52,z:s*1.063}))));
const coachPlaces=benches.flatMap(b=>rows.flatMap(dx=>[-1,1].flatMap(s=>seatAcross.map(z=>({x:b+dx,z:s*z})))));
export const places=intercity=>intercity?coachPlaces:metroPlaces;
const same=(a,x,z)=>Math.abs(a.x-x)<.1 && Math.abs(a.z-z)<.1;

// The free seat the player means. Standing at x, z and looking along dx, dz,
// a level look reaches the window seat and a look down the seat beside the
// aisle. Close by, a seat behind the back is taken when nothing is ahead.
export function aimSeat(intercity,x,z,dx,dz,pitch,busy) {
  const reach=1.135-.46*Math.max(0,Math.min(1,(pitch-.16)/.14));
  const u=x+dx*reach, v=z+dz*reach;
  let best=null, least=Infinity;
  for(const q of places(intercity)) {
    if(Math.hypot(q.x-x,q.z-z)>2.5) continue;
    const d=Math.hypot(q.x-u,q.z-v);
    if(d<least && !busy(q)) { least=d; best=q; }
  }
  return best;
}
const doors=[4.8,-4.8,9.6,-9.6,0], coachDoors=[9.6,-9.6,0];
const progress=t=>Math.max(0,Math.min(1,t));
const ease=t=>t*t*(3-2*t);
// Take a short step at either end, keeping the longer stride in the
// middle below the 2.2 m/s gait limit, even while stepping aside.
function walk(t) {
  if(t<=0 || t>=1) return progress(t);
  const end=Math.min(t,1-t), d=end<.12 ? end*end/.24 : end-.06;
  return t<.5 ? d/.88 : 1-d/.88;
}

// Riders by a door at an hour (estimate). Weekends and public holidays have
// no commute, so the hours of the rush carry the daytime number.
export const ridersAt=(h,rest)=>!rest && (h>=7 && h<10 || h>=17 && h<20) ? 5 : h>=22 || h<6 ? 1 : 3;

export function createCrowd(train,platform,edge,y) {
  const guests=new Map(), kept=new Map(), other=new Set();
  let intercity,hour,rest,age,closed,route,stop,previous,mine,side,last;
  const riders=()=>ridersAt(hour,rest);
  const seatOf=i=>(intercity?coachSeats:seats)[i];
  // Citizens in their seats now. The player's own seat stays theirs, also
  // when a busier hour begins during the ride.
  function taken(q) {
    if(!route || closed) return false;
    for(let i=0;i<riders()*2;i++) if(same(q,...seatOf(i))) return true;
    return false;
  }
  function update(h,t,off,run,index) {
    intercity=run.order[index].intercity;
    hour=h; age=t; closed=off;
    const next=run.id+'/'+run.order[index].id;
    if (stop!==next) {
      stop=next;
      rest=isRestDay();
      route=run.id;
      // Both local axes point the other way on an island. While the
      // station changes under a moving train, keep the old door and
      // the rider's place in the car until the train actually stops.
      const prior=index>0 ? index-1 : run.lap ? run.order.length-2 : -1;
      const from=run.order[prior];
      side=run.platforms?.[index]?.island ? -1 : 1;
      last=from ? (run.platforms?.[prior]?.island ? -1 : 1) : side;
      previous=from ? route+'/'+from.id+'/in/' : stop+'/out/';
      // Keep the actual pose and clothing records of everyone on board.
      // A missing passenger who took a different door stays absent on arrival.
      for(const id of other) if(!id.startsWith(previous)) other.delete(id);
      for (const [id,q] of kept) if (!q.held) kept.delete(id);
      for (const [id,q] of guests) {
        if (id.startsWith(route+'/seat/') || id.startsWith(previous)) continue;
        guests.delete(id);
        // Whoever was beaten down on board lies there until somebody carries them off.
        if (q.held && q.at?.frame===train) kept.set(id,q);
      }
    }
  }
  function collect(out,eye) {
    if(!route || closed || !platform.visible) return;
    const count=riders();
    const car=train.rotation.y, deck=platform.rotation.y;
    const tc=Math.cos(car), ts=Math.sin(car), pc=Math.cos(deck), ps=Math.sin(deck);
    function add(id,frame,x,z,turn,mode) {
      let q=guests.get(id);
      // hit or fighting (npc/room-reacts.js): they stay where that began, in the train or on the platform
      if(q?.held && q.at) { ({frame,x,z,turn}=q.at); if(mode==='walk') mode='stand'; }
      if(!frame.visible) return;
      if(!q) {
        q={id:'metro/'+id,seatHeight:.484};
        guests.set(id,q);
      }
      const at=q.at??={};
      at.frame=frame; at.x=x; at.z=z; at.turn=turn;
      put(q,frame,x,z,turn,mode);
    }
    // Change rooms at the sill, not when the first or last step starts.
    // This also keeps a passenger behind closed glass out of reach.
    function through(id,u,v,turn,mode) {
      if(v<=.14) add(id,platform,u,edge+v,turn,mode);
      else add(id,train,u*side,(v-1.7)*side,turn+(side<0?Math.PI:0),mode);
    }
    function lying(x) {
      for(const m of [guests,kept]) for(const q of m.values())
        if(q.held && !q.lifted && q.at.frame===train && Math.abs(q.at.x-x)<1.5 && side*q.at.z<.4) return true;
      return false;
    }
    function put(q,frame,x,z,turn,mode) {
      const on=frame===platform, c=on?pc:tc, s=on?ps:ts;
      const origin=frame.position;
      q.x=origin.x+c*x+s*z;
      q.z=origin.z-s*x+c*z;
      q.platform=on;
      q.y=origin.y+(q.platform?y:0);
      // Skip the distant platform during the run, or the departing
      // carriage when viewed from the station.
      if ((q.x-eye.x)**2+(q.z-eye.z)**2>48**2) return;
      q.yaw=(on?deck:car)+turn;
      q.mode=mode;
      out.push(q);
    }
    if(train.visible) for(const q of kept.values()) put(q,train,q.at.x,q.at.z,q.at.turn,'stand');
    for(let i=0;i<count*2;i++) {
      const [x,z]=seatOf(i);
      if(mine && same(mine,x,z)) continue;
      add(route+'/seat/'+i,train,x,z,intercity?Math.PI/2:z>0?Math.PI:0,'sit');
    }
    const boarding=intercity?coachDoors:doors;
    for(let i=0;i<Math.min(count,boarding.length);i++) {
      const x=boarding[i], u=side*x, across=side!==last;
      // Stagger the turn as well as the first step. The busiest doors
      // are not all next to each other. Durations are estimates.
      const delay=(3*i%5)*.11;
      const leave=walk((age-(across ? .16 : .94)-delay)/((across?4.3:3.45)+.04*i));
      const board=walk((age-4.22-delay-i*.06)/3.25);
      const incoming=stop+'/in/'+i, outgoing=previous+i;
      // If the exit changes sides, walk the extra 1.6 m across the aisle.
      // Otherwise turn as the doors open and curve around the queue.
      if(!other.size || !other.has(outgoing)) {
        if(!leave) {
          const turn=across ? 0 : ease(progress((age+.34-delay)/1.25));
          add(outgoing,train,x+.43*last,-.8*last,(last<0?Math.PI:0)+turn*Math.PI,'stand');
        } else {
          const d=leave*(across?7.6:6), t=across ? 1 : Math.min(1,d/2.8);
          const yaw=Math.PI+(t<1?Math.atan(6*.86/2.8*t*(1-t)):0);
          through(outgoing,u+.43-.86*ease(t),(across?2.5:.9)-d,yaw,leave<1?'walk':'stand');
        }
      }
      // Nobody boards onto somebody who lies there.
      if(!guests.has(incoming) && lying(x+.43*side)) other.add(incoming);
      if(!other.size || !other.has(incoming)) through(incoming,u+.43,-4.3+board*5.2,0,board>0 && board<1?'walk':'stand');
      add(stop+'/wait/'+i,platform,u+1.58,edge-2.44,0,'stand');
    }
  }
  return {update,collect,taken,sit(q) { mine=q; }};
}

// Reuse the city people and their poses at the ticket machines and
// station guides. Keep the walking lane and the readers free.
export function concourseGuests(room,station,hall) {
  const {half,origin,layout}=room;
  const visitors=[];
  function visitor(x,z,turn,more) {
    const c=Math.cos(origin.yaw),s=Math.sin(origin.yaw);
    visitors.push({id:'metro/'+station.id+'/hall/'+visitors.length,mode:'stand',
      x:origin.x+c*x+s*(hall+z),z:origin.z-s*x+c*(hall+z),
      y:origin.y-5.1,yaw:origin.yaw+turn,platform:true,...more});
  }
  if(layout) {
    // rail-layout.js: staff stay, everyone else comes and goes with the hour.
    const {staff,guests}=layout.people;
    for(const p of staff) visitor(p.x,p.v,p.turn,{duty:p.duty,share:.1});
    guests.forEach((p,i)=>visitor(p.x,p.v,p.turn,{share:(i+.5)/guests.length,bag:p.bag ? 1+i*5%7 : 0,
      ...(p.seat==null?{}:{mode:'sit',seatHeight:.462,seat:p.seat})}));
    return visitors;
  }
  visitor(-half+1.41,7.48,.06);
  if(half>10) visitor(6.05,7.39,.22);
  if(half>13) visitor(-6.7,7.46,.3);
  if(half>16) visitor(half-1.2,7.49,-.05);
  if(half>20) visitor(-15.25,7.41,.14);
  return visitors;
}

// One transparent batch under the feet. The platform markings are raised
// slightly, so keep the shadow on top of the ribs, clear of the door sill.
const SHADOWS=72;
export function footShadows(T,scene) {
  const geometry=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 p;
      void main() {
        p=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      void main() {
        vec2 q=vec2(abs(p.x)-.19,p.y);
        float shoe=1.-smoothstep(.015,.34,length(q*vec2(1.68,1.)));
        float shade=1.-smoothstep(.08,1.,length(p));
        gl_FragColor=vec4(.046,.06,.074,.28*shade+.32*shoe);
      }`
  });
  const batch=new T.InstancedMesh(geometry,material,SHADOWS+1);
  batch.name='metro-foot-shadows';
  batch.frustumCulled=false;
  batch.count=0;
  scene.add(batch);
  const mat=new T.Matrix4();
  function add(x,y,z,yaw,offset) {
    mat.makeRotationY(yaw);
    mat.setPosition(x+Math.sin(yaw)*offset,y,z+Math.cos(yaw)*offset);
    batch.setMatrixAt(batch.count++,mat);
  }
  function update(crowd,player,yaw) {
    batch.count=0;
    if(crowd) for(const q of crowd) {
      if(batch.count===SHADOWS) break;
      if(q.lifted) continue; // on a stretcher, or taken away on it
      if(q.lk?._av===0) continue; // still loading, or beyond the number this device draws
      add(q.x,q.y+(q.platform ? .037 : .009),q.z,q.yaw,q.mode==='sit' ? .392 : .034);
    }
    if(player) add(player.x,player.y+.037,player.z,yaw,.04);
    if(batch.count) batch.instanceMatrix.needsUpdate=true;
  }
  function dispose() {
    batch.removeFromParent();
    batch.dispose();
    geometry.dispose();
    material.dispose();
  }
  return {update,dispose};
}
