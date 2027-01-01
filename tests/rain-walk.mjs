import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { reunionWalk, tableCompanion, mealRoute, sharedOrder, orderStop, atMealDoor, stepMealWait, finishFriendWalk } from '../public/npc/bond-greeting.js';
import { turnStride } from '../public/npc/gait.js';
import { pedestrianFlow, rainWalk, recentRain, rainGreetingBit, walkGreeting, OTHER_STREET, SHARED_STREET, FRIEND_STREET, MEET_STREET, offerRoom, canJoinWalk, canPauseAlone, pauseAtWaypoint, isWalkOffer } from '../public/npc/walking.js';

// A light delays the outward walk, or the shop closes while we are at the door.
{
  let open = true;
  const shop = {name:'cafe', sk:'cafe', x:2, z:5}, walk = {shop}, meal = {walk,shop};
  const actor = {wt:0, _np:{meal}}, serving = s => s === shop && open;
  open = false;
  stepMealWait(actor,meal,serving,true);
  assert.equal(actor.wt,0);
  assert.ok(!atMealDoor(walk,actor,shop));
  open = true;
  stepMealWait(actor,meal,serving,true);
  assert.equal(actor.wt,6);
  assert.ok(atMealDoor(walk,actor,shop));
  actor.wt = 4.5;
  stepMealWait(actor,meal,serving);
  assert.equal(actor.wt,4.5,'checking an open shop does not restart a wait');
  open = false;
  stepMealWait(actor,meal,serving);
  assert.equal(actor.wt,0);
  assert.ok(!atMealDoor(walk,actor,shop));
  open = true;
  stepMealWait(actor,meal,serving,true);
  actor.xg = 1; actor.wt = .04;
  stepMealWait(actor,meal,serving);
  actor.wt = .3; open = false;
  stepMealWait(actor,meal,serving);
  assert.equal(actor.wt,.3,'closing must not release the return crossing');
}

// A shared table is scoped to the receipt's world, owner, friend and
// branch, even when the next sign on the pavement has the same name.
{
  const shop={sk:'cafe',name:'카페돌담콩',x:-156.43,z:184.66};
  const key=JSON.stringify(['seoul','me',shop.sk,-1564,1847,shop.name]);
  const bill=[key,1.15,2.2,Math.PI/2,'카페라테','peer',10,9];
  const g={manifest:{worldId:'seoul'},life:{state:{dining:[bill]}}};
  const order=sharedOrder(g,'me','peer');
  assert.ok(orderStop(order,[shop])===shop && order.dish==='카페라테');
  for(const delta of [{x:-156.5},{z:184.6},{name:'다른 집'},{sk:'food'}])
    assert.ok(!orderStop(order,[{...shop,...delta}]));
  const next={...shop,x:-156.5},arrived={_np:{meal:{arrived:true}}},walk={request:order};
  assert.equal(orderStop(order,[next,shop]),shop);
  assert.ok(!orderStop(order,[shop,{...shop,x:-156.431}]),'ambiguous key');
  assert.ok(!atMealDoor(walk,arrived,shop),'no route to this door');
  walk.shop=shop;
  assert.ok(!atMealDoor(walk,{},shop) && !atMealDoor(walk,arrived,next));
  assert.ok(atMealDoor(walk,arrived,shop) && atMealDoor({}, {}, next));
  assert.ok(!sharedOrder(g,'other','peer') && !sharedOrder(g,'me','friend'));
  g.manifest.worldId='busan';
  assert.ok(!sharedOrder(g,'me','peer'));
  g.manifest.worldId='seoul';
  for(const rows of [[bill.slice(0,5)],[null],[[...bill.slice(0,7),10]],
                     [bill.with(4,'')],[bill.with(0,'{')],[0,0,0,0,bill]]) {
    g.life.state.dining=rows;
    assert.ok(!sharedOrder(g,'me','peer'));
  }
}


