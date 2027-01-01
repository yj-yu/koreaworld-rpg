// The raft of the landmark model comes loose: its triangles are taken out of the still model and become a part of the moving mesh, so that
// it keeps the look it was given (scripts/blender/gen_hero_sokcho_abai_gaetbae.py). leave() puts the model back as it was.
import { START, HALF, DECK } from './plan.js';

const inside = (x, y, z) => Math.abs(x - START) < 5.4 && y > -.4 && y < 2 && Math.abs(z) < 2.3;
/** the two wires were bent up to that place: they are drawn straight here */
const wire = (y, z) => y < 1.2 && Math.abs(Math.abs(z) - 1.33) < .045;

export function takeRaft(entry, THREE) {
  const pos = [], nor = [], rgb = [], undo = [], v = new THREE.Vector3(), n = new THREE.Vector3(), M = new THREE.Matrix4(), I = new THREE.Matrix4().makeTranslation(-entry.x, -entry.y, -entry.z);
  entry.nearObj.updateWorldMatrix(true, true);
  entry.nearObj.traverse(o => {
    const g = o.geometry, ix = g?.index, p = g?.attributes.position, m = g?.attributes.normal, c = g?.attributes.color; if (!ix || !p || !m) return;
    M.multiplyMatrices(I, o.matrixWorld); const keep = [], X = new Float32Array(p.count * 3), kind = new Uint8Array(p.count);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(X, i * 3); kind[i] = inside(v.x, v.y, v.z) ? 1 : wire(v.y, v.z) && Math.abs(v.x) < 23.1 ? 2 : 0; }
    for (let i = 0; i < ix.count; i += 3) {
      const q = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (q.some(j => !kind[j])) { keep.push(...q); continue; }
      if (q.every(j => kind[j] === 1)) for (const j of q) { pos.push(X[j * 3] - START, X[j * 3 + 1], X[j * 3 + 2]); n.fromBufferAttribute(m, j).transformDirection(M); nor.push(n.x, n.y, n.z); rgb.push(...(c ? [c.getX(j), c.getY(j), c.getZ(j)] : [.6, .6, .6])); }
    }
    if (keep.length === ix.count) return;
    g.setIndex(keep); undo.push(() => { g.setIndex(ix); });
  });
  // nobody stands any longer on the raft that was in the middle of the channel
  const plat = entry.plat, rest = plat?.filter(p => !(p.h && Math.abs(p.h - DECK) < .1 && p.pts.every(([x]) => Math.abs(x - START) < 6))); if (rest) entry.plat = rest;
  return { pos, nor, rgb, triangles: pos.length / 9, leave() { for (const f of undo) f(); entry.plat = plat; } };
}

/** Deck, rails, bench and box for walkers, [side, ahead] with ahead to the east (traffic-ext/moving-solids.js) */
export function deckParts() {
  const { long: L, wide: B } = HALF, q = (z0, z1, x0, x1, low, top, more) => ({ low, top, pts: [[-z1, x0], [-z0, x0], [-z0, x1], [-z1, x1]], ...more }), rail = { in: true, see: true, guard: .6 };
  return [q(-B, B, -L - .5, L + .5, -1, DECK), q(-B, -B + .14, -L + .2, L - .2, DECK, 1.45, rail), q(B - .14, B, -L + .2, L - .2, DECK, 1.45, rail), q(-.22, .22, -1.8, 1.8, DECK, .92, { in: true, see: true })];
}
