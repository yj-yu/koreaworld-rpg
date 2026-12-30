import { CENTRES } from '../../public/journey/visit/heritage-centres.js';
// Optional full terrain audit. Run from the repository root with Node.
import * as THREE from 'three';
import { openWorld } from '../regional-services/island-world.mjs';
import { walkAt } from '../../public/journey/visit/heritage-walks.js';
import { toWorld } from './ground.mjs';

const WALKS = CENTRES.map((_, i) => walkAt(i));
const world = await openWorld();
globalThis.document = { baseURI: 'https://offline.invalid/' };
const { createKit } = await import('../../public/journey/visit/kit.js');
let checked = 0, longest = 0;
const blocked = [];
try {
  for (const [area, ...stops] of WALKS) {
    for (const [id, name, lat, lon] of stops) {
      const [x, z] = toWorld(lat, lon);
      const terrain = await world.around(x, z, 30);
      const G = { ...terrain, surfaceAt: terrain.surface, THREE, scene: new THREE.Scene(), st: { pos: { x, z } } };
      const kit = createKit({ G, saved: {}, toXZ: toWorld });
      const post = kit.place(x, z, .6);
      kit.props.dispose();
      checked++;
      if (!post || !Number.isFinite(post.y) || terrain.coverAt(post.x, post.z) === 3 ||
          terrain.streamer.collider.hits({ x: post.x, z: post.z }, .6)) {
        blocked.push({ id, area, name });
        continue;
      }
      longest = Math.max(longest, Math.hypot(x - post.x, z - post.z));
    }
  }
} finally {
  world.close();
}
console.log({ checked, longest, blocked });
if (blocked.length) process.exitCode = 1;
