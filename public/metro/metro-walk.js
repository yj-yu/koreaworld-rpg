import { connectHubs, hubPassage, publicDoor, railRoom, railDoors } from './rail-hubs.js';
import { railNetwork, railAlignment, railLines, intercityGround } from './intercity.js';
import { railReserve } from './rail-reserve.js';
import { railEntrances } from './rail-entry.js';
import { corridors } from './intercity-tracks.js';
import { stationAccess, concourse, joinConcourse, entranceRoute, entryLine, hallLine, entrySlope, levelGate, vestibule } from './metro-concourse.js';
import { railGround } from './metro-surface.js';
import { railTerrain } from './metro-surface-data.js';
import { streetStations } from './metro-exterior.js';
import { streetTraffic } from './metro-street.js';
import { aimSeat, benches, concourseGuests } from './metro-passengers.js';
import { exitProfile } from './metro-entrance.js';
import { LOCKER } from './platform-fittings.js';
import { aimBench, blocked, busyAt, railLayout, slide, turnAt } from './rail-layout.js';
import { laneAt, pitch as lanePitch } from './metro-readers.js';
import { liftRide } from './metro-elevator.js';
import { serviceClock } from './metro-clock.js';
import { doorCenter as door, platformStep, regionalStations, regionalDoors, regionalStreetDoor, firstExitNumber, roomFor, entrancePoint, fareBarrier, stationPath, AISLE, WALK } from './metro-path.js';
import { DECK, connectStairs, rideAt, trainRoom, shift, DWELL } from './metro-rail.js';
import { createTimetable, trainAtPlatform, regionalServices, otherFace, passingTrain } from './metro-service.js';
import { createRegionalTransferPlanner } from './regional-transfer-planner.js';
import { WALL, stationDoors, nearestPortal, mouth, otherDoor, transferPath, betweenDecks, paidBranches } from './metro-transfer.js';
import { doorReach, doorway, removeTransfer, transferMesh, wayfinding } from './metro-tunnel.js';
import { createFinishes } from './metro-finish.js';
import { beltAhead, beltAt, carry, stepUnder, turnBelts, LANE } from './metro-escalator.js';
import { createHall, createOpening } from './metro-hall.js';

const {sin,cos,abs,PI} = Math;
const clamp = (v,a,b) => Math.max(a,Math.min(v,b));
const tr = s => globalThis.__i18n?.tr?.(s) ?? s;
const hint = key => document.body.classList.contains('mb-touch') ? '' : key+'  ';
const title = s => tr(s.labelName+'역');
const primary = s => ({s,pin:s.exits?.[0],width:exitProfile(s,s.exits?.[0]).width,number:firstExitNumber(s),y:s.y,x:s.exitX,z:s.exitZ,yaw:s.exitYaw,scale:s.exits?.[0]?.[4] || 1});
const islandAisle=x=>abs(abs(x)-4.8)<1.55;
const cue = (name,gain) => globalThis.__koopSfx?.cue?.(name,gain,undefined,undefined,{late:true});
const hold = (name,gain,rate) => globalThis.__koopSfx?.hold?.(name,gain,undefined,undefined,{rate});
const tone = () => globalThis.__koopSfx?.cue?.('subway_arrive',.55);

const recordedExpressRides = new WeakSet();
// One token per boarding. A transfer keeps the ticket but starts a fresh ride.
// Capture the leg before cancel() clears st.metro, even on a slow first load.
export async function recordExpressRide(t, dest, game = globalThis.__game) {
  const { ride, line, station } = t;
  if (game?.st?.metro !== t || !ride || recordedExpressRides.has(ride) ||
      (line.brand !== 'ktx' && line.brand !== 'srt') || !station.intercity ||
      !dest.intercity || dest.id === station.id || t.run.order[ride.index] !== dest) return;
  const km = Math.hypot(dest.x - station.x, dest.z - station.z) / 1e3;
  if (!Number.isFinite(km) || km <= 0) return;
  recordedExpressRides.add(ride);
  try {
    const city = game.cities || await game.loadCities?.();
    city?.recordRailRide?.(km);
  } catch {} // An unavailable journey card must never keep the passenger on board.
}

