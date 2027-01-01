// The dams round the player, read once for both site modules (theme.js, skyline.js)
import { createStore } from '../store.js';
import { settle } from './fit.js';
import { decodeDam } from './format.js';
import { FAR } from './plan.js';

export const store = createStore('dams', decodeDam);

/** The parts within r metres that are seen from far, or all others. Always the same objects while a dam is kept */
export function partsNear(x, z, r, env, far) {
  const out = [];
  for (const dam of store.near(x, z, r)) {
    // A long crest can overlap the search disk while every part of the
    // requested layer is outside it. Only sample terrain for actual hits.
    const before = out.length;
    for (const p of dam.parts) {
      if (FAR.has(p.kind) !== far) continue;
      const reach = r + p.r, dx = p.x - x, dz = p.z - z;
      if (Math.abs(dx) >= reach || Math.abs(dz) >= reach) continue;
      if (Math.hypot(dx, dz) < reach) out.push(p);
    }
    if (out.length > before) settle(dam, env);
  }
  return out;
}

export const away = () => {
  store.clear();
  return [];
};
