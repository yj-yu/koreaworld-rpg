// The movements only the player makes (public/people/player-moves.js), and the hints places give them, on four very different bodies.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { openMotion } from '../public/avatar/motion-clips.js';
import { createPoser } from '../public/people/poser.js';
import { GESTURES, gesture, at } from '../public/people/gestures.js';
import { prop } from '../public/people/props.js';
import { readTarget } from '../public/ui/read-target.js';
import { holdStill, unveil } from '../public/ui/people-photo.js';
import { MOVES, HOME, STROKE, createStroke } from '../public/people/player-moves.js';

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

// Regular stills remain synchronous. WebGPU owns its readback even for the ID.
{
  const out = new Uint8Array(4), unexpected = () => assert.fail('unexpected deferred read');
  const gl = { createBuffer: () => null, fenceSync: unexpected, getBufferSubData: unexpected,
    readPixels(...args) { args.at(-1).fill(42); } };
  const renderer = { setRenderTarget() {}, getContext: () => gl };
  assert.equal(readTarget(renderer, {}, 1, 1, out), out);
  assert.equal(out[0], 42);
  assert.equal(readTarget(renderer, {}, 1, 1, out, unexpected), out);
  renderer.readStill = async () => out;
  renderer.getContext = unexpected;
  assert.equal(await readTarget(renderer, {}, 1, 1, out, unexpected), out);
}

// Only ID photos opt into the deferred pixel transfer. Release the binding
// before the next world draw, including during retries and on errors.
for (const mode of ['ready', 'timeout', 'lost', 'error']) {
  const queue = [], out = new Uint8Array(4), freed = [];
  let bound = null, polls = 0, reads = 0;
  const gl = {
    PIXEL_PACK_BUFFER: 1, TIMEOUT_EXPIRED: 2,
    createBuffer: () => 'pixels', fenceSync: () => 'fence', flush() {},
    deleteBuffer: b => freed.push(b), deleteSync: s => freed.push(s),
    bindBuffer(t, b) { assert.equal(t, 1); bound = b; },
    bufferData(t, n) { assert.equal(n, out.length); },
    readPixels(...args) { assert.equal(bound, 'pixels'); assert.equal(args.at(-1), 0); },
    isContextLost: () => mode === 'lost',
    clientWaitSync(s, flags, wait) {
      assert.deepEqual([s, flags, wait], ['fence', 0, 0]);
      return ++polls === 1 || mode === 'timeout' ? this.TIMEOUT_EXPIRED : 3;
    },
    getBufferSubData(t, offset, dst) {
      assert.equal(bound, 'pixels'); reads++;
      if (mode === 'error') throw Error('read failed');
      dst.set([7, 9, 10, 255]);
    },
  };
  const defer = fn => new Promise((resolve, reject) => queue.push(() => {
    try { resolve(fn()); } catch (e) { reject(e); }
  }));
  const renderer = { setRenderTarget() {}, getContext: () => gl };
  const shot = readTarget(renderer, {}, 1, 1, out, defer);
  assert.equal(bound, null); assert.equal(reads, 0);
  let turns = 0;
  while (queue.length) {
    assert.ok(++turns <= 6);
    queue.shift()();
    assert.equal(bound, null);
  }
  if (mode === 'lost' || mode === 'error') await assert.rejects(shot, /Context lost|read failed/);
  else {
    assert.equal(await shot, out);
    assert.deepEqual([...out], [7, 9, 10, 255]);
    assert.equal(turns, mode === 'timeout' ? 6 : 2);
  }
  assert.equal(reads, mode === 'lost' ? 0 : 1);
  assert.deepEqual(freed, ['fence', 'pixels']);
}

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
console.log(`people-player ok: ${MOVES.length} movements, ${poses} poses, ${asked.size} asked for by places`);
