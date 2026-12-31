import { sillaCrown } from '../shapes/gold.js';
import { standing } from '../shapes/figures.js';
import { rise } from './plan.js';
import { dice } from '../forms.js';

const wood = [.38, .257, .176], felt = [.29, .265, .23], ivory = [.925, .894, .819];
const black = [.125, .125, .129], rim = [.31, .27, .237], light = [1, .89, .72];
const glaze = [[.48, .68, .612], [.712, .736, .643], [.89, .9, .87]];
const earthen = [[.576, .346, .215], [.472, .455, .429], [.64, .525, .402]];

// A small group of related vessels, from narrow-necked maebyeong to open bowls.
function vessel(F, k, ceramic) {
  const h = .32 + .28 * dice(k, 2), r = .135 + .058 * dice(k, 3);
  const profile = [
    [[.46, 0], [.47, .06], [.65, .35], [.98, .66], [1, .76], [.87, .87], [.22, .95], [.24, 1]],
    [[.46, 0], [.46, .04], [.82, .2], [.99, .45], [.99, .61], [.86, .78], [.38, .94], [.4, 1]],
    [[.39, 0], [.39, .09], [.51, .13], [.84, .24], [1, .34]],
    [[.38, 0], [.84, .26], [.91, .44], [.79, .56], [.26, .69], [.21, .95], [.3, 1]],
  ][k % 4];
  const [lip, top] = profile.at(-1);
  const tone = (ceramic ? glaze : earthen)[k % 3];
  F.as(ceramic ? 'jade' : 'clay').lathe([...profile, [lip * .88, top], [lip * .75, top * .85], [0, top * .42]].map(([x, y]) => [x * r, y * h]), tone, { seg: 18 });
  if (k % 4 === 0) for (const y of [.759, .78]) F.lathe([[r, y * h], [r * 1.003, (y + .012) * h]], rim, { seg: 18 });
}

function display(F, G, c) {
  const { level, side, k } = c;
  const scroll = level === 1 && side < 0;
  const special = level === 0 && side < 0 && k === 1;
  const statue = level === 2 && side < 0 && -c.z === 34;
  F.as('plain').box(0, 0, 0, 3.14, .17, 1.17, black);
  F.box(0, .17, 0, 3.4, .56, 1.35, felt);
  F.box(0, .73, 0, 3.4, .06, 1.35, ivory);
  F.box(0, 2.47, 0, 3.4, .16, 1.35, black);
  F.box(0, .78, -.66, 3.4, 1.7, .033, black);
  F.as('glow').box(0, 2.45, 0, 3.15, .025, .5, light);
  for (const sign of [-1, 1]) for (const front of [-1, 1]) F.as('plain').box(1.683 * sign, .78, .65 * front, .034, 1.69, .036, rim);
  G.box(0, .79, 0, 3.35, 1.68, 1.3, ivory);
  if (scroll) {
    for (const sign of [-1, 1]) {
      F.as('cloth').box(.73 * sign, .857, -.41, 1.16, 1.53, .08, wood);
      F.box(.73 * sign, .925, -.36, 1.02, 1.38, .03, ivory);
    }
    return;
  }
  if (statue) {
    F.on({ y: .79 }, () => standing(F, { h: 1.36 }));
    return;
  }
  if (special) {
    F.as('cloth').box(0, .79, 0, 1.36, .25, .8, black);
    F.on({ y: 1.04 }, () => sillaCrown(F, { h: .44, d: .22 }));
    return;
  }
  for (let j = -1; j <= 1; j++) {
    const h = j ? .037 : .214;
    F.as('plain').box(j * .986, .79, 0, .78, h, .65, ivory);
    F.on({ x: j * .986, y: .79 + h }, () => vessel(F, k * 5 + j + 1, level !== 0 || side > 0));
  }
}

export function* exhibits(P, S, F, G) {
  S.in(1);
  for (const c of P.cases) {
    const pose = { ...c, ry: -c.side * Math.PI / 2 };
    S.in(2);
    F.on(pose, () => G.on(pose, () => display(F, G, c)));
    S.in(1);
    F.as('plain').box(c.x, c.y + 5.32, c.z, .082, .115, 4.6, black);
    for (const offset of [-1, 0, 1]) {
      F.box(c.x, c.y + 5.12, c.z + offset, .2, .23, .24, black);
      F.as('glow').box(c.x, c.y + 5.1, c.z + offset, .15, .026, .17, light).as('plain');
    }
    yield;
  }
  // The two figures stand free of glass against a dark earthen wall.
  // Thousands of fine hanging rods read as points of light from below.
  S.in(3);
  F.as('wood').box(-24.3, rise, -84.5, 6.72, .46, 2.5, [.68, .466, .268]);
  F.as('plain').box(-24.3, rise + .41, -84.5, 6.77, .05, 2.52, [.82, .62, .397]);
  for (const dir of [-1, 1]) {
    // Sloping earthen walls narrow toward the ceiling and catch the warm wash.
    const x = -23.5 + dir * 5.28, u = x - dir * .74;
    F.quad([x,rise,-79],[x,rise,-90.8],[u,rise+5.32,-90.8],[u,rise+5.32,-79],wood);
  }
  F.box(-23.5, rise + 5.28, -78, 10.8, .17, 26, black);
  for (let j = 0; j < 27; j++) for (let k = 0; k < 51; k++) {
    const x = -28.65 + j * .396, z = -65.8 - k * .49;
    const h = rise + 4.85 + Math.sin(x * .8 + z * .52) * .16;
    F.as('plain').quad([x,h,z],[x+.014,h,z],[x+.014,rise+5.3,z],[x,rise+5.3,z],wood);
    if (dice(k,j) > .36) F.as('glow').quad([x,h,z],[x+.032,h,z],[x+.032,h,z+.032],[x,h,z+.032], [.79,.64,.51]);
  }
}
