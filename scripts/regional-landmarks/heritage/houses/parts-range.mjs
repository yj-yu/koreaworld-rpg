// Roofs of houses made of several ranges: each end of a range is hipped, gabled or runs into the roof of the next range.
import { roof } from '../../gangwon/wonju-hanok.mjs';
import { keep } from './parts-site.mjs';
import { hipBed, ridgeBed } from '../halls-south/parts-hall.mjs';

/** Height of the tiles of a roof at distance z from its ridge line. */
export const slopeAt = ({ eave, rise, EZ }) => z => { const s = Math.max(0, 1 - Math.abs(z) / EZ); return eave + rise * (0.62 * s + 0.38 * s * s); };

/**
 * Tiled roof along local x from a to b (eave to eave). ends: 'hip', 'gable' or 'joint' at a and at b.
 * Z is the half depth of the walls, over the eaves beyond them, clip(x, y, z) keeps a triangle whose centre passes.
 * plain: { side: 1 or -1, course, rafters } draws the slope on that side of the ridge coarser, for sides that nobody walks along.
 */
export function range(k, { a, b, ends = ['hip', 'hip'], Z, over = 1.3, end = over, plate, rise, eave = plate + 0.4 - over * 0.12, split = 0.42, lift = 0.35, course = 0.42, clip = () => true, plain = null, ...o }) {
  const mid = (a + b) / 2, L = (b - a) / 2, f = k.at(mid, 0), EZ = Z + over;
  ends.forEach((kind, i) => {
    const s = i ? 1 : -1, joint = kind === 'joint', up = joint ? 0 : lift, half = i ? { from: 0 } : { to: 0 };
    const pitch = c => L / Math.max(1, Math.round(L / c)), t = { EX: L, EZ, eave, rise, split, lift: up, plate, wallX: joint ? L : L - end, wallZ: Z, pitch: pitch(course), ...o };
    const coarse = plain && { ...t, pitch: pitch(plain.course ?? 0.95), rafters: plain.rafters ?? 0 }, rear = z => !!plain && z * plain.side > 0, inside = x => !joint || x * s < L - 0.45; // the verge of a joint lies inside the next roof
    let GX = L;
    for (const v of coarse ? [t, coarse] : [t]) keep(f, (x, y, z) => x * s >= 0 && inside(x) && rear(z) === (v === coarse) && clip(x + mid, y, z), () => { ({ GX } = roof(f, { ...v, kind: kind === 'hip' ? 'paljak' : 'matbae', buried: joint })); });
    keep(f, (x, y, z) => inside(x) && clip(x + mid, y, z), () => { ridgeBed(f, GX, eave + rise, up, half); if (kind === 'hip') hipBed(f, t, [s]); });
  });
  return { eave, rise, EZ, plate, at: slopeAt({ eave, rise, EZ }), ridge: eave + rise };
}

/** Timbers in a gable that faces +z of frame f: king post, collar and the ends of the purlins under the verge. */
export function gableTimbers(f, { Z, plate, ridge, out = 0.7, hex, size = 0.2, collar = 0.45 }) {
  f.box(-size / 2, size / 2, plate, ridge - 0.35, 0, 0.09, hex, { skip: 'nbt' });
  f.beam([-Z * 0.62, plate + (ridge - plate) * collar, 0.04], [Z * 0.62, plate + (ridge - plate) * collar, 0.04], 0.12, 0.2, hex, { ends: '' });
  for (const x of [-Z, 0, Z]) { const y = x ? plate + 0.08 : ridge - 0.32; f.beam([x, y, 0], [x, y, out], size, size, hex); }
}
