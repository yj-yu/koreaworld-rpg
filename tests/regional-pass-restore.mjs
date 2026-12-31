import assert from 'node:assert/strict';
import {mock} from 'node:test';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {connect} from '../public/journey/regional-pass/index.js';
import {decodeAtlas} from '../public/journey/regional-pass/atlas-index.js';
import {toWorld} from '../scripts/heritage-kr/ground.mjs';
import {sourceRoutes} from '../scripts/regional-pass/atlas-build.mjs';

// Exercise the public entry point used at boot. Tests for the individual
// decoders cannot detect an ID being sent to the wrong category loader.
const data = new URL('../public/data/regional-pass/',import.meta.url);
const read = url=>JSON.parse(readFileSync(url));
const atlas = decodeAtlas(read(new URL('atlas.json',data)));
const expected = new Map(sourceRoutes().map(route=>[route.id,route]));
const packs = new Map([
  ['tourism','heritage-tourism.json'],
  ['trails','heritage-trails.json'],
  ['bus','transit-bus.json'],
  ['ferry','port-yeosu.json'],
  ['delivery','market-circuits.json']
]);
const responses = new Map([...packs.values()].map(file=>[file,read(new URL(file,data))]));
const fetchAtStart = globalThis.fetch;
const requests = [];
let fault = null;

async function local(url) {
  assert.equal(typeof url,'object');
  const file = url.pathname.split('/').at(-1);
  requests.push(file);
  assert.ok(responses.has(file),'unexpected request '+file);
  assert.equal(fileURLToPath(url),fileURLToPath(new URL(file,data)));
  if (fault==='offline') throw new TypeError('Transport unavailable');
  if (fault==='http') return new Response(null,{status:502});
  if (fault==='partial') return new Response('{"v":');
  if (fault==='range') return Response.json(responses.get(file),{status:206});
  if (fault==='missing-row' || fault==='missing-stop') {
    const copy = structuredClone(responses.get(file));
    const rows = copy.lines ?? copy.rows;
    if (fault==='missing-row') rows.shift();
    else rows[0].at(-1).pop();
    return Response.json(copy);
  }
  return {ok:true,json:async()=>responses.get(file)};
}

function game(record,manual=false) {
  const writes = [];
  const toasts = [];
  const marker = manual?{label:'unrelated destination'}:null;
  const map = {dest:marker};
  const saved = {
    passTrip:record,
    passFavorites:[record.id],
    passStamps:['unrelated-stamp'],
    visits:{keep:3}
  };
  const ctx = {
    map:()=>map,saved,toXZ:toWorld,english:()=>true,
    save:()=>writes.push(structuredClone(saved)),
    toast:text=>toasts.push(text)
  };
  return {ctx,map,marker,saved,writes,toasts};
}

function extended(id) {
  return /^(?:heritage-|cargo-extra-|transit-extra-|port-extra-)/.test(id);
}

async function play(ref) {
  const {id,category} = ref;
  const route = expected.get(id);
  assert.ok(route);
  const index = Math.floor(route.stops.length/2);
  const record = {category,id,index};
  const fixture = game(record,true);
  const {ctx,map,marker,saved,writes,toasts} = fixture;
  const pass = await connect(ctx);
  assert.ok(pass.active,id);
  assert.equal(pass.active.category,category);
  assert.equal(pass.active.route.id,id);
  assert.equal(pass.active.index,index);
  assert.equal(map.dest,marker);
  assert.equal(writes.length,0);
  assert.equal(toasts.length,0);
  for (let step=index;step<route.stops.length;step++) {
    const stop = route.stops[step];
    const [x,z] = toWorld(stop[2],stop[3]);
    assert.deepEqual(pass.active.stop,stop);
    assert.equal(pass.step(x+121,z),false);
    assert.equal(pass.step(x,z),true);
    assert.equal(map.dest,marker);
    assert.equal(writes.length,step-index+1);
    if (step<route.stops.length-1) {
      assert.deepEqual(writes.at(-1).passTrip,{category,id,index:step+1});
    }
  }
  assert.equal(pass.active,null);
  assert.equal(saved.passTrip,undefined);
  assert.deepEqual(saved.visits,{keep:3});
  assert.deepEqual(saved.passFavorites,[id]);
  assert.deepEqual(saved.passStamps,['unrelated-stamp',id]);
  assert.equal(toasts.length,route.stops.length-index);
  assert.equal(pass.step(0,0),false);
}

async function retry(ref) {
  const {id,category} = ref;
  const record = {id,category,index:0};
  const {ctx,map,saved,writes} = game(record);
  for (const kind of ['offline','http','partial']) {
    fault = kind;
    const blocked = await connect(ctx);
    assert.equal(blocked.active,null);
    assert.deepEqual(saved.passTrip,record);
    assert.equal(map.dest,null);
    assert.equal(writes.length,0);
  }
  fault = null;
  const live = await connect(ctx);
  assert.equal(live.active.route.id,id);
  assert.equal(map.dest.label,expected.get(id).stops[0][1]);
  live.stop();
  assert.equal(map.dest,null);
  assert.equal(saved.passTrip,undefined);
  assert.equal(writes.length,1);
}

