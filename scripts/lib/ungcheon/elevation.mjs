import { edge, slab, walls } from '../leveled-kit.mjs';
import { panel } from '../regional-highrises/windows.mjs';
import { foyer } from '../regional-highrises/foyer.mjs';
import { crown, dark, silver, wash } from './roof.mjs';

const pearl = 0xf8f6ee, shadow = 0x39444f, soffit = 0xa89d8d;
const deck = 10.26;

// Tile edges of the broader sea balconies and of the three illuminated
// returns. The two street wings face one another across the lower court.
const banks = {
  101: [[4,5,6,9], [2,6,11]],
  102: [[4,5,6,9], [1,6,10]],
  103: [[6,7,10,11], [1,7,11]],
  104: [[5,6,7,9], [1,6,10]],
};

function balcony(L, e, lo, hi, floor, count) {
  const { b, d } = L, { p, quad, len } = e;
  const a = .08, c = len - .08;
  const width = count > 34 ? .85 : 1.06;
  for (let j = 0; j < count; j++) {
    const y = lo + (hi - lo) * j / count;
    // The outer glass strip casts a dark band under each pale slab.
    // Chamfer the pale slab back into each jamb. The bevels stay on
    // the close mesh. The balcony fronts remain in the distant one.
    const stop = .39;
    quad(b, a + stop, c - stop, y, y + .42, width, pearl);
    for (const [x, u] of [[a, a + stop], [c, c - stop]]) {
      d.pushQuad(0, p(x, y, .23), p(x, y + .42, .23),
        p(u, y + .42, width), p(u, y, width), pearl);
    }
    quad(d, a, c, y + .89, y + .975, width - .12, silver);
    const x = (a + c) * .5;
    quad(d, x - .036, x + .036, y + .42, y + .92, width - .1, dark);
    d.pushQuad(0, p(a,y,.17), p(c,y,.17), p(c-stop,y,width), p(a+stop,y,width), soffit, [0, -1, 0]);
    if (j === floor || j === 0 || j === count - 1) {
      d.pushQuad(0, p(a,y+.42,.17), p(c,y+.42,.17),
        p(c-stop,y+.42,width), p(a+stop,y+.42,width), silver, [0, 1, 0]);
    }
  }
}

function rib(L, e, lo, hi, step, split) {
  const { b, d } = L, { bar, quad } = e;
  const seam = lo + split * step;
  bar(b, .06, 1.02, lo, hi, 0, .92, pearl);
  quad(d, .13, .91, seam, seam + .34, .98, silver);
  for (const [a, c] of [[lo + .3, seam], [seam + .41, hi - .46]]) {
    L.light(b, panel(e, .065, 1.012, a, c, .954), 'amber', 0xa97b4b);
    L.light(b, panel(e, .102, .43, a, c, .988), 'amber');
    const flank = (y, depth) => e.p(.045, y, depth);
    wash(L, b, [flank(a,.15), flank(c,.15), flank(c,.9), flank(a,.9)]);
  }
  for (let k = 4; k * step < hi - lo; k += 4)
    quad(d, .25, .76, lo + step * k - .09, lo + step * k, .97, silver);
}