// A meeting only continues through the door with the same nearby walker.
{
  const at=1700000000000, done=new Set(), w={id:'p',at,body:'me',day:done,start:12,end:14,revision:3};
  const a={npc:{uuid:'p',age:67,anchors:{home:{}},plan:[[]]},activity:'social_chat',x:0,z:1,y:2,shared:w};
  const life={n:{uuid:'me'},lastWalk:w,done}, bond={friends:true,at,revision:3};
  const st={pos:{x:1,z:1,y:2},mode:'walk'};
  const check=(actor=a,t=at,profile=bond,avatar=st,self=life,h=13,coll={})=>tableCompanion(self,actor,profile,t,h,avatar,coll);
  assert.equal(check(),a.npc);assert.equal(check(a,at+30000),a.npc);
  assert.ok(!check(a,at+30001) && !check(a,at-1) && !check(a,at,bond,st,life,14));
  for (const d of [{x:3.51},{y:8},{xg:1},{_crossWalk:true},{st:{}},{wt:1},{shared:{}},{bkT:1},{ab:true},{talkT:1}])
    assert.ok(!check({...a,...d}));
  for (const d of [{tpFrom:[]},{inCar:true},{seat:true},{onGround:false},{mode:'fly'}])assert.ok(!check(a,at,bond,{...st,...d}));
  assert.ok(!check(a,at,{...bond,plan:{}}) && !check(a,at,{...bond,revision:4}));
  assert.ok(!check(a,at,bond,st,{...life,done:new Set()}) && !check(a,at,bond,st,{...life,n:{uuid:'other'}}));
  assert.ok(!check(a,at,bond,st,life,13,{kindAt:()=>1}));
  assert.equal(check({...a,wt:3,_np:{meal:{arrived:true}}}),a.npc);
  // Loading the room adds a 450 ms fade after the button was tapped.
  const door = (actor,now,tap,walk=w) => tableCompanion(life,actor,bond,at+now,13,st,{}, {walk,at:at+tap});
  assert.equal(door(a,30150,29700),a.npc);
  assert.ok(!door(a,30150,30001) && !door(a,30150,29700,{...w}) && !door(a,60100,29700));
  assert.ok(!door({...a,x:5},30150,29700) && !door({...a,xg:1},30150,29700));
  // Same walk at low frame rate or after a red light. Only the agreed
  // shop can start its own wait, and only while the companion is there.
  const shop=w.shop={x:1,z:1,sk:'cafe',name:'카페돌담콩'};
  const meal={walk:w,shop,arrived:true,arrivedAt:at+32750};
  const reached={...a,wt:5.2,_np:{meal}};
  assert.equal(check(reached,at+33000),a.npc);
  assert.equal(door(reached,33450,33000),a.npc);
  assert.ok(!check({...reached,wt:0},at+33000));
  assert.ok(!check(reached,at+62800));
  for (const change of [{arrived:false},{walk:{...w}},{shop:{...shop}},{arrivedAt:at-1},{arrivedAt:at+34000}])
    assert.ok(!check({...reached,_np:{meal:{...meal,...change}}},at+33000));
  w.entered=true;assert.ok(!check() && !door(reached,33450,33000));
  const road={ok:true,pts:[[0,1],[3,1],[6,1]],grid:{kind:[2,3]}};
  const walk=(r=road,p={...a,spd:1},pass=(x,z,stripes)=>x<2||x>4||stripes) =>
    mealRoute(p,r,(_,x)=>+(x>=2 && x<=4),pass);
  assert.deepEqual(walk(),[[0,1],[3,1],[6,1],[3,1],[0,1]]);
  assert.ok(!walk({...road,part:true}) && !walk({...road,grid:{kind:[2,1]}}));
  assert.ok(!walk(road,{...a,x:3,spd:1}) && !walk(road,{...a,spd:.1}) && !walk(road,{...a,spd:1},()=>false));
}

// Yesterday's walk can be recognised once at the actual pavement, not
// on the same date, on a phone preview or on the far side of the district.
{
  const at=Date.parse('2026-11-24T19:30:00+09:00'), day=86400000;
  const last=['',at,.8,1,2,['p','meetWalk','홍대입구']];
  const record={bond:{friends:true,at},m:[last]};
  const guest={x:2,z:1,npc:{uuid:'neighbour',anchors:{leisure:{label:'홍대입구'}}}};
  const today=new Set(), life={done:today,lastWalk:{id:'neighbour',at,day:today}};
  const check=(t=at+day)=>reunionWalk(record,guest,t,x=>x,z=>z,life);
  assert.equal(check(),last);
  assert.equal(check(at+90000),undefined);
  life.done=new Set();
  assert.equal(check(at+90000),last,'a night of solo play');
  life.online=true;
  assert.equal(check(at+90000),undefined);
  assert.equal(check(at-1),undefined);
  assert.equal(check(at+7*day),undefined);
  guest.x+=31;
  assert.equal(check(),undefined);
  guest.x-=31;
  record.bond.status='hurt';
  assert.equal(check(),undefined);
  delete record.bond.status;
  last[5][1]='meet';
  assert.equal(check(),undefined);
}