// Every street stair feeds the same unpaid room and paid concourse.
export function createMetroWalk({ T, boxes, scene, st, keys, velVec, camera, renderer, getPerson, surfaceAt,
  citizens, interact, riding, stations, otherExits, services, lineInfo:metroLine, origin, streamer, ground, holes, pavement, tracePass, quality, onJourney, toast, modal, showMap }) {
  const clock=serviceClock();
  const rail=railNetwork(origin);
  const intercity=createTimetable(rail.stations,rail.services,intercityGround(ground),(a,b,line)=>railAlignment(a,b,line,corridors));
  // Keep connection timing separate from renderer state so a missed train can
  // be replanned after midnight and restored without rebuilding the station.
  const transferPlanner=createRegionalTransferPlanner({stations:rail.stations,services:rail.services});
  connectHubs(rail.stations,stations);
  const portals=railEntrances(T,scene,boxes,rail.stations,streamer,surfaceAt,stations);
  const lineInfo=id=>railLines[id] || metroLine(id);
  const exitsOf=s=>s.intercity ? railDoors(primary(s))
    : s.regional ? regionalDoors(s)
    : [primary(s),...(otherExits?.(s) || []).map((a,i)=>({...a,number:a.number || i+2,secondary:true}))];
  const reserve=streamer?.reserveRail && (streamer.rail || railReserve(surfaceAt));
  if(reserve && !streamer.rail)streamer.reserveRail(reserve);
  const passenger=new T.Vector3(), coachEye=new T.Vector3(), commuters=[];
  const seoul=createTimetable(stations,services,railGround((x,z)=>ground(x,z,railTerrain)));
  let exterior, street, finishes, gallery, opening, trip, panel, status, choose, exitButton, regional, local, loading, seatPad;
  // The view on foot is the player's own choice (carjack.js, key C). A coach starts in first person whatever it is.
  const first=()=>!!globalThis.__game?.cj?.fp, SEATED={sit:.46,still:true};
  let behind=false;
  const timetable=s=>s.intercity ? intercity : s.regional ? local : seoul;
  function ui() {
    if (panel) return;
    panel = document.createElement('div');
    panel.id = 'metro-walk';
    status = document.createElement('span');
    const button = fn => {
      const b = document.createElement('button');
      b.type='button';
      b.onclick=()=>{ b.blur(); fn(); };
      return b;
    };
    choose=button(front);
    choose.textContent=tr('노선도');
    exitButton=button(()=>{
      const t=trip;
      if (t?.canLift && !t.ride && !t.cross) {
        const down=t.z<t.path.landing;
        t.lift=liftRide(t,down);
        st.camYaw=t.yaw+(down?PI:0);
        st.camPitch=.05;
        t.canLift=false;
        return;
      }
      if (t?.ride) { sit(t); return; }
      if (restHere(t)) return;
      if (!t || t.ride || t.cross || t.alighting || t.z<t.path.platform) return;
      const i=t.exits.findIndex(e=>Math.hypot(e.x-t.exit.x,e.z-t.exit.z)<.1);
      // Change the wayfinding target only. Never move the fare bank.
      t.exit=t.exits[(i+1)%t.exits.length];
      t.guide=t.room.mouths[(i+1)%t.exits.length];
      t.view.destination(t.exit.number);
      step(0,[0,0,false]);
    });
    panel.append(status,exitButton,choose);
    document.body.append(panel);
  }
  function setPlatform(t,platform,incoming) {
    const table=timetable(t.station);
    t.platform=platform;
    t.line=lineInfo(platform.line);
    t.runs=platform.arrival ? [platform.arrival] : table.runs(platform);
    const run=incoming ? {...incoming.run,start:incoming.index} : trainAtPlatform(t.runs,clock.now()).run;
    t.run=run;
    t.dock=incoming?.index ?? run.start;
    const dock=run.platforms[t.dock];
    if(entryLine(t.station,t.exit.number,t.exit.pin)!==hallLine(t.station,platform.line)) {
      t.exits=entrancesFor(t.station,platform.line);
      t.room=stationRoom(t.station,t.exits,platform.line);
      t.exit=t.exits[0];
      t.base=new T.Vector3().copy(t.room.origin);
    }
    t.guide=t.room.mouths.find(m=>m.exit===t.exit);
    t.path=joinConcourse(connectStairs(accessPath(t.station,dock,t.exits,t.room),t.base,t.room.origin.yaw,dock),t.room);
    // Keep the straight approach to this platform. On either side of
    // the paid landing, offer a separate signed opening for every line.
    t.room.routes ??= new Map();
    if(!t.room.routes.has(platform.line)) {
      const routes=paidBranches(table,t.station,platform.line,t.path);
      for(const p of routes) p.line=lineInfo(p.id);
      t.room.routes.set(platform.line,routes);
    }
    t.path.branches=t.room.routes.get(platform.line);
    rebuild(t);
    dockAt(t,t.dock);
  }
  function serviceClosed(t,s,now,towards) {
    // Crossing an island can switch directions before the half-second
    // refresh. Never reuse the opposite platform's first/last train.
    if (!t.checked || t.checkedStation!==s || t.checkedNext!==towards || Math.abs(now-t.checked)>500) {
      t.checkedStation=s;
      t.checkedNext=towards;
      t.closed=interact()?.metroQuote?.(s,towards)?.closed;
      t.checked=now;
    }
    return t.closed;
  }
  function nextTrain(t,now) {
    const train=trainAtPlatform(t.runs,now);
    const next=t.station.regional ? train.run.order[train.run.start+1] : undefined;
    train.closed=serviceClosed(t,t.station,now,next);
    if (train.closed) train.canBoard=false;
    if (train.run.id!==t.run.id || train.run.start!==t.dock) {
      t.run=train.run;
      t.dock=t.run.start;
      dockAt(t,t.dock);
    }
    if (t.platform.arrival) train.canBoard=false;
    return train;
  }
  const accessPath=(station,dock,exits,room)=>stationAccess(station,dock,exits,room,surfaceAt);
  function stationPlan(station,exits,id) {
    const table=timetable(station);
    const preferred=hallLine(station,id);
    const line=table.platforms(station,preferred).length ? preferred : table.lines(station)[0];
    const deck=table.deck(table.platforms(station,line)[0]);
    const path=accessPath(station,deck,exits);
    const room=station.intercity ? railRoom(exits,path,surfaceAt) : concourse(exits,surfaceAt,path,deck);
    return {station,room,path,deck};
  }
  function stationRoom(station,exits,id) {
    const {room,path}=stationPlan(station,exits,id);
    attachConnection(station,room,path);
    return room;
  }
  function exteriorPlan(s,line,direct,previous) {
    const exits=direct?exitsOf(s).filter(levelGate):entrancesFor(s,line);
    if(!exits.length || !seoul.lines(s).length) return;
    const stamp=[s.x,s.z,Number(!!streamer?.isChunkLoaded?.(Math.floor(s.x/500),Math.floor(s.z/500)))];
    for(const e of exits) {
      e.y??=surfaceAt(e.x,e.z);
      stamp.push(e.x,e.z,e.y,e.yaw);
    }
    if(previous?.length===stamp.length && stamp.every((v,i)=>abs(v-previous[i])<.035)) return;
    const accent=parseInt(lineInfo(line)?.color?.slice(1),16)||0x247064;
    const reach=Math.max(160,...exits.map(e=>Math.hypot(e.x-s.x,e.z-s.z)+65));
    const roads=streamer?.roadSegsAround?.(s.x,s.z,reach,5) || [];
    return {...stationPlan(s,exits,line),stamp,accent,roads};
  }
  function refreshExterior(pos,main,extra) {
    if(!services?.length || !pos) return;
    exterior ||= streetStations(T,scene,exteriorPlan,surfaceAt,streamer,reserve);
    exterior.update(pos,main,extra);
  }
  function attachConnection(station,room,path) {
    if(station.connection && !path.levelGate) {
      const port=publicDoor(room,path,station.connection);
      if(port) {
        port.line=lineInfo(station.connection.lines[0]);
        room.connection=port;
      }
    }
  }
  function entrancesFor(station,line) {
    const exits=exitsOf(station);
    const selected=exits.filter(e=>entryLine(station,e.number,e.pin)===hallLine(station,line));
    if(station.id==='ov-028' && line==='1') return selected.filter(e=>!levelGate(e));
    return selected.length ? selected : exits;
  }
  function dockAt(t,i) {
    const deck=t.run.platforms[i];
    if(reserve && !t.run.order[i].regional) {
      const space=reserve;
      let changed=false;
      for(const j of [i-1,i]) {
        const track=t.run.tracks[j];
        if(!track || !track.exposed) continue;
        const pair=[t.run.order[j].id,t.run.order[j+1].id].sort().join('/');
        if(t.run.order[i].intercity) {
          if(space.add(track,t.line.id+'/'+pair))changed=true;
        } else {
          track.streamer=streamer;
          if(space.addMetro(track,'ride/'+t.line.id+'/'+pair))changed=true;
        }
      }
      if(changed) streamer.reserveRail(space);
    }
    t.view.dock(deck,t.run,i);
    const host=t.view;
    const station=t.run.order[i],table=timetable(station);
    const face=otherFace(table,t.run,i,t.line.id);
    if (!face && host.other) {
      host.other.scene.add(host.other.platformRoom,host.other.train);
      host.other.dispose(); host.other=null;
    }
    t.opposite=deck.island && face?.platform.next ? face.platform : null;
    const exits=i===t.dock?t.exits:entrancesFor(station,t.line.id);
    const room=i===t.dock?t.room:stationRoom(station,exits,t.line.id);
    const access=p=>connectStairs(accessPath(station,p,exits,room),room.origin,room.origin.yaw,p).link;
    const link=i===t.dock?t.path.link:access(deck);
    let oppositeExit;
    if(face) {
      const other=host.other ??= createHall(T,boxes,t.path,station,t.line,finishes,t.exit.number);
      other.runs=face.runs;
      other.destinationName=face.platform.next ? title(face.platform.next)+' 방면' : tr('하차 전용');
      const opposite=other.runs[0],across=opposite.platforms[opposite.start];
      other.dock(across,opposite,opposite.start);
      other.rear(deck.island ? title(t.run.order[i+1] || t.run.order[1]) : '');
      other.sideDoors(across,[]);
      other.pair(across);
      host.pair(deck);
      // An island shares the centre stair. Across a pair of tracks the
      // other platform needs its own visible flight behind the exit sign.
      if(!deck.island) oppositeExit=doorway(access(across),true);
      if(other.platformRoom.parent!==host.scene) host.scene.add(other.platformRoom,other.train);
    }
    host.rear(t.opposite ? title(t.opposite.next) : '');
    host.tunnels.update(link,oppositeExit);
    host.follow(t.run,t.ride?.index ?? i,t.ride?.distance ?? 0,i);
    t.shown=i;
    sideDoors(t,i);
  }
  function sideDoors(t,i,back) {
    const station=t.run.order[i],here=t.line.id,deck=t.run.platforms[i];
    const table=timetable(station);
    const current=i===t.dock ? t.platform : table.locate(t.run,i,here);
    const alternatives=table.platforms(station,here).filter(p=>p!==current);
    if (back?.arrival) alternatives.push(back);
    const doors=stationDoors(table,station,here,alternatives,t.opposite);
    for (const p of doors) {
      p.platform ||= table.platforms(station,p.id)[0];
      p.line=lineInfo(p.id);
      p.hint=p.id!==here ? '' : p.platform.next ? title(p.platform.next)+' 방면' : '하차 전용';
      const run=p.platform.arrival || table.runs(p.platform)[0],target=run.platforms[run.start];
      const next=betweenDecks(table,station,deck,target)[0] || target;
      p.rise=(next.y-deck.y)/2 || DECK/2;
    }
    t.doors=doors;
    t.view.sideDoors(deck,doors);
  }
  function beginPassage(t,p,input) {
    const to={station:t.station,base:t.base,exit:t.exit,room:t.room,exits:t.exits,gateOpen:0};
    setPlatform(to,p.platform);
    if (p.id===t.line.id && t.platform.arrival) sideDoors(to,to.dock,t.platform);
    const a=p.a || mouth(t.run.platforms[t.dock],p);
    const deck=to.run.platforms[to.dock];
    const out=otherDoor(a,deck,to.doors.filter(d=>d.id===t.line.id && (p.id!==t.line.id || d.platform===t.platform)));
    if (!out) { to.view.dispose(); return; }
    const b=mouth(deck,out);
    const link=p.link || transferPath(a,b,betweenDecks(timetable(t.station),t.station,a,deck));
    if (!link) { to.view.dispose(); return; }
    const mesh=transferMesh(T,link,p.line.color,finishes,t.station);
    if (p.id!==t.line.id) wayfinding(T,mesh,link,t.line,p.line);
    startCross(t,p,out,to,link,mesh,input,false);
  }
  function startCross(t,p,out,to,link,mesh,input,betweenHalls) {
    t.view.passage(p);
    to.view.passage(out);
    gallery.add(mesh);
    t.cross={scene:gallery,public:betweenHalls,p,out,to,link,mesh,d:0,side:Math.sign(input),lateral:0,
      start:doorReach(link),end:link.length-doorReach(link,true)};
    const a=link.points[0];
    st.camYaw=a.yaw+PI;
    st.yaw=a.yaw;
    t.yaw=a.yaw;
    crossStep(t,0,0,input,false);
  }
  // This tunnel joins two unpaid concourses. The outgoing ticket must
  // have settled at the old gates. The new ticket starts at the new gates.
  function changeHall(t,p,side) {
    if(t.barrier.ticket || t.barrier.pending || t.transfer || t.settle?.pending) return;
    const target=p.target;
    if(target.intercity) portals.prepare(target);
    const exit=exitsOf(target)[0];
    const to=prepareTrip(exit,{x:0,z:0});
    const out=to?.room.connection;
    if(!out || out.target!==t.station) {to?.view.dispose();return;}
    const link=hubPassage(p.a,out.a);
    const mesh=transferMesh(T,link,to.line.color,finishes,t.station.intercity?t.station:target);
    wayfinding(T,mesh,link,t.line,to.line);
    startCross(t,p,out,to,link,mesh,side,true);
  }
  function releasePassage(t,complete) {
    const {p,out,to,mesh,public:betweenHalls}=t.cross;
    removeTransfer(mesh);
    t.cross=null;
    if(betweenHalls) {
      const old=complete?t:to;
      old.barrier.cancel();
      old.view.dispose();
      if(complete) trip=st.metro=to;
      const active=trip,port=complete?out:p;
      active.view.passage(null);
      active.x=port.x-port.side*.52;
      active.z=port.z+(port.side?0:.53);
      active.yaw=active.room.origin.yaw;
      active.guide=null;
      active.hallPan=active.pan=0;
      st.camYaw=port.a.yaw;
      st.yaw=port.a.yaw+PI;
      return step(0,[0,0,false]);
    }
    if (complete) {
      t.view.dispose();
      Object.assign(t,to);
      t.blocked=false;
      t.wasOpen=false;
    } else to.view.dispose();
    const port=complete ? out : p;
    t.view.passage(null);
    if(port.a) {
      t.x=port.side*4.15;
      t.z=port.z;
      t.yaw=t.room.origin.yaw;
      st.camYaw=t.yaw+port.side*PI/2;
      st.yaw=st.camYaw+PI;
      return step(0,[0,0,false]);
    }
    t.x=port.side*(WALL-.18);
    t.z=t.path.edge-port.inset;
    t.yaw=t.run.platforms[t.dock].yaw;
    st.camYaw=t.yaw+port.side*PI/2;
    t.aisle=complete ? st.camYaw : null;
    st.yaw=st.camYaw+PI;
    step(0,[0,0,false]);
  }
  function posePerson(pos) {
    const person=getPerson();
    person.position.copy(pos);
    person.rotation.set(0,st.yaw,0);
    const rig=person.userData;
    if (rig.ll && rig.rl && rig.la && rig.ra) {
      const swing=sin(st.walkPhase)*Math.min(.9,velVec.length()*.25);
      rig.la.rotation.x=swing; rig.ra.rotation.x=-swing;
      rig.ll.rotation.x=-swing*.9; rig.rl.rotation.x=swing*.9;
    }
  }
  function crossStep(t,dt,fwd,side,run) {
    t.adjacent=null;
    const c=t.cross,{link,to}=c;
    // Holding the same sidestep key through the doorway keeps walking.
    // Once released the usual controls work relative to the corridor.
    if (!side) c.side=0;
    if (c.side && side) { fwd=Math.sign(side)*c.side; side=0; }
    const speed=run?5:2.1;
    if (!modal() && (fwd || side)) {
      const a=st.camYaw+PI-Math.atan2(side,fwd);
      c.d+=cos(a-t.yaw)*speed*dt;
      // Taper the walkable width before the stairs so a camera looking
      // back along the outer rail also stays inside the narrower doorway.
      const half=Math.min(link.at(c.d-2.6).half,link.at(c.d).half,link.at(c.d+2.6).half);
      c.lateral=clamp(c.lateral+sin(a-t.yaw)*speed*dt,.38-half,half-.38);
      if (c.d<0 || c.d>=link.length) return releasePassage(t,c.d>=link.length);
      st.yaw=a;
      st.walkPhase+=dt*speed*1.7;
      velVec.set(sin(a)*speed,0,cos(a)*speed);
    }
    const frame=link.at(c.d);
    follow(t,frame.yaw);
    const pos=shift(frame,c.lateral,0);
    st.pos.set(pos.x,pos.y,pos.z);
    posePerson(st.pos);
    const networkRoom=c.public && !t.station.intercity ? to.station : t.station;
    Object.assign(t.net,{room:roomFor(networkRoom),x:pos.x,y:pos.y,z:pos.z,yaw:st.yaw,sit:0});
    const a=st.camYaw-t.yaw;
    const own=first();
    let d=own ? 0 : Math.min(2.6,st.camDist);
    if (abs(sin(a))>.01) d=Math.min(d,(frame.half-.13-Math.sign(sin(a))*c.lateral)/abs(sin(a)));
    const behind=c.d+cos(a)*d;
    const at=link.at(behind);
    const eye=shift(at,c.lateral+sin(a)*d,behind-clamp(behind,0,link.length));
    if(own) lookOut(pos,1.62,st.camYaw,clamp(st.camPitch,-.6,1));
    else {
      nearPlane(.3);
      camera.position.set(eye.x,eye.y+1.69,eye.z);
      camera.lookAt(pos.x,pos.y+1.55,pos.z);
    }
    t.hideSelf=d<.9;
    // When both ends are in sight, follow the gaze. Keep the room
    // around the camera while it is still outside the corridor.
    c.outside=behind<=0 || behind>=link.length;
    const from=c.d<=c.start, toEnd=c.d>=c.end;
    const forward=from && toEnd ? behind>=link.length || (behind>0 && cos(a)<0) : toEnd;
    const active=forward?to:t;
    const visible=from || toEnd;
    // On a folded route the far leg can otherwise appear through
    // the doorway. Leave space for the whole diagonal of its opening.
    c.far=visible && forward===(cos(a)<0) ? (forward?link.length-behind:behind)+5 : Infinity;
    const view=c.view=active.view;
    const landing=c.public ? (forward?c.out:c.p) : !forward && c.p.a ? c.p : null;
    const train=visible && nextTrain(active,clock.now());
    view.layers(active.path,landing?landing.z:active.path.edge,false,visible);
    if(view.other) view.other.platformRoom.visible=view.other.train.visible=view.platformRoom.visible;
    if(visible) {
      view.update(train.doors,train.pose,active.line.name,train.canBoard,active.station);
      view.crowd.update(interact()?.metroHour?.() ?? 12,train.age,train.closed,active.run,active.dock);
    }
    panel.hidden=modal();
    choose.hidden=exitButton.hidden=true;
    status.textContent=title(t.station)+'   /   '+tr('환승')+'   '+to.line.name+'   '+(to.platform.next ? title(to.platform.next) : tr('하차 전용'))+'   '+Math.ceil(link.length-c.d)+' m';
  }
  function rebuild(t) {
    t.view?.dispose();
    finishes ||= createFinishes(T,tracePass,quality);
    // Furniture keeps clear of the transfer door, which can appear later.
    const port=t.room.connection;
    if(t.station.intercity && (!t.room.layout || t.room.layout.port!==port)) {
      const layout=t.room.layout=railLayout(t.station,t.room,t.path.gate-1.3-t.path.hall,t.path.hall);
      layout.port=port;
      t.room.visitors=t.room.strollers=null;
    }
    t.view=createHall(T,boxes,t.path,t.station,t.line,finishes,t.exit.number);
    if(!gallery) {
      gallery=new T.Scene();
      for(const o of t.view.scene.children) if(o.isLight) gallery.add(o.clone());
    }
    t.view.root.position.copy(t.base);
    t.view.root.rotation.y=t.room.origin.yaw;
    if(port) {
      // Resolve just the far doorway, without building a second station
      // or starting a trip before the passenger crosses the threshold.
      const {target}=port;
      if(target.intercity) portals.prepare(target);
      const line=entranceLine(exitsOf(target)[0]);
      if(line) {
        const other=stationRoom(target,entrancesFor(target,line),line).connection;
        if(other) t.view.connection(hubPassage(port.a,other.a),lineInfo(line));
      }
    }
    t.room.visitors ||= concourseGuests(t.room,t.station,t.path.hall);
  }
  function entranceLine(exit) {
    const station=exit.s,table=timetable(station);
    const preferred=entryLine(station,exit.number,exit.pin);
    return table.platforms(station,preferred).length ? preferred :
      station.lines.find(id=>table.platforms(station,id).length);
  }
  function prepareTrip(exit,point,ticket,incoming) {
    const station=exit.s,table=timetable(station);
    const line=incoming?.line || entranceLine(exit);
    if (!line) return;
    const platform=incoming ? table.locate(incoming.run,incoming.index,line) ||
      {line,arrival:{...incoming.run,start:incoming.index}} : table.platforms(station,line)[0];
    const direct=!incoming && levelGate(exit);
    const exits=direct?[exit]:entrancesFor(station,line);
    const room=stationRoom(station,exits,line);
    const mouth=room.mouths.find(m=>Math.hypot(m.exit.x-exit.x,m.exit.z-exit.z)<.1) || room.mouths[0];
    const base=new T.Vector3().copy(room.origin),yaw=exit.yaw;
    const t={ station,exit:mouth.exit,exits,room,base,yaw, gateOpen:0, x:point?.x ?? incoming.x, z:point?.z,
      barrier:fareBarrier(active=>interact().metroEnter(station,active)), transfer:ticket,
      action, front, swapView, cancel, step, draw, net:{} };
    setPlatform(t,platform,incoming);
    if(!incoming) {
      t.path.use(mouth);
      t.view.entrance(t.path.route);
      t.z+=t.path.lip;
    }
    if (incoming) {
      t.z=t.path.edge+incoming.z;
      t.yaw=t.run.platforms[t.dock].yaw;
    }
    return t;
  }
  function enter(exit,point,ticket,incoming) {
    street?.hide();
    clock.sync();
    const t=prepareTrip(exit,point,ticket,incoming);
    if(!t) return;
    const {yaw,station}=t;
    ui();
    trip=st.metro=t;
    t.indoor=()=>trip===t ? indoor(t) : null;
    document.body.classList.add('metro-inside');
    import('../ui/indoor-map.js').catch(()=>{});
    st.vy=0; st.onGround=true; st.camYaw=t.yaw+(ticket?0:PI); st.camPitch=ticket ? .13 : .32;
    st.yaw=st.camYaw+PI;
    velVec.set(0,0,0);
    if (ticket) {
      // Charge any extra only at the real exit. A transfer never passes
      // this reader and a declined card can be retried after stepping back.
      t.settle=fareBarrier(active=>interact().metroExit(ticket,station,active));
      t.alighting={time:clock.now(),x:t.x,z:t.z};

      t.wasOpen=true;
      keys.clear();
      tone();
    }
    step(0,[0,0,false]);
  }
  function cancel() {
    if (!trip) return;
    opening?.hide();
    if (trip.cross) {
      const {mesh,to}=trip.cross;
      removeTransfer(mesh);
      to.view.dispose();
    }
    citizens?.()?.endMetro();
    commuters.length=0;
    if(st.doing===SEATED) st.doing=null;
    trip.barrier.cancel();
    trip.settle?.cancel();
    trip.view.dispose();
    trip=st.metro=null;
    document.body.classList.remove('metro-inside');
    panel.hidden=true;
    velVec.set(0,0,0);
    st.vy=0; st.onGround=true;
  }
  function leave(t) {
    const {x,z}=t.path.mouth.lip;
    const px=x+t.x*cos(t.yaw)-.65*sin(t.yaw), pz=z-t.x*sin(t.yaw)-.65*cos(t.yaw);
    st.pos.set(px,surfaceAt(px,pz),pz);
    getPerson().position.copy(st.pos);
    cancel();
  }
  const nearby=[];
  let turned;
  // The stairs under the street are a scene of their own, so nothing waits
  // for their shaders and the first picture stopped a phone for 30 ms.
  // Hand them to the driver while the nearest entrance is still far away.
  // One picture is asked for at a made-up mouth in front of the camera and
  // compiled instead of drawn.
  let warmed=false, drawFrom=0;
  const ahead=new T.Vector3();
  const within=(x,z,pos,d)=>abs(pos.x-x)<d && abs(pos.z-z)<d;
  function comingUp(main,extra,exits,pos,d) {
    for(const s of main) if(within(s.exitX,s.exitZ,pos,d)) return true;
    for(const a of extra) if(within(a.x,a.z,pos,d)) return true;
    return !!regional && (exits || []).some(a=>within(a.x,a.z,pos,d));
  }
  const makeOpening=()=>opening ||= createOpening(T,boxes,scene,renderer,camera,stationPath(),holes,pavement);
  function warmStairs() {
    if(!opening) { makeOpening(); return; } // compile in a later frame
    if(!renderer.compile || !renderer.isWebGLRenderer) { warmed=true; return; }
    camera.getWorldDirection(ahead).multiplyScalar(9).add(camera.position);
    const draw=renderer.render;
    let built=false;
    renderer.render=(stairs,view)=>{ built=true; renderer.compile(stairs,view); };
    try {
      opening.render({x:ahead.x,y:Math.min(ahead.y,camera.position.y-.3),z:ahead.z,yaw:0,scale:1},null,null,true);
    } catch(e) { warmed=true; console.warn('[metro] stairs not warmed',e); }
    finally {
      renderer.render=draw;
      opening.hide();
    }
    // Looking straight up the mouth is out of view: try again next frame.
    if(built) { warmed=true; drawFrom=performance.now()+250; }
  }
  // Pavement height at a mouth, asked again four times a second and for one mouth a frame.
  const levels=new Map();
  let asked=0;
  function levelAt(x,z,now) {
    const key=x+','+z;
    let v=levels.get(key);
    if(!v) {
      if(levels.size>63) levels.clear();
      levels.set(key,v={y:surfaceAt(x,z),t:now});
    } else if(now-v.t>250 && asked!==now) {
      asked=now;
      v.t=now;
      v.y=surfaceAt(x,z);
    }
    return v.y;
  }
  let lastRegional;
  function approach(pos, main, extra, disabled) {
    opening?.hide();
    if(!trip && scene.userData.railNear && services?.length) {
      street ||= streetTraffic(T,scene,boxes,stations,seoul,lineInfo,clock,s=>interact()?.metroQuote?.(s)?.closed);
      street.update(pos);
    }
    const walking=!trip && !disabled && st.mode==='walk' && !st.seat && !st.bike && !riding();
    const exits=scene.userData.mx;
    if ((walking || trip?.station.intercity) && scene.userData.metroData && !regional) {
      loading ||= import('../journey/metro-data.js').then(({METRO_DATA:d})=>{
        regional=regionalStations(d,scene.userData.metroData);
        if (regional.length) {
          local=createTimetable(regional,regionalServices(d,regional),ground);
          connectHubs(rail.stations,regional);
          if(trip?.station.intercity && trip.station.connection && !trip.room.connection && !trip.cross && !trip.ride) {
            attachConnection(trip.station,trip.room,trip.path);
            if(trip.room.connection) {
              rebuild(trip);
              trip.view.entrance(trip.path.route);
              dockAt(trip,trip.dock);
            }
          }
        }
        if (!regional.length) { regional=null; loading=null; }
      }).catch(()=>{ loading=null; });
    }
    if (trip || st.mode==='fly') return;
    // Keep the walking trigger local. Other visible mouths only need
    // a small street view, including when passing on a bike or in a car.
    nearby.length=0;
    const range=64, pad=range+3;
    let closest, min=16*16;
    function consider(e) {
      const {x,z}=entrancePoint(e,pos);
      const d=x*x+z*z;
      if (d>range*range) return;
      if (walking && d<min) { min=d; closest=e; }
      nearby.push({exit:e,d});
    }
    const railStop=portals.update(pos);
    if(railStop) for(const e of exitsOf(railStop)) consider(e);
    for (const s of main) if (abs(pos.x-s.exitX)<pad && abs(pos.z-s.exitZ)<pad) consider(primary(s));
    for (const a of extra) if (abs(pos.x-a.x)<pad && abs(pos.z-a.z)<pad)
      consider({s:a.s,number:a.e[3],pin:a.e,x:a.x,y:a.y,z:a.z,yaw:a.yw,width:exitProfile(a.s,a.e).width,scale:a.e[4]||1});
    if (regional) for (const a of exits || []) if (abs(pos.x-a.x)<pad && abs(pos.z-a.z)<pad && a.name) {
      const exit=regionalStreetDoor(regional,a,lastRegional);
      if (exit) { lastRegional=exit.s; consider(exit); }
    }
    if (!warmed && comingUp(main,extra,exits,pos,190)) warmStairs();
    if (!nearby.length) return;
    const seen=performance.now();
    turnBelts(Math.min(.1,(seen-(turned ?? seen))/1000));
    turned=seen;
    makeOpening();
    if (closest && abs(pos.y-closest.y)>3) closest=null;
    const p=closest && entrancePoint(closest,pos);
    if (closest) fitEntranceCamera(closest,pos,p);
    nearby.sort((a,b)=>a.d-b.d);
    for (const {exit} of nearby) {
      if(!exit.s.intercity) exit.y=Math.max(exit.y,exit===closest ? surfaceAt(exit.x,exit.z) : levelAt(exit.x,exit.z,seen));
      // Just arrived beside a station: a quarter second for the shaders, except at the mouth being walked into.
      if(seen<drawFrom && exit!==closest) continue;
      if (!exit.s.intercity && entrySlope(exit)<0) {
        exit.accent=lineInfo(entryLine(exit.s,exit.number,exit.pin))?.color;
        opening.render(exit,null,null,exit!==closest);
      }
    }
    if (!closest) return;
    if (!st.onGround || modal() || !interact() || interact().inside || interact().open ||
        st.home?.active || document.body.classList.contains('ui-modal') || velVec.lengthSq()<.01) return;
    // Crossing the front lip is sufficient. No action key, click or menu.
    if (abs(p.x)>1.33*closest.scale*(closest.width??1) || p.z<0 || p.z>.95 || abs(pos.y-surfaceAt(pos.x,pos.z))>1) return;
    if (velVec.x*sin(closest.yaw)+velVec.z*cos(closest.yaw)<.35*velVec.length()) return;
    enter(closest,p);
  }
  function fitEntranceCamera(closest,pos,p) {
    // While looking out of an exit, keep the camera in front of the
    // canopy's back wall. Recover the user's zoom as they walk away.
    const eye=entrancePoint(closest,camera.position);
    if (p.z<=0 && abs(p.x)<2.1 && eye.z>2.6*closest.scale && abs(eye.x)<3) {
      const ratio=(2.6*closest.scale-p.z)/(eye.z-p.z);
      const c=camera.position;
      c.set(pos.x+(c.x-pos.x)*ratio,Math.min(pos.y+2.12,pos.y+1.44+(c.y-pos.y-1.44)*ratio),pos.z+(c.z-pos.z)*ratio);
      camera.lookAt(pos.x,pos.y+1.35,pos.z);
    }
  }
  // The train's own axes: x to the front cab, z across from the centreline.
  // The passenger's axes turn round with the side the doors are on.
  const heading=t=>t.run.platforms[t.shown].island ? -1 : 1;
  function freeSeat(t) {
    const s=heading(t), a=st.camYaw-t.yaw;
    const peers=scene.children.find(c=>c.name==='mp-peers')?.children || [];
    return aimSeat(!!t.line.brand,s*t.x,s*(t.z-t.path.edge-1.7),-s*sin(a),-s*cos(a),st.camPitch,
      q=>t.view.crowd.taken(q) || peers.some(({visible,position:p,userData:u})=>visible && (u.sit || p.y<-.2) && Math.hypot(p.x-q.x,p.z-q.z)<.35));
  }
  function stand(t) {
    if(!t.ride.seated) return;
    t.ride.seated=null;
    if(st.doing===SEATED) st.doing=null;
    t.view.crowd.sit(null);
    t.z=t.path.edge+1.8;
  }
  // F, E or the button: take the free seat in view, or get up again.
  function sit(t) {
    const r=t.ride;
    if(r.seated) return stand(t);
    if(r.cab || !r.inside) return;
    const q=freeSeat(t), s=heading(t);
    if(!q) { toast?.(tr('빈 좌석 가까이에서 앉을 수 있어요')); return; }
    r.seated=q;
    st.doing=SEATED;
    t.view.crowd.sit(q);
    t.x=s*q.x;
    t.z=t.path.edge+1.7+s*q.z;
    // Express seats face the front cab, metro benches face the aisle.
    st.camYaw=t.line.brand ? (r.pose.axis?.yaw ?? r.pose.yaw)-PI/2 : t.yaw+(s*q.z>0?0:PI);
    st.yaw=st.camYaw+PI;
    st.camPitch=.04;
    // From behind there is only the wall or a seat back. Look at the sitter.
    if(behind) st.camYaw+=PI;
  }
  // The benches of a mainline hall. Seats of guests and other players stay theirs.
  const inHall=t=>!!t?.room.layout && !t.ride && !t.cross && !t.alighting && !t.lift && t.z>=t.path.hall && t.z<t.path.gate-1.3;
  const shown=q=>q.held || q.share==null || q.share<busyAt(interact()?.metroHour?.() ?? 12);
  const spot=new T.Vector3();
  function benchAhead(t) {
    const {layout,visitors}=t.room, a=st.camYaw-t.yaw, {hall}=t.path;
    const peers=scene.children.find(c=>c.name==='mp-peers')?.children || [];
    return aimBench(layout,t.x,t.z-hall,-sin(a),-cos(a),i=>visitors.some(q=>q.seat===i && shown(q)) ||
      peers.some(({visible,position:p})=>visible && Math.hypot(p.x-place(t,layout.seats[i].x,hall+layout.seats[i].v,0,spot).x,p.z-spot.z)<.35));
  }
  function getUp(t) {
    const {seat,x,z}=t.rest, v=seat.v+seat.s*.68;
    t.rest=null;
    if(st.doing===SEATED) st.doing=null;
    if(blocked(t.room.layout,seat.x,v)) { t.x=x; t.z=z; }
    else { t.x=seat.x; t.z=t.path.hall+v; }
  }
  function restHere(t) {
    if(!inHall(t)) return false;
    if(t.rest) { getUp(t); return true; }
    const seat=benchAhead(t);
    if(!seat) return false;
    t.rest={seat,x:t.x,z:t.z};
    t.guide=t.turn=null;
    t.hallPan=t.pan=0;
    st.doing=SEATED;
    t.x=seat.x; t.z=t.path.hall+seat.v;
    st.yaw=t.yaw+seat.turn;
    st.camYaw=st.yaw+PI;
    st.camPitch=.08;
    return true;
  }
  // Passengers on their way from the doors to the trains and back, as a
  // function of the clock. Each keeps to a track of their own.
  function strollers(t,now) {
    const {layout,mouths}=t.room, {hall,gate,landing}=t.path;
    const list=t.path.strollers ||= Array.from({length:layout.people.walkers},(_,i)=>{
      const m=mouths[i*3%mouths.length], lane=((i*2)%5-2)*1.15, w=turnAt(layout.span,Math.sign(m.x)), points=[];
      const out=(i&1)===1, side=out?.55:-.55;
      const door=entranceRoute(t.path,t.room,m);
      for(let d=Math.max(0,door.length-6);d<door.length-.2;d+=.5) points.push(shift(door.at(d),side,0));
      const local=[[m.x+side,.3],...(abs(m.x)>3.4?[[w.x+side*.6,w.v]]:[]),[lane*.8,gate-hall],[lane*.5,landing-hall]];
      for(let j=1;j<local.length;j++) {
        const [a,b]=local[j-1],[c,d]=local[j],n=Math.ceil(Math.hypot(c-a,d-b)/.5);
        for(let k=0;k<n;k++) points.push(shift(t.path.frame(hall+b+(d-b)*k/n),a+(c-a)*k/n,0));
      }
      // Down the first stairs, out of sight.
      for(let d=0;d<4.5;d+=.3) points.push(shift(t.path.frame(landing+d),lane*.5,0));
      if(out) points.reverse();
      let length=0;
      const at=points.map((p,j)=>({x:p.x,y:p.y,z:p.z,d:j?length+=Math.hypot(p.x-points[j-1].x,p.z-points[j-1].z):0}));
      return {q:{id:'metro/'+t.station.id+'/way/'+i,mode:'walk',platform:true,share:(i+.4)/layout.people.walkers,bag:i%3===2?0:1+i*3%7},
        at,length,speed:1.15+.12*(i%4),gap:7+i*5%17,start:i*13.7};
    });
    for(const s of list) {
      const {q,at}=s, period=s.length/s.speed+s.gap;
      if(q.held && q.x!=null) continue;
      const u=((now/1000+s.start)%period+period)%period*s.speed;
      q.away=u>=s.length;
      if(q.away) continue;
      let lo=0,hi=at.length-1;
      while(hi-lo>1) { const m=(lo+hi)>>1; if(at[m].d<=u) lo=m; else hi=m; }
      const a=at[lo],b=at[hi],f=(u-a.d)/(b.d-a.d || 1);
      q.x=a.x+(b.x-a.x)*f; q.y=a.y+(b.y-a.y)*f; q.z=a.z+(b.z-a.z)*f;
      const e=at[Math.min(at.length-1,hi+1)],s0=at[Math.max(0,lo-1)];
      q.yaw=Math.atan2(e.x-s0.x,e.z-s0.z);
    }
    return list;
  }
  // A lit pad on the cushion shows which seat F takes.
  function markSeat(t,q) {
    let m=t.view.train.getObjectByName('metro-seat-mark');
    if(!m) {
      if(!q) return;
      m=new T.Mesh(new T.PlaneGeometry(.38,.36).rotateX(-PI/2),
        seatPad ??= new T.MeshBasicMaterial({color:0x7dffc4,transparent:true,opacity:.5,depthWrite:false}));
      m.name='metro-seat-mark';
      t.view.train.add(m);
    }
    // The high back of an express seat would hide the pad from behind.
    seatPad.depthTest=!t.line.brand;
    m.visible=!!q;
    if(q) m.position.set(q.x,t.line.brand ? .487 : .515,t.line.brand ? q.z : q.z-Math.sign(q.z)*.1);
  }
  // Key C and the view button. On board it answers here, elsewhere the
  // caller switches the common walking view.
  function swapView() {
    const r=trip?.ride;
    if(!r) return false;
    if(r.cab) return front();
    behind=!behind;
    if(r.seated) st.camYaw+=PI;
    r.manual=true;
    toast?.(tr(behind ? '🎥 3인칭 시점' : '👁 1인칭 시점'));
    return true;
  }
  // Aim from the passenger's own eyes. Walls can be a hand's breadth away.
  function lookOut(pos,height,yaw,pitch) {
    nearPlane(.1);
    camera.position.set(pos.x,pos.y+height,pos.z);
    camera.lookAt(pos.x-sin(yaw),camera.position.y-Math.tan(pitch),pos.z-cos(yaw));
  }
  function nearPlane(d) {
    if(camera.near===d) return;
    camera.near=d;
    camera.updateProjectionMatrix();
  }
  // Behind the passenger in the coach, short of its walls, ends and ceiling.
  function followCoach(t,pitch) {
    const a=st.camYaw-t.yaw, dx=sin(a), dz=cos(a), {seated}=t.ride;
    const z=t.z-t.path.edge-1.7, pivot=seated?1.08:1.45;
    // The high back of the next row would hide a sitter from further away.
    const row=seated && t.line.brand;
    let d=row ? .74 : 2.3;
    if(abs(dx)>.01) d=Math.min(d,(AISLE+.35-Math.sign(dx)*t.x)/abs(dx));
    if(abs(dz)>.01) d=Math.min(d,(1.16-Math.sign(dz)*z)/abs(dz));
    d=Math.max(.05,d);
    camera.position.copy(place(t,t.x+dx*d,t.z+dz*d,0,coachEye));
    camera.position.y+=clamp(pivot+(row?.34:0)+Math.tan(pitch)*d,.5,2.02);
    camera.lookAt(passenger.x-sin(st.camYaw)*.3,passenger.y+pivot,passenger.z-cos(st.camYaw)*.3);
    return d<.62;
  }
  function action() {
    if (trip?.ride && !trip.ride.cab) { sit(trip); return true; }
    if (restHere(trip)) return true;
    return front();
  }
  function front() {
    if (trip?.lift) return true;
    if (trip?.ride) {
      stand(trip);
      const r=trip.ride;
      r.cab=!r.cab;
      // Look down the track on taking the seat, and back into the coach at
      // the same angle as before on leaving it.
      if(r.cab) {
        r.saloon=[st.camYaw-trip.yaw,st.camPitch];
        st.camYaw=(r.pose.axis?.yaw ?? r.pose.yaw)-PI/2;
        st.camPitch=.11;
      } else {
        st.camYaw=trip.yaw+r.saloon[0];
        st.camPitch=r.saloon[1];
      }
    }
    else if (trip && !trip.cross && !trip.alighting && !modal()) showMap(true);
    return true;
  }
  function boardTrain(t,train) {
    const ticket=t.transfer || t.barrier.ticket;
    if (!ticket) return;
    t.ride={...rideAt(t.run,train.cycle,clock.now()),cycle:train.cycle,start:clock.now(),from:t.z,
      look:st.lastMouse,room:trainRoom(t.run,train.cycle,t.dock)};
    st.camPitch=.12;
    if (t.station.intercity) {
      const ahead=t.run.order.slice(t.dock);
      interact()?.railTell?.(t.line.id,ahead.map(s=>stopOf(t.line.id,s)),ahead.map(s=>s.name));
    }
  }
  // Place of a station in the stopping order that lib/rail-fare.js prices.
  const stopOf=(line,s)=>railLines[line].indices.indexOf(s._i-2000);
  function arrive(t,i) {
    const dest=t.run.order[i], ticket=t.transfer || t.barrier.ticket;
    const incoming={run:t.run,index:i,line:t.line.id,x:t.x,z:t.z-t.path.edge};
    const r=t.run, laps=r.lapTrains ? (t.ride.activeCycle-t.ride.cycle)/r.lapTrains : 0;
    ticket.metres=(ticket.metres || 0)+r.metres[i]-r.metres[t.dock]+(laps ? laps*r.metres[(r.order.length-1)/2] : 0);
    if (dest.intercity && i!==t.dock) {
      (ticket.rides ||= []).push([t.line.id,stopOf(t.line.id,r.order[t.dock]),stopOf(t.line.id,dest)]);
      recordExpressRide(t, dest);
    }
    if (t.station!==dest) onJourney?.(t.station,dest,t.line.brand,r.times[i]-r.times[t.dock]-DWELL,interact()?.metroRun?.(t.station,dest));
    cancel();
    if(dest.intercity) portals.update(dest);
    enter(primary(dest),null,ticket,incoming);
  }
  // Paramedics and officers who come down here: npc/room-help.js. The hall,
  // the platform and the coach each have axes of their own.
  function indoor(t) {
    const {path}=t, scene=citizens?.()?.metroGroup;
    if(!scene || t.cross || t.lift) return null;
    // Who answers: npc/place-police.js. On the way it is whoever waits at the next stop.
    const i=t.ride?.index, stop=t.ride ? t.run.order[i+1] ?? t.run.order[i] : t.station;
    const where={type:t.line.brand ? 'rail' : 'metro',line:t.line.id,station:stop?.name,moving:!!t.ride};
    const now=()=>({at:{...t.ride.pose,yaw:t.yaw},turned:!!t.run.platforms[t.shown].island,
      open:t.ride.doors===1 && t.ride.age<DWELL-1.2});
    if(t.ride) return t.ride.inside ? {kind:'train',where,scene,now,door:x=>door(clamp(x,-9.6,9.6),t.line.brand),
      out() { arrive(t,t.ride.index); if(trip) leave(trip); }} : null;
    const out=()=>leave(t);
    if(t.z>=path.platform-.4) {
      const at=path.frame(path.platform+.01), deep=path.edge-path.platform-.62;
      return {kind:'platform',where,scene,at,wide:WALK,deep,out,
        seats:[-9.6,t.opposite?9.6:4.8].map(x=>[x-1.5,0,x+1.5,.8])};
    }
    if(t.z<path.hall) return null;
    const m=path.mouth, gate=path.gate-path.hall;
    return {kind:'gates',where,scene,at:path.frame(path.hall+.01),half:t.room.half,gate,landing:path.landing-path.hall,out,
      mouth:{x:m.x,z:m.side===2?gate-1.3:m.z-path.hall,side:m.side},
      benches:t.room.layout?.solids ?? []};
  }
  function place(t,x,z,height,out) {
    const frame=t.ride ? shift({...t.ride.pose,yaw:t.yaw},0,z-t.path.edge-1.7) : t.path.frame(z);
    // Camera and passenger can straddle the mouth of a side corridor.
    if(!t.ride && t.z<t.path.hall && z>=t.path.hall) {
      const end=t.path.route.points.at(-1);
      const eye=shift(end,x,z-t.path.hall);
      return out.set(eye.x,eye.y+height,eye.z);
    }
    const p=shift(frame,x,0);
    return out.set(p.x,p.y+height,p.z);
  }
  // Escalators between the street and the hall. Standing still is enough to
  // be carried, and walking adds to the speed of the belt.
  function onBelt(t) {
    return !t.ride && !t.cross && t.z<t.path.hall ? beltAt(t.path.route,t.z-t.path.lip) : null;
  }
  function rideBelt(t,dt) {
    const {path}=t, belt=onBelt(t);
    if(!belt) return;
    hold('escalator',.28);
    t.lane ||= 1;
    const d=t.z-path.lip, next=d+carry(belt,d,t.lane,dt);
    // Step off just past the comb. At the street that is out on the pavement.
    t.z=path.lip+(t.lane>0 ? Math.min(next,belt.to+.01) :
      belt.from<.01 ? (next>0 ? next : -.45) : Math.max(next,belt.from-.01));
  }
  function keepLane(t,from,dt,side) {
    if(t.z>=t.path.hall || t.ride || t.cross) { t.lane=0; t.sink=0; return; }
    const {route,lip}=t.path, belt=onBelt(t), way=Math.sign(t.z-from);
    let goal=0, slack=0, reach=abs(t.z-from)*.4;
    if(belt) {
      // Whoever comes from the street end belongs on the belt running in.
      if(!t.lane) t.lane=from-lip>=belt.to-.02 ? -1 : 1;
      goal=-t.lane*LANE; slack=side?.24:.04; reach=2.6*dt;
    } else {
      t.lane=0;
      const ahead=way && beltAhead(route,t.z-lip,way,3);
      if(ahead) goal=-way*LANE;
      if(side) reach=0;
    }
    const x=clamp(t.x,goal-slack,goal+slack);
    t.x+=clamp(x-t.x,-reach,reach);
    // Stand on the tread itself rather than on the slope through the steps.
    const sink=belt ? stepUnder(belt,t.z-lip,t.lane) : 0;
    t.sink=(t.sink || 0)+(sink-(t.sink || 0))*Math.min(1,dt*14);
  }
  function follow(t,yaw) {
    const delta=Math.atan2(sin(yaw-t.yaw),cos(yaw-t.yaw));
    st.camYaw+=delta;
    st.yaw+=delta;
    t.yaw=yaw;
  }
  function carriage(t,now,dt,fwd,side,run) {
    const r=t.ride, {edge}=t.path;
    const train=rideAt(t.run,r.cycle,now);
    const {pose,index,stop,age,doors}=train;
    if (r.index!==index) tone();
    const next=t.run.order[index+1];
    if (next && age>DWELL && r.announced!==index && t.run.times[index+1]-t.run.times[index]-age<5) {
      r.announced=index;
      const transfers=timetable(next).lines(next).filter(id=>id!==t.line.id).map(id=>lineInfo(id).name);
      globalThis.__koopSfx?.announce?.('이번 역은 '+next.labelName+'역입니다. 내리실 문은 '+(t.run.platforms[index+1].island?tr('오른쪽'):tr('왼쪽'))+'입니다.'+
        (transfers.length ? ' '+transfers.join(', ')+' 환승역입니다.' : ''));
    }
    Object.assign(r,train);
    // The walking entrance scanner is paused on board. Keep the exterior
    // in sync independently of the stop where the passenger boarded.
    if(train.daylight && (!r.frontAt || Math.abs(now-r.frontAt)>=240)) {
      portals.update(pose,true);
      r.frontAt=now;
    }
    r.room=trainRoom(t.run,train.activeCycle,index);
    if (doors<1 && r.inside) t.z=Math.max(t.z,edge+.53);
    // Change door-side coordinates, not the world-space passenger or
    // carriage heading, when the next station has the other layout.
    const flip=t.run.platforms[stop].island;
    if(flip!==t.run.platforms[t.shown].island) {
      t.x=-t.x;
      t.z=2*(edge+1.7)-t.z;
      t.yaw+=PI;
    }
    follow(t,(pose.axis?.yaw ?? pose.yaw)+(flip?PI:0));
    if (t.shown!==stop) dockAt(t,stop);
    else t.view.follow(t.run,index,train.distance,stop);
    if (r.look!==st.lastMouse) r.manual=true;
    if (!r.manual && !r.seated && !r.cab && !fwd && !side && now-r.start>520) {
      const atStop=index>t.run.start && age<=DWELL;
      const goal=atStop ? 0 : t.line.brand ? -1.54 : 1.29;
      const delta=goal+t.yaw-st.camYaw;
      st.camYaw+=Math.atan2(sin(delta),cos(delta))*Math.min(1,dt*4.2);
    }
    const terminal=!t.run.lap && index===t.run.order.length-1;
    const lastStop=age<=DWELL && serviceClosed(t,t.run.order[index],now);
    if ((terminal || lastStop) && age>=DWELL-3) {
      arrive(t,index);
      return;
    }
    // Once through the threshold the passenger can walk the full aisle.
    // Walking back out of a fully open doorway ends the journey early.
    const u=clamp((now-r.start)/480,0,1);
    if (u<1) t.z=r.from+(edge+1.55-r.from)*u;
    else {
      if (!r.inside) { t.z=edge+1.55; r.inside=true; }
      if (fwd || side) {
        stand(t);
        r.cab=false;
        const angle=st.camYaw+PI-Math.atan2(side,fwd),speed=(run?4:1.95)*squeeze(angle);
        const dx=sin(angle-t.yaw)*speed*dt,dz=cos(angle-t.yaw)*speed*dt;
        let x=clamp(t.x+dx,-AISLE,AISLE);
        const open=doors===1 && age<DWELL-1 && abs(x-door(x,t.line.brand))<.68;
        let z=clamp(t.z+dz,edge+(open ? .18 : .53),edge+2.25);
        // Walk around the end dividers instead of clipping through seats.
        if(t.line.brand && (benches.some(b=>abs(x-b)<1.48) || abs(abs(abs(x)-9.6)-4.8)<.94)) {
          // Seats and luggage stands on both sides of the aisle.
          if(abs(t.z-edge-1.7)>.43) x=t.x;
          else z=clamp(z,edge+1.27,edge+2.13);
        } else if (benches.some(b=>abs(x-b)<1.47)) {
          if (t.z<edge+1.17) x=t.x;
          else z=Math.max(z,edge+1.17);
        }
        if (abs(abs(x)-7.2)<.58) {
          if (abs(t.z-edge-1.7)>.45) x=t.x;
          else z=clamp(z,edge+1.25,edge+2.15);
        }
        t.x=x; t.z=z;
        st.yaw=angle;
        st.walkPhase+=dt*speed*1.7;
        velVec.set(sin(angle)*speed,0,cos(angle)*speed);
        if (open && z<=edge+.19 && dz<0) { arrive(t,index); return; }
      }
    }
    updateView(t,dt,now,train);
  }
  function updateView(t, dt, now, train) {
    const {path,x,z,ride}=t;
    const b=path.floor(z);
    const onPlatform=z>=path.platform;
    if(!ride && (t.station.intercity || z>path.hall-10) && z<path.landing)
      t.view.departures?.(timetable(t.station),now);
    const paid=t.transfer || t.barrier.ticket;
    const service=ride ? t.run : train.advertised;
    const following=service.order[(ride ? t.shown : service.start)+1];
    let message;
    if (ride) {
      const next=t.run.order[ride.index+1];
      const here=title(t.run.order[ride.index]);
      if (ride.speed>0) message=tr('다음 역')+' '+title(next)+'   '+Math.round(ride.speed*3.6)+' km/h';
      else {
        const status=!next ? tr('종착역') : tr('출발 대기')+' '+Math.ceil(DWELL-ride.age)+'s';
        message=here+'   '+status+(ride.doors===1 && ride.age<DWELL-1 ? '   '+tr('열린 문으로 하차') : '');
      }
    } else if (train.closed && (onPlatform || !t.station.regional)) message=train.closed;
    else if (onPlatform) {
      if (train.canBoard && !t.wasOpen) tone();
      t.wasOpen=train.canBoard;
      const next=following;
      const direction=next ? title(next)+(service.lap ? ' '+tr('순환') : next===service.order.at(-1) ? '' : ' → '+title(service.order.at(-1))) : tr('하차 전용');
      const state=!next ? tr('반대편 승강장으로 이동하세요') : !train.canBoard ? tr('다음 열차')+' '+train.wait+'s'
        : abs(x-door(x,t.line.brand))>.78 ? tr('노란 선 앞의 열차 문으로 이동하세요') : tr('열린 문으로 걸어 타세요');
      message=direction+'   '+state;
      if (t.doors.length) {
        const facing=cos(st.camYaw-t.yaw)>0 ? 1 : -1;
        const names=side=>t.doors.filter(p=>p.side===side).map(p=>p.id!==t.line.id ? p.line.name :
          p.platform.next ? title(p.platform.next) : tr('하차 전용')).join(', ');
        const left=names(-facing),right=names(facing);
        if(left!==right) message+=(left?'   ← '+left:'')+(right?'   '+right+' →':'');
        else if(left && !t.opposite) message+='   ↔ '+left;
      }
    } else if (!paid && !(t.exited && z<path.gate-1.15)) {
      if (!t.quote || now-t.quoteTime>1000) { t.quote=interact().metroQuote(t.station); t.quoteTime=now; }
      const q=t.quote;
      message=q.closed || (t.barrier.declined ? tr('한 걸음 물러난 뒤 다시 시도하세요') : tr(t.station.intercity ? '운임경계선에서 자동 결제' : '개찰구 자동 결제')+'   ₩'+q.sf.toLocaleString());
    } else if (t.settle?.declined) message=tr('한 걸음 물러난 뒤 다시 시도하세요');
    else if (t.transfer || z<path.gate) message=tr('나가는 곳')+' '+t.exit.number;
    else message=tr('승강장')+'   '+t.line.name+'   '+title(t.platform.next);
    const offset=z-path.gate;
    const open=(paid && (!t.settle || t.settle.ticket) || t.exited && offset<0 && t.gateDirection<0) && abs(offset)<1.25;
    if(open && !t.gateWas) { cue('gate_tap',.35); if(!t.station.intercity) cue('gate_flap',.3); }
    t.gateWas=open;
    // Train doors, heard on the platform and from inside the car.
    const doorsMove=!train.closed && (onPlatform || ride) && train.doors>0 && train.doors<1;
    if(doorsMove && !t.doorsMoved) cue('metro_door',.4);
    t.doorsMoved=doorsMove;
    t.gateOpen=clamp(t.gateOpen+(open?1:-1)*dt*7,0,1);
    t.view.readers.update(t.gateLane??0,t.gateOpen,offset,t.gateDirection??1);
    panel.hidden=modal();
    if (!ride && !onPlatform && z>path.stairEnd && !train.closed)
      message+='   '+Math.ceil(t.transfer?z-path.stairEnd:path.platform-z)+' m';
    if (t.lift) message=tr('승강기');
    const connection=t.room.connection;
    if(connection && !ride && z>=path.hall && z<path.gate-1.3) {
      const dx=connection.x-x,dz=connection.z-z;
      const angle=Math.atan2(dx,dz)-st.camYaw+t.yaw-PI;
      const arrow=cos(angle)>.75?'↑':cos(angle)<-.75?'↓':sin(angle)>0?'←':'→';
      const names=[...new Set(connection.target.lines.map(id=>{
        const l=lineInfo(id);
        return l.brand ? l.name.split(' ')[0] : l.name;
      }))];
      message+='   '+arrow+' '+tr('환승')+' '+names.join('/')+' '+Math.round(Math.hypot(dx,dz))+' m';
    }
    const text=(ride ? t.line.name : title(t.station)+(onPlatform && t.line.brand ? '  '+t.line.name : ''))+'   /   '+message;
    if (status.textContent!==text) status.textContent=text;
    exitButton.hidden=!!ride || !!t.alighting || !onPlatform || t.exits.length<2;
    t.canLift=!path.levelGate && !ride && !t.alighting && !t.lift && paid &&
      (z>=path.gate+1.28 && z<path.landing || (z>=path.stairEnd-2.3 && z<=path.stairEnd));
    if (t.canLift) {
      exitButton.hidden=false;
      exitButton.textContent=tr('승강기');
    } else if (ride) {
      const q=!ride.cab && ride.inside && !ride.seated && freeSeat(t);
      markSeat(t,q);
      exitButton.hidden=!ride.seated && !q;
      const text=hint('F')+tr(ride.seated ? '일어서기' : '앉기');
      if(exitButton.textContent!==text) exitButton.textContent=text;
    } else if (inHall(t) && (t.rest || benchAhead(t))) {
      exitButton.hidden=false;
      const text=hint('F')+tr(t.rest ? '일어서기' : '앉기');
      if(exitButton.textContent!==text) exitButton.textContent=text;
    } else if (!exitButton.hidden) exitButton.textContent=tr('출구')+' '+t.exit.number+' ↻';
    choose.hidden=!!t.alighting || !!t.lift;
    const caption=ride ? hint('V')+tr(ride.cab ? '객실 보기' : '전방 보기') : tr('노선도');
    if (choose.textContent!==caption) choose.textContent=caption;
    place(t,t.x,t.z,0,passenger);
    t.view.elevator.update(t.lift);
    if(t.lift) passenger.y=t.base.y+t.lift.y;
    else if(t.sink) passenger.y+=t.sink;
    st.pos.copy(passenger);
    posePerson(passenger);
    // Turn the view into the diagonal approach, but keep the steering
    // axes stable so holding forward takes the chosen reader.
    t.pan ??= 0;
    t.pan+=(t.hallPan-t.pan)*Math.min(1,dt*8);
    const a=st.camYaw-t.yaw+t.pan, pitch=clamp(st.camPitch,-.34,.52);
    const own=first() && !ride && !t.alighting && !t.lift;
    let d=own ? 0 : ride || t.alighting ? .78 : Math.min(3.35,st.camDist);
    let dx=sin(a),dz=cos(a);
    // As the walking guide turns along the front wall, slide the eye
    // along it too. A fixed ray would hit the corner of the door frame.
    const hall=t.z>=path.hall && t.z<path.gate-1.3;
    if(hall && dz<0 && abs(dx)>.12 && t.z+dz*d<path.hall) {
      const wallX=t.x+dx*(path.hall-t.z)/dz;
      const throughDoor=t.room.mouths.some(m=>!m.side && abs(wallX-m.x)<1.32 && abs(t.x+dx*d-m.x)<1.32);
      if(!throughDoor) {
        dz=-Math.max(0,t.z-path.hall-.08)/d;
        dx=Math.sign(dx)*Math.sqrt(Math.max(0,1-dz*dz));
      }
    }
    const onIsland=onPlatform && t.opposite;
    if (!ride && !t.alighting) for (let i=.15;i<d;i+=.15) {
      const v=t.z+dz*i;
      if(onIsland && v<path.platform+.32 && islandAisle(t.x+dx*i)) continue;
      if(t.z>=path.hall && v<path.hall) {
        if(t.room.mouths.some(m=>!m.side && abs(t.x+dx*i-m.x)<1.43)) continue;
        d=Math.max(.15,i-.15); break;
      }
      // A side entrance has a straight vestibule beyond the end wall.
      // Let the trailing camera stay in that doorway during the turn.
      const lateral=t.x+dx*i;
      if(t.z>=path.hall && v>=path.hall && v<path.gate-1.3 &&
          abs(lateral)>t.room.half-.37 && abs(lateral)<t.room.half+vestibule-.18 &&
          t.room.mouths.some(m=>m.side===Math.sign(lateral) && abs(v-m.z)<1.32)) continue;
      // The same vestibule lies behind the wall beside the fare gates.
      if(hall && v>=path.gate-1.3 && v<path.gate-1.3+vestibule-.18 &&
          t.room.mouths.some(m=>m.side===2 && abs(lateral-m.x)<1.32)) continue;
      if (abs(lateral)>path.width(v)+.16 || v>path.edge-.26 || v<path.lip-2.5) { d=Math.max(.15,i-.15); break; }
    }
    const atExit=!ride && t.z-path.lip<3.15 && dz>0;
    if (atExit) d=Math.min(d,Math.max(.4,(4.38*t.exit.scale-t.z+path.lip)/dz));
    const vz=t.z+dz*d;
    t.view.layers(path,z,!!ride,true,t.x);
    if (t.view.other) {
      const other=t.view.other, across=trainAtPlatform(other.runs,now);
      const r=across.run;
      const passing=ride?.speed>0 && passingTrain(other.runs,t.run.order[ride.index],
        t.run.order[ride.index+1],now,ride.pose);
      const closer=p=>Math.hypot(p.x-ride.pose.x,p.z-ride.pose.z);
      const pass=passing && closer(passing)<closer(across.pose);
      const closed=!ride && t.station.regional
        ? serviceClosed(other,t.station,now,r.order[r.start+1]) : train.closed;
      other.update(pass || closed ? 0 : across.doors,pass?passing:across.pose,other.destinationName,
        !pass && !closed && across.canBoard,t.run.order[t.shown]);
      other.platformRoom.visible=t.view.platformRoom.visible;
      other.train.visible=other.platformRoom.visible && !closed;
      other.interior(title(t.run.order[t.shown]),other.destinationName,interact()?.metroHour?.() ?? 12,
        across.age,closed,r,r.start);
    }
    const sign=following ? following.labelName+'역 방면   '+(service.lap?'순환':service.order.at(-1).labelName+'행') : '종착역';
    // Advertise exactly the train which is physically alongside this platform.
    const at=t.run.platforms[t.shown];
    const focus=ride && ride.speed>0 ? t.run.order[ride.index+1] : t.run.order[t.shown];
    if(t.boardStop!==focus) {
      t.boardStop=focus;
      t.connections=timetable(focus).lines(focus).filter(id=>id!==t.line.id).map(id=>lineInfo(id).name).join('   ');
    }
    const focusDeck=ride?.speed>0 ? t.run.platforms[ride.index+1] : at;
    const info=(t.connections?'환승  '+t.connections+'    ':'')+'내리는 문 '+(focusDeck.island?tr('오른쪽'):tr('왼쪽'));
    // The view moves to the next platform at track midpoint. Its clock
    // must still be in approach so the riders stay aboard until arrival.
    const crowdAge=ride ? train.age+t.run.times[ride.index]-t.run.times[t.shown] : train.age;
    t.view.interior((ride && ride.speed>0?'다음 역  ':'이번 역  ')+focus.labelName,info,
      interact()?.metroHour?.() ?? 12,crowdAge,train.closed,t.run,t.shown);
    t.outdoor=ride ? ride.outdoor : (at.openAir && z>path.platform-4) ||
      (t.room.up && (t.station.intercity || z>path.hall-8) && z<path.landing+2);
    t.trainAge=train.age;
    t.trainSpeed=ride ? ride.speed : Math.min(83,Math.max(-train.age,train.age-DWELL,0)*15);
    t.closedNow=!!train.closed;
    const near=!train.closed && Math.hypot(train.pose.x-at.x,train.pose.z-at.z)<34;
    t.adjacent=near ? {room:ride ? roomFor(t.run.order[t.shown]) : trainRoom(t.run,train.cycle,t.dock),
      pose:train.pose.axis?{...train.pose,yaw:train.pose.axis.yaw}:train.pose,inside:!!ride} : null;
    t.view.update(train.closed ? 0 : train.doors,train.pose,train.closed || sign,
      train.canBoard && !ride,t.run.order[t.shown]);
    if (train.closed) t.view.train.visible=false;
    let hidden=!!t.lift || d<.95;
    if(!own) nearPlane(.3);
    if (ride?.cab) {
      t.view.dashboard(ride.speed,focus.labelName,train.doors>0);
      const front={...ride.pose,yaw:ride.pose.axis?.yaw ?? ride.pose.yaw};
      const seat=t.view.cabEye, eye=shift(front,seat.x,seat.z);
      // The driver can turn to both side windows and look down at the desk.
      const ahead=front.yaw-PI/2, turn=st.camYaw-ahead;
      st.camYaw=ahead+clamp(Math.atan2(sin(turn),cos(turn)),-1.9,1.9);
      st.camPitch=clamp(st.camPitch,-.5,.8);
      camera.position.set(eye.x,eye.y+seat.y,eye.z);
      camera.lookAt(eye.x-sin(st.camYaw),camera.position.y-Math.tan(st.camPitch),eye.z-cos(st.camYaw));
    } else if(own) lookOut(passenger,t.rest?1.17:1.62,st.camYaw+t.pan,clamp(st.camPitch,-.6,1));
    else if(ride && behind && ride.inside) hidden=followCoach(t,pitch);
    else if (ride || t.alighting || t.lift) {
      // Eye position stays inside the saloon even when standing at a window.
      camera.position.copy(passenger);
      camera.position.y+=ride?.seated?1.17:1.61;
      camera.lookAt(passenger.x-sin(st.camYaw),camera.position.y-Math.tan(pitch),passenger.z-cos(st.camYaw));
    } else {
      const y=atExit ? Math.max(path.mouth.lip.y-t.base.y+.86,b+1.83) : Math.min(path.floor(vz)+3.03,Math.max(path.floor(vz)+.84,b+1.55+Math.tan(pitch)*d));
      // The low warning strip at the platform portal sits below the exit sign.
      // Ease the eye down as it passes under the strip, even looking uphill.
      const nearPortal=Math.max(0,abs(vz-path.platform-.32)-.75,abs(t.x+dx*d)-1.95);
      const clearance=vz>=path.hall-2 && vz<=path.landing ? 2.12 : 2.02+nearPortal*.65;
      const height=Math.min(y-path.floor(vz),clearance);
      // Across an island's centre the camera is still on level flooring.
      // path.frame behind this threshold would follow the exit stairs.
      if(z>=path.hall && vz<path.hall) {
        const eye=shift(path.frame(path.hall),t.x+dx*d,vz-path.hall);
        camera.position.set(eye.x,eye.y+Math.min(2.35,1.55+Math.tan(pitch)*d),eye.z);
      } else if(onIsland && vz<path.platform && islandAisle(t.x+dx*d)) {
        const eye=shift(at,t.x+dx*d,vz-path.edge-1.7);
        camera.position.set(eye.x,eye.y+Math.min(height,2.4),eye.z);
      } else place(t,t.x+dx*d,vz,height,camera.position);
      // A wall at the stair landing can push the eye right up to the
      // player. Keep looking into the platform as the camera pulls back.
      const ahead=onPlatform || hall ? Math.max(0,1.1-d) : 0;
      // Camera offsets above are hall-local. The look target is in world coordinates.
      const yaw=st.camYaw+t.pan;
      camera.lookAt(passenger.x-sin(yaw)*ahead,passenger.y+1.27,passenger.z-cos(yaw)*ahead);
    }
    t.hideSelf=hidden;
    if (ride) {
      const sign=at.island?-1:1;
      Object.assign(t.net,{room:ride.room,x:sign*t.x,y:0,sit:ride.seated?.45:0,z:sign*(t.z-path.edge-1.7),
        yaw:st.yaw-(ride.pose.axis?.yaw ?? ride.pose.yaw)});
    }
    else Object.assign(t.net,{room:roomFor(t.station),x:passenger.x,y:passenger.y,z:passenger.z,yaw:st.yaw,sit:t.rest?.45:0});
  }
  // people who stand in the way slow the walk (npc/room-reacts.js)
  const squeeze=angle=>citizens?.()?.room?.ease(sin(angle),cos(angle)) ?? 1;
  function step(dt,[fwd,side,run]) {
    const t=trip, {path}=t, now=clock.now();
    t.frameDt=dt;
    if(t.rest && (fwd || side)) getUp(t);
    globalThis.__game?.cj?.below?.(dt);
    const looked=t.look!==st.lastMouse;
    // Letting go of the key is not steering. The next step still follows
    // the view to the gates, not the exit door it happens to pass.
    if(side || fwd<0 || looked) t.guided=false;
    // Beside the gates the view turns with the walker. Once someone steers
    // or looks around, hand that heading over instead of swinging the eye.
    if(t.turn && (side || fwd<0 || looked)) {
      st.camYaw+=t.pan;
      t.hallPan=t.pan=0;
      t.turn=null;
      t.look=st.lastMouse;
    }
    const leaving=t.guide?.side===2 && fwd>0 && !side && !looked && t.z>=path.hall && t.z<path.gate-1.12 &&
      cos(st.camYaw-t.yaw)>.99;
    if(!t.turn && !leaving && (looked || side || fwd<0 || t.z<path.hall || t.z>path.gate-2.6)) {
      t.hallPan=0;
      t.look=st.lastMouse;
    }
    t.hallPan ??= 0;
    velVec.set(0,0,0);
    if (st.mode!=='walk') { leave(t); return; }
    if (t.cross) return crossStep(t,dt,fwd,side,run);
    if (t.ride) return carriage(t,now,dt,fwd,side,run);
    const train=nextTrain(t,now), begun=t.z;
    turnBelts(dt);
    const free=!modal() && !document.body.classList.contains('ui-modal');
    if(free && !t.lift && !t.alighting) {
      rideBelt(t,dt);
      if(t.z<path.lip-.42) { leave(t); return; }
    }
    if (t.lift) {
      hold('lift_run',.25);
      if(t.lift.step(dt)) { t.lift=null; cue('lift_ding',.4); }
      return updateView(t,dt,now,train);
    }
    if (t.alighting) {
      const {time,x,z}=t.alighting;
      const u=clamp((now-time)/1300,0,1);
      t.x=x+(door(x,t.line.brand)-x)*Math.min(1,u*3);
      t.z=z+(path.edge-1.68-z)*Math.max(0,(u-.3)/.7);
      if (u===1) t.alighting=null;
    } else if (free && (fwd||side)) {
      const a=st.camYaw+PI-Math.atan2(side,fwd), speed=(run?5:2.1)*squeeze(a);
      const dx=sin(a-t.yaw)*speed*dt,dz=cos(a-t.yaw)*speed*dt;
      if((t.transfer || t.barrier.ticket) && t.z>path.gate && t.z<path.landing && abs(t.x+dx)>path.width(t.z)) {
        const branch=path.branches.find(p=>dx*p.side>0 && abs(t.z-p.z)<.96);
        if(branch) return beginPassage(t,branch,side);
      }
      const toward=Math.sign(dx);
      const sideDoor=t.z>path.platform+.32 && nearestPortal(t.doors,toward,path.edge-t.z);
      const w=sideDoor?WALL:t.opposite && t.z>=path.platform ? WALK : path.width(t.z);
      let x=clamp(t.x+dx,-w,w), z=t.z+dz;
      // A side lane rejoins the stairway on the other side of the gates.
      if (abs(dx)<.1*abs(dz) && abs(x)<2 && (
          dz>0 && z>path.gate+1.12 && z<path.landing ||
          dz<0 && z<path.gate-1.12 && z>path.hall))
        x+=clamp(-x,-abs(dz)*.67,abs(dz)*.67);
      if (dz<0 && z<path.platform+5 && z>path.platform && abs(x)<1.86 && abs(dx)<.1*abs(dz))
        x+=clamp(-x,-abs(dz)*.6,abs(dz)*.6);
      if (sideDoor && abs(x)>3 && abs(dx)>abs(dz)*2) {
        const centre=path.edge-sideDoor.inset;
        z+=clamp(centre-z,-abs(dx)*.58,abs(dx)*.58);
        if (abs(x)>=WALL-.03 && abs(z-centre)<sideDoor.half-.32) {
          beginPassage(t,sideDoor,side);
          return;
        }
      }
      // The two island faces meet at the rear wall. Flip the local axes
      // without rotating the player's world heading or crossing a reader.
      const islandLane=t.opposite && islandAisle(x);
      if (islandLane && z<path.platform && t.z>=path.platform) {
        const overshoot=path.platform-z;
        setPlatform(t,t.opposite);
        t.x=-x;
        t.z=t.path.platform+overshoot;
        t.yaw=t.run.platforms[t.dock].yaw;
        t.aisle=null;
        return step(0,[0,0,false]);
      }
      // Door coordinates are lateral to the stair, including the
      // quarter-turn at either end of the rectangle.
      if(t.z<path.hall && z>=path.hall) {
        const m=path.mouth, ahead=z-path.hall;
        t.guide=t.turn=null;
        t.guided=true;
        t.arrived=m;
        if(m.side===2) {
          // Walk into the room first, then turn towards the gates.
          t.pan=t.hallPan=-Math.sign(m.x)*PI;
          t.turn={x:m.x,z:path.gate-4.8};
          st.yaw+=PI;
          z=m.z-Math.max(ahead,.05);
          x=m.x-x;
        } else {
          if(m.side) t.pan=t.hallPan=-m.side*PI/2;
          z=m.z+(m.side?m.side*x:ahead);
          x=m.x+(m.side?-m.side*ahead:x);
        }
      } else if(t.z>=path.hall && t.z<path.gate-1.3) {
        if(abs(dx)>.05) t.guide=null;
        const {layout}=t.room;
        const guide=dz<0 && t.guide;
        const steer=abs(dx)<.1*abs(dz);
        const back=path.gate-1.3;
        if(t.arrived?.side===2 && abs(t.x-t.arrived.x)>2) t.arrived=null;
        // Facing a door beside the gates, keep straight on through it.
        const beside=dz>0 && !t.guided && t.room.mouths.find(m=>m.side===2 && m!==t.arrived && abs(t.x-m.x)<1.2);
        if(steer && dz>0 && t.turn) {
          const distance=Math.hypot(t.turn.x-t.x,t.turn.z-t.z), u=Math.min(1,dz/(distance || 1));
          x=t.x+(t.turn.x-t.x)*u;
          z=t.z+(t.turn.z-t.z)*u;
          if(u===1) t.turn=null;
        } else if(steer && beside) {
          x=t.x+clamp(beside.x-t.x,-dz*.5,dz*.5);
        } else if(steer && guide?.side===2) {
          // Clear the fixtures along the wall, then turn into the doorway.
          const aligned=abs(t.x-guide.x)<.3;
          const tx=aligned || t.z<=path.gate-2.95?guide.x:t.x;
          const tz=aligned?back+.06:path.gate-3;
          const distance=Math.hypot(tx-t.x,tz-t.z), u=Math.min(1,abs(dz)/(distance || 1));
          x=t.x+(tx-t.x)*u;
          z=t.z+(tz-t.z)*u;
        } else if(steer && (guide || dz>0 && t.z<path.gate-2.6)) {
          const tx=guide?guide.x:clamp(laneAt(t.x),-1,1)*lanePitch;
          // Approach a side door or transfer from the cross aisle, clear
          // of every row of benches. Continue to the reader after the turn.
          let tz=guide?guide.z:path.gate-2.6, bend=null;
          if(layout) {
            // The way from an outer door or the transfer passage joins the
            // central aisle in front of the shop units, and leaves it there.
            const p=turnAt(layout.span,Math.sign(guide?tx:t.x));
            if(guide ? abs(tx)>3.4 && t.z>path.hall+p.v+.02 : abs(t.x)>3.4) bend={x:guide?clamp(t.x,-2.9,2.9):p.x,z:path.hall+p.v};
          }
          const around=!!bend;
          if(bend) tz=bend.z;
          if(dz>0) t.guided=true;
          const gx=bend?bend.x:tx, distance=Math.hypot(gx-t.x,tz-t.z);
          if(distance>.001) {
            const u=Math.min(1,abs(dz)/distance);
            x=t.x+(gx-t.x)*u;
            z=t.z+(tz-t.z)*u;
          }
          if(guide && !around && distance<=abs(dz)+.01) {
            x=tx+guide.side*.06;
            z=tz-(guide.side?0:.06);
          }
        }
        // sin(2*pi) leaves a tiny lateral component even while walking
        // straight. Do not turn it into a U-turn at a side entrance.
        const door=z>=back && abs(x)>4.55 && t.room.mouths.find(m=>m.side===2 && abs(x-m.x)<=1.32);
        const wallSide=door?2:abs(x)>=t.room.half-.37 && (Math.sign(x)*dx>1e-6 || guide?.side===Math.sign(x)) ? Math.sign(x) : 0;
        if(wallSide || z<path.hall) {
          const port=t.room.connection;
          if(port && wallSide===port.side && abs(wallSide?z-port.z:x-port.x)<1.32)
            return changeHall(t,port,side);
          const m=door || t.room.mouths.find(m=>m.side===wallSide && abs(wallSide?z-m.z:x-m.x)<=1.32);
          if(m) {
            x=door?m.x-x:wallSide?wallSide*(z-m.z):x-m.x;
            z=path.hall-.02;
            if(door) {
              // The passage frame points into the room, half a turn from the
              // hall's own. Walk on in the same direction either way.
              st.yaw+=PI;
              if(dz>0) st.camYaw+=PI;
              else t.pan+=t.pan>0?-PI:PI;
              t.hallPan=0;
            }
            t.exit=m.exit;
            t.guide=null;
            if(path.mouth!==m || !t.view.hasEntrance()) {
              path.use(m);
              t.view.entrance(path.route);
            }
          } else if(z<path.hall) z=t.z; // also in the corner, against both walls
        }
        if(layout && z>=path.hall) {
          const p=slide(layout,t.x,t.z-path.hall,x,z-path.hall);
          x=p[0]; z=path.hall+p[1];
        }
        const bay=m=>m.side===2 && abs(x-m.x)<=1.32;
        if(!door && z>=path.hall && abs(x)>4.35 && z>path.gate-2.19 && !t.room.mouths.some(bay)) {
          if(t.z<=path.gate-2.19) z=t.z;
          else x=t.x;
        }
      } else if (!islandLane && abs(x)>path.width(z)) z=t.z;
      // Match the two wall benches, cabinet and column bases. Leave
      // both rear passages clear when crossing an island platform.
      if(z>=path.platform && z<path.platform+1.09) {
        const seat=abs(x+9.6)<1.8 || abs(x-(t.opposite?9.6:4.8))<1.8;
        const pier=abs(x)<14 && abs(abs(x)%4.8-2.4)<t.view.architecture.pierWidth;
        const cabinet=!t.opposite && abs(x+4.8)<.68;
        const locker=abs(x-LOCKER.x)<LOCKER.half;
        const limit=path.platform+(seat ? 1.09 : pier ? .98 : cabinet ? .62 : locker ? LOCKER.depth : 0);
        if(z<limit) {
          if(t.z>=limit) z=limit;
          else x=t.x;
        }
      }
      if (z>path.platform && dz>0 && abs(dx)<.1*dz && abs(x-door(x,t.line.brand))<1.64)
        x+=clamp(door(x,t.line.brand)-x,-dz*.48,dz*.48);
      // Guide a straight approach into a lane instead of snagging on a reader.
      const gates=!t.station.intercity;
      if (gates && abs(z-path.gate)<2.65 && abs(x)<4.55 && abs(dx)<.1*abs(dz)) {
        const lane=laneAt(t.x)*lanePitch;
        x+=clamp(lane-x,-abs(dz)*.62,abs(dz)*.62);
      }
      // Keep the same lane through the cabinets, even on a diagonal.
      // A blocked approach must never charge the fare or tunnel sideways.
      const inBank=abs(t.z-path.gate)<1.14;
      if (abs(z-path.gate)<1.14 || inBank) {
        const index=inBank && t.gateLane!=null ? t.gateLane : laneAt(x);
        const centre=index*lanePitch;
        if (gates && !inBank && abs(x-centre)>.365) z=t.z;
        else {
          if (!inBank || t.gateLane==null) {
            t.gateDirection=t.z<path.gate?1:-1;
            t.gateLane=index;
            t.gateOpen=0;
          }
          const margin=t.view.readers.types[index+2]==='wide'?.29:.218;
          x=gates?clamp(x,centre-margin,centre+margin):clamp(x,-3.5,3.5);
        }
      }
      if (!t.transfer) z=t.barrier.step(t.z,z,path.gate);
      else z=-t.settle.step(-t.z,-z,-path.gate);
      if (gates && abs(z-path.gate)<.46 && t.gateOpen<.65 && abs(t.z-path.gate)>=.46)
        z=path.gate+Math.sign(t.z-path.gate)*.46;
      // Retire the ticket on the unpaid side. A U-turn now meets an entry reader.
      if ((t.settle?.ticket && z<path.gate-.5) || (!t.transfer && t.barrier.ticket && dz<0 && z<path.gate-1.15)) {
        t.settle?.cancel(); t.settle=null; t.transfer=null;
        t.barrier.cancel();
        t.barrier=fareBarrier(active=>interact().metroEnter(t.station,active));
        t.exited=true;
      }
      if (t.blocked) z=Math.min(z,path.edge-.49);
      if (z>=path.edge-.5) {
        const crossing=platformStep(train,path.edge,x,t.z,z-t.z,t.line.brand);
        z=crossing.z;
        if (crossing.board && !t.blocked) {
          t.blocked=true;
          t.x=x; t.z=z;
          boardTrain(t,train);
        }
      }
      if (z<path.edge-.95 || !train.canBoard) t.blocked=false;
      if (z<path.lip-.42) { leave(t); return; }
      const moving=abs(t.x-x)+abs(t.z-z)>.001;
      const heading=t.z>=path.hall && t.z<path.landing && z>=path.hall
        ? t.yaw+Math.atan2(x-t.x,z-t.z) : a;
      if (moving && t.z>=path.hall && z>=path.hall && (t.z<path.gate-2.6 || t.turn) && !side && fwd>0 && abs(dx)<.1*dz) {
        // Take the short way round from the present view.
        const turn=Math.atan2(x-t.x,z-t.z)-t.hallPan;
        t.hallPan+=Math.atan2(sin(turn),cos(turn));
      } else if(moving && leaving && t.guide && z>=path.hall) {
        const turn=Math.atan2(x-t.x,z-t.z)-PI-t.hallPan;
        t.hallPan+=Math.atan2(sin(turn),cos(turn));
      }
      t.x=x; t.z=z;
      if (moving) {
        velVec.set(sin(heading)*speed,0,cos(heading)*speed);
        st.walkPhase += dt*speed*1.7;
        st.yaw+=Math.atan2(sin(heading-st.yaw),cos(heading-st.yaw))*Math.min(1,dt*12);
      }
    }
    // Follow the coloured aisle to the centre, then face the new train.
    // Manual steering cancels this assistance immediately.
    if (t.aisle!=null) {
      if (side || fwd<0 || abs(st.camYaw-t.aisle)>.03) t.aisle=null;
      else if (abs(t.x)<.25 && fwd>0) {
        st.camYaw=t.yaw+PI;
        t.aisle=null;
      }
    }
    keepLane(t,begun,dt,side);
    follow(t,path.frame(t.z).yaw);
    updateView(t,dt,now,train);
  }
  let sky;
  const lens=new T.Vector3(),gaze=new T.Vector3();
  function draw() {
    finishes.update();
    const t=trip, p=getPerson(), parent=p.parent, visible=p.visible;
    // The outdoor view may have hidden the body. Down here the camera decides.
    p.visible=!t.hideSelf;
    const view=t.cross?.view || t.view;
    const npc=citizens?.();
    const peers=scene.children.find(c=>c.name==='mp-peers');
    commuters.length=0;
    if(!t.ride && !t.cross && !t.closedNow && view.root.visible &&
        t.z>t.path.hall-7 && t.z<t.path.landing+3) {
      const near=q=>(q.x-camera.position.x)**2+(q.z-camera.position.z)**2<38**2;
      for(const q of t.room.visitors)
        if(near(q) && shown(q) && !(t.rest && q.seat===t.rest.seat.i)) commuters.push(q);
      if(t.room.layout) for(const {q} of strollers(t,clock.now())) if(!q.away && near(q) && shown(q)) commuters.push(q);
    }
    view.view(camera.position,!!trip?.ride?.cab);
    view.other?.view(camera.position);
    const looking=camera.getWorldDirection(gaze), flat=Math.hypot(looking.x,looking.z);
    // Looking steeply up or down there is no clear behind.
    if(flat<.5) looking.set(0,0,0); else looking.set(looking.x/flat,0,looking.z/flat);
    view.aimPlatform(camera.position,looking);
    view.other?.aimPlatform(camera.position,looking);
    if(view.aim && view.root.visible) {
      const yaw=view.root.rotation.y, d=looking;
      d.set(d.x*cos(yaw)-d.z*sin(yaw),0,d.x*sin(yaw)+d.z*cos(yaw));
      view.aim(view.root.worldToLocal(lens.copy(camera.position)),d);
    }
    view.crowd.collect(commuters,camera.position);
    view.other?.crowd.collect(commuters,camera.position);
    // Other players stand among the commuters, and in an empty station too.
    const others=!!peers?.children.some(c=>c.visible);
    if (!commuters.length && !others) npc?.endMetro();
    t.streetView=!!(opening && !t.station.intercity && !t.cross && !t.path.mouth.up &&
      t.z-t.path.lip<3.15 && camera.position.y>t.path.mouth.lip.y+.38 && !t.ride);
    if (t.streetView) {
      // Station poses remain local even while the camera is above street level.
      if (peers) view.scene.add(peers);
      try {
        // Secondary exits have no stored elevation. Use the walked mouth,
        // whose lip was sampled when building the concourse path.
        const {exit,lip}=t.path.mouth;
        opening.render({...exit,y:lip.y,accent:t.line.color},p,peers);
        renderer.render(scene,camera);
      } finally { p.visible=visible; if (peers) scene.add(peers); }
      return;
    }
    opening?.hide();
    const parts=!t.cross && view.foreground;
    const front=t.cross || parts ? gallery : view.scene;
    // Their place has to be known before the bodies are drawn: in a train it moves with the coach.
    if (peers) (t.ride?t.view.train:front).add(peers);
    let root=peers;
    while(root?.parent) root=root.parent;
    const group=(commuters.length || others) && npc?.metroGuests(t.frameDt,commuters,st.pos,root);
    if(group) (t.cross?front:view.scene).add(group);
    if(view.luggage) view.luggage.update(group?commuters:null);
    if(parts) gallery.add(...parts);
    front.add(p);
    const inHall=t.z>t.path.hall && t.z<t.path.landing;
    const standing=!t.cross && !t.ride && (inHall || t.z>t.path.platform) && p.visible;
    view.shadows.update(group?commuters:null,standing?st.pos:null,st.yaw);
    // On a switchback the hall may physically overlap the corridor.
    // Draw the room through the open ends, never across the walking
    // surface. The player and peers share depth with the near walls.
    const far=camera.far;
    const outside=(t.outdoor || t.ride?.daylight) && !t.cross, clear=renderer.autoClear, background=view.scene.background;
    const paint=()=>{
      if (outside) {
        // Detailed terrain loads independently of the timetable. Keep
        // the exterior eye above it without moving the train, passengers
        // or platform. Ease back down after leaving a raised tile.
        const eye=camera.position,y=eye.y,r=t.ride;
        // The sky follows the walking camera, which rests at the station: a long ride would leave it behind.
        sky=sky?.parent===scene ? sky : scene.children.find(o => o.isSky);
        sky?.position.set(eye.x,0,eye.z);
        try {
          if(r && t.station.intercity && r.speed>0) {
            // Regional viaducts are separate meshes above the terrain.
            const deck=r.bridge && scene.userData.railNear?.deck?.(eye.x,eye.z,3.5);
            const floor=Math.max(surfaceAt(eye.x,eye.z)+2.12,deck?deck[2]+1.44:-Infinity);
            r.exteriorLift=Math.max(0,floor-r.pose.y,(r.exteriorLift || 0)*Math.exp(-10*t.frameDt));
            eye.y+=r.exteriorLift;
          }
          renderer.render(scene,camera);
        } finally {
          eye.y=y;
        }
        renderer.autoClear=false;
        renderer.clearDepth();
        view.scene.background=null;
      }
      if(front===view.scene || view.root.visible || view.platformRoom.visible) {
        renderer.render(view.scene,camera);
        if(front===gallery) {
          renderer.autoClear=false;
          // Until the camera passes through the door, its frame must
          // still occlude the far end of a returning passage.
          if(!t.cross?.outside) renderer.clearDepth();
        }
      }
      if(front===gallery) {
        gallery.background=renderer.autoClear?background:null;
        if(t.cross?.far<far) {
          camera.far=t.cross.far;
          camera.updateProjectionMatrix();
        }
        renderer.render(gallery,camera);
      }
    };
    try {
      // The WebGPU renderer takes scenes drawn over each other as one picture (src/webgpu/pipeline.js).
      if(renderer.layers) renderer.layers(outside?[view.scene,gallery,scene]:[view.scene,gallery],camera,paint);
      else paint();
    } finally {
      if(camera.far!==far) {
        camera.far=far;
        camera.updateProjectionMatrix();
      }
      if(parts) view.scene.add(...parts);
      renderer.autoClear=clear;
      view.scene.background=background;
      if(group) group.removeFromParent();
      p.visible=visible;
      parent.add(p);
      if (peers) scene.add(peers);
    }
  }
  function departures(station,line,now=clock.now()) {
    if (interact()?.metroQuote?.(station)?.closed) return [];
    const table=timetable(station);
    const rows=[];
    for (const platform of table.platforms(station,line)) {
      const train=trainAtPlatform(table.runs(platform),now), run=train.advertised;
      const next=run.order[run.start+1];
      if (station.regional && interact()?.metroQuote?.(station,next)?.closed) continue;
      rows.push({next,end:run.lap ? null : run.order.at(-1),seconds:train.canBoard?0:train.wait});
    }
    return rows;
  }
  return { approach,cancel,departures,refreshExterior,
    journeyPlan:(from,to,options)=>transferPlanner.plan(from,to,options),
    journeyStatus:(journey,now)=>transferPlanner.journeyStatus(journey,now),
    formatJourney:(journey,locale)=>transferPlanner.formatJourney(journey,locale),
    recoverJourney:(journey,now,options)=>transferPlanner.recover(journey,now,options),
    saveJourney:state=>transferPlanner.saveJourney(state),
    restoreJourney:serialized=>transferPlanner.restoreJourney(serialized),
    connections:(from,options)=>transferPlanner.connections(from,options),
    rail,get railEntrance(){return trip?null:portals.active;},get active(){return trip;},get catalog(){return trip?.station.intercity ? rail.stations : trip?.station.regional ? regional.filter(s=>s.city===trip.station.city) : stations;},
    dispose(){exterior?.dispose();portals.dispose();street?.dispose();cancel();opening?.dispose();finishes?.dispose();seatPad?.dispose();panel?.remove();} };
}
