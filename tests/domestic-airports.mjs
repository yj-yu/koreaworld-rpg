import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../src/three-ns.js';
import { gunzipSync } from 'node:zlib';
import { decode } from '../public/app-ext/craft-pack.js';
import { cabinLength, rows, rowAt, seats, aisle, cabinInterior } from '../public/airports/cabin.js';
import { seatPlan, targetSeat } from '../public/airports/seats.js';
import { parkedJets } from '../public/airports/stands.js';
import { airports, local, distance, grade, lineup, pavementLevel, point } from '../public/airports/layout.js';
import { airTree, clearBuildings, outsidePavement } from '../public/airports/clearance.js';
import { airportRows, arrivalRows } from '../public/airports/search.js';
import { arrivalTrail } from '../public/airports/arrival-trails.js';
import { elbow, jetX, jetZ, sill } from '../public/airports/boarding.js';
import { aircrew } from '../public/online/aircrew.js';
import { terminalSlot, schedule,departure,opens,closes,period,itinerary } from '../public/airports/service.js';
import { buildAirport } from '../public/airports/render.js';
import { placeVehicle } from '../src/fleet/boarding.js';
import { encodeTerrainTile, decodeTerrainTile } from '../src/chunk-format.js';

// A passenger can leave the cockpit and ask again before the room replies.
// The first claim may lose to a pilot who departs before the second claim.
{
  const sent=[], decisions=[];
  const crew=aircrew(m=>sent.push(m),new Map());
  const ask=vehicleId=>crew.reserve(vehicleId,ok=>decisions.push([vehicleId,ok]));
  const answer=(vehicleId,ok)=>crew.reply({t:'claim',vehicleId,ok});
  const gate='car-6', other='car-8';
  ask(gate);
  crew.cancel();
  ask(gate);
  answer(gate,false);
  assert.deepEqual(decisions,[],'late refusal must not reject a new reservation');
  answer(gate,true);
  assert.deepEqual(decisions,[[gate,true]]);
  crew.cancel();
  assert.deepEqual(sent.map(m=>m.t),['claim','release','claim','release']);

  // A settled reservation leaves no reply behind. Count only the two
  // unanswered claims and do not mix them with another terminal's pilot.
  ask(gate);
  ask(gate);
  ask(other);
  answer(gate,true);
  answer(other,false);
  ask(gate);
  answer(gate,true);
  assert.deepEqual(decisions,[[gate,true],[other,false]],'stale approvals cannot start pushback');
  answer(gate,false);
  assert.deepEqual(decisions.at(-1),[gate,false]);
  crew.close();
}

// Cabin coordinates and seats are shared by the boarding and flight views.
{
  const peers=new Map(), room='jet1';
  const crew=aircrew(()=>{},peers,'b');
  const plan=seatPlan({airCrew:crew},room,{at:100},{now:()=>96000});
  const byLabel=label=>seats.find(s=>s.label===label);
  const left=byLabel('16C'),right=byLabel('16D');
  assert.equal(targetSeat(0,left.z,.9,plan),left);
  assert.equal(targetSeat(0,left.z,-.9,plan),right);
  assert.equal(targetSeat(0,0,0,plan),undefined);
  assert.equal(new Set(seats.map(s=>s.label)).size,130);
  const first={id:'a',has:true,room,tx:seats.indexOf(left)+1,tz:-4};
  plan.dock({place(){},dispose(){}});
  assert.ok(plan.choose(left));
  peers.set('a',first);
  plan.refresh();
  assert.equal(plan.mine,null,'simultaneous selection has a stable winner');
  assert.ok(plan.busy(left)&&!plan.choose(left));
  assert.equal(targetSeat(.15,left.z,0,plan).label,'16B');
  plan.depart(left);
  assert.notEqual(plan.mine,left);
  assert.equal(plan.peer(first),left);
  first.room='jet2';
  plan.refresh();
  assert.ok(!plan.busy(left)&&!plan.peer(first));
  assert.ok(plan.choose(left));
  peers.set('c',{id:'c',has:true,flight:room,attitude:{seat:first.tx}});
  plan.refresh();
  assert.ok(plan.mine&&plan.mine!==left,'resolve an airborne conflict without unseating a belted passenger');
  peers.clear();
  plan.refresh();
  assert.ok(plan.choose(left),'disconnected peers release their seat');
  plan.release();
  assert.equal(plan.net.x,0);
}

