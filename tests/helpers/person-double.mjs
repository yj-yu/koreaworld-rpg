// A person as avatar.makeDouble() hands them out (public/people/stage.js), without the crowd that draws them: the joints, the
// recorded clips and the gestures are the real ones, on the skeletons of tests/fixtures/people-rigs.json.
import fs from 'node:fs';
import * as THREE from 'three';
import { openMotion } from '../../public/avatar/motion-clips.js';
import { createDriver, skeletonView } from '../../public/people/actor.js';
import { lookFrom } from '../../public/people/wardrobe.js';
import '../../public/people/player-moves.js'; // adds the movements of places (drive, sweep, ...) to the gestures, as in the game

const read = p => fs.readFileSync(new URL(p, import.meta.url)), file = read('../../public/avatar-assets/motion.bin');
const bank = openMotion(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
export const rigs = JSON.parse(read('../fixtures/people-rigs.json'));

export function personDouble(profile = { body: 'm' }, { rig = profile.body === 'f' ? 'woman' : 'man', scale, seed = 1, id } = {}) {
  const { bones, leg, bodyY, marks } = rigs[rig], look = { ...lookFrom(profile, { id }), ...(scale && { scale }) }, size = look.scale || 1, obj = new THREE.Group(), root = new THREE.Group(), joints = {};
  const list = Object.entries(bones).filter(([n]) => n !== 'Root').map(([name, b]) => ({ name, parent: b.parent === 'Root' ? null : b.parent, bindP: b.p, bindQ: b.q, at: b.at }));
  for (const b of list) { const o = joints[b.name] = new THREE.Group(); o.position.fromArray(b.at); (b.parent ? joints[b.parent] : root).add(o); }
  obj.name = 'person'; obj.add(skeletonView(THREE, root, joints, list), root); obj.scale.setScalar(size);
  const bind = Object.fromEntries(list.map(b => [b.name, { p: b.bindP, q: b.bindQ, parent: b.parent }])), driver = createDriver(bank, look, seed), body = { bones: joints, bind, list, leg, bodyY, marks, look };
  const d = {
    profile, look, obj, joints, driver, acts: driver.acts, steps: 0, gone: false,
    step(dt, speed = 0, move, c, line = '') { d.steps++; dt = dt > 0 ? Math.min(dt, .25) : 0; driver.think(dt, speed, move, c, line, leg * size); driver.pose(body, dt); },
    still() {}, detailFace: () => true, releaseFace: () => ({ dispose() {} }),
    dispose() { d.gone = true; obj.removeFromParent(); },
  };
  d.step(0); return d;
}
