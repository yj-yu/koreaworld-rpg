// Drivers and the player on a straight two lane road (public/traffic-ext/manners.js): flashes, horns, letting in, thanks, crossings.
// The traffic core is replaced by a few lines that keep a gap and obey ag.ease, as src/traffic does. node tests/traffic-manners.mjs
import assert from 'node:assert/strict';
import { createManners, atZebra, lineAt, soft, stopIn, M } from '../public/traffic-ext/manners.js';

const DT = 1 / 30, L = 600;
globalThis.__koopSfx = { cue: () => true };
const edge = o => ({ id: 1, c: 2, L, pts: [0, 0, 0, L], cumLen: [0, L], w: 14, ow: 1, nl: 2, el: -1, v: 2, u: 1, ...o });
// the road runs along +z, so +x is to the left; lane centres lo -1.6 and 1.6 (m to the right)
const LO = [-1.6, 1.6];
function car(order, s, lane, v, e, o) {
  const m = new Float64Array(14); m[0] = s; m[1] = v; m[4] = -LO[lane]; m[6] = s; m[8] = 1;
  return { order, slot: order, kind: 'sedan', active: true, edge: e, lane, lo: LO[lane], motion: m, len: 4.6, wid: 1.9, maxSpeed: 13, spawnN: 1, sig: 0, sigT: 0, honkCd: 0, swT: 0, turn: 0, blockT: 0, _who: -1, _wr: null, otE: null, otL: 0, ease: 999, shy: 0, lamp: 0, ...o };
}
function world(make, player, secs, each) {
  globalThis.__koopHonk = undefined;
  const e = edge(), agents = make(e), st = player, tr = { agents, graph: { lights: [] } }, seen = { lamp: new Map(), minGap: 1e9, horns: [] }, nets = player.nets;
  const man = createManners({ G: () => ({ st, npc: { walkNets: nets || [] } }), onWalk: x => Math.abs(x) > 7 });
  let hk;
  for (let k = 0; k < secs * 30; k++) {
    const now = k * DT;
    each?.(now, st, agents);
    const P = st.mode === 'drive' ? st.car.pos : st.pos;
    for (const a of agents) {
      const m = a.motion; a.honkCd -= DT;
      let to = Math.min(a.maxSpeed, a.ease); a._who = -1; a._wr = null;
      const lead = (s, x, half, wide, who, wr, vl) => { const g = s - m[0] - a.len / 2 - half - 1.6; if (s > m[0] && Math.abs(x - m[4]) < wide && g < 40) { const c = Math.max(0, Math.min(to, g * .9 + vl * .0)); if (c < to) { to = c; a._who = who; a._wr = wr; } } };
      for (const b of agents) if (b !== a) lead(b.motion[6], b.motion[4], b.len / 2, 1.9, 0, b, b.motion[1]);
      lead(P.z, P.x, st.mode === 'drive' ? 2.4 : .5, st.mode === 'drive' ? 2 : 1.95, st.mode === 'drive' ? 3 : 2, null, 0);
      m[1] = Math.max(0, to < m[1] ? m[1] + (to - m[1]) * Math.min(1, 12 * DT) : Math.min(to, m[1] + 2.6 * DT));
      m[0] += m[1] * DT; m[6] = m[0]; a.blockT = to < .3 && a._who > 0 ? a.blockT + DT : 0;
      seen.minGap = Math.min(seen.minGap, Math.abs(P.x - m[4]) < 1.5 ? Math.abs(P.z - m[6]) : 1e9);
    }
    man.update(tr, DT);
    for (const a of agents) for (const b of [1, 8]) if (a.lamp & b) seen.lamp.set(a.order + ':' + b, (seen.lamp.get(a.order + ':' + b) || 0) + 1);
    if (globalThis.__koopHonk !== hk) { hk = globalThis.__koopHonk; seen.horns.push(now); }
  }
  return { ...seen, agents, stat: man.stat, man };
}
const driver = (x, z, yaw, speed) => ({ mode: 'drive', pos: { x, y: 0, z }, yaw: 0, car: { pos: { x, y: 0, z }, yaw, speed } });
const go = (st, vx, vz) => { st.car.pos.x += vx * DT; st.car.pos.z += vz * DT; };
const N = Math.PI; // the car's yaw for driving along +z

// helpers
assert.equal(stopIn(0), 0); assert.ok(soft(10, 0, 3) > 9.7 && soft(1, 5, 3) === 5);
{ const q = lineAt({ pts: [0, 0, 0, 10, 10, 10], cumLen: [0, 10, 20] }, 15); assert.ok(Math.abs(q.x - 5) < 1e-9 && q.tx === 1); }
{ const p = { x: 0, z: 0, ux: 1, uz: 0, w: 5, depth: 2 }; assert.equal(atZebra(p, 6, 0, -1, 0), 1); assert.equal(atZebra(p, 6, 0, 1, 0), 0); assert.equal(atZebra(p, 1, 1, 1, 0), 2); assert.equal(atZebra(p, 9, 0, -1, 0), 0); }

// a far-away player costs nothing and leaves the traffic alone
{ const r = world(e => [car(1, 20, 1, 13, e)], driver(0, 500, N, 0), 5); assert.ok(r.agents[0].ease === 999 && !r.agents[0].lamp && !r.man.near.length); }

// Wrong way: they flash, sound the horn and stop short.
{
  const r = world(e => [car(1, 20, 1, 13, e), car(2, 5, 1, 13, e)], driver(-1.6, 200, 0, 10), 9, (t, st) => { if (st.car.pos.z > 128) go(st, 0, -10); });
  assert.ok(r.lamp.get('1:8') > 5 && r.horns.length >= 1 && r.horns.length <= 3 && r.stat.wrongWay >= 1, JSON.stringify([...r.lamp, r.horns]));
  assert.ok(r.minGap > 5, `nose to nose at ${r.minGap}`);
}
// The same road the right way round: nobody minds.
{ const r = world(e => [car(1, 20, 1, 11, e)], driver(-1.6, 60, N, 12), 12, (t, st) => go(st, 0, 12)); assert.ok(!r.lamp.size && !r.horns.length); }

