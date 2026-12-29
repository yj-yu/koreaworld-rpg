// Little scenes of the street (public/npc/street-scenes.js) on a plain pavement, without a browser: every scene is cast, played and ends
// with everybody walking on; nobody jumps, leaves the pavement or keeps a place or a gesture; a scene lets go at once when the player
// speaks to somebody, something happens nearby or somebody is taken out of the street. Run: node tests/street-scenes.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStreetScenes, KINDS, weights, EVERY, MOST, free } from '../public/npc/street-scenes.js';
import { createStreetEvents } from '../public/npc/street-events.js';
import { turnStride, meetStride } from '../public/npc/gait.js';
import * as THREE from 'three';
import { createShopDoor, FRAMELESS } from '../public/interact/shop-door.js';

let seed = 1; const rand = () => (seed = seed * 48271 % 2147483647) / 2147483647;
const WIDE = 5, LONG = 90, pave = (x, z) => Math.abs(x) < WIDE && Math.abs(z) < LONG, gestures = readFileSync(new URL('../public/people/gestures.js', import.meta.url), 'utf8');
const { hypot, sin, cos, atan2, min } = Math;
let ids = 0;
function walker(x, z, dir, age, more = {}) {
  return { npc: { uuid: 'p' + ++ids, age, sex: ids & 1 ? '남자' : '여자' }, _cid: 'cr:' + ids, isCrowd: true, hs0: ids * 7919, x, z, y: 0, yaw: dir > 0 ? 0 : Math.PI, d: dir, spd: 1.25, wt: 0, st: undefined, gaitMode: 1, ws: 0, zone: 'commercial', _tx: x, _tz: dir * LONG, act: undefined, gm: 0, ...more };
}
// what npc.js does with the fields that a scene writes (its branch for a.st, and walking on)
function move(a, dt) {
  const x0 = a.x, z0 = a.z; if (a.wt > 0) a.wt -= dt;
  if (a.st && a.wt > 0) {
    const s = a.st, r = hypot(s.x - a.x, s.z - a.z), speed = s.v || a.spd, asking = s.scene === 'ask';
    if (r > (asking ? .0001 : min(.05, speed * dt))) {
      const lx = (s.x - a.x) / r, lz = (s.z - a.z) / r;
      const step = asking ? meetStride(a, lx, lz, r, speed, dt) :
        min(r, speed * dt) * (s.go && r < .8 ? 1 : turnStride(a, lx, lz, dt));
      a.x += lx * step; a.z += lz * step; a.wt += dt; a.gaitMode = 1;
    } else {
      a.x = s.x; a.z = s.z;
      if (asking) turnStride(a, sin(s.yaw), cos(s.yaw), dt);
      else a.yaw += atan2(sin(s.yaw - a.yaw), cos(s.yaw - a.yaw)) * min(1, dt * 4);
      a.gaitMode = 0;
    }
  } else if (!a.st) { if (Math.abs(a.z) > LONG - 2) { a.d = a.z > 0 ? -1 : 1; a._tz = a.d * LONG; } a.z += a.d * a.spd * (a._rush ? 2.3 : 1) * dt * turnStride(a, 0, a.d, dt); a.gaitMode = 1; }
  if (a.st && !(a.wt > 0)) a.st = 0;
  return hypot(a.x - x0, a.z - z0) / dt;
}
function world(h, o = {}) {
  const S = createStreetEvents(() => t), said = []; let t = 0; const all = [];
  const scenes = createStreetScenes({ ok: (x, z) => pave(x, z), wall: x => x > WIDE, unseen: () => false, weekend: () => !!o.we, wx: () => o.wx || 'clear', harsh: () => false, quiet: () => false, street: S, rand, bins: o.bins });
  const w = { all, S, scenes, said, get t() { return t; }, taken: null, step(dt = 1 / 20) { t += dt; scenes.step(t, dt, all, 0, w.pz ?? 0, h, w.taken); for (const a of all) { const v = move(a, dt); assert.ok(v < 3.9, 'nobody jumps: ' + v.toFixed(1)); if (!o.loose) assert.ok(pave(a.x, a.z), 'stays on the pavement ' + [a.x, a.z, a._cid, a.st?.scene, scenes.live.map(s => s.kind)]); if (a.gm > t && a._said !== a.gm) { a._said = a.gm; said.push(a.gl); } } } };
  return w;
}
const crowd = (n, ages) => Array.from({ length: n }, (_, i) => walker(-3.5 + rand() * 7, (i & 1 ? 1 : -1) * (16 + rand() * 12), rand() < .5 ? 1 : -1, ages[i % ages.length]));

