// All of Jeju's own meshes, fetched the first time a player stands on the island: rocks, canola, running falls, palms (one draw call each, near its place only), field walls and tangerine groves (two).
import { createJejuRocks } from './jeju-rocks.js';
import { createCanola } from './canola-field.js';
import { createJejuFalls } from './jeju-falls.js';
import { createPalms } from './jeju-palms.js';
import { createFields } from './jeju-fields.js';
export function createJeju(env, scene) {
  const flowers = createCanola(env, scene);
  const all = [];
  function leave() {
    for (const m of all) {
      // Repainting the crop synchronously takes several frames. Keep its
      // single reusable mesh detached, just like leaving the field on foot.
      if (m === flowers) m.mesh?.removeFromParent();
      else m.dispose();
    }
    all.length = 0;
  }
  return {
    all, leave,
    tick(px, pz, ready, lamp) {
      if (!all.length) all.push(createJejuRocks(env, scene), flowers,
        createJejuFalls(env, scene), createPalms(env, scene), createFields(env, scene));
      for (const m of all) m.tick(px, pz, ready, lamp);
    },
    dispose() { leave(); flowers.dispose(); },
  };
}