// Drifting in from the next lane: most make room, a few do not, nobody is hit
{
  let yes = 0, no = 0;
  for (let k = 0; k < 40; k++) {
    const r = world(e => [car(k, 20, 1, 12, e)], driver(1.6, 32, N, 11), 7, (t, st) => go(st, t > 1 && st.car.pos.x > -1.6 ? -.8 : 0, 11));
    yes += r.stat.letIn; no += r.stat.refused; assert.ok(r.minGap > 5, `gap ${r.minGap} for driver ${k}`);
  }
  assert.ok(yes >= 26 && no >= 3 && yes + no <= 44, `let in ${yes}, refused ${no}`);
}
// Swerving in right in front of a moving car: brake lamps are the core's, the long horn and the flash are ours.
{ const r = world(e => [car(3, 20, 1, 13, e)], driver(1.6, 28.5, N, 9), 4, (t, st) => go(st, t > .5 && st.car.pos.x > -1.6 ? -5 : 0, 9)); assert.ok(r.stat.cutOff === 1 && r.horns.length === 1 && r.lamp.get('3:8') > 3); }

// Crawling: a flash, then they go round. A held-up player is left in peace.
{
  const r = world(e => [car(5, 20, 1, 12, e)], driver(-1.6, 45, N, 4), 18, (t, st) => go(st, 0, 4));
  assert.ok(r.lamp.get('5:8') > 5 && r.stat.overtakes >= 1 && r.agents[0].otL === 0);
  const q = world(e => [car(5, 20, 1, 12, e), car(6, 52, 1, 4, e, { maxSpeed: 4 })], driver(-1.6, 40, N, 4), 18, (t, st) => go(st, 0, 4));
  assert.ok(!q.lamp.get('5:8') && !q.horns.length);
}
// A car that comes in ahead of a player who eased off says thank you with the hazard lamps, two or three blinks long.
{
  let thanks = 0;
  for (let k = 0; k < 20; k++) {
    const r = world(e => [car(k, 60, 0, 10, e, { maxSpeed: 10 })], driver(-1.6, 48, N, 11), 8, (t, st, [a]) => { go(st, 0, t > 1 ? 9 : 11); if (t > 2) { a.lane = 1; a.motion[4] = Math.max(-1.6, a.motion[4] - .8 * DT * 1.5); } });
    thanks += r.stat.thanks; const n = r.lamp.get(k + ':1') || 0; assert.ok(n === 0 || n >= 50 && n <= 62, `${n} frames`);
  }
  assert.ok(thanks >= 13 && thanks < 20, `${thanks} of 20`);
}
// On foot in the road: they slow early, stop, and half of them wave.
{
  let waves = 0;
  for (let k = 0; k < 20; k++) {
    let v25 = 99;
    const r = world(e => [car(k, 20, 1, 13, e)], { mode: 'walk', pos: { x: -1.6, y: 0, z: 90 }, yaw: 0 }, 11, (t, st, [a]) => { if (90 - a.motion[6] < 14 && v25 > 90) v25 = a.motion[1]; });
    waves += r.stat.waves; assert.ok(r.minGap > 3.4 && v25 < 9, `${r.minGap} m, ${v25} m/s at 14 m`);
  }
  assert.ok(waves >= 5 && waves <= 15, `${waves} of 20 waved`);
}
// Waiting at a crossing without lights: stop before the paint. Looking the other way: nobody stops.
{
  const nets = [{ bars: [{ x: 0, z: 120, ux: 1, uz: 0, w: 7, depth: 2 }] }];
  let stop = 0;
  for (let k = 0; k < 20; k++) {
    const r = world(e => [car(k, 20, 1, 13, e)], { mode: 'walk', pos: { x: -8.2, y: 0, z: 120 }, yaw: Math.PI / 2, nets }, 11);
    if (r.stat.zebra) { stop++; const m = r.agents[0].motion; assert.ok(m[1] < .2 && m[6] < 117 && m[6] > 111, `at ${m[6]}`); } else assert.ok(r.agents[0].motion[6] > 120);
  }
  assert.ok(stop >= 15, `${stop} of 20 stopped`);
  assert.equal(world(e => [car(1, 20, 1, 13, e)], { mode: 'walk', pos: { x: -8.2, y: 0, z: 120 }, yaw: -Math.PI / 2, nets }, 9).stat.zebra, 0);
}
// Never a concert: ten angry drivers, and still seconds between two horns
{
  const r = world(e => Array.from({ length: 10 }, (_, i) => car(i, 10 + i * 9, i & 1, 12, e)), driver(-1.6, 190, 0, 9), 20, (t, st) => { if (st.car.pos.z > 80) go(st, Math.sin(t) * 2, -9); });
  for (let i = 1; i < r.horns.length; i++) assert.ok(r.horns[i] - r.horns[i - 1] >= M.hornUrgent - DT, `${r.horns}`);
  assert.ok(r.horns.length <= 8, `${r.horns.length} horns in 20 s`);
}
// Flying off gives everybody their speed back.
{ const r = world(e => [car(1, 20, 1, 13, e)], { mode: 'walk', pos: { x: -1.6, y: 0, z: 40 }, yaw: 0 }, 5, (t, st) => { if (t > 4) st.mode = 'fly'; }); assert.ok(r.agents[0].ease === 999 && !r.agents[0].shy); }
console.log('[PASS] traffic-manners');
