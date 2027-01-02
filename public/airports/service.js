import {seatPlan} from './seats.js';
import {serviceClock} from '../metro/metro-clock.js';
import {airports,point,local} from './layout.js';
import {hubOf,flight as hubFlight,atGate,nextDomestic,upcoming,freeGate} from './hub-flights.js';
import {taxiVia} from './hubs.js';

// The 120 s gate cycle is a game compression. Once runtime.js has fetched the
// real domestic timetable, each cycle boards a real flight (timetable.js).
// `links` is the invented fallback before that and for fields without a real
// departure in the table. The clock is shared with rail service.
const hub=airports.find(a=>a.code==='CJU');
const links={
  ICN:['PUS','CJU'], GMP:['CJU','PUS','USN','KWJ','RSU','KPO','HIN','CJU'],
  PUS:['GMP','CJU','ICN'], CJU:airports.filter(a=>a!==hub).map(a=>a.code),
  USN:['GMP','CJU'], KWJ:['GMP','CJU'], RSU:['GMP','CJU'], KPO:['GMP','CJU'], HIN:['GMP','CJU']
};
export const clock=serviceClock();
export const period=120, opens=6, closes=62, departure=102;
let real;
export let timetableVersion=0;
export const followTimetable=pick=>{real=pick;timetableVersion++;};
export const timetable=()=>real;
// A gate of a big terminal has its own flights. Asked for the whole terminal, answer with
// the next flight that stays in the country: the pilot job flies those.
function hubSchedule(field,t,ms) {
  if(t.hub)return atGate(hubOf(field,t.hub),t,ms/1000,real);
  const h=hubOf(field,t);
  return h && (nextDomestic(h,ms/1000,real)||upcoming(h,ms/1000,real,1)[0]);
}
const place=(field,t)=>field.terminals.indexOf(t.hub||t);
// Kiosk and baggage checks share the same whole-second fallback slots.
const twoDigits=n=>n<10?'0'+n:String(n);
function localClock(at){
  const s=((at+9*3600)%86400+86400)%86400;
  return twoDigits(Math.floor(s/3600))+':'+twoDigits(Math.floor(s/60)%60)+':'+twoDigits(s%60);
}
export function schedule(field,t,ms) {
  const big=hubSchedule(field,t,ms);
  if(big)return big;
  const i=airports.indexOf(field), terminal=field.terminals.indexOf(t);
  const offset=(i*13+terminal*60)%period;
  const slot=Math.floor((ms/1000-offset)/period);
  const start=slot*period+offset;
  const routes=links[field.code]||['CJU'];
  const flight=real?.(field.code,slot,start,period,terminal,field.terminals.length);
  const code=flight?.to||routes[(slot%routes.length+routes.length)%routes.length];
  let dest;
  for(const a of airports)if(a.code===code){dest=a;break;}
  const number='KO'+(flight?.no||100+i*50+terminal*20+slot%20);
  const at=start+departure;
  // A real flight shows its scheduled KST time, the fallback its game departure.
  const time=flight?.time||localClock(at);
  // Allocate the full row once, including fields updated by the stand clock.
  return tick({slot,start,dest,number,at,time,real:!!flight,elapsed:0,open:false,left:0,next:0},ms/1000);
}

function tick(run,seconds) {
  const elapsed=seconds-run.start;
  run.elapsed=elapsed;
  run.open=elapsed>=opens&&elapsed<closes;
  run.left=Math.ceil(run.at-seconds);
  run.next=Math.ceil((elapsed<opens?opens:period+opens)-elapsed);
  return run;
}

