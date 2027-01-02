// No player or network data. Exercise the existing web save modules in both directions.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { SCOPE, STORE, ER_DEBT, swap, seedOf, cur, KEEP } from '../public/god/body.js';
import { logSpend, recentSpend, monthSpend, SPEND } from '../public/lib/spend-log.js';
import { noteAdvance, paidIv } from '../public/npc/life-pay.js';
import { kpassAdd, kpassRefund } from '../public/lib/kpass.js';
import { fresh } from '../public/life/own-rules.js';
import { OWN, PASS, TICKETS } from '../tools/pc/life-state.mjs';
import { ACTIVE, RESUME, QUEST, PHONE, sampleStorage, captureLife, stageLife, validateLife } from '../tools/pc/life-state.mjs';

const journal = 'seoulsim.nim.key.citizen-memory';
const state = 'seoulworld-rpg.life.v1';
const world = JSON.parse(readFileSync('world.json'));
const keys = JSON.parse(readFileSync('public/data/streamer-shaders.json')).ui.npc.id;
assert.equal(ACTIVE, keys[0]+'.life');

function memory(records = {}) {
  const map = new Map(Object.entries(records));
  return {
    getItem(k) { return map.get(k) ?? null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
  };
}
const player = { [QUEST]: '{"won":13500,"xp":250}', [PHONE]: '{"ct":[],"wall":2,"shots":["local"]}',
  [state]: '{"sk":{"cook":105},"log":[],"extra":{"future":"기억"}}' };
const web = memory({ ...player, 'outside-scope': 'ignored' });
const person = { uuid: 'fixture-44', displayName: 'Test', age: 44, occupation: '조리사', district: '강북구' };
const now = Date.UTC(2026,11,15,3,30);
swap(web, person.uuid, () => seedOf(person, {}, now), now);
web.setItem(ACTIVE, person.uuid);
web.setItem(RESUME, JSON.stringify({ u: person.uuid, t: now, h: 12.5, lat: 37.63410, lon: 127.03827 }));
web.setItem(journal, JSON.stringify({ version: 1, people: [{ id: 'peer-2', place: 'Seoul', next: { at: now + 3600000 } }] }));
logSpend('☕', '동네 카페', 3000, now, web);
let rides;
for (let i=0;i<20;i++) rides=kpassAdd(rides,1550,13,'서울',now).s;
web.setItem(PASS,JSON.stringify(rides));
web.setItem(TICKETS,JSON.stringify([{d:now+60000,n:5}]));
noteAdvance(10320, web, 'day-1', [[8, 9]]);
const source = sampleStorage(web);
const packed = await captureLife(source);
assert.equal(packed.world, world.id);
assert.equal(packed.version,3);
// Packed on main before transit history and tickets were added.
const v2 = { format:'koop-life', version:2, world:world.id,
  rows:{ [SPEND.monthKey]:'{"m":"2026-12","by":{"A":100},"n":1}' },
  revision:'3fbe76247713789d571d2e77f5308d8f30c98e68d8ea7ea462b1beb83a551126' };
assert.deepEqual(await validateLife(v2),v2);
assert.deepEqual(await stageLife(packed,v2.rows,v2.revision),packed.rows);
await assert.rejects(stageLife(v2,source,packed.revision),/scope conflict/);
assert.equal((await captureLife({[PASS]:source[PASS]})).version,3);
assert.equal((await captureLife({[TICKETS]:source[TICKETS]})).version,3);
// Owned vehicles, the lease and the ten steps follow the actor from version 4 on.
const household = JSON.stringify(fresh());
const v4 = await captureLife({ ...source, [OWN]:household });
assert.equal(v4.version,4);
assert.equal(v4.rows[OWN],household);
assert.deepEqual(await validateLife(v4),v4);
// Minimal pre-billing saves from the unmodified web contract. Old
// revisions cover the scope order, even for fields that are missing.
for (const [version, rows, revision] of [
  [1,{ [QUEST]:'{"won":11}' },'b63cd6d8f7a758e6a5985ac73321a700c43bec632322271a3da270ce481cf952'],
  [3,{ [TICKETS]:'[]' },'89968db86667410ea2081776d07c2c82c14302faad74b4b2548060df6bfcaafa'],
  [4,{ [OWN]:'{"v":1,"day":0,"s":0,"due":0,"step":0,"cur":"scooter_125","cars":[{"id":"scooter_125","age":7,"at":0}],"home":{"type":"studio","dep":10000000,"rent":640000,"loan":0,"free":30},"set":0,"n":{"job":0,"help":0,"race":0,"km":0,"in":0,"gu":[]}}' },'5d38130cd16a0d4e5389268ad0301b0ef857b4c1572b6b736a663dd199677fe0']
]) {
  const legacy = { format:'koop-life', world:world.id, version, rows, revision };
  assert.deepEqual(await validateLife(legacy),legacy);
}
{
  const owed = await captureLife({ ...v4.rows, [ER_DEBT]:'100000' });
  assert.equal(owed.version,5);
  const hospital = memory(await stageLife(owed,v4.rows,v4.revision));
  swap(hospital, 'me', null, now + 1);
  hospital.removeItem(ACTIVE);
  hospital.removeItem(RESUME);
  assert.equal(hospital.getItem(ER_DEBT),'0');
  const away = await captureLife(sampleStorage(hospital));
  assert.equal(away.version,5);
  const atHome = memory(await stageLife(away,owed.rows,owed.revision));
  swap(atHome,person.uuid,null,now + 2);
  atHome.setItem(ACTIVE,person.uuid);
  assert.equal(atHome.getItem(ER_DEBT),'100000');
  atHome.setItem(ER_DEBT,'0');
  const paid = await captureLife(sampleStorage(atHome));
  assert.equal((await stageLife(paid,away.rows,away.revision))[ER_DEBT],'0');
  await assert.rejects(stageLife(v4,paid.rows,paid.revision),/scope conflict/);
  const inactive = { ...away.rows };
  delete inactive[ER_DEBT];
  const dormant = await captureLife(inactive);
  assert.equal(dormant.version,5);
  // This copy has the sole billing key in a parked body. The next player
  // should owe nothing, even after that slot falls out of the bounded list.
  const moved = memory(await stageLife(dormant));
  for (let i=0;i<KEEP+2;i++) {
    const id = 'guest' + i;
    swap(moved,id,null,now + 3 + i);
    moved.setItem(ACTIVE,id);
  }
  assert.ok(!JSON.parse(moved.getItem(STORE)).by[person.uuid]);
  const back = await captureLife(sampleStorage(moved));
  assert.equal(back.version,5);
  assert.equal((await stageLife(back,inactive,dormant.revision))[ER_DEBT],'0');
  for (const invalid of ['-1', '0.25', 'null', '"100"', '{}', '9007199254740992']) {
    await assert.rejects(captureLife({ ...v4.rows, [ER_DEBT]: invalid }));
    const slots = JSON.parse(inactive[STORE]);
    slots.by[person.uuid].d[ER_DEBT] = JSON.parse(invalid);
    await assert.rejects(captureLife({ ...inactive, [STORE]: JSON.stringify(slots) }));
  }
}
await assert.rejects(captureLife({ [OWN]:'{"v":1,"cars":[{"id":"ambulance"}]}' }),/cars or home/);
// This fixture was packed before monthly spending followed the actor.
// Its revision must stay usable when upgrading an existing local copy.
const old = { format:'koop-life', version:1, world:world.id, rows:{ [QUEST]:'{"won":8000}' },
  revision:'1076227afc04330e8bc37a94daaed024ef9a75a0c315af887985f075249c1246' };
assert.deepEqual(await validateLife(old),old);
assert.deepEqual(await stageLife(old),old.rows);
assert.deepEqual(await stageLife(packed, old.rows, old.revision),packed.rows);
await assert.rejects(stageLife(old, source, packed.revision),/conflict/);
assert.equal(packed.rows['outside-scope'], undefined);
assert.equal(JSON.parse(packed.rows[PHONE]).shots, undefined);
assert.equal(JSON.parse(packed.rows[QUEST]).xp, undefined);
assert.deepEqual(await stageLife(packed, source), source);
assert.deepEqual(await captureLife(Object.fromEntries(Object.entries(source).reverse())), packed);
const pc = memory(await stageLife(packed, { [QUEST]: '{"xp":150}', [PHONE]: '{"wall":3}' }));
assert.equal(cur(pc), person.uuid);
assert.deepEqual(recentSpend(2, pc), [[now, '☕', '동네 카페', 3000]]);
assert.deepEqual(monthSpend(now, pc), {m:'2026-12',by:{'☕':3000},n:1});
assert.deepEqual(JSON.parse(pc.getItem(PASS)),rides);
assert.equal(pc.getItem(TICKETS),web.getItem(TICKETS));
await assert.rejects(captureLife({...source,[TICKETS]:'[{"d":0,"n":10000000}]'}),/ticket history/);
await assert.rejects(captureLife({...source,[PASS]:JSON.stringify({...rides,trips:[[-1,0]]})}),/transit history/);
await assert.rejects(captureLife({...source,[PASS]:JSON.stringify({...rides,won:rides.won+1})}),/transit total/);
await assert.rejects(captureLife({...source,[TICKETS]:'[{"d":0,"n":70},{"d":0,"n":31}]'}),/ticket history/);
await assert.rejects(captureLife({...source,[SPEND.monthKey]:'{"m":"2026-12","n":1,"by":{"a":-1}}'}),/monthly spending/);
const atYearEnd=memory(source);
logSpend('🍲','점심',7000,Date.UTC(2026,11,31,15,30),atYearEnd);
let fullPass;
for(let i=0;i<201;i++) fullPass=kpassAdd(fullPass,1550,13,'부산',now).s;
const heavy=await captureLife({...source,[SPEND.monthKey]:atYearEnd.getItem(SPEND.monthKey),[PASS]:JSON.stringify(fullPass)});
const frequent=memory(await stageLife(heavy,{}));
const online=JSON.parse(frequent.getItem(PASS));
assert.equal(online.trips.length,200);
assert.equal(online.won,201*1550);
assert.deepEqual(kpassRefund(online,'gen'),kpassRefund(fullPass,'gen'));
assert.deepEqual(JSON.parse(frequent.getItem(SPEND.monthKey)).prev,{m:'2026-12',won:3000,n:1});
assert.equal(fullPass.won>online.trips.reduce((s,[won])=>s+won,0),true);
assert.deepEqual(paidIv('day-1', pc), [[8, 9]]);
assert.deepEqual(pc.getItem(journal), source[journal]);
assert.deepEqual(monthSpend(now, pc).by, { '☕':3000 });
assert.equal(JSON.parse(pc.getItem(PHONE)).wall, 3);
assert.equal(JSON.parse(pc.getItem(QUEST)).xp, 150);
// Return from the active citizen using the original shared swap implementation.
swap(pc, 'me', null, now + 60000);
pc.removeItem(ACTIVE);
pc.removeItem(RESUME);
const changed = await captureLife(sampleStorage(pc));
assert.equal(changed.version,3, 'the inactive slot contains monthly spending and transit records');
assert.equal(changed.rows[SPEND.monthKey], undefined);
assert.equal(pc.getItem(PASS),null);
assert.equal(pc.getItem(TICKETS),null);
assert.equal(monthSpend(now,pc).n,0);
const result = await stageLife(changed, source, packed.revision);
assert.deepEqual(JSON.parse(result[QUEST]), { won: 13500, xp: 250 });
assert.deepEqual(JSON.parse(result[PHONE]), JSON.parse(player[PHONE]));
assert.equal(result[state], player[state]);
assert.equal(result[journal], undefined);
assert.equal(result[ACTIVE], undefined);
assert.equal(result[RESUME], undefined);
const restored = memory(result);
swap(restored, person.uuid, null, now + 120000);
assert.deepEqual(recentSpend(2, restored), recentSpend(2, web));
assert.deepEqual(monthSpend(now,restored),monthSpend(now,web));
assert.equal(restored.getItem(journal), source[journal]);
assert.equal(restored.getItem(TICKETS),web.getItem(TICKETS));
const next=Date.UTC(2027,0,2);
const first=kpassAdd(JSON.parse(restored.getItem(PASS)),0,12,'부산',next);
assert.equal(kpassRefund(first.done,'gen').won,6200);
assert.equal(kpassAdd(first.s,1550,12,'서울',next).done,null);
assert.equal(JSON.parse(restored.getItem(QUEST)).won, JSON.parse(source[QUEST]).won);
assert.deepEqual(await stageLife(changed, result, packed.revision), result);
const fork = { ...source, [QUEST]: '{"won":1,"xp":250}' };
for (const local of [source, fork]) {
  await assert.rejects(stageLife(changed, local), /conflict/);
}
await assert.rejects(stageLife(changed, fork, packed.revision), /conflict/);
await assert.rejects(stageLife(changed, {}, packed.revision), /missing prior/);
for (const patch of [
  { [STORE]: '{"v":2}' }, { [ACTIVE]: 'someone-else' }, { [ACTIVE]: '__proto__' },
  { [RESUME]: '{"u":"mismatch"}' }, { [QUEST]: '{"won":0.1}' }, { [QUEST]: '{"won":-3}' },
  { [PHONE]: '{"ct":"bad input' }, { unrecognized: 'opaque' }, { [journal]: '{"__proto__":{}}' },
  { [state]: '{"version":1e999}' },
]) await assert.rejects(captureLife({ ...source, ...patch }));
for (const patch of [{ world:'elsewhere' }, { version:1 }, { version:2 }, { version:4 }, { extra:true }, { revision:'x' },
  { rows:{ ...packed.rows, [QUEST]:'{"won":1}' } }]) await assert.rejects(validateLife({ ...packed, ...patch }));
assert.deepEqual(source, sampleStorage(web));
assert.deepEqual(SCOPE[QUEST], ['won']);
const cli = (mode, input) => {
  const processResult = spawnSync(process.execPath, ['tools/pc/life.mjs', mode], {
    input: JSON.stringify(input), encoding: 'utf8', timeout: 15000,
  });
  if (processResult.error) throw processResult.error;
  return processResult;
};
assert.deepEqual(JSON.parse(cli('pack', source).stdout), packed);
assert.deepEqual(JSON.parse(cli('unpack',old).stdout),old.rows);
assert.deepEqual(JSON.parse(cli('unpack', packed).stdout), packed.rows);
assert.deepEqual(JSON.parse(cli('stage', { incoming: changed, local: source, expected: packed.revision }).stdout), result);
assert.equal(JSON.parse(cli('check', packed).stdout).count, Object.keys(packed.rows).length);
assert.equal(cli('location', packed).stdout.trim(), 'https://yj-yu.github.io/koreaworld-rpg/?lat=37.63410&lon=127.03827');
assert.equal(cli('location', changed).status, 1);
const fail = cli('unpack', { ...packed, revision: 'private-marker' });
assert.equal(fail.status, 1);
assert.equal(fail.stdout, '');
assert.equal(fail.stderr.includes('private-marker'), false);
console.log('[PASS] Body, memory, wages and receipts survive two switches. Divergence, future schemas and mixed scopes checked.');
