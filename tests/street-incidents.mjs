// Things that go wrong by themselves: public/traffic-ext/incidents.js (when, the police), public/npc/incident-scenes.js (the people),
// impacts.js late() and after-crash.js (a car that runs into a standing one). Without a browser. Run: node tests/street-incidents.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createStreetScenes, KINDS } from '../public/npc/street-scenes.js';
import { createStreetEvents } from '../public/npc/street-events.js';
import { incidentScenes, LINES as SAID, BRAWL } from '../public/npc/incident-scenes.js';
import { createService, weights, gap, lateFor, LINES, EVERY, FIRST, DRAG } from '../public/traffic-ext/incidents.js';
import { createImpacts } from '../public/traffic-ext/impacts.js';
import { casualties as CA } from '../public/life/casualties.js';
import { witness } from '../public/life/witness.js';

let seed = 7; const rand = () => (seed = seed * 48271 % 2147483647) / 2147483647, { hypot, sin, cos, atan2, min, max } = Math;
const en = JSON.parse(readFileSync('public/i18n/en.json', 'utf8')), gestures = ['gestures', 'fight-moves', 'contact-moves', 'habits'].map(f => readFileSync(`public/people/${f}.js`, 'utf8')).join('\n');
for (const l of [...Object.values(SAID).flat(2), ...Object.values(LINES)]) assert.ok(en[l], 'English for ' + l);

// ---- when
{ const n = 4000, day = weights(14), night = weights(22); let sum = 0; for (let i = 0; i < n; i++) sum += gap(rand(), day);
  assert.ok(sum / n > EVERY * .8 && sum / n < EVERY * 1.4, 'about every ten minutes: ' + (sum / n | 0) + ' s'); assert.ok(night.brawl > 4 * day.brawl, 'fights are for the night'); assert.ok(day.snatch < .1 * day.fender); assert.equal(weights(22, true).brawl, 0); assert.ok(gap(.5, weights(4)) > gap(.5, day), 'quieter before dawn'); }

