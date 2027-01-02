// The movements only the player makes (public/people/player-moves.js), and the hints places give them, on four very different bodies.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { setPot } from '../public/home/meal.js';
import { openMotion } from '../public/avatar/motion-clips.js';
import { createPoser } from '../public/people/poser.js';
import { GESTURES, gesture, at, createActor } from '../public/people/gestures.js';
import { createProps, prop } from '../public/people/props.js';
import { holdStill, unveil, warm } from '../public/ui/people-photo.js';
import { MOVES, HOME, STROKE, createStroke, carryGoods } from '../public/people/player-moves.js';
import '../public/people/contact-moves.js'; // player.js loads these too

const text = f => readFileSync(new URL(f, import.meta.url), 'utf8'), file = readFileSync(new URL('../public/avatar-assets/motion.bin', import.meta.url));
const bank = openMotion(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)), rigs = JSON.parse(text('./fixtures/people-rigs.json'));
function person(name) {
  const rig = rigs[name], bones = {}, bind = {}, group = new THREE.Group();
  for (const [n, b] of Object.entries(rig.bones)) { const o = new THREE.Bone(); o.position.fromArray(b.at); bones[n] = o; bind[n] = { p: b.p, q: b.q, parent: b.parent }; (b.parent ? bones[b.parent] : group).add(o); }
  return { name, bones, bind, group, marks: rig.marks, leg: rig.leg, bodyY: rig.bodyY };
}
const people = Object.keys(rigs).map(person), posers = people.map(p => createPoser(bank, p));
const where = (p, n) => { p.group.updateMatrixWorld(true); return new THREE.Vector3().setFromMatrixPosition(p.bones[n].matrixWorld).toArray(); };
const each = f => people.forEach((p, i) => f(p, (n, t = 1, o = {}, state = {}) => { posers[i].apply({ clip: 'stand', phase: .3, ...state }, [at(n, t, o)]); return p; }));

// Carry only the accepted parcel. A drink, umbrella or two-handed
// purchase still belongs to its owner when the order goes away.
{
  const body = { acts: createActor(), driver: posers[0] }, carried = new Map();
  const order = { kind: 'delivery', phase: 'pickup' };
  const up = { key: 'pole', do: 'umbrella', need: 'umbrella', side: 'L' };
  const cup = { key: 'coffee', do: 'cup', need: 'cup', side: 'R' };
  const show = (goods, street = true) => {
    carryGoods(body, carried, null, goods, .05, street, order);
    body.acts.advance(.05);
    return body.acts.needs().map(h => h.side + ':' + h.name).sort();
  };
  assert.deepEqual(show(null), []);
  order.phase = 'dropoff';
  assert.deepEqual(show(null), ['L:shopping-bag']);
  const rain = Object.freeze([up]);
  assert.deepEqual(show(rain), ['L:umbrella', 'R:shopping-bag']);
  assert.deepEqual(show(rain), ['L:umbrella', 'R:shopping-bag']);
  assert.deepEqual(show([up, cup]), ['L:umbrella', 'R:cup']);
  assert.deepEqual(show([cup]), ['L:shopping-bag', 'R:cup']);
  assert.deepEqual(show([cup], false), ['R:cup']);
  assert.deepEqual(show([cup]), ['L:shopping-bag', 'R:cup']);
  order.kind = 'taxi';
  assert.deepEqual(show([cup]), ['R:cup']);
  order.kind = 'delivery';
  assert.deepEqual(show([{ ...cup, grip: 'both' }]), ['R:cup']);
}

