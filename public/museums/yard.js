// Pieces that stand in the yard of a museum. Most are part of the museum's model or of public/heritage-kr already and only get their words (site.js); a piece with a
// shape of its own is built here and can be walked round but not through. ESTIMATED: where in the yard it stands.
import { solidsOf } from '../traffic-ext/moving-solids.js';
import { createForms } from './forms.js';
import { createOutside } from './outside.js';
import { SHAPES } from './shapes/index.js';

export function createYard(K, pieces) {
  const all = pieces.filter(q => q.k).map(q => {
    const it = createOutside(K, 'museum-yard', q, function* (S) {
      yield;
      SHAPES[q.k][0](createForms({ tri: (a, b, c, col, n) => S.tri(a, b, c, Array.isArray(col[0]) ? col[0] : col, n) }), q.size);
    });
    return { q, it, solid: null };
  });
  const free = p => { if (p.solid) solidsOf()?.remove(p.solid); p.solid = null; };
  return {
    step() {
      for (const p of all) {
        p.it.step();
        const list = solidsOf(), r = 1.15;
        if (p.solid || !p.it.mesh || !list) continue;
        p.solid = list.add([{ low: -1, top: p.q.size.h, in: true, see: true, guard: 1, pts: [[-r, -r], [r, -r], [r, r], [-r, r]] }]);
        list.move(p.solid, p.q.x, p.it.base, p.q.z, Math.sin(p.q.yaw), Math.cos(p.q.yaw));
      }
    },
    settle() { for (const p of all) { p.it.settle(); if (!p.it.mesh) free(p); } },
    dispose() { for (const p of all) { free(p); p.it.dispose(); } },
  };
}