// Ask once, let both people turn to the actual location and make
// sure even a fast client walks the final centimetres to the mark.
for (const hz of [10, 30, 120]) for (const mode of ['exit','mk','cv','near','across','unknown','interrupt','reused','split','hurt','quiet','missed']) {
  const all = [walker(-2, 8, 1, 31), walker(2, 8, -1, 23)];
  const visits = [];
  let target, requests = 0;
  const scenes = createStreetScenes({ ok:pave, wall:()=>false, rand:()=>.8,
    guided:(...args)=>visits.push(args), quiet:()=>mode==='quiet',
    directions(x,z) {
      requests++;
      if (mode === 'unknown') return [];
      if (mode === 'missed') b.y = 4; // The guide misses the question, then rejoins.
      const across = mode === 'across', kind = ['exit','mk'].includes(mode) ? mode : 'cv';
      target = {kind, x:across ? x - 20 : x, z:across ? z : z + (mode === 'near' ? .2 : mode === 'cv' ? 32 : 103)};
      if (mode==='exit') return [target,{kind:'cv',x,z}];
      if (mode==='mk' || mode==='cv') return [target,
        {kind:mode==='mk'?'cv':'mk',x,z:z+120},{kind:'exit',x,z}];
      return [target];
    } });
  scenes.step(0, 0, all, 0, 0, 15);
  const scene = scenes.start('ask'), [a,b] = scene.cast;
  if (mode==='exit') a.activity='commute_transit';
  if (mode==='mk' || mode==='cv') a.activity='errand_shop';
  const actions = new Set(), lines = new Set();
  const interrupt = mode === 'interrupt';
  let gone = false, age = 0, both = false;
  for (let n = 1; n < 22*hz && scenes.live.includes(scene); n++) {
    const stop = interrupt && a.act?.name === 'text';
    if (a.act?.name === 'text') {
      if (mode === 'reused') a.npc = {...a.npc,uuid:'replaced'};
      if (mode === 'hurt') b.re = {hot:true};
      if (mode === 'split') b.y = 4;
    }
    scenes.step(n/hz, 1/hz, all, 0, 0, 15, stop ? b.npc.uuid : null);
    if (mode === 'missed') b.y = a.y;
    if (stop) gone = true;
    if (!scenes.live.includes(scene)) break;
    for (const p of all) {
      const v = move(p,1/hz);
      assert.ok(v <= 1.801, 'one stride even on arrival');
      if (p.gl) lines.add(p.gl);
      if (p.act?.name === 'point') {
        actions.add(p);
        assert.ok(target && p.st);
        assert.equal(p.st.yaw, atan2(target.x-p.x,target.z-p.z));
        assert.equal(p === a ? b.act?.name === 'point' : a.act?.name === 'point', false);
      }
    }
    assert.ok(hypot(a.x-b.x,a.z-b.z) >= 1.199);
    if (b.act?.name === 'point' && (age += 1/hz) > 1.65 && age < 2.1) {
      for (const p of all) assert.ok(cos(p.yaw - atan2(target.x-p.x,target.z-p.z)) > .999);
      both = true;
    }
  }
  assert.equal(requests, 1);
  assert.ok(!scenes.live.length && all.every(p=>!p.act && !p.st));
  const guided = ['exit','mk','cv','near','across','quiet'].includes(mode);
  assert.deepEqual(visits, guided ? [[a,b,target.kind]] : [], mode);
  if (['exit','mk','cv'].includes(mode))
    assert.ok(cos(a.yaw-atan2(target.x-a.x,target.z-a.z))>.9,'look down the street before leaving');
  if (mode==='quiet') { assert.equal(lines.size,0); continue; }
  if (['reused','split','hurt','missed'].includes(mode)) continue;
  const pointing = ['exit','mk','cv'].includes(mode);
  assert.equal(actions.has(b), pointing);
  assert.equal(both, pointing);
  assert.equal(actions.has(a), mode === 'exit' || mode === 'mk');
  assert.equal(lines.has('네, 그쪽 맞아요.'), actions.has(a));
  assert.equal(lines.has('죄송해요, 저도 잘 모르겠어요.'), mode === 'unknown');
  assert.equal(lines.has('어, 바로 여기예요.'), mode === 'near');
  assert.equal(lines.has('아, 감사합니다!'), !interrupt);
  assert.equal(gone, interrupt);
}