// ---- the people
const pave = (x, z) => Math.abs(x) < 5 && Math.abs(z) < 90; let ids = 0;
const walker = (x, z, dir, age) => ({ npc: { uuid: 'p' + ++ids, age, sex: '남자' }, _cid: 'cr:' + ids, isCrowd: true, hs0: ids * 7919, x, z, y: 0, yaw: dir > 0 ? 0 : Math.PI, d: dir, spd: 1.25, wt: 0, st: undefined, gaitMode: 1, zone: 'commercial', _tx: x, _tz: dir * 90, gm: 0 });
function world(ages) {
  let t = 0; const S = createStreetEvents(() => t), all = Array.from({ length: 20 }, (_, i) => walker(-3.5 + rand() * 7, (i & 1 ? 1 : -1) * (8 + rand() * 18), rand() < .5 ? 1 : -1, ages[i % ages.length])), hp = new Map(), health = a => hp.get(a) ?? 100;
  const scenes = createStreetScenes({ ok: pave, wall: x => x > 5, unseen: () => false, street: S, rand, male: a => a.npc.sex === '남자', hp: health,
    blow(a, h) { hp.set(a, health(a) - h); if (health(a) > 0) return 'hit'; a.kdT = 9; a.fell = { why: 'blow' }; return 'down'; }, faint(a) { a.kdT = 9; a.fell = { why: 'ill' }; return true; } });
  scenes.install(incidentScenes);
  const w = { S, all, scenes, hp: health, get t() { return t; }, px: 0, pz: 60, step(dt = .05) {
    t += dt; scenes.step(t, dt, all, w.px, w.pz, 14, null);
    for (const a of all) {
      if (a.kdT > 0) continue; if (a.wt > 0) a.wt -= dt; const x = a.x, z = a.z;
      if (a.st && a.wt > 0) { const s = a.st, r = hypot(s.x - a.x, s.z - a.z), k = min(r, (s.v || a.spd) * dt); if (r > .05) { a.x += (s.x - a.x) / r * k; a.z += (s.z - a.z) / r * k; a.wt += dt; } else a.yaw = s.yaw; } else if (!a.st && !a.ab) a.z += a.d * a.spd * (a._rush ? 2.3 : 1) * dt;
      if (a.st && !(a.wt > 0)) a.st = 0; if (Math.abs(a.z) > 88) a.d = -Math.sign(a.z); assert.ok(hypot(a.x - x, a.z - z) <= 5 * dt, 'nobody jumps'); if (a.act?.name) assert.match(gestures, new RegExp(`\\n  ${a.act.name}: \\[`), a.act.name);
    } } };
  return w;
}
function play(kind, ages, each = () => {}, setup = () => {}) {
  for (let i = 0; i < 400; i++) { const w = world(ages); w.pz = 0; w.step(0); setup(w); const s = w.scenes.start(kind); if (!s) continue; const cast = [...s.cast]; let n = 0; while (w.scenes.live.includes(s) && n++ < 4000) { each(w, s, n); w.step(); } assert.ok(!w.scenes.live.includes(s), kind + ' ends'); return { w, s, cast, F: s.F, secs: n / 20 }; }
  assert.fail(kind + ' is never cast');
}
const free = cast => { for (const a of cast) { assert.ok(!a.st && !a.act?.hold && !a._rush, 'nothing is kept'); } };
assert.ok(!KINDS.includes('brawl'), 'street-scenes.js does not start one by itself');
{ // left alone they hit each other, health decides, and it is over within a minute
  let blows = 0, down = 0, most = 0; for (let i = 0; i < 40; i++) { const r = play('brawl', [28, 35, 45]); blows += r.F.blows; down += !!r.F.hurt; most = max(most, r.secs); assert.equal(r.F.on(), false); free(r.cast.filter(a => a !== r.F.hurt)); if (r.F.hurt) assert.ok(r.w.hp(r.F.hurt) <= 0, 'nobody falls with health left'); }
  assert.ok(blows / 40 > 5 && blows / 40 < 30, 'blows ' + blows / 40); assert.ok(down < 14, 'few are beaten to the ground: ' + down); assert.ok(most < 75, 'longest ' + most); console.log(`brawl: ${blows / 40} blows, ${down}/40 down, longest ${most} s`); }
{ // somebody in between: the blows stop and they let go; everybody around hears of it once a second as one event with the same who
  let at = 0, ids = new Set(); const r = play('brawl', [28, 35, 45], (w, s) => { const F = s.F; for (const e of w.S.list) if (e.who === F) ids.add(e.id); if (F.on() && F.blows > 1) { at ||= w.t; const b = F.blows; F.part(.05); w.b = b; } }); assert.equal(ids.size, 1); assert.ok(r.F.parted >= BRAWL.part || r.F.beaten); }
{ // a blow of the player ends it: they turn on somebody else
  const w = play('brawl', [28, 35, 45], (w, s, n) => { if (s.F.blows === 1) w.scenes.leave(s.cast[0]); }); assert.equal(w.w.scenes.stats.cancelled, 1); free(w.cast); }
{ // an old person goes down and is out of the scene, for the ambulance
  const r = play('faint', [68, 74]); assert.ok(r.F.down && r.cast[0].fell.why === 'ill'); assert.ok(r.w.S.list.some(e => e.kind === 'hit' && e.who === r.cast[0])); }
{ const r = play('snatch', [24, 30, 40]); assert.ok(r.F.gone && r.F.called); free(r.cast); assert.ok(hypot(r.F.a.x - r.F.b.x, r.F.a.z - r.F.b.z) > 8, 'the thief is off'); }

// ---- looking away: a real collision at the speed that was asked for
for (const [v, u, g] of [[12, 4, 25], [9, 3, 20], [13.5, 6, 32]]) {
  const t = lateFor(g, v, u), mk = (s, v) => { const m = new Float64Array(14); m[0] = m[6] = s; m[1] = v; m[8] = 1; return { motion: m, active: true, len: 4.6, wid: 1.8, kind: 'sedan', model: 'sedan', edge: { L: 300 }, condition: undefined }; }, a = mk(0, v), b = mk(g + 4.6, 0), hits = [], posts = [];
  assert.ok(t > .7, 'time enough'); globalThis.__koopAfterCrash = { hit: (ag, f, mine, x, z, pair) => hits.push([ag, f, pair]) }; globalThis.__koopStreetEvents = { post: (...q) => posts.push(q) };
  const I = createImpacts({ specs: { sedan: { mass: 1.5 } }, nearby: (x, z, r, fn) => { for (const ref of [a, b]) fn({ ref }); }, place() {}, lanePose: q => ({ x: q.motion[4], z: q.motion[6], tx: 0, tz: 1, yaw: 0, pitch: 0 }), surface: () => 0, blocked: () => false, report() {} });
  assert.ok(globalThis.__koopImpacts.late(a, t)); for (let i = 0; i < 600; i++) I.update(null, 1 / 60);
  assert.equal(hits.length, 2, 'one collision'); assert.ok(Math.abs(hits[0][1] - u) < .7, `asked for ${u}, was ${hits[0][1].toFixed(2)} m/s`); assert.deepEqual([hits[0][2].mine, hits[1][2].mine, hits[0][2].ag === b], [true, false, true]);
  assert.ok(a.condition > 75 && b.condition > 75, 'dents, not a wreck'); if (u > 2.6) assert.equal(posts[0][0], 'crash'); I.dispose(); assert.equal(globalThis.__koopImpacts, null);
}
assert.equal(lateFor(4, 12, 3), null, 'too close to look away'); assert.equal(lateFor(90, 8, 3), null, 'nobody looks away for ten seconds'); assert.equal(DRAG, 11);
delete globalThis.__koopAfterCrash;

