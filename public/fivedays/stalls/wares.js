// Hardware and farm tools, boots and rubber shoes, pots and pans, baskets and brooms: what a farm needs and the shop in the village no longer has.
// ESTIMATED: what lies there and in which order.
import { hash, tint } from '../../nature/kit.js';
import { STEEL, WOOD, counter, pick, sheet, tag, tub, varied } from './parts.js';

const IRON = [.3, .31, .33];

/** A tool that lies on the sheet: handle towards the customers, blade at the back */
const TOOLS = {
  homi(S, x, z) { // hand hoe
    S.bar([x, .05, z + .2], [x, .05, z + .02], .02, .017, 4, WOOD, 1).bar([x, .05, z + .02], [x + .02, .09, z - .14], .008, .008, 3, IRON);
    S.tri([x + .02, .09, z - .14], [x - .08, .04, z - .16], [x + .12, .04, z - .2], IRON).tri([x + .02, .1, z - .14], [x + .12, .05, z - .2], [x - .08, .05, z - .16], IRON);
  },
  sickle(S, x, z) {
    S.bar([x, .05, z + .22], [x, .05, z - .06], .018, .018, 4, WOOD, 1);
    const arc = [[0, -.06], [.03, -.16], [.12, -.23], [.24, -.24]];
    for (let i = 1; i < arc.length; i++) S.quad([x + arc[i - 1][0], .05, z + arc[i - 1][1]], [x + arc[i][0], .05, z + arc[i][1]], [x + arc[i][0], .05, z + arc[i][1] - .035], [x + arc[i - 1][0], .05, z + arc[i - 1][1] - .035], STEEL);
  },
  spade(S, x, z) { S.bar([x, .05, z + .42], [x, .05, z - .12], .02, .02, 4, WOOD, 1).box(x, .03, z - .27, .2, .03, .28, IRON, { taper: .9 }); },
  hammer(S, x, z) { S.bar([x, .04, z + .16], [x, .04, z - .1], .014, .016, 4, WOOD, 1).box(x, .02, z - .13, .14, .05, .05, IRON); },
  gloves(S, x, z, seed) { for (let i = 0; i < 3; i++) S.box(x, .02 + i * .04, z, .14, .035, .26, i ? [.93, .92, .88] : pick([[.8, .24, .2], [.24, .44, .7]], seed), { yaw: i * .1 }); },
  rope(S, x, z, seed) { S.bar([x, .02, z], [x, .1, z], .13, .12, 8, pick([[.3, .5, .72], [.86, .7, .2], [.3, .56, .36]], seed), 1); },
};
const NAMES = Object.keys(TOOLS);

export function hardware(h, { goods }) {
  const { far, near, seed, solid } = h;
  sheet(h, [.26, .4, .5], 2.6, 1.5, .25);
  for (let i = 0; i < 12; i++) {
    if (goods < 2 && hash(seed, i, 56) < .3) continue;
    TOOLS[NAMES[(seed + i) % NAMES.length]](near, (i % 6 - 2.5) * .42, i < 6 ? .62 : .02, seed + i);
  }
  far.box(-.6, .02, .3, 1, .04, 1, tint(IRON, 1.2)).box(.6, .02, .3, 1, .05, 1, tint(WOOD, .9));
  // rakes and hoes with long handles lean against a rail
  near.bar([-1.2, .95, -.62], [1.2, .95, -.62], .025, .025, 4, STEEL);
  for (let i = 0; i < 7; i++) near.bar([(i - 3) * .34, 0, -.4], [(i - 3) * .34, 1.55, -.68], .018, .018, 4, varied(WOOD, seed, i), 1);
  far.box(0, 1.2, -.68, 2.2, .3, .06, IRON, { bottom: true });
  tag(h, pick(['호미, 낫', '농기구', '철물'], seed), .4, .5, .95);
  solid(0, .1, .7, .3);
}

