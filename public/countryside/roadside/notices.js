// Boards for public notices (현수막 게시대) at the road near villages: a low steel frame with cloth banners one above the other. Seoul's own are in
// public/props-ext/banner-boards.js and stand on pavements only; these stand on the verge where there is none.
// Texts are of the season and made up in general words, see calendar.js. ESTIMATED: place, size (6 m banners of 0.55 m, four rows), colours.
import { beside, local } from './lines.js';
import { noticesOn } from './calendar.js';
import { STEEL, letters, oblong, plate, post } from './signs.js';

const ROWS = 4;
const HALF = 3.15; // metres from the middle to a post
const FOOT = .75;
const PITCH = .64;
const OFF = 2.6;
const VILLAGE = 700;
// cloth and ink
const CLOTH = [[[.95, .95, .93], [.75, .08, .08]], [[.98, .86, .2], [.1, .1, .12]], [[.93, .95, .97], [.05, .2, .5]], [[.16, .45, .3], [.96, .96, .92]], [[.16, .36, .62], [.97, .97, .95]]];

const spots = q => [-HALF, 0, HALF].map(a => local(q.x, q.z, q.yaw, a, 0));

export function find(env, s, region, draw) {
  const [road] = s.roads;
  const p = road.S[road.at[road.at.length >> 1]];
  if (!env.villages.near(p.x, p.z, VILLAGE).length) return null;
  for (const side of draw(70) < .5 ? [1, -1] : [-1, 1]) {
    const q = beside(p, road.half + OFF, side);
    if (spots(q).every(([x, z]) => env.free(x, z, 1.1) && Math.abs(env.H(x, z) - env.H(q.x, q.z)) < .7)) return { x: q.x, z: q.z, yaw: q.yaw, r: HALF + .6, pick: draw(71) };
  }
  return null;
}

/** Texts and colours of the rows from the top: three or four different notices of the day */
export function rowsOf(day, pick) {
  const [first, ...rest] = noticesOn(day); // the notice of the season hangs on every board
  const turn = Math.floor(pick * rest.length);
  const texts = [first, ...rest.slice(turn), ...rest.slice(0, turn)];
  const n = Math.min(texts.length, pick < .4 ? ROWS - 1 : ROWS);
  const dye = Math.floor(pick * CLOTH.length);
  return Array.from({ length: n }, (_, i) => ({ text: texts[i], cloth: CLOTH[(dye + i) % CLOTH.length] }));
}

export function* build(site, env, out) {
  const at = spots(site);
  if (!at.every(([x, z]) => env.free(x, z, .5))) return;
  const { far, near } = out;
  const y = Math.max(...at.map(([x, z]) => env.H(x, z)));
  const top = FOOT + ROWS * PITCH;
  far.at(site.x, y, site.z, site.yaw);
  near.at(site.x, y, site.z, site.yaw);
  for (const x of [-HALF, HALF]) {
    post(far, top + .15, { x, r: .06, deep: 1.1 });
    near.box(x, -.95, 0, .4, 1.05, .4, [.6, .59, .56]); // footing
    const [sx, sz] = local(site.x, site.z, site.yaw, x, 0);
    out.solid(sx, sz, .2, y + top);
  }
  for (let i = 0; i <= ROWS; i++) (i % ROWS ? near : far).bar([-HALF, FOOT + i * PITCH, 0], [HALF, FOOT + i * PITCH, 0], .03, .03, 4, STEEL);
  yield;
  for (const [i, { text, cloth }] of rowsOf(env.day, site.pick).entries()) {
    const foot = top - (i + 1) * PITCH + .05;
    plate(far, oblong(HALF * 2 - .25, .55, 0, foot + .275), .1, cloth[0], { back: cloth[0] });
    letters(out, text, site, { b: .1, half: HALF - .4, y: y + foot + .1, h: .36, col: cloth[1] });
  }
}
