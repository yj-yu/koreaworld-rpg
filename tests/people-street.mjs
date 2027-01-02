import { createSharedMeals } from '../public/npc/shared-meal.js';
// What npc.js decides for a citizen must reach the hands of the realistic people: the right thing in the right hand, once, and put away again.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createActor, GESTURES } from '../public/people/gestures.js';
import { createHabits, DRAWN } from '../public/people/habits.js';
import { createHeld } from '../public/people/held.js';
import { createProps, HELD } from '../public/people/props.js';
import { createPoser } from '../public/people/poser.js';
import { openMotion } from '../public/avatar/motion-clips.js';
import { createDriver, pickClip } from '../public/people/actor.js';
import { STY } from '../public/npc/walk-style.js';

const read = f => readFileSync(new URL(f, import.meta.url)), rigs = JSON.parse(read('./fixtures/people-rigs.json')), file = read('../public/avatar-assets/motion.bin'), bank = openMotion(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
const citizen = o => ({ npc: { age: 40 }, x: 10, z: -4, y: 2, _gy: 2, yaw: 1.1, gaitMode: 0, _size: 1, ...o }), office = { w: .082, body: 0x7d5643 }, seat = { sit: true, st: { seatHeight: .45 } };
const at = (c, x, z) => ({ x: c.x + Math.cos(c.yaw) * x + Math.sin(c.yaw) * z, z: c.z - Math.sin(c.yaw) * x + Math.cos(c.yaw) * z, y: 4.4 });
function live(c, seconds = 1, options) { const acts = createActor(), h = createHabits(acts, { seed: 77, ...options }), run = s => { for (let t = 0; t < s; t += .05) { h.step(c, .05); acts.step(.05); } return acts.needs().map(x => `${x.name}.${x.side}`).sort().join(' '); }; return { acts, h, run, first: run(seconds) }; }

// A pair shares the meal clock, never a wrist clock. Keep the existing
// prop between bites and put it away when the shared event is over.
{
  const a=citizen({npc:{uuid:'first'},hs0:81}),b=citizen({npc:{uuid:'second'},x:11,hs0:389});
  const meals=createSharedMeals(),guests=[a,b];
  let completed=0;
  assert.ok(meals.start(a,b,()=>completed++));
  const hands=guests.map(c=>live(c,0));
  const grips=[],bites=[0,0],was=[false,false],replay=[];
  for (let i=0;i<280;i++) {
    for (const [j,c] of guests.entries()) {
      c.snack=c.st.sharedMeal.bite(true);
      c.wt-=.05;
      const {h,run}=hands[j];
      run(.05);
      const grip=h.get('snack');
      assert.ok(grip);
      grips[j]??=grip;
      assert.equal(grip,grips[j]);
      const up=grip.t>1.46 && grip.t<1.92;
      if (up && !was[j]) bites[j]++;
      was[j]=up;
    }
    replay.push(guests.map(c=>c.st.sharedMeal.foodTime));
    assert.equal(a.snack,b.snack);
    assert.ok(!was.every(Boolean),'friends should not bite in unison');
    meals.tick(guests,.05,()=>true);
  }
  assert.deepEqual(bites,[3,3]);
  assert.equal(completed,1);
  assert.ok(meals.start(b,a));
  for (const expected of replay) {
    for (const c of guests) { c.snack=c.st.sharedMeal.bite(true); c.wt-=.05; }
    assert.deepEqual(guests.map(c=>c.st.sharedMeal.foodTime),expected);
    meals.tick(guests,.05,()=>true);
  }
  for (const {run,acts} of hands) {
    run(.5);
    assert.ok(!acts.playing('snack'));
  }
}

// Ask how the other person is doing without handing them a bag.
for (const [items, side, one, none] of [
  [{}, 'R', false, false], [{ carry: office }, 'L', true, false],
  [{ sbg: 1 }, 'R', true, false], [{ carry: office, sbg: 1 }, 'R', false, true],
]) {
  const c = citizen({ ...items, re: { hot: true, pose: 'squat' } });
  const { h, run, first, acts } = live(c);
  const check = h.get('react');
  assert.equal(check.g.name, 'by_fallen');
  assert.equal(check.side, side);
  assert.equal(!!check.arg?.one, one);
  assert.equal(!!check.arg?.none, none);
  assert.equal(first, live(citizen(items)).first);
  c.re = null;
  assert.equal(run(1), first);
  assert.ok(!acts.playing('by_fallen'));
}

// A person feeling faint can still lean on the free knee. Do not
// sweep the cane or the shopping bag across the legs.
for (const [items,side] of [[{ carry: office },'L'],[{ sbg: 1 },'R'],[{ carry: office, sbg: 1 },null]]) {
  const c = citizen({ ...items, act: { name:'lean_knees', hold:true } });
  const { h, first } = live(c);
  const a = h.get('act');
  assert.equal(a.g.name, 'lean_knees');
  if (side) assert.equal(a.side, side);
  assert.equal(!!a.arg?.one, !!side);
  assert.equal(!!a.arg?.none, !side);
  assert.equal(first, live(citizen(items)).first);
}

// 1. one thing for every field, in the hand npc-places.js uses
const umbrella = (x, o) => { const c = citizen(o); c.soloCanopy = at(c, x, .3); return c; };
for (const [c, want, drawn] of [
  [citizen({ carry: office }), 'handbag.R', 0], [citizen({ carry: { ...office, rigid: true } }), 'briefcase.R', 0], [citizen({ carry: { h: .96, body: 0x593822 } }), 'cane.R', 0], [citizen({ carry: { w: .088, body: 0xebe3d2 } }), 'tote.R', 0],
  [umbrella(.2, { carry: office }), 'handbag.R umbrella.L', DRAWN.umbrella], [umbrella(-.2), 'umbrella.R', DRAWN.umbrella], [citizen({ strl: true }), 'stroller.R', DRAWN.stroller], [citizen({ trl: true }), 'trolley.L', DRAWN.trolley],
  [citizen({ sbg: 1 }), 'grocery-bag.L', DRAWN.bag], [citizen({ sbg: 3, carry: office }), 'handbag.R shopping-bag.L', DRAWN.bag], [citizen({ sbg: 4 }), 'cup-iced.L', DRAWN.bag], [citizen({ ws: STY.call }), 'phone.R', 0], [citizen({ ws: STY.screen, carry: office }), 'handbag.R phone.L', 0],
  [citizen({ smk: 1 }), 'cigarette.L', 0], [citizen({ snack: 3 }), 'skewer.R', 0], [citizen({ activity: 'dog_walk', gaitMode: 1 }), 'leash.L', 0], [citizen({ ...seat, sph: true }), 'phone.R', 0], [citizen({ ...seat, spoon: { lift: 0 } }), 'spoon.R', 0],
]) { const r = live(c); assert.equal(r.first, want); assert.equal(r.h.drawn, drawn, want); for (const n of ['strl', 'trl', 'sbg', 'smk', 'snack', 'sph', 'spoon', 'carry', 'soloCanopy', 'ws', 'activity']) c[n] = null; assert.equal(r.run(1.2), '', `${want} is not put away`); }

// The map hand stays on the screen while the free hand points. The
// simulation can be halfway through the exchange at the first draw.
for (const side of ['L', 'R']) {
  const other = side === 'L' ? 'R' : 'L', arg = {age:0};
  const c = citizen({ st: { scene:'way' }, act:{ name:'map_point', hold:true, two:true, side, arg } });
  const r = live(c);
  for (const age of [1, 3, 5, 8.5]) {
    arg.age = age;
    assert.equal(r.run(.3), 'phone.' + side);
    const hands = new Map();
    let look;
    GESTURES.map_point.run({side,other,arg,hand:(s,o)=>hands.set(s,o),head:(x,y)=>{look=y;}}, .2);
    if (age===1 || age===8.5) assert.ok((side==='L'?look:-look)>.32);
    else assert.equal(Math.abs(look),0);
    assert.equal(hands.get(side).hand,'phone');
    assert.equal(hands.get(other).k,age===3 ? 1 : 0);
  }
  c.act = null;
  assert.equal(r.run(.7),'');
}

// Use the same phone when a pair lowers it to see their selfie. The
// preview needs a second hand even if the left one holds the device.
for (const side of ['L', 'R']) {
  const c = citizen({ st: { scene: 'selfie' }, act: { name: 'selfie', side, two: true, arg: { pair: true } } });
  const r = live(c, 4.1);
  assert.equal(r.first, 'phone.' + side);
  c.act = { name: 'text', side, two: true, hold: true };
  for (let i = 0; i < 10; i++) {
    // Both poses are active during the blend. props.hold uses a key per hand.
    assert.deepEqual([...new Set(r.run(.05).split(' '))], [r.first]);
    assert.ok(!r.h.free.L && !r.h.free.R);
  }
  c.act = null;
  assert.equal(r.run(1), '');
}

// The counter is a stop, even for someone whose walk uses a phone.
// Keep a single prop across the ease-out boundary of each bite.
{
  const c = citizen({ stall: 'market', ws: STY.screen, snack: .5 });
  for (const masked of [false, true]) {
    c.snack = .5;
    const { h, acts, run } = live(c, 0);
    h.masked = masked;
    assert.equal(run(.4), 'skewer.R');
    const grip = h.get('snack');
    for (const t of [1.6, 4.24, 4.39, 4.7, 6.2, 9.17, 9.3, 13.94]) {
      c.snack = t;
      assert.equal(run(.15), 'skewer.R');
      assert.equal(h.get('snack'), grip);
      if (masked) assert.ok(grip.t < .1);
      else if (t === 6.2) assert.ok(grip.t > 1.5 && grip.t < 1.8);
    }
    c.snack = 0;
    assert.equal(run(.5), '');
    assert.ok(!acts.playing('snack'));
  }
  c.stall = null;
  assert.equal(live(c).first, 'phone.R');
}

// 2. nobody uses a hand twice, whatever comes together
const fields = { strl: true, trl: true, sbg: 3, smk: 1, snack: 2, ws: STY.screen, wet: true, vis: true, wv: 1, activity: 'dog_walk', carry: office, hih: true, hH: { x: 10.2, y: 2.7, z: -4 } }, names = Object.keys(fields);
for (let n = 0; n < 2 ** names.length; n += 7) { const c = citizen({ gaitMode: n & 1 }); names.forEach((k, i) => { if (n >> i & 1) c[k] = fields[k]; }); if (n % 3 === 0) c.soloCanopy = at(c, .2, .3); const { acts } = live(c, .6), hands = acts.needs().flatMap(x => (HELD[x.name][0] === 'push' ? ['L', 'R'] : [x.side])); assert.equal(new Set(hands).size, hands.length, `a hand holds two things: ${acts.needs().map(x => x.name + x.side)}`); }

// 3. short gestures run once for each time they are asked for
const w = citizen({ wv: 1 }), a = live(w, .2); assert.ok(a.acts.playing('wave')); w.wv = 0; a.run(3); assert.ok(!a.acts.playing('wave'));
for (const g of ['phone', 'sleeve', 'breathe', 'watch', 'scratch', 'stretch', 'look', 'neck', 'rub', 'warm', 'yawn', 'cough', 'hips', 'bounce', 'shade']) { const c = citizen({ gesture: g }), r = live(c, .2); assert.ok(r.acts.playing(g), g); r.run(GESTURES[g].seconds + 1); assert.ok(!r.acts.playing(g), `${g} starts again by itself`); }
{ const c = citizen({ gesture: 'rub', carry: office }); assert.ok(!live(c, .2).acts.playing('rub'), 'rubs hands with a bag in one of them'); }

// 4. an umbrella folds and opens, and someone knocked down lets go of everything
{ const c = umbrella(.2, { coverPhase: .9 }), r = live(c, .5), u = r.acts.needs().find(x => x.name === 'umbrella'); assert.ok(u.fold > .4 && u.fold < 1 && r.acts.playing('umbrella_fold')); c.coverPhase = -.1; r.run(1); assert.ok(r.acts.playing('umbrella') && !r.acts.needs()[0].fold); c.kdT = 4; assert.equal(r.run(1), ''); assert.ok(r.acts.playing('knocked_down')); }

// A guardian can shape snow with the free hand without dropping an umbrella.
for (const c of [citizen({}), umbrella(.2)]) {
  c.st={packSnow:{height:.25,distance:.75}};
  const r=live(c);
  assert.ok(r.acts.playing('pack_snow'));
  assert.equal(r.h.get('snow').arg.one,!!c.soloCanopy);
  if(c.soloCanopy) assert.notEqual(r.h.get('umbrella').side,r.h.get('snow').side);
  c.st=null;r.run(1);assert.ok(!r.acts.playing('pack_snow'));
}

// Let the arm settle, but remove the thing the instant it leaves the
// hand. The next frame may put it on the ground or give it back.
{
  const c = umbrella(.2), a = createActor(), h = createHabits(a);
  const tick = () => { h.step(c, .05); a.step(.05); return a.needs().map(n => n.name); };
  for (let i = 0; i < 8; i++) assert.deepEqual(tick(), ['umbrella']);
  const pole = c.soloCanopy;
  c.soloCanopy = null;
  assert.deepEqual(tick(), [], 'the released canopy no longer belongs to the hand');
  assert.ok(a.active().some(x => x.ending && x.name === 'umbrella'), 'the arm can finish lowering');
  c.soloCanopy = pole;
  assert.deepEqual(tick(), ['umbrella'], 'a second shower does not draw two canopies');
  c.soloCanopy = null;
  c.strl = true;
  for (let i = 0; i < 8; i++) assert.deepEqual(tick(), ['stroller']);
  Object.assign(c, seat);
  assert.deepEqual(tick(), []);
  assert.equal(h.parked.filter(([n]) => n === 'stroller').length, 1);
}

// 5. seated: things stand beside the seat, and a skirt keeps its knees together
{ const r = live(citizen({ ...seat, strl: true, sbg: 1, carry: office, xl: 1 }), 1, { skirt: true }); assert.deepEqual(r.h.parked.map(x => x[0]), ['stroller', 'handbag', 'grocery-bag']); assert.ok(!r.acts.playing('cross_leg')); assert.ok(live(citizen({ ...seat, xl: 1 })).acts.playing('cross_leg')); }
for (let seed = 1; seed < 400; seed++) assert.notEqual(pickClip(0, citizen(seat), { seed: seed * 7919, slot: seed, skirt: true }), 'sitChin'); assert.equal(pickClip(0, citizen({ ...seat, sph: true }), { seed: 5, skirt: 'short' }), 'sit');
assert.equal(pickClip(1, citizen({ gaitMode: 1, carry: { h: .96, body: 1 } }), { seed: 1 }), 'caneR');

// 6. one draw for everything solid, the thing is at the hand, and a room of things is taken back
const { BatchedMesh, ...lent } = THREE; assert.ok(BatchedMesh);          // the game lends out THREE without it
const props = createProps({ THREE: lent }), group = new THREE.Group(), held = createHeld({ THREE: lent, props, group, vertices: 4000 }); group.position.set(16, 0, -16);
const bodies = Object.values(rigs).map(rig => { const bones = {}, list = []; for (const [n, b] of Object.entries(rig.bones)) { const o = bones[n] = new THREE.Bone(); o.position.fromArray(b.at); list.push({ name: n, parent: b.parent, bindP: b.p, bindQ: b.q }); } return { bones, list, leg: rig.leg, bodyY: rig.bodyY, marks: rig.marks }; }), owners = bodies.map(b => held.owner(b)), spot = new THREE.Vector3(18, 1, -14);
// The first prop may be picked up only after the room has started drawing.
const samples = held.samples;
assert.deepEqual(samples.map(o => o.material.customProgramCacheKey()), ['people-held-prop', 'people-held-prop-glass']);
assert.ok(samples.every(o => o.isBatchedMesh && !o.parent));
assert.equal(held.meshes.length, 0);
assert.equal(group.children.length, 0);
const names2 = Object.keys(HELD); for (let f = 0; f < names2.length; f++) { held.begin(.1); bodies.forEach((b, i) => { createPoser(bank, b).apply({ clip: 'stand', phase: .2 }, []); owners[i].show([{ name: names2[(f + i) % names2.length], side: i & 1 ? 'L' : 'R' }], i ? [] : [['stroller', '#1e3a5f', .45, .75, 1.5, 0]], spot, .4, 1); }); held.end(); assert.equal(held.count, bodies.length + 1); const m = held.meshes[0]; assert.equal(m._multiDrawCount, held.count); for (let k = 0; k < held.count; k++) assert.ok(m._multiDrawCounts[k] > 30 && m._multiDrawStarts[k] / 4 + m._multiDrawCounts[k] <= m.geometry.index.count); }
const m = new THREE.Matrix4(), p = new THREE.Vector3(); held.begin(.1); owners[0].show([{ name: 'cup', side: 'R' }], [], spot, .4, 1); held.end(); m.fromArray(held.meshes[0]._matricesTexture.image.data); p.setFromMatrixPosition(m).add(group.position); assert.ok(p.distanceTo(spot) < 1.1 && p.y > 1.4, `the cup is ${p.toArray().map(x => x.toFixed(2))}`);
// Check the actual bag and cane vertices on entry, while speaking and
// while straightening up. Keeping the item attached is not enough if
// the wrist drags it down through the pavement.
for (const [i, body] of bodies.entries()) for (const load of [
  { carry: { h:.96, body:0x604033 } }, { carry: office, sbg: 3 }, { sbg: 1 },
]) {
  const c = citizen(load), base = new THREE.Vector3(c.x,c.y,c.z);
  const pose = createPoser(bank, body), live = createActor(), habits = createHabits(live);
  const dt = .05;
  for (let frame = -12; frame <= 36; frame++) {
    c.re = frame >= 0 && frame < 23 ? { pose: 'squat', hot: true } : null;
    habits.step(c, dt);
    pose.apply({ clip: 'stand', phase: .2 }, live.step(dt));
    if (frame < 0 || frame % 4) continue;
    const needs = live.needs();
    held.begin(dt); owners[i].show(needs, [], base, c.yaw, c._size, dt); held.end();
    const mesh = held.meshes[0], g = mesh.geometry;
    assert.equal(mesh._multiDrawCount, load.carry && load.sbg ? 2 : 1);
    for (let j = 0; j < needs.length; j++) {
      m.fromArray(mesh._matricesTexture.image.data, 16 * j);
      const begin = mesh._multiDrawStarts[j] / 4, end = begin + mesh._multiDrawCounts[j];
      let low = Infinity;
      for (let k = begin; k < end; k++)
        low = Math.min(low, p.fromBufferAttribute(g.attributes.position, g.index.array[k]).applyMatrix4(m).y + group.position.y - base.y);
      assert.ok(needs[j].name === 'cane' ? Math.abs(low) < .01 : low > .08,
        `${needs[j].name} on body ${i}, frame ${frame}, clearance ${low}`);
    }
  }
}

// Follow one physical handle on either side, through the exchange and
// back again. Sample the batched matrix, not only the requested props.
for (const sign of [-1, 1]) {
  const c = citizen({ gaitMode:1, _size:sign < 0 ? .93 : 1.08 });
  const base = new THREE.Vector3(c.x, c.y, c.z), live = createActor(), habits = createHabits(live);
  const pose = createPoser(bank, bodies[1]);
  const shaft = new THREE.Vector3(), prev = new THREE.Vector3(), step = 1/30;
  let helped = false;
  for (let i = -15; i <= 90; i++) {
    const t = Math.max(0, Math.min(1, i / 30, (90 - i) / 30)), mix = t*t*(3 - 2*t);
    const x = sign * (.66 * mix - .21), z = .34 - .12 * mix + .4 * mix * (1 - mix);
    const grip = { ...at(c, x, z), y:c.y + 1.74 * c._size + .39, mix, exchange:-sign };
    c.soloCanopy = t ? null : grip;
    c.passGrip = t ? grip : null;
    c._umb = i < 45 ? 0 : i < 75 ? 0x23b4a7 : undefined;
    habits.step(c, step);
    pose.apply({ clip:'stand', phase:.2 }, live.step(step));
    const needs = live.needs();
    assert.equal(needs.length, 1, 'carry only one umbrella while changing hands');
    assert.equal(needs[0].side, x > 0 ? 'L' : 'R');
    assert.equal(needs[0].colour, i < 45 ? '#000000' : i < 75 ? '#23b4a7' : undefined);
    if (t === 0 || t === 1) assert.ok(habits.free.L || habits.free.R, 'one supporting hand at rest');
    if (Math.abs(x) < .03 && !habits.free.L && !habits.free.R) helped = true;
    held.begin(step); owners[1].show(needs, [], base, c.yaw, c._size, step); held.end();
    assert.equal(held.meshes[0]._multiDrawCount, 1);
    m.fromArray(held.meshes[0]._matricesTexture.image.data);
    shaft.setFromMatrixPosition(m).add(group.position);
    assert.ok(Math.hypot(shaft.x - grip.x, shaft.y - grip.y + .77, shaft.z - grip.z) < .001);
    if (i > -15) assert.ok(shaft.distanceTo(prev) < .045);
    prev.copy(shaft);
  }
  assert.ok(helped && (habits.free.L || habits.free.R));
}
assert.equal(held.meshes.length, 2);
for (const [i, mesh] of held.meshes.entries()) {
  assert.equal(samples[i].material, mesh.material);
  for (const key of ['position', 'normal']) {
    assert.ok(mesh.geometry.hasAttribute(key));
    assert.ok(samples[i].geometry.hasAttribute(key), `missing ${key} when ordering the hand program`);
  }
  assert.equal(held.samples[i], mesh);
}
for (const mesh of held.meshes) assert.equal(mesh.geometry.index.usage, THREE.DynamicDrawUsage, 'adding a new prop needs the existing indices');
assert.ok(group.children.length <= 2 && held.meshes.every(x => x.isBatchedMesh)); owners.forEach(o => o.dispose()); held.begin(30); held.end(); assert.equal(held.count, 0);
// The hand-off queue is packed again from slot zero even if the
// previous frame was not uploaded. Exercise a partial last row.
{
  const queued = createHeld({ THREE: lent, props, group, renderer: { isWebGLRenderer: true } });
  const box = new THREE.BoxGeometry(), matrix = new THREE.Matrix4();
  for (const n of [1, 17, 65, 0, 32, 3]) {
    queued.begin(.1);
    for (let i = 0; i < n; i++) queued.later(box, matrix.makeTranslation(n + i, 3, -2).elements);
    queued.end();
    const mesh = queued.meshes[0], tex = mesh._matricesTexture;
    assert.equal(mesh.visible, !!n);
    assert.equal(mesh._multiDrawCount, n);
    if (!n) continue;
    const ranges = [];
    if (n <= 64) for (let i = 0; i < n; i += 16) ranges.push({ start: i * 16, count: Math.min(16, n - i) * 16 });
    assert.deepEqual(tex.updateRanges, ranges);
    for (let i = 0; i < n; i++) assert.equal(tex.image.data[i * 16 + 12], n + i - group.position.x);
  }
  queued.dispose(); box.dispose();
}
// 7. one umbrella over two people, or on its way from hand to hand: drawn by us, leaning, in the hand on that side
for (const x of [.33, -.33]) { const c = citizen({}); c.passGrip = { ...at(c, x, .2), y: 4.1, weight: 1, mix: 1, lean: [.1, .99, 0] }; const r = live(c), u = r.acts.needs().filter(n => n.name === 'umbrella'); assert.equal(u.length, 1); assert.equal(u[0].side, x > 0 ? 'L' : 'R'); assert.ok(u[0].wide > 1.1); assert.equal(r.h.drawn, DRAWN.umbrella); const g = r.acts.active()[0].arg; assert.ok(Math.abs(g.point[0] - x) < 1e-6 && Math.abs(g.point[1] - (2.1 - .77)) < 1e-6); }

// 8. far away the arms are baked with what they hold, in the same place as near, and with a fraction of the triangles
{
  const { createFarThings } = await import('../public/people/far-things.js'), list = Object.values(rigs)[0], rig = { bones: bodies[0].list, leg: list.leg, bodyY: list.bodyY }; for (const b of rig.bones) { const o = bodies[0].bones[b.name]; b.offset = o.position.toArray(); b.rest = [0, 0, 0, 1]; }
  const later = [], levels = { rigs: [rig], walks: { used: 0, has: () => false } }, far = createFarThings({ THREE: lent, bank, props, held: { later: (g, m) => later.push([g, [...m]]) }, levels }), body = { info: { rig: 0, scale: 1 }, size: 1, seen: true, distance: 60, position: spot, yaw: .4, phase: .3 };
  const c = umbrella(.2, { carry: office, gaitMode: 1 });
  c.soloCanopy.y = c.y + 1.68 + .39;
  const r = live(c), show = () => { later.length = 0; far.begin(.1); return far.show(body, 'plain', r.acts.active(), r.acts.needs(), r.h.parked); }; let clip = show();
  assert.ok(!far.drew && later.length === 1, 'first bake only has room for the umbrella');
  assert.deepEqual(far.missing, ['handbag']);
  for (let i = 1; i < 6; i++) clip = show();
  assert.deepEqual(far.missing, []);
  assert.equal(clip, 'plain+umbrella.L'); assert.ok(far.drew && later.length === 2, 'umbrella and bag are drawn'); for (const [g, m] of later) { assert.ok(g.index.count / 3 < 700); assert.ok(Math.hypot(m[12] - spot.x, m[14] - spot.z) < .7 && m[13] - spot.y > .4 && m[13] - spot.y < 1.5, `in a hand: ${m.slice(12)}`); }
  assert.equal(far.show(body, 'stand', [{ name: 'knocked_down', side: 'R' }], [], []), 'stand+knocked_down.R', 'lies on the ground from afar too');
  body.distance = 200; show(); assert.equal(later.length, 1, 'only the umbrella from 200 m');
  // Use the same local grip as at arm's length. The distant walker
  // keeps the baked arm motion, with no table for each shaft angle.
  const before = far.tables;
  const nearby = new THREE.Vector3(.2, 1.3, .3).applyAxisAngle(new THREE.Vector3(0,1,0), body.yaw).add(spot);
  const place = () => new THREE.Vector3().fromArray(later[0][1],12);
  assert.ok(place().distanceTo(nearby) < .001, 'same handle on a distant body');
  for (const x of [-.25,-.05,.04,.27]) {
    c.carry = null; c.soloCanopy = null;
    c.passGrip = { ...at(c, x, .32), y:c.y + 2.07, weight:1, mix:.65, exchange:-1 };
    r.run(.1); show();
    assert.equal(later.length,1);
    nearby.set(x,1.3,.32).applyAxisAngle(new THREE.Vector3(0,1,0), body.yaw).add(spot);
    assert.ok(place().distanceTo(nearby) < .001, 'changing hands at a distance');
    assert.equal(far.tables,before);
  }
  // One arm stays with the bag even as the umbrella widens over a companion.
  body.distance = 15;
  c.carry = office;
  let sharedTables;
  c.soloCanopy = null;
  for (const mix of [.15,.55,1,.55,.15]) {
    c.passGrip={...at(c,.2+.22*mix,.3),y:c.y+2.07,weight:1,mix,exchange:0};
    r.run(.1);
    const things=r.acts.needs(),u=things.find(n=>n.name==='umbrella');
    assert.equal(things.length,2);
    assert.equal(u.side,'L');
    assert.equal(u.to.axis.assist,0);
    assert.equal(things.find(n=>n.name!=='umbrella').side,'R');
    show();
    assert.equal(later.length,2);
    sharedTables ??= far.tables;
    assert.ok(sharedTables<=before+1);
    assert.equal(far.tables,sharedTables,'reuse the same bag table at every angle');
  }
  levels.walks.used = 1e6; assert.equal(far.show(body, 'brisk', [{ name: 'stroller', side: 'R' }], [], []), 'brisk', 'no room for more walks'); far.dispose();
}

// 9. dogs: feet on the ground and not sliding, near the owner, sitting down when the owner stays
const { createDogs, openDogs, createGait, createWalker, dogOf, KINDS } = await import('../public/people/dogs.js'), dogs = read('../public/avatar-assets/dogs.bin'), pack = openDogs(dogs.buffer.slice(dogs.byteOffset, dogs.byteOffset + dogs.byteLength));
assert.deepEqual(Object.keys(pack.breeds).sort(), Object.keys(KINDS).sort()); assert.equal(Object.values(KINDS).reduce((n, k) => n + k.share, 0), 100); assert.equal(new Set(Array.from({ length: 300 }, (_, i) => dogOf(i * 2654435761 >>> 0).kind)).size, 5);
for (const [name, b] of Object.entries(pack.breeds)) {
  const g = createGait(b), paw = k => { const i = [8, 11, 14, 17][k], j = ['pFL', 'pFR', 'pHL', 'pHR'][k]; return g.point(i, [b.J[j][0], 0, (k < 2 ? b.L / 2 : -b.L / 2 - b.H * .085) + b.H * .01]); };
  for (const v of [.5, 1.2, 2]) { const S = g.stride(v), last = []; let down = 0, slid = 0; for (let s = 0; s <= 200; s++) { g.pose({ phase: s / 200 % 1, v, go: 1 }); for (let k = 0; k < 4; k++) { const p = paw(k); assert.ok(p.every(Number.isFinite) && p[1] > -.012 * b.H / .25, `${name} paw ${k} under the ground: ${p[1]}`); const q = last[k]; if (q && p[1] < .002 && q[1] < .002) { down++; if (Math.abs(p[2] - q[2] + S / 200) > S / 1000) slid++; } last[k] = p; } } assert.ok(down > 330, `${name} hardly touches the ground: ${down}`); assert.ok(slid <= down * .06, `${name} slides on the ground ${slid} of ${down} times at ${v} m/s`); }
  const w = createWalker(g, .4), a = citizen({ gaitMode: 1, gaitSpeed: 1.2 }); for (let t = 0; t < 40; t += 1 / 30) { a.yaw = Math.sin(t * .3); a.x += Math.sin(a.yaw) * .04; a.z += Math.cos(a.yaw) * .04; w.step(1 / 30, a, .1); if (t > 2) assert.ok(Math.hypot(w.x - a.x, w.z - a.z) < 1.9, `${name} is off the leash`); } a.gaitMode = 0; for (let t = 0; t < 14; t += 1 / 30) w.step(1 / 30, a, .1); assert.ok(w.sit > .95 && w.v < .05, `${name} does not sit`);
}
// Draw two dogs, then just the second. Its pose stays in the second
// texture row even when its fur shells move to the first draw slots.
{
  const layer = createDogs({ THREE, group: new THREE.Group(), camera: new THREE.PerspectiveCamera(),
    url: 'dogs.bin', renderer: { isWebGLRenderer: true } });
  const fetch = globalThis.fetch, walkers = Array.from({ length: 7 }, () => citizen({}));
  function frame(ids) {
    layer.begin();
    for (const id of ids) layer.walk(id, walkers[id], 100, 1 / 30);
    layer.end();
  }
  try {
    globalThis.fetch = async () => new Response(dogs);
    frame([0]);
    await new Promise(resolve => setImmediate(resolve));
    assert.ok(layer.ready);
    frame([0, 1]);
    const [dog] = layer.meshes, shader = { uniforms: {}, vertexShader: '', fragmentShader: '' };
    dog.material.onBeforeCompile(shader);
    const t = shader.uniforms.uJoints.value, width = t.image.width * 4;
    t.onUpdate(); t.clearUpdateRanges();
    frame([1]); frame([1]);
    const row = dog.instanceColor.getX(0);
    assert.equal(row, 1);
    assert.deepEqual(t.updateRanges, [{ start: row * width, count: width }]);
    for (const a of [dog.instanceMatrix, dog.instanceColor]) {
      assert.deepEqual(a.updateRanges, [{ start: 0, count: dog.count * a.itemSize }]);
    }
    frame([1, 0]);
    assert.deepEqual(t.updateRanges.map(r => r.start), [width, 0], 'reused row and pending row');
    frame(walkers.keys());
    assert.deepEqual(t.updateRanges, [], 'one full upload for seven rows');
    frame([]);
    assert.equal(layer.meshes.length, 0);
  } finally {
    globalThis.fetch = fetch;
    layer.dispose();
  }
}
// A greeting owns the arm until the wave has finished. No second swing
// when the animation starts easing out before the greeting timer expires.
{
  const c = citizen({ wv: 2.2, nodAt: 8 }), acts = createActor(), h = createHabits(acts);
  const starts = [], start = acts.start;
  acts.start = (name, options) => { starts.push(name); return start(name, options); };
  for (let i = 0; i < 180; i++) {
    c.wv = Math.max(0, 2.2 - i / 60);
    c.nodWeight = i >= 42 && i < 70 ? .4 : 0;
    h.step(c, 1 / 60, null, 'hello'); acts.step(1 / 60);
    if (i < 42) assert.ok(!acts.playing('nod'), 'a scheduled nod is not due yet');
    assert.ok(!(acts.playing('wave') && acts.playing('talk_hand')));
  }
  assert.deepEqual(starts, ['wave', 'nod', 'talk_hand']);
  const loaded = live(citizen({ wv: 1, strl: true }), .3);
  assert.ok(loaded.acts.playing('nod') && !loaded.acts.playing('wave'));
  assert.ok(loaded.acts.playing('stroller'));
}

// A close model can first appear in the middle of a greeting. Match
// the existing bow and keep both hands on the current props.
for (const bag of [0, 1]) {
  const c = citizen({ sbg: bag, grT: .52, grW: {}, grBow: .5 }), acts = createActor(), h = createHabits(acts);
  h.step(c, 1 / 60);
  const f = acts.step(1 / 60), motion = f.find(g => g.name === (bag ? 'nod' : 'bow'));
  assert.ok(motion && Math.abs(motion.t - (bag ? .3 : .95)) < .001);
  if (bag) assert.ok(h.drawn & DRAWN.bag && !acts.playing('bow'));
  c.grT = 0;
  h.step(c, 1 / 60);
  assert.ok(!acts.playing('bow') && !acts.playing('nod'));
}

// Meet the other person's eyes gradually, including on different steps.
{
  const c = citizen({}), body = bodies[0];
  const tilted = createDriver(bank, {}, 17), level = createDriver(bank, {}, 17);
  const angle = gaze => {
    const pose = (d, chatGaze) => {
      d.think(1 / 60, 0, null, { ...c, chatGaze }, '', body.leg);
      d.pose(body, 1 / 60);
      return body.bones.Head.quaternion.clone().normalize();
    };
    return pose(level, null).angleTo(pose(tilted, gaze));
  };
  const target = { pitch: .22 };
  const first = angle(target);
  assert.ok(first > 0 && first < .03);
  for (let i = 0; i < 25; i++) angle(target);
  const steady = angle(target);
  assert.ok(steady > .08 && steady < .13);
  assert.ok(angle(null) > steady * .7, 'no snap when the conversation ends');
  for (let i = 0; i < 40; i++) angle(null);
  assert.ok(angle(null) < .005);
}

// The street calls step(dt, list, speaker). Record the commands sent to
// the far batch, which starts empty on *every* frame, including skipped ticks.
{
  const { registerHooks } = await import('node:module');
  const stageURL = 'data:text/javascript,' + encodeURIComponent(
    'export let stage; export const set=s=>stage=s, getStage=async()=>stage, air=()=>({season:"m",temp:17});');
  const hooks = registerHooks({ resolve(path, context, next) {
    if (path === './stage.js' && context.parentURL?.endsWith('/people/street.js')) return { url: stageURL, shortCircuit: true };
    return next(path, context);
  } });
  const { createNearAvatars } = await import('../public/people/street.js');
  hooks.deregister();
  const body = { position: new THREE.Vector3(), ready: true, leg: .8, row: -1, distance: 55, seen: true };
  let active, held, inRange = true;
  const far = { drew: true, show(b, clip, on, needs) { active = on; held = needs.map(n => n.name); return clip; } };
  (await import(stageURL)).set({
    THREE, bank, levels: { seats: [0], add: () => body, fade() {}, remove() {} },
    room() {}, dogs: { begin() {}, end() {} },
    far,
    held: { owner: () => ({ show(needs) { held = needs.map(n=>n.name); }, dispose() {} }) },
    finish() {
      if (body.visible && inRange) {
        if (body.row < 0) body.onFar();
        else body.onPose(bodies[0].bones);
      }
    },
  });
  const street = createNearAvatars({ THREE, scene: new THREE.Scene() });
  await street.ready;
  const c = umbrella(.2, { npc: { uuid: 'speaker', age: 32 }, arch: 'kr-office-m', hs0: 86, hM: 1.7, carry: office });
  const frame = speaker => { active = []; held = []; street.step(.05, [c], speaker); street.finish(); };
  for (let i = 0; i < 16; i++) {
    c.x += .03; c.soloCanopy.x += .03; frame();
    if (i < 2) continue;
    assert.deepEqual(held.sort(), ['handbag', 'umbrella']);
    assert.equal(c._held, DRAWN.umbrella);
    assert.ok(Math.abs(body.position.x - c.x) < .08);
  }
  // Dropping a prop outside both the picture and the shadow range can
  // change the grip on a frame when no pose callback runs. On the way
  // back in, even a skipped animation tick must use the updated hands.
  const canopy = c.soloCanopy;
  body.seen = false;
  inRange = false;
  c.soloCanopy = null;
  for (let i = 0; i < 4 && (c._held & DRAWN.umbrella); i++) frame();
  assert.equal(c._held & DRAWN.umbrella, 0);
  inRange = true;
  frame();
  assert.ok(!held.includes('umbrella'), 'do not replay a grip released out of view');
  assert.ok(held.includes('handbag'));
  body.seen = true;
  c.soloCanopy = canopy;
  frame();
  frame();
  assert.ok(held.includes('umbrella'));
  // A retained body can meet the same citizen again on a short tick.
  for (let i = 0; i < 2; i++) {
    street.step(.05, []);
    street.finish();
    assert.equal(c._av, 0);
    c.soloCanopy = null;
    frame();
    assert.ok(!held.includes('umbrella'), 'a retained body does not bring back an old canopy');
    c.soloCanopy = canopy;
    frame();
    frame();
    assert.ok(held.includes('umbrella'));
  }
  far.drew = false; far.missing = ['handbag']; frame();
  assert.equal(c._held, DRAWN.umbrella, 'do not draw the same canopy twice');
  far.missing = ['umbrella']; frame();
  assert.equal(c._held, 0, 'use the fallback for the missing canopy');
  far.drew = true;
  // The first frame with a full skeleton must already own the prop.
  Object.assign(body, { row: 0, info: { bones: bodies[0].list }, bodyY: bodies[0].bodyY });
  frame();
  assert.ok(held.includes('umbrella'));
  assert.equal(c._held, DRAWN.umbrella);
  body.row = -1;
  c.carry = c.soloCanopy = null;
  body.distance = 8;
  frame();
  assert.ok(!held.includes('umbrella'), 'no canopy on a lowering arm in the far batch');
  assert.equal(c._held & DRAWN.umbrella, 0);
  for (let i = 0; i < 20; i++) frame();
  assert.deepEqual(held, []);
  c._bt = 'hello';
  frame(c);
  assert.ok(active.some(a => a.name === 'talk_hand'));
  for (let i = 0; i < 20; i++) frame();
  assert.ok(!active.some(a => a.name === 'talk_hand'), 'a stale bubble is silent');
  street.dispose();

  // Fit only the people in this shop during the walk to the door.
  // No second cast, no eviction. Use the bodies from the actual frame.
  const guests = new Map(), seats = [0, 1];
  let take, opacity, live = true;
  (await import(stageURL)).set({
    THREE, bank, far,
    levels: {
      seats, people: guests,
      arriving(next) { take = next; },
      add(look, id) {
        assert.ok(seats.length && !guests.has(id));
        const guest = { position: new THREE.Vector3(), ready: true, leg: .8, row: -1, distance: 4, seen: true, seat: seats.pop() };
        guests.set(id, guest);
        return guest;
      },
      fade(p, k) { if (p.roomGuest) opacity = k; },
      remove(id) { seats.push(guests.get(id).seat); guests.delete(id); },
    },
    room() {}, dogs: { begin() {}, end() {} },
  });
  const door = createNearAvatars({ THREE, scene: new THREE.Scene() });
  await door.ready;
  const guestScene = new THREE.Scene();
  const diner = uuid => ({ ...c, npc: { uuid, age: 32 }, inside: true, guestScene });
  const first = diner('one'), second = diner('two');
  door.step(.05, [c]);
  const outside = guests.get('speaker');
  door.arriving([first, second], () => live);
  assert.equal(take, undefined);
  assert.equal(seats.length, 1);
  door.step(.05, [first, first]);
  const fitted = take();
  assert.ok(fitted.roomGuest && fitted.visible);
  assert.equal(take(), undefined, 'never evict a returning walker to fit an unlisted guest');
  assert.equal(guests.get('speaker'), outside);
  assert.equal(guests.get('one'), fitted);
  assert.equal(opacity, 1, 'show a ready diner on the very first room frame');
  assert.equal(door.count, 1);
  door.hideAll();
  assert.ok(!fitted.visible);
  door.arriving([first], () => live);
  door.step(.05, [first]);
  live = false;
  assert.equal(take(), undefined);
  door.dispose();
  assert.equal(guests.size, 0);
  assert.equal(seats.length, 2);
}

console.log(`people street ok: ${names2.length} things, one draw for all of them`);
