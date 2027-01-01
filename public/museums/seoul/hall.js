// East wing. https://www.museum.go.kr/MUSEUM/contents/M0804020000.do
// Paired galleries, glazed balustrades and the long, vaulted skylight are
// visible in the museum's photographs. Bay pitch, lights and finishes are estimates.
import { createForms } from '../forms.js';
import { bridges, end, pit, rise, run, stairs, stairY, steps, tower, doors } from './plan.js';
import { pagoda, pensive } from './treasures.js';
import { lamp } from './mounts.js';
import { exhibits } from './cases.js';
export { plan } from './plan.js';
export { labels } from './signs.js';
export { materials } from './stone.js';

const chalk = [.88, .86, .81], sand = [.733, .68, .58], grey = [.43, .45, .45];
const ash = [.78, .77, .735], bronze = [.32, .276, .205], dark = [.132, .139, .14];
const glow = [.98, .89, .73], sky = [.66, .852, 1], steel = [.62, .637, .633];
const sides = [-1, 1];

function ceiling(F) {
  // Barrel vault. Each joint follows the arch, not a straight gable.
  const point = (k, z, dy = 0) => [k * 1.04, 21.2 + dy - .053 * k * k, z];
  for (let k = -8; k < 8; k++) {
    F.as('glow').quad(point(k, 0), point(k, -end), point(k + 1, -end), point(k + 1, 0), k % 2 ? sky : [.57, .794, .987]);
    F.as('plain').box(k * 1.04, point(k, 0)[1] - .15, -end / 2, .064, .16, end, grey);
  }
  for (let d = 0; d <= end; d += 2) {
    const heavy = d % 6 === 0;
    for (let k = -8; k < 8; k++) {
      const drop = heavy ? -.41 : -.11;
      F.quad(point(k, -d), point(k + 1, -d), point(k + 1, -d, drop), point(k, -d, drop), grey);
      F.quad(point(k, -d, drop), point(k + 1, -d, drop), point(k + 1, -d - (heavy ? .16 : .044), drop), point(k, -d - (heavy ? .16 : .044), drop), steel);
    }
    if (!heavy) continue;
    F.box(0, 17.82, -d, 16.7, .14, .11, steel);
    for (let k = -6; k <= 6; k += 2) {
      const x = point(k, 0)[0];
      F.box(x, 17.91, -d, .06, point(k, 0)[1] - 18, .065, steel);
      if (k) F.tube([[x, 17.9, -d], point(k - Math.sign(k) * 2, -d, -.36)], .042, grey, { seg: 4 });
    }
  }
  for (const s of sides) {
    F.box(s * 18.5, 17.83, -62, 21.3, .43, end, ash);
    F.box(s * 8.24, 17.4, -62, .86, .6, end, chalk);
    F.as('glow').box(s * 8.72, 17.65, -62, .18, .08, end, glow);
    for (let k = 0; k < 16; k++) F.as('plain').box(s * (9.2 + k * .49), 17.69, -62, .09, .19, end, grey);
    for (let d = 2; d < end; d += 4) {
      F.box(s * 13, 17.56, -d, 9.4, .2, .18, steel);
      for (let i = 0; i < 4; i++) lamp(F, s * (9.7 + i * 2.4), 17.52, -d, .23, .22, glow);
      F.as('plain');
    }
  }
  // A deeper steel web hangs below the vault over the long gallery.
  for (let d = 24; d <= 114; d += 6) {
    F.as('plain').box(0, 16.38, -d, 16.4, .14, .15, steel);
    for (let k = -8; k < 8; k += 2) {
      const x = (k + 1) * 1.02;
      F.tube([[x - 1.02, 17.86, -d], [x, 16.43, -d], [x + 1.02, 17.86, -d]], .066, steel, { seg: 5 });
    }
  }
  // Glass screens at the two ends, with a smaller bank of entry doors.
  for (const z of [-.08, -end + .08]) {
    const front = z > -1, width = front ? 36 : 16;
    F.as('glow').box(0, 0, z, width, 21.3, .14, front ? [.57, .71, .8] : [.72, .816, .9]);
    for (let x = -width / 2; x <= width / 2; x += 2) F.as('plain').box(x, 0, z, .11, 21.3, .41, grey);
    for (let y = 0; y < 21; y += 2) F.box(0, y, z, width, .09, .36, grey);
    if (front) {
      F.box(0, 3.55, -.6, 22, .52, 1.2, bronze);
      for (const x of [-6, -3, 0, 3, 6]) {
        F.box(x, 0, -.45, 2.9, 3.55, .12, [.33, .405, .42]);
        for (const s of sides) {
          F.box(x + s * .7, .12, -.55, 1.31, 3.29, .12, [.58, .66, .66]);
          F.box(x + s * .15, .66, -.67, .047, 1.38, .14, bronze);
        }
      }
    }
  }
}

