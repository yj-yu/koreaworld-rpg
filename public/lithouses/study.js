// The writer's room, put together from things.js in the form of its time: a scholar's room of Joseon (sarang), a room with a heated floor of the 1920s and 1930s
// (ondol), a study with desk and chair, a bookshop, a bedroom. What stands in it beyond that comes from the table (room.things). ESTIMATED: where each thing stands.
import * as I from './things.js';
import { dice } from '../museums/forms.js';
const { PI } = Math;
const TIMBER = [.36, .25, .17], PAPERED = [.92, .88, .77], OILED = [.78, .62, .36], PAPER_GLOW = [.86, .82, .7], WHITE = [.9, .89, .85];
const FLOOR = { sarang: .3, ondol: .3 };

/** Window of lattice and paper with the day behind it, w x h, looking to +z */
export function lattice(F, w, h, n = 5) {
  F.as('glow').box(0, 0, -.02, w, h, .01, PAPER_GLOW).as('wood');
  for (const e of [-1, 1]) F.box(e * w / 2, -.04, 0, .06, h + .08, .06, TIMBER).box(0, e < 0 ? -.04 : h, 0, w, .06, .06, TIMBER);
  F.box(0, 0, 0, .04, h, .05, TIMBER);
  for (let i = 1; i < n * 2; i++) if (i !== n) F.box((i / n / 2 - .5) * w, 0, -.005, .014, h, .025, TIMBER);
  for (let i = 1; i < 8; i++) F.box(0, i / 8 * h, -.005, w, .014, .025, TIMBER);
}

/** The floor, posts and paper of the room; the frame of F is at the rail, -z goes into it */
function shell(F, kind, half, deep) {
  const y = FLOOR[kind] || 0, old = y > 0;
  if (old) F.as('cloth').box(0, 0, -deep / 2 - .1, half * 2, y, deep - .2, OILED).as('wood').box(0, 0, -.18, half * 2, y + .03, .1, TIMBER);
  const posts = old ? [-half + .06, -half / 3, half / 3, half - .06] : [];
  for (const x of posts) F.as('wood').box(x, y, -deep + .05, .13, 2.75, .1, TIMBER);
  if (old) { F.box(0, 2.72, -deep + .07, half * 2, .16, .14, TIMBER).box(0, y, -deep + .04, half * 2, .1, .07, TIMBER); for (const e of [-1, 1]) F.box(e * (half - .04), 2.72, -deep / 2, .1, .16, deep, TIMBER); }
  return y;
}
function onDesk(F, y, kind, things) {
  F.on({ y }, () => {
    if (kind === 'sarang') {
      F.on({ x: .3, z: .02 }, () => I.inkstone(F)).on({ x: -.32, z: -.04 }, () => I.brushes(F)).as('cloth').box(0, 0, .02, .3, .002, .24, [.95, .93, .86]);
      if (things.includes('papers')) F.on({ x: .02, y: .003 }, () => I.threadBooks(F, 1, 3));
      return;
    }
    F.on({ x: -.02, z: -.02, ry: PI }, () => I.papers(F)).on({ x: -.24, z: .04 }, () => I.ink(F));
    if (things.includes('spectacles')) F.on({ x: .22, z: .08 }, () => I.spectacles(F));
  });
}

