// [NSIM] Integration steps 1 and 2 (docs/research/NATION-SIM-GPU.md section 8): public/npc/npc-sim.js takes its
// crowd from the nationsim feed when the flag is on, and does nothing new when it is off.
// Run: node research/nationsim/client/test-npc-feed.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const rd = p => fs.readFileSync(path.join(root, p));
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const cap = ab(rd('public/data/citizens/capacity.bin'));
const dongs = JSON.parse(rd('public/data/seoul-dongs.json')), tpl = JSON.parse(rd('public/data/npc/templates.json'));
const pool = JSON.parse(rd('public/data/npc/seoul-citizens.json')).citizens.slice(0, 30);
const kx = 111320 * Math.cos(37.5665 * Math.PI / 180), toLL = (x, z) => [37.5665 - z / 110950, 126.978 + x / kx];
const tiles = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) tiles.push([-2 + dx, 1 + dz]);

// browser-ish globals: URL flag, localStorage, fetch log, window.__game with a counted nationsim getter
const urls = [];
let search = '', feedReads = 0, feedHandle = null;
globalThis.location = { get search() { return search; } };
globalThis.localStorage = { getItem: () => null };
globalThis.fetch = async (u) => { urls.push(String(u)); throw new Error('offline'); };
globalThis.__game = { get nationsim() { feedReads++; return feedHandle; } };

const { create } = await import('../../../public/npc/npc-sim.js');
const slots = S => Array.from({ length: 12 }, (_, s) => S.who(-2, 1, s, 12.5, false, pool));
const check = (people, prefix) => {
  for (const q of people) {
    assert.ok(q, 'slot filled');
    assert.ok(q.npc.uuid.startsWith(prefix), q.npc.uuid);
    assert.ok(tpl.ar.includes(q.ar), 'archetype ' + q.ar); assert.ok(tpl.ib[q.act], 'activity ' + q.act);
    assert.ok(/^[가-힣]{3}$/.test(q.npc.displayName) && q.npc.sim.estimated === true);
    assert.ok(![0xb7, 0x2013, 0x2014].some(c => q.npc.persona.includes(String.fromCharCode(c))), q.npc.persona);
    for (const r of q.npc.plan) assert.ok(tpl.ib[r[2]], 'plan activity key ' + r[2]);
  }
  assert.equal(new Set(people.map(q => q.npc.uuid)).size, people.length, 'every slot a different person');
};