const { heroLandmarks } = JSON.parse(readFileSync('public/data/world-static.json'));
const searchRows = airportRows();
// A short airport name still selects the original entrance, not a runway
// or the other passenger building across the road at Gimhae.
for (const [code, label, query] of [
  ['CJJ', '', '청주공항여객청사'],
  ['PUS', 'DOM', '김해공항국내선여객청사'],
  ['PUS', 'PUS', '김해공항국제선여객청사'],
  ['PUS', 'DOM', '김해국제공항국내선여객청사'],
  ['PUS', 'PUS', '김해국제공항국제선여객청사'],
]) {
  const terminal = airports.find(a => a.code === code).terminals.find(t => !label || t.label === label);
  const hits = searchRows.filter(row => row.key.includes(query));
  assert.equal(hits.length, 1, query);
  assert.deepEqual(hits[0].slice(3,5), terminal.entry, query);
  assert.equal(hits[0][6][0], terminal.ry, query);
}
assert.deepEqual(airports.map(a=>a.code).sort(), 'CJJ CJU GMP HIN ICN KPO KUV KWJ MWX PUS RSU TAE USN WJU YNY'.split(' '));
assert.equal(airports.flatMap(a=>a.strips).length,25);
assert.equal(airports.flatMap(a=>a.terminals).length,18);
assert.equal(new Set(airports.flatMap(a=>a.terminals.map(t=>terminalSlot(a,t)))).size,18);
assert.equal(new Set(searchRows.map(r=>r[0])).size,43);
assert.equal(searchRows.length,43,'a general airport search retains one result per runway and terminal');
for(const query of ['CJU','CJU 36','CJU 025','제주 25','제주공항 25번 버스','PUS 36','ZZZ runway 25'])
  assert.equal(arrivalRows(query,'a'),undefined,query+' falls through to place search');
assert.deepEqual(arrivalRows('제주공항 활주로7','l'),arrivalRows('CJU 07','a'));
assert.deepEqual(arrivalRows('김해공항 활주로 36r','a'),arrivalRows('pus 36R runway','a'));

const displays=[];
const saved = globalThis.document;
globalThis.document = { createElement:()=>({getContext(){
  const rows=new Map();
  displays.push(rows);
  return new Proxy({measureText:t=>({width:t.length*64}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),
    fillText(text,x,y){if(/^KO\d+$/.test(text))rows.set(y,text);}},{get:(o,k)=>k in o?o[k]:()=>{}});
}}) };
const scene = new T.Scene();
const craft=decode(Uint8Array.from(gunzipSync(readFileSync('public/craft/airliner.bin'))));

// If the first frame showed no aircraft, the cached instance bounds may
// still be at the runway origin when the next flight appears at its gate.
{
  const field=airports.find(a=>a.code==='RSU'), t=field.terminals[0];
  const root=new T.Group(), stand={t,d:t.door+jetX};
  root.position.set(field.strips[0].x,field.y,field.strips[0].z);
  parkedJets(T,craft,root,[stand]);
  const jets=root.getObjectByName('parked-airliners');
  root.updateMatrixWorld();
  const camera=new T.OrthographicCamera(-8,8,8,-8,1,160);
  const inView=(back=0)=>{
    const m=new T.Matrix4();
    jets.getMatrixAt(0,m);
    const p=new T.Vector3().setFromMatrixPosition(m).applyMatrix4(jets.matrixWorld);
    const [x,z]=point(t,stand.d,jetZ-back);
    assert.ok(Math.hypot(x-p.x,z-p.z)<.01,'the jet follows the stand heading');
    camera.position.copy(p);
    camera.position.y+=80;
    camera.lookAt(p);
    camera.updateMatrixWorld();
    return new T.Frustum().setFromProjectionMatrix(
      m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    ).intersectsObject(jets);
  };
  stand.show(false);
  jets.computeBoundingSphere();
  stand.show(true);
  assert.ok(inView(),'a newly parked jet is visible at the gate');
  stand.idle(7);
  assert.ok(inView(52*.9*.9*1.2),'keep the jet visible as it moves away from the bridge');
  stand.show(true);
  assert.ok(inView(),'restore visibility at the next boarding');
}

const coll = { lineup, extra:[], push(){}, addExtra(b){this.extra.push(...b);},
  removeExtra(b){this.extra=this.extra.filter(item=>!b.includes(item));} };
