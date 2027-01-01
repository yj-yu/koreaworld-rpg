// First World and Artwin. Dimensions and bearings are in the local
// axes of each KR plan. No door posts stand out on the public path.
import { walls, slab, addBox } from '../leveled-kit.mjs';
import { farBox } from '../modern-kit.mjs';
import { glazing } from './windows.mjs';
import { street, face, STEEL, STONE, DARK, GRAY, IVORY, BRASS } from './entrances.mjs';

const TEAL = 0x345b67, EDGE = 0xb3bdbe, MINT = 0x7c9697;
const box = (k, p, a, c, y, h, z, u, tone) => {
  for (const q of [z, u]) k.pushQuad(0, ...face(p, a, c, y, h, q), tone);
  for (const x of [a, c]) k.pushQuad(0, p(x, y, z), p(x, h, z), p(x, h, u), p(x, y, u), tone);
  for (const v of [y, h]) k.pushQuad(0, p(a, v, z), p(a, v, u), p(c, v, u), p(c, v, z), tone);
};

// The roof walk leaves a clear strip to both sides of three fan
// casings. All measurements here are estimates in the axes of the slot.
function plant(b, d, p, x, h) {
  box(b, p, x - 7.4, x + 7.4, h, h + .6, -31.7, -25.4, STEEL);
  for (const u of [x - 4.72, x, x + 4.72]) {
    box(b, p, u - 2.14, u + 2.14, h + .58, h + 2.51, -30.83, -26.4, EDGE);
    const pt = (r, i, y) => p(u + r * Math.cos(i * Math.PI / 6), h + y, -28.62 + r * Math.sin(i * Math.PI / 6));
    for (let i = 0; i < 12; i++) {
      d.pushQuad(0, pt(1.86, i, 2.66), pt(1.86, i + 1, 2.66),
        pt(1.61, i + 1, 2.7), pt(1.61, i, 2.7), GRAY);
      d.pushQuad(0, pt(.29, i - 1, 2.61), pt(1.66, i, 2.61),
        pt(1.66, i + 1, 2.61), pt(.29, i, 2.61), i % 2 ? DARK : STEEL);
    }
    for (let j = 0; j < 5; j++) {
      const y = h + .84 + j * .3;
      d.pushQuad(0, ...face(p, u - 1.9, u + 1.9, y, y + .16, -30.92), DARK);
    }
  }
  for (const s of [-1, 1]) {
    const u = x + 6.35 * s;
    box(d, p, u - .39, u + .39, h, h + .98, -26.5, -23.38, GRAY);
  }
}

// A pale end wall rises from the corner grid, passes the occupied
// floors and folds over an open slot. Its inner reveals are darker.
function portal({ b, d, light, screen }, { p }, a, c, peak, top) {
  const back = -23.4, slit = -8.3;
  const beam = top - 1.48, x0 = a + 1.26, x1 = c - 1.26;
  box(b, p, a, c, peak, beam, -1.1, .31, IVORY);
  box(b, p, a, c, beam, top - .052, back, .31, IVORY);
  box(b, p, a, c, peak, beam, back, slit, STONE);
  for (const z of [-1.12, slit + .02]) {
    screen(b, face(p, a, c, peak, beam, z), 1, 63, 48, 48);
    for (let j = 1; j < 8; j++) {
      const x = a + (c - a) * j / 8;
      d.pushQuad(0, ...face(p, x - .06, x + .06, peak, beam, z + (z < -4 ? .06 : -.06)), BRASS);
    }
  }
  for (const x of [a, c]) {
    for (let j = 1; j <= 12; j++) {
      const z = back + j * 1.12, u = x + (x === a ? -.08 : .08);
      d.pushQuad(0, p(u, peak, z), p(u, top, z), p(u, top, z + .062), p(u, peak, z + .062), STONE);
    }
    const u = x + (x === a ? -.12 : .12);
    light(b, [p(u, peak, -1.16), p(u, beam - .7, -1.16), p(u, beam - .7, -1.4), p(u, peak, -1.4)], 'amber');
    for (let j = 1; j < 6; j++) {
      const y = peak + 2.4 * j;
      d.pushQuad(0, p(u, y, back + .11), p(u, y + .067, back + .11),
        p(u, y + .067, slit - .12), p(u, y, slit - .12), GRAY);
    }
  }
  for (let j = 1; j < 10; j++) {
    const x = a + (c - a) * j / 10;
    d.pushQuad(0, ...face(p, x - .053, x + .053, peak, top, .38), 0xb2ada4);
  }
  // The light falls on a small section of the reveals, leaving the
  // aperture open to the sky on both sides even from below.
  for (const x of [x0, x1]) {
    light(b, face(p, x - .33, x + .33, top - .52, top - .04, .48), 'red');
    for (const z of [-2.6, -4.65, -6.7]) {
      const pt = (u, v) => p(x + u, beam - .055, z + v);
      light(d, [pt(0, 0), pt(.42, 0), pt(.42, .28), pt(0, .28)], 'lobby');
    }
  }
  // Perforated service screens and grilles on the roof, behind the slot.
  const centre = (a + c) / 2;
  plant(b, d, p, centre, peak);
  b.pushQuad(0, ...face(p, x0, x1, peak + 1, beam - 1, back - .05), GRAY);
  for (let j = 0; j < 15; j++) {
    const y = peak + 1.49 + j * .72;
    d.pushQuad(0, ...face(p, x0, x1, y, y + .245, back - .17), EDGE);
  }
  for (let j = -4; j <= 4; j++) {
    const u = centre + j * 1.47;
    const pt = (x, z) => p(u + x, top, z);
    d.pushQuad(0, pt(-.4, -10.4), pt(-.4, -20.6), pt(.4, -20.6), pt(.4, -10.4), GRAY);
  }
}

