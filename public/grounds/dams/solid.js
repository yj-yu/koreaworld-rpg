// What walkers have of a dam: slopes and crest can be walked on, walls stop them.
import { block } from '../stand.js';

const CLIMB = .4; // metres of one step along the crest
const NOTE = .3; // metres over the ground from which a face needs a floor of its own

/** A floor over the interval after station i: rows and next are the sections [[d, y] ...] at its ends. gap: [a, b] the strip between two rows that a road of the game covers */
export function walkable(fit, out, i, rows, next, gap = null) {
  // a floor is level along the crest: where the crest climbs a hillside it takes several, like steps
  const climb = Math.max(...rows.map(([, y], j) => Math.abs(y - next[j][1])));
  const n = Math.max(1, Math.min(4, Math.ceil(climb / CLIMB)));
  for (let k = 0; k < n; k++) piece(fit, out, i + k / n, i + (k + 1) / n, rows.map((p, j) => [0, 1].map(e => p[e] + (next[j][e] - p[e]) * (k + .5) / n)), gap);
}

function piece(fit, out, from, to, way, gap) {
  const { line } = fit.dam;
  const middle = (from + to) / 2;
  const i = Math.floor(from);
  const half = (line.s[i + 1] - line.s[i]) * (to - from) / 2 + .1;
  const over = way.map(([d, y]) => y - fit.ground(middle, d) > NOTE);
  const lay = (a, b) => {
    // from the first to the last place that stands clear of the ground
    while (a < b && !over[a] && !over[a + 1]) a++;
    while (b > a && !over[b] && !over[b - 1]) b--;
    if (a >= b) return;
    const [x, z] = line.at(middle, 0);
    const path = [];
    for (const [d, y] of way.slice(a, b + 1)) if (!path.length || d - path.at(-1)[0] > .05) path.push([d, y]);
    if (path.length > 1) out.path(x, z, 0, line.yaw(i, i + 1) - Math.PI / 2, path, half);
  };
  if (gap) {
    lay(0, gap[0]);
    lay(gap[1], way.length - 1);
  } else lay(0, way.length - 1);
}

/** The face at an open end of a body, from its outline down to the ground. side: 1 the last station of it, -1 the first */
export function closeEnd(S, f, fit, i, side, rows, colour) {
  const at = ([d], y) => {
    const [u, v] = f.uv(i, d);
    return [u, y, v];
  };
  for (let j = 0; j + 1 < rows.length; j++) {
    const [a, b] = [rows[j], rows[j + 1]];
    const [p, q] = [a, b].map(([d, y]) => Math.min(y, fit.ground(i, d) - .1));
    if (a[1] - p < .15 && b[1] - q < .15) continue;
    const quad = [at(a, p), at(b, q), at(b, b[1]), at(a, a[1])];
    if (side > 0) quad.reverse();
    S.quad(...quad, colour);
  }
}

/** A wall on the ruler between stations i, j and d0, d1 metres across */
export const blockSpan = (line, out, i, j, d0, d1, top) => block(out, [line.at(i, d0), line.at(j, d0), line.at(j, d1), line.at(i, d1)], top);