// Check the rendered bag, including its swing. The idle clip clasps
// the hands behind the back. Blending it into the grip hides the load
// between the legs even when the player has stopped at the right door.
{
  const props = createProps({ THREE }), order = { kind: 'delivery', phase: 'dropoff' };
  const cup = { key: 'tea', do: 'cup', need: 'cup', side: 'L' };
  const pack = { key: 'paid', do: 'bag', need: 'grocery-bag', side: 'L' };
  const basket = { ...pack, need: 'shop-basket' };
  for (const p of people) for (const goods of [null, [cup], [pack], [basket]]) {
    const pose = createPoser(bank, p), acts = createActor(), hands = new Map(), kit = props.attach(p);
    const body = { acts, driver: pose }, dt = 1 / 24, bounds = new THREE.Box3();
    const side = goods?.[0] === cup ? 'R' : 'L', sign = side === 'L' ? 1 : -1;
    const shopping = goods && goods[0] !== cup;
    for (const clip of ['standBehind', 'plain', 'jog']) {
      let low = Infinity, high = -Infinity;
      for (let i = 0; i < 36; i++) {
        carryGoods(body, hands, null, goods, dt, true, shopping ? null : order);
        pose.apply({ clip, phase: (i % 24) / 24 }, acts.step(dt));
        kit.hold(acts.needs()); kit.update(dt);
        if (i < 12) continue;
        const bag = Array.from(kit.held.values()).find(h => h.side === side).object;
        bounds.setFromObject(bag, true);
        const knee = where(p, 'LowerLeg.' + side)[0];
        const edge = side === 'L' ? bounds.min.x : -bounds.max.x;
        assert.ok(edge > sign * knee + .06 * p.marks.size, [p.name, clip, side, 'knee', edge - sign * knee].join(' '));
        assert.ok(bounds.min.y > .06, 'bag hit the floor');
        assert.ok(bag.position.distanceTo(new THREE.Vector3(...where(p, 'Middle2.' + side))) < .06, 'lost handle');
        low = Math.min(low, bag.position.z); high = Math.max(high, bag.position.z);
      }
      if (clip === 'plain') assert.ok(high - low > .05, 'no arm swing');
    }
    kit.dispose();
  }
}

// A customer turns through the rainy doorway, the shower stops, then
// starts again while the umbrella is still closing. Also try an occupied hand.
{
  const props = createProps({ THREE });
  const step = (p, side, dt, busy) => {
    const pose = createPoser(bank, p), acts = createActor(), carried = new Map(), kit = props.attach(p);
    const body = { acts, driver: pose }, host = new THREE.Group();
    const up = { key: side + 'umbrella', do: 'umbrella', side, need: 'umbrella' };
    const down = { key: side + 'folded', do: 'bag', side, need: 'umbrella-closed' };
    const cup = { key: 'drink', do: 'cup', side: side === 'R' ? 'L' : 'R', need: 'cup' };
    const other = props.hold(p, 'umbrella', { side });
    const cloth = other.object.geometry.attributes.position, original = cloth.array.slice();
    // The actor keeps fading gestures in its prop list. Test that list
    // directly, including a second change within the fade.
    const tick = x => {
      carryGoods(body, carried, host, x ? [x] : null, dt, !!x);
      acts.advance(dt);
      assert.equal(acts.needs().filter(n => n.name.startsWith('umbrella')).length, x ? 1 : 0, 'more than one umbrella in one hand');
    };
    for (let i = 0; i < .5 / dt; ++i) tick(up);
    tick(down); tick(up); tick(null);
    let first, clock = 0;
    function frame(x, street = true) {
      const list = x ? busy ? [cup, x] : [x] : null;
      carryGoods(body, carried, host, list, dt, street);
      pose.apply({ clip: busy ? 'standBehind' : 'plain', phase: (clock += dt) % 1 }, acts.step(dt));
      const needs = acts.needs();
      kit.hold(needs); kit.update(dt);
      const held = Array.from(kit.held.values()).filter(h => h.name.startsWith('umbrella'));
      assert.equal(held.length, Number(!!x), 'two umbrellas appeared at a change of weather');
      if (!x) return;
      const pole = held[0].object;
      if (!first) first = pole;
      assert.equal(pole, first);
      assert.equal(kit.held.size, busy ? 2 : 1);
      const aim = needs.find(h => h.name === 'umbrella').to;
      if (busy) assert.equal(aim.axis.assist, 0);
      const axis = new THREE.Vector3(0, 1, 0).applyQuaternion(pole.quaternion);
      const hand = where(p, 'Middle2.' + side);
      assert.ok(pole.position.distanceTo(new THREE.Vector3(...hand)) < .09);
      assert.ok(aim.span > 0 && aim.span <= 1);
      assert.ok(axis.y > .9 || aim.span < .06, 'an open canopy passed through a shoulder');
      const crown = new THREE.Vector3(...p.marks.crown.p).applyMatrix4(p.bones.Head.matrixWorld);
      const tip = pole.position.clone().addScaledVector(axis, .62 * pole.scale.y);
      assert.ok(tip.y > 0);
      if (aim.span > .6) assert.ok(tip.y > crown.y + .08, p.name + ' needs headroom');
      if (aim.span > .08) {
        // The crown must be below the actual cloth, not just its tip.
        const point = pole.worldToLocal(crown.clone()), positions = pole.geometry.attributes.position;
        let clear = Infinity;
        for (let i = 0; i < positions.count; i++) {
          const x = positions.getX(i) - point.x, z = positions.getZ(i) - point.z;
          if (x*x + z*z < .10 ** 2) clear = Math.min(clear, positions.getY(i) - point.y);
        }
        assert.ok(clear > .02, p.name + ' touched the cloth, clearance ' + clear);
      }
      return aim.span;
    }
    const run = (x, n) => { let last; for (let i = 0; i < n; i++) last = frame(x); return last; };
    const full = Math.ceil(1 / dt);
    assert.equal(run(up, full), 1);
    const partial = run(down, Math.ceil(.32 / dt));
    assert.ok(partial > .06 && partial < 1);
    assert.equal(run(up, full), 1);
    assert.ok(run(down, full) < .06);
    assert.deepEqual(cloth.array, original);
    assert.notEqual(first.geometry, other.object.geometry);
    const closed = first.geometry.attributes.position;
    assert.ok(closed.array.every(Number.isFinite));
    assert.ok(closed.array.every((v, i) => i % 3 === 1 || Math.abs(v) < .07));
    frame(null, false);
    other.dispose(); kit.dispose();
  };
  for (const p of people) for (const side of ['L', 'R']) step(p, side, side === 'L' ? 1 / 15 : 1 / 60, side === 'R');
}

