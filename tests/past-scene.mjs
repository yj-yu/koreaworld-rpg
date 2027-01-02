// Cars get past a blocked spot: over the centre line, with a wheel on the pavement, both directions in turn, never through each other.
// (On a road with one lane each way a wreck and the police round it used to stop every car behind them for good.) node tests/past-scene.mjs
import assert from 'node:assert/strict';
const { gapFor, createService } = await import('../public/traffic-ext/past-scene.js');

// ---- where a car fits beside what blocks the road ----
const road = [-4, 4, 1.5, 1.5];
assert.equal(gapFor(road, 5, 6, -1, 2, .95), 2, 'an open own lane is kept');
assert.ok(Math.abs(gapFor(road, 1, 3, -1, 2, .95) + .35) < 1e-9, 'moves over just enough to the left');
assert.ok(gapFor(road, -2, 1.5, -1, 2, .95) < -4 + .95, 'too narrow: a wheel goes on the pavement');
assert.ok(gapFor(road, -2, 1.5, -1, 2, .95) >= -4 - 1.5 + .95 - 1e-9, 'but no further than the pavement allows');
assert.equal(gapFor([-4, 4, 0, 0], -3, 3, -1, 2, .95), null, 'no room at all: waits');
assert.ok(gapFor(road, -3, 0, 1, 0, .95) >= .95, 'and to the right of something on the left');

// ---- a straight road, one lane each way, a wreck in the northbound lane ----
const DT = 1 / 30, L = 260, AT = 130;
function world({ half = 4, north = 6, south = 6, pave = true, every = 5, stranded, blocks = [[AT, 2]] }) {
  const edge = (id, u, v, d) => ({ id, u, v, c: 1, w: half * 2, el: -1, L, pts: d > 0 ? [0, 0, 0, L] : [0, L, 0, 0], dx0: 0, dz0: d, dx1: 0, dz1: d, d });
  const N = edge(0, 0, 1, 1), S = edge(1, 1, 0, -1), agents = [], events = [];
  const sample = (e, p, o) => { const s = p[0]; o[0] = 0; o[1] = e.d > 0 ? s : L - s; o[2] = 0; o[3] = e.d; };
  const pose = a => { const m = a.motion, e = a.edge; m[4] = -e.d * a.lo; m[6] = e.d > 0 ? m[0] : L - m[0]; m[7] = 0; m[8] = e.d; m[9] = e.d > 0 ? 0 : Math.PI; };
  const car = (e, s, o = {}) => { const m = new Float64Array(14); m[0] = s; m[1] = 9; const a = { slot: agents.length, kind: 'sedan', active: true, spawnN: 1, edge: e, lane: 0, lo: 2, len: 4.6, wid: 1.9, motion: m, condition: 100, turn: 0, ...o }; pose(a); agents.push(a); return a; };
  const scene = { x: -2, z: AT, shut: null, hold: false };
  const wrecks = blocks.map(([s, lo, wid = 1.9]) => { const a = car(N, s, { condition: 0, lo, wid }); a.motion[1] = 0; return a; });
  const service = createService({ G: () => ({ weather: { winter: { stranded } } }), st: { pos: { x: 8, y: 0, z: AT }, mode: 'walk' }, agents, dispatch: { runs: [], services: [{ wrecks: () => [], scene }] }, eachNear: (x, z, f) => { f(N); f(S); }, sample, surf: () => 0,
    laneCount: () => 1, laneOffset: () => 2, laneMin: () => -half + .3, laneRight: () => half, coll: { kindAt: x => Math.abs(x) <= half ? 1 : 2, push: () => pave ? null : [0, 0] } });
  const ends = { n: 0, s: 0 }, log = { left: 0, touch: 0, beside: 0 }; let sent = [0, 0];
  const overlap = (a, b) => Math.min((a.len + b.len) / 2 - Math.abs(a.motion[6] - b.motion[6]), (a.wid + b.wid) / 2 - Math.abs(a.motion[4] - b.motion[4]));
  return { agents, scene, service, log, ends, block(s) { car(N, s, { condition: 0, lo: 2 }).motion[1] = 0; }, run(secs, each) {
    for (let k = 0; k < secs * 30; k++) {
      const t = k * DT; [[N, north], [S, south]].forEach(([e, n], i) => { if (sent[i] < n && t >= sent[i] * every && !agents.some(a => a.active && a.edge === e && a.motion[0] < 9)) { car(e, 0); sent[i]++; } });
      service.frame(DT, t); each?.(t);
      for (const a of agents) {
        const m = a.motion; if (!a.active || a.condition === 0) continue; if (a.yard) { a.yard.drive(a, m, DT); continue; }
        // plain traffic: keep the lane, stop behind whatever stands in it
        let gap = 99; for (const b of agents) if (b !== a && b.active) { const d = (b.motion[6] - m[6]) * a.edge.d; if (d > 0 && Math.abs(b.motion[4] - m[4]) < (a.wid + b.wid) / 2) gap = Math.min(gap, d - (a.len + b.len) / 2 - 2); }
        m[1] = Math.min(m[1] + 1.8 * DT, 9, Math.sqrt(2 * 3 * Math.max(0, gap))); m[0] += m[1] * DT; a.lo += Math.max(-DT, Math.min(DT, 2 - a.lo)); pose(a);
        if (m[0] > L - 1) { a.active = false; ends[a.edge === N ? 'n' : 's']++; }
      }
      const V = agents.filter(a => a.active); for (const a of V) { if (a.edge === N && a.condition) log.left = Math.min(log.left, a.lo); for (const b of V) if (a.slot < b.slot && overlap(a, b) > .15) log.touch++; }
      const by = d => V.some(a => a.condition && a.edge.d === d && Math.abs(a.motion[6] - AT) < 4); if (by(1) && by(-1)) log.beside++;
    }
    return this;
  }, wrecks };
}