function floorRoom(F, G, kind, things, y, half, deep) {
  const back = -deep + .2, has = k => things.includes(k), old = kind === 'sarang';
  F.on({ y }, () => {
    F.on({ z: -1.6 }, () => { I.lowDesk(F, old ? { w: 1.02, curled: true } : { w: .86, d: .42, col: [.46, .32, .2] }); onDesk(F, .29, kind, things); });
    F.on({ z: -2.2 }, () => I.cushion(F));
    if (old) F.on({ x: -.92, z: -1.55 }, () => I.oilLamp(F)); else F.on({ x: .34, y: .29, z: -1.66 }, () => { I.paraffin(F, G); });
    if (has('brazier')) F.on({ x: 1.15, z: -1.4 }, () => I.brazier(F));
    if (has('screen')) F.on({ z: back - .02 }, () => I.screen(F, { n: 8 })); else F.on({ y: .55, z: back - .1 }, () => lattice(F, 1.5, 1.35));
    if (has('medicine')) F.on({ x: -half + .24, z: -2, ry: PI / 2 }, () => I.medicine(F));
    if (has('chest')) F.on({ x: -half + .24, z: -1.9, ry: PI / 2 }, () => { I.lowChest(F); F.on({ y: .405, x: .2 }, () => I.whiteJar(F, .26)); });
    if (old) F.on({ x: half - .3, z: back + .12, ry: -PI / 2 }, () => I.openShelves(F));
    else F.on({ x: half - .35, z: back + .15 }, () => { I.lowDesk(F, { w: .5, d: .34, h: .24 }); F.on({ y: .24, x: -.03, z: .02 }, () => { for (let i = 0; i < 6; i++) F.as('cloth').box(.01 * dice(i, 3), i * .024, 0, .15, .022, .21, [[.5, .3, .22], [.68, .6, .44], [.3, .34, .32]][i % 3], { yaw: .2 * dice(i, 1) }); }); });
  });
}
function study(F, things, half, deep) {
  const back = -deep + .28, has = k => things.includes(k);
  if (has('screen')) F.on({ z: back - .02 }, () => I.screen(F, { n: 6 }));
  for (const [x, seed] of has('screen') ? [[-half + .62, 3], [half - .62, 40]] : [[-2.35, 3], [-1.2, 21], [1.2, 40], [2.35, 62]]) F.on({ x, z: back - .1 }, () => I.bookcase(F, { seed }));
  if (!has('screen')) F.on({ y: .95, z: back - .19 }, () => lattice(F, 1.05, 1.2, 4));
  F.on({ z: -1.55 }, () => { I.desk(F); F.on({ y: .745 }, () => { onDesk(F, 0, 'study', things); F.on({ x: -.48, z: -.08 }, () => I.deskLamp(F)); if (has('clock')) F.on({ x: .5, z: -.12, ry: PI - .2 }, () => I.clock(F)); if (has('notebooks')) F.on({ x: .42, z: .08, ry: .3 }, () => I.notebooks(F)); }); });
  F.on({ x: .05, z: -2.15 }, () => I.chair(F));
  if (has('coat')) F.on({ x: -half + .62, z: -1.35, ry: .5 }, () => I.coat(F));
  if (has('tower')) F.on({ x: 1.75, z: -1.2, ry: -.2 }, () => { F.as('wood').box(0, 0, 0, .44, .1, .36, TIMBER); F.on({ y: .1 }, () => I.tower(F, 16500)); });
  if (has('chest')) F.on({ x: half - .28, z: -1.3, ry: -PI / 2 }, () => { I.lowChest(F); F.on({ y: .405 }, () => I.whiteJar(F, .3)); });
  if (has('jar')) F.on({ x: half - .5, z: -1.2 }, () => { I.stool(F); F.on({ y: .465 }, () => I.whiteJar(F, .32)); });
  if (has('flowers')) F.on({ x: half - .5, z: -1.2 }, () => { I.stool(F); F.on({ y: .465 }, () => I.vase(F)); });
}
function shop(F, G, half, deep) {
  for (const [x, seed] of [[-2.55, 3], [-1.4, 21], [1.4, 40], [2.55, 62]]) F.on({ x, z: -deep + .16 }, () => I.bookcase(F, { seed, h: 2.2, n: 4 }));
  for (const e of [-1, 1]) F.on({ x: e * (half - .16), z: -1.75, ry: -e * PI / 2 }, () => I.bookcase(F, { seed: 80 + e, h: 2.2, n: 4, w: 1.5 }));
  F.on({ y: .95, z: -deep + .1 }, () => lattice(F, 1.2, 1.25, 4));
  F.on({ z: -1.45 }, () => {
    F.as('wood').box(0, .08, 0, 2.1, .66, .8, TIMBER, { top: 1.04 }).box(0, .74, 0, 2.25, .035, .9, TIMBER.map(v => v * 1.35));
    for (let i = 0; i < 18; i++) { const c = [[.55, .22, .18], [.85, .78, .6], [.2, .3, .36], [.68, .62, .52], [.3, .36, .24]][Math.floor(5 * dice(i, 2))]; F.as('cloth').box(-.95 + i % 6 * .37, .775, -.27 + Math.floor(i / 6) * .27, .17, .012 + .03 * dice(i, 7), .235, c, { yaw: .12 * (dice(i, 4) - .5) }); }
  });
  F.on({ x: 1.65, z: -2.35 }, () => I.stool(F)).on({ x: -.6, y: .775, z: -1.85 }, () => I.paraffin(F, G));
}
function bedroom(F, half, deep) {
  F.on({ x: -half + .72, z: -deep / 2 - .1 }, () => I.bed(F)).on({ x: .95, z: -deep + .32 }, () => I.screen(F, { n: 10, w: .42, h: 1.6 }));
  F.on({ x: 1.6, z: -1.5, ry: -.5 }, () => { I.lowDesk(F, { w: .8, d: .46, h: .42, col: [.46, .32, .2] }); F.on({ y: .42 }, () => { F.on({ x: -.14, ry: .3 }, () => I.papers(F)); F.on({ x: .22 }, () => I.vase(F)); }); });
  F.on({ x: 2.3, z: -2.2, ry: -.9 }, () => I.chair(F)).on({ y: .9, x: -half + .02, z: -1.7, ry: PI / 2 }, () => lattice(F, 1.1, 1.2, 4));
}

/** things: what else stands there. -> the height of the floor */
export function writersRoom(F, G, { k, things }, { half, deep }) {
  const y = shell(F, k, half, deep);
  if (y) floorRoom(F, G, k, things, y, half, deep); else if (k === 'shop') shop(F, G, half, deep); else if (k === 'bedroom') bedroom(F, half, deep); else study(F, things, half, deep);
  return y;
}
export const wallsOf = k => (FLOOR[k] ? PAPERED : k === 'shop' ? [.72, .62, .48] : WHITE);