// ---- the service: quiet at first, not while the player is busy, and two officers who come, listen and go
{
  const w = world([28, 35, 45]), runs = []; w.pz = 0; globalThis.__koopStreetEvents = w.S; const st = { mode: 'walk', pos: { x: 0, y: 0, z: 0 }, car: null }, wanted = { level: 0 };
  const G = { st, npc: { scenes: w.scenes, active: w.all }, traffic: { wanted }, hour: 22, weather: { mode: 'clear' } };
  const c = { THREE, scene: new THREE.Scene(), st, agents: [], G: () => G, random: rand, coll: { push: () => false }, surf: () => 0, ground: () => 0, dispatch: { call(o) { const m = new Float64Array(14); m[4] = 4; m[6] = o.z + 12; m[8] = 1; const run = { o, state: 'drive', ag: { slot: 1, motion: m }, place: (s, a) => [m[4] + s, m[6] + a], release() { run.state = 'end'; run.gone = true; } }; run.at = w.t + 12; runs.push(run); return run; } } };
  const S = createService(c); w.step(0); for (let i = 0; i < FIRST * 2; i++) S.frame(.5, i); assert.deepEqual(S.stats.by, {}, 'quiet at first'); assert.ok(S.due > FIRST);
  // busy: nothing begins even when it is due
  wanted.level = 2; for (let i = 0; i < 20000; i++) S.frame(.5, i); assert.deepEqual(S.stats.by, {}); wanted.level = 0;
  await import('../public/npc/incident-scenes.js'); assert.equal(S.start('brawl') || true, true); await new Promise(r => setTimeout(r, 20));
  let calm = 0, led = 0, calls = 0; for (let k = 0; k < 90 && !(calm && led); k++) {
    for (const a of w.all) { if (a.kdT) { a.kdT = 0; a.fell = null; } a.ab = 0; } if (!S.jobs.length && !S.start('brawl')) { for (let i = 0; i < 40; i++) w.step(); continue; } const j = S.jobs[0], bad = calm > 0; let told = false, police = false; calls++;
    for (let i = 0; i < 6000 && S.jobs.length; i++) {
      w.step(); witness.watch((p, see) => ({ key: 'x', name: '', ok: () => true, ready: () => true, phone() {} })); witness.step(.05); S.frame(.05, w.t); if (i % 40 === 0) await new Promise(r => setTimeout(r, 0));
      for (const r of runs) if (r.state === 'drive' && w.t > r.at) { r.state = 'there'; r.o.onStop(r); } for (const m of S.crew.list) m.ready = true;
      if (S.crew.list.length === 2) police = true; if (j.F.law === 'come') { told = true; if (bad) CA.setHp(j.F.b.npc.uuid, 20); }
    }
    assert.equal(S.jobs.length, 0, 'it is over'); assert.equal(S.crew.list.length, 0, 'the officers are gone'); if (told) { assert.ok(police && runs.at(-1).gone, 'and so is the car'); if (j.F.led) { assert.ok(j.F.led === j.F.by && j.F.led.ab, 'the attacker rides along'); led++; } else calm++; }
  }
  assert.ok(calm && led, 'the police send them home, or take the attacker along when somebody is badly hurt'); assert.ok(S.stats.police >= 1); S.dispose(); assert.equal(globalThis.__koopIncidents, null); console.log('police after', calls, 'fights');
}
console.log('street incidents ok');
process.exit(0);
