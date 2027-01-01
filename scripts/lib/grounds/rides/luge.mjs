// The luge tracks of the map as chutes on the ground: pieces joined to runs, decks where one crosses another, kerbs that stop where two run together, sheds at the
// open ends. And the sliding centre: one long channel with high walls in its bends.
import { HALF } from '../../../../public/grounds/rides/luge/chute.js';
import { onBuilding, onRoad } from '../clear.mjs';
import { pieces, piece, thin } from './lines.mjs';
import { heightsOf } from './site.mjs';
import { readIce, readLuges } from './tracks.mjs';
import { bends, far, smooth, wayOf } from './way.mjs';

const HIGH = 2.9;   // metres of a deck over the ground, so that a rider passes under it. ESTIMATED
const RAMP = 26;    // metres over which a run comes up to that height: the hill falls about as much
const ROUND = 8;    // metres round a junction in which lines that meet are no crossing
const SPOT = 1.2;   // metres within which two ends are one junction

/** Runs between junctions: { P (a point each metre), nodes: [from, to], bridge: metres of it that are a bridge in the map [[from, to] ...] }, and the junctions */
export function runs() {
  const nodes = [];
  const nodeOf = p => {
    let i = nodes.findIndex(n => far(n.p, p) < SPOT);
    if (i < 0) i = nodes.push({ p, ends: [] }) - 1;
    return i;
  };
  let all = readLuges().map(({ points, bridge }) => ({ points, bridges: bridge ? [[points[0], points.at(-1)]] : [], nodes: [nodeOf(points[0]), nodeOf(points.at(-1))] }));
  for (let joined = true; joined;) {
    joined = false;
    for (const i of nodes.keys()) {
      const at = all.filter(r => r.nodes.includes(i));
      if (at.length !== 2 || at[0] === at[1] || at.some(r => r.nodes[0] === r.nodes[1])) continue;
      const [a, b] = at.map((r, k) => (r.nodes[k ? 0 : 1] === i ? r : { ...r, points: [...r.points].reverse(), nodes: [...r.nodes].reverse() }));
      all = [...all.filter(r => !at.includes(r)), { points: [...a.points, ...b.points.slice(1)], bridges: [...a.bridges, ...b.bridges], nodes: [a.nodes[0], b.nodes[1]] }];
      joined = true;
    }
  }
  const nearest = (P, q) => P.reduce((m, p, i) => (far(p, q) < far(P[m], q) ? i : m), 0);
  return {
    nodes,
    runs: all.map(({ points, bridges, nodes: ends }) => {
      const P = wayOf(points, { wide: 1.6 });
      return { P, nodes: ends, bridges: bridges.map(b => b.map(q => nearest(P, q)).sort((x, y) => x - y)) };
    }),
  };
}