const ends = {
  // End wall edge, offset from the start, width of the three-bay frame.
  north: [7, 7.5, 18], west: [3, 14.2, 19], south: [2, 11.5, 18], east: [0, 6.2, 19.2],
};

function firstWorld(L, e, i, { dir, rows, base, peak, top }, left, bays) {
  const { b, d, pane, light } = L, { len, p, quad, bar } = e;
  const [side, a, w] = ends[dir], pitch = (peak - base) / rows;
  const raised = i === side, right = a + w;
  street(L, e, i, { base, door: raised || len > 36 && i % 2 === 0, shade: IVORY });
  pane(b, face(p, 0, len, base, peak), left, left + bays, 0, rows, 0xf8ffff);
  bar(b, 0, len, base - .55, base + .05, 0, .6, STEEL);
  quad(b, 0, len, peak - .93, peak, .22, EDGE);
  for (let j = 0; j < bays; j++) {
    const x = len * j / bays, width = len / bays;
    if (raised && x >= a && x < right) continue;
    const stone = j % 4 === 0, wide = j % 3 === 1;
    const width0 = stone ? .54 : wide ? .25 : .12;
    quad(b, x, x + width0, base, peak, .23, stone ? IVORY : wide ? MINT : GRAY);
    d.pushQuad(0, p(x, base), p(x, base, .23), p(x, peak, .23), p(x, peak), DARK);
    quad(d, x + .54 * width, x + .54 * width + .082, base, peak, .17, EDGE);
    if (wide) {
      for (let r = (j + i) % 6; r < rows - 1; r += 6) {
        const y = base + pitch * r;
        quad(d, x + .47, x + .94, y + .12, y + pitch * 1.81, .16, TEAL);
      }
    }
  }
  for (let r = 1; r < rows; r++) {
    const y = base + r * pitch;
    if (r < 5 || r % 3 === 0) quad(d, 0, len, y - .135, y + .046, .156, GRAY);
    if (r === 28 || r === 56) {
      quad(b, 0, len, y, y + .81, .29, STEEL);
      quad(d, 0, len, y + .87, y + 1.12, .32, EDGE);
    }
  }
  if (raised) {
    // Each module of the limestone grid spans three floors.
    for (let j = 0; j <= 3; j++) {
      const x = a + j * w / 3;
      bar(b, x - .53, x + .53, base, peak, .08, .71, IVORY);
      if (j === 3) continue;
      const m = x + w / 6;
      quad(b, m - .105, m + .105, base, peak, .32, MINT);
    }
    for (let r = 1; r < rows; r += 3) {
      const y = base + r * pitch;
      quad(b, a, right, y - .99, y + .064, .59, IVORY);
      d.pushQuad(0, p(a, y - .99, .02), p(a, y - .99, .61), p(right, y - .99, .61), p(right, y - .99, .02), GRAY);
    }
    portal(L, e, a, right, peak, top);
  }
  if (len > 9) {
    const x = len - .53;
    quad(b, x, len, base, peak, .28, STEEL);
    light(b, face(p, x, len, peak - .61, peak - .24, .38), 'red');
  }
  quad(b, 0, len, peak, peak + .51, .02, STEEL);
}

