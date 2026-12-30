// Fitted chains back into the records of the tiles: one width a record, a change of width as a row of short pieces.
import { keyOf, placeAt } from './chains.mjs';
import { chainMove } from './nodes.mjs';

const { abs, ceil, hypot, max, min, round } = Math;
const TAPER = 5, TAPER_W = .8;  // a piece of a taper: metres long, and how much the width changes from one to the next
const LEAST = 2;                // metres, no shorter record is cut
const LOOSE = .2;               // metres a point may be off the line through its neighbours before it is kept
const LOOSE_ARM = .7;           // the same within ARM metres of a junction: the builder lays a zebra only on a long straight arm
const ARM = 42;
const SNAP = 60;                // metres a change of width moves along the road to reach a junction

// [from metre, width] along the chain. nodes: metres at which other roads meet it. A change of width goes there when it can:
// the junction hides it, and the arms stay whole for the zebras. Elsewhere it is a taper.
export function widthSteps(plan, L, nodes) {
  const { S, W } = plan, out = [[0, W[0]]];
  for (let k = 1; k < W.length; k++) {
    if (W[k] === W[k - 1]) continue;
    const mid = (S[k - 1] + S[k]) / 2, d = W[k] - W[k - 1], last = out.at(-1)[0];
    const at = nodes.reduce((a, s) => s >= last && s <= L && abs(s - mid) < abs(a - mid) ? s : a, Infinity);
    if (abs(at - mid) < SNAP) { if (at - last < LEAST) out.at(-1)[1] = W[k]; else out.push([at, W[k]]); continue; }
    const n = max(1, ceil(abs(d) / TAPER_W)), from = max(last + LEAST, mid - (n - 1) * TAPER / 2);
    for (let i = 0; i < n; i++) out.push([min(L, from + i * TAPER), round((W[k - 1] + d * (i + 1) / n) * 10) / 10]);
  }
  return out;
}

// Points of the line that say nothing, taken out. keep(i): a point other roads share. loose(i): how far off it may be.
function thin(P, keep, loose) {
  const out = [P[0]], go = (a, b) => {
    let far = 1, at = -1; const [ax, az] = P[a], dx = P[b][0] - ax, dz = P[b][1] - az, l = hypot(dx, dz) || 1;
    for (let i = a + 1; i < b; i++) { const d = keep(i) ? Infinity : abs((P[i][0] - ax) * dz - (P[i][1] - az) * dx) / l / loose(i); if (d > far) { far = d; at = i; } }
    if (at > 0) { go(a, at); go(at, b); } else out.push(P[b]);
  };
  go(0, P.length - 1);
  return out;
}

// Records that take the place of each part of the chain: Map old record -> new ones, in the direction of the old one.
// shared: how many road ends and lines lie on a point. arms: metres at which other roads meet the chain.
export function rewrite(ch, plan, moves, shared, arms) {
  const move = chainMove(ch, plan, moves), steps = widthSteps(plan, ch.L, arms), out = new Map();
  for (const { r, from, to, back } of ch.parts) {
    if (!(to - from > .05)) { out.set(r, [r]); continue; }
    const cuts = [[from, steps.filter(q => q[0] <= from + LEAST).at(-1)[1]]];
    for (const [s, w] of steps) if (s > from + LEAST && s < to - LEAST) { if (s - cuts.at(-1)[0] >= LEAST) cuts.push([s, w]); else cuts.at(-1)[1] = w; }
    const made = []; let stays = cuts.length === 1 && round(cuts[0][1] * 10) === r.w10;  // nothing about it changes: the record as it was
    cuts.forEach(([a, w], i) => {
      const b = cuts[i + 1]?.[0] ?? to, at = [a];
      ch.S.forEach(s => { if (s > a + .05 && s < b - .05) at.push(s); });
      plan.S.forEach(s => { if (s > a + 1 && s < b - 1 && !at.some(v => abs(v - s) < 1)) at.push(s); });
      at.push(b); at.sort((x, y) => x - y);
      const old = at.map(s => placeAt(ch, s)), P = old.map(([x, z], k) => { const [dx, dz] = moves.get(keyOf(x, z)) || move(at[k]); if (hypot(dx, dz) >= .05) stays = false; return [x + dx, z + dz]; });
      const pts = thin(P, k => shared.get(keyOf(old[k][0], old[k][1])) > 2, k => arms.some(q => abs(q - at[k]) < ARM) ? LOOSE_ARM : LOOSE);
      if (back) pts.reverse();
      const flat = pts.flatMap(([x, z]) => [round(x * 10) / 10, round(z * 10) / 10]);
      if (hypot(flat.at(-2) - flat[0], flat.at(-1) - flat[1]) < .1 && pts.length === 2) return;
      made.push({ ...r, w10: round(w * 10), pts: flat });
    });
    out.set(r, stays ? [r] : back ? made.reverse() : made);
  }
  return out;
}
