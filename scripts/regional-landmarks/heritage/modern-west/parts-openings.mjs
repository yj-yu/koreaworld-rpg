// Windows and doors of the modern-west group. An opening is { u, y, w, h, kind } with u its centre and y its lower edge.
//   'sash'  square-headed timber window: cols and rows of panes, meet = height of the meeting rail
//   'arch'  round-headed window or door (archOpening of brick-heritage-kit)
//   'door'  leaves of boards or panels, glass = share of the height that is glazed
import { GLOW, bar, panel, shade } from '../../../lib/honam-kit.mjs';
import { archHole, archOpening } from '../../../lib/brick-heritage-kit.mjs';

const GLASS = 1, DAY = 0x46545c, LAMP = 0xc9b98f;
export const holeOf = o => archHole(o.u, o.y, o.w, o.h);
const litOr = (b, share) => (b.rng() < share ? [LAMP, GLOW] : [DAY, GLASS]);

function reveal(b, f, u0, u1, y0, y1, d, depth, hex) {
  const q = (...P) => b.pushQuad(0, ...P.map(p => f(...p)), hex), e = d - depth;
  q([u0, y0, d], [u0, y0, e], [u0, y1, e], [u0, y1, d]);
  q([u1, y0, e], [u1, y0, d], [u1, y1, d], [u1, y1, e]);
  q([u0, y1, e], [u1, y1, e], [u1, y1, d], [u0, y1, d]);
  q([u0, y0, d], [u1, y0, d], [u1, y0, e], [u0, y0, e]);
}

function sash(b, f, { u0, u1, y0, y1, e, cols, rows, meet, frame, lit, t = .05 }) {
  const [hex, bucket] = litOr(b, lit), v = (a, w = t / 2) => panel(b, f, a - w, a + w, y0, y1, e + .03, frame), h = (y, w = t / 2) => panel(b, f, u0, u1, y - w, y + w, e + .035, frame);
  panel(b, f, u0, u1, y0, y1, e, hex, bucket);
  for (let i = 0; i <= cols; i++) v(u0 + (u1 - u0) * i / cols, i % cols ? t / 2 : t);
  for (let i = 0; i <= rows; i++) h(y0 + (y1 - y0) * i / rows, i % rows ? t / 2 : t);
  if (meet) bar(b, f, u0, u1, y0 + (y1 - y0) * meet - .04, y0 + (y1 - y0) * meet + .04, e, e + .08, frame);
}

function door(b, f, { u0, u1, y0, y1, e, leaves, glass, hex, lit }) {
  const w = (u1 - u0) / leaves, split = y1 - (y1 - y0) * glass;
  for (let i = 0; i < leaves; i++) {
    const a = u0 + i * w + .015, c = a + w - .03, m = (a + c) / 2;
    panel(b, f, a, c, y0, y1, e, hex);
    if (glass) {
      panel(b, f, a + .1, c - .1, split, y1 - .12, e + .012, ...litOr(b, lit));
      panel(b, f, m - .02, m + .02, split, y1 - .12, e + .03, hex); panel(b, f, a + .1, c - .1, (split + y1) / 2 - .08, (split + y1) / 2 - .04, e + .03, hex);
    }
    bar(b, f, a + .1, c - .1, y0 + .12, split - .1, e, e + .03, shade(hex, 1.18));
    bar(b, f, i % 2 ? a + .04 : c - .08, i % 2 ? a + .08 : c - .04, y0 + 1, y0 + 1.25, e, e + .07, 0xb9a568);
  }
}

export function drawOpening(b, f, o) {
  const { u, y, w, h, kind = 'sash', d = 0, depth = .2, wallHex, frame = 0x5d6b70, lit = .25, cols = 2, rows = 3, meet = 0, lintel, sill, trim, grille } = o;
  if (kind === 'arch') {
    archOpening(b, f, u, y, w, h, { d, depth, wall: wallHex, lit: false, pane: DAY, seg: 6, vert: cols - 1, horiz: rows, sash: frame, band: .16, proud: .04, key: false, blockwork: false, lite: true, trim: trim ?? shade(wallHex, .95), ...o.arch });
    return;
  }
  const s = { u0: u - w / 2, u1: u + w / 2, y0: y, y1: y + h, e: d - depth, lit };
  reveal(b, f, s.u0, s.u1, y, y + h, d, depth, shade(wallHex, .72));
  if (kind === 'door') door(b, f, { ...s, leaves: o.leaves ?? 2, glass: o.glass ?? 0, hex: o.hex ?? 0x6b4a36 });
  else sash(b, f, { ...s, cols, rows, meet, frame });
  if (lintel) bar(b, f, s.u0 - (lintel.lap ?? .1), s.u1 + (lintel.lap ?? .1), y + h, y + h + lintel.h, d, d + (lintel.out ?? .05), lintel.hex);
  if (sill) bar(b, f, s.u0 - (sill.lap ?? .1), s.u1 + (sill.lap ?? .1), y - sill.h, y, d, d + (sill.out ?? .1), sill.hex);
  if (grille) for (let i = 1; i < grille; i++) panel(b, f, s.u0 + w * i / grille - .012, s.u0 + w * i / grille + .012, y, y + h, d - .04, 0x2e3233);
}

// Equal openings at the centres U.
export const row = (U, o) => U.map(u => ({ u, ...o }));
// Two narrow sashes with a pier of width gap between them.
export const pair = (u, w, gap, o) => [-1, 1].map(s => ({ u: u + s * (w + gap) / 2, w, ...o }));