assert.equal(rows,24);
{ // Three classes from the nose to the tail, and every seat within the walls.
  const count=id=>seats.filter(s=>s.cls.id===id);
  assert.deepEqual(['first','business','economy'].map(id=>count(id).length),[4,12,114]);
  assert.ok(Math.max(...count('first').map(s=>s.z))<Math.min(...count('business').map(s=>s.z)));
  assert.ok(Math.max(...count('business').map(s=>s.z))<Math.min(...count('economy').map(s=>s.z)));
  assert.equal(new Set(seats.map(s=>s.label)).size,seats.length);
  assert.ok(seats.every(s=>Math.abs(s.x)>aisle(s.z) && Math.abs(s.x)<1.5));
  for(let z=-.45;z<cabinLength-.4;z+=.05)assert.ok(aisle(z)>=.3,'the aisle is open at '+z.toFixed(2));
  for(const airborne of [true,false]) {
    const shown=[],k=cabinInterior(undefined,{airborne,screen:(q,name)=>shown.push(name)});
    assert.ok(k.triangles<56000,'cabin triangles '+k.triangles);
    assert.ok(k.pos.every(Number.isFinite) && k.norm.every(Number.isFinite) && k.col.every(v=>v>=0));
    for(let i=0;i<k.pos.length;i+=3)assert.ok(Math.abs(k.pos[i])<1.85 && k.pos[i+1]>-.05 && k.pos[i+1]<2.25);
    assert.ok(shown.filter(n=>['map','film','info','off'].includes(n)).length>=seats.length,'a screen for every seat');
  }
}
assert.ok(rowAt(rows-1)+.31<cabinLength);
for(let i=1;i<rows;i++)assert.ok(rowAt(i)-rowAt(i-1)>.75);

function checkTaxi(field,t) {
  const path=itinerary(field,t,airports[field.code==='CJU'?0:2]);
  let last=path.pose(0),transfers=0;
  for(let i=1;i<=Math.ceil(path.taxi*60);i++){
    const time=Math.min(path.taxi,i/60),p=path.pose(time);
    const dyaw=p.yaw-last.yaw;
    assert.ok(Math.abs(Math.atan2(Math.sin(dyaw),Math.cos(dyaw)))<.022,field.code+' taxi heading');
    assert.ok(distance(field.area,p.x,p.z)<.01,field.code+' ground route stays on pavement');
    const travel=Math.hypot(p.x-last.x,p.z-last.z);
    if(t.remote && time>=6 && (i-1)/60<6 && travel>1000)transfers++;
    else assert.ok(travel<1.8,field.code+' continuous taxi');
    last=p;
  }
  assert.equal(transfers,t.remote?1:0);
  const [x,z]=local(t.runway,last.x,last.z);
  assert.ok(Math.abs(x-155)<.01 && Math.abs(z)<.01);
}

