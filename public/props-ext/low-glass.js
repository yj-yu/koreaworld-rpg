// A glazed door with no overhead shutter box for low industrial fronts.
// The local kit supplies the lintel height. Leave the shop name, wall and
// street elevation intact. Door swing, sill and clearances are estimates.
import { OUT } from './shop-steps.js';
import { doorOf, KINDS, S } from './storefront-kit.js';

function signLimit(rects, u, v, rx, rz, nx, nz, top) {
  // One sign can span two opposing door hands. Test its whole width.
  for (let j = 0; rects && j < rects.length; j += 7) {
    const dx = rects[j] - u, dz = rects[j + 1] - v;
    if (Math.abs(rx * dx + rz * dz) > rects[j + 4] + .55 ||
        Math.abs(nx * dx + nz * dz) > 1.2 || nx * rects[j + 5] + nz * rects[j + 6] < .9) continue;
    top = Math.min(top, rects[j + 2] - .03);
  }
  return top;
}

export function shortLeaf(f, i, lintel, rects, grade, terrain) {
  const [x, z, rx, rz, nx, nz, y, height, w, first, dir] = f;
  if (height >= 3.4 || w < 2.6 || !terrain) return;
  // Matching the three samples in props/shop-fronts.js avoids duplicating
  // an ordinary door even on a short wall above steeply falling ground.
  for (const along of [.3, w / 2, w - .3]) {
    const a = i * w + along;
    if (y + height - terrain(x + rx * a + nx * .2, z + rz * a + nz * .2) >= 3.6) return;
  }
  const [l, r] = doorOf(w, first + i * dir), m = (l + r) / 2, t = i * w + m;
  const u = x + rx * t, v = z + rz * t;
  const top = signLimit(rects, u, v, rx, rz, nx, nz, y + lintel - .018);
  const sill = y + .004 + Math.max(grade(l, .04), grade(m, .04), grade(r, .04),
    grade(m - .14, .68), grade(m + .36, .97));
  const h = Math.min(2.15, top - sill);
  return h >= 1.85 ? { x: u, y: sill, z: v, yaw: Math.atan2(nx, nz), sill: sill - y, h } : null;
}

// On a downhill bay the ordinary leaf is already lowered, while a flight
// drawn up to the shop floor can hide the bottom of the glass and its pull.
// Seat the existing leaf on the paving in its swing. Keep the tread of a
// fitted stair and any authored step or deck. All dimensions are estimates.
const toe = [.225, .217, .202];
export function recessedSill(W, f, i, o, grade, can, terrain, kit, rects) {
  const [x, z, rx, rz, nx, nz, y, height, w, first, dir] = f;
  const regular = Math.abs(height - 4.2) <= .01;
  if (!terrain || (!regular && !kit?.lintel) || height < 3.6 || w < 2.6 || o.threshold) return;
  const out = [o.out ?? KINDS[o.k]?.out, o.more].flat();
  if (out.includes('step') || out.includes('deck')) return;
  // Same three points and slope fallback as the ordinary roller housing.
  const span = [.3, w / 2, w - .3], face = span.map(a => grade(a, .2));
  const bare = (a, d) => terrain(x + rx * (i * w + a) + nx * d, z + rz * (i * w + a) + nz * d) - y;
  const foot = Math.min(...(Math.max(...face) - Math.min(...face) > .25 ? span.map(a => bare(a, .2)) : face));
  if (!(foot < .06 && foot > -.79)) return;
  const [l, r] = doorOf(w, first + i * dir), m = (l + r) / 2;
  // The full bay sets the roller housing. On a slope the whole doorway
  // can be uphill of that low point, with no flight in front of it.
  const landing = [l, m, r].some(a => Math.min(bare(a, .3), bare(a, OUT)) <= -.17);
  const jamb = [l, m, r].map(a => grade(a, .04));
  // A near-level jamb may face a raised pavement, even if the closed
  // leaf clears the terrain. Check both the pull and the swinging edge.
  const kerb = kit?.lintel && !landing && Math.abs(foot) < .06 &&
    jamb.every(a => Math.abs(a - foot) < .09) &&
    grade(m - .22, .74) - bare(m - .22, .74) > .15 &&
    grade(m + .36, .94) - bare(m + .36, .94) > .15;
  if (!kerb && (!regular || (landing ? foot >= -.06 : Math.min(...jamb) - foot < .15))) return;
  const arc = [...jamb, grade(m - .43, .34),
    grade(m, .36), grade(r, .36), grade(m - .27, .64), grade(m + .08, .71),
    grade(r, .67), grade(m + .36, .94)];
  // At an oblique kerb the free corner can sweep a raised patch even
  // when the closed and fully open positions both miss it.
  if (!landing) for (let k = 1; k <= 15; k++) {
    const t = 1.45 * k / 15;
    arc.push(grade(m + .43 - .905 * Math.cos(t), .03 + .905 * Math.sin(t)));
  }
  const low = Math.min(...arc), sill = Math.max(...arc) + (landing ? .012 : .018);
  if (!(sill > foot && sill < (landing ? .12 : .4) && sill - low < (landing ? .46 : .36))) return;
  for (const a of [l, m, r]) if (!can(a, .12) || !can(a, .94)) return;
  const t = i * w + m, u = x + rx * t, v = z + rz * t;
  const h = Math.min(2.35, Math.max(1.9, 2.12 - sill));
  const lintel = kerb && Math.max(kit.lintel, sill + h + .018);
  if (kerb) {
    // Preserve the ordinary roller clearances, iron lintel and whole
    // sign tray. Only a kit with extra headroom can raise the opening.
    if (sill - foot < .15 || height - 1.8 - sill - h < .09 ||
        lintel > (kit.maxLintel ?? kit.lintel) ||
        y + lintel + (kit.trim || 0) > signLimit(rects, u, v, rx, rz, nx, nz, Infinity)) return;
  }
  // A kerb inside the step's footprint already supplies its tread.
  const split = !landing && sill - jamb[1] > .18 &&
    (!kerb || [l, m, r].some(a => sill - grade(a, .32) > .18));
  if (Math.abs(sill - grade(m - .22, .74)) > (split ? .34 : .18) || Math.abs(sill - grade(m - .22, 1.12)) > .23) return;
  if (split) {
    // Split a high reveal into two rises inside the existing 35 cm
    // wall clearance. Leave the footway and the player's floor alone.
    const tread = sill - .175;
    for (const a of [l, m, r]) {
      const rise = tread - grade(a, .32);
      if (!can(a, .32) || rise < 0 || rise > .18) return;
    }
    W.box(l, r, low - .025, tread, .093, .32, toe, S.stone, 'b');
  }
  // A narrow reveal beneath the glass, flush with the jamb. No new
  // footprint outside the frame and no step in the walking surface.
  W.box(l, r, low - .025, sill - .004, 0, .093, toe, S.stone, 'b');
  const base = { x: u, z: v, y: y + sill, h };
  if (kerb) base.lintel = lintel;
  return base;
}

export function sameLeaves(before, after) {
  return before.length === after.length && before.every((a, i) => {
    const b = after[i];
    return a.x === b.x && a.z === b.z && a.y === b.y && a.h === b.h && a.yaw === b.yaw;
  });
}
