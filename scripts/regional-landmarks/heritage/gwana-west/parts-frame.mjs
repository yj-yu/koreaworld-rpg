// A range of an office: the post and beam frame of ../halls-south under a roof of ../houses whose ends are chosen one by one,
// with round eave tiles, and the roof timbers that stay visible over an open hall.
import { hall } from '../halls-south/parts-hall.mjs';
import { range } from '../houses/parts-range.mjs';
import { eaveTiles } from '../halls2-south/parts-roof.mjs';
import { purlins, rafterCeiling, truss, underside } from '../halls2-south/parts-truss.mjs';
import { C, floor, keep } from './parts-site.mjs';

// The two slopes have different tile courses and meet on the middle line of a hipped end: take widths that put a joint there.
function evenCourse(L, EZ, c) { for (;; c += 0.01) { const pitch = L / Math.max(1, Math.round(L / c)); if (Math.max(4, Math.round(2 * EZ / pitch)) % 2 === 0) return c; } }

/**
 * frame: options of hall(). roof: { ends, out: overhang at both ends, over, rise, lift, split, up, tiles, ... } of range().
 * An end 'joint' stops `out` before or behind the last column and has to lie inside a neighbouring roof. up raises the eaves, tiles names the sides with round tile ends, course is the width of a tile row.
 * The slope on the side of rear (-1 or 1) is drawn coarser, in rows of rearCourse. Returns the levels of hall() with those of the roof, L and mid give half its length and its middle,
 * inner the stretch that lies clear of the gables.
 */
export function rangeHall(k, frame, { ends = ['hip', 'hip'], out = null, over = 1.6, up = 0, lift = 0.4, split = 0.44, tiles = 's', tileHex = '#8b8d8a', course = 0.42, rear = -1, rearCourse = 0.7, clip = () => true, ...o }) {
  const h = hall(k, { ...frame, over, roofing: null }), [p, q] = out ?? [over, over], a = -h.X - p, b = h.X + q, eave = h.eave + up, L = (b - a) / 2, even = c => evenCourse(L, h.Z + over, c);
  const r = range(k, { a, b, ends, Z: h.Z, over, plate: h.plate, eave, lift, split, rows: 3, lod: 1, rafters: 0.6, course: even(course), plain: { side: rear, course: even(rearCourse), rafters: 1 }, end: Math.max(0.3, Math.min(p, q)), clip, ...o });
  const mid = (a + b) / 2, f = k.at(mid, 0);
  ends.forEach((kind, i) => {
    const s = i ? 1 : -1, z = r.EZ * (1 - split);
    if (kind === 'hip') floor(f, Math.min(s * (L - split * r.EZ), s * (L - split * r.EZ - 0.5)), Math.max(s * (L - split * r.EZ), s * (L - split * r.EZ - 0.5)), -z, z, r.at(z) - 0.03, C.tile); // foot of the recessed gable
    const on = [...tiles].filter(c => 'sn'.includes(c) || (kind === 'hip' && c === (i ? 'e' : 'w'))).join('');
    keep(f, (x, y, z) => x * s >= 0 && clip(x + mid, y, z), () => eaveTiles(f, { EX: L, EZ: r.EZ, eave, lift: kind === 'joint' ? 0 : lift, split: kind === 'hip' ? split : 0 }, { sides: on, hex: tileHex, pitch: course }));
  });
  const inner = ends.map((kind, i) => (i ? 1 : -1) * ((kind === 'hip' ? -split * r.EZ : 0) - 0.6) + (i ? b : a));
  return { ...h, ...r, L, mid, inner };
}

/** Rafters, purlins and carved cross frames over an open hall from x0 to x1 (up to the gables); frames: x of the cross frames. */
export function openRoof(k, h, { x0 = h.inner[0], x1 = h.inner[1], frames = [], wood, carved, plaster, beam, sides, pitch = 0.45 }) {
  const top = underside({ eave: h.eave, rise: h.rise, EZ: h.EZ }, 0.34);
  rafterCeiling(k, { x0, x1, Z: h.Z, top, plaster, wood, pitch }); purlins(k, { x0, x1, Z: h.Z - 0.15, top, wood, size: 0.22 });
  for (const x of frames) truss(k, x, { Z: h.Z - 0.2, H: h.top - 0.25, top, wood, carved, beam, sides });
}