// A long approach must not use up the handoff or the pose that follows.
// Walk to each mark at normal speed, including the turn back for the photo.
for (const hz of [10, 30, 60]) {
  const all = [walker(-2, 8, 1, 27), walker(-1, 8, 1, 26), walker(3, 8, 1, 39)];
  const scenes = createStreetScenes({ ok: pave, wall: () => false, rand: () => .92 });
  const dt = 1 / hz, time = {};
  scenes.step(0, 0, all, 0, 0, 15);
  const s = scenes.start('photo');
  assert.ok(s);
  const [owner, , camera] = s.cast;
  for (let i = 1; i <= 40 * hz && scenes.live.includes(s); i++) {
    scenes.step(i * dt, dt, all, 0, 0, 15);
    for (const a of all) move(a, dt);
    if (owner.act) time['owner-' + owner.act.name] ??= i;
    if (camera.act) time[camera.act.name] ??= i;
  }
  const lasts = (a, b, seconds) => assert.ok(Math.abs(time[b] - time[a] - seconds * hz) <= 1,
    `${hz} Hz: ${a} to ${b} should take ${seconds}s, got ${(time[b] - time[a]) * dt}s`);
  lasts('owner-give', 'take', .5);
  lasts('photo', 'owner-v_sign', .9);
  lasts('photo', 'thumb_up', 5.8);
  lasts('give', 'owner-take', .4);
  lasts('owner-take', 'owner-bow', 1.3);
  assert.ok(!scenes.live.includes(s));

  // The owner is still walking when the finder catches up. Both must
  // stop close enough to pass the phone without a jump or a long reach.
  const walkers = [walker(.2, 5, 1, 30), walker(0, 10, 1, 42)];
  scenes.step(41, dt, walkers, 0, 0, 15);
  const lost = scenes.start('dropped');
  assert.ok(lost);
  const [finder, receiver] = lost.cast;
  let gap;
  for (let i = 1; i <= 25 * hz && scenes.live.includes(lost); i++) {
    scenes.step(41 + i * dt, dt, walkers, 0, 0, 15);
    for (const a of walkers) assert.ok(move(a, dt) < 3.9);
    if (finder.act?.name === 'give' && receiver.act?.name === 'take')
      gap = hypot(finder.x - receiver.x, finder.z - receiver.z);
  }
  assert.ok(gap > .7 && gap < 1.09, `${hz} Hz: lost phone out of reach, ${gap} m`);
  assert.ok(!scenes.live.includes(lost));
}

// With clear space each friend takes a short step, embraces and steps
// back to talking distance. Do not walk through a post for a greeting.
for (const kind of ['friend', 'seeoff']) for (const blocked of [false, true]) for (const hz of [10, 30, 60]) {
  const all = [walker(-3, 7, 1, 26), walker(3, 7, 1, 28)];
  let approaching = false, together = false, apart = false, backing = false, other = false;
  const scenes = createStreetScenes({ ok: (x,z) => pave(x,z) && !(approaching && blocked), wall: () => false, rand: () => .24 });
  scenes.step(0, 0, all, 0, 0, 15);
  const s = scenes.start(kind);
  assert.ok(s);
  const [a,b] = s.cast;
  for (let i = 1; i <= 40 * hz && scenes.live.includes(s); i++) {
    scenes.step(i / hz, 1 / hz, all, 0, 0, 15);
    for (const p of all) assert.ok(move(p, 1 / hz) < 3.9);
    const gap = hypot(a.x - b.x, a.z - b.z);
    if (gap < 1.2 && a.st && b.st) approaching = true;
    if (a.act?.name === 'hug' && b.act?.name === 'hug' && a.st && b.st) {
      assert.ok(!blocked && gap > .32 && gap < .54, kind + ' hug at ' + gap);
      together = true;
    } else if (a.st && b.st) {
      if (together && a.st.go === -1 && b.st.go === -1) backing = true;
      if (a.act?.name === 'bow' || a.act?.name === 'wave_small') other = true;
      if (together && gap > .85) apart = true;
    }
  }
  assert.ok(blocked ? other && !together : together && apart && backing, kind + ' greeting at ' + hz + ' Hz');
  assert.ok(!scenes.live.includes(s));
}

