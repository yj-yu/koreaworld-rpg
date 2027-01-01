// Rows of trees laid along the long side of a mapped orchard and cut into patches for the game. A row runs as far as the outline goes and nothing is in its way,
// so slanting and crooked edges are filled too. ESTIMATED: that rows follow the longest side.
import { FRUITS, besideRow, lengthOf, rowsOf } from '../../../../public/grounds/orchards/fruits.js';
import { treesOf } from '../../../../public/grounds/orchards/format.js';
import { yawOf } from '../../../../public/grounds/plots/format.js';
import { toSteps } from '../../../../public/grounds/golf/format.js';
import { placer, smallestRect } from '../shapes.mjs';

const STEP = 2; // metres between the places of a row that are looked at
const HALF = .5; // the lengths of a row are written in half metres

/** The spots of gear, with room for a tractor round it */
const beside = (boxes, x, z, room) => boxes.some(b => {
  const [s, c] = [Math.sin(b.yaw), Math.cos(b.yaw)];
  const [dx, dz] = [x - b.x, z - b.z];
  return Math.abs(c * dx - s * dz) < b.w / 2 + room && Math.abs(s * dx + c * dz) < b.d / 2 + room;
});

/** Free stretches [from, to] of a line at v, in metres along u */
function stretches(free, half, v, wide) {
  const out = [];
  let from = null;
  const n = Math.ceil(2 * half / STEP);
  for (let i = 0; i <= n + 1; i++) {
    const u = -half + i * STEP;
    const good = i <= n && free(u, v) && free(u, v - wide) && free(u, v + wide);
    if (good) from ??= u;
    else if (from !== null) {
      out.push([from, u - STEP]);
      from = null;
    }
  }
  return out;
}

/** plot: createPlot() of ../pits/plot.mjs with its gear in place. more: what every patch has besides { kind, x, z, yaw, rows } */
export function layRows(plot, fruit, more) {
  const kind = FRUITS[fruit];
  const box = smallestRect(plot.ring);
  if (!box) return [];
  const yaw = yawOf(toSteps(box.yaw));
  const world = placer({ x: box.x, z: box.z, yaw });
  const reach = Math.hypot(box.long, box.wide) / 2 - box.wide / 2 < 1 ? box.long / 2 + 1 : box.long / 2; // the yaw is rounded: hardly more than the box
  const across = besideRow(kind) * .9;
  const free = (u, v) => {
    const [x, z] = world(u, v);
    return plot.open(x, z) && !beside(plot.boxes, x, z, .8);
  };
  const count = Math.max(1, Math.floor((box.wide - 2 * across) / kind.pitch) + 1);
  const lines = Array.from({ length: count }, (_, j) => {
    const v = (j - (count - 1) / 2) * kind.pitch;
    return { v, free: stretches(free, reach, v, across) };
  });
  const long = lengthOf(kind);
  const slabs = Math.ceil(2 * reach / long);
  const out = [];
  for (let j = 0; j < count; j += rowsOf(kind)) {
    const group = lines.slice(j, j + rowsOf(kind));
    for (let i = 0; i < slabs; i++) {
      const u = (i - (slabs - 1) / 2) * long;
      // in half metres from the left end of the patch; of two stretches in one patch the longer one
      let rows = group.map(line => line.free.map(([a, b]) => [Math.ceil((Math.max(a, u - long / 2) - u + long / 2) / HALF), Math.floor((Math.min(b, u + long / 2) - u + long / 2) / HALF)])
        .filter(([a, b]) => b > a && treesOf({ long }, { from: a * HALF - long / 2, to: b * HALF - long / 2 }, kind.step).length)
        .sort((p, q) => q[1] - q[0] - p[1] + p[0])[0] || [0, 0]);
      if (kind.form === 'roofed' && rows.every(([a, b]) => b > a)) { // vines are drawn as a rectangle
        const both = [Math.max(...rows.map(r => r[0])), Math.min(...rows.map(r => r[1]))];
        if (both[1] - both[0] > 5) rows = rows.map(() => both);
      }
      const there = rows.map(([a, b], k) => (b > a ? k : -1)).filter(k => k >= 0);
      if (!there.length) continue;
      const [first, last] = [there[0], there.at(-1)];
      const [x, z] = world(u, (group[first].v + group[last].v) / 2).map(v => Math.round(v * 10) / 10);
      out.push({ kind: 'rows', x, z, yaw, fruit, ...more, rows: rows.slice(first, last + 1).map(([a, b]) => [a * HALF, (b - a) * HALF]) });
    }
  }
  return out;
}
