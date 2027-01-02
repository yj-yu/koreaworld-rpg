// What a visitor can do at the sights (public/journey/visit): the rules, without a page.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';
import { ChunkCollider, pushWalker, walkSupport } from '../src/streamer.js';
import { createProps } from '../public/journey/visit/props.js';
import { personDouble } from './helpers/person-double.mjs';
import * as C from '../public/journey/visit/core.js';
import { SITES, TOURS, STAIRS } from '../public/journey/visit/sites.js';

const XZ = (la, lo) => [(lo - 126.978) * 88237.38, (37.5665 - la) * 110950], m = (a, b) => Math.hypot(XZ(...a)[0] - XZ(...b)[0], XZ(...a)[1] - XZ(...b)[1]);
// sites: names of their own, everything within reach, nobody at two sites at once
assert.equal(new Set(SITES.map(s => s.id)).size, SITES.length);
for (const s of SITES) {
  assert.ok(Object.keys(s.do).length, s.id);
  for (const [k, w] of Object.entries(s.do)) for (const v of Array.isArray(w?.[0]) ? w : [w]) { if (Array.isArray(v)) assert.ok(m(s.at, v) < s.r || SITES.some(o => o !== s && String(o.do[k]) === String(v)), `${s.id} ${k} inside the site, or the same spot as a neighbour's`); if (k === 'photo') assert.equal(v.length, 3, 'a photo spot knows which way to look'); }
  if (s.do.tour) for (const t of TOURS[s.do.tour].stops) assert.ok(m(s.at, [t[2], t[3]]) < s.r, `${t[1]} inside ${s.id}`);
  for (const o of SITES) if (o !== s) assert.ok(m(s.at, o.at) > Math.max(s.r, o.r), `${s.id} and ${o.id} apart`);
}
const flat = SITES.map(s => ({ ...s, x: XZ(...s.at)[0], z: XZ(...s.at)[1] }));
assert.equal(C.siteAt(flat, flat[0].x + 50, flat[0].z).id, 'haeundae'); assert.equal(C.siteAt(flat, 0, 0), null, 'nothing in Seoul');

// surf: deeper and slower farther out, waves run in and end, the shove goes to the beach and back a little
assert.equal(C.sinkAt(-3), 0); assert.ok(C.sinkAt(2) < C.sinkAt(5)); assert.equal(C.sinkAt(99), C.WADE.deep); assert.ok(C.dragAt(0) === 1 && C.dragAt(1.2) > .4 && C.dragAt(1.2) < .5);
{ let last = 1e9, end = 0; for (let t = 0; t < C.WAVE.every; t += .05) { const c = C.crestAt(t); if (c == null) { end = t; break; } assert.ok(c <= last + 1e-9, 'the crest only runs in'); last = c; } assert.ok(end > 4 && end < C.WAVE.every, 'one wave is over before the next'); assert.ok(last < 0, 'and runs up the sand'); }
assert.ok(C.shoveAt(1, .1) > 2 && C.shoveAt(1, 1.6) < 0 && C.shoveAt(1, 3) === 0);
assert.equal(C.meet(.5, 0, 0), 'dry'); assert.equal(C.meet(.5, .6, 0), 'hit'); assert.equal(C.meet(.5, .6, .5), 'over');
{ const hs = Array.from({ length: 20 }, (_, i) => C.waveOf(i).h); assert.ok(Math.max(...hs) <= 1 && Math.min(...hs) >= .35); assert.equal(hs.filter(h => h === .95).length, 4, 'one big wave in five'); }