// every scene, one at a time
const HOUR = { bye: 21, tipsy: 23, seeoff: 21.5, late: 8.5 }, AGES = { friend: [27, 29, 66, 70, 45, 48], window: [36, 7] }, seen = new Set();
for (const kind of KINDS) {
  let done = 0, tries = 0, longest = 0;
  for (; done < 4 && tries < 400; tries++) {
    const w = world(HOUR[kind] ?? 14); w.pz = 0; w.all.push(...crowd(20, AGES[kind] || [26, 28, 33, 45, 30, 51]));
    if (kind === 'window') for (let i = 1; i < 20; i += 2) { const k = w.all[i], g = w.all[i - 1]; k.npc.guardianUuid = g.npc.uuid; k.isCrowd = g.isCrowd = false; k.x = Math.min(4, g.x + .5); k.z = g.z; k.yaw = g.yaw; k.d = g.d; }
    w.scenes.step(0, 0, w.all, 0, 0, 14); const s = w.scenes.start(kind); if (!s) continue; const cast = s.cast, before = cast.map(a => a.act); let n = 0;
    while (w.scenes.live.includes(s) && n++ < 20 * 140) { w.step(); for (const a of cast) if (a.act && !before.includes(a.act)) { seen.add(a.act.name); before.push(a.act); } }
    assert.ok(!w.scenes.live.includes(s), kind + ' comes to an end'); longest = Math.max(longest, n / 20);
    for (const a of cast) { assert.ok(!a.st, kind + ': the place is given back'); assert.ok(!a.act?.hold, kind + ': no gesture is kept'); assert.ok(!a.drunk && !a._rush, kind); }
    if (w.scenes.stats.cancelled) continue;
    done++; const z = cast.map(a => a.z); for (let i = 0; i < 80; i++) w.step(); if (!cast.some(a => w.scenes.holds(a))) assert.ok(cast.every((a, i) => Math.abs(a.z - z[i]) > .8), kind + ': everybody walks on');
  }
  assert.ok(done >= 4, `${kind} is played to the end (${done} in ${tries})`); assert.ok(longest < 110, `${kind} ${longest} s`);
}
for (const g of seen) assert.match(gestures, new RegExp(`\\n  ${g}: \\[`), g + ' is a gesture of people/gestures.js');
assert.ok(seen.size > 20, 'many gestures: ' + seen.size);

// letting go
const begin = kind => { for (let i = 0; i < 300; i++) { const w = world(14); w.all.push(...crowd(20, [26, 28, 33, 45])); w.step(); w.scenes.cancel(); const s = w.scenes.start(kind); if (s) { for (let k = 0; k < 40; k++) w.step(); if (w.scenes.live.includes(s)) return [w, s]; } } assert.fail('no ' + kind); };
for (const [why, f] of [['the player speaks', (w, s) => { w.taken = s.cast[1].npc.uuid; }], ['a blast', (w, s) => w.S.post('blast', s.cast[0].x + 5, s.cast[0].z)], ['run over', (w, s) => { s.cast[0].kdT = 4; }],
  ['somebody else needs them', (w, s) => { s.cast[1].st = { x: 0, z: 0, s: 1 }; s.cast[1].wt = 3; }], ['the street is refilled', (w, s) => { w.all.splice(w.all.indexOf(s.cast[1]), 1); }]]) {
  const [w, s] = begin('friend'), own = s.cast[0].st; f(w, s); for (let k = 0; k < 9; k++) w.step(); assert.ok(!w.scenes.live.includes(s), why); assert.ok(s.cast[0].st !== own && !s.cast[0].act, why + ': free again');
  if (why === 'somebody else needs them') assert.equal(s.cast[1].st?.x, 0, 'the new place is not taken away');
}