// 1. Flag off: no feed lookup, no nationsim request, local population exactly as before
{
  const S = create(cap, { dongs, toLL });
  S.prep(tiles, 12.5, false);
  const A = slots(S);
  check(A, 'sim:');
  assert.equal(feedReads, 0, 'flag off: window.__game.nationsim never read');
  assert.equal(S.nsim, null);
  assert.ok(!urls.some(u => /nationsim/.test(u)), 'flag off: no nationsim request ' + urls);
  // src/main.js: the feed module is imported only inside the [NSIM] flag test
  const main = rd('src/main.js').toString(), lines = main.split('\n').filter(l => /nationsim/.test(l) && !/^\s*\/\//.test(l));
  assert.equal(lines.length, 1, 'one [NSIM] line in src/main.js');
  assert.match(lines[0], /if \(ns && ns !== '0'\) import\(/, 'import guarded by the flag');
  // the population is unchanged by the [NSIM] edit: same people as a fresh instance
  const B = slots(create(cap, { dongs, toLL })), S2 = create(cap, { dongs, toLL }); S2.prep(tiles, 12.5, false);
  assert.deepEqual(slots(S2).map(q => q.npc.uuid + q.npc.displayName), A.map(q => q.npc.uuid + q.npc.displayName));
  assert.ok(B.every(q => q === null), 'no prep, no people (as before)');
}

// 2. Flag on (?nationsim=1), mocked feed: crowd comes from server segments, world clock hour, no local population
search = '?nationsim=1';
{
  const segs = [];
  for (const [tx, tz] of tiles) for (let j = 0; j < 6; j++) segs.push({ id: 1000 + segs.length, activity: ['transit', 'shop', 'leisure'][j % 3], archetype: (j % 6) * 8 + (j % 3), x: tx * 500 + 50 + j * 60, z: tz * 500 + 250 });
  let asked = null;
  feedHandle = { segmentsNear: (x, z, r) => { asked = [x, z, r]; return segs; }, clock: () => ({ day: 3, hour: 8.25, weekday: 3, weekend: false }), busy: () => false };
  const S = create(cap, { dongs, toLL });
  S.prep(tiles, 12.5, false);
  assert.ok(asked && Math.abs(asked[0] + 750) < 1e-9 && Math.abs(asked[1] - 750) < 1e-9 && asked[2] >= 1060, 'asked around the chunk list ' + asked);
  assert.deepEqual(S.nsim, { on: true, hour: 8.25, weekend: false, chunks: 9, pop: false }, 'feed mode, world clock, no local population');
  const A = slots(S);
  check(A, 'nsim:');
  const mine = new Set(segs.filter(g => Math.floor(g.x / 500) === -2 && Math.floor(g.z / 500) === 1).map(g => g.id));
  assert.ok(A.every(q => mine.has(q.npc.sim.agent)), 'people of chunk -2,1 are the segments of that chunk');
  assert.ok(A.every(q => q.npc.plan[0][0] === 8), 'plans follow the world clock, not the local hour');
  assert.ok(A.some(q => q.act === 'commute_transit') && A.some(q => q.act === 'errand_shop'), 'activity from the segment (ACTK keys)');
  assert.deepEqual(slots(S).map(q => q.npc.uuid + q.npc.displayName), A.map(q => q.npc.uuid + q.npc.displayName), 'deterministic');
  assert.equal(S.who(9, 9, 0, 12.5, false, pool), null, 'chunk without segments keeps the old crowd');
  // replicas: slot s and s + n are two people of the same server agent, maybe family; social tie never reads the population
  const n = 6, a = S.who(-2, 1, 0, 12.5, false, pool), b = S.who(-2, 1, n, 12.5, false, pool);
  assert.equal(a.npc.sim.agent, b.npc.sim.agent); assert.notEqual(a.npc.uuid, b.npc.uuid);
  S.so.J = JSON.parse(rd('public/data/npc/social.json'));
  S.tick(A.map((q, i) => ({ isCrowd: true, x: i * 3, z: 0, y: 0, hs0: i, npc: q.npc })), 0.6);
  assert.deepEqual(S.nsim.pop, false, 'tick did not build the population');

  // 3. Feed still loading its first tiles: wait (old crowd heuristic), still no population
  feedHandle = { segmentsNear: () => [], clock: () => ({ hour: 12, weekend: false }), busy: () => true };
  const W = create(cap, { dongs, toLL }); W.prep(tiles, 12.5, false);
  assert.equal(W.who(-2, 1, 0, 12.5, false, pool), null); assert.equal(W.nsim.pop, false);
  // 4. Feed returns nothing (outside the baked area): fall back to today's local population
  feedHandle.busy = () => false; W.prep(tiles, 12.5, false);
  assert.equal(W.nsim, null); check(slots(W), 'sim:');
  // and back to the feed when it has people again
  feedHandle = { segmentsNear: () => segs, clock: () => ({ hour: 9, weekend: false }), busy: () => false }; W.prep(tiles, 12.5, false);
  check(slots(W), 'nsim:');
  // feed stopped (handle gone): local again
  feedHandle = null; W.prep(tiles, 12.5, false); check(slots(W), 'sim:');
}

// 5. End to end: real feed module + baked hour packs (public/nationsim/tiles/nsim_h<hour>.bin), fetch served from disk
{
  const feedMod = await import('../../../public/nationsim/nationsim-feed.js');
  const base = 'https://game.example/nationsim/tiles', reqs = [];
  globalThis.fetch = async (u) => {
    if (/nationsim/.test(String(u))) reqs.push(u); const f = path.join(root, 'public/nationsim/tiles', String(u).slice(base.length + 1));
    return fs.existsSync(f) ? { ok: true, arrayBuffer: async () => ab(fs.readFileSync(f)) } : { ok: false };
  };
  const gameMs = (20000 * 86400 + 12.04 * 3600) * 1000; let utc = gameMs * 25 / 1000; // game day 20000, 12:02 (hourly static trips end within about 25 game minutes)
  // the deployed demo is 24 hour packs plus the manifest, every pack decodes into valid per tile blobs
  const files = fs.readdirSync(path.join(root, 'public/nationsim/tiles')).sort();
  assert.equal(files.length, 25); assert.ok(files.includes('manifest.json') && files.filter(f => /^nsim_h\d+\.bin$/.test(f)).length === 24, files.join());
  const p12 = feedMod.unpackHour(ab(rd('public/nationsim/tiles/nsim_h12.bin')));
  assert.equal(p12.size, JSON.parse(rd('public/nationsim/tiles/manifest.json')).hours['12']);
  for (const [k, b] of p12) { const t = feedMod.decodeTile(b); assert.equal(`${t.tx}_${t.tz}`, k); assert.equal(t.snapMs, 12 * 3.6e6); }
  assert.throws(() => feedMod.unpackHour(new ArrayBuffer(16)));
  let player = [-750, 750];
  const F = feedMod.start({ staticBase: base, pack: true, getPlayerXZ: () => player, nowMs: () => utc });
  assert.ok(F.busy(), 'busy while the first tiles load');
  for (let i = 0; i < 100 && F.busy(); i++) await new Promise(r => setTimeout(r, 10));
  assert.deepEqual(reqs, [base + '/nsim_h12.bin'], 'one request for the hour pack');
  const c = F.clock(); assert.equal(c.day, 20000); assert.ok(Math.abs(c.hour - 12.04) < 1e-9); assert.equal(c.weekday, 20000 % 7);
  const near = F.segmentsNear(-750, 750, 1500);
  assert.ok(near.length > 50, 'baked tiles have people near City Hall at noon: ' + near.length);
  // static tiles are day 0; times are shifted to the current game day, so people are mid trip, not all parked
  const moving = near.filter(g => g.activity === 'transit').length, at = new Map(near.map(g => [g.id, g.x + ',' + g.z]));
  utc += 1500; // one game minute later
  const moved = F.segmentsNear(-750, 750, 1500).filter(g => at.has(g.id) && at.get(g.id) !== g.x + ',' + g.z).length;
  utc -= 1500;
  assert.ok(moved > 10, 'static tile trips are mid trip on the current game day: ' + moved);
  feedHandle = F;
  const S = create(cap, { dongs, toLL }); S.prep(tiles, 12.5, false);
  assert.ok(S.nsim && S.nsim.pop === false && S.nsim.chunks >= 4, JSON.stringify(S.nsim));
  const people = []; for (const [tx, tz] of tiles) for (let s = 0; s < 4; s++) { const q = S.who(tx, tz, s, 12.5, false, pool); if (q) people.push(q); }
  check(people, 'nsim:');
  // tile change inside the hour: no new request, tiles sliced from the cached pack
  player = [4400, 7600]; // Gangnam station
  await new Promise(r => setTimeout(r, 1150));
  assert.equal(reqs.length, 1, 'no refetch on a tile change ' + reqs); assert.ok(F.segmentsNear(4400, 7600, 1000).length > 0, 'Gangnam tiles from the cached pack');
  // next game hour (90 real seconds later): exactly one more request
  utc += 90000; await new Promise(r => setTimeout(r, 1150)); for (let i = 0; i < 100 && F.busy(); i++) await new Promise(r => setTimeout(r, 10));
  assert.deepEqual(reqs.slice(1), [base + '/nsim_h13.bin'], 'next hour pack'); utc -= 90000;
  F.stop();
  console.log(`ok: flag off untouched; mocked feed -> 12 crowd people from segments; hour packs (1 request per game hour): ${near.length} segments (${moving} on trips, ${moved} moved in one game minute), ${S.nsim.chunks} chunks, ${people.length} people`);
}
