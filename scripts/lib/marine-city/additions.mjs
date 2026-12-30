// The buildings on either side of the I Park plaza lean out over
// their entrances. The OSM outlines are taken at the upper eaves.
// At the ground the smaller ring is also the walk collision.
import { edge, slab, tube, walls } from '../leveled-kit.mjs';
import { glazing } from './glass.mjs';
import { mix } from './wings.mjs';

const GRAY = 0x85949c, BASE = 0x9a948a, CONCRETE = 0xcccac3;
const TEAL = 0x345666, PALE = 0xc1d0d1, IRON = 0x44555e, DARK = 0x20343f;
const BRONZE = 0xab8a5d, STEEL = 0x8197a5;
const turn = a => ([x, z]) => [Math.cos(a) * x - Math.sin(a) * z, Math.sin(a) * x + Math.cos(a) * z];
const rect = (x, z, u, v) => [[x, z], [u, z], [u, v], [x, v]];
const sides = (p, u, v, y, h, o = 0) => [p(u, y, o), p(u, h, o), p(v, h, o), p(v, y, o)];

function rim({ b, d }, ring, y, h, c) {
  walls(ring, ({ len, quad, bar }) => {
    quad(b, 0, len, y, h, 0, c);
    bar(d, 0, len, h - .17, h, -.15, .13, PALE);
  });
  slab(b, ring, h, IRON);
}

function entrance({ b, d, light, pane, foyer }, { len, p, bar, quad }, canopy, warm) {
  const a = len * .5 - 2.7, z = len * .5 + 2.7;
  const trim = warm ? BRONZE : STEEL;
  const apron = Math.max(0, a - 2.9);
  bar(b, apron, len - apron, 4.25, 4.65, 0, canopy, trim);
  light(b, sides(p, apron + .37, len - apron - .37, 4.37, 4.45, canopy + .04), 'white', 0xb8ae9e);
  for (let i = apron + .23; i < len - apron; i += .68)
    d.pushQuad(0, p(i, 4.19, .41), p(i, 4.19, canopy), p(i + .11, 4.19, canopy), p(i + .11, 4.19, .41), DARK);
  for (const x of [a - .15, z]) bar(b, x, x + .15, -.52, 4.29, 0, .63, trim);
  quad(b, a, z, -.6, 4.3, .41, DARK);
  for (const x of [a + .046, z - .046])
    pane(d, [p(x, -.42, .45), p(x, 3.21, .45), p(x, 3.21, .62), p(x, -.42, .62)], 5, 5.5, 0, 1, 0x99bbc1);
  for (const x of [a, a + 1.35, a + 2.7, a + 4.05]) {
    foyer(b, sides(p, x + .045, x + 1.305, -.42, 3.21, .45), x - a < 2.7 ? 0 : 1);
    quad(d, x, x + .055, -.4, 3.23, .56, trim);
    for (const h of [1.09, 1.19]) quad(d, x, x + 1.35, h, h + .044, .52, PALE);
  }
  for (const x of [a + 2.54, a + 2.84]) bar(d, x, x + .048, .84, 1.83, .46, .69, BRONZE);
  bar(d, a, z, 3.18, 3.34, .4, .55, trim);
  light(b, sides(p, a, z, 3.55, 4.08, .5), 'lobby', 0x796950);
}