// The home table can be only 70 cm wide. Even at the fullest reach, keep
// heads on their own side and bring the spoon to the lips of the posed rig.
each((p, pose) => {
  for (const phase of [.05,.35,.55,.9]) {
    const arg = { home:true, tip:[-.06,.8,.33], weight:1, lift:1 };
    pose('spoon',2,{ side:'R', arg },{ clip:'sit', phase, seat:{ height:.46, k:1, table:.735 } });
    const head = where(p, 'Head');
    assert.ok(head[2] < .32, p.name + ' leans too far over the table');
    const lips = new THREE.Vector3(...p.marks.mouth.p).applyMatrix4(p.bones.Head.matrixWorld);
    const spoon = new THREE.Vector3(...arg.grip).addScaledVector(new THREE.Vector3(...arg.axis), .135);
    assert.ok(spoon.distanceTo(lips) < .02, p.name + ' missed the spoon');
  }
});

// The free hand should touch the table beside the bowl. Test the chair
// at home as well as a restaurant tray with a low and a high dish.
each((p, pose) => {
  for (const side of ['R','L']) for (const lift of [0,.5,1]) for (const home of [true,false]) {
    const table = home ? .735 : .75;
    const tip = [side === 'R' ? -.06 : .06, home ? .8 : lift ? .777 : .826, home ? .33 : .43];
    const arg = { home, tip, weight:1, lift, table:home ? undefined : table };
    pose('spoon',2,{ side, arg },{ clip:'sit', phase:.35, seat:{ height:.46, k:1, table:home ? table : undefined } });
    const other = side === 'R' ? 'L' : 'R';
    const joints = Object.keys(p.bones).filter(n => n.endsWith('.'+other) && /^(Wrist|Index|Middle|Thumb|Pinky|Ring)/.test(n));
    const low = Math.min(...joints.map(n => where(p,n)[1])) - table;
    assert.ok(low >= 0 && low < .04, [p.name,side,lift,table,low].join(' '));
  }
});

