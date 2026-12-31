// The two Y plans have their vertices numbered from different wings.
// Compare the end balconies and twin opening strips with the street views
// by Jasmine Wood (CVU / The Skyscraper Center, buildings 235 and 12160).
import { createLeveled, edge, slab, addBox, tube } from '../leveled-kit.mjs';
import { curtainWall } from './lct-glass.mjs';

const INK = 0x243b50, TRIM = 0xb7c7ce, SILVER = 0x8fa5ae, REVEAL = 0x354f62;
const SERVICE = [38, 62];

export function residence({ plan, letter, levels, top }) {
  const first = letter === 'a';
  const L = createLeveled({ matte: { rough: .43, metal: .24 }, glass: { rough: .2, metal: .36 } });
  const { b, d } = L;
  const base = 32, roof = top - 16.5, floors = levels - 9, step = (roof - base) / floors;
  const at = f => base + (f - 9) * step;
  const { glass, light, finish } = curtainWall(letter, floors);
  const end = first ? [[0, 1], [4, 5], [7, 12]] : [[2, 3], [6, 7], [10, 11]];
  const flanks = first ? [[1, 2, 3, 4], [5, 6, 7], [12, 13, 0]] : [[3, 4, 5, 6], [7, 8, 9, 10], [11, 0, 1, 2]];
  const stairs = first ? 13 : 1;
  const elevations = plan.map(() => top - 9.8);
  // Split and slightly higher blades at the ends. The west faces fold
  // toward the lift core. The deck stays below the light screens.
  end.forEach(([i, j], n) => { elevations[i] = elevations[j] = top - [2.9, 1.8, 0][n]; });

  function face(i, j, tip, sea) {
    const { p, len: w, quad, bar } = edge(plan[i], plan[j]);
    const rect = (x, u, y, h, r = 0) => [p(x, y, r), p(x, h, r), p(u, h, r), p(u, y, r)];
    const mark = (k, a, z, y, h, r, color, shade) => light(k, rect(a, z, y, h, r), color, shade);
    const bays = Math.max(1, Math.round(w / 2.24)), pitch = w / bays;
    const left = (7 * i + (first ? 2 : 11)) % (33 - (tip ? 8 : bays));
    // The plinth uses the surveyed plan up to the terrace. The outer
    // edges remain visible where the tall wings reach past the mall.
    quad(b, 0, w, -9, base, 0, REVEAL);
    for (const y of [6.5, 12, 17.5, 23, 28.5]) quad(b, 0, w, y, y + .52, .13, SILVER);
    if (w > 4) {
      for (let c = 0; c < bays; c++) {
        const x = c * pitch;
        if ((i + c) % 4 === 1) mark(b, x + .16, x + pitch - .16, .6, 5, .1, 0x99a4a2);
        quad(d, x, x + .14, -.4, base, .21, TRIM);
      }
      quad(d, 0, w, 3.3, 3.45, .22, TRIM);
    }
    if (tip) {
      const a = w * .31, z = w - a, inset = sea ? 1.68 : .8;
      // Open notch down the middle, glazed rooms on both sides. The
      // shadow of each projecting slab changes with the viewing angle.
      for (const [x, u, shift] of [[0, a, 0], [z, w, 5]]) {
        glass(b, rect(x, u, base, roof), 0xc5d5df, left + shift, left + shift + 3);
        quad(b, x, u, roof, elevations[i], .04, 0x74939c);
        // Fold the tip back around the opening. Its thickness and the
        // inner cap are visible from the flight camera.
        quad(b, x, u, roof, elevations[i], -.62, REVEAL);
        b.pushQuad(0, p(x, elevations[i], .04), p(x, elevations[i], -.62),
          p(u, elevations[i], -.62), p(u, elevations[i], .04), TRIM);
        quad(b, x, x + .22, base, elevations[i], .14, TRIM);
        quad(b, u - .22, u, base, elevations[i], .14, TRIM);
        for (let k = 1; k <= 3; k++) {
          const t = x + (u - x) * k / 4;
          quad(d, t - .058, t + .058, base, elevations[i], .1, SILVER);
        }
        mark(b, x + .26, u - .26, elevations[i] - .82, elevations[i] - .18, .15, 0x90aebb, 'crown');
      }
      for (const x of [a, z]) b.pushQuad(0, p(x, base), p(x, base, -inset), p(x, elevations[i], -inset), p(x, elevations[i]), REVEAL);
      quad(b, a, z, base, roof + 2, -inset, INK);
      quad(b, w * .49, w * .51, base, roof, -.5, SILVER);
      for (let f = 9; f < levels; f++) {
        const y = at(f), belt = SERVICE.includes(f);
        quad(b, a, z, y, y + .44, .28, belt ? INK : TRIM);
        if (sea) {
          d.pushQuad(0, p(a, y, -inset), p(a, y, .28), p(z, y, .28), p(z, y, -inset), 0x768892);
          quad(d, a, z, y + 1.13, y + 1.26, .22, SILVER);
        }
        if (belt || (f + i) % 17 === 1)
          mark(b, a + .3, w * .47, y + .72, y + step - .5, -inset + .12, 0x788b97);
      }
      for (const f of SERVICE) for (const [x, u] of [[0, a], [z, w]])
        quad(b, x, u, at(f), at(f + 1), .23, INK);
      return;
    }

    const color = i === stairs ? 0xffffff : sea ? 0xb5c9dc : 0xd5e3e9;
    const split = 62 - 9;
    glass(b, rect(0, w, base, at(62)), color, left, left + bays, 0, split);
    const upper = (left + 13) % (33 - bays);
    glass(b, rect(0, w, at(62), roof), color, upper, upper + bays, split);
    const topAt = (s, dy, r) => p(s, elevations[i] + (elevations[j] - elevations[i]) * s / w + dy, r);
    const band = (y0, y1, r) => [topAt(0, y0, r), topAt(0, y1, r), topAt(w, y1, r), topAt(w, y0, r)];
    b.pushQuad(0, p(0, roof), topAt(0, 0, 0), topAt(w, 0, 0), p(w, roof), 0x617f89);
    b.pushQuad(0, ...band(-.36, 0, .16), TRIM);
    light(b, band(first ? -4.8 : -6.9, -.5, .1), 0x718f9c, 'crown');
    b.pushQuad(0, topAt(0, 0, .16), topAt(w, 0, .16), topAt(w, 0, -.49), topAt(0, 0, -.49), TRIM);
    b.pushQuad(0, ...band(-3.52, -2.92, .13), 0x486879);
    quad(b, 0, Math.min(w, .34), base, elevations[i], .28, SILVER);
    for (let k = 1; k < bays; k++) {
      const t = k * pitch;
      d.pushQuad(0, p(t, base, .13), topAt(t, -.28, .19), topAt(t + .1, -.28, .19), p(t + .1, base, .13), 0x879eae);
    }
    if (w < 8) return;
    // Individual openings in the service storeys, not continuous belts.
    for (const f of [38, 62, levels - 2]) {
      const y = at(f);
      for (const c of [.28, .5, .72]) {
        const x = c * w;
        quad(b, x - 1.9, x + 1.9, y + .36, y + step - .42, .18, INK);
        if (c !== .5 && (sea || i === stairs))
          mark(b, x - 1.5, x + 1.5, y + .48, y + 1.35, .24, 0x60797f, 'cool');
      }
    }
    if (i === stairs) for (const c of [.34, .65]) {
      const x = w * c;
      quad(b, x - 1.56, x + 1.56, at(9), at(levels - 4), .15, 0x475f71);
      for (let f = 9; f < levels - 4; f++) {
        if (SERVICE.includes(f)) continue;
        const y = at(f);
        quad(b, x - 1.5, x + 1.5, y + .53, y + 2.01, .22, INK);
        if (c < .5 || f % 4 !== (first ? 1 : 2))
          mark(b, x - 1.41, x + 1.41, y + .59, y + (c > .5 ? 1.22 : 1.66), .27, 0x515d66);
        quad(d, x - 1.54, x + 1.54, y + .32, y + .54, .43, TRIM);
      }
    }
    if (i === stairs || sea) bar(d, .22, .58, -.45, base, 0, .47, TRIM);
  }
  for (const [n, [i, j]] of end.entries()) face(i, j, true, n === 2);
  for (const [n, side] of flanks.entries()) for (let i = 1; i < side.length; i++)
    face(side[i - 1], side[i], false, n === 2);

  slab(b, plan, roof, 0x566771);
  addBox(b, -6, 5, roof, roof + 4.5, -7, 3, REVEAL);
  for (let i = -4; i <= 3; i += 3) {
    addBox(d, i - 1, i + 1, roof + 4.5, roof + 5.6, -6, .4, SILVER);
    for (const z of [-4.55, -1.3]) addBox(d, i - .75, i + .75, roof + 5.6, roof + 5.78, z - .76, z + .76, INK);
  }
  // The little raised round platform is visible in silhouette over the core.
  const y = top - 1.15, ring = [];
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    ring.push([Math.cos(a) * 6, Math.sin(a) * 6 - 2]);
  }
  slab(b, ring, y, 0x85999d);
  for (let i = 0; i < ring.length; i++) {
    const side = edge(ring[i], ring[(i + 1) % ring.length]);
    side.quad(b, 0, side.len, y - .66, y, 0, INK);
    side.quad(d, 0, side.len, y - .18, y, .04, TRIM);
    const [x, z] = ring[i], [u, v] = ring[(i + 1) % ring.length];
    d.pushQuad(0, [x * .74, y + .04, (z + 2) * .74 - 2], [x * .79, y + .04, (z + 2) * .79 - 2],
      [u * .79, y + .04, (v + 2) * .79 - 2], [u * .74, y + .04, (v + 2) * .74 - 2], TRIM);
  }
  for (const x of [-3, 3]) for (const z of [-5, 1]) tube(b, [[x, roof + 4.5, z], [x, y, z]], .28, TRIM, { sides: 4 });
  for (const x of [-3, 3]) {
    for (const z of [-5, 1]) tube(b, [[x, roof + 4.5, z], [x, y - .55, -4 - z]], .18, SILVER, { sides: 3 });
    tube(b, [[x, y - .46, -7], [x, y - .46, 3]], .32, SILVER, { sides: 4 });
  }
  return { L, finish };
}