function street(hz = 60, pavement = () => true, remembers, dry) {
  const pair = rainWalk(pavement, remembers, dry), dt = 1 / hz;
  const a = {x:0, y:4, z:0, yaw:Math.PI/2, npc:{age:35,uuid:'rain-a'}, _walk:{}};
  const p = {x:0, y:4, z:.9};
  let time = 0;
  function walk(seconds, speed = 1.4, walker = a) {
    const events = [];
    for (let i = 0; i < Math.round(seconds * hz); i++) {
      const v = pair.pace(walker, 1.65, speed);
      walker._walk.x = walker.x;
      walker._walk.z = walker.z;
      walker.x += v * dt;
      p.x += speed * dt;
      const event = pair.step(walker, p, speed * dt, 0, time += dt, dt);
      pair.place(p);
      if (event) events.push(event);
    }
    return events;
  }
  return {a,p,pair,walk};
}

{
  const {a,p,pair,walk} = street();
  assert.equal(pair.updateRain(true, null), true);
  assert.deepEqual(walk(.1), ['invite']);
  assert.equal(pair.covers(p),false,'still raising the umbrella');
  walk(.7);
  assert.equal(pair.covers(p),true);
  assert.equal(pair.updateRain(true, [{need:'umbrella'}]),false,'no overlapping invitation');
  assert.equal(a.sharedCanopy,null);
  assert.equal(pair.covers(p),false);
  assert.equal(pair.updateRain(false, null),false);
}

for (const hz of [15,30,60,120]) {
  const {a,p,pair,walk} = street(hz);
  assert.deepEqual(walk(2.7), ['invite']);
  assert.equal(pair.cover, 1);
  assert.equal(pair.covers(p),true);
  assert.equal(pair.covers({...p,y:p.y+3}),false);
  assert.ok(a.sharedCanopy.y > a.y+2 && a.sharedCanopy.weight===1);
  assert.ok(Math.abs(a.sharedCanopy.x-(a.x+p.x)/2)<1e-8);
  assert.ok(Math.abs(a.sharedCanopy.z-(a.z+p.z)/2)<1e-8);
  assert.equal(pair.pace(a,1.65,1.4), 1.4);
  assert.deepEqual(walk(.4), ['together']);
  assert.deepEqual(walk(5), []);
  assert.ok(Math.abs(p.x-a.x)<.2);
  p.z = 1.8;
  assert.equal(pair.covers(p),false,'already outside the canopy');
  walk(.1);
  assert.equal(pair.cover, 0);
  assert.equal(a.sharedCanopy,null);
  assert.equal(pair.pace(a,1.65,1.4), 1.65);
}

// A light can hold a pair on the kerb for a full cycle. They can keep
// sharing, but neither waiting nor crossing earns a walk or a second invite.
for (const hz of [15,60]) {
  let onStreet = false;
  const {a,p,pair,walk} = street(hz, () => !onStreet);
  walk(1);
  assert.equal(pair.cover,1);
  const dx = 1.4 / hz;
  let t = 1;
  function tick(step = 0, player = step) {
    a._walk.x = a.x; a._walk.z = a.z; a.x += step; p.x += player;
    const event = pair.step(a,p,player,0,t += 1/hz,1/hz);
    pair.place(p);
    return event;
  }
  Object.assign(a,{xg:1,_crossWalk:true,_red:1,wt:.3});
  for (let i = 0; i < 55 * hz; i++) assert.equal(tick(),undefined);
  assert.equal(pair.covers(p),true,'sheltered together at the red light');
  Object.assign(a,{_red:0,_lrOn:1,wt:.8});
  for (let i = 0; i < Math.round(.8 * hz); i++) assert.equal(tick(),undefined);
  assert.equal(pair.covers(p),true,'looking left and right');
  a.wt = a.xg = 0;
  onStreet = true;
  for (let i = 0; i < 6 * hz; i++) {
    assert.equal(pair.pace(a,1.65,1.4),1.65,'nobody slows a citizen on the road');
    assert.equal(tick(dx),undefined);
    assert.equal(pair.covers(p),true);
  }
  onStreet = a._crossWalk = false;
  const events = [];
  for (let i = 0; i < 3 * hz; i++) if (tick(dx)) events.push(i);
  assert.equal(events.length,1);
  assert.ok(events[0] > 1.7 * hz && events[0] < 2 * hz,'only steps on the pavement count');
}
for (const flag of [{ab:1}, {kdT:1}, {y:7}, {re:{hot:true}}, {talkT:1}, {far:true}, {turn:true}, {rush:true}]) {
  const {a,p,pair,walk} = street();
  walk(1);
  Object.assign(a,{_crossWalk:true,xg:1,_red:1},flag);
  a._walk.x = a.x; a._walk.z = a.z;
  if (flag.far) p.z = 1.7;
  const stride = flag.turn ? .025 : 0, step = flag.rush ? .1 : -stride;
  p.x += step; a.x += stride;
  assert.equal(pair.step(a,p,step,0,1+1/60,1/60),undefined);
  pair.place(p);
  assert.equal(pair.cover,0);
  assert.equal(pair.covers(p),false);
  assert.equal(a.sharedCanopy,null);
}