// The animated bridge needs fractional time every frame. Only the active
// stand reuses its timetable row. Tickets and passenger journeys always
// receive separate snapshots from schedule(), never this mutable row.
export function standSchedule(field,stand,ms) {
  const t=stand.t;
  if(t.hub){
    const display=stand.displayVersion===timetableVersion?stand.displayRun:null;
    stand.displayVersion=timetableVersion;
    stand.displayTerminal=t;
    return stand.displayRun=atGate(hubOf(field,t.hub),t,ms/1000,real,display);
  }
  if(stand.hub||hubOf(field,t))return schedule(field,t,ms);
  const seconds=ms/1000, row=stand.displayRun;
  if(row && stand.displayVersion===timetableVersion && stand.displayTerminal===t &&
     seconds>=row.start && seconds<row.start+period)return tick(row,seconds);
  stand.displayVersion=timetableVersion;
  stand.displayTerminal=t;
  stand.displayRun=schedule(field,t,ms);
  return stand.displayRun;
}
// Row i of the departure board under the gate's own flight: the real
// departures that follow it, or the next game cycles of the fallback.
export function boardRow(field,t,run,i) {
  if(run.hub){const h=hubOf(field,t.hub||t);return hubFlight(h,run.slot+i,run.at,real);}
  const next=run.real && real(field.code,run.slot,run.start,period,field.terminals.indexOf(t),field.terminals.length)?.after[i-1];
  return next ? {time:next.time,number:'KO'+next.no,dest:airports.find(a=>a.code===next.to)}
    : schedule(field,t,(run.start+i*period)*1000);
}
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>x*x*(3-2*x);
const lerp=(a,b,f)=>a+(b-a)*f;
const mix=(p,q,f)=>[lerp(p[0],q[0],f),lerp(p[1],q[1],f)];
// A bend needs just its final sample, not two intermediate point arrays.
const quadratic=(a,b,c,f)=>lerp(lerp(a,b,f),lerp(b,c,f),f);
const length=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);

// Follow the painted apron, parallel taxiway and first runway connector.
// Incheon faces across the strips. Its stand is already on the connector,
// so going via the apron centre would produce a hairpin in front of T1.
function taxiway(t) {
  const r=t.runway, link=t.link, stand=point(t,t.door-10,-76);
  const push=point(t,t.door-10,-128),ramp=point(t,0,-t.ramp);
  const attach=point(link,clamp(local(link,...ramp)[0]/link.length)*link.length);
  const pts=[push];
  if(t.hub) {
    const {plan}=hubOf(null,t.hub), start=local(t.hub,...point(link,0));
    for(const p of taxiVia(plan,local(t.hub,...push),p=>length(p,start)))pts.push(point(t.hub,...p));
  }
  const via=local(t,...attach)[0];
  // Skip the apron centre only if it lies behind the aircraft on the
  // same connector, or within a few metres of the pushback line.
  const along=local(t,...attach)[1]+t.ramp;
  const hairpin=(t.door-10)*via>0 && Math.abs(via)>Math.abs(along);
  if(!t.hub && !t.remote && (t.shell || Math.abs(t.door-10)>20 && !hairpin))pts.push(ramp);
  for(const p of [...(t.hub?[]:[attach]),point(link,0),point(r,90),point(r,155)])
    if(length(pts[pts.length-1],p)>1)pts.push(p);

  // Accelerate at a constant rate on straights, braking before a bend
  // and limiting angular speed even on a short spur.
  // The remote stands at Gunsan and Wonju retain a transfer over town.
  const first=t.remote?1:0;
  // Store coordinates directly on the timed samples. A flight keeps
  // both taxiways live all the way to the destination stand.
  const path=[{x:pts[first][0],z:pts[first][1],v:0,time:0}],accel=24,cap=106;
  function add([x,z],v) {
    const prev=path[path.length-1], dx=x-prev.x,dz=z-prev.z,d=Math.hypot(dx,dz);
    if(d<.001)return;
    const top=Math.min(cap,Math.sqrt(accel*d+(prev.v**2+v**2)/2));
    const start=(top*top-prev.v**2)/(2*accel),end=(top*top-v*v)/(2*accel);
    if(start>.001)path.push({x:prev.x+dx*(start/d),z:prev.z+dz*(start/d),v:top,time:prev.time+(top-prev.v)/accel});
    if(d-start-end>.001) {
      const f=1-end/d;
      path.push({x:prev.x+dx*f,z:prev.z+dz*f,v:top,time:path[path.length-1].time+(d-start-end)/top});
    }
    const last=path[path.length-1];
    path.push({x,z,v,time:last.time+2*Math.hypot(last.x-x,last.z-z)/(last.v+v||1)});
  }
  for(let i=first+1;i<pts.length-1;i++) {
    const a=pts[i-1],b=pts[i],c=pts[i+1],u=length(a,b),v=length(b,c);
    const radius=Math.min(31,u*.42,v*.42);
    const p=mix(b,a,radius/u),q=mix(b,c,radius/v);
    const speed=Math.min(15,radius*.46);
    add(p,speed);
    for(let j=1;j<=24;j++){
      const f=j/24, last=path[path.length-1];
      const x=quadratic(p[0],b[0],q[0],f),z=quadratic(p[1],b[1],q[1],f);
      path.push({x,z,v:speed,time:last.time+Math.hypot(last.x-x,last.z-z)/speed});
    }
  }
  add(pts[pts.length-1],0);
  const duration=path[path.length-1].time;
  // The same path is sampled in both directions and after arbitrary
  // time jumps. Keep the lookup independent of the previous frame.
  function segmentAt(time) {
    let lo=1,hi=path.length-1;
    while(lo<hi){
      const mid=(lo+hi)>>>1;
      if(path[mid].time<=time)lo=mid+1;
      else hi=mid;
    }
    return lo;
  }
  function fraction(a,b,time) {
    const f=clamp((time-a.time)/(b.time-a.time));
    return f*(2*a.v+(b.v-a.v)*f)/(a.v+b.v);
  }
  // The heading uses two samples straddling the current time. Read
  // their coordinates directly without allocating two extra point arrays.
  function bearing(s) {
    const left=Math.max(0,s-.32),right=Math.max(.32,s+.32);
    const i=segmentAt(left),j=segmentAt(right);
    const a=path[i-1],b=path[i],c=path[j-1],d=path[j];
    const f=fraction(a,b,left),g=fraction(c,d,right);
    return Math.atan2(lerp(c.x,d.x,g)-lerp(a.x,b.x,f),lerp(c.z,d.z,g)-lerp(a.z,b.z,f));
  }
  const startHeading=bearing(0);
  function pose(sec) {
    const s=sec-6;
    if(s>=0){
      const i=segmentAt(s),a=path[i-1],b=path[i];
      const f=fraction(a,b,s);
      return {pos:[lerp(a.x,b.x,f),lerp(a.z,b.z,f)],yaw:bearing(s)};
    }
    const turn=startHeading-t.ry;
    return {pos:mix(stand,push,ease(clamp((sec-1.6)/4.4))),
      yaw:t.ry+Math.atan2(Math.sin(turn),Math.cos(turn))*ease(clamp((sec-2)/4))};
  }
  return {pose,taxi:6+duration,startHeading};
}

