// Timber frame over an open floor, seen from below: wing brackets on the columns, blocks between them, roof beams, rafters.
import { rafterCeiling, truss, underside } from '../halls2-south/parts-truss.mjs';
import { tongue } from '../halls-south/parts-brackets.mjs';
import { C, quad } from './parts-site.mjs';

/** Wing brackets (ikgong) of n tiers on every column of the given sides of a hall() of halls-south. y: foot of the head block. */
export function wings(h, y, { sides = 'sewn', n = 2, c = C.green, tip = C.ochre, block = c, L = 0.5, th = 0.2, droop = -0.1, corners = true } = {}) {
  for (const s of sides) {
    const { f, d, P } = h.S[s];
    P.forEach((x, i) => {
      if (!corners && (!i || i === P.length - 1)) return;
      f.box(x - 0.19, x + 0.19, y, y + 0.16, d - 0.02, d + 0.2, block, { skip: 'nt', low: 0.6 });
      for (let t = 0; t < n; t++) {
        const Y = y + 0.1 + th * (t + 0.5), R = L + 0.16 * t;
        tongue(f, x, Y, d, R, t === n - 1 && n > 1 ? droop : 0.12, { w: 0.12, h: th, c, n: 3 });
        quad(f, x - 0.045, x + 0.045, Y + 0.02, Y + 0.09, d + R + 0.004, tip);
      }
      f.box(x - 0.42, x + 0.42, y + 0.16, y + 0.3, d - 0.02, d + 0.1, c, { skip: 'nt', low: 0.65 });
    });
  }
}

/** Carved blocks (hwaban) or plain bearing blocks between the columns, `per` a bay. */
export function blocks(h, y, H, { sides = 'sewn', per = 1, c = C.green, w = 0.5, kind = 'flower' } = {}) {
  for (const s of sides) {
    const { f, d, P } = h.S[s];
    P.slice(1).forEach((x, i) => { for (let j = 1; j <= per; j++) {
      const u = P[i] + (x - P[i]) * j / (per + 1), W = w / 2;
      if (kind === 'flower') f.poly([[u - W * 0.45, y, d + 0.05], [u + W * 0.45, y, d + 0.05], [u + W, y + H * 0.45, d + 0.05], [u + W * 0.7, y + H * 0.75, d + 0.05], [u + W * 0.3, y + H, d + 0.05], [u - W * 0.3, y + H, d + 0.05], [u - W * 0.7, y + H * 0.75, d + 0.05], [u - W, y + H * 0.45, d + 0.05]], f.v(c, 0.06));
      else f.box(u - 0.09, u + 0.09, y, y + H, d - 0.02, d + 0.09, c, { skip: 'nt', low: 0.6 });
    } });
  }
}

/** Rafters and plaster under a hip and gable roof over the walls h.X by h.Z; the hipped ends slope down to the end walls. span: only the stretch between two x. */
export function ceiling(k, h, { rise, split = 0.42, wood = '#5d4735', plaster = '#ddd6c6', gable = C.board, pitch = 0.45, from = -1, to = 1, hipped = true, span = null } = {}) {
  const top = underside({ eave: h.eave, rise, EZ: h.EZ }, 0.34), gx = Math.min(h.X, hipped ? h.EX - split * h.EZ - 0.55 : h.X), zi = Math.min(h.Z, h.EZ * (1 - split)), dark = k.v(plaster, 0.02).map(v => v * 0.6);
  if (span) { rafterCeiling(k, { x0: span[0], x1: span[1], Z: h.Z, top, plaster, wood, pitch }); return top; }
  rafterCeiling(k, { x0: from < 0 ? -gx : from * gx, x1: to * gx, Z: h.Z, top, plaster, wood, pitch });
  for (const { f, d, half } of Object.values(h.S)) for (const q of [1, -1]) { const P = [[-half, h.plate + 0.2, d], [half, h.plate + 0.2, d], [half, top(h.Z) + 0.04, d], [-half, top(h.Z) + 0.04, d]]; f.poly(q > 0 ? P : P.reverse(), dark); } // shuts the gap over the wall plate
  if (gx < h.X - 0.05) for (const s of [from < 0 && -1, to > 0 && 1].filter(Boolean)) {
    const f = k.at(0, 0, s * Math.PI / 2), yo = top(h.Z), yi = top(zi), n = Math.round(2 * h.Z / pitch), at = (t, u, dy) => { const w = h.Z + (zi - h.Z) * u; return [t * w, yo + (yi - yo) * u - dy, h.X + (gx - h.X) * u]; };
    f.poly([at(-1, 1, 0), at(1, 1, 0), at(1, 0, 0), at(-1, 0, 0)], dark);
    for (let i = 0; i < n; i++) { const a = -1 + 2 * (i + 0.35) / n, b = -1 + 2 * (i + 0.65) / n; f.poly([at(a, 1, 0.1), at(b, 1, 0.1), at(b, 0, 0.1), at(a, 0, 0.1)], f.v(wood, 0.1)); }
    for (const q of [1, -1]) f.poly([[q * h.Z, yo, h.X], [q * h.Z, yo, gx], [q * zi, yi, gx]], dark);
    f.poly([[zi, yi, gx], [-zi, yi, gx], [0, top(0), gx]], f.v(gable, 0.05).map(v => v * 0.6));
  }
  return top;
}

/** Cross frames of the roof at the given x: main beam, collar beam, struts, lotus board. */
export const frames = (k, h, xs, top, o) => xs.forEach(x => truss(k, x, { Z: h.Z, H: h.top - 0.12, top, ...o }));