for (const flag of [{xg:1}, {_crossWalk:true}, {kdT:2}, {sit:1}, {y:7}, {ab:1}, {hl:1},
  {talkT:1}, {grT:1}, {bkT:0}, {_escort:true}, {npc:{uuid:'child',age:12}}]) {
  const {a,pair,walk} = street();
  Object.assign(a,flag);
  assert.deepEqual(walk(4), []);
  assert.equal(pair.cover,0);
}
for (const speed of [-1.4,0,5,100]) assert.deepEqual(street().walk(4,speed), []);
assert.deepEqual(street(30,()=>false).walk(4), []);
{
  const {p,walk,pair} = street();
  p.z = 0; p.x = -1;
  assert.ok(!walk(4).includes('together'));
  assert.equal(pair.cover,0);
}
// A partial walk is local to one pair. Changing body, rain ending, a new
// person or even a newly streamed instance of the same citizen starts over.
for (const change of ['reset','other','reload','pause']) {
  const {a,pair,p,walk} = street();
  walk(2);
  if (change==='reset') pair.reset();
  if (change==='pause') walk(.4,0);
  const b = change==='other' ? {...a,npc:{uuid:'rain-b',age:29}} : change==='reload' ? {...a} : a;
  p.x = b.x;
  assert.ok(!walk(1.5,1.4,b).includes('together'));
}
{
  const {a,pair,walk} = street();
  walk(1);
  Object.assign(a,{gm:3, rainHeard:3, rainUntil:3, courtesyUntil:3, gw:90, gl:'rain'});
  const other = {gm:5, rainUntil:2, gl:'newer greeting'};
  pair.changeBody([a,other]);
  assert.equal(a.sharedCanopy,null);
  assert.equal(a.gl,'');
  assert.equal(a.gw,0);
  assert.equal(a.rainHeard,0);
  assert.equal(other.gl,'newer greeting');
  assert.deepEqual(walk(2.2),['invite']);
}

// Same walking speeds on both visits. Only a previous companion waits for us.
for (const hz of [15,30,60,120]) {
  let known = false, lookups = 0;
  const remembers = id => { lookups++; return known && id === 'rain-a'; };
  const first = street(hz,undefined,remembers);
  first.p.x = -.9;
  assert.deepEqual(first.walk(5),['invite']);
  const side = street(hz,undefined,remembers);
  known = side.walk(4).includes('together');
  const again = street(hz,undefined,remembers);
  again.p.x = -.9;
  lookups = 0;
  assert.deepEqual(again.walk(4),['invite','together']);
  assert.equal(lookups,1);
  const passer = {};
  assert.equal(again.pair.partner(passer,[passer,again.a]),again.a);
  assert.equal(again.pair.partner(passer,[passer]),passer);
}
{
  const {walk,pair} = street(30,x => x < 2);
  assert.deepEqual(walk(4),['invite']);
  assert.equal(pair.cover,0);
}