// Viewed from the lake the three wing ends carry short blue wedges.
// The central machinery room stands above them.
function artwin(L, e, i, { rows, base, peak }, left, bays) {
  const { b, d, light, pane, screen } = L, { p, len, quad, bar } = e;
  const step = (peak - base) / rows;
  const end = i % 3 === 2;
  street(L, e, i, { base, door: end, shade: STONE, warm: true });
  pane(b, face(p, 0, len, base, peak), left, left + bays, 0, rows);
  const attic = base + step * 48;
  for (let k = 0; k < bays; k++) {
    const x = k * len / bays;
    const heavy = k % 2 === 0;
    const w = heavy ? .56 : .125;
    quad(b, x, x + w, base, attic, .24, heavy ? STONE : GRAY);
    quad(d, x, x + w * .63, attic, peak, .24, heavy ? STEEL : GRAY);
    if (heavy) d.pushQuad(0, p(x, base), p(x, base, .26), p(x, attic, .26), p(x, attic), GRAY);
  }
  for (const floor of [16, 36]) {
    const y = base + floor * step;
    // The louvres are already in the window map on both levels.
    quad(d, 0, len, y, y + .22, .3, DARK);
    quad(b, 0, len, y + step - .55, y + step, .41, STONE);
  }
  for (const r of [1, 2, 3, 4, 11, 25, 47, 48, 54]) {
    const y = base + r * step;
    quad(d, 0, len, y - .21, y, .29, r < 48 ? IVORY : GRAY);
  }

  const x = len * (end ? .36 : i % 3 ? .78 : .22), a = x - 1.45, c = x + 1.45;
  quad(b, a, c, base, peak, .51, DARK);
  for (let r = 0; r < rows; r += 2) {
    const y = base + r * step;
    quad(d, a + .3, c - .46, y + .22, y + step - .28, .58, r % 6 ? TEAL : STEEL);
  }
  for (const pos of [a, c - .22]) {
    quad(b, pos, pos + .22, base, peak, .65, STEEL);
    d.pushQuad(0, p(pos, base), p(pos, base, .66), p(pos, peak, .66), p(pos, peak), GRAY);
  }

  const low = i % 3 === 1;
  const ha = low ? 1.78 : 6.46, hc = i % 3 === 0 ? 1.78 : 6.46;
  const rim = (u, v, depth) => [p(0, peak + ha - v, depth), p(0, peak + ha - u, depth),
    p(len, peak + hc - u, depth), p(len, peak + hc - v, depth)];
  screen(b, [p(0, peak), p(0, peak + ha), p(len, peak + hc), p(len, peak)],
    left, left + bays, ha, hc, 0xbacbd6);
  b.pushQuad(0, ...rim(0, .37, .16), STEEL);
  d.pushQuad(0, p(0, peak + ha, -.79), p(0, peak + ha, .18),
    p(len, peak + hc, .18), p(len, peak + hc, -.79), EDGE);
  // The blue inset tapers within the upper frame. Its aluminium returns
  // split it into separate panels, also visible against the sky by day.
  const start = end || !low ? 0 : .54, finish = end || low ? 1 : .46;
  const height = t => peak + ha + (hc - ha) * t;
  const foot = t => end ? peak + 4.66 - 4.08 * t : peak + .44;
  light(b, [p(start * len, foot(start), .18), p(start * len, height(start) - .43, .18),
    p(finish * len, height(finish) - .43, .18), p(finish * len, foot(finish), .18)], 'cobalt', 0x6591bc);
  for (let j = 0; j < 10; j++) {
    const t = j / 10;
    quad(d, len * t, len * t + .11, peak, height(t) - .18, .26, GRAY);
  }
  if (end) {
    bar(b, len - .44, len, base, peak, .04, .52, GRAY);
    for (const y of [92, 150, peak + 6.37]) {
      bar(d, len - 1.37, len - .15, y - .24, y, .01, .88, STEEL);
      light(b, face(p, len - 1.17, len - .2, y, y + .66, .71), 'red');
      light(b, [p(len - .2, y, .71), p(len - .2, y + .66, .71),
        p(len - .2, y + .66, -.52), p(len - .2, y, -.52)], 'red');
    }
  }
}

