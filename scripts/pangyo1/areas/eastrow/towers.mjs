// Wemade, Dasan, Hancom and DTC: four towers of 10 and 11 storeys, 48 m, each a bar with a wing on its east part.
// Mapped outlines, heights and storeys (OpenStreetMap, ODbL). After a photograph on Wikimedia Commons (looked at, not copied): dark glass behind slim white
// uprights, a lighter banded glass front to the west, round columns under the west end, a broad pergola over the roof.
// The photograph shows the south and west sides of Hancom and DTC and the west fronts of the other two. The rest, storey heights and levels are estimated.
import { offset, groundSpan, fin, GLASS, GLOW } from '../../site.mjs';
import { shopfront, columns, planter } from '../../../lib/district/facades.mjs';
import { roof } from '../../../lib/district/offices.mjs';

const X0 = 11821.8, X1 = 11872.4, XM = 11845, WHITE = 0xe3e7e8;
const box = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** z0..z1 is the long bar, w the far end of the wing north or south of it. */
function tower({ z0, z1, w, floors, glass, front, bay = 1.45 }) {
  const south = w > z1, a0 = Math.min(z0, w), a1 = Math.max(z1, w), BAR = box(X0, X1, z0, z1), WING = south ? box(XM, X1, z1, w) : box(XM, X1, w, z0);
  const ring = south ? [[X0, z0], [X1, z0], [X1, w], [XM, w], [XM, z1], [X0, z1]] : [[X0, z0], [XM, z0], [XM, w], [X1, w], [X1, z1], [X0, z1]];
  const lot = box(X0 - 2.5, X1 + 2.5, a0 - 2.5, a1 + 2.5);
  return { lot, build(a) {
    const [lo, base] = groundSpan(ring), y0 = base + 6.2, H = (48 - 6.2 - 1.6) / (floors - 1), F = floors - 1, top = y0 + F * H, Y = a.up(y0), T = a.up(top);
    a.walls(ring, (e, i) => {
      const n = Math.max(2, Math.round(e.len / bay)), k = e.len / n, light = i === 5; // edge 5 of both plans faces west
      e.quad(a.b, 0, e.len, Y, T, 0, light ? front : glass, GLASS);
      for (let f = 0; f < F; f++) {
        const y = Y + f * H;
        if (light) { fin(a.b, e, 0, e.len, y, y + .9, 0, .08, 0x7f979d); e.quad(a.b, 0, e.len, y + H * .62, y + H * .62 + .12, .05, 0xa9b9bc); } else e.quad(a.b, 0, e.len, y, y + .55, .03, 0x2a3942);
        for (let c = 0; c < n; c++) if (a.rnd() < .09) { const m = Math.min(n - c, 1 + Math.floor(a.rnd() * 4)); e.quad(a.b, c * k + .06, (c + m) * k - .06, y + 1, y + H - .3, .02, 0x566a73, GLOW); c += m; }
      }
      for (let c = 0; c <= n; c++) { const s = Math.min(e.len - .06, Math.max(.06, c * k)); if (light) e.quad(a.b, s - .04, s + .04, Y, T, .1, 0xb4c1c4); else fin(a.b, e, s - .06, s + .06, Y, T, 0, .38, WHITE); }
      fin(a.b, e, 0, e.len, T - .3, T + 1.2, 0, .4, 0xc5cccd); fin(a.b, e, 0, e.len, Y - .5, Y, -.2, .1, 0xc5cccd);
    });
    a.slab(ring, y0, 0xc7cbca, { down: true }); a.slab(ring, top, 0x9b9a94);
    // Glass lobby set back from the columns, farthest at the west end.
    const inner = box(X0 + 9, X1 - 1.5, z0 + 2.4, z1 - 2.4), wing = south ? box(XM + 2, X1 - 1.5, z1 - 2.4, w - 2.4) : box(XM + 2, X1 - 1.5, w + 2.4, z0 + 2.4);
    a.walls(inner, (e, i) => shopfront(a, e, { low: lo - 2, top: y0, bay: 2.9, lit: .5 })); a.walls(wing, (e, i) => { if (i !== (south ? 0 : 2)) shopfront(a, e, { low: lo - 2, top: y0, bay: 2.9, lit: .5 }); });
    const P = []; for (const z of [z0 + 1.2, (z0 + z1) / 2, z1 - 1.2]) P.push([X0 + 1.3, z]); for (let x = X0 + 9.5; x < X1; x += 8.1) for (const z of south ? [z0 + 1.2, x > XM ? w - 1.2 : z1 - 1.2] : [x > XM ? w + 1.2 : z0 + 1.2, z1 - 1.2]) P.push([Math.min(X1 - 1.2, x), z]);
    columns(a, P, lo - 2, y0, .5, 0xd2d4d1);
    // Machines and the pergola of long bars above them.
    const core = box(XM - 8, X1 - 8, z0 + 5.5, z1 - 4.5); roof(a, offset(box(XM - 9, X1 - 7, z0 + 4.5, z1 - 3.5), 0), top + .02, { h: .3, core, coreH: 3, coreHex: 0x8c9294 });
    const p = a.up(top + 4.1); for (let i = 0; i < 6; i++) { const z = z0 + 2 + (z1 - z0 - 4) * i / 5, b = box(X0 + 4, X1 - 3, z - .22, z + .22); a.cap(b, top + 3.8, top + 4.1); a.slab(b, top + 4.1, 0xb9bfc0); a.slab(b, top + 3.8, 0x8f9698, { down: true }); a.walls(b, e => e.quad(a.b, 0, e.len, p - .3, p, 0, 0xb9bfc0)); }
    for (const x of [X0 + 5, X0 + 19, X0 + 33, X1 - 4]) { const b = box(x - .2, x + .2, z0 + 2, z1 - 2); a.cap(b, top + 3.8, top + 4.12); a.slab(b, top + 4.12, 0xb9bfc0); for (const z of [z0 + 2.4, z1 - 2.4]) a.walls(box(x - .15, x + .15, z - .15, z + .15), e => e.quad(a.b, 0, e.len, T, p - .3, 0, 0xb9bfc0)); }
    // The yard in the corner of the L.
    const y = south ? (z1 + w) / 2 + 1 : (z0 + w) / 2 - 1, g = Math.max(a.ground(X0 + 3, y), a.ground(XM - 4, y)); planter(a, [X0 + 3, y], [XM - 5, y], g + .02, { w: 2.6, h: .6 });
    a.mass(box(X0 + 8.5, X1, z0, z1), lo - 2, top + 1.2, 0x5f7681, { box: false, roof: top });
    a.mass(BAR, y0, top + 1.2, 0x5f7681, { box: false, open: true, roof: top });
    a.mass(WING, lo - 2, top + 1.2, 0x5f7681, { roof: top });
    for (const [x, z] of P.slice(0, 3)) a.mass(box(x - .5, x + .5, z - .5, z + .5), lo - 2, y0, 0xd2d4d1, { box: false });
    a.far.push(['b', +((X0 + X1) / 2 - a.X).toFixed(2), +a.up(y0).toFixed(2), +((z0 + z1) / 2 - a.Z).toFixed(2), +(X1 - X0).toFixed(2), +(top + 1.2 - y0).toFixed(2), +(z1 - z0).toFixed(2), 0, 0x5f7681]); a.finish.push(2);
    return { h: top + 4.1 - base };
  } };
}
export const wemade = tower({ z0: 18302.3, z1: 18323.2, w: 18337.9, floors: 10, glass: 0x2f5f80, front: 0x6d9bb0 });
export const dasan = tower({ z0: 18359.5, z1: 18381.3, w: 18344.9, floors: 10, glass: 0x2b4252, front: 0x6c8b98 });
export const hancom = tower({ z0: 18393.7, z1: 18412.2, w: 18427.7, floors: 11, glass: 0x22343f, front: 0x7b979d });
export const dtc = tower({ z0: 18450.1, z1: 18470.5, w: 18434.8, floors: 11, glass: 0x27424c, front: 0x5f8a92 });