// a quarter of an hour in one street: 20 to 40 s between two scenes, never more than three, all kinds of them
{ const w = world(14); w.all.push(...crowd(26, [26, 28, 33, 45, 66, 70, 51, 30])); let most = 0, prev = 0, at = []; for (let i = 0; i < 20 * 900; i++) { w.step(); most = Math.max(most, w.scenes.live.length); if (w.scenes.stats.started > prev) { prev = w.scenes.stats.started; at.push(w.t); } }
  assert.ok(most <= MOST); for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] >= EVERY[0] - .1); assert.ok(prev >= 6 && Object.keys(w.scenes.stats.by).length >= 5, JSON.stringify(w.scenes.stats)); console.log('15 minutes:', JSON.stringify(w.scenes.stats), 'most at once', most, 'spoken', w.said.length); }
// People are spread over the whole street and hardly anybody is in view: some of those far off and out of sight walk in. Nobody is
// taken from in front of the player, put down in front of them, or added.
{ const S = createStreetEvents(() => 0), looks = (x, z) => z > 0 && Math.abs(x) < z * .6, all = crowd(20, [26, 30, 45]); all.forEach((a, i) => { a.z = (i & 1 ? -1 : 1) * (75 + i); }); let t = 0; const p = new Map();
  const spots = () => Array.from({ length: 30 }, () => { const d = rand() < .5 ? 1 : -1; return { x: -4 + rand() * 8, z: -60 + rand() * 120, y: 0, yaw: d > 0 ? 0 : Math.PI, d, ch: {}, pts: [], vi: 0, ln: 0, zone: 'commercial' }; });
  const scenes = createStreetScenes({ ok: pave, wall: () => false, unseen: (x, z) => !looks(x, z), weekend: () => false, wx: () => 'clear', street: S, spots, rand });
  for (let i = 0; i < 20 * 600; i++) { t += .05; for (const a of all) p.set(a, [a.x, a.z]); scenes.step(t, .05, all, 0, 0, 14); for (const a of all) { const [x, z] = p.get(a); if (hypot(a.x - x, a.z - z) > .5) { assert.ok(!looks(x, z) && !looks(a.x, a.z), 'moved only out of sight'); assert.ok(hypot(x, z) > 24); } a.y ??= 0; move(a, .05); } }
  assert.equal(all.length, 20); assert.ok(scenes.stats.gathered >= 4 && scenes.stats.started >= 5, JSON.stringify(scenes.stats)); console.log('thin street, 10 minutes:', JSON.stringify(scenes.stats)); }
// late at night only a few people are left: they stay where they are instead of all turning up beside the player
{ const all = crowd(7, [26, 30, 45]); all.forEach((a, i) => { a.z = -(75 + i); a.y = 0; }); const spots = () => [{ x: 0, z: -20, y: 0, yaw: 0, d: 1, ch: {}, pts: [], vi: 0, ln: 0, zone: 'commercial' }];
  const scenes = createStreetScenes({ ok: pave, wall: () => false, unseen: (x, z) => z <= 0, weekend: () => false, wx: () => 'clear', street: createStreetEvents(() => 0), spots, rand });
  for (let i = 1; i <= 20 * 120; i++) scenes.step(i * .05, .05, all, 0, 0, 23); assert.equal(scenes.stats.gathered, 0, 'a quiet street stays quiet'); }