let ms=0;
function checkGate(a,model,s,online=false) {
  const start=schedule(a,s.t,1800000000000).start;
  const atTime=sec=>{ms=(start+sec)*1000;gate.update(p);};
  const {t}=s, gate=model.boarding;
  const vector=(x,z,y=0)=>{
    const [wx,wz]=point(t,t.door+x,z);
    return new T.Vector3(wx,a.y+y,wz);
  };
  const st={pos:vector(0,24),car:{pos:vector(-60,-60)},mode:'walk',onGround:true};
  const p=st.pos, noop=()=>{};
  const mode=m=>{st.mode=m};
  const fleet={currentId:'airliner',selectVehicle(id){st.car.id=id}};
  const use=()=>gate.use(st,fleet,noop,mode,false);
  function move(x,z,toast=noop) {
    const ox=p.x,oz=p.z;
    p.x+=t.u*x-t.v*z;p.z+=t.v*x+t.u*z;
    const y=gate.walk(p,ox,oz,st,toast,.1);
    if(y!=null)p.y=y;
    return y;
  }
  const at=()=>local(t,p.x,p.z);
  assert.ok(gate.block(st,'airliner',noop),'cannot summon the scheduled aircraft at the curb');
  assert.equal(gate.block(st,'plane',noop),false);
  assert.equal(gate.visitors,undefined);
  atTime(1);
  assert.equal(schedule(a,t,ms).open,false);
  assert.ok(!schedule(a,t,(start+closes)*1000).open);
  move(0,-12);use();
  assert.equal(st.mode,'walk','no boarding from the lobby');
  function screen() {
    move(0,-18);
    assert.ok(at()[1]>=13.09 && !gate.screened);
    for(let i=0;i<14;i++)move(0,0);
    assert.ok(gate.screened);
  }
  assert.ok(gate.visitors.some(person=>person.mode==='sit'));
  const positions=s.security.geometry.attributes.position;
  const rest=positions.array.slice();
  for(let i=0;i<11;i++)move(0,0);
  gate.update(p);
  assert.ok(!gate.screened);
  function travel() {
    let leaf=0,bag=0;
    for(let i=0;i<rest.length;i+=3){
      const x=positions.array[i]-rest[i], z=positions.array[i+2]-rest[i+2];
      leaf=Math.max(leaf,Math.abs(x*t.u+z*t.v));
      bag=Math.max(bag,x*t.v-z*t.u);
    }
    return {leaf,bag};
  }
  const during=travel();
  assert.ok(during.leaf>0 && during.leaf<1.4 && during.bag>0 && during.bag<4);
  move(0,2);move(0,0);gate.update(p);
  assert.deepEqual(positions.array,rest,'backing away resets trays and gates');
  screen();
  for(let i=0;i<14;i++)move(0,0);
  gate.update(p);
  const finished=travel();
  assert.ok(finished.leaf>1.42 && finished.bag>4.8,'open leaves and baggage on the far belt');
  move(0,-at()[1]);assert.ok(Math.abs(p.y-a.y-1.785)<.01);
  move(0,-9);
  for(const side of [-1,1]){
    // Visit one window before boarding and one during an open service.
    if(side===1)atTime(opens);
    move(side*5.5,0);move(0,16);
    assert.ok(Math.abs(p.y-a.y-sill)<.01 && at()[1]>1.7 && at()[1]<1.96);
    move(-side*5.5,0);
    assert.ok(Math.abs(at()[0]-t.door)>2.89,'balustrade protects the stair void');
    move(side*2.4,0);move(0,-20);
    assert.ok(at()[1]<-17.7 && !gate.booking,'viewing the apron does not book a seat');
    move(-side*6,0);
    assert.ok(Math.abs(at()[0]-t.door)>3.36,'cannot slip around a gate desk');
    move(0,-9-at()[1]);move(t.door-at()[0],0);
  }
  atTime(1);
  move(0,-30);assert.ok(at()[1]>=-16.80001 && !gate.booking);
  atTime(opens);
  assert.ok(schedule(a,t,ms).open);
  const numbers=[0,1,2].map(i=>schedule(a,t,ms+i*period*1000).number);
  assert.ok(displays.some(rows=>[...rows.values()].join()===numbers.join()),'board follows the service clock');
  const texture=s.screen.material.map;
  const unchanged=texture.version;
  for(let i=0;i<10;i++)gate.update(p);
  assert.equal(texture.version,unchanged,'stationary countdown does not upload the canvas again');
  const live=schedule(a,t,ms);
  const flags={screened:true,checking:3,open:true,boarded:false,exit:false};
  s.status(live,flags);
  const beforeCorrection=texture.version;
  s.status({...live,number:'KO9001'},flags);
  assert.ok(texture.version>beforeCorrection,'a corrected flight in the same slot updates immediately');
  gate.update(p);
  move(0,-35);move(6,0);
  assert.ok(at()[0]-t.door<=1.050001,'stay inside the bridge');
  use();assert.equal(st.mode,'walk');
  move(0,-35);move(-11,0);
  assert.ok(Math.abs(at()[1]-elbow)<.45);
  assert.ok(Math.abs(at()[0]-t.door-jetX)<.46);
  assert.ok(Math.abs(p.y-a.y-sill)<.01);
  // The passenger can change their mind before taking control.
  move(12,0);move(0,35);move(0,30);
  assert.ok(Math.abs(at()[0]-t.door)<.1);
  move(0,21);assert.equal(st.hallEye,false);
  p.copy(vector(0,-36));assert.equal(move(0,1),undefined,'not pulled up from apron level');
  const enter=()=>{p.copy(vector(0,24));screen();move(0,elbow-at()[1]);move(jetX,0);};
  enter();
  assert.ok(gate.cabin(st));
  move(0,-40);
  assert.ok(gate.cabin(st) && elbow-at()[1]>rowAt(rows-1),'walk to the last row');
  move(0,elbow-at()[1]);
  assert.ok(gate.cabin(st),'return to the front door');
  const slot=terminalSlot(a,t);
  const sent=[];
  const crew=st.airCrew=aircrew(m=>sent.push(m),new Map());
  crew.update({[slot]:'other'});
  assert.ok(gate.occupied);
  use();assert.equal(sent.length,0,'a reserved cockpit stays with its owner');
  crew.update({});
  use();assert.deepEqual(sent.pop(),{t:'claim',vehicleId:slot});
  crew.reply({vehicleId:slot,ok:false});
  assert.ok(!gate.manual,'a simultaneous request can lose the seat');
  use();crew.reply({vehicleId:slot,ok:true});
  assert.ok(gate.manual);
  move(2,0);
  assert.deepEqual(sent.pop(),{t:'release',vehicleId:slot},'returning to bridge frees the seat');
  assert.ok(!gate.manual);
  move(-2,0);
  use();use();
  crew.reply({vehicleId:slot,ok:true});
  assert.ok(!gate.manual,'late confirmation cannot restore a cancelled reservation');
  if(!online)delete st.airCrew;
  assert.ok(use());assert.equal(st.mode,'walk','pilot waits for departure');
  if(online)crew.reply({vehicleId:slot,ok:true});
  atTime(departure);move(0,0);
  assert.equal(st.mode,'drive');assert.equal(st.car.id,'airliner');
  assert.ok(!s.cabin.visible&&!coll.extra.includes(s.hull));
  assert.ok(st.car.pos.distanceTo(vector(jetX,jetZ))<.01);
  if(online) {
    const route=itinerary(a,t,st.airPilot.run.dest);
    const origin=st.airPilot.run.at;
    const step=(clock,elapsed)=>{
      ms=(origin+clock)*1000;
      assert.ok(gate.pushback(st,.1));
      const pose=route.pose(elapsed);
      assert.ok(Math.hypot(st.car.pos.x-pose.x,st.car.pos.z-pose.z)<.001,
        'pilot follows taxi position at '+elapsed+' seconds');
    };
    step(3,3);
    step(-3597,3);
    step(-3597,3);
    step(-3596.9,3.1);
    step(-3596.8,3.2);
    step(3.2,3.2);
    step(4,4);
    ms-=3600000;
    for(let i=0;i<800;i++) {
      ms+=100;
      if(!gate.pushback(st,.1))break;
    }
    assert.ok(lineup(st.car.pos.x,st.car.pos.z),'pilot reaches runway despite a sustained rollback');
    assert.equal(gate.pushback(st,.1),false);
    return;
  }
  for(let i=0;i<800 && gate.pushback(st,.1);i++);
  assert.ok(lineup(st.car.pos.x,st.car.pos.z));
  atTime(period+10);
  assert.ok(s.cabin.visible && coll.extra.includes(s.hull));
  st.mode='walk';
  enter();
  st.camYaw=t.ry+Math.PI+.8;
  move(0,-rowAt(rows-1));
  const ground=st.airCabin;
  assert.ok(ground.act());
  assert.equal(ground.mine.label,'24C');
  assert.ok(ground.act()&&!ground.mine);
  move(0,0);
  assert.ok(!ground.act(seats[0]),'cannot choose a distant row');
  assert.ok(ground.act(seats.find(s=>s.label==='24A')));
  assert.ok(gate.cabin(st)&&ground.mine.label==='24A');
  atTime(period+departure-1);move(0,0);
  assert.ok(!st.airRide);
  atTime(period+departure);move(0,0);
  assert.ok(st.airRide,'departure without pressing F');
  const trip=st.airRide;
  assert.equal(trip.seats.mine.label,'24A','departure keeps the exact window seat');
  assert.equal(st.airCabin,null);
  assert.notEqual(trip.run.dest,a);
  const dest=trip.run.dest, v=new T.Vector3();
  const target=buildAirport(T,scene,coll,dest,{now:()=>ms});
  target.fill(T,craft,parkedJets);
  const stages=new Set();
  for(let i=0;i<4000 && st.airRide;i++) {
    ms+=100;
    trip.step(.1,scene,()=>new T.Group(),coll,v);
    target.boarding.update(p);
    stages.add(trip.stage);
    assert.ok(Number.isFinite(p.x+p.y+p.z));
  }
  for(const stage of ['release','push','taxi','roll','climb','cruise','approach','land','dock'])assert.ok(stages.has(stage),stage);
  assert.ok(!st.airRide && target.boarding.inside);
  assert.equal(coll.extra.filter(box=>box===target.boarding.stand.hull).length,1,
    'normal docking restores the parked aircraft collision shape once');
  assert.ok(Math.abs(p.y-dest.y-sill)<.01);
  assert.equal(st.mode,'walk');
  const door=trip.route.target;
  const [landedX,landedZ]=local(door,p.x,p.z);
  assert.ok(Math.abs(landedX-door.door-jetX)<.001);
  assert.ok(Math.abs(landedZ-elbow+(door.hub?0:rowAt(23)))<.001);
  for(const offset of [jetX,0]){
    const [ex,ez]=point(door,door.door+offset,elbow);
    const prev=p.clone();
    p.set(ex,p.y,ez);
    target.boarding.walk(p,prev.x,prev.z,st,noop,.1);
    assert.ok(Math.hypot(p.x-ex,p.z-ez)<.001);
  }
  assert.ok(!target.boarding.booking,'disembarking does not rebook the arrival flight');
  target.dispose();coll.airport=gate;
  atTime(2*period+10);
  p.copy(vector(0,24));screen();
  atTime(2*period+closes);
  move(0,-44);
  assert.ok(!gate.booking && at()[1]>=-16.80001);
  atTime(3*period+opens);move(0,-5);
  assert.ok(gate.booking);
  atTime(3*period+departure);move(0,0);
  assert.ok(!gate.booking && !st.airRide && Math.abs(at()[1]+11)<.01,'late passenger returns to lounge');
  gate.clear();
  if(a.code==='RSU') {
    // This independent walk-up arrival has no seat. A previous hub flight
    // may still have its ticket while waiting for the baggage carousel.
    st.airTrip=null;
    // A late destination download can put reserve and arrive in one
    // frame, before update has removed the parked aircraft.
    atTime(4*period+10);
    assert.equal(coll.extra.filter(box=>box===s.hull).length,1);
    assert.ok(gate.reserve(t,0));
    gate.arrive(t,st,noop);
    assert.equal(coll.extra.filter(box=>box===s.hull).length,1,
      'late docking keeps a single collision shape');
    const messages=[], notify=text=>messages.push(text);
    move(t.door-at()[0],0,notify);
    move(0,-17-at()[1],notify);
    assert.equal(messages.length,0,'no sightseeing prompt on the bridge');
    move(0,1,notify);
    assert.equal(messages.length,1,'guide appears on entering the arrivals hall');
    assert.match(messages[0],/중앙 계단.*정문/);
    move(0,0,notify);
    move(0,3,notify);
    assert.equal(messages.length,1,'walking farther does not repeat the guide');
    move(0,33,notify);
    assert.equal(messages.length,2,'sightseeing waits for the public doors');
    assert.ok(messages[1].includes(arrivalTrail('RSU')[0].name));
    gate.clear();
    p.copy(vector(0,24));
    move(0,-8,notify);
    move(0,4,notify);
    assert.equal(messages.length,2,'a walk-in visit is not a flight arrival');
    gate.clear();
    // A late arrival at a kiosk gets the next departure. Cross the
    // checkpoint on foot, then leave a standing passenger in the cabin.
    atTime(4*period+closes);
    p.copy(vector(0,24));
    move(0,-6.8);
    messages.length=0;
    move(-2.35,0,notify);
    for(let i=0;i<4;i++)move(0,0,notify);
    move(2.35,0,notify);
    assert.equal(messages.length,1,'abandoning a scan prints no pass');
    move(2.35,0,notify);
    for(let i=0;i<15;i++)move(0,0,notify);
    assert.equal(messages.length,3,'lingering at the kiosk prints once');
    const next=schedule(a,t,(start+5*period)*1000);
    const expected=(8+Math.abs(next.slot%14))+'C';
    assert.ok(messages[2].includes(expected)&&messages[2].includes(next.number));
    move(7.14-2.35,0,notify);
    move(0,-5,notify);
    for(let i=0;i<12;i++)move(0,0,notify);
    assert.equal(messages.length,5);
    const tag=messages.at(-1).match(/KO\d{6}/)?.[0];
    assert.ok(tag,'the baggage terminal issues a claim tag');
    move(0,17.2-at()[1]);
    move(2.35-7.14,0);
    move(-2.35,0);
    screen();
    atTime(5*period+opens);
    move(0,elbow-at()[1]);
    move(jetX,0,notify);
    assert.ok(gate.cabin(st)&&messages.some(m=>m.includes('내 자리')&&m.includes(expected)));
    atTime(5*period+departure);
    move(0,0);
    assert.equal(st.airRide.seats.mine.label,expected,'automatic seating honors the printed preference');
    assert.equal(st.airTrip.tag,tag);
    assert.equal(st.airTrip.bag,'sent');
  }
  for(const dest of airports)if(dest!==a) {
    const route=itinerary(a,t,dest);
    assert.ok(route.duration>route.taxi+30);
    const lift=route.pose(route.taxi+14);
    assert.ok(lift.y>a.y+10 && lift.pitch>0);
  }
}

