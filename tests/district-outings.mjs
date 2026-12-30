import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { encode, decode } from '../public/journey/save-code.js';
import { createPass, reach } from '../public/journey/regional-pass/progress.js';
import { provinces, provinceFor, loadProvince, unpack } from '../public/journey/regional-pass/outings-data.js';

const path = '../public/journey/regional-pass/';

const sourceCodes = new Set(['khs','15012890','15012894','15013109','15013111','15013113','15013112','15017323','15021141']);
const toXZ = (lat,lon) => [(lon-126.978)*88237.38, (37.5665-lat)*110950];
const gap = (a,b) => Math.hypot((a[2]-b[2])*110950,(a[3]-b[3])*88237.38);
const category = 'outings';

function context(saved = {}, en = false, dest = null) {
  const map = {dest};
  const ctx = {
    saved, toXZ, writes:0, messages:[],
    map:() => map, english:() => en,
    save:() => { ctx.writes++; }, toast:message => ctx.messages.push(message),
  };
  return ctx;
}

function bilingual(ko,en) {
  assert.match(ko,/[가-힣]/);
  assert.match(en,/[a-z]/i);
  assert.doesNotMatch(en,/[가-힣<>]/);
  assert.doesNotMatch(ko,/[<>]/);
}

const localDistricts = new Set();
const seen = new Set(), districts = new Map(), links = new Set(), refs = new Map();
const coordinates = new Set(), packs = new Map(), provenance = new Map();
let totalBytes = 0, visits = 0;
for (const {id,ko,en} of provinces) {
  bilingual(ko,en);
  const url = new URL(path+'outings/'+id+'.json',import.meta.url);
  const bytes = readFileSync(url);
  const size = gzipSync(bytes).length;
  assert(size < 10*1024, id+' exceeds the per-province transfer budget');
  totalBytes += size;
  const rows = JSON.parse(bytes);
  packs.set(url.href, rows);
  const records = JSON.parse(readFileSync(new URL('../data/journey/outings/'+id+'.json',import.meta.url)));
  provenance.set(id,records);
  assert.deepEqual(records.map(r=>r[0]),rows.map(r=>r[0]),id+' provenance order');
}
assert.equal(packs.size,9);
assert(totalBytes < 50*1024);

// The new links reuse existing local visits and their source keys. A place
// cannot already be part of another link, including the original 113.
const paired = new Set(), pairedTowns = new Set();
for (const {id:region} of provinces) {
  const rows = packs.get(new URL(path+'outings/'+region+'.json',import.meta.url).href);
  const records = provenance.get(region);
  const local = new Set(), used = new Set();
  const key = (town,stop,source) => JSON.stringify([town,stop,source]);
  const point = stop => stop.slice(2).join(',');
  const prefix = region+'-pair-';
  rows.forEach(([id,theme,[town],stops],i) => {
    if (id.startsWith(prefix)) return;
    stops.forEach((stop,j) => {
      if (theme === 'link') used.add(point(stop));
      else local.add(key(town,stop,records[i][j+1]));
    });
  });
  rows.forEach(([id,theme,towns,stops],i) => {
    if (!id.startsWith(prefix)) return;
    assert.equal(theme,'link');
    stops.forEach((stop,j) => {
      const town = towns[Math.floor(j/2)];
      assert(local.has(key(town,stop,records[i][j+1])), id+' source mismatch '+stop[0]);
      assert(!used.has(point(stop)) && !paired.has(point(stop)), id+' repeated link stop '+stop[0]);
      paired.add(point(stop));
      pairedTowns.add(region+':'+town[0]);
    });
  });
}
assert.deepEqual([paired.size,pairedTowns.size],[156,63]);

