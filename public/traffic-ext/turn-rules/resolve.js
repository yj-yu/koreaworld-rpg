// Which turns of the street graph a set of turn rules (codec.js) forbids. No DOM, no three.
//
// A rule belongs to the junction where the game's roads really make that turn: among the nodes within REACH m of its point,
// the one with an arriving road and a leaving road that both run within ALIKE of the rule's headings and turn as far as the
// rule does (within TURN). Distance and the two differences in direction are added up and the smallest sum wins. A rule
// that no node fits is left out: the junction keeps the behaviour it had.
//
// A rule never closes a road. Two checks drop every ban of a road that would be left without
//   a way out: some road on from its end, neither banned nor a turn back, and not a stub if there was one that goes on, or
//   a way in: some road that may turn into it.
// Junctions the graph cuts off at its rim are judged by the same rule on what is there.
import { angleOf } from './codec.js';

export const REACH = 25, ALIKE = .82, TURN = Math.cos(40 * Math.PI / 180), BEND = 30, CELL = 25;
export const PAIR = 1048576; // the key of graph.tb: arriving edge id * PAIR + leaving edge id (src/traffic/index.js)

const open = e => e && !e.dead && !e.cf;

function nodeGrid(nodes, from) {
  const grid = new Map();
  for (let i = from; i < nodes.length; i++) {
    const k = Math.floor(nodes[i][0] / CELL) + ',' + Math.floor(nodes[i][1] / CELL), a = grid.get(k);
    a ? a.push(i) : grid.set(k, [i]);
  }
  return (x, z, visit) => {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) for (const n of grid.get(i + ',' + j) || []) visit(n);
  };
}

// The pair of edges a rule names: [arriving, leaving] or null. into: node index -> arriving edges.
function pairOf(rule, near, { nodes, edges }, into) {
  const a = angleOf(rule.in), b = angleOf(rule.out), ix = Math.cos(a), iz = Math.sin(a), ox = Math.cos(b), oz = Math.sin(b);
  const along = ix * ox + iz * oz, across = ix * oz - iz * ox;
  let best = null, score = Infinity;
  near(rule.x, rule.z, n => {
    const d = Math.hypot(nodes[n][0] - rule.x, nodes[n][1] - rule.z);
    if (d > REACH || d >= score) return;
    for (const e of into.get(n) || []) {
      const p = e.dx1 * ix + e.dz1 * iz;
      if (p < ALIKE) continue;
      for (const id of nodes[n][3]) {
        const f = edges[id], q = f.dx0 * ox + f.dz0 * oz, s = d + BEND * (2 - p - q);
        if (!open(f) || q < ALIKE || s >= score) continue;
        const ea = e.dx1 * f.dx0 + e.dz1 * f.dz0, ec = e.dx1 * f.dz0 - e.dz1 * f.dx0;
        if (ea * along + ec * across < TURN) continue;
        score = s; best = [e, f];
      }
    }
  });
  return best;
}

// rules: decoded rules. graph: { nodes, edges }. The edges from index fromEdge and the nodes from index fromNode are looked at.
// Returns { pairs: Set of keys, matched: rule indices that found their turn, closed: matched rule indices dropped by the two checks }
export function resolveTurns(rules, graph, fromEdge = 0, fromNode = 0, fixed) {
  const { nodes, edges } = graph, into = new Map(), near = nodeGrid(nodes, fromNode), out = new Map(), matched = [], closed = [];
  for (let i = fromEdge; i < edges.length; i++) { const e = edges[i]; if (open(e)) { const a = into.get(e.v); a ? a.push(e) : into.set(e.v, [e]); } }
  rules.forEach((rule, i) => {
    const hit = pairOf(rule, near, graph, into);
    if (!hit) return;
    const k = hit[0].id * PAIR + hit[1].id;
    matched.push(i);
    out.has(k) ? out.get(k).push(i) : out.set(k, [i]);
  });
  // A ban from another source closes a way too, but drop() may only
  // withdraw a restriction proposed by the current set of tiles.
  const banned = (e, f) => {
    const key = e.id * PAIR + f.id;
    return out.has(key) || fixed?.(key);
  };
  const ways = e => nodes[e.v][3].map(id => edges[id]).filter(f => open(f) && f.v !== e.u);
  const drop = (e, f) => { const k = e.id * PAIR + f.id; if (out.has(k)) { closed.push(...out.get(k)); out.delete(k); } };
  const goesOn = f => ways(f).length > 0;
  for (const k of [...out.keys()]) {
    const e = edges[Math.floor(k / PAIR)], all = ways(e), left = all.filter(f => !banned(e, f));
    // a road that had only the turn back before the rules is no worse off
    if (all.length && (!left.length || all.some(goesOn) && !left.some(goesOn))) for (const f of all) drop(e, f);
  }
  for (const k of [...out.keys()]) {
    const f = edges[k % PAIR], from = into.get(f.u).filter(e => e.u !== f.v);
    if (from.length && from.every(e => banned(e, f))) for (const e of from) drop(e, f);
  }
  return { pairs: new Set(out.keys()), matched, closed: closed.sort((a, b) => a - b) };
}