// Check the real utensil targets for the closest and farthest cooktops.
each((p, pose) => {
  for (const [x,z] of [[-.12,.4],[-.14,.6]]) {
    const scene = new THREE.Scene();
    const pot = setPot(THREE,{ scene, O:new THREE.Vector3(), built:{ burners:[{ x,y:.882,z }] } },{ x:0,z:0,yaw:0 });
    for (const t of [0,.5,1,2,4]) {
      pot.step(t);
      const { hand, handle } = pot.pose.at;
      pose(pot.pose.do,t+.4,{ side:'R', arg:{ hand:hand.toArray(), handle:handle.toArray() } });
      for (const [side,point] of [['R',hand],['L',handle]]) {
        const knuckle = new THREE.Vector3(...where(p,'Middle2.' + side));
        assert.ok(knuckle.distanceTo(point) < .04, p.name + ' missed a grip on the stove');
      }
    }
    pot.clear();
  }
});

// 1. every movement keeps the joints whole, on both sides and all the way through
let poses = 0;
each((p, pose) => { for (const n of MOVES) for (const side of ['L', 'R']) for (const k of [0, .5, 1]) {
  pose(n, k * 3, { side, arg: { k, v: 1 - 2 * k, kind: Math.round(k * 2), lead: side === 'L' } }); poses++;
  for (const b in p.bones) { const q = p.bones[b].quaternion; assert.ok(Math.abs(Math.hypot(q.x, q.y, q.z, q.w) - 1) < .01, `${n}: ${b} of the ${p.name} is not a rotation`); }
  assert.ok(p.bones.Body.position.toArray().every(Number.isFinite), `${n}: the ${p.name} is nowhere`);
} });

// 2. swimmers lie at the surface that swim.js keeps above the player's own spot, with the face near the air
const sink = JSON.parse(text('../public/swim/swim.js').match(/SINK = (\[[^\]]+\])/)[1].replace(/(^|[^\d])\./g, '$10.')), size = p => p.marks.size;
each((p, pose) => { for (const [n, depth, top] of [['breaststroke_swim', sink[1], .25], ['crawl_swim', sink[2], .3]]) for (let t = 0; t < 1.4; t += .1) {
  pose(n, t); const hip = where(p, 'UpperLeg.L')[1], head = where(p, 'Head')[1];
  assert.ok(hip < depth + .02 && hip > depth - .75, `${n}: the hips of the ${p.name} are ${(hip - depth).toFixed(2)} m from the surface`);
  assert.ok(head < depth + top && head > depth - .55, `${n}: the head of the ${p.name} is ${(head - depth).toFixed(2)} m from the surface`);
} });

// The profile picture is not taken in the middle of a blink, and afterwards the person blinks again
{ const life = [.1, 0, .5, 1], face = { uniforms: { uLife: { value: life } }, lively(k) { life[3] = k; } }, wake = holdStill(face); assert.equal(life[3], 0); wake(); assert.deepEqual(life, [.1, 0, .5, 1]); holdStill(undefined)(); }

// 3. a stroke never jumps back when swim.js starts its phase over
{ const s = createStroke(); let last = 0, ph = 0; for (let i = 0; i < 400; i++) { ph = (ph + .017) % 1; const n = s(ph); assert.ok(n >= last && n - last < .03, 'the stroke jumps'); last = n; } assert.ok(Math.abs(last - 6.8) < .1); assert.ok(STROKE.crawl > 1 && STROKE.breaststroke > 1); }

// 4. hands go where the work is
each((p, pose) => {
  if (p.name === 'child') return; const hand = s => where(p, `Middle2.${s}`), head = () => where(p, 'Head');
  pose('stir', 1); assert.ok(hand('R')[1] > .92 && hand('R')[1] < 1.35 && hand('R')[2] > .3, `the ${p.name} does not reach the pan`);
  pose('scrub', 1); assert.ok(Math.abs(hand('L')[0] - hand('R')[0]) < .2 && hand('R')[1] > .8, `the hands of the ${p.name} do not meet in the sink`);
  pose('handle', 1, { arg: { k: 0 } }); const far = hand('R')[2]; pose('handle', 1, { arg: { k: 1 } }); assert.ok(far - hand('R')[2] > .08, `the ${p.name} does not pull the door`);
  pose('drive', 1, {}, { seat: { height: .28, k: 1 } }); assert.ok(hand('L')[2] > .2 && hand('R')[2] > .2 && head()[1] < 1.2, `the ${p.name} does not sit at the wheel`);
});

