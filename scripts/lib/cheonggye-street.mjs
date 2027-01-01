// The street beside the Cheonggyecheon as the game draws it (chunk worker road surface): how high the pavement stands at the coping, where
// a bridge opens the railing, the two edges of every bridge deck, and the cycle tracks (청계천 자전거 전용도로) laid on the pavement.
// Written to public/data/cheonggye-track.json by scripts/build-cheonggyecheon.mjs, read by public/props-ext/cheonggye-stream.js:
//   open: [left, right] lists of [s0, s1], where the railing on the coping stops because a deck runs through
//   deck: polylines [s, x, y, z, x, y, z ...] along both edges of each deck, at the height of the deck
//   track: [left, right] runs { s, p: [inner, outer, height inner, height outer ...] every 5 m from s }, metres from the channel's
//     centre line and metres over the level the channel is measured from (sample[4]). Positions are surveyed (data/cheonggye-cycle.json);
//     where the street still covers the surveyed strip the track lies beside the kerb instead (counted in `moved`).
import fs from 'node:fs';
import { decodeTerrainOverview } from '../../src/chunk-format.js';
import { getWorkerBridges } from '../../src/han-geo.js';
import { ChunkCollider } from '../../src/streamer.js';
import { beside, span, FOOTBRIDGES } from './cheonggye-decks.mjs';
import { normalAt, longLine, longTrack, BEFORE, STEP } from './cheonggye-line.mjs';
import { roadTiles } from './road-tiles.mjs';
import { manifest, terrainY } from './seoul-road-worker.mjs';