// Validate fixed data independently of the runtime parser. A link uses two
// stops per district, with short local legs and one longer intercity leg.
function checkRoute(region,r,record) {
  assert.equal(provinceFor(r.id),region.id);
  assert(!seen.has(r.id),r.id);
  seen.add(r.id);
  assert(r.id.endsWith('-'+r.theme),r.id);
  bilingual(r.name,r.en);
  const link = r.theme==='link';
  assert.equal(r.towns.length,link?2:1);
  assert.equal(r.stops.length,link?4:3);
  assert.equal(new Set(r.towns).size,r.towns.length);
  assert.equal(new Set(r.stops.map(s=>s[0].replaceAll(' ',''))).size,r.stops.length);
  const towns = r.towns.map((town,i)=>{
    bilingual(town,r.townsEn[i]);
    const full = region.ko+' '+town;
    assert.match(town,/[시군]$/);
    if (!districts.has(full)) districts.set(full,{en:r.townsEn[i],stops:[]});
    assert.equal(districts.get(full).en,r.townsEn[i],full);
    return full;
  });
  if (!link) localDistricts.add(towns[0]);
  if (link) {
    const pair = towns.slice().sort().join('/');
    assert(!links.has(pair),pair);
    links.add(pair);
    assert.equal(r.name,r.towns.join(' → '));
    assert.equal(r.en,r.townsEn.join(' → '));
  }
  const [id,...references] = record;
  assert.equal(id,r.id);
  assert.equal(references.length,r.stops.length);
  const sources = new Set(references.map(ref=>ref[0]));
  assert.equal(r.source.includes('국가유산청'),sources.has('khs'));
  assert.equal(r.source.includes('공공데이터포털'),[...sources].some(code=>code!=='khs'));
  bilingual(...r.source.split(' / '));
  let total = 0;
  for (const [i,s] of r.stops.entries()) {
    const [ko,en,lat,lon] = s;
    bilingual(ko,en);
    // The city discovery catalog covers only a subset of the districts.
    // All points assigned to one town must fit its 12 km search radius
    // in pairs, including stops shared across local and linked routes.
    assert(lat>33 && lat<38.68 && lon>124.48 && lon<131.97,id+' '+ko);
    const town = districts.get(towns[link && i>=2 ? 1:0]);
    for (const p of town.stops) {
      const distance = Math.hypot((lat-p[2])*111000,(lon-p[3])*111000*Math.cos((lat+p[2])*Math.PI/360));
      assert(distance<=24000,id+' district span');
    }
    town.stops.push(s);
    coordinates.add(lat+','+lon);
    const [code,ref] = references[i];
    assert(sourceCodes.has(code),code);
    assert(typeof ref==='string' && ref.trim(),id);
    const key = code+':'+ref;
    if (refs.has(key)) assert.deepEqual(refs.get(key),s,key);
    refs.set(key,s);
    for (const previous of r.stops.slice(0,i)) {
      const metres = gap(previous,s);
      assert(metres>300 && metres>2*reach,id+' checkpoints overlap');
    }
    if (i) {
      const metres = gap(r.stops[i-1],s);
      assert(metres <= (link ? (i===2 ? 32000 : 5000) : 10000),id+' segment length');
      total += metres;
    }
  }
  assert(total <= (link?42000:15000),id+' route length');
}

const calls = [], previousFetch = globalThis.fetch;
let response = rows => ({ok:true, json:async()=>rows});
globalThis.fetch = async url => {
  const key = String(url);
  calls.push(key);
  assert(packs.has(key),'unexpected fetch '+key);
  return response(packs.get(key));
};