// Same trajectory in reverse for arrival. The rotation phase is part of
// pushback, before forward taxi. Speed and journey duration are game-scaled.
function ground(field,t) {
  const path=taxiway(t), taxi=path.taxi, r=t.runway;
  const end=taxi+23;
  function pose(sec) {
    let pos,yaw,pitch=0,height=0,stage;
    if(sec<taxi) {
      ({pos,yaw}=path.pose(sec));
      stage=sec<1.6?'release':sec<6?'push':'taxi';
    } else {
      const s=sec-taxi;
      const d=s<=10?155+4*s*s:555+80*(s-10)+2*(s-10)**2;
      pos=point(r,d);
      yaw=Math.atan2(r.u,r.v);
      height=Math.max(0,s-10)**2*1.5;
      pitch=.19*ease(clamp((s-8)/4));
      stage=s<=10?'roll':'climb';
    }
    return {x:pos[0],y:field.y+height,z:pos[1],yaw,pitch,stage,gear:height<32};
  }
  return {pose,end,taxi,startHeading:path.startHeading};
}

// Ground rotation ends at 80 + 4 * 13 metres per game second. Match
// that horizontal speed at both ends of an ordinary cruise.
const cruiseEntrySpeed = 132;
function bend(ax, az, dx, dz) {
  const against = -(ax * dx + az * dz);
  if (against <= .6) return 0;
  // Make room on the side the runway already points toward. f^3(1-f)^18
  // peaks at 1/7 with at most 2.4 km of lateral room per turn,
  // leaving both position and tangent at the runway intact.
  return Math.sign(ax * dz - az * dx || 1) * (against - .6) / .4 * 2400 / ((1 / 7) ** 3 * (6 / 7) ** 18);
}