// At a reunion the player can choose to wait. The pause earns no distance.
for (const hz of [15,30,60,120]) {
  for (const pause of [false,true]) {
    const {a,p,pair,walk} = street(hz,undefined,() => true);
    p.x = .9;
    a.gm = a.rainUntil = 3;
    assert.deepEqual(walk(.4,1.65),['wait']);
    if (!pause) {
      assert.deepEqual(walk(4,1.65),[]);
      assert.equal(pair.cover,0);
      continue;
    }
    assert.deepEqual(walk(.4,0),[]);
    assert.equal(pair.cover,0);
    assert.deepEqual(walk(2,1.65),[]);
    assert.deepEqual(walk(.6,1.65),['together']);
    assert.equal(pair.waited,true);
    pair.reset();
    assert.equal(pair.waited,false);
  }
}
// A place is a short stretch of pavement. The same memory on another
// street still gives a greeting but never invites an invisible umbrella.
{
  const now = 100000000;
  const record = ['rain',now-1000,.85,35.1565,129.059,['p','umbrella']];
  const memory = recentRain(JSON.parse(JSON.stringify([record,['chat',now,.8,null,null,['p']]])),now);
  const x = lon => (lon-129)*90000, z = lat => (36-lat)*111000;
  const greet = (d,rain=false,clear=true,m=memory) =>
    rainGreetingBit(m,rain,clear,{x:x(record[4])+d,z:z(record[3])},x,z);
  assert.equal(greet(30),4);
  assert.equal(greet(31),2);
  assert.equal(greet(1,true,false),1);
  assert.equal(greet(1,false,false),2);
  assert.equal(greet(1,false,true,[0,0,0,null,null]),2);
  assert.equal(recentRain([record],record[1]+864e5),undefined);
  assert.equal(recentRain([record],record[1]-1),undefined);
  assert.equal(recentRain([],now),undefined);
}
for (const hz of [15,30,60,120]) {
  const {a,p,pair,walk} = street(hz,undefined,()=>true,true);
  assert.deepEqual(walk(.5,1.65),[]); // no visible offer
  a.strollUntil = 6;
  p.z = 1.8;
  assert.deepEqual(walk(1,1.65),[]); // ignore it
  p.z = .9;
  assert.deepEqual(walk(2),[]);
  assert.equal(pair.pace(a,1.65,1.4),1.4);
  assert.deepEqual(walk(3),['stroll']);
  assert.ok(!a.sharedCanopy);
  assert.equal(a.strollUntil,0);
  pair.reset();
  assert.deepEqual(walk(4),[]);
  a.strollUntil = 30;
  pair.changeBody([a]);
  assert.equal(a.strollUntil,0);
}
// Reproduce the 390 px Hongdae approach, projected onto the friend's
// route. Holding the stick straight put the two paths 15.4 degrees apart.
// Losing speed at every sidestep used to make 60 and 120 Hz fail first.
for (const hz of [15,30,60,120]) {
  const {a,p,pair}=street(hz,()=>true,()=>true,true);
  Object.assign(a,{yaw:-1.04,vi:1,_tx:0,_tz:7.26,rainBit:MEET_STREET});
  p.x=-.501; p.z=-Math.sqrt(2.57**2-p.x**2);
  const dt=1/hz, dx=Math.sin(.2694)*1.4*dt, dz=Math.cos(.2694)*1.4*dt;
  const flow=pedestrianFlow(()=>true);
  for(let i=0;i<hz/2;i++) pair.readOffer(a,i*dt,dt);
  let done;
  for(let i=0;i<hz*6 && !done;i++) {
    flow.frame([a],dt);
    p.x+=dx; p.z+=dz;
    if(!a.afterMeet && Math.hypot(a.x-p.x,a.z-p.z)<1.44)
      a.afterMeet={leg:a.vi,fx:0,fz:1,room:offerRoom(a,p,dx,dz,{kindAt:()=>2})};
    const t=.6+i*dt, d=Math.hypot(a.x,a._tz-a.z), fx=-a.x/d, fz=(a._tz-a.z)/d;
    if(!a.afterMeet) a.yaw*=1-4*dt;
    else {
      const speed=pair.match(a,1.34,p,dx,dz,fx,fz,t,dt);
      const w=flow.steer(a,fx,fz,speed,dt,pair.shoulder);
      const step=speed*dt*w.scale*turnStride(a,w.fx,w.fz,dt);
      a.x+=step*w.fx; a.z+=step*w.fz;
    }
    done=pair.step(a,p,dx,dz,t,dt);
    assert.ok(Math.abs(a.x)<1.1 && Math.hypot(a.x-p.x,a.z-p.z)>.62);
  }
  assert.equal(done,'stroll',hz+' Hz');
}
// Repeat the Hongdae handoff with a third citizen waiting alongside.
// The lane is 1.48 m wide here. Neither shoulder may enter the bump radius.
for (const hz of [15,30,60,120]) for (const sign of [-1,1]) {
  const {a,p,pair}=street(hz,()=>true,()=>true,true);
  const bystander={x:-1.16*sign,y:a.y,z:1.95};
  Object.assign(a,{yaw:.98*sign,vi:1,_tx:0,_tz:9.964,rainBit:MEET_STREET});
  p.x=.5651*sign; p.z=-2.4923;
  const dt=1/hz, dx=Math.sin(-.05488)*sign*1.4*dt, dz=Math.cos(.05488)*1.4*dt;
  const flow=pedestrianFlow(()=>true);
  for (let i=0;i<hz/2;i++) pair.readOffer(a,i*dt,dt);
  let action;
  for (let i=0;i<6*hz && !action;i++) {
    flow.frame([a,bystander],dt);
    p.x+=dx; p.z+=dz;
    const gap=Math.hypot(a.x-p.x,a.z-p.z);
    assert.ok(gap>.62,'do not step into the player');
    if (!a.afterMeet && gap<1.44)
      a.afterMeet={leg:a.vi,fx:0,fz:1,room:offerRoom(a,p,dx,dz,{kindAt:()=>2})};
    const t=.6+i*dt, d=Math.hypot(a.x,a._tz-a.z), fx=-a.x/d, fz=(a._tz-a.z)/d;
    if (!a.afterMeet) a.yaw*=1-4*dt;
    else {
      const speed=pair.match(a,1.34,p,dx,dz,fx,fz,t,dt);
      const w=flow.steer(a,fx,fz,speed,dt,pair.shoulder,p,dx,dz);
      const step=speed*dt*w.scale*turnStride(a,w.fx,w.fz,dt);
      a.x+=step*w.fx; a.z+=step*w.fz;
    }
    assert.ok(Math.hypot(a.x-bystander.x,a.z-bystander.z)>.62,'leave the bystander room');
    action=pair.step(a,p,dx,dz,t,dt);
  }
  assert.equal(action,'stroll',hz+' Hz');
}

