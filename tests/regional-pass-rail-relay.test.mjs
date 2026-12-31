import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {circuit} from '../public/journey/regional-pass/circuit.js';
import {RAIL_DATA} from '../public/journey/rail-data.js';
import {connect} from '../public/journey/regional-pass/index.js';
import {createPass} from '../public/journey/regional-pass/progress.js';
import {createPlanner} from '../public/journey/regional-pass/browse.js';
import {extend} from '../public/journey/regional-pass/catalog.js';
import {railRelays, relayPrefix} from '../public/journey/regional-pass/rail-relay.js';
import {decodeTransit} from '../public/journey/regional-pass/transit-extra.js';

const url = new URL('../public/data/regional-pass/transit-bus.json',import.meta.url);
const snapshot = JSON.parse(readFileSync(url));
const buses = decodeTransit(snapshot);
const routes = railRelays(buses);
const toXZ = (lat,lon) => [(lon-126.978)*88237.38,(37.5665-lat)*110950];
const point = stop => toXZ(stop[2],stop[3]);
function session(saved = {}, en = false) {
  const map = { dest:null }, messages = [];
  let writes = 0;
  return {
    saved, map:()=>map, save(){writes++;}, toXZ, english:()=>en,
    toast:text=>messages.push(text), messages, get writes(){return writes;}
  };
}
function mockPack(t) {
  return t.mock.method(globalThis,'fetch',async (target,{signal})=>{
    assert.equal(target.href,url.href);
    signal?.throwIfAborted();
    return {ok:true,json:async()=>structuredClone(snapshot)};
  });
}

test('each journey connects real station pairs and complete forward bus sequences',()=>{
  assert.equal(routes.length,56);
  assert.equal(new Set(routes.map(r=>r.id)).size,56);
  assert.equal(routes.filter(r=>r.awards.size===2).length,5);
  for (const r of routes) {
    const line = RAIL_DATA.lines.find(l=>l[0]===r.line);
    for (const [name,,lat,lon] of [r.via || r.from,r.to]) {
      const id = RAIL_DATA.stations.findIndex(s=>s[0]===name);
      assert.ok(line[2].includes(id),name);
      assert.deepEqual(RAIL_DATA.stations[id],[name,lat,lon]);
    }
    for (const [end,id] of r.awards) {
      const original = buses.find(b=>b.id===id);
      const points = list => list.map(s=>s.slice(2));
      assert.deepEqual(points(r.stops.slice(end+1-original.stops.length,end+1)),points(original.stops));
    }
    for (const [ko,en] of r.stops) {
      assert.doesNotMatch(ko+en,/undefined|NaN|[<>]/);
      assert.ok(ko.length<90 && en.length<90);
    }
    assert.ok(r.stops.some(s=>s[0].includes('승차')));
    assert.ok(r.stops.some(s=>s[1].includes('Board bus')));
  }
});

test('new departures preserve station transfers and allow only one check-in per position',()=>{
  const extra = routes.filter(r=>r.id.startsWith(relayPrefix+'from-'));
  assert.equal(new Set(extra.map(r=>r.from[0])).size,18);
  assert.equal(new Set(extra.map(r=>r.line)).size,7);
  for (const route of extra) {
    const [[last,busId]] = route.awards;
    const bus = buses.find(b=>b.id===busId);
    const board = last+1-bus.stops.length;
    const [tx,tz] = point(route.to);
    const [bx,bz] = point(route.stops[board]);
    const gap = Math.hypot(tx-bx,tz-bz);
    assert.ok(gap<=3000,route.id);
    assert.equal(board,gap>240?2:1);
    if (board===2) assert.deepEqual(point(route.stops[1]),[tx,tz]);
    const ctx = session(), pass = createPass(ctx);
    assert.ok(pass.start('bus',route));
    for (const stop of route.stops) {
      const pos = point(stop);
      assert.ok(pass.step(...pos));
      assert.equal(pass.step(...pos),false,route.id);
    }
    assert.deepEqual(ctx.saved.passStamps,[busId,route.id]);
  }
});

