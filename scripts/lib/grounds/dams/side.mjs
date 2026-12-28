// Which side of a crest line is the lake and which the valley
import { rights } from '../../../../public/grounds/dams/line.js';

const OUT = [5, 14, 28, 45]; // metres beyond the edge of the mapped body

/** Share of the stations that have each kind of water on a side, and the lake there: { lake, sea, river, body, ground } */
function look(P, half, land, side) {
  const R = rights(P);
  const n = { lake: 0, sea: 0, river: 0 };
  const bodies = new Map();
  const heights = [];
  P.forEach((p, i) => {
    const at = OUT.map(d => [0, 1].map(k => p[k] + R[i][k] * side * (half[i] + d)));
    const body = land.lakes.find(w => at.some(q => w.has(...q)));
    if (body) {
      n.lake++;
      bodies.set(body, (bodies.get(body) || 0) + 1);
    }
    if (land.seas.some(w => at.some(q => w.has(...q)))) n.sea++;
    if (land.rivers.some(w => at.some(q => w.has(...q)))) n.river++;
    heights.push(...at.slice(2).map(q => land.raw(...q)).filter(Number.isFinite));
  });
  const body = [...bodies].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  return { lake: n.lake / P.length, sea: n.sea / P.length, river: n.river / P.length, body, ground: heights.length ? heights.reduce((s, v) => s + v, 0) / heights.length : 0 };
}

/** { left, right } as above, and turn: whether the line has to run the other way for the lake to lie on its left */
export function sidesOf(P, half, land) {
  const [left, right] = [-1, 1].map(side => look(P, half, land, side));
  const score = s => s.lake * (s.body?.area > 10000 ? 2 : 1) + s.river * .3 - s.sea;
  // two lakes, one below the other: the higher one is held back, but a pond beside a lake says nothing
  const both = left.lake > .3 && right.lake > .3 && left.body !== right.body && Math.min(left.body.area, right.body.area) > .05 * Math.max(left.body.area, right.body.area);
  const higher = both ? Math.sign(right.body.level - left.body.level) : 0;
  const gap = score(right) - score(left);
  const turn = higher ? higher > 0 : Math.abs(gap) > .15 ? gap > 0 : right.ground > left.ground;
  return { left, right, turn };
}