const BOOTS = [[.16, .2, .3], [.2, .36, .24], [.55, .14, .16], [.14, .14, .15], [.7, .3, .46], [.9, .9, .88]];
export function shoes(h, { month, goods }) {
  const { far, near, seed } = h;
  const top = counter(h, [.32, .36, .44], { d: 1, high: .56 });
  const furry = month > 10 || month < 4;
  for (let i = 0; i < 18; i++) {
    if (goods < 2 && hash(seed, i, 57) < .3) continue;
    const [x, z] = [(i % 6 - 2.5) * .4, .44 - Math.floor(i / 6) * .32];
    const col = BOOTS[(seed + i) % BOOTS.length];
    for (const e of [-.06, .06]) {
      near.box(x + e, top, z, .09, .07, .25, col);
      if (i > 11) near.box(x + e, top + .07, z - .07, .085, .22, .11, col); // boots at the back
      else if (furry) near.box(x + e, top + .07, z - .06, .1, .035, .13, [.86, .8, .7]);
    }
  }
  far.box(0, top, .12, 2.36, .08, .9, tint(BOOTS[seed % BOOTS.length], .9), { top: [.34, .3, .32] });
  far.box(0, top, -.22, 2.3, .26, .2, [.24, .26, .3]);
  tag(h, furry ? '털신, 장화' : '고무신, 장화', 0, top + .4, .6);
}

const CLAY = [[.34, .2, .14], [.44, .28, .18], [.26, .17, .13]];
/** Jar with a belly and a lid */
function jar(S, x, z, r, high, col, drop) {
  const P = [[0, .7], [.35, 1], [.75, .92], [1, .62]];
  for (let i = 1; i < P.length; i++) S.bar([x, i === 1 ? -drop : P[i - 1][0] * high, z], [x, P[i][0] * high, z], P[i - 1][1] * r, P[i][1] * r, 6, col);
  S.bar([x, high, z], [x, high + r * .22, z], r * .72, r * .3, 6, tint(col, 1.2), 1);
}
export function pots(h, { goods }) {
  const { far, near, seed, drop, solid } = h;
  const n = goods === 2 ? 7 : 4;
  for (let i = 0; i < n; i++) {
    const r = .15 + .13 * hash(seed, i, 58);
    const [x, z] = [(i % 4 - 1.5) * .64, i < 4 ? -.3 : .32];
    jar(i < 2 ? far : near, x, z, r, r * 2.3, CLAY[(seed + i) % 3], drop);
    solid(x, z, r, r * 2);
  }
  for (let i = 0; i < 5; i++) { // earthen bowls, tin kettles
    const x = (i - 2) * .42;
    near.bar([x, 0, .8], [x, .11, .8], .08, .13, 8, i % 2 ? [.84, .74, .34] : CLAY[2]).bar([x, .11, .8], [x, .14, .8], .13, .05, 8, i % 2 ? [.9, .82, .44] : tint(CLAY[2], 1.3), 1);
  }
  tag(h, pick(['옹기', '뚝배기', '항아리'], seed), 1.05, .5, .5);
}

const BAMBOO = [.8, .68, .42];
const PLASTIC = [[.82, .22, .2], [.2, .46, .7], [.26, .58, .36], [.9, .74, .2], [.86, .46, .62]];
export function baskets(h, { goods }) {
  const { far, near, seed, solid } = h;
  for (let i = 0; i < 6; i++) {
    const x = (i % 3 - 1) * .74;
    const z = i < 3 ? -.2 : .45;
    const col = i < 3 ? varied(BAMBOO, seed, i) : pick(PLASTIC, seed + i);
    const n = goods === 2 ? 4 : 2;
    for (let k = 0; k < n; k++) tub(k ? near : far, x, k * .09, z, .27, .16, tint(col, .9 + .06 * k), tint(col, .6), k ? 9 : 6);
    solid(x, z, .27, .5);
  }
  for (let i = 0; i < 5; i++) { // brooms and flat winnows stand at the back
    const x = (i - 2) * .46;
    near.bar([x, .2, -.72], [x, 1.35, -.82], .014, .014, 4, WOOD, 1).bar([x, 0, -.7], [x, .42, -.74], .15, .03, 6, varied([.72, .58, .34], seed, i));
  }
  far.box(0, .5, -.86, 2.1, .5, .05, tint(BAMBOO, .9), { bottom: true });
  tag(h, pick(['소쿠리', '대바구니', '빗자루'], seed), 0, .62, .78);
}
