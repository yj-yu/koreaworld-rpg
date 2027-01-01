// [NSIM] Integration step 3 (docs/research/NATION-SIM-GPU.md section 8): identity block decoder, feed agent(id) hook,
// and npc-sim naming a feed agent from server facts (home, work, age band) so every client sees the same person.
// Run: node research/nationsim/client/test-ident.mjs   (fixture: python research/nationsim/tests/fixture_ident.py)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeTile, start } from './nationsim-feed.js';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../..');
const rd = p => fs.readFileSync(path.join(root, p));
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const identBuf = ab(fs.readFileSync(path.join(here, 'fixture-tile-ident.bin'))), plainBuf = ab(fs.readFileSync(path.join(here, 'fixture-tile.bin')));
const exp = JSON.parse(fs.readFileSync(path.join(here, 'fixture-ident-expected.json'), 'utf8'));

// 1. decoder: identity fields match Python; segment fields identical to the plain (no block) tile
const T = decodeTile(identBuf), P = decodeTile(plainBuf);
assert.equal(T.flags, exp.flags); assert.equal(T.flags & 8, 8); assert.equal(P.flags & 8, 0);
assert.equal(T.recs.length, exp.recs.length);
T.recs.forEach((r, i) => {
  const e = exp.recs[i];
  for (const k of ['id', 'hx', 'hz', 'wx', 'wz', 'age']) assert.equal(r[k], e[k], `rec ${i} ${k}`);
  for (const k of ['id', 'act', 'arch', 'dest', 'flags', 'fx', 'fz', 'tx', 'tz', 't0', 't1']) assert.equal(r[k], P.recs[i][k], `rec ${i} ${k} same as plain`);
});
assert.ok(P.recs.every(r => r.hx === undefined && r.age === undefined), 'plain tile: no identity fields');
// a v1 reader that ignores flag 8 still reads the same records (the block sits after them)
assert.deepEqual(new Uint8Array(identBuf, 0, plainBuf.byteLength).subarray(56), new Uint8Array(plainBuf).subarray(56));

// 2. feed handle: segmentsNear carries identity, agent(id) returns the latest segment, unknown id -> null
const utc = (10 * 3600 + 30) * 1000 * 25 / 1000;
globalThis.fetch = async (u) => (String(u).endsWith(`nsim_${T.tx}_${T.tz}_10.bin`) ? { ok: true, arrayBuffer: async () => identBuf } : { ok: false });
const c = [T.tx * 1000 + 500, T.tz * 1000 + 500];
const H = start({ staticBase: 'https://cdn.example/nsim', getPlayerXZ: () => c, nowMs: () => utc });
for (let i = 0; i < 50 && H.busy(); i++) await new Promise(r => setTimeout(r, 5));
const segs = H.segmentsNear(c[0], c[1], 3000);
assert.ok(segs.length >= 3 && segs.every(s => typeof s.hx === 'number' && typeof s.age === 'number'), JSON.stringify(segs[0]));
const a = H.agent(123456);
assert.equal(a.id, 123456); assert.equal(a.hx, exp.recs[1].hx); assert.equal(a.wz, exp.recs[1].wz); assert.equal(a.age, 13);
assert.equal(a.activity, 'shop'); assert.equal(a.dest, 'shop'); assert.equal(a.tile, `${T.tx}_${T.tz}`); assert.equal(a.estimated, true);
assert.deepEqual([a.x, a.z], [segs.find(s => s.id === 123456).x, segs.find(s => s.id === 123456).z]);
assert.equal(H.agent(31337), null);
H.stop(); assert.equal(H.agent(123456), null, 'stopped: nothing cached');

// 3. npc-sim: identity from server facts, independent of where the agent is right now; flag off never reads the feed
let search = '', feedReads = 0, feedHandle = null;
globalThis.location = { get search() { return search; } };
globalThis.localStorage = { getItem: () => null };
globalThis.fetch = async () => { throw new Error('offline'); };
globalThis.__game = { get nationsim() { feedReads++; return feedHandle; } };
const { create } = await import('../../../public/npc/npc-sim.js');
const cap = ab(rd('public/data/citizens/capacity.bin')), dongs = JSON.parse(rd('public/data/seoul-dongs.json'));
const pool = JSON.parse(rd('public/data/npc/seoul-citizens.json')).citizens.slice(0, 30);
const kx = 111320 * Math.cos(37.5665 * Math.PI / 180), toLL = (x, z) => [37.5665 - z / 110950, 126.978 + x / kx];
{
  const S = create(cap, { dongs, toLL });
  assert.equal(S.nsAgent(5), null); assert.equal(feedReads, 0, 'flag off: nsAgent never reads the feed');
}
search = '?nationsim=1';
const g0 = { id: 4242, activity: 'transit', archetype: 0 * 8 + 2, x: 300, z: 400, hx: -3200, hz: 2100, wx: 4400, wz: 7600, age: 7 };
const row = (q) => [q.npc.uuid, q.npc.displayName, q.npc.age, q.npc.sex, q.npc.occupation, q.npc.sim.home, q.npc.sim.work, q.npc.persona].join('|');
const people = [];
for (const at of [[300, 400], [2600, 5100]]) { // the same agent seen at two places (two players, or two moments)
  let g = { ...g0, x: at[0], z: at[1] };
  feedHandle = { segmentsNear: () => [g], clock: () => ({ hour: 8.5, weekend: false }), busy: () => false, agent: id => (id === g.id ? g : null) };
  const S = create(cap, { dongs, toLL });
  const q = S.nsAgent(4242); people.push(q);
  assert.equal(S.nsAgent(1), null, 'unknown id');
  assert.ok(q.npc.age >= 40 && q.npc.age <= 44, 'age inside the server band 40-44: ' + q.npc.age);
  assert.ok(q.npc.sim.home && q.npc.sim.work && q.npc.sim.home !== q.npc.sim.work, q.npc.sim.home + ' / ' + q.npc.sim.work);
  assert.ok(q.npc.persona.includes(q.npc.sim.home) && !q.npc.persona.includes('지금'), q.npc.persona);
  assert.ok(![0xb7, 0x2013, 0x2014].some(ch => q.npc.persona.includes(String.fromCharCode(ch))));
  // crowd slot path gives the same person as the click hook
  const tx = Math.floor(g.x / 500), tz = Math.floor(g.z / 500); S.prep([[tx, tz]], 12, false);
  assert.equal(row(S.who(tx, tz, 0, 12, false, pool)), row(q), 'crowd slot = nsAgent');
}
assert.equal(row(people[0]), row(people[1]), 'same person wherever the agent is seen');
// without the identity block (old static tiles) the old guess stays: home from the current position
feedHandle = { segmentsNear: () => [], clock: () => ({ hour: 8.5 }), busy: () => false, agent: () => ({ id: 4242, activity: 'shop', archetype: 2, x: 300, z: 400 }) };
const old = create(cap, { dongs, toLL }).nsAgent(4242);
assert.ok(old.npc.persona.includes('지금') && old.npc.sim.work === '', old.npc.persona);
console.log(`ok: identity block decoded (${T.recs.length} records), agent(id) hook, npc-sim person from server facts: ${people[0].npc.persona}`);