function cruisePath(a, b, span, seconds, loop) {
  const dx = b.x - a.x, dz = b.z - a.z, ex = span ? dx / span : 0, ez = span ? dz / span : 0;
  const ax = Math.sin(a.yaw), az = Math.cos(a.yaw), bx = Math.sin(b.yaw), bz = Math.cos(b.yaw);
  const lead = Math.min(12000, span * .19);
  const start = loop ? 0 : bend(ax, az, ex, ez), end = loop ? 0 : bend(bx, bz, -ex, -ez);
  const ux = loop ? ax * 42000 + az * 26000 : ax * lead;
  const uz = loop ? az * 42000 - ax * 26000 : az * lead;
  const vx = loop ? ax * 42000 - az * 26000 : bx * lead;
  const vz = loop ? az * 42000 + ax * 26000 : bz * lead;
  const rate = loop || !lead ? 0 : Math.min(1, cruiseEntrySpeed * seconds / (3 * lead));
  // Evaluate the cubic and its tangent together. No point arrays or
  // second curve evaluation for the camera heading on each frame.
  return function pose(f) {
    const r = 1 - f, g = f * (rate + f * (1 - rate) * (3 - 2 * f)), h = 1 - g;
    const w = g * g * (3 - 2 * g), u = 3 * g * h * h, v = 3 * g * g * h;
    let x = a.x + dx * w + ux * u + vx * v, z = a.z + dz * w + uz * u + vz * v;
    const dw = 2 * g * h, du = h * (1 - 3 * g), dv = g * (2 - 3 * g);
    let tx = dx * dw + ux * du + vx * dv, tz = dz * dw + uz * du + vz * dv;
    if (start || end) {
      const l = start * f * f * r ** 17, m = end * r * r * f ** 17;
      const offset = (l - m) * f * r;
      const turn = (l * (1 - 7 * f) + m * (1 - 7 * r)) / (rate + 6 * (1 - rate) * f * r);
      x += ez * offset;
      z -= ex * offset;
      tx += ez * turn;
      tz -= ex * turn;
    }
    const t = Math.min(f * 4, r * 4, 1), climb = ease(t);
    // Continue the vertical rate of the climb (3 * 13) and its reverse
    // at approach. Both corrections go flat at cruise altitude.
    const rise = loop ? 0 : 39 * seconds / 4 * t * (1 - t) * (1 - t);
    return { x, z, y: (a.y + (b.y - a.y) * ease(f)) * (1 - climb) + 3100 * climb + rise,
      yaw: Math.atan2(tx, tz), pitch: (f < .5 ? .19 : -.06) * (1 - climb), stage: 'cruise', gear: false };
  };
}

// The assisted pilot approach and passenger arrival use the same domestic runway.
export const domesticTerminal=field=>field.terminals[field.code==='PUS'||field.code==='ICN'?1:0];

export function itinerary(field,t,dest,run) {
  // The map ends at the sea around Korea. A flight abroad goes out over it and comes back to its own gate.
  const loop=!!dest.abroad;
  if(loop)dest=field;
  let target=loop?t:domesticTerminal(dest);
  const big=!loop&&hubOf(dest,target);
  if(big) {
    const land=(run?.at||0)+60;
    target=freeGate(big,(run?.slot||0)*7,land,land+420);
  }
  const out=ground(field,t),back=ground(dest,target);
  const a=out.pose(out.end),b=back.pose(back.end);
  const span=Math.hypot(b.x-a.x,b.z-a.z);
  const cruise=loop?80:24+span/4200, duration=out.end+cruise+back.end;
  const curve=cruisePath(a,b,span,cruise,loop);
  function pose(sec) {
    if(sec<=out.end)return out.pose(sec);
    if(sec>=duration-back.end) {
      const s=back.pose(Math.max(0,duration-sec));
      s.yaw+=Math.PI;
      // Nose towards the terminal for the final straight into the stand.
      if(duration-sec<6) {
        const delta=back.startHeading+Math.PI-target.ry;
        s.yaw=target.ry+Math.atan2(Math.sin(delta),Math.cos(delta))*ease(clamp((duration-sec-2)/4));
      }
      s.pitch*=-.32;
      s.stage=({climb:'approach',roll:'land',taxi:'arrive',push:'dock',release:'dock'})[s.stage];
      return s;
    }
    return curve((sec-out.end)/cruise);
  }
  return {duration,pose,target,taxi:out.taxi};
}

// Non-overlapping room claims for the two possible terminals at each field.
// The server releases the claim on departure, cancellation or disconnect.
const terminalId=(field,t)=>airports.indexOf(field)*2+place(field,t);
export const terminalSlot=(field,t)=>'car-'+terminalId(field,t);
// One player may have the published timetable while another uses fallback flights.
// The wire allows 14 alphanumeric characters. Use the same departure ID
// as the pilot claim, leaving room for the destination and hub slot.
export function flightRoom(field,t,run) {
  return 'jet'+terminalId(field,t).toString(36)+run.dest.code.toLowerCase()+run.slot.toString(36);
}