// what is not done in the rain, at night, or by people who are busy
const wet = weights({ h: 14, wet: true, shops: true }), night = weights({ h: 3.5, shops: true }), late = weights({ h: 23, shops: true });
assert.ok(!wet.photo && !wet.flyer && wet.ask > 0); assert.ok(Object.values(night).every(v => !v), 'nobody at half past three'); assert.ok(late.tipsy && !late.photo && !late.window);
assert.ok(free(walker(0, 0, 1, 30), 1)); for (const x of [{ st: {} }, { talkT: 2 }, { _crossWalk: true }, { cmp: 'x' }, { strl: true }, { wt: 2 }, { hl: true }, { _cid: 'dl:1' }]) assert.ok(!free(walker(0, 0, 1, 30, x), 1), JSON.stringify(x));
// cost while nothing happens
{ const w = world(3.5); w.all.push(...crowd(40, [30])); const n = 2e5, t0 = performance.now(); for (let i = 0; i < n; i++) w.scenes.step(i / 60, 1 / 60, w.all, 0, 0, 3.5); console.log('idle', ((performance.now() - t0) / n * 1000).toFixed(2), 'microseconds a frame'); }
// npc.js and habits.js read what a scene writes
const npc = readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8'), habits = readFileSync(new URL('../public/people/habits.js', import.meta.url), 'utf8');
assert.match(npc, /scenes\.step\(simT, dt, all, px, pz, h,/); assert.match(npc, /s\.v \|\| a\.spd/); assert.match(npc, /this\.act = undefined; this\.drunk = undefined;/); assert.match(habits, /wish = c\.act/);
// Something fell over that belongs to nobody around: somebody walking past stands it up, once, and lets go if it is gone or up already
for (const how of ['helps', 'gone', 'up before']) {
  const it = { part: 13, x: 1, y: 0, z: 0, there: true, up: false }, raised = []; let bent = false, near = 9;
  const K = { there: o => o.there, lies: o => !o.up && !o.raise, places: () => [{ x: 1, z: 1 }, { x: 1, z: -1 }], grip: () => ({ x: 1, y: .3, z: 0 }), raise(o) { raised.push(1); o.up = true; } };
  const w = world(14), all = crowd(16, [26, 33, 45, 51]); w.all.push(...all); w.scenes.fallen(it, K); w.scenes.fallen(it, K); assert.equal(w.scenes.stats.fallen, 1);
  for (let i = 0; i < 20 * 240 && !(raised.length && !w.scenes.live.some(s => s.kind === 'upright')); i++) {
    w.step(); const s = w.scenes.live.find(s => s.kind === 'upright'), a = s?.cast[0]; if (a?.act?.at) { bent = true; near = Math.min(near, hypot(a.x - 1, a.z)); assert.ok(Number.isFinite(a.act.at().y)); }
    if (s && how === 'gone') it.there = false; if (s && how === 'up before') it.up = true;
  }
  assert.equal(raised.length, how === 'helps' ? 1 : 0, how); if (how === 'helps') { assert.ok(bent && near < .7, `reaches it from ${near.toFixed(2)} m`); assert.equal(w.scenes.stats.by.upright, 1); }
  for (const a of all) if (!w.scenes.holds(a)) assert.ok(!a.act?.at, how + ': hands are free again');
}
// An empty cup goes into the bin they pass: they stand before it, the hand goes over the opening, and the cup is gone for good.
for (const how of ['throws', 'called off', 'flowers']) {
  const b = { x: 0, y: .84, z: 2, fx: -1, fz: 0 }, w = world(14, { bins: (x, z, r) => (hypot(x - b.x, z - b.z) < r ? [b] : []) }), all = crowd(16, [26, 33, 45, 51]); w.all.push(...all); let reach = 9, held = 0;
  for (const a of all) if (how === 'flowers') { a.buy = { id: 'bouquet', code: 4, sip: false, who: a.npc }; a.sbg = 4; } else a.sbg = 5;
  for (let i = 0; i < 20 * 300 && w.scenes.stats.binned < 2; i++) {
    w.step(); const s = w.scenes.live.find(s => s.kind === 'binned'), a = s?.cast[0]; if (!a?.act?.at) continue;
    if (a.act.need) { held++; assert.equal(a.act.need, 'cup'); assert.equal(a.act.side, 'L'); assert.equal(a.sbg, 0, 'one cup, not two'); if (how === 'called off') { w.scenes.cancel(); assert.ok(a.sbg === 5 && a.nocup === undefined && !a.act, 'still has it'); break; } }
    else { const h = a.act.at(); reach = Math.min(reach, hypot(h.x - a.x, h.z - a.z)); assert.equal(a.nocup, a.npc); }
  }
  if (how === 'throws') assert.ok(w.scenes.stats.binned >= 2 && held > 10 && reach < .75, JSON.stringify([w.scenes.stats, reach])); else assert.equal(w.scenes.stats.binned, 0); if (how === 'called off') assert.ok(held);
}
// Customers: in through the glass door of an open shop with a hand on its bar, out of sight for a while, and out of the same door.
// The wall is x = 5, the street lies at x < 5. Nobody jumps where they can be seen, and the door is shut and free afterwards.
{
  const doors = new THREE.Scene(), m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 1); m.name = FRAMELESS; m.setMatrixAt(0, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(WIDE, 0, 8)); doors.add(m);
  const G = () => ({ scene: doors }), base = [...m.instanceMatrix.array], watch = createShopDoor({ THREE, G });
  const play = (o, { minutes = 8, gone = () => {}, drawn = true } = {}) => {
    const held = doors.userData.doorsInUse?.size || 0, all = crowd(12, [26, 45, 60]); let t = 0; const was = new Map(), log = { in: 0, out: 0, hand: 0, most: 0 }, inside = new Set();
    const scenes = createStreetScenes({ ok: pave, lot: (x, z) => x < WIDE - .3 && Math.abs(z) < LONG, wall: x => x > WIDE, unseen: () => false, weekend: () => false, wx: () => 'clear', harsh: () => false, quiet: () => true, street: createStreetEvents(() => t), rand, leaf: createShopDoor({ THREE, G }), shop: () => true, ...o });
    for (let i = 0; i < 20 * 60 * minutes; i++) {
      t += .05; for (const a of all) was.set(a, [a.x, a.z, a.ab]); scenes.step(t, .05, all, 0, 0, 14); gone(scenes, all, t);
      for (const a of all) { if (!a.ab) move(a, .05); const [x, z, ab] = was.get(a); if (!ab && !a.ab) assert.ok(hypot(a.x - x, a.z - z) < .3, 'nobody jumps'); if (a.ab && !ab && a.x > WIDE - .1) { log.in++; inside.add(a); assert.ok(!drawn || m.instanceMatrix.array[0] !== base[0], 'the door is open'); } if (ab && !a.ab) { log.out++; assert.ok(a.x > WIDE && Math.abs(a.z - 8) < .5, 'out of the same door'); inside.delete(a); } }
      for (const a of all) if (a.act?.name === 'use_at') { const h = a.act.at(); assert.ok(h.y > .6 && h.y < 1.7); if (a.act.arg.k > .9) { log.hand++; assert.ok(hypot(h.x - a.x, h.z - a.z) < .95, `reaches the bar, ${hypot(h.x - a.x, h.z - a.z).toFixed(2)} m`); } }
      log.most = Math.max(log.most, scenes.buying.length);
    }
    const rest = () => { scenes.cancel(); for (let i = 0; i < 400; i++) scenes.step(t += .05, .05, [], 0, 0, 14); }, left = scenes.buying.length; rest(); assert.equal(doors.userData.doorsInUse?.size || 0, held);
    return { all, scenes, log, inside, left };
  };
  const w = play(); assert.ok(w.log.in >= 3 && w.log.out >= 3 && w.log.hand > 20, JSON.stringify(w.log)); assert.ok(w.log.most <= 6); assert.equal(w.left, w.inside.size); console.log('8 minutes at a shop:', JSON.stringify(w.log));
  // most leave a cafe with a cup in the hand, nobody a bank; what somebody holds already stays, and nobody carries anything in the street before
  const took = (sk, before) => { const seen = new Set(); let had = 0; const r = play({ shop: () => ({ sk }) }, { minutes: 16, gone: (s, all) => { if (before) for (const a of all) a.sbg = before; for (const a of all) if (a.buy) { assert.ok(a.ab || a.x < WIDE + 1); assert.equal(a.buy.who, a.npc); seen.add(a); } had = s.stats.carried; } }); return { n: seen.size, had, out: r.log.out, all: r.all }; };
  const cafe = took('cafe'), bank = took('bank'), full = took('cafe', 1); assert.ok(cafe.had >= cafe.n && cafe.n >= 6 && cafe.had <= cafe.out, JSON.stringify([cafe.had, cafe.n, cafe.out])); for (const a of cafe.all) if (a.buy) assert.equal(a.sbg, a.buy.code);
  assert.ok(bank.out >= 3 && !bank.had && !bank.n, 'nothing to carry out of a bank'); assert.ok(full.out >= 3 && !full.had && full.all.every(a => a.sbg === 1), 'one hand, one thing');
  assert.equal(play({ shop: () => null }).log.in, 0, 'nobody walks into a shut shop');
  const keep = createShopDoor({ THREE, G }); assert.ok(keep.take(WIDE, 8, -1, 0)); assert.equal(play().log.in, 0, 'somebody else has the door in hand'); keep.shut(); assert.ok(watch.take(WIDE, 8, -1, 0)); watch.shut();
  // called off at any moment: the hand lets go, the door falls shut, the next one can have it
  let cut = 0; play({}, { gone: (s, all, t) => { const x = s.live.find(s => s.kind === 'shopin'); if (x && t - x.at > 1 + cut % 5) { cut++; s.cancel(); assert.ok(!x.cast[0].act); } } }); assert.ok(cut >= 2); assert.deepEqual([...m.instanceMatrix.array], base, 'shut again'); assert.equal(doors.userData.doorsInUse.size, 0);
  // the shop goes out of the picture while somebody has its door in hand
  play({}, { minutes: 3, drawn: false, gone: s => { m.count = s.live.some(s => s.kind === 'shopin' && s.cast[0].act) ? 0 : 1; } });
}
// With the same shuffled order, a pair in earshot can greet one another.
// Keep distant pairs available and respect a request for a particular scene.
for (const how of ['near', 'wall', 'busy', 'incompatible', 'request']) {
  const near = [walker(-3, 9, 1, 25), walker(3, 9, 1, how === 'incompatible' ? 69 : 25)];
  const far = [walker(-3, 34, 1, 25), walker(3, 34, 1, 25)];
  if (how === 'busy') near[0].wt = 4;
  const all = [near[1], ...far, near[0]];
  const positions = all.map(a => [a.x, a.z]);
  let checks = 0;
  const scenes = createStreetScenes({ ok: pave, wall: () => false, rand: () => .001,
    hidden: (x, z) => { checks++; return how === 'wall' && z < 12; } });
  if (how === 'request') { scenes.step(0, 0, all, 0, 0, 14); scenes.start('friend', false); }
  else scenes.step(7, 7, all, 0, 0, 14);
  assert.equal(scenes.live[0]?.kind, 'friend', how);
  const pair = how === 'near' ? near : far;
  assert.ok(pair.every(a => scenes.live[0].cast.includes(a)), how);
  assert.ok(checks <= 1, 'at most one extra visibility check');
  assert.deepEqual(all.map(a => [a.x, a.z]), positions, 'casting does not move anyone');
}

