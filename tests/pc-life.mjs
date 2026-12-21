// No player or network data. Exercise the existing web save modules in both directions.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { SCOPE, STORE, swap, seedOf, cur } from '../public/god/body.js';
import { logSpend, recentSpend, monthSpend, SPEND } from '../public/lib/spend-log.js';
import { noteAdvance, paidIv } from '../public/npc/life-pay.js';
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
noteAdvance(10320, web, 'day-1', [[8, 9]]);
const source = sampleStorage(web);
const packed = await captureLife(source);
assert.equal(packed.world, world.id);
assert.equal(packed.version,2);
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
assert.equal(changed.version,2, 'the inactive slot contains a monthly record');
assert.equal(changed.rows[SPEND.monthKey],undefined);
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
for (const patch of [{ world:'elsewhere' }, { version:1 }, { version:3 }, { extra:true }, { revision:'x' },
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
