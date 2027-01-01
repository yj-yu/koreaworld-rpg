// The ground of the new apartment estates of Imun and Hwigyeong (래미안라그란데, 이문아이파크자이, 휘경자이디센시아) and the round park beside the first: ring drives,
//   plazas, walks, play areas, pools, lawns, beds and what stands on them. A doorstep of a few lines: the plan, the ground and the shapes are fetched on approach.
//   imun-ground.js the surfaces in one mesh    imun-shapes.js the things on them, sites of the shared mesh    props-ext/park-planting.js the trees and beds
//   Layout with sources and estimates: scripts/imun-estates/plan.py
import { plotGap } from '../lib/imun-range.js';
export const id = 'imun-estates', R = 150, FINE = 48, NEAR = 1100, AWAY = 1350;

export function load(env) {
  const here = { env, plan: null, shapes: null, busy: null, retry: 0 };
  env.signal?.addEventListener('abort', () => leave(here));
  return here;
}
function leave(here) { here.busy = null; here.plan?.dispose(); here.plan = null; }
async function enter(here) {
  const mine = here.busy = {};
  try {
    const [ground, shapes] = await Promise.all([import('./imun-ground.js'), import('./imun-shapes.js')]);
    const plan = await ground.createPlan(here.env);
    if (here.busy !== mine) { plan.dispose(); return; } // the player has left again
    here.plan = plan; here.shapes = shapes;
  } catch (e) { if (here.busy === mine) { here.busy = null; here.retry = performance.now() + 15000; console.warn('Imun estates', e); } }
}
export function sites(here, x, z, r) {
  const gap = plotGap(x, z);
  if (gap > AWAY) { if (here.busy) leave(here); return []; }
  if (gap < NEAR && !here.busy && performance.now() >= here.retry) enter(here);
  if (!here.plan) return [];
  here.plan.tick(x, z);
  return here.plan.things.filter(s => (s.x - x) ** 2 + (s.z - z) ** 2 < (r + s.r) ** 2);
}
export function* build(s, env, out) { if (s.shapes) yield* s.shapes.build(s, env, out); }
