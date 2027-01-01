import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as settle } from 'node:timers/promises';
import { createCoachReal } from '../public/traffic-ext/coach-real.js';
import { decodeIndex, decodeRoutes } from '../public/traffic-ext/coach-real-core.js';

const read = f => JSON.parse(readFileSync(new URL('../public/data/coach-real/' + f, import.meta.url)));
const index=decodeIndex(read('index.json'));
const row=decodeRoutes(read('gyeongnam.json')).find(r=>
  r.from===index.byName.get('고현').i && r.to===index.byName.get('김해').i);
const rid=row.rids[0];
const gohyeon = () => ({ id:'coach:'+rid, from:'고현', to:'김해', est:7 });
const quote = db => db.quote('고현','김해','intercity',{min:600});

test('failed index only retries on demand after a later service sweep', async () => {
  let time = 0, changes = 0;
  const requests = [];
  const db = createCoachReal(async file => {
    requests.push(file);
    if (requests.length===1) throw Error('offline');
    if (requests.length===2) return null;
    if (requests.length===3) return { p:[], t:[], g:[] };
    return read(file);
  }, () => changes++, () => time);
  const service = gohyeon();
  for (let n=1; n<=3; n++) {
    assert.equal(db.times(service),false);
    await settle();
    for (let i=0; i<100; i++) { db.sweep(); db.times(service); }
    assert.equal(requests.length,n);
    time += 30000;
    db.times(service);
    db.sweep();
    assert.equal(requests.length,n,'sweeping never fetches a file');
    assert.equal(changes,0,'failure cannot trigger a route rebuild loop');
  }
  assert.equal(db.times(service),false);
  await settle();
  assert.equal(db.times(service),false);
  await settle();
  assert.equal(db.times(service),true);
  assert.deepEqual(service.wd,[400,680,980,-1]);
  assert.equal(quote(db).n,12700);
  assert.equal(changes,2);
  assert.deepEqual(requests,[...Array(4).fill('index.json'),'gyeongnam.json']);
});

test('invalid replies leave other provinces usable and never install a partial board', async () => {
  let now=0, requests=0, updates=0;
  const db = createCoachReal(async file => {
    const json=read(file);
    if (file==='gyeongnam.json') {
      requests++;
      if (requests===1) return {};
      if (requests===2) json.r.pop();
      if (requests===3) json.r[0][7]='99';
    }
    return json;
  },()=>updates++,()=>now);
  const seoul = () => db.quote('서울경부','부산','highway',{min:0});
  quote(db);
  await settle();
  for (let i=1; i<=3; i++) {
    quote(db);
    seoul();
    await settle();
    assert.equal(quote(db),null);
    assert.equal(requests,i);
    assert.equal(seoul().n,51900);
    assert.equal(updates,2);
    assert.deepEqual(db.loaded,['seoul']);
    now+=30000;
    db.sweep();
  }
  quote(db);
  await settle();
  assert.equal(quote(db).n,12700);
  assert.equal(updates,3);
});

test('late replies cannot overwrite a fresh visit or delay its notification', async () => {
  for (const action of ['release','idle','timeout']) {
    let finish, signal, now=0, updates=0, calls=0;
    const db=createCoachReal(async (file,token)=>{
      if (file==='gyeongnam.json' && ++calls===1) {
        signal=token;
        return new Promise(resolve=>{finish=resolve;});
      }
      return read(file);
    },()=>updates++,()=>now);
    quote(db);
    await settle();
    quote(db);
    if (action==='release') db.release();
    if (action==='idle') { db.sweep(); db.sweep(); }
    if (action==='timeout') { now+=30000; db.sweep(); }
    assert.ok(signal.aborted);
    quote(db);
    await settle();
    assert.equal(quote(db).n,12700);
    assert.equal(updates,2);
    const stale=read('gyeongnam.json');
    stale.r.find(row=>row[9].includes(rid))[5][1]=100;
    finish(stale);
    await settle();
    assert.equal(quote(db).n,12700);
    assert.equal(updates,2);
    assert.equal(calls,2);
  }
});

test('each published province loads once, including fare-only and midnight records',async () => {
  let requests=0;
  const db=createCoachReal(async f=>{requests++;return read(f);});
  quote(db);
  await settle();
  for (const slug of index.files) {
    const routes=decodeRoutes(read(slug+'.json'));
    const from=routes.map(r=>index.nodes[r.from].names[0]).find(Boolean);
    assert.ok(from,slug);
    db.tag([{from,name:'김해',kind:'intercity'}]);
    await settle();
    assert.ok(db.loaded.includes(slug),slug);
  }
  assert.equal(requests,index.files.length+1);
  db.sweep();
  db.sweep();
  assert.deepEqual(db.loaded,[]);
});

test('decoder rejects incomplete fares, invalid departure order and stale province IDs', () => {
  for (const damage of [
    r => r[5].pop(),
    r => { r[5][1] = -1; },
    r => { r[7] = '55 '; },
    r => { r[6][1] = r[6][0]-1; },
    r => { r[6][2] = 1441; },
    r => { r[0] = index.byName.get('서울경부').i; },
    r => { r[1] = index.nodes.length; },
    r => { r[9] = [NaN]; },
  ]) {
    const page = read('gyeongnam.json');
    damage(page.r.find(r => r[9].includes(rid)));
    assert.throws(() => decodeRoutes(page,index,'gyeongnam'),/Invalid coach/);
  }
});

test('a destination alone cannot start a timetable lookup, and leaving cancels a pending origin lookup', async () => {
  const requests = [];
  let updates = 0;
  const db = createCoachReal((file, signal) => new Promise(resolve => {
    requests.push({ file, signal, resolve });
  }), () => updates++);
  const destinations = [{ name: '태안', kind: 'intercity', km: 140 }];
  assert.equal(db.tag(destinations), destinations);
  assert.equal(db.times({ id: 'coach:' + rid, to: '김해' }), false);
  assert.equal(requests.length, 0, 'alias-only lists should not request the TAGO index');
  quote(db);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].file, 'index.json');
  db.release();
  assert.ok(requests[0].signal.aborted);
  requests[0].resolve(read('index.json'));
  await settle();
  assert.equal(updates, 0);
  quote(db);
  assert.equal(requests[1].file, 'index.json', 'the new visit cannot inherit the cancelled index');
  db.release();
  assert.ok(requests[1].signal.aborted);
  requests[1].resolve(null);
  await settle();
});
