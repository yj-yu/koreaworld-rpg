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
    const s = a.st, r = hypot(s.x - a.x, s.z - a.z), speed = s.v || a.spd, meeting = s.scene === 'ask' || s.scene === 'way' || s.scene === 'friend' || s.scene === 'quarrel' || s.scene === 'dropped' || s.scene === 'seeoff' || s.scene === 'photo' || s.scene === 'selfie' || s.scene === 'bye';
    if (r > (meeting ? .0001 : min(.05, speed * dt))) {
      const lx = (s.x - a.x) / r, lz = (s.z - a.z) / r;
      const hold = s.go && r < .8;
      const step = hold ? min(r, speed * dt) : meeting && !s.follow ? meetStride(a, lx, lz, r, speed, dt) :
        min(r, speed * dt) * turnStride(a, lx, lz, dt);
      if (hold && meeting) turnStride(a, sin(s.yaw), cos(s.yaw), dt);
      a.x += lx * step; a.z += lz * step; a.wt += dt; a.gaitMode = 1;
    } else {
      a.x = s.x; a.z = s.z;
      if (meeting) turnStride(a, sin(s.yaw), cos(s.yaw), dt);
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

// One screen throughout the disagreement. The second friend points
// after the first has had time to lower the arm and turn to listen.
for (const hz of [10, 30, 120]) for (const bag of [false, true]) {
  const all = [walker(-2, 8, 1, 28), walker(2, 8, -1, 27)];
  if (bag) for (const p of all) p.carry = {w:.09};
  const scenes = createStreetScenes({ ok:pave, wall:()=>false, rand });
  scenes.step(0, 0, all, 0, 0, 15);
  const scene = scenes.start('way'), [a, b] = scene.cast;
  let phone, reply = false;
  for (let i = 1; i < hz * 24 && scenes.live.includes(scene); i++) {
    scenes.step(i / hz, 1 / hz, all, 0, 0, 15);
    if (!scenes.live.includes(scene)) break;
    for (const p of all) {
      const yaw = p.yaw;
      move(p, 1 / hz);
      const d = p.yaw - yaw;
      assert.ok(Math.abs(atan2(sin(d), cos(d))) * hz <= 5.201);
    }
    if (a.act?.hold) {
      phone ||= a.act;
      assert.equal(a.act, phone);
      assert.equal(phone.name, bag ? 'text' : 'map_point');
      if (bag) assert.equal(phone.side, 'L');
      else if (phone.arg.age > .8 && phone.arg.age < 1.25) {
        const d = b.x - a.x, e = b.z - a.z, sign = phone.side === 'L' ? 1 : -1;
        assert.ok(Math.abs(Math.hypot(d, e) - .72) < .01);
        assert.ok(sign * (d * cos(a.yaw) - e * sin(a.yaw)) > .68);
        assert.ok(cos(b.yaw - a.yaw) > .45, 'read the screen together');
      }
    }
    if (!reply && b.act?.name === 'point') {
      assert.ok(phone && a.act === phone);
      if (bag) assert.equal(b.act.side, 'L');
      else assert.ok(phone.arg.age > 4.3 && phone.arg.age < 6);
      reply = true;
    }
  }
  assert.ok(reply && scenes.stats.ended === 1 && !a.act?.hold);
}

// A near shop behind the pair is no reason to reach across the
// other person's face. Use a place ahead. Only step off together
// when the pavement and both walkers' next legs allow it.
for (const hz of [10, 30, 120]) for (const stop of ['none', 'kerb', 'passer', 'split']) {
  const all = [walker(-1, 8, 1, 26), walker(1, 8, stop === 'split' ? -1 : 1, 28)];
  let asked = 0, held, start, joined = 0;
  const target = { kind: 'exit', x: 4, z: 23 };
  const scenes = createStreetScenes({ rand: () => .8, wall: () => false,
    ok: (x, z) => pave(x, z) && (stop !== 'kerb' || x < 0 || z < 8.5),
    directions: () => { asked++; return [{ kind:'cv', x:0, z:7 }, target]; } });
  scenes.step(0, 0, all, 0, 0, 15);
  const scene = scenes.start('way'), [a, b] = scene.cast;
  for (let i = 1; i < hz * 25 && scenes.live.includes(scene); i++) {
    scenes.step(i/hz, 1/hz, all, 0, 0, 15);
    if (!scenes.live.includes(scene)) break;
    for (const p of [a, b]) move(p, 1/hz);
    if (a.act?.name === 'map_point') {
      if (!held) {
        held = a.act; start = [a.z, b.z];
        if (stop === 'passer') all.push(walker(0, 9.15, -1, 55, { wt: 70 }));
      }
      if (held.arg.age > 2.6 && held.arg.age < 3.1)
        assert.ok(Math.abs(a.st.yaw - atan2(target.x - a.x, target.z - a.z)) < .02);
    }
    if (held && a.z > start[0] + .1) {
      assert.ok(!a.act?.hold && b.st);
      assert.ok(hypot(a.x-b.x, a.z-b.z) > .6);
      assert.ok(Math.abs(a.z-b.z) < .14);
      joined = min(a.z-start[0], b.z-start[1]);
    }
  }
  assert.ok(held && asked === 1 && scenes.stats.ended === 1);
  if (stop === 'none') assert.ok(joined > 1.25 && joined < 2.3);
  else assert.equal(joined, 0, stop);
  assert.equal(a._tz, LONG);
  assert.equal(b._tz, stop === 'split' ? -LONG : LONG);
}

// Ask once, let both people turn to the actual location and make
// sure even a fast client walks the final centimetres to the mark.
for (const hz of [10, 30, 120]) for (const mode of ['exit','mk','cv','near','across','unknown','interrupt']) {
  const all = [walker(-2, 8, 1, 31), walker(2, 8, -1, 23)];
  let target, requests = 0;
  const scenes = createStreetScenes({ ok:pave, wall:()=>false, rand:()=>.8,
    directions(x,z) {
      requests++;
      if (mode === 'unknown') return [];
      const across = mode === 'across', kind = ['exit','mk'].includes(mode) ? mode : 'cv';
      target = {kind, x:across ? x - 20 : x, z:across ? z : z + (mode === 'near' ? .2 : mode === 'cv' ? 32 : 103)};
      return [target];
    } });
  scenes.step(0, 0, all, 0, 0, 15);
  const scene = scenes.start('ask'), [a,b] = scene.cast;
  const actions = new Set(), lines = new Set();
  const interrupt = mode === 'interrupt';
  let gone = false, age = 0, both = false;
  for (let n = 1; n < 22*hz && scenes.live.includes(scene); n++) {
    const stop = interrupt && a.act?.name === 'text';
    scenes.step(n/hz, 1/hz, all, 0, 0, 15, stop ? b.npc.uuid : null);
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

  // The owner starts out walking. Both must stop close enough to
  // pass the phone without a jump or a long reach.
  const walkers = [walker(.2, 5, 1, 30), walker(0, 10, 1, 42)];
  // The previous one-shot can still be in the request slot minutes later.
  if (hz !== 30) walkers[1].act = { name:'take', two:true };
  scenes.step(41, dt, walkers, 0, 0, 15);
  const lost = scenes.start('dropped');
  assert.ok(lost);
  const [finder, receiver] = lost.cast;
  let gap, heard;
  for (let i = 1; i <= 25 * hz && scenes.live.includes(lost); i++) {
    scenes.step(41 + i * dt, dt, walkers, 0, 0, 15);
    for (const a of walkers) {
      const old = a.yaw;
      assert.ok(move(a, dt) < 3.9);
      const turn = a.yaw - old;
      assert.ok(Math.abs(atan2(sin(turn), cos(turn))) * hz <= 5.201);
    }
    if (finder.st?.follow && receiver.st) {
      if (!heard) {
        heard = hypot(finder.x - receiver.x, finder.z - receiver.z);
        assert.ok(receiver.st.z > receiver.z, 'finish a step before turning');
      }
      assert.equal(finder.st.returnTo, receiver.npc);
      assert.equal(receiver.st.peer, finder);
    }
    if (finder.act?.name === 'give' && receiver.st)
      assert.ok(cos(receiver.st.yaw - receiver.yaw) > .9, 'the owner has turned before the handoff');
    if (finder.act?.name === 'give' && receiver.act?.name === 'take')
      gap = hypot(finder.x - receiver.x, finder.z - receiver.z);
  }
  assert.ok(heard > 2 && heard <= 7.2, 'stop and turn on hearing the caller before they catch up');
  assert.ok(gap > .7 && gap < 1.09, `${hz} Hz: lost phone out of reach, ${gap} m`);
  assert.ok(!scenes.live.includes(lost));

  // The owner starts to cross or finds another task during the chase.
  // Neither person should be called back to an old handoff.
  for (const change of ['cross', 'action', 'pickup', 'replace', 'waiting']) {
    const pair = [walker(.2, 5, 1, 30), walker(0, 10, 1, 42)];
    const scenes = createStreetScenes({ ok: pave, wall: () => false, rand: () => .92 });
    const start = 0, action = { name:'watch', hold:change !== 'pickup' };
    scenes.step(start, dt, pair, 0, 0, 15);
    if (change === 'pickup') {
      pair[1].act = { name:'watch', hold:true };
      assert.ok(!scenes.start('dropped'));
      pair[1].act = { name:'watch' };
    }
    const interrupted = scenes.start('dropped');
    assert.ok(interrupted);
    const [caller, owner] = interrupted.cast;
    let switched = false;
    for (let j = 1; j < 18 * hz && scenes.live.includes(interrupted); j++) {
      scenes.step(start + j * dt, dt, pair, 0, 0, 15);
      if (change !== 'waiting' || switched) assert.ok(!owner.st);
      if (change === 'pickup' && !switched && caller.act?.name === 'pick_up') {
        owner.act = action;
        switched = true;
      }
      if (!switched && caller.st?.follow && (change !== 'waiting' || owner.st)) {
        if (change === 'cross') owner._crossWalk = true;
        else if (change === 'action') owner.act = action;
        else owner.npc = { ...owner.npc, uuid:'replacement' };
        switched = true;
      }
      for (const p of pair) move(p, dt);
    }
    assert.ok(switched && !scenes.live.includes(interrupted) && !caller.st);
    if (change === 'action' || change === 'pickup') assert.equal(owner.act, action);
  }

  // The finder has a bag in each hand. Call the owner back, leave
  // room to turn and let the one free hand reach the original mark.
  for (const stop of ['none', 'blocked', 'busy']) {
    const pair = [walker(.2,5,1,30,{carry:{w:.1},sbg:1}), walker(0,10,1,42,{carry:{w:.1}})];
    let blocked = false, braked = false, turned = false, called = false, picked = false, thanked = false;
    const scenes = createStreetScenes({ ok:(x,z)=>!blocked && pave(x,z), wall:()=>false, rand:()=>.92 });
    scenes.step(1, dt, pair, 0, 0, 15);
    const script = scenes.start('dropped');
    assert.ok(script);
    const [caller, owner] = script.cast;
    for (let i=1; i<22*hz && scenes.live.includes(script); i++) {
      const now=1+i*dt;
      scenes.step(now,dt,pair,0,0,15);
      called ||= caller.gm>now;
      assert.ok(!caller.act?.hold && caller.act?.name!=='give');
      if (owner.st && !braked) {
        assert.ok(owner.st.z>owner.z);
        braked=true;
      }
      if (owner.st?.z<owner.z-1 && !turned) {
        turned=true;
        if (stop==='blocked') blocked=true;
        if (stop==='busy') owner.sbg=1;
      }
      if (owner.act?.name==='pick_up') {
        assert.equal(owner.act.side,'L');
        const point=owner.act.at();
        assert.ok(Math.abs(hypot(point.x-owner.x,point.z-owner.z)-.4)<.09);
        assert.ok(hypot(point.x-caller.x,point.z-caller.z)<.49);
        picked=true;
      }
      thanked ||= owner.act?.name==='bow';
      for (const p of pair) assert.ok(move(p,dt)<1.26);
    }
    assert.ok(called && braked && turned && !caller.st && !owner.st);
    assert.equal(picked,stop==='none');
    assert.equal(thanked,picked);
  }
  // Changes in the last metre can invalidate the offer, or happen
  // after the finder has already reached out but before acceptance.
  for (const stop of ['step', 'turn', 'wall', 'late', 'hands', 'cross']) {
    const pair=[walker(.2,5,1,30,{carry:{w:.1}}),walker(0,10,1,42)];
    let switched=false, blocked=false, picked=false, offered=false, took=false;
    const scenes=createStreetScenes({ ok:(x,z)=>!blocked && pave(x,z), wall:()=>false, rand:()=>.92 });
    scenes.step(1,dt,pair,0,0,15);
    const script=scenes.start('dropped');
    assert.ok(script);
    const [caller,owner]=script.cast;
    for (let i=1;i<22*hz && scenes.live.includes(script);i++) {
      scenes.step(1+i*dt,dt,pair,0,0,15);
      if (caller.act?.name==='pick_up') {
        assert.equal(caller.act.side,'L');
        picked=true;
      }
      if (caller.act?.name==='give') {
        assert.equal(caller.st.returnTo,undefined);
        if (!offered) assert.ok(cos(owner.yaw-owner.st.yaw)>.89);
        offered=true;
      }
      took ||= owner.act?.name==='take';
      if (!switched && (stop==='late' ? offered : caller.st?.returnTo && !caller.st.follow && owner.st)) {
        if (stop==='step') owner.y+=1;
        if (stop==='turn') owner.yaw=0;
        if (stop==='wall' || stop==='late') blocked=true;
        if (stop==='hands') caller.sbg=1;
        if (stop==='cross') owner._crossWalk=true;
        switched=true;
      }
      for (const p of pair) move(p,dt);
    }
    assert.ok(switched && picked && !caller.st && !owner.st);
    assert.equal(offered,stop==='turn' || stop==='late');
    assert.equal(took,stop==='turn');
  }
}

// Approach from either side, including three people nearly in line.
// Nobody should have to walk through somebody to get into the picture.
for (const hz of [10, 60, 120]) for (const sign of [-1, 1]) for (const kind of ['photo', 'selfie', 'bye']) {
  const peers = sign > 0;
  const a = walker(0, 8, 1, kind === 'bye' && !peers ? 34 : 26), b = walker(.1 * sign, 9, -1, 25), c = walker(0, 9.8, -1, 38);
  const all = kind === 'selfie' ? [a,b] : [a,b,c], dt = 1 / hz;
  // At the end of one shoot, another person blocks the preview spot.
  let blocked = false, posed = false, seen = false, shots = 0, last;
  let bows = 0, farewell = 0, answer = 0, previous;
  const ok = (x,z) => Math.abs(x) < 1.65 && !(blocked && sign*x > .4 && z > 9.5);
  const scenes = createStreetScenes({ ok, wall:()=>false, rand:()=>.92 });
  const gap = (a,b) => hypot(a.x-b.x, a.z-b.z);
  scenes.step(0, 0, all, 0, 0, 15);
  const scene = scenes.start(kind);
  assert.equal(scene?.cast[0], a);
  for (let i = 1; i < 38*hz && scenes.live.includes(scene); i++) {
    if (kind === 'photo' && sign < 0 && a.act?.name === 'bow') blocked = true;
    scenes.step(i*dt, dt, all, 0, 0, 15);
    for (const p of all) if (p.st) {
      const yaw = p.yaw;
      assert.ok(move(p, dt) < 1.81);
      assert.ok(Math.abs(atan2(sin(p.yaw-yaw), cos(p.yaw-yaw))) <= dt*5.201);
      assert.ok(ok(p.x,p.z));
    }
    for (const p of all) for (const q of all)
      if (p !== q && p.st && q.st) assert.ok(gap(p,q) > .44, kind + ' crossed another walker');
    if (kind === 'bye') {
      if (b.act !== last && b.act?.name.startsWith('bow')) bows++;
      last = b.act;
      if (b.act?.name === 'bow_deep') posed = true;
      if (!c.st && a.st?.peer === b && b.st?.peer === a) {
        const reply = peers ? b : a;
        if (!farewell && (peers ? a.act?.name === 'wave_small' : b.act?.name === 'bow' && bows === 3)) {
          farewell = i; previous = reply.act;
        }
        if (farewell && !answer && reply.act !== previous && reply.act?.name === 'nod') answer = i;
      }
    } else if (a.act?.name === 'selfie') {
      if (last !== a.act) shots++;
      last = a.act;
      assert.equal(a.act.side, sign > 0 ? 'L' : 'R');
      assert.ok(a.act.arg.pair && a.act.two);
      assert.ok(sign*b.x > .52 && gap(a,b) < .56);
      posed = true;
    } else if (a.act?.name === 'v_sign') {
      assert.equal(a.act.side, sign > 0 ? 'R' : 'L');
      assert.equal(b.act.side, sign > 0 ? 'L' : 'R');
      assert.ok(sign*b.x > .65 && c.act?.name === 'photo');
      posed = true;
    } else if (a.act?.name === 'text' && !a.gaitMode && !b.gaitMode && gap(a,b) < .7) {
      if (kind === 'selfie') assert.equal(a.act.side, last.side);
      else assert.ok(Math.abs(a.z - (blocked ? 8 : 10.05)) < .02);
      seen ||= sign*sin(a.yaw) > .25 && sign*sin(b.yaw) < -.6;
    }
  }
  assert.ok(posed && (kind === 'bye' || seen));
  if (kind === 'bye') {
    assert.equal(bows, peers ? 2 : 3, 'save the last bow for a senior colleague');
    assert.ok(farewell && (answer - farewell) / hz >= .2, 'the other colleague answers the wave or bow');
  }
  assert.equal(shots, kind === 'selfie' ? 3 : 0);
  assert.ok(!scenes.live.includes(scene) && !scenes.stats.cancelled);
}

// A companion holding a cup can still pose. A new action from an
// interruption belongs to its own event, even between script steps.
for (const immediate of [true, false]) {
  const a = walker(0, 8, 1, 25), b = walker(2, 8, -1, 25, { sbg: 4 });
  const scenes = createStreetScenes({ ok: pave, wall:()=>false, rand:()=>.92 });
  const all = [a,b];
  scenes.step(0, 0, all, 0, 0, 15);
  const s = scenes.start('selfie');
  for (let i = 1; i < 160 && b.act?.name !== 'v_sign'; i++) {
    scenes.step(i*.05, .05, all, 0, 0, 15);
    all.forEach(p => move(p,.05));
  }
  assert.equal(b.act?.side, 'R');
  const replacement = b.act = { name: 'wave', side: 'R' };
  if (immediate) scenes.leave(b);
  else scenes.step(8, .05, all, 0, 0, 15);
  assert.ok(!scenes.live.includes(s) && !a.st && !b.st && !a.act);
  assert.equal(b.act, replacement);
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
    for (const p of all) {
      const yaw = p.yaw;
      assert.ok(move(p, 1 / hz) < 3.9);
      const d = p.yaw - yaw;
      assert.ok(Math.abs(atan2(sin(d), cos(d))) * hz <= 5.201);
    }
    const gap = hypot(a.x - b.x, a.z - b.z);
    if (gap < 1.2 && a.st && b.st) approaching = true;
    if (a.act?.name === 'hug' && b.act?.name === 'hug' && a.st && b.st) {
      assert.ok(!blocked && gap > .32 && gap < .54, kind + ' hug at ' + gap);
      together = true;
    } else if (a.st && b.st) {
      if (together && a.st.go === -1 && b.st.go === -1) {
        for (const p of all) assert.ok(cos(p.st.yaw - p.yaw) > .97, 'keep facing the friend on the way back');
        backing = true;
      }
      if (a.act?.name === 'bow' || a.act?.name === 'wave_small') other = true;
      if (together && gap > .85) apart = true;
    }
  }
  assert.ok(blocked ? other && !together : together && apart && backing, kind + ' greeting at ' + hz + ' Hz');
  assert.ok(!scenes.live.includes(s));
}

// The first person walks away. Give them room to leave and wait for
// them to turn back. A crossing or a new task has priority over the reply.
for (const hz of [10, 30, 120]) for (const stop of ['none','cross','busy','loaded']) {
  const all = [walker(0, 5, 1, 26), walker(0, 9, -1, 28)];
  for (const p of all) {
    p.pts = [0, -LONG, 0, LONG];
    if (stop === 'loaded') p.carry = { w:.09 };
  }
  const scenes = createStreetScenes({ ok:pave, wall:()=>false, rand:()=>.14 });
  scenes.step(0, 0, all, 0, 0, 15);
  const s = scenes.start('quarrel');
  assert.ok(s);
  const [a,b] = s.cast, other = { name:'watch', hold:true }, path = b.pts;
  let left = 0, reached = false, hugged = false, back = false, blocked = false;
  for (let j=1; j<45*hz && scenes.live.includes(s); j++) {
    scenes.step(j/hz, 1/hz, all, 0, 0, 15);
    if (!scenes.live.includes(s)) break;
    for (const p of all) {
      const before = p.yaw;
      assert.ok(move(p, 1/hz) < 3.9);
      const d = p.yaw - before;
      assert.ok(Math.abs(atan2(sin(d),cos(d)))*hz <= 5.201);
      if (stop === 'loaded' && ['reach','talk_hand','talk_both','hips'].includes(p.act?.name))
        assert.ok(!p.act.two && p.act.side === 'L',p.act.name);
    }
    const gap = hypot(a.x-b.x, a.z-b.z);
    if (!a.st && b.st) {
      assert.ok(gap > .45, 'walk past the friend');
      if (++left === 4*hz && (stop === 'cross' || stop === 'busy')) {
        if (stop === 'cross') a._crossWalk = true;
        else a.act = other;
        blocked = true;
      }
    }
    if (blocked) assert.ok(!a.st, 'do not pull the walker back');
    if (b.act?.name === 'reach') {
      reached = true;
      assert.ok(gap > .7 && gap < 1.25);
      assert.ok(cos(a.st.yaw-a.yaw)>.9 && cos(b.st.yaw-b.yaw)>.9);
    }
    if (a.act?.name === 'hug') {
      assert.ok(gap > .35 && gap < .46);
      hugged = true;
    }
    if (hugged && a.st?.go === -1 && b.st?.go === -1) back = true;
  }
  assert.ok(!scenes.live.includes(s) && left);
  if (stop === 'busy' || stop === 'cross') {
    assert.ok(blocked && !reached && !hugged && !a._cp && !b._cp);
    assert.equal(b.pts,path);
    if (stop === 'busy') assert.equal(a.act,other);
  } else {
    assert.ok(reached && a._cp === b && b._cp === a);
    assert.equal(hugged,stop==='none');
    assert.equal(back,hugged);
  }
}

// A shopping bag and a cup fill opposite hands. Leave a full hand
// alone during the conversation and on the way out as well.
for (const load of [0,1,2]) {
  const all = [walker(-3, 7, 1, 27), walker(3, 7, 1, 27)];
  all[0].carry = { w:.1 };
  if (load > 0) all[0].sbg = 1;
  all[1].sbg = 1;
  if (load > 1) all[1].carry = { w:.1 };
  const scenes = createStreetScenes({ ok:pave, wall:()=>false, rand:()=>.24 });
  scenes.step(0, 0, all, 0, 0, 15);
  const s = scenes.start('friend');
  let paired = false, bye = false;
  for (let i=1; i<450 && scenes.live.includes(s); i++) {
    scenes.step(i/10, .1, all, 0, 0, 15);
    for (const p of all) {
      move(p, .1);
      const a = p.act;
      if (!a) continue;
      assert.ok(!a.two && a.name !== 'hug');
      if (a.name === 'nod') continue;
      assert.equal(a.side, p.carry ? 'L' : 'R', a.name);
      assert.ok(!(p.carry && p.sbg));
      if (a.name === 'high_five') paired = true;
      if (a.name === 'wave_small') bye = true;
    }
  }
  assert.equal(paired, load === 0);
  assert.equal(bye, load < 2);
  assert.equal(scenes.stats.ended, 1);
}

// Each walker originally had to walk through the other to get home.
// Leave a lane, wave once and only reclaim a free walker for the reply.
for (const busy of ['free', 'crossing', 'signal', 'gesture']) {
  const all = [walker(0, 7, 1, 26), walker(0, 11, -1, 27)];
  const scenes = createStreetScenes({ ok:pave, wall:()=>false, rand:()=>.25 });
  scenes.step(0, 0, all, 0, 0, 21);
  const s = scenes.start('seeoff'), [a, b] = s.cast, waves = new Set();
  let left = false, reply = false;
  const other = { name:'call', hold:true };
  for (let i = 1; i < 900 && scenes.live.includes(s); i++) {
    scenes.step(i / 30, 1 / 30, all, 0, 0, 21);
    if (!scenes.live.includes(s)) break;
    for (const p of all) move(p, 1 / 30);
    if (!b.st && !left) {
      left = true;
      if (busy === 'crossing') b._crossWalk = true;
      if (busy === 'signal') b.xg = 1;
      if (busy === 'gesture') b.act = other;
    }
    if (left) {
      assert.ok(hypot(a.x - b.x, a.z - b.z) > .5);
      if (a.act?.name === 'wave') waves.add(a.act);
      if (b.st) reply = true;
    }
  }
  assert.ok(left && waves.size === 1 && scenes.stats.ended === 1);
  assert.equal(reply, busy === 'free');
  if (busy === 'gesture') assert.equal(b.act, other);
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
  const door = { x:WIDE, z:8, y:0, nx:-1, nz:0 };
  const shop = { name:'한빛', clockId:'branch', sk:'conv', doors:[door] };
  // A person already leaving off camera is reserved, but did not walk
  // in through our door. They keep that exit time through another visit.
  {
    const a = walker(0, 45, 1, 42);
    const scenes = createStreetScenes({ ok: pave, wall: x => x > WIDE, unseen: () => true,
      weekend: () => false, wx: () => 'clear', harsh: () => false, quiet: () => true,
      spots: () => [{ x: 3, z: 8, y: 0 }], rand: () => .5,
      leaf: createShopDoor({ THREE, G }), shop: () => shop });
    for (let i = 1; i < 400 && !scenes.buying.length; i++) scenes.step(i / 20, .05, [a], 0, 0, 14);
    assert.equal(scenes.buying.length, 1);
    const v = scenes.buying[0], due = v.at;
    assert.equal(v.who, a.npc);
    assert.equal(scenes.stats.bought, 0);
    assert.deepEqual(scenes.shoppers(shop), []);
    scenes.passShopTime(1);
    assert.ok(Number.isFinite(v.seen));
    assert.equal(v.at, due - 1);
  }
  let checked = false;
  const w = play({ shop:()=>shop }, { gone:s=>{
    if (checked || !s.buying.length) return;
    const {a} = s.buying[0];
    const from = patch => s.shoppers({...shop,...patch}).map(v=>v.a);
    assert.deepEqual(from({}),[a]);
    assert.deepEqual(from({clockId:'other'}),[]);
    assert.deepEqual(from({doors:[{...door,y:3}]}),[]);
    assert.deepEqual(from({doors:[{...door,nx:1}]}),[]);
    assert.deepEqual(from({doors:[]}),[]);
    const who = a.npc;
    a.npc = {...who};
    assert.deepEqual(from({}),[],'recycled walker');
    a.npc = who;
    checked = true;
  } });
  assert.ok(checked);
  assert.ok(w.log.in >= 3 && w.log.out >= 3 && w.log.hand > 20, JSON.stringify(w.log)); assert.ok(w.log.most <= 6); assert.equal(w.left, w.inside.size); console.log('8 minutes at a shop:', JSON.stringify(w.log));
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
