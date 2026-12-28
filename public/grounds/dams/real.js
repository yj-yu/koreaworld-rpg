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
    settle(dam, env);
    for (const p of dam.parts) if (FAR.has(p.kind) === far && Math.hypot(p.x - x, p.z - z) < r + p.r) out.push(p);
  }
  return out;
}

export const away = () => {
  store.clear();
  return [];
};