test('expanded catalogue is searchable, original journeys and their saves are unchanged',async t=>{
  const fetch = mockPack(t);
  const all = await extend('bus');
  assert.deepEqual(all.slice(0,buses.length),buses);
  assert.equal(fetch.mock.callCount(),1);
  const planner = createPlanner(all,{favorites:new Set(),done:new Set(),toXZ});
  assert.equal(planner.select({query:'철도 연계'}).count,56);
  assert.equal(planner.select({query:'rail relay'}).count,56);
  assert.equal(planner.select({query:'철도 연계 강릉'}).items[0].route.id,relayPrefix+'highlands');
  for (const route of routes) assert.deepEqual(await extend('bus',undefined,route.id),[route]);
  assert.deepEqual(await extend('bus',undefined,buses[0].id),[buses[0]]);
  assert.deepEqual(await extend('bus',undefined,relayPrefix+'retired'),[]);
  assert.deepEqual(railRelays([]),[]);
});

test('walk every course, restore between all legs and receive only earned stamps',async t=>{
  mockPack(t);
  for (const r of routes) {
    let ctx = session();
    const previous = {label:'manual'};
    ctx.map().dest = previous;
    let pass = createPass(ctx);
    pass.start('bus',r);
    const expected = [];
    for (let i=0;i<r.stops.length;i++) {
      const stop = r.stops[i];
      assert.equal(pass.active.index,i);
      assert.equal(ctx.map().dest.label,stop[i%2]);
      const [x,z] = point(stop);
      const before = ctx.writes;
      assert.equal(pass.step(x+121,z),false);
      assert.equal(ctx.writes,before);
      assert.equal(pass.step(x,z),true);
      assert.equal(ctx.writes,before+1);
      if (r.awards.has(i)) expected.push(r.awards.get(i));
      if (i===r.stops.length-1) {
        expected.push(r.id);
        assert.equal(pass.active,null);
        assert.equal(ctx.saved.passTrip,undefined);
        assert.match(ctx.messages.at(-1),/Completed|완주/);
      } else {
        assert.deepEqual(ctx.saved.passTrip,{category:'bus',id:r.id,index:i+1});
        if (pass.dispose) pass.dispose();
        else pass.stop({dispose:true});
        ctx = session(structuredClone(ctx.saved),Boolean((i+1)%2));
        pass = await connect(ctx);
        assert.equal(ctx.writes,0);
      }
      assert.deepEqual(ctx.saved.passStamps??[],expected);
    }
    const replay = createPass(ctx);
    replay.start('bus',r);
    for (const stop of r.stops) replay.step(...point(stop));
    assert.deepEqual(ctx.saved.passStamps,expected);
  }
});

test('a cancelled crossing keeps the first leg, releases its pin and respects stamp capacity',()=>{
  const r = routes.find(item=>item.awards.size===2);
  const ctx = session({passStamps:Array.from({length:500},(_,i)=>'old-'+i)});
  const pass = createPass(ctx);
  const previous = {label:'other destination'};
  ctx.map().dest = previous;
  pass.start('bus',r);
  const [[i,id]] = r.awards;
  for (const stop of r.stops.slice(0,i+1)) pass.step(...point(stop));
  pass.stop();
  assert.equal(ctx.map().dest,previous);
  assert.equal(ctx.saved.passStamps.length,500);
  assert.equal(ctx.saved.passStamps.at(-1),id);
  assert.ok(!pass.done.has('old-0') && !pass.done.has(r.id));
  assert.equal(ctx.saved.passTrip,undefined);
});

test('interrupted catalogue read leaves a resumable trip and no late pin',async t=>{
  const trip = {category:'bus',id:routes[0].id,index:1};
  const ctx = session({passTrip:trip});
  const controller = new AbortController();
  let ready;
  const entered = new Promise(resolve=>{ready=resolve;});
  let release;
  t.mock.method(globalThis,'fetch',()=>new Promise(resolve=>{release=resolve;ready();}));
  const opening = connect({...ctx,signal:controller.signal});
  await entered;
  controller.abort();
  release({ok:true,json:async()=>structuredClone(snapshot)});
  const pass = await opening;
  assert.equal(pass.active,null);
  assert.equal(ctx.map().dest,null);
  assert.equal(ctx.saved.passTrip,trip);
  assert.equal(ctx.writes,0);
});