async function incompletePack(category,id) {
  const index = expected.get(id).stops.length-1;
  const record = {category,id,index};
  const {ctx,saved,writes,map} = game(record);
  for (fault of ['missing-row','missing-stop','range']) {
    const blocked = await connect(ctx);
    assert.deepEqual(saved.passTrip,record,id+' '+fault);
    assert.equal(blocked.active,null);
    assert.equal(map.dest,null);
    assert.equal(writes.length,0);
  }
  fault = null;
  const live = await connect(ctx);
  assert.deepEqual(live.active.stop,expected.get(id).stops[index]);
  assert.equal(writes.length,0);
}

// Reproduce a server which accepts a request but never sends headers,
// and one which leaves a successful response body unfinished. The fake
// transport also delivers the old response after a fresh save is active.
async function stalled(record,file,headers,cancelSession=false) {
  const {ctx,map,saved,writes,marker,toasts} = game(record,true);
  const parent = new AbortController();
  ctx.signal = parent.signal;
  const entered = Promise.withResolvers(), late = Promise.withResolvers();
  const response = {ok:true,json:async()=>responses.get(file)};
  let child;
  globalThis.fetch = async(url,{signal})=>{
    assert.equal(url.pathname.split('/').at(-1),file);
    child = signal;
    if (headers) {
      entered.resolve();
      return late.promise;
    }
    return {ok:true,json:()=>{
      entered.resolve();
      return late.promise;
    }};
  };
  mock.timers.enable({apis:['setTimeout']});
  try {
    let pass;
    const connecting = connect(ctx).then(value=>{ pass=value; });
    await entered.promise;
    mock.timers.tick(14999);
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(pass,undefined);
    if (cancelSession) parent.abort();
    else mock.timers.tick(1);
    await new Promise(resolve=>setImmediate(resolve));
    assert.ok(pass,'stalled '+file+' must release the pass');
    await connecting;
    assert.equal(child.aborted,true);
    assert.equal(parent.signal.aborted,cancelSession);
    assert.equal(pass.active,null);
    assert.equal(saved.passTrip,record);
    assert.equal(map.dest,marker);
    assert.equal(writes.length,0);

    if (cancelSession) ctx.signal = new AbortController().signal;
    globalThis.fetch = async()=>response;
    const retry = await connect(ctx);
    assert.equal(retry.active.route.id,record.id);
    assert.equal(retry.active.index,record.index);
    const fresh = saved.passTrip;
    late.resolve(headers ? response : responses.get(file));
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(pass.active,null);
    assert.equal(saved.passTrip,fresh);
    assert.equal(map.dest,marker);
    assert.deepEqual(toasts,[]);
    assert.equal(writes.length,0);
    retry.dispose();
    pass.dispose();
  } finally {
    mock.timers.reset();
    globalThis.fetch = local;
    parent.abort();
  }
}

try {
  globalThis.fetch = local;
  const [area,slug] = responses.get(packs.get('bus')).lines[0];
  const bus = {category:'bus',id:'transit-extra-'+area+'-'+slug,index:1};
  await stalled(bus,packs.get('bus'),true);
  await stalled(bus,packs.get('bus'),false,true);
  const ferry = {category:'ferry',id:'port-extra-'+responses.get(packs.get('ferry')).rows[0][0],index:1};
  await stalled(ferry,packs.get('ferry'),false);
  const gangwon = read(new URL('../public/journey/regional-pass/outings/gw.json',import.meta.url));
  responses.set('gw.json',gangwon);
  await stalled({category:'outings',id:gangwon[0][0],index:1},'gw.json',false);
  await incompletePack('bus','transit-extra-'+area+'-'+slug);
  await incompletePack('ferry','port-extra-'+responses.get(packs.get('ferry')).rows[0][0]);
  for (const category of ['tourism','trails']) {
    const [slug] = responses.get(packs.get(category)).rows[0];
    await incompletePack(category,'heritage-'+category+'-'+slug);
  }
  const tested = new Set();
  let count = 0;
  for (const area of atlas) {
    for (const ref of area.routes) {
      requests.length = 0;
      await play(ref);
      if (!extended(ref.id)) assert.deepEqual(requests,[]);
      else {
        // The market loader has a Node-only file reader. The browser
        // integration checks its HTTP failures through a routed response.
        if (ref.category==='delivery' && process.getBuiltinModule) {
          assert.deepEqual(requests,[]);
        } else {
          assert.deepEqual(requests,[packs.get(ref.category)]);
          if (!tested.has(ref.category)) {
            await retry(ref);
            tested.add(ref.category);
          }
        }
      }
      count++;
    }
  }
  assert.equal(count,expected.size);
  assert.ok(tested.size>=4);
  for (const category of packs.keys()) {
    const {ctx,saved} = game({category,id:'removed',index:0});
    const none = await connect(ctx);
    assert.equal(none.active,null);
    assert.equal(saved.passTrip,undefined);
  }
  console.log('Boot restoration, map ownership and completion verified for',count,'routes');
} finally {
  globalThis.fetch = fetchAtStart;
}