// Keep speech tied to its original person and bubble. A takeover in the
// same simulation tick can give someone else's line the very same expiry.
for (const quiet of [true, false]) for (const change of ['none', 'bubble', 'person', 'time']) {
  const all = [walker(-3, 7, 1, 26), walker(3, 7, 1, 26)];
  const scenes = createStreetScenes({ ok: pave, wall: () => false, rand: () => .24, quiet: () => quiet });
  scenes.step(0, 0, all, 0, 0, 15);
  const [a] = scenes.start('friend').cast;
  a.gl = 'old line'; a.gm = -1;
  for (let i = 1; i <= 12; i++) scenes.step(i / 20, .05, all, 0, 0, 15);
  if (quiet) assert.deepEqual([a.gl, a.gm], ['old line', -1], 'no bubble when quiet');
  assert.ok(scenes.speechAge(a) > .1 && scenes.speechAge(a) < .3);
  if (change === 'bubble') a.gl = 'new line';
  if (change === 'person') a.npc = { ...a.npc };
  if (change === 'time') a.gm += 1;
  const end = a.gm;
  if (change !== 'none') assert.equal(scenes.speechAge(a), undefined);
  scenes.cancel();
  assert.equal(a.gm, !quiet && change === 'none' ? 0 : end);
  assert.equal(scenes.speechAge(a), undefined);
}

console.log('street scenes ok:', KINDS.join(', '));
