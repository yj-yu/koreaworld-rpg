// What a visitor can do at the sights (public/journey/visit): the rules, without a page.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';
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
