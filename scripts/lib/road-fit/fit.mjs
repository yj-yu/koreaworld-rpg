// The whole fit: national tiles in, the same tiles with fitted records out, and what every point did.
import { cellMap } from '../regional-decks/road-net.mjs';
import { chainIndex, chainsOf, keyOf, mayFit } from './chains.mjs';
import { claimLanes } from './claim.mjs';
import { lanePoints } from './lanes.mjs';
import { followed, meetings, movePoints, passOn } from './nodes.mjs';
import { crowded, doubled, planChain } from './plan.mjs';
import { createRoom } from './room.mjs';
import { rewrite } from './apply.mjs';

const { floor, hypot } = Math;
const HD = 2000;
const NODE = 14;      // metres round a junction in which a change of width does not show
const TURNS = 6;      // roads in a row that may follow a moved point
const fixed = r => (r.fl & 1) === 1 || r.fl >= 32; // decks, underpasses and routed ramps keep their fitted places

function* lanesOf(hd, tiles) { for (const k of tiles) yield* lanePoints(hd, ...k.split('_').map(Number)); }

// tiles: readPacks() of the national roads. hdTiles: names of the surveyed 2 km squares to use. held(x, z): a place where nothing changes.
export function fitRoads(tiles, { hd, hdTiles, korea, keepOut = () => false, held = () => false, log = () => {} }) {
  const near = new Set(); // 500 m cells within reach of the survey
  for (const k of hdTiles) { const [i, j] = k.split('_').map(Number); for (let a = -1; a <= 4; a++) for (let b = -1; b <= 4; b++) near.add((i * 4 + a) + ',' + (j * 4 + b)); }
  const fit = [], other = [], still = new Set(), degree = new Map(), shared = new Map(), ends = [];
  for (const [k, t] of tiles) {
    if (!near.has(k)) continue;
    for (const r of t.roads) {
      const p = r.pts, n = p.length;
      if (r.c <= 4) for (let i = 0; i < n; i += 2) { const id = keyOf(p[i], p[i + 1]); shared.set(id, (shared.get(id) || 0) + (i && i < n - 2 ? 2 : 1)); }
      if (fixed(r)) { for (let i = 0; i < n; i += 2) still.add(keyOf(p[i], p[i + 1])); if (!(r.fl & 1)) other.push(r); continue; }
      (mayFit(r) ? fit : other).push(r);
      for (const e of [0, 1]) {
        const [x, z, X, Z] = e ? [p[n - 2], p[n - 1], p[n - 4], p[n - 3]] : [p[0], p[1], p[2], p[3]], l = hypot(X - x, Z - z) || 1, id = keyOf(x, z);
        if (r.c <= 4) degree.set(id, [(degree.get(id)?.[0] || 0) + 1, x, z]); ends.push([id, x, z, (X - x) / l, (Z - z) / l]);
      }
    }
  }
  const nodes = cellMap(NODE * 2), chains = chainsOf(fit), index = chainIndex([...chains, ...chainsOf(other)]);
  for (const [n, x, z] of degree.values()) if (n > 2) nodes.add(x, z, [x, z]);
  log(`${fit.length} records in ${chains.length} chains, ${other.length} others`);
  const claims = claimLanes(lanesOf(hd, hdTiles), index), why = {};
  log(`${claims.size} chains with surveyed lanes`);
  const mine = new Set(chains), free = createRoom({ dir: korea, index, keepOut, known: ch => mine.has(ch) && (claims.get(ch)?.length || 0) * 10 > ch.L });
  const pinned = (x, z) => still.has(keyOf(x, z));
  const nodeNear = (x, z) => { for (const [a, b] of nodes.near(x, z, NODE)) if (hypot(a - x, b - z) < NODE) return true; return false; };
  const plans = new Map(), order = chains.filter(ch => claims.has(ch)).sort((a, b) => floor(a.P[0][0] / 16000) - floor(b.P[0][0] / 16000) || a.P[0][1] - b.P[0][1]);
  const plan = (ch, strict) => { const p = planChain(ch, { claims: claims.get(ch), nodeNear, pinned, held, free, why, strict }); if (p) plans.set(ch, p); else plans.delete(ch); };
  for (const ch of order) plan(ch);
  // Two streets side by side may both ask for the same ground. Those get what is free today.
  const twins = doubled(plans, index, claims); for (const ch of twins) plans.delete(ch);
  let crowds = 0;
  for (let turn = 0; turn < 3; turn++) { const list = crowded(plans, index); crowds += list.size; if (!list.size) break; for (const ch of order) if (list.has(ch)) { if (turn < 2) plan(ch, true); else plans.delete(ch); } }
  log(`${plans.size} chains change`);
  for (const [ch] of plans) for (const [x, z] of ch.P) if (held(x, z)) still.add(keyOf(x, z));
  for (const [k, x, z] of ends) if (held(x, z)) still.add(k);
  const moves = movePoints(plans, index, still, ends), meets = new Set(ends.map(e => e[0]));
  const made = new Map();
  for (const [ch, p] of plans) for (const [r, list] of rewrite(ch, p, moves, shared, meetings(ch, index))) made.set(r, list);
  // Roads that are not fitted hand the move on from one to the next until it has faded.
  const loose = [];
  for (const [k, t] of tiles) if (near.has(k)) for (const r of t.roads) if (!fixed(r) && !made.has(r)) loose.push(r);
  for (let turn = 0; turn < TURNS; turn++) { let news = 0; for (const r of loose) news += passOn(r.pts, moves, meets, still); if (!news) break; }
  let follow = 0;
  for (const r of loose) { const p = followed(r.pts, moves); if (p) { follow++; made.set(r, [{ ...r, pts: p.map(v => Math.round(v * 10) / 10) }]); } }
  let cells = 0;
  for (const [k, t] of tiles) if (near.has(k) && t.roads.some(r => made.has(r))) { t.roads = t.roads.flatMap(r => made.get(r) || [r]); cells++; }
  return { chains, claims, plans, moves, index, stats: { chains: chains.length, claimed: claims.size, fitted: plans.size, twins: twins.size, crowds, followed: follow, cells, why } };
}