function equipment(L, { plan, peak, top, art, dir }) {
  const { b, d, light } = L;
  slab(b, plan, peak, GRAY);
  if (!art) return;
  const a = dir === 'north' ? -1.5 : -.9;
  const ring = [[-6.2, -7], [6.2, -7], [6.2, 5], [-6.2, 5]].map(([x, z]) => [x + a, z]);
  walls(ring, ({ len, p, quad, bar }, k) => {
    quad(b, 0, len, peak, top - .64, 0, DARK);
    for (let j = 1; j <= 8; j++)
      quad(d, 0, len, peak + j, peak + j + .16, .11, STEEL);
    bar(b, 0, len, top - 1.41, top - .62, 0, .18, GRAY);
    light(b, face(p, .5, 1.19, top - .63, top, .17), 'red');
    if (k % 2) light(b, face(p, 1, len - 1, top - 1.51, top - 1.26, .21), 'blue');
  });
  slab(b, ring, top - .65, STEEL);
  for (const x of [-3, 0, 3]) addBox(d, a + x - .8, a + x + .8, top - .65, top - .38, -4, 3, DARK);
}

export function residence(site) {
  const { art, plan, x, top } = site;
  const rows = art ? 57 : 61, base = art ? 10.8 : 11.2, peak = top - (art ? 10 : 16);
  const spec = { ...site, base, peak, rows };
  const L = glazing({ type: art ? 'art' : 'first', rows, seed: x });
  const ring = art ? [plan[0], ...plan.slice(1).reverse()] : plan;
  const draw = art ? artwin : firstWorld;
  let column = 0;
  walls(ring, (e, i) => {
    const count = Math.max(1, Math.round(e.len / (art ? 3.75 : 2.97)));
    if (column + count > 64) throw Error('Songdo window overflow');
    draw(L, e, i, spec, column, count);
    column += count;
  });
  equipment(L, spec);
  return L;
}

// Match the bearings and the offset crowns beyond the mesh range.
// Far boxes take their centre in world-axis metres, with the final
// angle turning the box about that centre.
export function skyline({ plan, phase, art, dir, top }) {
  const box = (x, z, w, depth, low, high, colour, angle) =>
    farBox(x, z, +w.toFixed(2), +depth.toFixed(2), low, high - low, colour, 0, angle);
  const edge = i => {
    const [x,z] = plan[i], [u,v] = plan[(i+1)%plan.length];
    const len = Math.hypot(u-x,v-z), a = (u-x)/len, c = (v-z)/len;
    return { x, z, a, c, len, angle: -Math.atan2(c,a) };
  };
  if (art) {
    const arms = [0,3,6].map((i,k) => {
      const {x,z,a,c,len,angle} = edge(i);
      // This plan is clockwise. Extend each wing just beyond the core.
      const d = z*a-x*c+5;
      return box(x+a*len/2+c*d/2, z+c*len/2-a*d/2, len, d, -6, 202+k*.05, '#938c83', angle);
    });
    arms.push(box(-1,-1,12.4,12,202,top,'#41576d',0));
    return arms;
  }
  const [i,left,w] = phase ? [phase === 1 ? plan.length===6 ? 3 : 1 : 2] : ends[dir];
  const {x,z,a,c,angle} = edge(i);
  const extent = list => {
    const lo = Math.min(...list), hi = Math.max(...list);
    return [(lo+hi)/2,hi-lo];
  };
  const [u,width] = extent(plan.map(([m,n])=>m*a+n*c));
  const [v,depth] = extent(plan.map(([m,n])=>n*a-m*c));
  const peak = top - (phase ? phase === 1 ? 2 : 10 : 16);
  const body = box(u*a-v*c, u*c+v*a, width, depth, -6, peak, phase ? '#50778c' : '#6b8792', angle);
  if (phase === 1) {
    const offset = plan.length === 6;
    return [body,box(offset ? 7 : 0,offset ? 6 : 0,12,8,peak,top,'#748795',0)];
  }
  if (phase === 2) return [body,box(3.3,-3.75,32,16,peak,top,'#a6b6bb',angle)];
  const mid = left + w/2;
  return [body,box(x+a*mid-c*11.55,z+c*mid+a*11.55,w,23.7,peak,top,'#d7cebe',angle)];
}
