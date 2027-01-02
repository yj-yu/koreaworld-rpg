// 플레이어가 탄 택시는 총알택시다(public/traffic-ext/called-taxi.js, rush.js ag.wild): 사이렌 없이 가장 빠르게, 신호를 무시하고 앞차를 피해 간다.
// 실제 서울대입구 길과 교통에서 같은 곳까지 보통 택시와 견준다. node tests/bullet-taxi.mjs
// The taxi the player rides races: no siren, top speed, through red lights, round the other cars. Compared with an ordinary taxi on real roads.
import assert from 'node:assert/strict';
import { topSpeed, wildSpeed } from '../public/traffic-ext/rush.js';
import { sirenOf } from '../public/sfx/sfx.js';
import { realTraffic } from './helpers/real-traffic.mjs';

for (const [w, c] of [[24, 0], [18, 2], [9, 3], [5, 5]]) assert.ok(wildSpeed(w, c) >= topSpeed(w, c, 5), `no slower than an ambulance on a ${w} m road`);

const [X, Z] = [-2185, 9373], TO = [[1100, -300], [-1200, -600], [600, 900]];
// realTraffic supplies a document. Without a fixed fleet, wall-clock time
// on a busy runner changes the traffic during the same 30 Hz journey.
// Use the full base fleet, like riot-bus. Device scaling has its own test.
globalThis.__koopDevTraffic = globalThis.__koopTrafficX = 0;
const { traffic: T, st, run, tick, overlap } = await realTraffic([[X, Z]]);
async function trip([dx, dz], rush) {
  st.pos.set(X + 14, 0, Z + 14); T.onTeleport(st.pos); run(300);
  for (let k = 0; k < 200 && !T.dispatch; k++) { await tick(20); run(1); }
  let r = null, done = '';
  for (let k = 0; k < 60 && !r; k++) { r = T.dispatch.call({ kind: 'taxi', x: X, z: Z, y: 0, along: 0, reach: 250, wide: 400, far: 60, onEnd: (_, w) => { done ||= w; } }); await tick(2); run(15); }
  assert.ok(r, T.dispatch.why); const a = r.ag, m = a.motion;
  for (let n = 0; r.state === 'drive' && n < 30 * 200; n++) { run(1); assert.ok(!a.wild, 'it comes to the player like any taxi'); if (n % 30 === 0) await tick(1); }
  const { activeCars, devK } = T.stats();
  assert.equal(devK, 1, 'the base fleet should stay at full strength');
  if (r.state !== 'there') {
    console.log('pickup blocked', { dx, dz, state: r.state, activeCars });
    r.cancel();
    return null;
  }
  r.goTo({ x: X + dx, z: Z + dz }, { along: 0, reach: 160, siren: false, rush, onStop: () => { done ||= 'there'; }, onFail: (_, w) => { done ||= w; } });
  st.seat = {}; // called-taxi.js seats the player
  // Track the longest continuous contact. Keep counting every overlapping
  // pair, including several vehicles in the same frame, in the original limit.
  const contacts = new Map();
  let longest;
  let t = 0, path = 0, top = 0, touch = 0, [px, pz] = [m[4], m[6]];
  for (let n = 0; !done && n < 30 * 600; n++) {
    st.pos.set(m[4] - m[7] * .9 - m[8] * .4, m[5], m[6] - m[8] * .9 + m[7] * .4); run(1); // 오른쪽 뒷자리
    t += 1 / 30; path += Math.hypot(m[4] - px, m[6] - pz); [px, pz] = [m[4], m[6]]; top = Math.max(top, m[1]);
    assert.equal(!!a.wild, rush && !done, 'it races until it stands'); assert.equal(sirenOf(a), null, 'no siren');
    for (const b of T.agents) if (b !== a && b.active && b.edge && !b.edge.ys && Math.hypot(b.motion[4] - m[4], b.motion[6] - m[6]) < 14 && overlap(a, b) > .15) {
      touch++;
      let hit = contacts.get(b);
      if (!hit || hit.last !== n - 1 || hit.spawn !== b.spawnN) {
        hit = { start: n, slot: b.slot, spawn: b.spawnN, kind: b.kind, edge: a.edge?.id, other: b.edge.id, frames: 0 };
        contacts.set(b, hit);
      }
      hit.last = n; hit.frames++;
      if (!longest || hit.frames > longest.frames) longest = hit;
    }
  }
  st.seat = null; r.release({ siren: false, home: false }); run(5); assert.ok(!a.wild && !a.sr, 'an ordinary taxi again afterwards');
  console.log(`${rush ? 'racing ' : 'calm   '} ${done}: ${path.toFixed(0)} m in ${t.toFixed(0)} s, ${(path / t * 3.6).toFixed(0)} km/h, top ${(top * 3.6).toFixed(0)}, touching ${touch} frames`);
  if (longest) console.log('longest contact', { dx, dz, activeCars, ...longest });
  return { path, t, top, touch, ok: done === 'there' };
}
// 교통은 매번 다르다: 한 번이 아니라 여러 길을 모아 본다
const fast = []; for (const to of TO) { const q = await trip(to, true); if (q) fast.push(q); }
const calm = await trip(TO[2], false);
const sum = (L, k) => L.reduce((n, q) => n + q[k], 0), ran = fast.filter(q => q.ok), kmh = sum(fast, 'path') / sum(fast, 't') * 3.6;
assert.ok(ran.length && ran.length >= fast.length - 1, `arrives (${ran.length} of ${fast.length})`); assert.ok(kmh > 28, `${kmh.toFixed(0)} km/h on average`);
assert.ok(Math.max(...fast.map(q => q.top)) > 28, 'over 100 km/h on a big road');
if (calm) { assert.ok(calm.top < 20, 'an ordinary taxi keeps to its pace'); assert.ok(kmh > calm.path / calm.t * 3.6 * 1.25, 'and is much slower'); }
assert.ok(sum(fast, 'touch') < sum(fast, 't') * 30 * .02, `goes round the others: ${sum(fast, 'touch')} frames touching`);
console.log(`[PASS] bullet taxi: ${kmh.toFixed(0)} km/h on average`);
process.exit(0);
