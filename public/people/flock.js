// The far crowd's part of the picture. Many walkers borrow one shape of the cast; everybody of one shape is written in a row
// into the texture of places, so a thousand people cost about as many draws as there are shapes. No THREE in here.
// Used by walkers.js, drawn inside levels.update() with the same stores and shaders as everybody else.

import { dark as casts } from './behind.js';

// Where somebody stands decides which lists they are in: shadow only, picture with shadow and dark under the shoes, picture
// with shadow, picture only. In this order each list is one unbroken run.
const ZONES = 4, HIDDEN = 0, CLOSE = 1, NEAR = 2, FAR = 3;

export function createFlock({ place, first, room, members }) {
  const F = () => new Float32Array(room), X = F(), Y = F(), Z = F(), C = F(), S = F(), A = F(), B = F(), show = F(), top = F(), low = F(), shoes = F(), who = new Int32Array(room), buckets = members * 2 * ZONES, size = new Int32Array(buckets), start = new Int32Array(buckets + 1); let n = 0, c = null;
  return {
    begin(frame) { c = frame; n = 0; size.fill(0); },
    // rowA + mix and rowB: the pose, see crowd.js. seen: inside the picture. Returns false when nothing of this person shows.
    put(member, x, y, z, cos, sin, rowA, rowB, visible, dye, seen) {
      if (n >= room) return false;
      const e = c.eye, dx = x - e.x, dy = y + 1.2 - e.y, dz = z - e.z;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz), dark = d < c.shadowRange && visible > .5 && casts(d, e.y - y, c.focal); if (!seen && !dark) return false;
      X[n] = x; Y[n] = y; Z[n] = z; C[n] = cos; S[n] = sin; A[n] = rowA; B[n] = rowB; show[n] = visible; top[n] = dye[0]; low[n] = dye[1]; shoes[n] = dye[2];
      const small = !seen || c.focal / d < c.tiny ? 1 : 0, zone = !seen ? HIDDEN : dark ? (d < c.ground ? CLOSE : NEAR) : FAR; size[who[n] = (member * 2 + small) * ZONES + zone]++; n++; return true;
    },
    // shapes: [{ info: { rig, scale }, look, mesh }] by member
    end(shapes) {
      const o = c.origin; let at = 0; for (let b = 0; b < buckets; b++) { start[b] = at; at += size[b]; }
      for (let b = 0; b < buckets; b += ZONES) {
        const hidden = size[b], close = size[b + CLOSE], near = size[b + NEAR], far = size[b + FAR], all = hidden + close + near + far; if (!all) continue;
        const s = shapes[b / ZONES >> 1], m = b / ZONES & 1 ? s.mesh.soft || s.mesh : s.mesh, row = first + start[b], seen = close + near + far, tri = (m.solid || m.ni) / 3;
        if (hidden + close + near) c.shadowMany.push(s.mesh.soft || m, row, hidden + close + near); if (seen) c.farMany.push(m, row + hidden, seen); if (close) c.underMany.push(c.square, row + hidden, close); c.count.far += seen; c.count.shown[3] += seen; c.count.triangles += seen * tri;
      }
      for (let i = 0; i < n; i++) {
        const b = who[i], k = (first + start[b]++) * 16, s = shapes[b / ZONES >> 1];
        place[k] = A[i]; place[k + 1] = B[i]; place[k + 3] = 0; place[k + 4] = X[i] - o.x; place[k + 5] = Y[i] - o.y; place[k + 6] = Z[i] - o.z; place[k + 8] = C[i]; place[k + 9] = S[i]; place[k + 10] = s.info.scale * (s.look.scale || 1); place[k + 11] = s.info.rig;
        place[k + 12] = top[i]; place[k + 13] = low[i]; place[k + 14] = shoes[i]; place[k + 15] = show[i];
      }
      return n;
    },
    get used() { return n; },
  };
}