// Older tickets may have a checked bag without a printed claim number.
export function bagReceipt(tag) {
  const tr=text=>globalThis.__i18n?.tr?.(text)??text;
  return tag===true ? tr('부친 가방을 받았습니다.') :
    tr('수하물표 {0} / 부친 가방을 받았습니다.').replace('{0}',tag);
}

// Outside a terminal there is no belt to settle the checked bag.
function withBagReceipt(message,trip) {
  if(trip?.bag!=='sent')return message;
  const tag=trip.tag||true;
  trip.bag='';
  trip.tag=null;
  return message+' / '+bagReceipt(tag);
}

// A passenger borrows only an aircraft mesh, never the player's saved vehicle.
// This object outlives the origin's streamed geometry.
export function passengerTrip(st,field,t,run,toast,time=clock,spot,booking,bagTag) {
  // Flight numbers repeat. Only this route, terminal and departure slot share a
  // cabin. Publish a stationary local pose like the train, never a walking
  // avatar crossing hundreds of network cells at cruising speed.
  const room=flightRoom(field,t,run);
  const flightKey=`${run.slot}/${run.number}/${run.dest?.code??''}`;
  const prior=st.airTrip?.flightKey===flightKey?st.airTrip:null;
  const seats=booking??seatPlan(st,room,run,time,toast), net=seats.net;
  // The boarding stand already settled a transferred plan against its
  // departure snapshot. Only a new in-flight plan needs an initial seat.
  if(!booking && !seats.restore(prior?.seat))seats.depart(spot||{x:.4,z:17});
  const route=itinerary(field,t,run.dest,run),ticket=st.tpFrom;
  // Only a boarding passenger transfers a bag. Hub check-in already owns
  // its pass. Regional walk-ups must not inherit an earlier trip's tag.
  // This stays local to the traveller and out of the shared seat packet.
  if(!t.hub)st.airTrip={
    flightKey,flight:null,seat:seats.mine?.label??null,
    companion:seats.companion?.label??null,
    companionPolicy:seats.companionPolicy??null,
    stage:0,arrived:false,
    bag:bagTag?'sent':'hand',tag:bagTag||null
  };
  const trip=st.airTrip;
  let elapsed=0, lastTime=0, aircraft,pose=route.pose(0),stage,angle=pose.yaw+.87;
  let captain, lost=0, exit=false;
  // The fleet can fill this trip's empty group after takeoff. Cache only
  // parts already present. Detail changes replace geometry on the same mesh.
  let wheels, fanL, fanR;
  const end=(arriving=false)=>{
    // A passenger can switch seats and then stand again before arrival.
    if(arriving&&!route.target.hub&&trip&&trip===st.airTrip&&seats.lastSeat)trip.seat=seats.lastSeat.label;
    seats.close();
    aircraft?.removeFromParent();
    // The destination consumes the pass on a normal arrival. A cancelled
    // ride, pilot disconnect or unloaded terminal never reaches that code.
    if(!arriving && trip && st.airTrip===trip)st.airTrip=null;
    st.airRide=null;
    st.hallEye=false;
    st.vy=0;
  };
  return {
    run,route,net,seats,field,spot,get manual(){return !!captain;},get model(){return aircraft;},get stage(){return stage;},get elapsed(){return elapsed;},
    get canExit(){return pose.stopped && !lost;},
    leave(){if(this.canExit)exit=true;},
    step(dt,scene,createAircraft,coll,velocity,surfaceAt) {
      if(ticket!==st.tpFrom||st.mode!=='walk')return end();
      if(!aircraft) {
        aircraft=createAircraft('airliner');
        scene.add(aircraft);
      }
      // Catch up after background tabs. If sync corrects a fast device
      // clock backwards, keep flying on subsequent ticks. Cap this extra
      // progress at one frame so restoring the clock cannot count time twice.
      const scheduled=time.now()/1000-run.at;
      elapsed=Math.min(route.duration,scheduled<elapsed
        ? elapsed+Math.max(0,Math.min(dt,scheduled-lastTime))
        : scheduled);
      lastTime=scheduled;
      // Everyone starts on the same taxi route. Once the pilot publishes,
      // stay with that pilot, even past the scheduled arrival time.
      const pilot=st.airCrew?.captain(room);
      if(!captain && pilot && elapsed<=route.taxi+5) {
        captain=pilot.id;
        toast(run.number+', 🧑‍✈️ '+pilot.name);
      }
      if(!captain)pose=route.pose(elapsed);
      else if(!exit && pilot?.id===captain) {
        lost=0;
        const a=pilot.attitude;
        const delta=pilot.tyaw-pose.yaw;
        // The exit must use the actual stopped pose, even just after the
        // final landing packet or a large correction from a background tab.
        const jump=Math.hypot(pilot.tx-pose.x,pilot.ty-pose.y,pilot.tz-pose.z);
        const k=a.gear===3 || jump>100 ? 1 : 1-Math.exp(-24*dt);
        const blend=(from,to)=>from+k*(to-from);
        pose={stage:'manual',x:blend(pose.x,pilot.tx),y:blend(pose.y,pilot.ty),z:blend(pose.z,pilot.tz),
          yaw:pose.yaw+k*Math.atan2(Math.sin(delta),Math.cos(delta)),
          pitch:blend(pose.pitch||0,a.pitch),roll:blend(pose.roll||0,a.roll),
          gear:a.gear>0,stopped:a.gear===3};
      } else if(exit || (lost+=dt)>2) {
        // A disconnected pilot cannot strand a passenger in flight. Leave
        // beside the stopped plane, or use the game's parachute in the air.
        // end() clears the current ticket. Keep only this flight’s pass.
        const pass=trip===st.airTrip?trip:null;
        end();velocity.set(0,0,0);
        st.pos.set(pose.x+Math.cos(pose.yaw)*3,pose.y,pose.z-Math.sin(pose.yaw)*3);
        const ground=surfaceAt(st.pos.x,st.pos.z,pose.y);
        st.onGround=pose.y-ground<6;
        if(st.onGround) {
          st.pos.y=ground;
          coll.push?.(st.pos,.4,ground+.5);
        } else st.airBail=true;
        st.camPitch=.2;st.camDist=7;
        const message=globalThis.__i18n?.tr?.('비행기에서 내렸습니다.')??'비행기에서 내렸습니다.';
        toast(st.onGround?withBagReceipt(message,pass):message);
        return;
      }
      const {x,y,z,yaw,pitch,gear}=pose;
      const lead=pose.stage==='release'||pose.stage==='push'||pose.stage==='dock' ? .87:.42;
      const diff=yaw+lead-angle;
      angle+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-3*dt));
      velocity.set(x-st.pos.x,y-st.pos.y,z-st.pos.z).multiplyScalar(1/Math.max(.001,dt));
      st.pos.set(x,y,z);
      st.hallEye=true;st.yaw=yaw;st.walkPhase=0;
      aircraft.position.copy(st.pos);
      aircraft.rotation.set(-pitch,yaw,pose.roll||0,'YXZ');
      wheels??=aircraft.getObjectByName('gear');
      fanL??=aircraft.getObjectByName('fanL');
      fanR??=aircraft.getObjectByName('fanR');
      if(wheels)wheels.visible=gear;
      const spin=dt*(gear?13:54);
      if(fanL)fanL.rotation.z+=spin;
      if(fanR)fanR.rotation.z+=spin;
      if(stage!==pose.stage) {
        stage=pose.stage;
        if(stage==='cruise'||stage==='approach')toast(run.number+'   →   '+run.dest.code);
      }
      if(captain)return;
      const remaining=route.duration-elapsed;
      if(remaining<45 && coll.airport?.reserve(route.target,remaining)) {
        if(remaining===0) {
          end(true);velocity.set(0,0,0);
          coll.airport.arrive(route.target,st,toast,run.slot,trip??null);
        }
      } else if(remaining===0) {
        // Keep rendering at the gate while a slow destination downloads.
        this.wait=(this.wait||0)+dt;
        if(this.wait>12) {
          const [ex,ez]=(route.target.hub||route.target).entry;
          // There is no reachable belt when the destination fails to load.
          // Settle this trip only, never a newer ticket on the same player.
          const message=withBagReceipt(run.dest.code,trip===st.airTrip?trip:null);
          end();st.pos.set(ex,(run.dest.abroad?field:run.dest).y,ez);velocity.set(0,0,0);
          st.onGround=true;
          toast(message);
        }
      }
    },
    view(camera,target) {
      const {x,y,z,yaw}=pose;
      const apron=captain?0:1-ease(clamp((Math.min(elapsed,route.duration-elapsed)-5)/3));
      const distance=58-6*apron;
      camera.position.set(x-Math.sin(angle)*distance,y+12+4*apron,z-Math.cos(angle)*distance);
      target.set(x+Math.sin(yaw)*6,y+4,z+Math.cos(yaw)*6);
    }
  };
}
