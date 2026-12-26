// Puts the surveyed signals on a street graph outside Seoul, before it joins the city's graph.
//   surveyed signal at a junction of the graph: the light stands there, with the left arrows and walk lamps the survey has
//   surveyed signal between junctions: a pedestrian signal on the road (edge.ms, as in Seoul)
//   surveyed ground without a lamp: the estimated light goes
//   anywhere else: the estimate of regional.js stays (an arterial meeting a collector or bigger)
// L.sv: 1 for a surveyed light. L.est stays 1 for all of them, because every timing outside Seoul is an estimate.
// L.sk: the axes (bits) whose lamps are surveyed. L.sna: those of them with no left arrow. L.fx: a flashing beacon, all day. L.fl: the axis it lets through on amber, plus 1.
import { layOut } from './arms.js';
const { hypot, abs, max, min, SQRT1_2 } = Math;

const AT_NODE = 30;    // the graph's junction and the surveyed middle differ by this much at most (m)
const BESIDE = 14;     // a one-way or crossing signal this far from a junction is rather a crossing of its own
const TWICE = 45;     // two crossing signals on one road are at least this far apart
const PASS = 85;      // from a junction to the next signal, when the lanes in between are surveyed for certain
const SPAN = 45;      // the largest half width of a junction

const cells = size => {
  const M = new Map(), c = v => Math.floor(v / size), key = (i, j) => i * 1e6 + j;
  return {
    add(x, z, v) { const k = key(c(x), c(z)), a = M.get(k); if (a) a.push(v); else M.set(k, [v]); },
    near(x, z, r, fn) { for (let i = c(x - r); i <= c(x + r); i++) for (let j = c(z - r); j <= c(z + r); j++) for (const v of M.get(key(i, j)) || []) fn(v); },
  };
};

// g: { nodes, edges, lights } of roadGraphSteps. usual(i): whether the estimate keeps light i.
// Returns { lights, stats }. Nodes and edges are bound to the new list.
// high(e): a road on a deck. offset(x, z, flags): the start of the cycle until signal-plan.js sets it.
export function fitSignals(g, survey, usual, offset, high) {
  const { nodes, lights } = g, at = layOut(g, high), byNode = cells(60), first = lights.length;
  for (const n of nodes) if (at.arms(n[5]) >= 3 && at.ground(n[5])) byNode.add(n[0], n[1], n[5]);
  const box = at.bounds, surveyed = box ? survey.junctions(box.x, box.z, box.r) : [];
  surveyed.sort((a, b) => b.cross - a.cross); // full junctions choose first
  const groups = new Map(), mids = []; // light of g, or a node without one ('n' + id): the surveyed signals there
  for (const J of surveyed) {
    let node = -1, bd = max(AT_NODE, min(40, reach(J)));
    byNode.near(J.x, J.z, bd, id => { const d = hypot(nodes[id][0] - J.x, nodes[id][1] - J.z); if (d < bd) { bd = d; node = id; } });
    const k = node < 0 ? null : nodes[node][4] >= 0 ? nodes[node][4] : 'n' + min(...at.together(node));
    if (J.flash) { if (node < 0) continue; } // a beacon on the open road warns of a bend, it holds nobody
    else if (node < 0 || !J.cross && bd > BESIDE && !groups.has(k) && !(k < first && usual(k))) {
      const on = at.between(J, axis(J));
      if (on.length) { mids.push([J, on]); continue; }
      if (node < 0) continue;
    }
    const G = groups.get(k);
    if (G) G.J.push(J); else groups.set(k, { J: [J], node });
  }
  const out = [], map = [], stats = { surveyed: groups.size, crossings: mids.length, dropped: 0, estimated: 0, added: 0 };
  const taken = cells(60);
  for (const [k, { J, node }] of groups) {
    const old = typeof k === 'number' ? lights[k] : null, L = old || at.light(node, offset);
    if (!old) { stats.added++; for (const id of at.together(node)) nodes[id][4] = lights.length; lights.push(L); }
    const i = old ? k : lights.length - 1;
    dress(L, J); L.near = max(...J.map(reach));
    map[i] = out.push(L) - 1; taken.add(L[0], L[1], [L, i, J]);
  }
  for (let i = 0; i < lights.length; i++) {
    if (map[i] !== undefined) continue;
    const L = lights[i];
    // A big junction has several nodes in the graph and one signal in the world.
    let own = null, bd = Infinity;
    taken.near(L[0], L[1], 80, ([S, k]) => { const d = hypot(S[0] - L[0], S[1] - L[1]); if (d < S.near + 12 && d < bd) { bd = d; own = [S, k]; } });
    if (own) { own[0][7] = min(SPAN, max(own[0][7], (bd + 4) / .6)); map[i] = map[own[1]]; continue; }
    if (!usual(i)) continue;
    if (at.bare(i, survey.empty) || passed(L, taken)) { stats.dropped++; continue; }
    L.est = 1; map[i] = out.push(L) - 1; stats.estimated++;
  }
  at.bind(map, out);
  out.forEach((L, i) => { if (L.fx) L.fl = at.mainAxis(i) + 1; });
  for (const [J, on] of mids) {
    const { x, z, ux, uz } = on[0];
    // The two directions of a crossing in halves can be two records. A road stops once for them.
    if (on.some(q => q.e.ms?.some(m => abs(m[0] - q.s) < TWICE))) { stats.crossings--; continue; }
    const id = out.push(Object.assign([x, z, ux, uz, offset(x, z, 8), null, 8, 11, -2], { est: 1, sv: 1, sk: 3, sna: 3 })) - 1;
    for (const q of on) (q.e.ms ||= []).push([q.s, id, 0]);
  }
  for (const L of out) if (L.near !== undefined) delete L.near;
  return { lights: out, stats };
}

// The survey followed a lane past this light to the stop line of a signal close by, and has no lamp here.
function passed(L, taken) {
  let hit = false;
  taken.near(L[0], L[1], PASS, ([S, , list]) => {
    const X = S[0] - L[0], Z = S[1] - L[1], d = hypot(X, Z);
    if (d < PASS) for (const J of list) if (!J.flash && J.arms.some(a => a.ux * X + a.uz * Z > .94 * d && a.dist < d)) hit = true;
  });
  return hit;
}

const reach = J => max(...J.arms.map(a => a.dist)) + 8;
// The road a crossing signal stands on
function axis(J) {
  let x = 0, z = 0;
  for (const a of J.arms) { const s = x * a.ux + z * a.uz < 0 ? -1 : 1; x += a.ux * s; z += a.uz * s; }
  const l = hypot(x, z) || 1;
  return [x / l, z / l];
}

function dress(L, list) {
  const has = [0, 0], arrow = [0, 0], flash = list.every(J => J.flash);
  for (const J of list) if (!J.flash || flash) for (const a of J.arms) {
    const ax = abs(a.ux * L[2] + a.uz * L[3]) >= SQRT1_2 ? 0 : 1;
    has[ax] = 1; if (a.arrow) arrow[ax] = 1;
  }
  L.est = L.sv = 1;
  // A road whose stop lines are not in the survey keeps the estimate for its left turns.
  L.sk = has[0] | has[1] << 1;
  L.sna = (has[0] && !arrow[0] ? 1 : 0) | (has[1] && !arrow[1] ? 2 : 0);
  // Bits of SIGNAL_FLAG in src/traffic/signals.js: 1 left arrow, 4 heads on both roads, 8 walk lamps
  L[6] = (L.sna === 3 ? 0 : 1) | 4 | (list.some(J => J.walk) ? 8 : 0);
  if (flash) L.fx = 1;
}
