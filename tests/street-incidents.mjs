// Things that go wrong by themselves: public/traffic-ext/incidents.js (when, the police), public/npc/incident-scenes.js (the people),
// impacts.js late() and after-crash.js (a car that runs into a standing one). Without a browser. Run: node tests/street-incidents.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createStreetScenes, KINDS } from '../public/npc/street-scenes.js';
import { meetStride, turnStride } from '../public/npc/gait.js';
import { createStreetEvents } from '../public/npc/street-events.js';
import { incidentScenes, LINES as SAID, BRAWL } from '../public/npc/incident-scenes.js';
import { LINES as TOLD } from '../public/npc/incident-people.js';
import { createWear, SLOW } from '../public/traffic-ext/vehicle-wear.js';
import { createService, weights, gap, varied, sum as total, lateFor, LINES, EVERY, FIRST, DRAG } from '../public/traffic-ext/incidents.js';
import { createImpacts } from '../public/traffic-ext/impacts.js';
import { casualties as CA } from '../public/life/casualties.js';
import { witness } from '../public/life/witness.js';

let seed = 7; const rand = () => (seed = seed * 48271 % 2147483647) / 2147483647, { hypot, sin, cos, atan2, min, max } = Math;
const en = JSON.parse(readFileSync('public/i18n/en.json', 'utf8')), gestures = ['gestures', 'fight-moves', 'contact-moves', 'habits'].map(f => readFileSync(`public/people/${f}.js`, 'utf8')).join('\n');
for (const l of [...Object.values(SAID).flat(2), ...Object.values(LINES).flat(), ...Object.values(TOLD).flat()]) assert.ok(en[l], 'English for ' + l);

// ---- when
{ const n = 4000, day = weights(14), night = weights(22); let sum = 0; for (let i = 0; i < n; i++) sum += gap(rand(), day);
  assert.ok(sum / n > EVERY * .8 && sum / n < EVERY * 1.4, 'about every ten minutes: ' + (sum / n | 0) + ' s'); assert.ok(night.brawl > 4 * day.brawl, 'fights are for the night'); assert.ok(day.snatch < .1 * day.fender); assert.equal(weights(22, true).brawl, 0); assert.ok(gap(.5, weights(4)) > gap(.5, day), 'quieter before dawn');
  assert.ok(night.drunk > 8 * day.drunk && !night.child, 'drunk people at night, no small children alone then'); assert.ok(weights(14, true, true).slip > 3 * day.slip && weights(14, true).scooter > day.scooter, 'ice and rain'); assert.ok(day.carfire < .02 * total(day), 'a car on fire is rare');
  const v = varied(day, ['fender', 'child']); assert.equal(v.fender, 0); assert.equal(v.child, day.child / 4); assert.equal(v.slip, day.slip); }

