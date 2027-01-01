// What is held is where the hands are: the ball of a throw at the basket, the club, the chains of a swing and the bar of a cart, measured on the bodies of the game.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { openMotion } from '../public/avatar/motion-clips.js';
import { createPoser } from '../public/people/poser.js';
import { at } from '../public/people/gestures.js';
import { inHands } from '../public/uses/moves.js';
import { HANDS } from '../public/uses/golf/club.js';
import { LET_GO } from '../public/uses/ball/hoop-rules.js';

const file = readFileSync(new URL('../public/avatar-assets/motion.bin', import.meta.url));
const bank = openMotion(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
const rigs = JSON.parse(readFileSync(new URL('./fixtures/people-rigs.json', import.meta.url), 'utf8'));

/** As tests/people-gestures.mjs builds them */
function person(name) {
  const rig = rigs[name];
  const [bones, bind, group, list] = [{}, {}, new THREE.Group(), []];
  for (const [n, b] of Object.entries(rig.bones)) {
    const o = bones[n] = new THREE.Bone();
    o.name = n;
    o.position.fromArray(b.at);
    bind[n] = { p: b.p, q: b.q, parent: b.parent };
    list.push(o);
    (b.parent ? bones[b.parent] : group).add(o);
  }
  const inverse = list.map(b => new THREE.Matrix4().compose(new THREE.Vector3(...bind[b.name].p), new THREE.Quaternion(...bind[b.name].q), new THREE.Vector3(1, 1, 1)).invert());
  return { bones, bind, group, marks: rig.marks, leg: rig.leg, bodyY: rig.bodyY, skeleton: new THREE.Skeleton(list, inverse) };
}

let most = 0;
for (const name of ['woman', 'man', 'heavy man in a puffer']) {
  const p = person(name);
  const poser = createPoser(bank, p);
  const pose = (move, arg, base = { clip: 'stand', phase: .3 }) => {
    poser.apply(base, [at(move, 1, { side: 'R', arg })]);
    p.group.updateMatrixWorld(true);
    const [l, r, foot] = ['Middle2.L', 'Middle2.R', 'Foot.R'].map(n => new THREE.Vector3().setFromMatrixPosition(p.bones[n].matrixWorld));
    return { l, r, foot, mid: l.clone().add(r).multiplyScalar(.5) };
  };
  const near = (a, b, by, what) => {
    const d = Math.hypot(...a.map((v, i) => v - b[i]));
    most = Math.max(most, d);
    assert.ok(d < by, `${what} of the ${name}: ${d.toFixed(2)} m off, hands at ${b.map(v => v.toFixed(2))}`);
  };
  for (const t of [0, .1, .2, .27, .34]) {
    const { l, r, mid } = pose('uses_throw', { t });
    const [up, ahead] = inHands(t);
    near([.06, up, ahead], mid.toArray(), .16, `ball at ${t} s`);
    assert.ok(l.distanceTo(r) > .16 && l.distanceTo(r) < .36, 'the ball fits between the hands: ' + l.distanceTo(r).toFixed(2));
  }
  assert.ok(Math.abs(inHands(.34)[0] - LET_GO) < 1e-9);
  for (const a of [-2, -1, -.5, 0, .45, 1, 2.3]) {
    const { mid } = pose('uses_club', { a, full: Math.abs(a) > .6 ? 1 : 0 });
    const back = 1 - Math.cos(a);
    near([HANDS.aside + .33 * Math.sin(a), HANDS.up + .35 * back, HANDS.ahead - .07 * back], mid.toArray(), .15, `club at ${a}`);
  }
  const seat = { clip: 'sit', phase: 0, seatHeight: .42 };
  for (const [a, pump] of [[0, 0], [.6, 1], [-.6, 0]]) {
    const { l, r, foot } = pose('uses_chains', { a, pump }, seat);
    near([.23, l.y, 0], l.toArray(), .17, 'left chain');
    near([-.23, r.y, 0], r.toArray(), .17, 'right chain');
    if (pump) assert.ok(foot.y > .28, 'the legs go out');
  }
  near([0, .92, .46], pose('uses_bar', { back: .25 }, seat).mid.toArray().map((v, i) => (i === 1 ? v + .21 : v)), .16, 'bar of the cart');
}
console.log(`uses-moves ok: at most ${(most * 100).toFixed(0)} cm between a hand and what it holds`);