const { floor, min, max, abs, round, hypot } = Math, HEAD = 125;
const KERB = .35, WIDTH = 1.35, WALL = .75; // kerb strip, narrowest track, least room to the wall's outer face
// brook: Seongbukcheon has no surveyed track and no plaza, its bridges start at the first metre (scripts/build-seongbukcheon.mjs)
export async function streetside({ rows, base, across, surveyed, kerbs, depth, bridges = FOOTBRIDGES, brook = false }) {
  const read = f => Uint8Array.from(fs.readFileSync(new URL('../../public/' + f, import.meta.url))).buffer;
  const build = await roadTiles(manifest, decodeTerrainOverview(read(manifest.terrain.overview)), getWorkerBridges()), coll = new ChunkCollider(), keys = new Set();
  for (const [x, z] of [...brook ? [] : longLine().slice(0, BEFORE), ...rows]) for (const a of [-45, 45]) for (const b of [-45, 45]) keys.add(floor((x + a) / 500) + ',' + floor((z + b) / 500));
  for (const k of keys) { const t = await build(...k.split(',').map(Number)); if (t) coll.setRoad(k, t.road, t.roadSegs); }
  const N = rows.length, lerp = (a, b, t) => a + (b - a) * t;
  const frame = s => { const i = min(N - 2, max(0, floor(s / STEP))), t = s / STEP - i, A = rows[i], B = rows[i + 1], a = normalAt(rows, i), b = normalAt(rows, i + 1); return { s, x: lerp(A[0], B[0], t), z: lerp(A[1], B[1], t), nx: lerp(a[0], b[0], t), nz: lerp(a[1], b[1], t), hw: [lerp(A[2], B[2], t), lerp(A[3], B[3], t)], y: lerp(A[4], B[4], t) }; };
  const top = (F, o, lid = 9) => coll.roadAt(F.x + F.nx * o, F.z + F.nz * o, F.y + lid);
  const land = (F, o) => max(top(F, o, 6), terrainY(F.x + F.nx * o, F.z + F.nz * o) ?? -1e9);
  // pavement or road just behind the coping
  const pave = [1, -1].map((sg, q) => rows.map((_, i) => { const F = frame(i * STEP); let y = -1e9; for (const d of [.55, 1.2, 2.2]) for (const e of [-2, 0, 2]) { const G = e ? frame(max(0, min((N - 1.01) * STEP, i * STEP + e))) : F, v = top(G, sg * (G.hw[q] + d), 6); if (v > F.y - 4) y = max(y, v); } return y; }));
  // decks: a grid of .25 m along by about 1 m across. A pavement that leans over the wall is no bridge: next to the wall a cell counts
  // only if the deck goes on 2.8 m further in.
  const D = .25, open = [[], []], deck = [], rowsN = floor((N - 3) * STEP / D), cells = [];
  // the footbridges high over the street and the deck of Sewoon Sangga are another storey
  const lid = F => F.s < 5190 ? 3.2 : 9, isDeck = (F, o) => top(F, o, lid(F)) > F.y - depth + 1.8;
  const K = 12, off = (F, k) => { const a = -F.hw[1] + .3, b = F.hw[0] - .3; return a + (b - a) * k / K; };
  for (let r = 0; r <= rowsN; r++) {
    const s = r * D; if (s < (brook ? 5 : HEAD)) { cells.push(null); continue; }
    const F = frame(s), row = Array.from({ length: K + 1 }, (_, k) => isDeck(F, off(F, k)));
    const goes = f => [0, -1.2, 1.2, -2.4, 2.4, -3.6, 3.6].some(d => { const G = frame(max(brook ? 5 : HEAD, s + d)); return isDeck(G, f(G)); });
    const inR = goes(G => -G.hw[1] + 2.8), inL = goes(G => G.hw[0] - 2.8); if (!inR) for (let k = 0; off(F, k) < -F.hw[1] + 2.8; k++) row[k] = false; if (!inL) for (let k = K; off(F, k) > F.hw[0] - 2.8; k--) row[k] = false;
    cells.push(row.some(Boolean) ? row : null);
  }
  const label = new Map(), key = (r, k) => r * 16 + k; let count = 0; const parts = [];
  for (let r = 0; r <= rowsN; r++) for (let k = 0; k <= K; k++) if (cells[r]?.[k] && !label.has(key(r, k))) {
    const id = count++, stack = [[r, k]], part = Array.from({ length: K + 1 }, () => [1e9, -1e9]); label.set(key(r, k), id);
    while (stack.length) { const [a, b] = stack.pop(); part[b][0] = min(part[b][0], a); part[b][1] = max(part[b][1], a); for (const [c, d] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) if (cells[c]?.[d] && !label.has(key(c, d))) { label.set(key(c, d), id); stack.push([c, d]); } }
    parts.push(part);
  }
  const pt = (s, o) => { const F = frame(s), y = max(top(F, o, lid(F)), F.y - 3); return [round((F.x + F.nx * o) * 100) / 100, round(y * 100) / 100, round((F.z + F.nz * o) * 100) / 100]; };
  // only the points a deck edge bends at (15 cm, a grid step is 25)
  const straight = a => { const P = []; for (let i = 0; i < a.length; i += 3) P.push(a.slice(i, i + 3)); const o = [P[0]]; for (let i = 0; i < P.length - 1;) { let j = P.length - 1; while (j > i + 1 && P.slice(i + 1, j).some((p, k) => { const t = (k + 1) / (j - i); return hypot(...[0, 1, 2].map(c => P[i][c] + (P[j][c] - P[i][c]) * t - p[c])) > .15; })) j--; o.push(P[j]); i = j; } return o.flat(); };
  for (const part of parts) {
    if (part.some(p => p[1] < p[0])) continue; // does not reach from wall to wall
    // a deck that passes well over the coping (or under it) is no way in from the street
    if ([0, K].some(k => { const s = (part[k][0] + part[k][1]) / 2 * D, F = frame(s), q = k ? 0 : 1; return abs(top(F, off(F, k), lid(F)) - max(F.y - 9, land(F, (q ? -1 : 1) * (F.hw[q] + 1)))) > 1.6; })) continue;
    for (const [q, k] of [[1, 0], [0, K]]) open[q].push([part[k][0] * D - .05, part[k][1] * D + .05]);
    for (const e of [0, 1]) { const line = []; for (let k = 0; k <= K; k++) { const s = part[k][e] * D + (e ? -.12 : .12); line.push(...pt(s, off(frame(s), k))); } deck.push([round((part[0][0] + part[0][1]) / 2 * D), ...straight(line)]); }
  }
  // the footbridges (lower-cheonggye-footbridges.mjs) bring their own railings and are no road surface: only the way in is left open
  const cars = open.map(a => a.map(v => [...v])); // the cycle track stops at the bridges of the streets, it passes the footbridges
  const feet = []; for (const b of bridges) {
    const P = span(rows, STEP, b.line), all = []; for (const e of [0, 1]) { const [a, c] = e ? [P.at(-1), P.at(-2)] : [P[0], P[1]], l = hypot(a[0] - c[0], a[1] - c[1]), h = b.w / 2 + .1, at = [1, -1].map(k => beside(rows, STEP, a[0] - (a[1] - c[1]) / l * h * k, a[1] + (a[0] - c[0]) / l * h * k)), s = at.map(q => q.s); open[at[0].o > 0 ? 0 : 1].push([min(...s), max(...s)]); all.push(...s); }
    for (const p of P) all.push(beside(rows, STEP, ...p).s); feet.push([min(...all) - 2, max(...all) + 2].map(v => round(v * 10) / 10));
  }
  const joined = a => { a.sort((m, n) => m[0] - n[0]); const o = []; for (const v of a) { const l = o.at(-1); if (l && v[0] <= l[1] + .6) l[1] = max(l[1], v[1]); else o.push([...v]); } return o.map(v => v.map(x => round(x * 100) / 100)); };
  open[0] = joined(open[0]); open[1] = joined(open[1]);
  // the cycle tracks
  let moved = 0, laid = 0, steep = 0; const track = [surveyed.south, surveyed.north].map((T0, q) => {
    const cut = i => cars[q].some(([a, b]) => i * STEP > a - 1 && i * STEP < b + 1);
    // up to three samples the survey leaves open away from a street are bridged
    const T = T0.map((t, i) => { if (t || cut(i)) return t; let a = i, b = i; while (a > 0 && !T0[a] && !cut(a)) a--; while (b < T0.length - 1 && !T0[b] && !cut(b)) b++; return T0[a] && T0[b] && b - a <= 4 ? [0, 1].map(k => T0[a][k] + (T0[b][k] - T0[a][k]) * (i - a) / (b - a)) : null; });
    const sg = q ? -1 : 1, runs = []; let run = null;
    for (let i = 0; i < T.length; i++) {
      const F = frame(i * STEP), t = T[i], gone = cut(i) || i * STEP > 44 && i * STEP < 78 || !t; let c = null;
      if (!gone) {
        // the survey counts from the mapped line, the channel from its own middle
        const mid = (t[0] + t[1]) / 2 - sg * across[i], half = max(1.25, min(2, t[1] - t[0])) / 2; let a = mid - half, b = mid + half; const kerb = kerbs[q][i] - sg * across[i] - KERB;
        if (b > kerb + .15) { const w = max(WIDTH, b - a); b = kerb; a = b - w; if (mid + half - b > .5) moved++; }
        if (a >= F.hw[q] + WALL - .2) c = [a, b];
      }
      if (!c) { run = null; continue; }
      // highest surface under each edge within half a sample, so the strip never dips below the pavement
      const lift = o => { let y = -1e9; for (const e of [-2.4, -1.2, 0, 1.2, 2.4]) { const G = frame(max(0, i * STEP + e)); y = max(y, land(G, sg * o)); } return round((max(y, land(F, sg * o)) - rows[i][4]) * 100) / 100; };
      // no track across a bank that falls off sideways (the ground there is not a street)
      if (abs(lift(c[0]) - lift(c[1])) > .6) { run = null; steep++; continue; }
      if (!run) runs.push(run = { s: i * STEP, p: [] }); laid++;
      run.p.push(round(c[0] * 100) / 100, round(c[1] * 100) / 100, lift(c[0]), lift(c[1]));
    }
    return runs.filter(r => r.p.length >= 16);
  });
  // beside the plaza, above the head of the stream: [x, y, z] of the edge towards the plaza and the edge towards the cars in turn
  if (brook) return { pave, feet, file: { open, deck } };
  const long = longLine(), lt = longTrack(), ground = (x, z) => max(coll.roadAt(x, z, rows[0][4] + 4), terrainY(x, z) ?? -1e9);
  const plaza = [lt.south, lt.north].map((T, q) => { const out = []; for (let i = 0; i <= BEFORE; i++) { if (!T[i]) continue; const [nx, nz] = normalAt(long, i), sg = q ? -1 : 1; for (const o of T[i]) { let y = -1e9; const x = long[i][0] + nx * sg * o, z = long[i][1] + nz * sg * o; for (const e of [-2.4, -1.2, 0, 1.2, 2.4]) y = max(y, ground(x + e, z)); out.push(...[x, y, z].map(v => round(v * 100) / 100)); } }
    // the last pair is where the track beside the stream begins
    const r = track[q][0]; if (r?.s === 0) { const F = frame(0), sg = q ? -1 : 1; out.splice(-6, 6, ...[0, 1].flatMap(k => [F.x + F.nx * sg * r.p[k], F.y + r.p[2 + k], F.z + F.nz * sg * r.p[k]].map(v => round(v * 100) / 100))); }
    return out; });
  console.log(`[cheonggye-street] ${deck.length / 2} decks, railing open ${open.map(a => a.length).join(' and ')} times, cycle track on ${laid} samples (${laid * STEP} m), ${moved} beside the kerb instead of the surveyed strip, ${steep} left out on a steep bank`);
  // zeros at the end are left off
  const lane = track.map(runs => { const o = []; for (const r of runs) for (let i = 0; i < r.p.length / 4; i++) { const k = r.s / STEP + i; while (o.length < k) o.push(0); o[k] = round(r.p[i * 4 + 1] * 10); } return o; });
  return { pave, lane, feet, file: { v: 1, source: '국토지리정보원 정밀도로지도 (KOGL Type 1) A4, railings estimated', step: STEP, open, deck, track, plaza } };
}