test('launch the Yangsan to Jinju crossing from the phone, board twice, and finish on the map',async t=>{
  const reads = mockPack(t);
  const original = globalThis.document;
  const originalWindow = globalThis.window;
  globalThis.window = {};
  t.after(()=>{ if (originalWindow) globalThis.window = originalWindow; else delete globalThis.window; });
  class Element extends EventTarget {
    children = [];
    style = {};
    dataset = {};
    constructor(tag) { super(); this.tag = tag; }
    setAttribute() {}
    append(node) { node.parent = this; this.children.push(node); }
    replaceChildren() { this.children = []; }
    cloneNode() { return new Element(this.tag); }
    showModal() { this.open = true; }
    close() { this.open = false; this.dispatchEvent(new Event('close')); }
    remove() { this.parent.children = this.parent.children.filter(child=>child!==this); }
    find(matches) {
      if (matches(this)) return this;
      for (const child of this.children) {
        const result = child.find(matches);
        if (result) return result;
      }
    }
    contains(other) { return !!this.find(node=>node===other); }
  }
  const body = new Element('body');
  globalThis.document = {body,createElement:tag=>new Element(tag)};
  t.after(()=>{ if (original) globalThis.document = original; else delete globalThis.document; });
  const click = title => body.find(n=>n.tag==='button' && n.textContent.startsWith(title)).onclick();
  for (const en of [false,true]) {
    const ctx = session({},en);
    const phone = await connect(ctx);
    phone.open();
    await click(en?'Bus connections':'버스와 환승');
    await click(en?'Load more areas':'더 많은 지역 보기');
    const input = body.find(n=>n.type==='search');
    input.value = en?'rail relay Banseong':'철도 연계 반성역';
    input.oninput();
    const find = ()=>body.find(node=>node.dataset.route===relayPrefix+'hills');
    for (let i=0;i<50 && !find();i++) await new Promise(resolve=>setImmediate(resolve));
    assert.ok(find());
    await find().onclick();
    await click(en?'Start on map':'지도에 표시하고 출발');
    assert.equal(phone.active.route.id,relayPrefix+'hills');
    const pins = [];
    for (let i=0;i<12;i++) {
      const {x,z,label} = ctx.map().dest;
      pins.push(label);
      assert.ok(phone.step(x,z));
    }
    assert.equal(pins.filter(label=>label.includes(en?'Board bus':'승차')).length,2);
    assert.equal(phone.active,null);
    assert.deepEqual(ctx.saved.passStamps,['transit-extra-yangsan-10','transit-extra-jinju-1',relayPrefix+'hills']);
    phone.dispose();
  }
  assert.equal(reads.mock.callCount(),2);
});

test('onward plans do not repeat a bus hidden inside a rail journey',()=>{
  const relay = routes.find(r=>r.id===relayPrefix+'nakdong');
  const [initial,final] = [...relay.awards.values()].map(id=>buses.find(b=>b.id===id));
  const other = routes.find(r=>r.id===relayPrefix+'museum');
  const options = {startId:relay.id,maxGap:300,budget:1000,count:5};
  for (const duplicate of [initial,final,other]) {
    const pair = [relay,duplicate];
    assert.deepEqual(circuit(pair,options),[relay]);
    assert.deepEqual(circuit(pair,{...options,startId:duplicate.id}),[duplicate]);
  }
  const middle = buses.find(b=>b.id==='transit-extra-yangsan-10');
  const plan = circuit([relay,middle,final],options);
  assert.deepEqual(plan,[relay,middle]);
});

test('a bus completed inside a relay leaves the saved plan at its last stop',async t=>{
  mockPack(t);
  const route = routes.find(r=>r.id===relayPrefix+'nakdong');
  const [[end,first],[,last]] = route.awards;
  const ctx = session({passPlan:{category:'bus',ids:[first,route.id,last]}});
  ctx.saved.passTrip = {category:'bus',id:route.id,index:0};
  const pass = await connect(ctx);
  for (const stop of route.stops.slice(0,end)) pass.step(...point(stop));
  assert.deepEqual(ctx.saved.passPlan.ids,[first,route.id,last]);
  pass.step(...point(route.stops[end]));
  assert.deepEqual(ctx.saved.passPlan.ids,[route.id,last]);
  pass.dispose();
  const resumed = await connect(ctx);
  for (const stop of route.stops.slice(end+1)) resumed.step(...point(stop));
  assert.equal(ctx.saved.passPlan,undefined);
  assert.deepEqual(ctx.saved.passStamps,[first,last,route.id]);
  resumed.dispose();
});