// sunrise: the clock only runs forwards, from before the sun to after it; the bearing is north of east in summer, south in winter
{ const rise = 450; let last = 0; for (let u = 0; u <= 1; u += .02) { const h = C.riseClock(rise, u); assert.ok(h >= last); last = h; } assert.ok(C.riseClock(rise, 0) * 60 < rise - 20 && last * 60 > rise + 5); assert.equal(C.waitTill(rise, 7), 4); assert.ok(C.waitTill(rise, 8) > 1300); }
assert.ok(Math.abs(C.riseBearing(33.46, 355) - 118) < 2); assert.ok(Math.abs(C.riseBearing(33.46, 172) - 61.5) < 2); assert.ok(Math.abs(C.riseBearing(35, 80) - 90) < 2);

// arrows: with the lift of the bow a full draw without wind is in the middle; half a draw falls short of it; wind carries it aside
const L = C.lift(), eye = 1.55, B = C.BOW.board, at = o => C.flight({ pitch: L - (eye - B.cy) / C.BOW.range, ...o }), v = h => h.y + eye;
{ const h = at({}); assert.ok(!h.short); assert.equal(C.points(h.x, v(h)), 5); assert.ok(h.t > .5 && h.t < 1); }
{ const h = at({ power: .3 }); assert.ok(h.short || v(h) < B.low + .3, 'half drawn is weak'); }
{ const a = at({ wind: [2.8, 0] }), b = at({ wind: [-2.8, 0] }); assert.ok(a.x > .1 && b.x < -.1 && a.x < .6); }
assert.equal(C.points(1.2, 1), 0); assert.equal(C.points(.9, .5), 1); assert.equal(C.points(.3, B.cy), 3);
assert.equal(C.why({ short: true }), 'short'); assert.equal(C.why({}, .9, B.cy), 'right'); assert.equal(C.why({}, 0, 2.6), 'high');
assert.ok(C.tremble(1) < C.tremble(5) && C.power(.5) === .5 && C.power(3) === 1);
for (let t = 0; t < 2e5; t += 700) assert.ok(Math.abs(C.windAt(t)[0]) < 2.9);
assert.ok(C.archeryReward(50)[0] > C.archeryReward(18)[0]);

// Check the same cap and side queries the walker uses. Painted marks remain clear.
{
  const doc = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {} }) }) };
  const scene = new THREE.Scene(), first = new ChunkCollider();
  let c = first, y = 12;
  const props = createProps(THREE, scene, () => y, () => c);
  try {
    const a = Math.PI / 4, s = Math.sin(a), b = Math.cos(a);
    const add = (kind, x, options = {}) => props.add({ id: kind, x, y, z: -15, yaw: a, kind, ...options });
    const point = (p, x, z) => ({ x: p.x + x*b + z*s, z: p.z - x*s + z*b });
    const top = (p, x, z, h) => {
      const pos = { ...point(p, x, z), y: y + 3 };
      const foot = walkSupport(c, { pos }, pos.x, pos.z, 0, y, -Infinity);
      assert.ok(Math.abs(foot - (p.y + h)) < 1e-6, p.kind + ' at ' + [x, z, foot]);
    };
    const board = add('board', -20), line = add('line', -10), rack = add('hanbok', 0, { sets: [] });
    const target = add('target', 10, { board: C.BOW.board }), photo = add('photo', 20, { mark: [0, 0, 2] });
    const pig = add('pig', 30), stones = add('cairns', 40), post = add('stamp', 50, {
      redo() { props.remove(this); },
    });
    props.step(0, 0);
    assert.equal(scene.children.length, 1);
    top(board, .45, 0, 2);
    assert.ok(!c.hits(point(board, 0, .44), .01), 'outside the diagonal sign, inside its bounding box');
    top(line, -2.7, .2, 1.06);
    assert.ok(!c.hits(line, .35));
    top(rack, .9, 0, 1.91);
    top(rack, 2.05, .13, 1.56);
    top(target, 0, -.6, C.BOW.board.low + C.BOW.board.h * Math.cos(.262));
    top(photo, .2, .03, 1.42);
    assert.ok(!c.hits(point(photo, 0, 2), .35));
    top(pig, .28, .28, .36);
    top(pig, 0, .25, .89);
    top(stones, 0, 0, .09);
    top(post, 0, .18, .95);
    top(post, 0, -.15, 1.56);
    const pos = { ...point(rack, 0, .25), y };
    pushWalker(c, { pos, onGround: true }, pos.x + s*.3, pos.z + b*.3, .3);
    assert.ok(Math.hypot(pos.x - rack.x, pos.z - rack.z) >= .35);
    const mesh = props.meshes[0], count = c.extra.length;
    props.step(0, 0);
    assert.equal(props.meshes[0], mesh, 'a prop should never displace itself');
    c = new ChunkCollider();
    props.step(0, 0);
    assert.equal(first.extra.length, 0);
    assert.equal(c.extra.length, count);
    assert.equal(props.meshes[0], mesh);
    y += .25;
    props.step(0, 0);
    assert.ok(!c.hits(post, .12), 'the old post disappears on the same step as a ground correction');
    props.step(500, 0);
    assert.equal(c.extra.length, 0);
    assert.equal(scene.children.length, 0);
    props.step(0, 0);
    assert.ok(c.hits(board, .12));
  } finally {
    props.dispose();
    if (doc === undefined) delete globalThis.document;
    else globalThis.document = doc;
  }
  assert.equal(c.extra.length, 0);
  assert.equal(scene.children.length, 0);
}

