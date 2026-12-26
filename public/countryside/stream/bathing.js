// Where people bathe in a stream in the hills: the warning board and the post with ring and rope stand all year, the lifeguard's parasol from June to August; in the holidays
// families with mats and pop-up shades.
// Sources: 1 June to 31 August, 9 to 18 h, by two or more guards in turn: calendar.js. Raised platforms of restaurants are left out, see index.js.
// ESTIMATED: which stream, all sizes (board 1.5 by 1 m, shade 2 by 2 m), number and colours of the shades.
import { hash, tint } from '../../nature/kit.js';
import { createHand } from './hand.js';
import { CLOTH, DARK, STEEL, board, chair, coolBox, oneOf, parasol } from './parts.js';
import { fringe } from './reeds.js';

const RED = [.8, .1, .08];
const WHITE = [.94, .94, .92];
const ORANGE = [.94, .4, .08];
const MATS = [[.75, .72, .66], [.3, .45, .62], [.7, .35, .35]];

/** Life ring hanging in a plane that faces +z */
function ring(S, y, z, r, sides = 8) {
  const at = i => {
    const a = i / sides * 2 * Math.PI;
    return [Math.cos(a) * r, y + Math.sin(a) * r, z];
  };
  for (let i = 0; i < sides; i++) S.bar(at(i), at(i + 1), .06, .06, 4, i % 4 ? ORANGE : WHITE);
}

function rescuePost(pen, out) {
  if (!pen.spot(3.2, 0, 0, .5)) return;
  const { far, near } = out;
  for (const x of [-.42, .42]) far.bar([x, -.25, 0], [x, 2, 0], .035, .035, 5, STEEL, 1);
  far.box(0, 1.72, 0, 1, .3, .08, RED, { bottom: true });
  far.box(0, 1.7, .04, .12, .04, .2, STEEL, { bottom: true });
  ring(far, 1.34, .11, .3);
  near.box(.02, .5, .02, .34, .4, .16, ORANGE, { bottom: true }); // bag with the throwing rope
  near.bar([-.42, .9, 0], [.42, .9, 0], .02, .02, 4, STEEL);
  pen.text('구명환', 0, .09, .4, 1.78, .18, WHITE);
  pen.solid(0, 0, .45, 2);
}

function lifeguard(pen, out, duty) {
  if (!pen.spot(5.8, .6, 0, .8)) return;
  parasol(out.far, 0, -.2, 0, RED, { open: duty, high: 2.2, wide: 1.25 });
  out.far.bar([0, -.05, -.2], [0, .12, -.2], .24, .2, 6, DARK, 1); // foot filled with water
  if (duty) {
    chair(out.far, out.near, .1, .35, 0, [.2, .35, .6]);
    out.near.bar([-.55, 0, .2], [-.55, .3, .2], .09, .06, 6, WHITE, 1); // loud hailer on its mouth
  }
}

/** Shade of cloth over crossed poles, open in front, with a mat under it */
function shade(out, seed) {
  const col = oneOf(CLOTH, seed, 1);
  const { far, near } = out;
  const h = 1.35;
  const foot = [[-1, 0, 1], [1, 0, 1], [1, 0, -1], [-1, 0, -1]];
  const tip = [0, h, -.1];
  const mid = foot.map(([x, , z]) => [x * .78, h * .72, z * .78]);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const c = tint(col, 1 - .08 * i);
    far.tri(mid[i], mid[j], tip, c).tri(mid[j], mid[i], tip, tint(c, .7));
    if (!i) continue; // the front stays open
    far.quad(foot[i], foot[j], mid[j], mid[i], c).quad(foot[j], foot[i], mid[i], mid[j], tint(c, .7));
  }
  for (const i of [0, 1]) far.bar(foot[i], mid[i], .02, .02, 3, DARK);
  near.box(0, 0, .2, 1.8, .025, 1.9, oneOf(MATS, seed, 2));
  coolBox(near, .55, -.4, .025, [.2, .42, .6], .3);
}

export function* bathing({ bank, seed }, env, out, { reeds: season, state }) {
  const hand = createHand(env, out, bank);
  const { pen } = hand;
  // the furniture stands in a row on the first level ground
  const row = bank.crest - 1.2;
  const shifted = { ...pen, spot: (u, v, by, r) => pen.spot(u, row + v, by, r) };
  // it is read by who comes to the water, so it looks inland
  if (shifted.spot(0, 0, Math.PI, .8)) {
    board(pen, { w: 1.5, h: 1, foot: .95, col: WHITE, border: RED, rows: [['위험', .27, RED], ['물놀이 위험구역', .17, DARK], ['수심이 깊습니다', .13, DARK]] });
    pen.solid(0, 0, .6, 1.95);
  }
  yield;
  rescuePost(shifted, out);
  yield;
  const guard = state.replace(/\d$/, '');
  if (guard) lifeguard(shifted, out, guard === 'duty');
  const parties = Number(state.at(-1)) || 0;
  for (let i = 0; i < parties; i++) {
    if (!pen.spot(-3.4 - i * 3.3, row - 1 - 1.4 * hash(seed, i, 3), (hash(seed, i, 4) - .5) * .7, 1.35)) continue;
    shade(out, seed + i * 31);
    pen.solid(0, -.4, .7, 1.2);
    yield;
  }
  yield* fringe(env, out, bank, season, [-9, 9], seed, { keep: u => Math.abs(u) > 4, blades: 7 });
}
