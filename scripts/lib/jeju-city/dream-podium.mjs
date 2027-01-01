import { signText } from '../hangul-mesh.mjs';
import { edge, slab } from '../leveled-kit.mjs';
import { deck, lobby, pane, sea, steel, core, white } from './dream-glass.mjs';
import { podium, low } from './nohyeong.mjs';

const basalt = 0x54585d, bronze = 0xbb9361;
const run = (p, i) => edge(p[(i + 1) % p.length], p[i]);

function doors(L, e) {
  const { b, d } = L, { bar, quad, p } = e;
  const from = 24.66, width = 14.4, to = from + width;
  for (let j = 0; j < 8; j++) {
    const x = from + j * width / 8, y = x + width / 8;
    L.foyer(b, pane(e, x, y, -1.34, 5.44, .24), j === 0 || j === 7 ? 6 : 1);
    quad(d, x + .08, y - .03, 3.1, 3.26, .4, bronze);
    bar(d, x, x + .13, -1.14, 5.08, .27, .47, bronze);
    const a = j % 2 ? x + .27 : y - .18;
    bar(d, a, a + .06, .38, 1.42, .32, .62, white);
  }
  bar(b, from - 3.1, to + 3.1, 5.17, 5.79, .3, 6.51, basalt);
  bar(b, from - 3.1, to + 3.1, 5.68, 5.85, .4, 6.65, bronze);
  // Read the entrance from the north. A visitor facing south sees
  // east on the left. Use the same lit stroke atlas as the canopy.
  const centre = from + width / 2;
  bar(b, centre - 5.9, centre + 5.9, 5.79, 7.94, 6.18, 6.46, core);
  quad(b, centre + 5.9, centre - 5.9, 5.79, 7.94, 6.18, steel);
  const strokes = {
    pushQuad(_, a, b, c, q, hex) { L.light(d, [a, b, c, q], 'white', hex); },
  };
  signText(strokes, (x, h, v) => p(centre - x, h, v), '제주 드림타워', 0, 6.17, 1.41, { d: 6.53 });
  for (const a of [from - 1.24, to + .42]) {
    bar(b, a, a + .82, -1.39, 5.24, .12, 1.17, steel);
    L.light(b, pane(e, a + .27, a + .55, .45, 4.36, 1.23), 'white');
  }
  L.light(b, pane(e, from - 2.89, to + 2.89, 5.31, 5.49, 6.62), 'lobby');
  for (let k = 0; k < 12; k++) {
    const x = from + width * (k + .5) / 12;
    L.light(d, [p(x, 5.1, 1.4), p(x + .18, 5.1, 1.4), p(x + .18, 5.1, 5.86), p(x, 5.1, 5.86)], 'white');
  }
}

// The north entrance is below the west screen. The street rises
// around the bend, exposing less of the glass and stone basement.
function street(L, e, i) {
  const { b, d } = L, { len, quad, bar } = e;
  const front = i === 27 || i <= 6 || i >= 22;
  const n = Math.max(1, Math.round(len / (front ? 3.36 : 4.83)));
  quad(b, 0, len, -4.25, lobby, -.06, front ? core : basalt);
  if (front) {
    for (let j = 0; j < n; j++) {
      const a = j * len / n, c = (j + 1) * len / n;
      const shade = i < 6 || i === 27 ? (i + j) % 5 : 6;
      L.foyer(b, pane(e, a, c, -1, lobby), shade);
      const main = j % 3 === 0 && i !== 27;
      if (main) bar(b, a, a + .57, -1, lobby, .03, .42, steel);
      else quad(b, a, a + .15, -1, lobby, .13, steel);
      quad(d, (a + c) * .5, (a + c) * .5 + .086, -.67, lobby, .161, core);
      quad(d, a, c, 8.72, 8.89, .148, core);
      quad(d, a, c, 5.87, 6.16, .135, core);
    }
    if (i === 27) doors(L, e);
  } else {
    for (let j = 0; j < n; j++) {
      const a = j * len / n + .22, c = (j + 1) * len / n - .22;
      L.foyer(b, pane(e, a, c, 3.56, 12.16, .044), 5);
      quad(d, a, c, 9.25, 9.57, .17, basalt);
    }
  }
  quad(b, 0, len, lobby - .62, lobby, .32, basalt);
  if (front) L.light(b, pane(e, .06, len - .06, lobby - .64, lobby - .47, .52), 'lobby');
}

function mass(L, e, i) {
  const { b, d } = L, { len, quad } = e;
  if (i >= 18 && i <= 25) {
    // The east tower continues in blue glass to the entrance.
    const n = Math.max(2, Math.round(len / 2.64)), x = 3 * (i - 18);
    L.pane(b, pane(e, 0, len, lobby, deck), x, x + n, 0, 14, 0xc8dedc);
    for (let j = 0; j < n; j++) quad(d, j * len / n, j * len / n + .149, lobby, deck, .16, steel);
    for (let j = 0; j < 14; j++) {
      const z = lobby + j * (deck - lobby) / 14;
      quad(d, 0, len, z, z + .346, .19, sea);
    }
  } else {
    // Strips of slate between the parking floors on the uphill side.
    quad(b, 0, len, lobby, deck, 0, 0xaaa9a5);
    for (let j = 0; j < 5; j++) {
      const z = lobby + j * 8.9;
      quad(b, .23, len - .23, z + 2.01, z + 7.32, .082, j % 2 ? core : sea);
      if (len > 7 && j % 2 === 1) L.foyer(d, pane(e, .71, len - .71, z + 5.93, z + 6.83, .15), 6);
      quad(b, 0, len, z + 7.06, z + 7.67, .31, white);
      if (len > 6) {
        for (let u = z + 2.5; u < z + 7; u += 1.38) quad(d, .31, len - .31, u, u + .22, .22, steel);
      }
    }
    L.foyer(b, pane(e, .17, len - .17, 57.4, 61.34, .14), 5);
  }
  quad(b, 0, len, deck - .44, deck + .98, .35, white);
}

export function base(L) {
  const { b, d } = L;
  for (const i of low.keys()) street(L, run(low, i), i);
  slab(b, podium, lobby, basalt, { down: true });
  slab(b, podium, deck, 0xaaa694);
  const faces = [6, 5, 4, 3, 2, 1, 0, 27];
  const span = faces.reduce((s, i) => s + run(podium, i).len, 0);
  let u = .3;
  for (const i of faces) {
    const e = run(podium, i), { len, quad, bar } = e;
    const v = u + len * 63.4 / span;
    L.screen(b, pane(e, 0, len, lobby, 57.44), u, v, 50.8, 50.8, 0xffffff);
    u = v;
    quad(b, 0, len, lobby - .21, lobby + .28, .12, white);
    quad(b, 0, len, 57.36, deck, -.14, sea);
    L.foyer(b, pane(e, 0, len, 57.42, deck, -.06), 6, 0x98e1df);
    for (let s = .17; s < len; s += 2.03) quad(d, s, s + .104, 57.37, deck, .144, steel);
    bar(b, 0, len, 57.19, 57.77, -.19, .57, white);
    quad(b, 0, len, deck - .46, deck + .44, .22, white);
    quad(b, len, 0, deck - .18, deck + .44, -.21, white);
    quad(b, 0, len, deck + .43, deck + 1.42, .035, 0x99b7b1);
    if (i < 5 || i === 27) L.light(b, pane(e, 0, len, 57.72, 57.92, .6), 'white');
  }
  for (const i of podium.keys()) if (!faces.includes(i)) mass(L, run(podium, i), i);
}