// A shared walk has no NPC leader. The invitation and the walk can
// straddle a roster change, and neither is a solo phone break.
{
  const a={afterMeet:{offered:true}};
  assert.equal(canPauseAlone(a,null,2),false);
  delete a.afterMeet;
  a.strollUntil=4;
  assert.equal(canPauseAlone(a,null,3),false);
  assert.equal(canPauseAlone(a,a,5),false);
  assert.equal(canPauseAlone(a,null,5),true);
  for (const key of ['cmp','sit','st','strl','wt','xg','_crossWalk','ab','kdT'])
    assert.equal(canPauseAlone({...a,[key]:1},null,5),false,key);
}

// The same park waypoint can start a six-second phone break on a solo walk.
// It must not interrupt a just-accepted walk before the shared four metres.
{
  const park = JSON.parse(readFileSync(new URL('../public/data/npc/templates.json', import.meta.url))).ib.park_leisure;
  const paved = () => true;
  for (const together of [false, true]) {
    const {a,p,pair,walk} = street(30,paved,undefined,true);
    if (together) {
      a.afterMeet = {offered:true};
      a.rainBit = MEET_STREET;
      for (let i=-13; i<=0; i++) pair.readOffer(a,i/30,1/30);
    }
    assert.deepEqual(walk(1,1.65),[]);
    assert.ok(canJoinWalk(a,p,1,paved));
    const draws = [.01,.5];
    pauseAtWaypoint(a,pair.actor,1,park,.6,()=>draws.shift());
    assert.equal(canJoinWalk(a,p,1,paved),together);
    if (together) {
      assert.equal(draws.length,2);
      assert.deepEqual(walk(2,1.65),['stroll']);
    } else {
      assert.equal(a.wt,6);
      assert.equal(a.ph,true);
    }
  }
}