test('a mismatched bus snapshot cannot erase an active rail save',async t=>{
  const route = routes.find(r=>r.id===relayPrefix+'nakdong');
  const pack = structuredClone(snapshot);
  const calls = t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>pack}));
  for (const id of route.awards.values()) {
    const row = pack.lines.find(([area,slug])=>'transit-extra-'+area+'-'+slug===id);
    const old = row[1];
    row[1] = 'replacement';
    const trip = {category:'bus',id:route.id,index:1};
    const ctx = session({passTrip:trip});
    const offline = await connect(ctx);
    assert.equal(offline.active,null);
    assert.equal(ctx.saved.passTrip,trip);
    assert.equal(ctx.writes,0);
    assert.equal(ctx.map().dest,null);
    offline.dispose();
    row[1] = old;
    const retry = await connect(ctx);
    assert.equal(retry.active.index,1);
    assert.deepEqual(retry.active.route,route);
    retry.dispose();
  }
  assert.equal(calls.mock.callCount(),4);
});


test('both trains serve the change station and the bus begins at the arrival end',()=>{
  const changes = routes.filter(r=>r.via);
  assert.equal(changes.length,23);
  assert.equal(routes.filter(r=>!r.via).length,33);
  for (const r of changes) {
    const line = RAIL_DATA.lines.find(l=>l[0]===r.firstLine);
    assert.notEqual(r.line,r.firstLine);
    for (const [i,station] of [r.from,r.via].entries()) {
      const [name,en,lat,lon] = station;
      assert.ok(line[2].some(id=>RAIL_DATA.stations[id][0]===name));
      assert.ok(RAIL_DATA.stations.some(s=>s[0]===name && s[1]===lat && s[2]===lon));
      assert.deepEqual(r.stops[i].slice(2),[lat,lon]);
      assert.ok(r.stops[i][1].startsWith(en));
    }
    assert.ok(r.stops[0][1].endsWith(r.via[1]));
    assert.ok(r.stops[1][1].endsWith(r.to[1]));
    const ctx = session(), pass = createPass(ctx);
    pass.start('bus',r);
    assert.equal(pass.step(...point(r.from)),true);
    assert.equal(pass.step(...point(r.to)),false);
    assert.equal(pass.step(...point(r.via)),true);
    assert.equal(pass.step(...point(r.via)),false);
    assert.equal(ctx.saved.passStamps,undefined);
  }
});

test('a moved interchange keeps a known journey retryable but retired IDs still clear',async t=>{
  const route = routes.find(r=>r.id===relayPrefix+'nakdong');
  let pack = structuredClone(snapshot);
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>pack}));
  const ids = [...route.awards.values()];
  for (const [index,id] of ids.entries()) {
    pack = structuredClone(snapshot);
    const row = pack.lines.find(([area,slug])=>'transit-extra-'+area+'-'+slug===id);
    // The same line still exists, but this version no longer serves the station.
    row[4].at(index ? 0 : -1).splice(2,2,37.5,127);
    const trip = {category:'bus',id:route.id,index:2};
    const ctx = session({passTrip:trip});
    const pending = await connect(ctx);
    assert.equal(pending.active,null);
    assert.deepEqual(ctx.saved.passTrip,trip);
    assert.equal(ctx.writes,0);
    pending.dispose();
    pack = snapshot;
    const retry = await connect(ctx);
    assert.equal(retry.active.index,2);
    assert.deepEqual(retry.active.route,route);
    retry.dispose();
  }
  const retired = session({passTrip:{category:'bus',id:relayPrefix+'retired',index:1}});
  const pass = await connect(retired);
  assert.equal(pass.active,null);
  assert.equal(retired.saved.passTrip,undefined);
  pass.dispose();
});
