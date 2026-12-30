// Two-storey gate pavilions: columns or board doors below, a boarded floor above that is open behind a railing or shut with windows.
import { rangeHall } from '../gwana-west/parts-frame.mjs';
import { headRow } from '../gwana-west/parts-heads.mjs';
import { gateLeaves, taegeuk } from '../gwana-east/parts-gate.mjs';
import { column } from '../halls-south/parts-hall.mjs';
import { deck } from '../houses/parts-floor.mjs';
import { beamEnds, gabled } from '../academies/parts-hall.mjs';
import { ceiling } from '../pavilions/parts-frame.mjs';
import { gyeja } from '../pavilions/parts-railing.mjs';
import { LIGHT, posts, quad, slab } from './parts-site.mjs';

/**
 * y: level of the stones under the columns (drawn for the front row), F: level of the upper floor, H: height of its columns. ledge: how far the floor stands out. fill: fillings { s, e, n, w } of the upper storey.
 * doors: one entry a bay, { disc, open } for board leaves, 'wall' for boards or null for a free passage, doorZ: their plane. shut: letters of the lower sides that carry boards. rail: sides with a railing of curved posts, bars: sides with two plain rails.
 */
export function pavilion(k, { bx, bz, y = 0.2, F, H, B = 0.3, r = 0.19, pal, end = 'hip', out = 1, over = 1.5, rise = 2.6, split = 0.42, fill = {}, ledge = 0.4, doors = [], doorZ = 0, shut = '', rail = 'sewn', bars = '', railing = {}, heads = null, open = true, foot = 0.2, tiles = 's', lowCol = pal.col, colN = 7, stone = '#a69d8d', stones = null, ...roof }) {
  const o = { over, rise, tiles, ...LIGHT, ...roof }, frame = { bx, bz, y: F, H, B, r, col: pal.col, beam: pal.beam, plateCol: pal.plate ?? pal.beam, zone: pal.zone, stone: null, foot: 0.02, colN, fill };
  const h = end === 'hip' ? rangeHall(k, frame, { split, gable: pal.boards, ...o }) : gabled(k, frame, { out, boards: pal.boards, drop: () => 0.3, ...o });
  if (open) ceiling(k, h, { rise, split, wood: pal.beam, plaster: pal.ceiling ?? '#d9d4c2', gable: pal.boards, pitch: 0.95, hipped: end === 'hip' });
  if (heads) headRow(k, h, { fine: false, ...heads }); else beamEnds(h, { sides: 'sn', hex: pal.beam });
  const xs = h.S.s.P, zs = h.S.w.P, L = [h.X + ledge, h.Z + ledge], coll = [slab([-L[0], L[0]], [-L[1], L[1]], F, 0.4)];
  deck(k, [-L[0], L[0]], [-L[1], L[1]], F, { hex: pal.floor ?? '#8a7056', along: 'z', gap: 1.1, t: 0.2 });
  for (const x of xs) {
    for (const z of zs) { if (stones && z === zs.at(-1)) stones(x, z); else { const seen = z === zs.at(-1); column(k, x, z, y, F - 0.15 - y, { r: r * 1.12, c: lowCol, foot: seen ? foot : 0.01, stone: seen ? stone : null, n: colN }); } }
    k.beam([x, F - 0.34, -h.Z - 0.3], [x, F - 0.34, h.Z + 0.3], 0.2, 0.28, pal.beam, { ends: 'both' }); if (open) k.beam([x, h.top + 0.02, -h.Z], [x, h.top + 0.02, h.Z], 0.24, 0.32, pal.beam, { ends: '' });
  }
  for (const s of [1, -1]) k.beam([-h.X - 0.25, F - 0.3, s * h.Z], [h.X + 0.25, F - 0.3, s * h.Z], 0.2, 0.3, pal.beam, { ends: 'both' });
  coll.push(...posts(xs.flatMap(x => zs.map(z => [x, z])), F - 0.4, r * 1.2));
  xs.slice(1).forEach((b, i) => {
    const d = doors[i], a = xs[i]; if (!d) return;
    const f = k.at(0, doorZ), p = a + r, q = b - r, hi = F - 0.45, back = f.at(0, -0.06, Math.PI);
    if (d === 'wall') { boardsOn(f, p, q, y, hi, pal.door); boardsOn(back, -q, -p, y, hi, pal.door); coll.push([a, b, doorZ - 0.1, doorZ + 0.1, F]); return; }
    if (d.open) { for (const s of [1, -1]) f.at(s > 0 ? q : p, 0, s * 1.35).box(s > 0 ? (p - q) / 2 : 0, s > 0 ? 0 : (q - p) / 2, y + 0.06, hi, -0.035, 0.035, pal.door, { skip: '' }); return; }
    gateLeaves(f, p, q, y, hi, { hex: pal.door, wood: pal.col, boards: 4 }); if (d.disc) taegeuk(f, (p + q) / 2, (y + hi) / 2, 0.012, d.disc, { n: 7 }); gateLeaves(back, -q, -p, y, hi, { hex: pal.door, wood: pal.col, boards: 3 });
    coll.push([a, b, doorZ - 0.1, doorZ + 0.1, F]);
  });
  for (const c of shut) { const S = h.S[c], f = S.f.at(0, S.d); boardsOn(f, -S.half, S.half, y, F - 0.45, pal.low ?? pal.door); boardsOn(f.at(0, -0.06, Math.PI), -S.half, S.half, y, F - 0.45, pal.low ?? pal.door); const e = c === 'e' ? 1 : -1; coll.push('ew'.includes(c) ? [e * h.X - 0.1, e * h.X + 0.1, -h.Z, h.Z, F] : [-h.X, h.X, (c === 's' ? 1 : -1) * h.Z - 0.1, (c === 's' ? 1 : -1) * h.Z + 0.1, F]); }
  const [X, Z] = L.map(v => v - 0.06), side = { s: [[-X, Z], [X, Z]], e: [[X, Z], [X, -Z]], n: [[X, -Z], [-X, -Z]], w: [[-X, -Z], [-X, Z]] };
  for (const c of rail) gyeja(k, side[c], F, { gap: 2.4, c: pal.rail ?? pal.col, h: 0.44, ...railing });
  for (const c of bars) { const [[a, b], [p, q]] = side[c]; for (const v of [0.24, 0.48]) k.beam([a, F + v, b], [p, F + v, q], 0.08, 0.08, pal.rail ?? pal.col, { ends: '' }); }
  for (const [c, specs] of Object.entries(fill)) if (specs?.some(Boolean)) { const S = h.S[c], e = 'es'.includes(c) ? 1 : -1; coll.push('ew'.includes(c) ? [e * h.X - 0.1, e * h.X + 0.1, -h.Z, h.Z, h.top, null, F - 0.3] : [-S.half, S.half, e * h.Z - 0.1, e * h.Z + 0.1, h.top, null, F - 0.3]); }
  return { ...h, coll };
}

/** Upright boards between two heights. */
function boardsOn(f, a, b, y0, y1, hex) { const n = Math.max(2, Math.round((b - a) / 0.55)); for (let i = 0; i < n; i++) quad(f, a + (b - a) * i / n, a + (b - a) * (i + 1) / n, y0, y1, 0, f.v(hex, 0.1)); }