// A moving neighbour on the player's side suggests a turn too small to
// steer. Keep making room in that direction, only if the pavement is clear.
for (const hz of [15,30,60,120]) for (const sign of [-1,1]) {
  const dt=1/hz;
  const step=(side,open)=>{
    const flow=pedestrianFlow(()=>open);
    const a={x:0,z:0,_pairNow:true,afterMeet:{room:sign}};
    const other={x:side*(1.28+.38*dt),z:.06-.93*dt};
    flow.frame([a],dt,null,0,0,[other]);
    other.x=side*1.28; other.z=.06;
    flow.frame([a],dt,null,0,0,[other]);
    return flow.steer(a,0,1,1.04,dt,sign*1.8);
  };
  const clear=step(sign,true);
  assert.ok(clear.fx*sign<-.8 && clear.fz>0);
  assert.equal(Math.abs(step(sign,false).fx),0,'blocked shoulder');
  assert.equal(Math.abs(step(-sign,true).fx),0,'avoid a walker on the other side');
}

// A visible reminder leaves the original invitation open if interrupted.
// A completed walk stays spent across reloads, including legacy saves.
{
  const t = 1e9, x = lon => lon * 90000, z = lat => -lat * 111000;
  const rain = ['umbrella',t-60000,.85,35,129,['p','umbrella']];
  const walk = ['walk',t,.8,35,129,['p','stroll']];
  const record = {m:[rain]};
  const bit = (d,when=t+1,r=false,c=true) => walkGreeting(
    JSON.parse(JSON.stringify(record)),when,r,c,{x:x(129)+d,z:z(35)},x,z);
  assert.equal(bit(200),2);
  record.m.push(walk);
  assert.equal(bit(149),0);
  assert.equal(bit(150),OTHER_STREET);
  assert.equal(bit(200,t+1,true,false),1);
  assert.equal(bit(200,t+1,false,false),2);
  assert.equal(bit(200,t+864e5),OTHER_STREET);
  assert.equal(bit(200,t+7*864e5),0);
  assert.equal(bit(200,t-10),2);
  record.walkOffer=t+1;
  assert.equal(bit(200,t+2),0,'no immediate repeat on reload');
  assert.equal(bit(200,t+36e5),0);
  assert.equal(bit(200,t+36e5+1),OTHER_STREET,'a missed crossing can be retried');
  assert.equal(bit(200,t+864e5),OTHER_STREET);
  delete record.walkOffer;
  record.strollSeen=t+1;
  assert.equal(bit(200,t+2),0);
  // Reading the invitation alone leaves no next-day greeting. Finishing
  // the walk leaves one, on the second street only, even after a reload.
  const nextDay = t + 864e5;
  assert.equal(bit(270,nextDay),0);
  const shared = ['together',t+5,.8,35,129.003,['p','sharedStreet']];
  record.m.push(shared);
  assert.equal(bit(270,t+36e5),0);
  assert.equal(bit(270,t+36e5+5),SHARED_STREET);
  assert.equal(bit(241,nextDay),SHARED_STREET);
  assert.equal(bit(301,nextDay),0);
  assert.equal(bit(0,nextDay),0);
  assert.equal(bit(270,nextDay,true,false),0);
  assert.equal(bit(270,nextDay,false,false),0);
  assert.equal(bit(270,t+7*864e5+5),0);
  record.m = [shared];
  assert.ok(isWalkOffer(bit(270,nextDay)));
  record.walkOffer=nextDay;
  assert.equal(bit(270,nextDay+1),0);
  assert.equal(bit(270,nextDay+864e5),SHARED_STREET,'a second street is only spent by walking');
  delete record.walkOffer;
  record.sharedSeen = nextDay;
  assert.equal(bit(270,nextDay+1),0);
  record.m.push([...rain.slice(0,1),t+2,...rain.slice(2)]);
  assert.equal(bit(10,t+3),4);
}
{
  const {a,p} = street();
  assert.ok(canJoinWalk(a,p,1,()=>true));
  assert.ok(isWalkOffer(MEET_STREET));
  const col={kindAt:()=>2};
  a._tx=8; a._tz=0;
  p.x=-1.3; p.z=-.05;
  const side = offerRoom(a,p,.05,0,col);
  assert.equal(side,1,'leave room on the other side of the approaching player');
  assert.equal(offerRoom(a,p,0,.05,col),0);
  assert.equal(offerRoom(a,p,-.05,0,col),0);
  assert.equal(offerRoom(a,p,.05,.045,col),0,'already walking around the friend');
  assert.equal(offerRoom({...a,xg:1},p,.05,0,col),0);
  assert.equal(offerRoom({...a,_tx:3},p,.05,0,col),0,'too little room before a turn');
  assert.equal(offerRoom(a,p,.05,0,{kindAt:(x,z)=>Math.abs(z)>1.3?1:2}),0);
  assert.equal(offerRoom(a,p,.05,0,{...col,hits:({z})=>z>0}),-1);
  assert.equal(offerRoom(a,p,.05,0,{...col,inTrafficLane:x=>x>2}),0);
  const pair=rainWalk(()=>true,()=>true,true);
  Object.assign(a,{afterMeet:{id:a.npc.uuid},rainBit:MEET_STREET});
  for(let i=0;i<16;i++)pair.readOffer(a,i/30,1/30);
  assert.equal(pair.pending,a);
  pair.changeBody([a]);
  assert.ok(!a.afterMeet && !a.strollUntil && !pair.pending,'the new body did not accept this invitation');
  assert.ok(!canJoinWalk(a,p,1,()=>false));
  for (const key of ['_crossWalk','sit','st','wt','cmp','hl','talkT','grT','wv','kdT'])
    assert.ok(!canJoinWalk({...a,[key]:1},p,1,()=>true));
}
for (const bit of [OTHER_STREET,SHARED_STREET,FRIEND_STREET]) for (const hz of [15,30,60,120]) {
  const {a,p,pair,walk} = street(hz,undefined,()=>true,true);
  p.x = .9;
  a.rainBit = bit;
  const passer = {x:p.x, z:p.z+.77}, people = [passer,a];
  const dt = 1/hz;
  let now = -1;
  for (let i = 0; i < Math.floor(.3*hz); i++)
    assert.equal(pair.readOffer(a,now+=dt,dt),false);
  assert.equal(pair.partner(passer,people,now),null);
  assert.ok(!a.rainHeard);
  now += .1;
  let reads = 0;
  for (let i = 0; i < Math.ceil(.6*hz); i++) {
    if (pair.readOffer(a,now+=dt,dt)) reads++;
    if (i < .35*hz) assert.ok(!a.rainHeard);
  }
  assert.equal(reads,1);
  assert.equal(pair.partner(passer,people,now),a);
  assert.deepEqual(walk(4,1.65),['stroll']);
  assert.ok(Math.abs(p.x-a.x)<.72 && !a.sharedCanopy);
  assert.deepEqual(walk(3,1.65),[]);
  pair.reset();
  assert.deepEqual(walk(4,1.65),[]);
}
// A friend who asked for quiet company answers with a nod. Both that and
// a spoken reply count once, only after real steps on the same invitation.
for (const last of ['askQuiet','askCheer','cancel']) {
  const {a,pair,walk} = street(30,undefined,()=>true,true);
  const bond = {friends:true,last:last === 'cancel' ? 'askCheer' : last,revision:3};
  Object.assign(a,{rainBit:FRIEND_STREET,bondRevision:3,bondRead:true});
  const signals = [], finish = () => finishFriendWalk(bond,a,4,(...args) => signals.push(args));
  for (let i=1;i<=16;i++) pair.readOffer(a,i/30,1/30);
  assert.deepEqual(walk(2,1.65),[]);
  assert.deepEqual(signals,[]);
  if (last === 'cancel') bond.revision++;
  assert.deepEqual(walk(2,1.65),['stroll']);
  const answer = finish();
  if (last === 'cancel') {
    assert.equal(answer,undefined);
    assert.ok(!bond.walked);
    assert.deepEqual(signals,[]);
  } else {
    assert.equal(typeof answer,'string');
    assert.equal(answer === '',last === 'askQuiet');
    assert.ok(bond.walked);
    assert.equal(finish(),undefined);
    assert.deepEqual(signals,[[]],'one completion without personal details');
  }
}
for (const reason of ['despawn','switch','timeout']) {
  const {a,pair} = street(30,undefined,()=>true,true);
  a.rainBit = 4;
  for (let i=1;i<=16;i++) pair.readOffer(a,i/30,1/30);
  assert.equal(pair.partner(null,[a],1),a);
  if (reason === 'switch') pair.changeBody([a]);
  assert.equal(pair.partner(null,reason === 'despawn' ? [] : [a],reason === 'timeout' ? 7 : 1),null);
}
console.log('[PASS] Shared umbrella and dry return walk, 15/30/60/120 Hz');
