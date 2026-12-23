// Tiled hip-and-gable roof over toll lanes: kit roof plus tile ridges, eave rafters, timber ceiling.
import { addPaljakRoof, lathe } from '../leveled-kit.mjs';
import { addBox, ribbon, slab } from './common.mjs';

export function tiled({ b, d }, { x0, x1, half, eave, ridge, split = .46, rib = .85, segs = 8, timber = 0x7a5238, ceil = 0x8f6d50, plaster = '#d3cdbf' }) {
  const cx = (x0 + x1) / 2, ex = (x1 - x0) / 2, rx = ex - half * .62, lift = .45, rl = .22;
  addPaljakRoof(b, { cx, cz: 0, eaveX: ex, eaveZ: half, ridgeX: rx, eaveH: eave, ridgeH: ridge, eaveLift: lift, ridgeLift: rl, xSegs: segs, zSegs: 3, gableSplit: split, addGlow: false, gableHex: plaster, tileHexA: '#565c61', tileHexB: '#5b6166' });
  const y = (x, z) => { const k = Math.min(1, Math.abs(x) / ex), r = ridge + rl * Math.min(1, Math.abs(x) / rx) ** 2, e = eave + lift * k * k; return e + (r - e) * (1 - Math.min(1, z / half)) ** 1.44; };
  // Rows of round tiles, following the three flats of each slope.
  const n = Math.round(rx * 2 / rib);
  for (let i = 0; i <= n; i++) { const x = -rx + 2 * rx * i / n; for (const s of [-1, 1]) ribbon(d, [0, 1 / 3, 2 / 3, 1].map(t => { const f = t < split ? 1 : 1 + (t - split) / (1 - split) * (ex / rx - 1); return [cx + x * f, y(x * f, t * half) + .07, s * t * half]; }), .17, 0x43494e, { across: [1, 0, 0] }); }
  // Thick white-capped main ridge.
  addBox(b, cx - rx, cx + rx, ridge - .1, ridge + .5, -.2, .2, 0x4a4f54); addBox(b, cx - rx, cx + rx, ridge + .16, ridge + .24, -.23, .23, 0xc9c5b8, 0, { bottom: true });
  // Ceiling and eave board, set in from the tiles.
  const i = .35, c = eave - .22;
  slab(b, [[x0 + i, -half + i], [x1 - i, -half + i], [x1 - i, half - i], [x0 + i, half - i]], c, ceil, { down: true });
  for (const s of [-1, 1]) {
    b.pushQuad(0, [x0 + i, c - .02, s * (half - i)], [x1 - i, c - .02, s * (half - i)], [x1 - i, c + .3, s * (half - i)], [x0 + i, c + .3, s * (half - i)], timber, [0, 0, s]);
    b.pushQuad(0, [s < 0 ? x0 + i : x1 - i, c - .02, -half + i], [s < 0 ? x0 + i : x1 - i, c - .02, half - i], [s < 0 ? x0 + i : x1 - i, c + .3, half - i], [s < 0 ? x0 + i : x1 - i, c + .3, -half + i], timber, [s, 0, 0]);
    // Rafter ends.
    const m = Math.round((x1 - x0) / .62);
    for (let k = 1; k < m; k++) { const x = x0 + (x1 - x0) * k / m, z = s * (half - .06); d.pushQuad(0, [x - .08, c - .16, z], [x + .08, c - .16, z], [x + .08, c + .02, z], [x - .08, c + .02, z], 0xb58a55, [0, 0, s]); d.pushQuad(0, [x - .08, c - .16, z], [x + .08, c - .16, z], [x + .08, c - .1, z - s * 1.6], [x - .08, c - .1, z - s * 1.6], timber, [0, -1, 0]); }
  }
}

/** Beams between post heads, with a painted or plain frieze and bracket blocks. */
export function frieze({ b, d }, x0, x1, z, y0, y1, { low = 0x7b3a2d, mid = 0x55796a, top = 0x7a5238, step = 1.55, block = 0x9b5a45 } = {}) {
  const h = y1 - y0;
  addBox(b, x0, x1, y0, y0 + h * .4, z - .16, z + .16, low, 0, { bottom: true });
  addBox(b, x0, x1, y0 + h * .4, y0 + h * .56, z - .22, z + .22, mid, 0, { bottom: true });
  addBox(b, x0, x1, y0 + h * .56, y1, z - .1, z + .1, top, 0, { top: false });
  const n = Math.round((x1 - x0) / step);
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; addBox(i % 2 ? d : b, x - .13, x + .13, y0 + h * .56, y1, z - .32, z + .32, i % 2 ? block : mid, 0, { top: false }); }
}

export const post = (b, x, z, y0, y1, r, hex) => { lathe(b, x, z, [[r * 1.08, y0], [r, y0 + (y1 - y0) * .5], [r * .9, y1]], hex, { sides: 8 }); lathe(b, x, z, [[r * 1.9, y0 - 1.2], [r * 1.7, y0 + .22], [0, y0 + .22]], 0xaaa79d, { sides: 8 }); };