try {
  const {connect} = await import('../public/journey/regional-pass/index.js');
  assert.equal((await connect(context())).active,null);
  assert.equal(calls.length,0,'idle load must not fetch any packs');
  const base = [];
  for (const section of ['tourism','trails','bus','ferry','delivery']) {
    const {routes} = await import(path+section+'.js');
    base.push(...routes.map(r=>r.id));
  }
  const original = {label:'before outing'};
  const live = context({passStamps:base},false,original);
  const pass = createPass(live);
  for (const region of provinces) {
    const url = new URL(path+'outings/'+region.id+'.json',import.meta.url).href;
    const count = calls.length;
    const {routes} = await loadProvince(region.id);
    assert.deepEqual(calls.slice(count),[url]);
    // Valid JSON can still omit a trip. A partial download must not
    // look like a retired route and erase the saved checkpoint.
    const complete = response;
    const trip = {category,id:routes.at(-1).id,index:1};
    for (const partial of [
      rows=>complete(rows.slice(0,-1)),
      rows=>({...complete(rows),status:206}),
    ]) {
      response = partial;
      const interrupted = context({passTrip:{...trip}},false,original);
      const restored = await connect(interrupted);
      assert.equal(restored.active,null);
      assert.deepEqual(interrupted.saved.passTrip,trip);
      assert.equal(interrupted.writes,0);
      assert.equal(interrupted.map().dest,original);
    }
    response = complete;
    const sources = provenance.get(region.id);
    for (const [n,r] of routes.entries()) {
      checkRoute(region,r,sources[n]);
      assert(pass.start(category,r));
      const next = r.stops[1];
      assert(!pass.step(...toXZ(next[2],next[3])),'out of order');
      assert(!pass.step(pass.active.x+reach+1,pass.active.z));
      assert(!pass.step(NaN,0));
      for (const [i,stop] of r.stops.entries()) {
        assert.deepEqual(live.saved.passTrip,{category,id:r.id,index:i});
        assert.equal(live.map().dest.label,stop[0]);
        // Simulate reloading in English at every checkpoint, including the last.
        const copy = context(structuredClone(live.saved),true);
        const before = calls.length;
        const restored = await connect(copy);
        assert.deepEqual(calls.slice(before),[url]);
        assert.equal(copy.writes,0);
        assert.equal(restored.active.index,i);
        assert.equal(copy.map().dest.label,stop[1]);
        const target = toXZ(stop[2],stop[3]);
        for (const game of [restored,pass]) {
          assert(game.step(...target),r.id);
          assert(!game.step(...target),'same point cannot advance twice');
        }
        assert.deepEqual(copy.saved,live.saved);
        assert.equal(copy.writes,1);
        assert.doesNotMatch(copy.messages.at(-1),/[가-힣]/);
        visits++;
      }
      assert.equal(pass.active,null);
      assert.equal(live.map().dest,original);
      assert(pass.done.has(r.id));
      assert(!live.saved.passTrip);
    }
  }
  assert.deepEqual([seen.size,links.size,districts.size,visits,coordinates.size],[500,152,153,1652,1417]);
  assert.ok(seen.size <= 500, 'All outing stamps must fit in passOutings');
  // A cross-district stage alone should never count as a local outing.
  assert.deepEqual(localDistricts, new Set(districts.keys()));
  const standalone = new Map();
  for (const rows of packs.values()) {
    for (const [id,theme,[[town]]] of rows) {
      if (!town.endsWith('군') || theme === 'link') continue;
      const key = id.slice(0,2) + ':' + town;
      standalone.set(key,(standalone.get(key) ?? 0) + 1);
    }
  }
  for (const [key,count] of standalone) assert(count >= 2,key);
  const coverage = provinces.map(p => [...localDistricts].filter(key => key.startsWith(p.ko+' ')).length);
  assert.deepEqual(coverage,[18,11,15,14,22,22,18,2,31]);
  assert.equal(pass.done.size,base.length+seen.size);
  assert.deepEqual(live.saved.passStamps,base);
  assert.deepEqual(live.saved.passOutings,[...seen]);
  // A player with the original album can transfer an in-progress link to
  // another device and still retain every stamp after finishing all routes.
  const previous = [...seen].filter(id => !id.includes('-pair-'));
  const activeLink = [...seen].find(id => id.includes('-pair-'));
  assert.equal(previous.length,461);
  const checkpoint = {category,id:activeLink,index:3};
  const transfer = await decode(await encode({passOutings:previous,passTrip:checkpoint}));
  assert.deepEqual(transfer.data.passTrip,checkpoint);
  assert.deepEqual(transfer.data.passOutings,previous);
  assert.deepEqual((await decode(await encode(live.saved))).data.passOutings,[...seen]);
  const full = Array.from({length:500},(_,i)=>'legacy-'+i);
  const joined = context({passStamps:full,passOutings:[...seen]});
  assert.deepEqual([...createPass(joined).done],[...full,...seen]);
  assert.deepEqual([...createPass(live).done],[...base,...seen]);

  const rows = packs.get(new URL(path+'outings/gw.json',import.meta.url).href);
  const route = unpack('gw',rows).routes[0];
  const valid = {category,id:route.id,index:1};
  const overflow = context({passStamps:Array.from({length:520},(_,i)=>'old-'+i)});
  const limited = createPass(overflow);
  assert.equal(limited.done.size,500);
  for (let lap=0;lap<2;lap++) {
    assert(limited.start(category,route));
    for (const s of route.stops) assert(limited.step(...toXZ(s[2],s[3])));
    assert.equal(overflow.saved.passStamps.length,520);
    assert(limited.done.has('old-20'));
    assert.deepEqual(overflow.saved.passOutings,[route.id]);
  }

  for (const id of [null,42,'xx-invalid','gw-../../foo','gw-한글','gw-'+('a'.repeat(57))]) {
    const before = calls.length;
    assert.equal(provinceFor(id),null);
    const ctx = context({passTrip:{...valid,id},passStamps:['keep']},false,original);
    assert.equal((await connect(ctx)).active,null);
    assert.deepEqual(ctx.saved,{passStamps:['keep']});
    assert.equal(ctx.map().dest,original);
    assert.equal(calls.length,before);
  }
  await assert.rejects(loadProvince('../gw'));
  for (const edit of [{id:'gw-unlisted'},{index:-1},{index:3},{index:'1'},{index:0.5}]) {
    const ctx = context({passTrip:{...valid,...edit},passStamps:['keep']},false,original);
    assert.equal((await connect(ctx)).active,null);
    assert.deepEqual(ctx.saved,{passStamps:['keep']});
    assert.equal(ctx.map().dest,original);
  }
  assert.throws(()=>unpack('gw',[rows[0],rows[0]]));
  assert.throws(()=>unpack('gg',rows));
  const corrupt = structuredClone(rows);
  corrupt[0][3][0][2] = null;
  assert.throws(()=>unpack('gw',corrupt));

  const available = response;
  const offline = context({passTrip:valid,passStamps:['keep']},false,original);
  for (response of [
    ()=>{throw Error('offline');},
    ()=>({ok:false,status:503}),
    ()=>({ok:true,json:async()=>{throw SyntaxError('truncated');}}),
    ()=>available(corrupt),
  ]) {
    assert.equal((await connect(offline)).active,null);
    assert.deepEqual(offline.saved,{passTrip:valid,passStamps:['keep']});
    assert.equal(offline.writes,0);
    assert.equal(offline.map().dest,original);
  }
  response = available;
  const retry = await connect(offline);
  assert.equal(retry.active.index,1);
  assert.equal(offline.map().dest,original,'restore must respect a manual marker');
  retry.stop();
  const newer = {category:'bus',id:'new',index:0};
  const race = context({passTrip:valid});
  response = data => { race.saved.passTrip = newer; return available(data); };
  assert.equal((await connect(race)).active,null);
  assert.equal(race.saved.passTrip,newer);
  assert.equal(race.writes,0);
  console.log('District outings OK', {routes:seen.size,visits,links:links.size,districts:districts.size,gzip:totalBytes});
} finally {
  globalThis.fetch = previousFetch;
}