// ---- the people
const pave = (x, z) => Math.abs(x) < 5 && Math.abs(z) < 90; let ids = 0;
const walker = (x, z, dir, age) => ({ npc: { uuid: 'p' + ++ids, age, sex: '남자' }, _cid: 'cr:' + ids, isCrowd: true, hs0: ids * 7919, x, z, y: 0, yaw: dir > 0 ? 0 : Math.PI, d: dir, spd: 1.25, wt: 0, st: undefined, gaitMode: 1, zone: 'commercial', _tx: x, _tz: dir * 90, gm: 0 });
function world(ages, more) {
  let t = 0; const S = createStreetEvents(() => t), all = Array.from({ length: 20 }, (_, i) => walker(-3.5 + rand() * 7, (i & 1 ? 1 : -1) * (8 + rand() * 18), rand() < .5 ? 1 : -1, ages[i % ages.length])), hp = new Map(), health = a => hp.get(a) ?? 100;
  const scenes = createStreetScenes({ ok: pave, wall: x => x > 5, unseen: () => false, street: S, rand, male: a => a.npc.sex === '남자', hp: health,
    blow(a, h) { hp.set(a, health(a) - h); if (health(a) > 0) return 'hit'; a.kdT = 9; a.fell = { why: 'blow' }; return 'down'; }, faint(a, why = 'ill') { a.kdT = 9; a.fell = { why }; return true; }, ...more });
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
function play(kind, ages, each = () => {}, setup = () => {}, more) {
  for (let i = 0; i < 400; i++) { const w = world(ages, more); w.pz = 0; w.step(0); setup(w); const s = w.scenes.start(kind); if (!s) continue; const cast = [...s.cast]; let n = 0; while (w.scenes.live.includes(s) && n++ < 4000) { each(w, s, n); w.step(); } assert.ok(!w.scenes.live.includes(s), kind + ' ends'); return { w, s, cast, F: s.F, secs: n / 20 }; }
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
{ // asleep by the wall: nobody comes and they get up by themselves; the police come and wake them
  const r = play('drunk', [30, 45]); assert.ok(r.F.down && !r.F.up); free(r.cast); assert.ok(r.cast[0].x > 3 && r.cast[0].x < 5 || r.secs > 40, 'along the wall');
  let lay = 0; const q = play('drunk', [30, 45], (w, s) => { const F = s.F; if (F.asleep) { lay++; assert.equal(F.a.act.name, 'knocked_down'); } if (lay > 100 && !F.law) { F.cop = [{ x: F.x - 1, z: F.z }]; F.law = 'come'; F.wake = true; } if (F.up) F.law = 'end'; }); assert.ok(q.F.up, 'woken'); free(q.cast); }
{ // the parent walks on, somebody stoops to the child, the parent comes back
  const r = play('child', [35, 40, 50], () => {}, w => { const g = w.all[0], k = w.all[1]; k.npc.age = 6; k.npc.guardianUuid = g.npc.uuid; k.x = g.x + .8; k.z = g.z; k.d = g.d; k.yaw = g.yaw; }), F = r.F; assert.ok(F.alone > 8 && F.found, 'lost and found'); assert.ok(hypot(F.a.x - F.g.x, F.a.z - F.g.z) < 3); free(r.cast); 
  const q = play('child', [35, 40, 50], (w, s) => { const F = s.F; assert.ok(!F.g); if (F.called && !F.law) { F.law = 'come'; w.n = 0; } else if (F.law && ++w.n > 40) { F.led = F.a; F.rides = true; F.law = 'end'; } }, w => { w.all[1].npc.age = 6; w.all[1].npc.guardianUuid = 'nobody here'; }); assert.equal(q.F.a.ab, 1, 'the police take a child with nobody near'); free(q.cast);
  assert.equal(q.F.h.act?.name, 'wave_small', 'the helper finishes waving after the child leaves'); }
{ const r = play('elder', [80, 35, 40]); assert.ok(r.F.called && r.F.a.npc.age >= 74 && r.F.h.npc.age < 67); free(r.cast);
  const q = play('elder', [80, 35, 40], (w, s) => { const F = s.F; if (F.called && !F.law) { F.law = 'come'; F.led = F.a; F.lead = { x: F.a.x, z: F.a.z }; F.rides = true; } else if (F.law && ++w.n > 40) F.law = 'end'; }, w => { w.n = 0; }); assert.equal(q.F.a.ab, 1, 'driven home'); assert.ok(!q.F.h.ab);
  assert.equal(q.F.h.act?.name, 'bow', 'the helper finishes the bow after the elder leaves'); }
{ const r = play('slip', [72, 80]); assert.ok(r.F.down && r.cast[0].fell.why === 'slip'); assert.ok(r.w.S.list.some(e => e.kind === 'hit' && e.who === r.cast[0])); }

// ---- an engine on fire: it never explodes, water or time leave a burnt car; one that crashed still does
for (const how of ['water', 'nobody', 'crash']) {
  const W = createWear(), ag = { active: true, kind: 'sedan', len: 4.6, wid: 1.8, condition: 14, motion: new Float64Array(14), slot: 0 }; let blast = 0, t = 0; W.fx = { blast: () => blast++, cooling() {}, burnt: t => t, unseen: () => false, fume() {}, mine: () => null, flame: r => r.hp < 15 ? .6 : 0 };
  W.traffic(ag, { height: 1.5 }, false, () => {}); const r = W.recs.get(ag); r.slow = how !== 'crash'; for (; t < SLOW + 20 && ag.condition; t += .1) { if (how === 'water' && t > 60) r.wet = Math.min(1, (r.wet || 0) + .01); W.tick(.1); }
  assert.equal(ag.condition, 0, how); assert.equal(blast, how === 'crash' ? 1 : 0, how); assert.ok(r.wrecked); if (how === 'water') assert.ok(t < 90); if (how === 'nobody') assert.ok(t > SLOW - 1);
}
// ---- a scooter slides, lies there until its rider lifts it, and goes on
{ const m = new Float64Array(14); m[1] = 9; m[8] = 1; const a = { motion: m, active: true, len: 2, wid: .8, kind: 'moto', model: 'moto', edge: { L: 300 }, condition: undefined }, rolls = [];
  const I = createImpacts({ specs: { moto: { mass: .2, kind: 'moto' } }, nearby() {}, place: (q, p, r) => rolls.push(r), lanePose: q => ({ x: 0, z: q.motion[6], tx: 0, tz: 1, yaw: 0, pitch: 0 }), surface: () => 0, blocked: () => false, report() {} });
  assert.ok(globalThis.__koopImpacts.slip(a, 1)); assert.ok(!globalThis.__koopImpacts.slip(a, 1)); for (let i = 0; i < 600; i++) I.update(null, 1 / 60); assert.ok(m[6] > 5 && m[6] < 11, 'slides ' + m[6]); assert.ok(a.skid.tip && Math.abs(rolls.at(-1) - Math.PI / 2) < .01, 'on its side'); assert.ok(a.condition > 80);
  a.skid.lies = false; for (let i = 0; i < 400; i++) I.update(null, 1 / 60); assert.equal(a.skid, null, 'up again'); I.dispose(); }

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
  assert.ok(calm && led, 'the police send them home, or take the attacker along when somebody is badly hurt'); assert.ok(S.stats.police >= 1); 
  // the other calls to 112: the officers come, everything is said and answered, and everybody goes
  st.pos.z = 0; for (const [k, setup, rides] of [['drunk', () => {}, null], ['elder', () => { w.all[0].npc.age = w.all[5].npc.age = 80; }, true], ['child', () => { w.all[1].npc.age = w.all[7].npc.age = 7; }, true]]) {
    let j = null; for (let n = 0; n < 80 && !j; n++) { for (const a of w.all) { if (a.kdT) { a.kdT = 0; a.fell = null; } a.ab = 0; a.npc.age = 35; } setup(); if (S.start(k)) j = S.jobs[0]; else for (let i = 0; i < 40; i++) w.step(); } assert.ok(j, k + ' is cast');
    let come = false; const said = new Set(); for (let i = 0; i < 6000 && S.jobs.length; i++) {
      w.step(); witness.watch(() => ({ key: 'x', name: '', ok: () => true, ready: () => true, phone() {} })); witness.step(.05); S.frame(.05, w.t); if (i % 40 === 0) await new Promise(r => setTimeout(r, 0));
      for (const r of runs) if (r.state === 'drive' && w.t > r.at) { r.state = 'there'; r.o.onStop(r); } for (const m of S.crew.list) { m.ready = true; if (m.say) said.add(m.say); } if (j.F.law === 'come') come = true; }
    assert.ok(come && said.size >= 3, `${k}: ${[...said]}`); assert.equal(S.jobs.length, 0); assert.equal(S.crew.list.length, 0); if (rides) assert.ok(j.F.a.ab, k + ' is driven home');
  }
  S.dispose(); assert.equal(globalThis.__koopIncidents, null); console.log('police after', calls, 'fights');
}
// The escort waits at six metres. Put the helper in the return path and
// exercise the same turn and braking rules as a street meeting in npc.js.
// A child pauses while the adult continues. Neither the parent nor
// the approaching helper has a mark yet. Keep all three out of chance
// conversations. Speaking to one of them directly still interrupts.
{
  const a = walker(0, 7, 1, 7), g = walker(.7, 7, 1, 35), h = walker(4, 7, 1, 38);
  a.npc.guardianUuid = g.npc.uuid; g._escort = true;
  const all = [a, g, h], other = walker(5, 7, 1, 24);
  const scenes = createStreetScenes({ ok: () => true, wall: () => false, rand: () => .24 });
  scenes.install(incidentScenes);
  scenes.step(0, .05, all, 0, 0, 14);
  assert.equal(scenes.forChat(all), all);
  for (const p of [a, g]) for (const key of ['talkT', 'specT', 'hl']) {
    p[key] = 1;
    assert.ok(!scenes.start('child'));
    p[key] = 0;
  }
  assert.ok(scenes.start('child'));
  assert.ok(a.st && !g.st && !h.st);
  assert.deepEqual(scenes.forChat([g, other, h, a]), [other]);
  assert.ok(!scenes.start('phone'), 'the helper is still part of the reunion');
  scenes.step(.05, .05, all, 0, 0, 14, g.npc.uuid);
  assert.equal(scenes.stats.why, 'spoken to');
  assert.equal(scenes.forChat(all), all);
  assert.equal(scenes.start('phone')?.cast[0], h);
}
for (const hz of [10, 30, 120]) for (const change of ['none', 'signal', 'bag', 'cross', 'kerb', 'replace', 'interrupted']) {
  const a = walker(0, 7, 1, 7), g = walker(.7, 7, 1, 35), h = walker(4, 7, 1, 38);
  const all = [a, h, g], dt = 1 / hz;
  a.npc.guardianUuid = g.npc.uuid; g._escort = true; g.yaw = Math.PI / 2;
  if (change === 'bag') g.sbg = 1;
  if (change === 'signal') h.x = 12;
  let pointed = false;
  let closed = false, returned = false, thanked = false, nearest = Infinity, replaced = false;
  const scenes = createStreetScenes({ ok: x => !closed || x < 1.5 || x > 2, wall: () => false, rand: () => .24 });
  scenes.install(incidentScenes);
  scenes.step(0, dt, all, 0, 0, 14);
  const s = scenes.start('child');
  assert.ok(s);
  const reaction = { name: 'watch', hold: true };
  for (let i = 1; i < 38 * hz && scenes.live.includes(s); i++) {
    g._kidLag = g.x - a.x;
    if (change === 'cross' && i === hz * 2) g._crossWalk = true;
    if (change === 'kerb' && g.act?.name === 'surprise') closed = true;
    if (g._rush && change === 'replace' && !replaced) {
      g.npc = { ...g.npc, uuid: 'somebody else' }; replaced = true;
    }
    if (g.act?.name === 'reassure' && change === 'interrupted') g.act = reaction;
    scenes.step(i * dt, dt, all, 0, 0, 14);
    if (!scenes.live.includes(s)) break;
    if (!g.st && g._kidLag < 6) g.x += 1.55 * dt;
    for (const p of all) if (p.st) {
      const q = p.st, dx = q.x - p.x, dz = q.z - p.z, r = hypot(dx, dz);
      if (r > .0001) {
        const k = meetStride(p, dx / r, dz / r, r, q.v || p.spd, dt) / r;
        p.x += dx * k; p.z += dz * k;
      } else turnStride(p, sin(q.yaw), cos(q.yaw), dt);
    }
    if (h.act?.name === 'point') {
      assert.ok(g.st && !g._rush);
      pointed = true;
    }
    if (g._rush || h.st) nearest = min(nearest, hypot(h.x - g.x, h.z - g.z));
    if (g.act?.name === 'reassure' || g.act?.name === 'nod' && g.gl === TOLD.found) {
      assert.ok(!g._rush && hypot(g.x - g.st.x, g.z - g.st.z) < .001);
      assert.equal(g.act.name, change === 'bag' ? 'nod' : 'reassure');
      assert.ok(cos(g.yaw - atan2(a.x - g.x, a.z - g.z)) > .97 && a.st.peer === g);
      returned = true;
    }
    if (g.act?.name === 'bow') {
      assert.equal(g.st.peer, h); assert.equal(h.st.peer, g);
      assert.ok(cos(h.yaw - atan2(g.x - h.x, g.z - h.z)) > .96);
      thanked = true;
    }
  }
  assert.ok(!scenes.live.includes(s) && !all.some(p => p.st) && !g._rush, change);
  assert.equal(pointed, change === 'signal');
  if (change === 'none' || change === 'bag' || pointed) {
    assert.ok(s.F.alone > 5 && s.F.alone < 6.5 && s.F.found && thanked && nearest > .72);
  } else {
    assert.ok(!s.F.found && !thanked);
    if (change === 'interrupted') assert.equal(g.act, reaction);
    else assert.ok(!returned);
    if (change === 'cross') assert.ok(g._crossWalk && !s.F.alone);
    if (change === 'kerb') assert.ok(closed && g.x > 5);
    if (change === 'replace') assert.ok(replaced);
  }
}
// A free hand for the phone, even when the passer-by brings a bag.
for (const kind of ['child', 'elder']) for (const hand of ['L', 'R']) {
  const a = walker(0, 7, 1, kind === 'child' ? 8 : 80);
  const h = walker(2, 7, 1, 26), people = [a, h];
  const scenes = createStreetScenes({ ok: pave, wall: () => false, rand: () => .24 });
  scenes.install(incidentScenes);
  h.carry = { w: .07 }; h.sbg = 1;
  scenes.step(0, .05, people, 0, 0, 14);
  assert.ok(!scenes.start(kind));
  if (hand === 'R') h.carry = null; else h.sbg = 0;
  const s = scenes.start(kind);
  assert.ok(s);
  for (let frame = 1; frame < 500 && h.act?.name !== 'call'; frame++) {
    scenes.step(frame * .05, .05, people, 0, 0, 14);
    if (h.st) Object.assign(h, {x: h.st.x, z: h.st.z, yaw: h.st.yaw});
    assert.notEqual(h.act?.name, 'lean_knees');
  }
  assert.ok(h.act?.name === 'call' && h.act.side === hand);
  scenes.leave(a);
  free(people);
}
console.log('street incidents ok');
process.exit(0);