// Transoms, shop lights and the two leaves of the entrance are drawn
// separately, so that the lobby reads even at pedestrian height.
function frontage(L, ring, h, entries, warm = false) {
  const { b, d, pane, light } = L;
  const stone = warm ? BASE : GRAY;
  walls(ring, (e, i) => {
    const { len, quad, bar, p } = e;
    const bays = Math.max(1, Math.round(len / 2.85));
    quad(b, 0, len, -7, .28, .12, stone);
    quad(b, 0, len, -.6, h, 0, DARK);
    quad(b, 0, len, h - .41, h, .16, warm ? BRONZE : STEEL);
    const opening = entries.includes(i) && len > 6;
    if (opening) entrance(L, e, warm ? 4.28 : 2.63, warm);
    for (let j = 0; j < bays; j++) {
      const u = len * j / bays, v = len * (j + 1) / bays;
      const lit = (j + i * 5) % 7 < (warm ? 5 : 4);
      const bay = (i * 11 + j) % 63;
      const wide = v - u > 1.7;
      const part = .1 + (wide && !(j % 3) ? .2 : 0);
      if (!opening || Math.abs(u - len * .5) > 2.7)
        bar(j % 3 ? d : b, u, u + part, 0, h, .01, j % 3 ? .22 : .36, j % 3 ? IRON : stone);
      L.foyer(b, sides(p, u + part, v, .25, 3.8, .09), (lit ? 2 : 5) + bay % 3);
      const fan = sides(p, u + part, v, 4.02, h - .5, .08);
      if (lit) light(b, fan, 'lobby', warm ? 0xb99e7b : 0x76655c);
      else pane(b, fan, bay, bay + 1, 0, 1, 0x95b0c3);
      quad(d, u + part, v, 3.77, 4.02, .23, IRON);
      if (lit) {
        light(d, sides(p, u + part, v, 3.28, 3.46, .14), 'white', 0xbda87c);
        quad(d, u + part, v, .77, .98, .16, IRON);
        for (const y of [1.17, 2.28]) quad(d, u + part, v, y, y + .066, .19, warm ? BRONZE : GRAY);
      }
      if (wide) quad(d, (u + v) * .5, (u + v) * .5 + .066, .24, h - .47, .18, STEEL);
    }
  });
  slab(b, ring, h, IRON);
}

function facade(L, ring, from, to, low, high, color, trim) {
  let start = 2;
  walls(ring, (e, i) => {
    const { len, p, quad } = e;
    const count = Math.max(1, Math.round(len / 2.16));
    if (start + count > 64) start = 0;
    L.pane(L.b, sides(p, 0, len, low, high), start, start + count, from, to, color);
    quad(L.b, 0, len, low, low + .24, .12, IRON);
    quad(L.b, 0, len, high - .28, high, .13, PALE);
    trim(e, i, count);
    start += count;
  });
  slab(L.b, ring, high, GRAY);
}

function xi(L, { plan, top, last, levels }) {
  const { b, d, light } = L;
  const rot = turn(1.385);
  frontage(L, plan, 5.4, [0, 9]);
  facade(L, plan, 0, 3, 5.4, 17.61, 0xc2cace, ({ len, p, bar, quad }, i, n) => {
    for (let j = 0; j < n; j += 2) {
      const u = len * j / n;
      bar(b, u, u + .43, 5.4, 17.61, 0, .4, BASE);
      if (i % 2 === 0 || len > 20)
        light(d, sides(p, u + .5, (j + 1) * len / n, 11.99, 12.61, .09), 'amber', 0xd4ae6a);
    }
    for (const h of [8.8, 12.89, 16.64]) bar(b, 0, len, h, h + .74, 0, .47, CONCRETE);
    quad(b, 0, len, 17.61, 18.44, .05, STEEL);
  });
  // Two stacks of pale balcony fronts flank the tall glazing facing
  // the marina. Recessed dark glass sits between narrow metal fins.
  const ring = [[-24, -6.8], [-12, -6.8], [-12, -8.9], [31, -8.9],
    [31, -6.8], [43.7, -6.8], [43.7, 6.8], [30, 6.8], [30, 5.2],
    [28.9, 5.2], [28.9, 6.1], [-12.2, 6.1], [-12.2, 5.2], [-13.3, 5.2],
    [-13.3, 6.8], [-24, 6.8]].map(rot);
  const pitch = (last - 17.61) / (levels - 4);
  facade(L, ring, 2, levels - 2, 17.61, last, 0xe5f5ff, ({ len, p, quad, bar }, i, count) => {
    const wings = [0, 4, 5, 6, 14, 15].includes(i);
    const service = 17.61 + pitch * 15;
    bar(b, 0, len, service, service + .67, 0, .46, IRON);
    quad(b, 0, len, service + .68, service + pitch - .62, .12, TEAL);
    if (wings) {
      for (let f = 1; f <= levels - 4; f++) {
        const y = 17.61 + f * pitch;
        quad(b, 0, len, y - .56, y, .36, CONCRETE);
        quad(d, 0, len, y - .75, y - .56, .38, IRON);
        d.pushQuad(0, p(0, y), p(len, y), p(len, y, .39), p(0, y, .39), PALE, [0, 1, 0]);
      }
    } else if (len > 6) {
      for (let j = 0; j <= count; j++) {
        const x = (len - .42) * j / count;
        const major = j % 4 === 0 || j === count;
        if (major) {
          bar(b, x, x + .42, 17.61, last + 2.14, 0, .64, STEEL);
          quad(b, x, x + .16, 17.61, last + 2.14, .71, PALE);
        } else quad(d, x, x + .107, 17.61, last, .2, STEEL);
      }
    }
  });
  rim(L, ring, last, last + 2.14, STEEL);
  for (const [x, u] of [[-23.7, -14.2], [32, 43.4]]) {
    const crown = rect(x, -5.19, u, 6.62).map(rot);
    rim(L, crown, last + 2, top, 0x5080a6);
    walls(crown, ({ len, p, quad }) => {
      quad(b, 0, len, top - .4, top, .19, STEEL);
      light(b, sides(p, .24, len - .24, top - .92, top - .55, .14), 'blue', 0x7590c1);
      for (let j = .6; j < len - .16; j += .64) quad(d, j, j + .11, last + 2.14, top, .11, STEEL);
    });
  }
  rim(L, rect(-4, -5.5, 21, 2).map(rot), last + 2, top - 2.74, IRON);
}