const normal = {x:1,z:2,dx:0,dz:1};
const tiles=new Map();
function ground(x,z) {
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000),key=tx+','+tz;
  if(!tiles.has(key)) {
    const raw=encodeTerrainTile({tx,tz,heights:new Float32Array(105**2).fill(195),cover:new Uint8Array(105**2).fill(3)});
    const t=decodeTerrainTile(grade(raw,tx,tz,decodeTerrainTile,encodeTerrainTile));
    assert.equal(decodeTerrainTile(raw).heights[0],195,'keep source tile intact');
    tiles.set(key,t);
  }
  const t=tiles.get(key), i=Math.round((x-t.x0)/10),j=Math.round((z-t.z0)/10);
  assert.equal(t.cover[i+j*t.n],14,'no parking rows or tall grass');
  return t.heights[i+j*t.n];
}
for(const a of airports) {
  displays.length=0;
  const model=buildAirport(T,scene,coll,a,{now:()=>ms});
  assert.equal(scene.children.length,1);
  // A big terminal (tests/airport-hubs.mjs) keeps only its cabin, its screens and an outside that can step aside.
  const big=model.standsAt.filter(s=>s.hub).length, plain=a.terminals.length-big;
  assert.equal(big,{ICN:2,GMP:2}[a.code]||0);
  const count=model.root.children.length-7-5*plain-2*big;
  assert.ok(count>=0 && count<=2*big,'batched geometry and detachable sleeves');
  for(const labels of model.root.children.filter(o=>o.material.map?.isCanvasTexture))
    assert.ok(labels.geometry.attributes.uv.array.every(v=>v>=0 && v<=1),'all airport signs fit the atlas');
  // The atlas consumes its corners only after terminal construction. Each
  // runway marking must still own the coordinates of its own threshold.
  const marks=model.root.children.find(o=>o.material.alphaTest===.32).geometry.attributes.position;
  let vertex=0;
  for(const strip of a.strips)for(const end of [false,true]) {
    const id=end?strip.high:strip.low;
    for(const offset of id[2]?[70,100]:[70]) {
      const x=model.root.position.x+(marks.getX(vertex)+marks.getX(vertex+2))/2;
      const z=model.root.position.z+(marks.getZ(vertex)+marks.getZ(vertex+2))/2;
      const [along,across]=local(strip,x,z);
      assert.ok(Math.abs(across)<.01 && Math.abs((end?strip.length-along:along)-offset)<.01,
        a.code+' runway '+id+' marking at '+offset+' m');
      vertex+=4;
    }
  }
  assert.equal(model.standsAt.length,a.terminals.length);
  if(model.standsAt.length) {
    model.fill(T,craft,parkedJets);
    assert.equal(model.root.getObjectByName('parked-airliners').count,model.standsAt.length);
  }
  if(a.code==='RSU')checkGate(a,model,model.standsAt.find(s=>!s.hub),true);
  for(const s of model.standsAt)if(!s.hub)checkGate(a,model,s);
  for(const o of model.root.children) {
    o.geometry.computeBoundingSphere();
    assert.ok(Number.isFinite(o.geometry.boundingSphere.radius));
  }
  assert.ok(coll.extra.length);
  for(const t of a.terminals) {
    checkTaxi(a,t);
    if(t.id) {
      const existing=heroLandmarks.find(m=>m.id===t.id);
      assert.ok(Math.abs(t.x-(existing.lon-126.978)*88237.38064104556)<.1);
      assert.ok(Math.abs(t.z-(37.5665-existing.lat)*110950)<.1);
    }
    assert.ok(distance(a.strips,t.x,t.z)>100);
    const [x,z]=t.entry;
    assert.ok(Math.abs(ground(x,z)-a.y)<1e-5);
    assert.ok(!lineup(x,z));
  }
  for(const r of a.strips) {
    assert.ok(r.length>1800 && r.length<4100);
    assert.equal((Number(r.low.slice(0,2))+18)%36,Number(r.high.slice(0,2))%36);
    for(let i=0;i<=100;i++) {
      const [x,z]=point(r,i*r.length/100);
      assert.ok(Math.abs(ground(x,z)-a.y)<1e-5);
      assert.equal(pavementLevel(x,z),a.y);
      assert.ok(airTree(x,z));
    }
    for(const sign of [1,-1]) {
      const id=sign>0?r.low:r.high, query=a.code+' '+id;
      const hits=arrivalRows(query,'a');
      assert.equal(hits?.length,1,query);
      const [pin]=hits;
      assert.equal(pin[0],a.name+' 활주로 '+id);
      assert.equal(pin[2],'l');
      assert.deepEqual(arrivalRows(pin[0],'l'),hits);
      assert.deepEqual(arrivalRows(a.en+' Airport runway '+id.toLowerCase(),'a'),hits);
      assert.deepEqual(arrivalRows(query,'s'),[],'keep the station filter');
      if(sign>0)assert.deepEqual(pin,searchRows.find(row=>row[0]===pin[0]));
      const [along,across]=local(r,pin[3],pin[4]);
      assert.ok(Math.abs(across)<.01 && Math.abs((sign>0?along:r.length-along)-140)<.01,query);
      const takeoff=lineup(pin[3],pin[4]);
      assert.ok(takeoff && (takeoff.dx*r.u+takeoff.dz*r.v)*sign>.99999,query);
      const [x,z]=point(r,sign>0?140:r.length-140,4);
      const car={pos:new T.Vector3()},state={car,pos:new T.Vector3(x,a.y,z)};
      placeVehicle(state,()=>normal,ground,coll,true);
      assert.ok(Math.cos(pin[6][0]-car.yaw)>.99999,query+' faces the direction of takeoff');
      assert.ok(Math.abs(Math.sin(car.yaw)+r.u*sign)<1e-6);
      assert.ok(Math.abs(Math.cos(car.yaw)+r.v*sign)<1e-6);
      assert.ok(Math.abs(car.pos.y-a.y)<1e-5);
      placeVehicle(state,()=>normal,()=>0,coll,false);
      assert.equal(car.pos.x,normal.x,'road cars still use the road');
    }
  }
  model.dispose();
  assert.equal(coll.airport,undefined);
  assert.equal(scene.children.length+coll.extra.length,0,'unloading removes the mesh and collision shapes');
}
globalThis.document=saved;
const r=airports.find(a=>a.code==='CJJ').strips[0];
const path=[-68,68].map(k=>point(r,250,k));
const pieces=outsidePavement({w:6,flags:0},path);
assert.equal(pieces.length,2);
assert.equal(outsidePavement({w:6,flags:64},path),undefined,'keep tunnel');
const buildings=[{pts:[...point(r,288),...point(r,295),...point(r,290,8)]}],veto=[];
clearBuildings(buildings,veto);
assert.deepEqual(veto,[0]);
// Compare both edge policies to the full signed-distance calculation.
// Test both shoulders and both ends, including overlapping taxiways.
for (const a of airports) for (const s of a.area) {
  for (const margin of [7.999,8,8.001,17.999,18,18.001]) {
    for (const [x,z] of [point(s,-margin),point(s,s.length+margin),
      point(s,s.length/2,s.width/2+margin),point(s,s.length/2,-s.width/2-margin)]) {
      const d=distance(a.area,x,z);
      assert.equal(pavementLevel(x,z),d<=8 ? a.y : undefined,a.code+' shoulder height');
      assert.equal(!!airTree(x,z),d<18,a.code+' tree boundary');
    }
  }
}
assert.equal(grade('unchanged',0,0),'unchanged');
assert.equal(airTree(0,0),undefined);
console.log('[PASS] 15 airports, 14 gate halls and passenger journeys, 4 big terminals, 25 runways, 50 departures,',tiles.size,'terrain tiles');