function crossings(list) {
  const out = [];
  const cut = (a, b, c, d) => {
    const [r, s] = [[b[0] - a[0], b[1] - a[1]], [d[0] - c[0], d[1] - c[1]]];
    const k = r[0] * s[1] - r[1] * s[0];
    if (!k) return false;
    const [t, u] = [((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / k, ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / k];
    return t >= 0 && t < 1 && u >= 0 && u < 1;
  };
  list.forEach((a, m) => list.slice(m).forEach((b, k) => {
    for (let i = 1; i < a.P.length; i++) {
      for (let j = k ? 1 : i + 6; j < b.P.length; j++) {
        if (Math.abs(a.P[i][0] - b.P[j][0]) < 3 && Math.abs(a.P[i][1] - b.P[j][1]) < 3 && cut(a.P[i - 1], a.P[i], b.P[j - 1], b.P[j])) out.push([m, i, m + k, j]);
      }
    }
  }));
  return out;
}

const rampTo = d => (d >= RAMP ? 0 : .5 + .5 * Math.cos(Math.PI * d / RAMP));

/** Metres over the ground at each point of each run. relief: heights of the ground */
function lifts({ runs: list, nodes }, relief) {
  const decks = list.map(r => r.bridges.map(b => [...b]));
  for (const [a, i, b, j] of crossings(list)) {
    const over = (m, k) => decks[m].some(([p, q]) => k > p - 5 && k < q + 5);
    const [ra, rb] = [list[a], list[b]];
    const ends = [...ra.nodes, ...rb.nodes].some(n => far(nodes[n].p, ra.P[i]) < ROUND);
    if (over(a, i) || over(b, j) || ends) continue;
    // the one that comes from higher up goes over the other
    const before = (r, k) => relief(...r.P[Math.max(0, k - 30)]) - relief(...r.P[Math.min(r.P.length - 1, k + 30)]);
    const first = a === b ? relief(...ra.P[0]) >= relief(...ra.P.at(-1)) : before(ra, i) >= before(rb, j);
    decks[first ? a : b].push(first ? [i - 3, i + 3] : [j - 3, j + 3]);
  }
  const raised = (r, m) => r.P.map((_, k) => Math.max(0, ...decks[m].map(([p, q]) => rampTo(k < p ? p - k : k > q ? k - q : 0))));
  const own = list.map(raised);
  // a run that starts at a junction which is up starts up there too
  const up = nodes.map((_, n) => Math.max(0, ...list.flatMap((r, m) => [...(r.nodes[0] === n ? [own[m][0]] : []), ...(r.nodes[1] === n ? [own[m].at(-1)] : [])])));
  return list.map((r, m) => own[m].map((v, k) => {
    const back = r.P.length - 1 - k;
    return HIGH * Math.max(v, up[r.nodes[0]] * rampTo(k), up[r.nodes[1]] * rampTo(back));
  }));
}

/** Bits of the sides that have a kerb: none where the way of another run, or the same one further on, takes the place */
function kerbs(list, high) {
  const squares = new Map();
  const key = (x, z) => Math.floor(x / 4) + ',' + Math.floor(z / 4);
  list.forEach((r, m) => r.P.forEach((p, k) => {
    const s = key(...p);
    if (!squares.has(s)) squares.set(s, []);
    squares.get(s).push([p, m, k]);
  }));
  return list.map((r, m) => r.P.map((p, k) => {
    const [a, b] = [r.P[Math.max(0, k - 1)], r.P[Math.min(r.P.length - 1, k + 1)]];
    const l = far(a, b) || 1;
    const right = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    return [-1, 1].reduce((bits, e, side) => {
      const q = [p[0] + right[0] * e * (HALF + .1), p[1] + right[1] * e * (HALF + .1)];
      for (const i of [-1, 0, 1]) {
        for (const j of [-1, 0, 1]) {
          for (const [o, n, t] of squares.get(key(q[0] + 4 * i, q[1] + 4 * j)) || []) {
            if ((n !== m || Math.abs(t - k) > 9) && far(o, q) < HALF + .15 && Math.abs(high[n][t] - high[m][k]) < 1.4) return bits;
          }
        }
      }
      return bits | 1 << side;
    }, 0);
  }));
}

/** A line on the ground in pieces, without the metres that a building or road of the game has. more(points): the notes of a piece */
function laid(kind, line, at, { off, cuts = new Set(), count, long }, more) {
  const shut = line.map(p => onBuilding(p.x, p.z, .8) || onRoad(p.x, p.z));
  const kept = thin(line.length, at, { off, most: 7, cuts: new Set([...cuts, ...line.keys()].filter(k => cuts.has(k) || (k && shut[k] !== shut[k - 1]))) });
  const few = kept.map(k => line[k]);
  const out = [];
  for (const [a, b] of pieces(kept, count, long)) {
    let from = a;
    for (let k = a; k <= b; k++) {
      const gone = shut[kept[k]];
      const to = gone ? k - 1 : k;
      if ((gone || k === b) && to - from >= 1) out.push(piece(kind, few, from, to, false, more(few.slice(from, to + 1))));
      if (gone) from = k + 1;
    }
  }
  return out;
}

/** { sites, ways: [[x, z] ...] of every run, ends: the open ones { x, z, yaw (the way out), end: 0 upper, 1 lower } */
export function luges(reliefs) {
  const found = runs();
  const { runs: list, nodes } = found;
  const relief = (x, z) => reliefs.map(r => r.at(x, z)).find(Number.isFinite);
  const high = lifts(found, relief);
  const sides = kerbs(list, high);
  const sites = [];
  list.forEach((r, m) => {
    const line = r.P.map(([x, z], k) => ({ x, z, lift: high[m][k], sides: sides[m][k] }));
    const cuts = new Set(line.map((_, k) => k).filter(k => k && sides[m][k] !== sides[m][k - 1]));
    sites.push(...laid('chute', line, k => [line[k].x, line[k].z, line[k].lift], { off: .12, cuts, count: 14, long: 42 }, () => ({ look: m })));
  });
  const ends = nodes.flatMap(({ p }, n) => {
    const at = list.filter(r => r.nodes.includes(n));
    if (at.length !== 1 || at[0].nodes[0] === at[0].nodes[1]) return [];
    const { P } = at[0];
    const [a, b] = at[0].nodes[0] === n ? [P[Math.min(6, P.length - 1)], P[0]] : [P.at(-Math.min(7, P.length)), P.at(-1)];
    const l = far(a, b) || 1;
    return [{ x: p[0], z: p[1], dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l, end: relief(...b) >= relief(...P[P.length >> 1]) ? 0 : 1 }];
  });
  return { sites, ways: list.map(r => r.P), high, ends };
}

const STRAIGHT = 1 / 60;  // bends flatter than this have low walls
const TALLEST = 3.4;      // metres of ice in the sharpest bend
const SHADE = 1 / 45;     // and from here on a roof keeps the sun off

/** Sites of the sliding centre, and its ways */
export function slidingCentre() {
  const sites = [];
  const ways = [];
  for (const { id, points } of readIce()) {
    const relief = heightsOf(id);
    const P = wayOf(points, { wide: 2 });
    if (relief.at(...P[0]) < relief.at(...P.at(-1)) - 5) P.reverse();
    ways.push(P);
    const turn = smooth(bends(P, false, 4), 5, false);
    const line = P.map(([x, z], i) => {
      const t = Math.abs(turn[i]);
      return { x, z, wall: -Math.sign(turn[i]) * (t < STRAIGHT ? 0 : Math.min(TALLEST, .55 + 70 * (t - STRAIGHT))) };
    });
    const shaded = few => ({ roof: few.some(p => Math.abs(p.wall) > .55 + 70 * (SHADE - STRAIGHT)) ? 1 : 0 });
    sites.push(...laid('ice', line, i => [line[i].x, line[i].z, line[i].wall * .4], { off: .15, count: 9, long: 45 }, shaded));
  }
  return { sites, ways };
}
