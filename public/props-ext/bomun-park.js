// The strip between exits 5 and 6 of Bomun station and the shops of Bomun Central I-Park (보문역 5, 6번 출구 앞): a park by name, in use a way through.
//   So open paving, a row of zelkovas along the road side, a few on the corner and benches under them that look at the shops. No pavilion, no play yard.
//   That it is a park without buildings, used as a passage, is what a resident told us; spots, species and number of benches are estimates (추정).
//   Trees go to the streamer with the rows of stream-trees.js, benches into the shared box pool, so neither adds a draw call.
import { bench } from './park-furniture.js';
import { boxPool } from './box-pool.js';
import { maker } from './small-park-sets.js';

// n metres from the edge of the estate ground at the road towards the shops, v metres along the road from the crossing
const O = [3658.1, -2083.1], V = [.382, .924], N = [.924, -.382], R = 260;
export const spot = (n, v) => [O[0] + N[0] * n + V[0] * v, O[1] + N[1] * n + V[1] * v];
export const TREES = [[13, 46], [13, 55], [13, 64], [13, 73], [13, 82], [13, 91], [16, 20], [16, 29], [16, 38], [44, 19], [44, 28]].map(p => [...spot(...p), 1]);
export const BENCHES = [[13, 50.5], [13, 59.5], [13, 77.5], [13, 86.5], [16, 24.5], [16, 33.5]];
export function createBomunPark({ THREE }, scene) {
  let laid = null, dead = false; const [cx, cz] = spot(20, 50);
  const lift = () => { if (!laid) return; laid.coll.removeExtra?.(laid.solid); laid.pool.clear('bomun-park'); laid.pool.release(); laid = null; };
  function lay(g, coll) {
    const boxes = [], solid = [], yaw = Math.atan2(N[0], N[1]);
    for (const b of BENCHES) { const [x, z] = spot(...b), walk = coll.sidewalkAt?.(x, z), y = walk > -1e8 ? walk : g.heightAt(x, z), m = maker(x, z, yaw, y, boxes, solid); bench((a, h, c, size, col, p) => m.box(a, h, c, size, col, p || 0)); m.solid(0, 0, .85, .3, y + .8); }
    const n = boxes.length, m = new Float32Array(n * 16), c = new Float32Array(n * 3), o = new THREE.Object3D(); o.rotation.order = 'YXZ';
    boxes.forEach(([x, y, z, turn, w, h, d, col, p], i) => { o.position.set(x, y, z); o.rotation.set(p, turn, 0); o.scale.set(w, h, d); o.updateMatrix(); o.matrix.toArray(m, i * 16); c.set(col, i * 3); });
    const pool = boxPool(THREE, scene); pool.set('bomun-park', m, c, n); coll.addExtra?.(solid); laid = { pool, coll, solid };
  }
  const timer = setInterval(() => {
    const g = globalThis.__game, P = g?.st?.pos, st = g?.streamer; if (dead || !P || !st?.collider) return;
    const near = Math.hypot(P.x - cx, P.z - cz) < (laid ? R * 1.2 : R) && st.isChunkLoaded?.(7, -5);
    if (laid && (!near || laid.coll !== st.collider)) lift(); if (near && !laid) lay(g, st.collider);
  }, 1000);
  return { dispose() { dead = true; clearInterval(timer); lift(); } };
}
