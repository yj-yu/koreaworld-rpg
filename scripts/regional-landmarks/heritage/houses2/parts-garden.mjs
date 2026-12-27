// What stands in the yards: flower beds edged with roof tiles, storage jars, flat benches of boards, a tall tree.
import { bush } from '../houses/parts-yard.mjs';

/** Glazed storage jar. */
export function jar(k, x, z, y, r, hex = '#5a3f30') {
  k.cyl(x, z, y - 0.05, y + r * 0.9, r * 0.62, r, 6, hex, { low: 0.6 }); k.cyl(x, z, y + r * 0.9, y + r * 1.8, r, r * 0.62, 6, hex, { cap: true });
}
/** Round flower bed, its rim of curved tiles set like scales in rows. */
export function tileBed(k, x, z, r, { rows = 2, h = 0.36, n = 15, plants = 5, y = 0, hex = '#6d7070' } = {}) {
  k.poly(Array.from({ length: n }, (_, i) => [x + r * 0.96 * Math.sin(i / n * 2 * Math.PI), y + h - 0.05, z + r * 0.96 * Math.cos(i / n * 2 * Math.PI)]), '#7b6a4c');
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const m = (i + (j % 2) / 2) / n * 2 * Math.PI, d = Math.PI / n * 0.98, R = r - j * 0.02, a = y + h * j / rows - (j ? 0 : 0.2), b = y + h * (j + 1) / rows, P = (t, v) => [x + R * Math.sin(m + t * d), v, z + R * Math.cos(m + t * d)];
    k.poly([P(-1, a), P(1, a), P(1, b - 0.07), P(0.45, b), P(-0.45, b), P(-1, b - 0.07)], k.v(hex, 0.25));
  }
  for (let i = 0; i < plants; i++) { const t = i * 2.4, q = r * 0.62 * Math.sqrt(i / plants); bush(k, x + q * Math.cos(t), z + q * Math.sin(t), y + h - 0.12, 0.34 + 0.14 * (i % 2), { seed: 5 + i, sub: 0, ...(i === 1 && { shadeHex: '#7d3a2c', midHex: '#a3503c', sunHex: '#bd7050' }) }); }
}
/** Flat bench of boards on short legs. */
export function bench(k, x, z, w, d, { y = 0, h = 0.4, hex = '#9a6a48' } = {}) {
  const n = Math.round(d / 0.45); for (let i = 0; i < n; i++) k.box(x - w / 2, x + w / 2, y + h - 0.05, y + h, z - d / 2 + d * i / n, z - d / 2 + d * (i + 1) / n - 0.03, hex, { skip: 'b' + (i ? 'n' : '') + (i < n - 1 ? 's' : ''), amt: 0.12 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(x + a * (w / 2 - 0.12) - 0.05, x + a * (w / 2 - 0.12) + 0.05, y - 0.1, y + h - 0.05, z + b * (d / 2 - 0.1) - 0.05, z + b * (d / 2 - 0.1) + 0.05, hex, { skip: 'tb', low: 0.6 });
}
/** Tall tree as a trunk with one large crown and three smaller ones, light enough for a row of them. */
export function tree(k, x, z, h, r, { y = 0, seed = 1, bark = '#6b5a48' } = {}) {
  k.cyl(x, z, y - 0.6, y + h * 0.55, r * 0.13, r * 0.08, 6, bark, { low: 0.7 }); bush(k, x, z, y + h * 0.52, r * 0.85, { h: h * 0.24, sub: 1, seed });
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + seed; k.beam([x, y + h * 0.36, z], [x + r * 0.5 * Math.cos(a), y + h * 0.56, z + r * 0.5 * Math.sin(a)], r * 0.07, r * 0.07, bark, { ends: '' }); bush(k, x + r * 0.62 * Math.cos(a), z + r * 0.62 * Math.sin(a), y + h * (0.42 + 0.06 * i), r * 0.55, { h: h * 0.15, sub: 0, seed: seed + i }); }
}