// The two centre bays of the south wing in 101 have a recessed
// top floor. The open sides return to the apartment wall at each end.
function lounge(L, e, lo, hi, i) {
  const { b, d } = L, { p, bar, quad, len } = e;
  const front = 1.02, rear = -2.49;
  // A mitre where the terrace bends, on the joint of bays 5 and 6.
  const bend = Math.tan((Math.atan2(6.72, 6.95) - Math.atan2(4.41, 8.97)) / 2);
  const left = z => i === 5 ? 0 : -bend * z;
  const right = z => i === 6 ? len : len + bend * z;
  const flat = (k, y, c, normal) => k.pushQuad(0, p(left(front),y,front), p(right(front),y,front),
    p(right(rear),y,rear), p(left(rear),y,rear), c, [0,normal,0]);
  flat(b, lo, 0x958979, 1);
  flat(b, hi - .34, 0x8a613c, -1);
  L.foyer(b, panel(e, left(rear), right(rear), lo, hi, rear), i - 5);
  for (let k = 1; k < 6; k++) {
    const s = left(rear) + (right(rear) - left(rear)) * k / 6;
    bar(d, s - .044, s + .044, lo, hi - .35, rear, rear + .13, silver);
  }
  const x = i === 5 ? 0 : len;
  b.pushQuad(0, p(x,lo,0), p(x,hi,0), p(x,hi,rear), p(x,lo,rear), pearl);
  const a = left(front), c = right(front);
  quad(b, a, c, hi - .34, hi, front, pearl);
  quad(b, a, c, lo - .34, lo + .23, front, pearl);
  for (let u = .13; u < len - .25; u += .59) {
    d.pushQuad(0, p(u,hi-.42,rear), p(u+.19,hi-.42,rear),
      p(u+.19,hi-.42,front), p(u,hi-.42,front), 0xe6b26c, [0,-1,0]);
  }
  quad(b, a, c, lo + 1, lo + 1.09, front, silver);
  for (let j = 0; j < 7; j++) {
    const s = a + (c - a) * j / 7;
    quad(d, s, s + .047, lo + .21, lo + 1.01, front, silver);
  }
  L.light(b, panel(e, a, c, hi - .36, hi - .15, front + .035), 'lobby');
  L.light(b, panel(e, a, c, lo - .35, lo - .21, front + .035), 'amber');
  const end = i === 5 ? .28 : len - .28;
  bar(d, end - .24, end + .24, lo, lo + .53, -.24, .26, 0xa78757);
  for (let k = 0; k < 4; k++) {
    const x = end + (k % 2 - .5) * .28, y = lo + 1.24 - k * .09, z = k < 2 ? -.09 : .07;
    d.pushTri(0, p(x-.12,lo+.48,z), p(x+.12,lo+.48,z), p(x + (x-end)*.55,y,z+.12), 0x486946);
  }
  for (let j = 0; j < 3; j++) {
    const mid = len * (j + .5) / 3;
    bar(d, mid - .42, mid + .42, lo + .59, lo + .69, -1.12, -.31, 0x64402a);
    quad(d, mid - .072, mid + .072, lo, lo + .59, -.56, dark);
    // Small shades at table height and a light recessed into the timber.
    const patch = (u, v, a, c, z) => panel(e, mid + u, mid + v, lo + a, lo + c, z);
    L.light(d, patch(-.26, .26, .61, .66, -.26), 'amber');
    L.light(d, patch(-.083, .083, .69, .94, -.58), 'lobby');
    quad(d, mid - .14, mid + .14, lo + .94, lo + .99, -.58, 0xb57f4a);
    L.light(d, panel(e, mid - .44, mid + .44, hi - .43, hi - .35, -1.31), 'amber');
    for (const dir of [-1, 1]) {
      const m = mid + dir * .89;
      bar(d, m - .29, m + .29, lo, lo + .42, -1.06, -.38, 0xe8ddc9);
      const k = m + dir * .29;
      d.pushQuad(0, p(k,lo+.42,-1.06), p(k,lo+.42,-.38),
        p(k+.08*dir,lo+.87,-.38), p(k+.08*dir,lo+.87,-1.06), pearl);
    }
  }
}

export function suite(L, site, low, plan) {
  const { b, d } = L;
  const { number, top, floors } = site;
  const [balconies, returns] = banks[number];
  const peak = top - 10, count = floors - 3;
  const step = (peak - deck) / count, split = Math.round(.48 * count);
  walls(low, (e, i) => {
    if (e.len > 2.6) foyer(L, e, i, site, deck);
    else e.quad(b, 0, e.len, -7, deck, 0, silver);
  });
  // Close the underside of the overhang outside the north-west lobby.
  if (number === 102) slab(b, plan, deck, soffit, { down: true });
  walls(plan, (e, i) => {
    const { quad, len, bar } = e;
    const wide = balconies.includes(i), turn = returns.includes(i);
    const lobby = number === 101 && (i === 5 || i === 6);
    const lo = deck, high = lobby ? peak - step : peak;
    quad(b, 0, len, lo, high, 0, pearl);
    if (len < 3) return;
    const a = turn ? 1.03 : .17, c = len - (wide ? .24 : .43);
    L.room(b, e, i, a, c, lo, high, wide ? 0xf4fbff : 0xc9d5de, .14, 0, lobby ? count - 1 : count);
    if (wide) balcony(L, e, lo, high, split, lobby ? count - 1 : count);
    if (lobby) lounge(L, e, high, peak, i);
    if (turn) rib(L, e, lo, high, step, split);
    const n = Math.max(2, Math.round(len / 2.53));
    for (let j = 1; j < n; j++) {
      const x = a + j * (c - a) / n;
      quad(d, x - .061, x + .061, lo, high, .21, shadow);
    }
    const y = lo + step * split;
    if (!wide) {
      bar(b, 0, len, y - .35, y + .37, 0, .54, pearl);
      if (turn) L.light(b, panel(e, 0, len, y - .27, y + .07, .58), 'amber');
      else quad(b, 0, len, y - .45, y - .35, .45, shadow);
      for (let j = 4; j < count; j += 4)
        quad(d, .17, len - .07, lo + j * step, lo + j * step + .29, .27, silver);
    }
    L.light(b, panel(e, 0, len, lo - .14, lo + .32, .34), 'amber');
    if (!lobby) wash(L, b, panel(e, 0, len, peak - 1.32, peak - .51, 1.09));
  });
  crown(L, site, plan, balconies);
  const r = number === 101 || number === 104 ? 18.6 : 16.7;
  const first = edge(plan[0], plan[1]);
  const theta = Math.atan2(first.dz, first.dx);
  return [
    ['f', 0, -7, 0, r, r, r, r, peak + 7, 7, theta, 0xbcc8ce],
    ['f', 0, peak, 0, 9, 7, 9, 7, 4, 6, theta, 0xe6dfd3],
    ['f', 0, peak + 4, 0, 7, 6, 7, 6, 6, 6, theta, 0x463c36],
  ];
}