function hanwha(L, { plan, top, levels, last }) {
  const { b, d, pane, light } = L;
  const rot = turn(.336);
  const plinth = 9.8, pitch = (last - plinth) / (levels - 2);
  frontage(L, plan, 5.55, [4, 9], true);
  walls(plan, ({ len, quad, p, bar }, i) => {
    const n = Math.max(1, Math.round(len / 2.3));
    const bay = i * 3;
    pane(b, sides(p, 0, len, 5.55, plinth), bay, bay + n, 29, 30, 0xbbaa85);
    bar(b, 0, len, plinth - .54, plinth, 0, .58, BASE);
    quad(b, 0, len, 5.55, 6.21, .24, BASE);
    for (let j = 0; j < n; j++) bar(d, len * j / n, len * j / n + .18, 5.55, plinth, 0, .32, CONCRETE);
  });
  // The cyan strip on the end wall faces down the seawall. Keep the
  // adjacent risers solid and the top restaurant a continuous room.
  facade(L, plan, 0, levels - 2, plinth, last, 0xf3fbff, ({ len, p, bar, quad }, i, count) => {
    const end = i === 1 || i === 7;
    const core = i === 6 || i === 9;
    const terrace = i === 4 || i === 0;
    const edge = Math.min(len * .16, 1.16);
    bar(b, 0, edge, plinth, last, 0, .37, CONCRETE);
    if (end) {
      bar(b, 0, len * .52, plinth, last, 0, .63, PALE);
      bar(b, len * .13, len * .4, plinth, last - 1, .6, .92, TEAL);
      // A pair of recessed blue light strips with a metal centre joint.
      for (let j = 0; j < 14; j++) {
        const y = plinth + (j + .8) * 6;
        for (const a of [.18, .276])
          light(b, sides(p, len * a, len * (a + .072), y, y + 5.68, .99), 'cobalt', 0x9bc2d5);
        for (const x of [.165, .355]) quad(d, len * x, len * x + .1, y, y + 5.95, 1.07, GRAY);
        if (j < 4) {
          quad(d, len * .15, len * .39, y - .16, y + .016, 1.07, IRON);
          quad(d, len * .15, len * .39, y + .02, y + .11, 1.08, PALE);
        }
      }
    } else if (core) {
      bar(b, 0, len * .58, plinth, last, 0, .79, BASE);
      quad(b, len * .19, len * .32, plinth, last, .87, TEAL);
      light(b, sides(p, len * .21, len * .23, plinth + 3, last - .94, .93), 'blue', 0x6998c2);
    } else {
      for (let j = 1; j < count; j += 2) {
        const x = j * len / count;
        bar(b, x - .18, x + .18, plinth, last, 0, .37, CONCRETE);
      }
    }
    if (terrace || end || i === 5 || i === 10) {
      const inset = end ? len * .52 : edge;
      for (let f = 1; f < levels - 2; f++) {
        const y = last - f * pitch;
        quad(b, inset, len, y - .72, y, .32, CONCRETE);
        quad(d, inset, len, y - .84, y - .72, .37, IRON);
        if (terrace) {
          const x = len * .76;
          quad(b, x, x + 4.15, y - .57, y + 1.11, .51, TEAL);
          light(b, sides(p, x + .33, x + 3.72, y + .45, y + 1.07, .59), 'blue', 0x8daac9);
          if (f % 6) {
            for (let bay = 0; bay < 4; bay++) {
              const u = 1.7 + 5.6 * bay;
              light(b, sides(p, u, u + 2.24, y - .49, y - .15, .41), 'blue', 0x84a0bf);
            }
          }
          d.pushQuad(0, p(x, y - .57), p(x + 4.15, y - .57), p(x + 4.15, y - .57, .56),
            p(x, y - .57, .56), IRON);
        }
      }
    }
    if (len > 3) {
      const x0 = end ? len * .52 : core ? len * .58 : edge;
      for (let j = 1; j < count; j += 2) {
        const x = x0 + (len - x0) * j / count;
        quad(d, x, x + .084, plinth, plinth + 3 * pitch, .28, GRAY);
      }
      // The top restaurant is a wide continuous window.
      quad(d, x0, len, last - 1.45, last - 1.34, .45, PALE);
    }
    quad(b, 0, len, last - pitch, last - pitch + .36, .69, STEEL);
    bar(b, 0, len, last - .61, last, 0, .78, IRON);
    light(b, sides(p, .06, len - .06, last - .46, last - .32, .85), 'blue', 0x71a3c4);
  });
  rim(L, rect(-14.1, 1, -.5, 30).map(rot), last, last + .93, TEAL);
  const plant = rect(-13.1, -9.9, 11.32, -.1).map(rot);
  rim(L, plant, last, last + 5.68, TEAL);
  walls(plant, ({ len, quad, bar, p }) => {
    for (let j = 0; j < 6; j++) quad(d, 0, len, last + j * .44, last + j * .44 + .15, .18, STEEL);
    bar(b, 0, len, last + 5.18, last + 5.76, 0, .58, PALE);
    light(b, sides(p, .19, len - .19, last + 4.05, last + 4.96, .19), 'cobalt', 0x7dccff);
  });
  for (const u of [-9, 8]) {
    const [x, z] = rot([u, -4]);
    const y = top - (u < 0 ? 1.1 : 0);
    tube(b, [[x, last + 5, z], [x, y, z]], .114, PALE);
    for (const dir of [-1, 1]) {
      tube(d, [[x + 2 * dir, last + 5.65, z + dir], [x, y - 2.14, z]], .048, STEEL);
      const q = (t, h) => [x + t, h, z + t * dir];
      light(b, [q(-.16, y - .52), q(-.16, y), q(.16, y), q(.16, y - .52)], 'red', 0xee7357);
    }
  }
}