function levels(F, G, P) {
  for (const [level, floor] of P.floors.entries()) {
    const y = level * rise;
    // Leave an opening precisely above the ascending steps.
    for (const s of sides) {
      const slab = (a, b, u, v) => F.as('tile').box(s * (a + b) / 2, y - .48, -(u + v) / 2, b - a, .48, v - u, ash);
      if (level) {
        const t = stairs[level - 1];
        slab(pit, 10, 0, end);
        slab(14, 18, 0, end);
        slab(10, 14, 0, t.start);
        slab(10, 14, t.start + run, end);
      } else slab(0, 18, 0, end);
      F.as('wood').box(s * 23.5, y - .45, -73, 11, .45, 102, [.435, .337, .268]);
      for (const d of doors) {
        F.as('plain').box(s * 18, y + 3.12, -d, .42, 2.88, 4.02, sand);
        for (const dir of sides) F.box(s * 18, y, -d + dir * 2, .72, 3.14, .19, bronze);
        F.as('glow').box(s * 18, y + 3.08, -d, .73, .035, 3.76, glow);
      }
      for (let d = 3; d < end; d += 6) {
        if (doors.some(k => Math.abs(k - d) < 2.4)) continue;
        F.as('plain').box(s * 17.65, y, -d, .42, 5.6, .75, ash);
        F.box(s * 17.31, y + 5.07, -d, 1.1, .5, .81, chalk);
        F.as('glow').box(s * 16.8, y + 5.04, -d, .14, .055, .56, glow);
      }
      if (level < 2) {
        for (let d = 2; d < end; d += 4) for (const x of [9, 16]) {
          F.as('plain').box(s * x, y + 5.44, -d, .29, .09, .29, grey);
          lamp(F, s * x, y + 5.425, -d, .17, .17, glow);
        }
      }
    }
    if (level) for (const [a, b] of bridges) F.as('tile').box(0, y - .48, -(a + b) / 2, pit * 2, .48, b - a, ash);
    for (const [a, b, c, d] of floor.walls.slice(2)) {
      const x = (a + c) / 2, z = (b + d) / 2;
      F.as('plain').box(x, y, z, c - a, 6, d - b, Math.abs(x) > 18.5 ? [.33, .29, .25] : sand);
      F.box(x, y, z, c - a + .065, .17, d - b + .065, bronze);
    }
    for (const side of sides) F.as('plain').box(side * 18.55, y, -end, 21.1, 6, .38, sand);
    // Solid limestone apron, recessed joint and a transparent inner guard.
    for (const [a, b, c, d] of floor.rails) {
      const x = (a + c) / 2, z = (b + d) / 2, w = c - a, l = d - b, long = l > w;
      if (long && Math.abs(x) > 9) continue;
      const beam = (h, height, width, col) => F.box(x, y + h, z, long ? width : w, height, long ? l : width, col);
      F.as('plain');
      beam(-1.18, 1.37, .38, chalk);
      beam(-1.22, .05, .44, sand);
      beam(-1.34, .12, .29, grey);
      beam(.19, .08, .26, bronze);
      beam(1.05, .092, .145, bronze);
      G.box(x, y + .255, z, long ? .025 : w, .8, long ? l : .025, steel);
      const n = Math.ceil(Math.max(w, l) / 1.85);
      for (let k = 0; k <= n; ++k) F.box(long ? x : a + w * k / n, y + .25, long ? b + l * k / n : z, .052, .84, .052, grey);
    }
  }
  for (const t of stairs) for (const s of sides) {
    const x = 12 * s, y = rise * t.level;
    for (let j = 0; j < steps; ++j) {
      const d = t.start + (j + .5) * run / steps, top = stairY(t, d);
      F.as('plain').box(x, y, -d, 4, top - y, run / steps, ash);
      F.box(x, top - .029, -d + .146, 3.95, .03, .053, bronze);
    }
    for (const a of sides) {
      const edge = x + a * 2;
      for (let k = 0; k <= 8; k++) F.box(edge, y + k * rise / 8, -t.start - k * run / 8, .075, 1.07, .075, grey);
      for (const h of [.21, 1.06]) F.tube([[edge, y + h, -t.start], [edge, y + rise + h, -t.start - run]], .055, bronze);
      G.quad([edge,y+.2,-t.start],[edge,y+rise+.2,-t.start-run],[edge,y+rise+1,-t.start-run],[edge,y+1,-t.start],steel);
    }
    F.as('plain').box(x, y + 3.82, -t.start + .55, 2.64, .69, .096, dark);
    for (const dir of sides) F.box(x + dir, y + 4.5, -t.start + .55, .028, 1.04, .028, grey);
  }
}