// 5. everything a place asks for exists; the places only say what is done, and today's avatar does not read it
const asked = new Set(Object.values(HOME).flatMap(x => x.do)), jack = text('../public/carjack/carjack.js'), shop = text('../public/interact/city-interact.js');
for (const m of jack.matchAll(/\{ do: '(\w+)'/g)) asked.add(m[1]); for (const m of shop.match(/SEAT_WORK = \{(.+)\}/)[1].matchAll(/\['(\w+)'/g)) asked.add(m[1]);
assert.ok(asked.size > 18, `only ${asked.size} movements found`); for (const n of asked) assert.ok(gesture(n), `a place asks for ${n}, which does not exist`);
const acts = JSON.parse(text('../public/data/life-ui.json')).home.t.acts; for (const k in HOME) assert.ok(acts[k], `home has no activity ${k}`);
for (const n of MOVES) if (GESTURES[n].need) assert.ok(prop(GESTURES[n].need), `prop ${GESTURES[n].need} does not exist`);
for (const f of ['avatar.js', 'avatar-motion.js']) assert.ok(!/\.doing\b/.test(text(`../public/avatar/${f}`)), `${f} reads the hints of the new people`);
// the gate of src/zero-hitch.js hides a new body while its shaders are made. A profile picture taken meanwhile must not leave the player hidden
{
  assert.match(text('../src/zero-hitch.js'), /defineProperty\(o, 'visible', \{ configurable: true, get: \(\) => false, set: v => \{ want = v; \} \}\)/, 'the gate works another way now: look at unveil() again');
  const o = new THREE.Object3D(); let want = o.visible; Object.defineProperty(o, 'visible', { configurable: true, get: () => false, set: v => { want = v; } });
  const seen = unveil(o); assert.equal(o.visible, true, 'nobody in the picture'); o.visible = seen; assert.equal(o.visible, true);
  delete o.visible; o.visible = want; assert.equal(o.visible, true, 'the player stays hidden');
  o.visible = false; assert.equal(unveil(o), false, 'somebody hidden on purpose is hidden again afterwards');
}
// The picture is taken once the driver has built the shaders of the studio, however long it is busy with the city (a first visit: half a
// minute). Taken after 4 s, it stopped the page for 2.3 s.
{
  const now = performance.now, body = new THREE.Group(), home = new THREE.Group(); home.add(body); let skew = 0;
  const program = polls => ({ program: {}, polls, isReady() { skew += 1000; return --this.polls < 0; } });
  const old = program(12), gone = program(1e9), fresh = program(9), mats = [{}, {}], cur = new Map([[mats[0], { currentProgram: old }], [mats[1], { currentProgram: fresh }]]), programs = [old, program(0)];
  const renderer = { info: { programs }, extensions: { has: () => true }, properties: { get: m => cur.get(m) }, getRenderTarget: () => null, setRenderTarget() {}, compile() { programs.push(fresh, gone); setTimeout(() => programs.splice(programs.indexOf(gone), 1), 20); return new Set(mats); } };
  performance.now = () => now.call(performance) + skew;
  try {
    await warm(THREE, renderer, { obj: body });
    assert.ok(fresh.polls < 0 && skew > 9000, `the picture was taken before its shader was ready, after ${skew / 1000} s`);
    assert.ok(old.polls < 0, 'a shader ordered for an earlier picture was not waited for'); assert.equal(body.parent, home, 'the player was not put back');
    // the renderer of the game: the gate reads the finished shaders in, a few a frame, and nobody else asks the driver
    const asked = new Set(); let first = true; fresh.polls = 5; const direct = fresh.isReady; fresh.isReady = () => assert.fail('the driver was asked past the gate');
    globalThis.__game = { renderer, zeroHitch: { programReady: p => { asked.add(p); if (first && p === fresh) { first = false; return false; } return true; } } };
    await warm(THREE, renderer, { obj: body }); assert.ok(!first && asked.has(old) && asked.has(fresh), 'the gate was not asked'); fresh.isReady = direct;
    // a driver that never finishes does not keep the picture away for ever
    delete globalThis.__game; fresh.polls = 1e9; skew = 0; await warm(THREE, renderer, { obj: body }, 3000); assert.ok(skew >= 3000 && skew < 9000);
  } finally { performance.now = now; delete globalThis.__game; }
}
console.log(`people-player ok: ${MOVES.length} movements, ${poses} poses, ${asked.size} asked for by places`);