// Both plaza buildings cantilever out over the smaller lobby footprint.
// Use one shared corner for each pair of non-parallel leaning walls.
function plaza(L, { plan, top, levels, last, num }) {
  const { b, d, pane, light, screen } = L;
  const retail = num === 8;
  const lower = plan.map(([x, z]) => retail
    ? [x * .815 - 1.5, z * .776 + 4.7]
    : [x * .874 + 1.8, z * .836 - 4.9]);
  const lobby = lower.map(([x, z]) => [x * .93, z * .95]);
  const floor = retail ? 6.77 : 5.82, step = (last - floor) / (levels - 1);
  frontage(L, lobby, floor, retail ? [2, 7] : [4, 9]);
  slab(b, lower, floor, STEEL, { down: true });
  let first = 0;
  walls(plan, ({ len, p, quad }, i) => {
    const next = (i + 1) % plan.length;
    const base = edge(lower[i], lower[next]);
    const count = Math.max(1, Math.round(len / 1.87));
    if (first + count > 64) first = 0;
    const wall = (t, y, o = 0) => mix(base.p(t * base.len, y, o), p(t * len, y, o), (y - floor) / (last - floor));
    const field = (x, z, y, h, o = 0) => [wall(x, y, o), wall(x, h, o), wall(z, h, o), wall(z, y, o)];
    // Shopfronts and first office storey behind a projecting metal sill.
    const cantilever = retail ? i === 2 || i === 3 : i === 12 || i === 13;
    const stone = retail && i >= 4 && i <= 6;
    const color = cantilever ? 0xe7f2ee : 0xf0f5ff;
    if (stone) {
      b.pushQuad(0, ...field(0, 1, floor, last), CONCRETE);
      pane(b, field(0, 1, floor + 3.2, floor + 6.85, .13), first, first + count, 0, 1, 0xbac9cc);
    } else {
      const h = floor + step;
      pane(b, field(0, 1, floor, h), first, first + count, 0, 1, color);
      const row = retail ? 1 : 0;
      pane(b, field(0, 1, h, last), first, first + count, row, row + levels - 2, color);
    }
    b.pushQuad(0, ...field(0, 1, floor, floor + .4, .22), DARK);
    for (let j = 0; j < count; j++) {
      const t = j / count, u = (j + 1) / count;
      const thickness = (j % 3 ? .10 : .22) / len;
      b.pushQuad(0, ...field(t, t + thickness, floor, last, .24), stone ? BASE : GRAY);
      d.pushQuad(0, wall(t, floor), wall(t, last), wall(t, last, .24), wall(t, floor, .24), IRON);
      if (!stone) {
        d.pushQuad(0, ...field((t + u) * .5, (t + u) * .5 + .066 / len, floor, last, .14), TEAL);
        if ((j + i) % 5 < 2)
          light(b, field(t + .19 / len, u - .10 / len, floor + step - 1.28, floor + step - .57, .09),
            retail ? 'lobby' : 'white', retail ? 0xc4a367 : 0x8a8175);
      }
    }
    for (let j = 1; j < levels; j++) {
      const y = floor + step * j;
      b.pushQuad(0, ...field(0, 1, y - (retail ? .84 : .43), y, .17), PALE);
      d.pushQuad(0, ...field(0, 1, y - (retail ? .96 : .55), y - (retail ? .84 : .43), .24), IRON);
      if (retail) {
        for (const h of [1.93, 4.1, 6.13]) d.pushQuad(0, ...field(0, 1, y - h, y - h + .103, .14), STEEL);
        if (cantilever && j === 2) {
          for (let t = 0; t < 9; t++) {
            const x = t / 9, z = x + .097;
            if (t % 4 !== 1) light(b, field(x, z, y - 3.98, y - 3.6, .18), 'amber', 0xb98452);
            b.pushQuad(0, ...field(x, z, y - 4.33, y - 4, .21), STEEL);
          }
        }
      }
    }
    // A sloping roof edge over a flat service court.
    const roof = ([, z]) => top - (retail ? z + 32.3 : 64.6 - z) * (retail ? .067 : .024);
    const ha = roof(plan[i]), hb = roof(plan[next]);
    screen(b, [p(0, last), p(0, ha), p(len, hb), p(len, last)], first, first + count,
      ha - last, hb - last, stone ? 0xbabfca : 0xe0e5ec);
    const lip = (a, c, o) => [p(0, ha - c, o), p(0, ha - a, o), p(len, hb - a, o), p(len, hb - c, o)];
    b.pushQuad(0, ...lip(0, .37, .18), PALE);
    if (!stone) light(b, lip(.41, .6, .10), 'pearl', retail ? 0xbfb59e : 0x7798aa);
    quad(d, 0, len, last - .1, last + .2, .18, IRON);
    if (cantilever) {
      const n = Math.ceil(len / 8);
      for (let j = 0; j < n; j++) {
        const g = (j + .5) / n;
        tube(b, [wall(g, floor + .35, .42), wall((j + .09) / n, floor + step, .42)], .17, PALE);
        tube(b, [wall(g, floor + .35, .42), wall((j + .91) / n, floor + step, .42)], .17, PALE);
      }
    }
    first += count;
  });
  slab(b, plan, last, GRAY);
  const roof = retail ? rect(-12.2, -15.8, 5, -.34) : rect(6.2, -28, 20.5, 8);
  rim(L, roof, last, last + 1.9, STEEL);
  for (let j = roof[0][1] + .47; j < roof[2][1] - .28; j += .61) {
    const [x, u] = [roof[0][0] + .27, roof[2][0] - .27];
    const pt = (s, v) => [s, last + 1.94, v];
    d.pushQuad(0, pt(x, j), pt(x, j + .28), pt(u, j + .28), pt(u, j), IRON);
  }
  return lobby;
}

export function additional(site) {
  const L = glazing(site);
  const build = site.kind === 'xi' ? xi : site.kind === 'resort' ? hanwha : plaza;
  const pts = build(L, site) || site.plan;
  return { ...L, coll: [{ pts: pts.map(p => p.map(c => +c.toFixed(3))), h: site.top }] };
}