function lobby(F, P) {
  for (const s of sides) {
    for (let d = 0; d <= 18; d += 2) {
      F.as('plain').box(s * 17.57, 0, -d, .48, 17.68, .096, bronze);
    }
    for (let j = 0; j < 2; j++) {
      const x = s * (j ? 5.1 : 7.8);
      F.as('plain').box(x, 0, -21, .86, 17.7, .87, chalk);
      F.box(x, 0, -21, .94, .37, .96, grey);
      F.box(x, 17.1, -21, 1.1, .65, 1.18, ash);
      for (let k = 0; k < 9; k++) {
        F.box(x, 1.2 + k * 1.84, -21, .865, .024, .88, grey);
        F.box(x, 1.25 + k * 1.84, -21, .865, .017, .88, grey);
      }
      for (const a of sides) F.box(x + a * .29, .37, -20.553, .055, 16.76, .036, steel);
    }
  }
  // An oak ledge and book-matched stone beneath the rail along the upper galleries.
  for (const s of sides) for (const level of [1, 2]) {
    const y = level * rise;
    for (let d = 26; d < 114; d += 4) {
      if (d >= 60 && d <= 66) continue;
      F.as('plain').box(s * 7.8, y - 1.16, -d, .065, 1.285, 3.97, d % 8 === 2 ? [.85,.80,.71] : [.88,.83,.75]);
      F.as('wood').box(s * 7.78, y + .133, -d, .14, .065, 4, [.58,.42,.26]);
    }
  }
  for (const b of P.seats) {
    for (const s of sides) F.as('plain').box(b.x, b.y, b.z + 1.28 * s, .62, .4, .13, bronze);
    for (let j = -3; j <= 3; j++) F.as('wood').box(b.x + j * .12, b.y + .39, b.z, .11, .085, 3.4, [.58, .394, .25]);
  }
  const { x, z } = P.desk;
  F.as('plain').box(x, 0, z, 4.35, .99, 1.24, dark);
  for (let i = -24; i <= 24; i++) F.as('wood').box(x + i * .09, .07, z + .631, .059, .91, .053, [.61, .45, .315]);
  F.as('plain').box(x, .99, z, 4.8, .1, 1.35, ash);
  for (const s of sides) {
    F.box(x + s * 1.4, 1.09, z, .055, .42, .06, dark);
    F.box(x + s * 1.4, 1.21, z, .62, .38, .064, dark);
    F.box(x + s * 1.4, 1.25, z - .036, .54, .31, .018, grey);
  }
  F.box(P.board.x, 0, P.board.z, 3.25, 2.47, .36, dark);
}

export function* fit(P, sink) {
  const S = sink(), Q = sink(), F = createForms(S), G = createForms(Q);
  const base = [[1.14, 1.125, 1.085], [.45, .41, .37], [1.15, .98, .8], [.29, .234, .183]];
  ceiling(F);
  yield;
  levels(F, G, P);
  lobby(F, P);
  yield;
  F.as('stone').box(0, 0, tower, 7.32, .17, 7.32, grey);
  F.box(0, .17, tower, 6.94, .12, 6.94, sand);
  F.on({ y: .29, z: tower }, () => pagoda(F));
  yield;
  yield* exhibits(P, S, F, G);
  for (const [i, s] of P.shows.slice(1).entries()) {
    S.in(2);
    const h = s.q.dims[0][1] / 100;
    // Account for the tilted head and the two crown profiles.
    F.on({ x: s.front[0], y: rise + .46, z: -38, s: h / (i ? .9457312 : .9670257) }, () => pensive(F, !i));
    yield;
  }
  return { solid: yield* S.done([], base), glass: yield* Q.done([], base), triangles: S.triangles + Q.triangles };
}