{ const w = world({ south: 0 }).run(75); assert.equal(w.ends.n, 6, 'cars pass the wreck over the centre line'); assert.ok(w.log.left < -.2 && w.log.left > -3.1, 'no further left than needed'); assert.equal(w.log.touch, 0); assert.ok(w.agents.every(a => !a.yard), 'and are given back to the traffic'); assert.equal(w.service.zones[0].cars.size, 0); }
{ const w = world({}).run(130); assert.deepEqual(w.ends, { n: 6, s: 6 }, 'both directions get through'); assert.equal(w.log.touch, 0, 'without touching'); assert.equal(w.log.beside, 0, 'and take turns beside the wreck'); assert.ok(w.service.stats.turns >= 2); }
{ const w = world({ half: 3.2, blocks: [[AT, 0, 2.4]] }).run(150); assert.deepEqual(w.ends, { n: 6, s: 6 }, 'a narrow road: over the pavement'); assert.ok(w.service.stats.kerb > 0); assert.equal(w.log.touch, 0); }
{ const w = world({ half: 3.2, blocks: [[AT, 0, 2.4]], pave: false, south: 0 }).run(60); assert.equal(w.ends.n, 0, 'walls along the road: nobody squeezes through'); assert.equal(w.log.touch, 0); }
{ // the tow truck is backing up: nobody goes in, then all go on
  const w = world({ south: 0 }); w.scene.hold = true; w.run(40); assert.equal(w.ends.n, 0, 'held while the tow truck moves'); assert.equal(w.log.touch, 0); w.scene.hold = false; w.run(60); assert.equal(w.ends.n, 6, 'and released afterwards'); }
{ // the wreck is taken away while cars wait or pass
  const w = world({}); w.run(24); w.wrecks[0].active = false; w.run(60); assert.equal(w.service.zones.length, 0, 'no wreck, no zone'); assert.ok(w.agents.every(a => !a.yard)); assert.deepEqual(w.ends, { n: 6, s: 6 }); }
{ // given back in its own lane, not astride the centre line where it would stop oncoming cars at the next light
  const w = world({ south: 0 }), held = new Set(); let back = 0; w.run(75, () => { for (const a of w.agents) if (a.yard) held.add(a); else if (held.delete(a) && a.active) { back++; assert.ok(Math.abs(a.lo - 2) < .6, `given back ${(2 - a.lo).toFixed(1)} m off its lane`); } }); assert.equal(back, 6); }
{ // a second vehicle stops behind the queue: the cars caught between the two get out, and both directions go on
  const w = world({}); let put = false; w.run(170, () => { const S = w.agents.filter(a => a.active && a.yard && a.edge.d > 0 && a.motion[0] < AT - 6).map(a => a.motion[0]); if (!put && S.length > 1) { put = true; w.block(Math.min(...S) - 9); } }); assert.ok(put); assert.deepEqual(w.ends, { n: 6, s: 6 }, 'nobody stays caught'); assert.equal(w.log.touch, 0); }
{ // nothing in the way: the traffic is left alone
  const w = world({ blocks: [] }); let took = 0; w.run(60, () => { took += w.agents.filter(a => a.yard).length; }); assert.equal(took, 0); assert.deepEqual(w.ends, { n: 6, s: 6 }); }
// A tow arriving up the road used to drive the stranded car
// past the truck via the bypass controller, even with its own pedal stopped.
{
  let held = true;
  const w = world({ north: 0, south: 0, stranded: a => held && a.slot === 1, blocks: [[AT, 2], [AT - 10, 2]] });
  const [truck, target] = w.wrecks;
  Object.assign(truck, { condition: 100, kind: 'tow', em: { state: 'there' } });
  target.condition = 100;
  for (let n = 0; n < 240; n++) w.service.frame(DT);
  assert.ok(!target.yard, 'cannot drive around the tow during service');
  held = false;
  for (let n = 0; n < 30; n++) w.service.frame(DT);
  assert.ok(target.yard, 'ordinary passing resumes after release');
  w.service.dispose();
}
console.log('✓ past-scene: over the centre line, on the pavement, in turn, held and released');