// Releasing the string launches the arrow immediately. The right wrist
// follows through past the cheek instead of chasing the string forward.
{
  const clock = globalThis.performance;
  globalThis.document = { body: { append() {}, classList: { contains: () => false } }, createElement: () => ({ querySelector: () => ({}), remove() {} }) };
  globalThis.performance = { now: () => 1700 };
  try {
    const { createSurf } = await import('../public/journey/visit/surf.js');
    {
      let tick;
      const scene = new THREE.Scene(), P = new THREE.Vector3(0, 0, -1);
      const surf = createSurf({
        G: { THREE, scene, heightAt: () => 0 }, P, st: { onGround: true },
        afoot: () => true, water: (x, z) => z > 0, bestOf: () => 0, loop: fn => { tick = fn; },
      }, { id: 'test', x: 0, z: 0 });
      surf.step();
      tick(1 / 60);
      const wave = scene.getObjectByName('visit-surf'), tex = wave.material.map;
      assert.equal(wave.geometry.attributes.uv.count, wave.geometry.attributes.position.count);
      assert.ok(tex.generateMipmaps && tex.image.width <= 128);
      const alpha = tex.image.data.filter((_, i) => i % 4 === 3);
      assert.ok(alpha.some(a => a < 32) && alpha.some(a => a > 230), 'clear water between bubbles');
      const offset = tex.offset.clone();
      tick(.25);
      assert.equal(surf.info().crest, C.crestAt(.25));
      assert.equal(wave.material.map, tex);
      assert.ok(!offset.equals(tex.offset), 'foam travels across the surface');
      let freed = false;
      tex.addEventListener('dispose', () => { freed = true; });
      surf.dispose();
      assert.ok(freed && !wave.parent);
    }
    const { createArchery } = await import('../public/journey/visit/archery.js');
    const { createKit } = await import('../public/journey/visit/kit.js');
    const { interruptVisitors } = await import('../public/lib/visitor.js');
    // Use the real completion callbacks. Each case captures the owner at the
    // start, so an old frame cannot pay the next citizen or keep their seat.
    function activity(withStands = false) {
      const pos = new THREE.Vector3(), st = { mode: 'walk', pos, yaw: 0, camYaw: 0, camPitch: 0 };
      const fun = [], awards = [], saved = {}, npc = { life: { n: { uuid: 'a' } } };
      const G = { THREE, st, npc, scene: new THREE.Scene(), streamer: { collider: {} },
        keys: new Set(), life: { act: kind => fun.push(kind) }, hands: {},
        heightAt: () => 0, surfaceAt: () => 0, env: { applyTod() {} } };
      const kit = createKit({ G, saved, toXZ: (x, z) => [x, z], reward: (xp, won) => awards.push([xp, won]) });
      const frames = new Set();
      kit.loop = f => frames.add(f);
      kit.place = (x, z) => ({ x, y: 0, z });
      if (!withStands) kit.props.add = () => ({});
      function advance(seconds) {
        for (let i = 0; i < Math.round(seconds * 20); i++)
          for (const frame of [...frames]) if (frame(.05) === false) frames.delete(frame);
      }
      return { kit, G, st, pos, fun, awards, advance };
    }
    const later = globalThis.setTimeout;
    try {
      globalThis.setTimeout = () => 0; // Skip delayed hints and gestures.
      const { createClimb } = await import('../public/journey/visit/climb.js');
      for (const reset of ['none', 'switch', 'ride', 'trip']) {
        const { kit, G, pos, st, fun, awards, advance } = activity();
        const site = SITES.find(s => s.do.climb), id = site.do.climb, line = STAIRS[id].line;
        G.heightAt = (x, z) => x === line[0][0] && z === line[0][1] ? 0 : 20;
        const walk = createClimb(kit, site, id);
        walk.step();
        pos.set(line[0][0], 0, line[0][1]);
        walk.start();
        if (reset === 'switch') G.npc.life.n.uuid = 'b';
        if (reset === 'ride') st.bike = {};
        if (reset === 'trip') interruptVisitors(st);
        pos.set(line.at(-1)[0], 20, line.at(-1)[1]);
        advance(2);
        assert.deepEqual(fun, reset === 'none' ? ['fun'] : [], 'stair finish / ' + reset);
        assert.deepEqual(awards, reset === 'none' ? [[C.CLIMB.xp, C.CLIMB.won]] : [], reset);
        walk.dispose();
      }
      const { createStones } = await import('../public/journey/visit/stones.js');
      {
        const { kit, st, G, awards, fun, advance } = activity(true);
        const c = G.streamer.collider = new ChunkCollider();
        const create = document.createElement;
        document.createElement = tag => tag === 'canvas' ? { getContext: () => ({ fillRect() {} }) } : create(tag);
        const tower = createStones(kit, {}, [0, 0]);
        tower.step();
        kit.props.step(0, 0);
        const base = c.extra.length;
        assert.equal(base, 10);
        function stack(n) {
          tower.start();
          assert.equal(c.extra.length, base);
          for (let i = 0; i < n; i++) {
            advance(Math.PI / (1.9 + .22 * i));
            tower.press();
            advance(.2);
          }
          assert.equal(tower.info().on.n, n);
        }
        stack(0); tower.end();
        stack(1); tower.end();
        assert.equal(c.extra.length, base + 1);
        stack(3); tower.end();
        kit.props.step(0, 0);
        assert.equal(c.extra.length, base + 3);
        assert.ok(c.footingAt({ x: 0, z: 0 }, 0, 1) > .3);
        advance(121);
        assert.equal(c.extra.length, base);
        assert.equal(G.scene.getObjectByName('visit-stones'), undefined);
        assert.deepEqual(awards, [C.stackReward(1), C.stackReward(3)], 'one stone must not consume the three-stone milestone');
        assert.deepEqual(fun, ['fun', 'fun']);
        // Old saves put even a single stone in the three-stone tier.
        kit.saved.visit = { best: { stones: 2 }, done: { 'stones:3': 123 } };
        stack(3); tower.end();
        assert.equal(kit.saved.visit.done['stones:1'], 123);
        assert.deepEqual(awards.at(-1), C.stackReward(3));
        stack(3);
        const seat = st.seat = () => true, view = st.airView = {};
        advance(.1);
        tower.end();
        assert.equal(st.seat, seat);
        assert.equal(st.airView, view);
        st.seat = st.airView = null;
        stack(1);
        G.npc.life.n.uuid = 'b';
        tower.end();
        tower.dispose();
        kit.props.dispose();
        document.createElement = create;
        assert.equal(c.extra.length, 0);
        advance(1);
        assert.deepEqual(fun, ['fun', 'fun', 'fun']);
        assert.equal(awards.length, 3);
        assert.equal(G.scene.children.length, 0);
      }
      const { createSunrise } = await import('../public/journey/visit/sunrise.js');
      for (const reset of ['none', 'leave', 'seat', 'wish', 'trip']) {
        const { kit, st, fun, awards, advance } = activity();
        kit.lookout = () => ({ x: 0, z: 0 });
        const sun = createSunrise(kit, { id: 'coast', name: 'coast' }, [37, 129]);
        sun.step();
        kit.place = () => null;
        sun.start();
        advance(C.RISE.seconds * .75);
        if (reset === 'trip') interruptVisitors(st);
        if (reset === 'leave') sun.dispose();
        if (reset === 'wish') { const out = []; sun.near(out); out[0].run(); }
        const seat = reset === 'seat' ? (st.seat = () => true) : null;
        advance(C.RISE.seconds);
        const completed = reset === 'none' || reset === 'wish';
        assert.deepEqual(fun, completed ? ['fun'] : [], 'sunrise / ' + reset);
        assert.equal(awards.length, reset === 'wish' ? 2 : Number(completed));
        assert.equal(st.seat, seat);
        sun.dispose();
      }
      const { createPig, createRound } = await import('../public/journey/visit/temple.js');
      for (const outcome of ['cancel', 'switch', 'leave', 'touch', 'retry']) {
        const { kit, G, awards, fun } = activity();
        const pig = createPig(kit, {}, [0, 0]);
        let hand;
        G.hands.do = (_, point, action) => {
          hand = action;
          if (outcome === 'retry' && !G.retried) { G.retried = true; throw new Error('interrupted'); }
          return true;
        };
        pig.step();
        if (outcome === 'retry') {
          const warn = console.warn;
          try {
            console.warn = (tag, e) => { assert.equal(tag, '[visit] pig'); assert.equal(e.message, 'interrupted'); };
            await pig.start();
          } finally { console.warn = warn; }
        }
        const action = pig.start();
        if (outcome === 'switch') G.npc.life.n.uuid = 'b';
        if (outcome === 'leave') pig.dispose?.();
        if (outcome !== 'cancel') { hand.touch(); hand.touch(); }
        await action;
        hand.touch();
        const ok = outcome === 'touch' || outcome === 'retry';
        assert.deepEqual(fun, ok ? ['fun'] : [], 'pig / ' + outcome);
        assert.deepEqual(awards, ok ? [[20, 300]] : []);
        assert.equal(pig.info().busy, false);
      }
      for (const leave of [true, false]) {
        const { kit, st, pos, fun, advance, awards } = activity();
        const round = createRound(kit, {}, [[0, 0], [18.5, 0]]);
        pos.set(0, 0, -4);
        round.start();
        for (let i = 1; i <= 16 * C.ROUND.turns + 1; i++) {
          if (leave && i === 22) interruptVisitors(st);
          const a = i * Math.PI / 8;
          pos.set(4 * Math.sin(a), 0, -4 * Math.cos(a));
          advance(.05);
        }
        assert.deepEqual(fun, leave ? [] : ['fun']);
        assert.equal(awards.length, leave ? 0 : 1);
        round.dispose();
        assert.ok(!st.seat);
      }
      {
        const { kit, pos, st, fun, awards } = activity();
        let frame;
        kit.loop = f => { frame = f; };
        kit.water = (x, z) => z > 0;
        pos.set(0, 1, 3);
        st.onGround = false;
        const surf = createSurf(kit, { id: 'coast', x: 0, z: 0 });
        surf.step();
        // Sample each wave on both sides of the player and start the next.
        frame(.1);
        const jump = () => { frame(.1); frame(5); frame(3); };
        for (let i = 0; i < 5; i++) jump();
        assert.equal(surf.info().run, 5);
        assert.deepEqual(fun, ['fun'], 'one boost per streak, not every wave or XP milestone');
        assert.deepEqual(awards, [C.surfReward(5).slice(1)]);
        interruptVisitors(st);
        jump();
        assert.equal(surf.info().run, 1);
        st.swimP = {};
        jump();
        assert.equal(surf.info().run, 0);
        assert.equal(fun.length, 2);
        st.swimP = null;
        jump();
        assert.equal(fun.length, 3);
        surf.dispose();
      }
    } finally { globalThis.setTimeout = later; }
    for (const [hz, body] of [[24, 'm'], [60, 'f']]) {
      const a = personDouble({ body }), dt = 1 / hz, st = { mode: 'walk', pos: new THREE.Vector3() };
      const charges = [], fun = [], awards = [], npc = { life: { n: { uuid: 'a' } } };
      const G = globalThis.__game = {
        THREE, st, npc: () => npc, keys: new Set(), scene: new THREE.Scene(), getPerson: () => a.obj,
        ensureQuests: async () => ({ stats: () => ({ won: 10000 }), addWon: n => charges.push(n) }),
        life: { act: name => fun.push(name) },
      };
      const kit = createKit({ G, toXZ: () => [0, 0], saved: {}, reward: xp => awards.push(xp) });
      let frame;
      kit.body = () => a.obj;
      kit.loop = fn => { frame = fn; return () => { frame = null; }; };
      const range = createArchery(kit, { id: 'suwon' }, []);
      Object.assign(range.at, { yaw: 0, y: 0, board: { x: 0, y: 0, z: C.BOW.range } });
      function choice() { const out = []; range.near(out); return out[0].run; }
      const old = choice();
      npc.life.n.uuid = 'b';
      await old();
      const waiting = choice()();
      interruptVisitors(st);
      await waiting;
      const distant = choice()();
      st.pos.x = 6;
      await distant;
      assert.equal(st.pos.x, 6, 'no pull back to the line after leaving the sign');
      assert.deepEqual(charges, []);
      // The list can still start a round from six metres. Two simultaneous
      // requests must share one charge, one bow and one pair of controls.
      await Promise.all([range.start(), range.start()]);
      assert.deepEqual(charges, [-C.BOW.price]);
      assert.equal(G.scene.children.length, 2);
      const pull = choice();
      const joint = name => a.joints[name + '.R'].getWorldPosition(new THREE.Vector3());
      function tick(pitch = (eye - B.cy) / C.BOW.range) {
        st.camYaw = Math.PI; st.camPitch = pitch;
        st.seat(dt); frame(dt);
        const { do: name, arg, side } = st.seat.doing;
        a.acts.start(name, { arg, side }); a.step(dt);
      }
      pull();
      for (let i = 0; i < hz; i++) tick();
      const wrist = joint('Wrist'), path = [], sh = C.tremble(1);
      const hit = at({ pitch: L - st.camPitch + sh * Math.sin(7), yaw: -sh * Math.sin(9.1), wind: C.windAt(1700), path });
      let elbow = joint('LowerArm');
      range.press();
      assert.equal(range.info().left, C.BOW.arrows - 1);
      assert.deepEqual(fun, [], 'the first arrow is still in flight');
      const sticks = G.scene.getObjectByName('visit-arrows'), matrix = new THREE.Matrix4();
      for (let i = 1; i <= hz; i++) {
        tick();
        const next = joint('LowerArm');
        assert.ok(next.distanceTo(elbow) < 3.6 * dt, 'elbow moves continuously after release');
        elbow = next;
        if (i === 1) {
          const [x, y, z] = path[Math.floor(dt * 240)];
          sticks.getMatrixAt(2, matrix);
          const tip = new THREE.Vector3(0, 0, .5).applyMatrix4(matrix);
          assert.ok(tip.distanceTo(new THREE.Vector3(-x, eye + y, z)) < .0001, 'first flight step');
          sticks.getMatrixAt(0, matrix);
          assert.ok(Math.abs(new THREE.Vector3().setFromMatrixScale(matrix).z - .6) < .001, 'released string');
        }
        if (i === Math.round(.16 * hz)) assert.ok(joint('Wrist').z < wrist.z - .025, 'hand follows through');
        if (i === Math.round(.30 * hz)) assert.ok(joint('Wrist').y < wrist.y - .08, 'hand drops');
      }
      assert.equal(range.info().total, C.points(hit.x, v(hit)));
      assert.deepEqual(fun, ['fun']);
      assert.equal(st.seat.doing.arg.release, null);
      // A miss into the ground can land before the hand has come down.
      range.press();
      for (let i = 0; i < hz; i++) tick(.35);
      range.press();
      for (let i = 0; i < .2 * hz; i++) tick(.35);
      assert.ok(st.seat.doing.arg.release);
      range.press();
      assert.equal(range.info().state, 'draw');
      for (let i = 0; i <= .25 * hz; i++) tick(.35);
      assert.equal(st.seat.doing.arg.release, null, 'ready to release the next arrow');
      range.press();
      assert.equal(range.info().left, C.BOW.arrows - 3);
      range.end();
      assert.equal(awards.length, 1);
      assert.deepEqual(fun, ['fun'], 'one boost per round');
      assert.ok(!st.seat && !st.airView && !frame && !G.scene.children.length);

      await choice()();
      pull();
      assert.equal(range.info().state, 'rest', 'the previous round cannot draw a new arrow');
      range.press(); frame(.5); range.press();
      assert.equal(range.info().left, C.BOW.arrows - 1);
      const view = st.airView = { next: true };
      npc.life.n.uuid = 'c';
      assert.equal(frame(dt), false);
      assert.ok(!st.seat && !frame && !G.scene.children.length);
      assert.equal(st.airView, view);
      assert.deepEqual(fun, ['fun']);
      assert.equal(awards.length, 1);
      st.airView = null;
      const leaving = range.start();
      range.dispose();
      await leaving;
      assert.deepEqual(charges, [-C.BOW.price, -C.BOW.price]);
      assert.ok(!st.seat && !G.scene.children.length);
      a.dispose();
    }
  } finally {
    globalThis.performance = clock; delete globalThis.document; delete globalThis.__game;
  }
}

// stamps: start anywhere, the nearest one left is next
{ const stops = [{ id: 'a', x: 0, z: 0 }, { id: 'b', x: 100, z: 0 }, { id: 'c', x: 300, z: 0 }]; assert.equal(C.nextStop(stops, { a: 1 }, 10, 0).stop.id, 'b'); assert.equal(C.nextStop(stops, { a: 1, b: 1, c: 1 }, 0, 0), null); assert.deepEqual(C.tourState(stops, { a: 1, b: 1 }), { n: 2, of: 3, done: false }); assert.ok(C.tourState(stops, { a: 1, b: 1, c: 1 }).done); }

// hanbok: every piece is a pack of the game, for both bodies; no coat over a chima or over a jacket with its ribbon
const packs = new Set(fs.readdirSync(new URL('../public/people-packs/', import.meta.url)));
for (const s of C.SETS) for (const sex of ['f', 'm']) { const w = C.hanbokWear(s, sex), names = w.map(x => x[0]); for (const [n, hex] of w) { assert.ok(packs.has(`${n}-${sex}.kpl`), `${n}-${sex}`); assert.match(hex, /^#[0-9a-f]{6}$/); } assert.ok(!(names.includes('durumagi') && (names.includes('chima') || names.includes('jeogori')))); }
assert.ok(packs.has('gomusin-f.kpl') && packs.has('gomusin-m.kpl'));
// stairs: the line runs within the site, from one end to the other
{ const s = SITES.find(s => s.do.climb), [x, z] = XZ(...s.at), l = STAIRS[s.do.climb].line; for (const p of l) assert.ok(Math.hypot(p[0] - x, p[1] - z) < s.r); assert.equal(C.along(l, ...l[0]).u, 0); assert.equal(C.along(l, ...l.at(-1)).u, 1); let u = -1; for (const p of l) { const q = C.along(l, ...p); assert.ok(q.u > u && q.d < 1e-6); u = q.u; } assert.ok(C.along(l, l[0][0], l[0][1] + 20).d > C.CLIMB.off); }

// round the pagoda: clockwise from above counts up, whichever side one starts on
{ const go = dir => { let s = 0; for (let i = 0; i < 100; i++) { const a = dir * i / 100 * 2 * Math.PI, b = dir * (i + 1) / 100 * 2 * Math.PI; s += C.turned(5 * Math.sin(a + 3), -5 * Math.cos(a + 3), 5 * Math.sin(b + 3), -5 * Math.cos(b + 3)); } return s / 2 / Math.PI; }; assert.ok(Math.abs(go(1) - 1) < 1e-9 && Math.abs(go(-1) + 1) < 1e-9); assert.ok(C.turned(0, -5, 1, -5) > 0, 'from the north side towards the east'); }

// stones: a straight tower stands, one far off falls, a lean adds up; each stone can be missed and each can be put down well
{ const n = C.STACK.r.length; assert.equal(C.gives(Array(n).fill(0)), null); assert.equal(C.gives([.13]), -1); assert.equal(C.gives([0, .09]), 0); assert.equal(C.gives(Array.from({ length: n }, (_, i) => i * .045)) == null, false, 'a lean adds up');
  for (let i = 1; i < n; i++) { let good = 0, bad = 0; for (let t = .35; t < 30; t += 1 / 60) C.gives([...Array(i).fill(0), C.swayAt(i, t)]) == null ? good++ : bad++; assert.ok(good > 150 && bad > 150, `stone ${i}: ${good} good, ${bad} bad moments`); }
  assert.ok(C.stackReward(7)[0] > C.stackReward(5)[0] && C.stackReward(5)[0] > C.stackReward(3)[0]); }

// filled messages read as whole English
{ const rd = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => JSON.parse(rd('public/i18n/en.json')) }) };
  vm.runInContext(rd('public/i18n/i18n.js'), vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise })); await win.__i18n.enable();
  for (const [ko, en] of [['💫 148칸을 52초에 올랐어요. +25 XP, 800원', '💫 148 steps climbed in 52 s. +25 XP, 800 won'], ['💫 148칸을 40초에 올랐어요. 새 기록!', '💫 148 steps climbed in 40 s. New record!'], ['🪨 돌 5개를 쌓고 소원을 빌었어요. +25 XP, 700원', '🪨 5 stones high, and a wish made. +25 XP, 700 won'], ['🪨 돌 3개를 쌓았어요', '🪨 Stones stacked: 3'],
    ['🙏 석가탑을 오른쪽에 두고 세 바퀴 돌아요', '🙏 Keep Seokgatap Pagoda on your right and walk around it three times'], ['🙏 다보탑 탑돌이 세 바퀴를 마치고 소원을 빌었어요. +30 XP', '🙏 You walked three times around Dabotap Pagoda and made a wish. +30 XP'], ['돌 놓기 (3/7)', 'Let go of the stone (3/7)'], ['최고 기록 52초', 'Best time: 52 s']]) assert.equal(win.__i18n.tr(ko), en); }
console.log(`[PASS] visit: ${SITES.length} sites, surf, sunrise, archery, stamps, hanbok, stairs, pagodas, stones`);
