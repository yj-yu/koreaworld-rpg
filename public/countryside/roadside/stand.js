// Farmers' stands at the road (직판장): a hut with a hipped roof that stays all year, or pipes with an awning that are only there in the season of the crop.
// What is sold where and when, with the sources, is in crops.js. By night a tarpaulin lies over the crates; out of season the hut is bare.
// ESTIMATED: which stretch has a stand, its measures (counter 3 m, hut 4.4 by 3.4 m), colours, the board that announces it 8 m before.
import { hash } from '../../nature/kit.js';
import { beside, local, towards } from './lines.js';
import { boardOf, cropsOf, onSale, CROPS } from './crops.js';
import { openHour } from './calendar.js';
import { LAYER, RED, WHITE, YELLOW, letters, oblong, plate, post } from './signs.js';
import { braids, lay, onGround, pot } from './goods.js';

const OFF = 3.4; // metres from the edge of the road to the middle
const AHEAD = 8;
const LEVEL = .7; // metres the ground may rise or fall under it
const COUNTER = [[-.5, .72, .78], [.5, .72, .78], [-1.35, .72, .78], [1.35, .72, .78]]; // middle of a crate: x, height, z
const SHELF = [[-.95, 1, .22], [0, 1, .22], [.95, 1, .22]];
const CORNERS = [[-1.9, 1.35], [1.9, 1.35], [1.9, -1.35], [-1.9, -1.35]];
const THATCH = [.62, .53, .35];
const TILE = [.42, .27, .2];
const WOOD = [.52, .4, .27];
const PIPE = [.7, .72, .73];
const TARP = [.16, .38, .66];
const AWNING = [[.16, .42, .72], [.82, .2, .16], [.16, .5, .3]];
const PANELS = [[.86, .18, .14], [.97, .8, .15], [.2, .55, .3], [.18, .4, .75]];

export function find(env, s, region, draw) {
  const known = cropsOf(region);
  if (!known.length) return null;
  const sold = onSale(region, env.day, draw(1));
  const crop = sold || known[Math.floor(draw(4) * known.length)];
  const hut = draw(2) < .45;
  if (!sold && !hut) return null;
  const [road] = s.roads;
  for (const share of [.5, .2, .8]) {
    const p = road.S[road.at[Math.floor(share * (road.at.length - 1))]];
    for (const side of draw(3) < .5 ? [1, -1] : [-1, 1]) {
      const q = beside(p, road.half + OFF, side);
      const flat = CORNERS.every(([a, b]) => { const c = local(q.x, q.z, q.yaw, a, b); return Math.abs(env.H(...c) - env.H(q.x, q.z)) < LEVEL; });
      if (!flat || !env.free(q.x, q.z, 2.8)) continue;
      const ahead = beside({ x: p.x - p.ux * side * AHEAD, z: p.z - p.uz * side * AHEAD, ux: p.ux, uz: p.uz }, road.half + 1.2, side);
      return {
        x: q.x, z: q.z, yaw: q.yaw, r: AHEAD + 1.8, hut, sold, crop,
        name: boardOf(region, crop), board: { x: ahead.x, z: ahead.z, yaw: towards(p, side) }, seed: Math.floor(draw(5) * 1000),
      };
    }
  }
  return null;
}

/** Hipped roof with its underside: eaves at e, ridge at r */
function roof(S, e, r, col) {
  const [a, b, c] = [2.3, 1.75, .95];
  S.quad([-a, e, b], [a, e, b], [c, r, 0], [-c, r, 0], col);
  S.quad([a, e, -b], [-a, e, -b], [-c, r, 0], [c, r, 0], col);
  S.tri([a, e, b], [a, e, -b], [c, r, 0], col);
  S.tri([-a, e, -b], [-a, e, b], [-c, r, 0], col);
  S.quad([-a, e, -b], [a, e, -b], [a, e, b], [-a, e, b], WOOD);
}

function hut(far, near, site) {
  for (const [x, z] of CORNERS) far.bar([x, -.6, z], [x, 2.4, z], .08, .07, 6, WOOD);
  roof(far, 2.35, 3.35, site.seed % 3 ? TILE : THATCH);
  for (const z of [-1.35, 1.35]) near.box(0, 2.18, z, 3.9, .12, .1, WOOD, { bottom: true });
  plate(far, oblong(2.7, .5, 0, 2.62), 1.82, YELLOW, { back: YELLOW });
}

/** Awning on pipes, higher at the road, with a striped flap along its front */
function awning(far, near, site) {
  const col = AWNING[site.seed % AWNING.length];
  const [front, back] = [2.55, 2.1];
  for (const [x, z] of CORNERS) far.bar([x, -.6, z], [x, z > 0 ? front - .07 : back - .02, z], .04, .04, 4, PIPE);
  const [a, zf, zb] = [2.05, 1.6, -1.5];
  far.quad([-a, front, zf], [a, front, zf], [a, back, zb], [-a, back, zb], col);
  far.quad([-a, back - LAYER, zb], [a, back - LAYER, zb], [a, front - LAYER, zf], [-a, front - LAYER, zf], col);
  const n = 8;
  for (let i = 0; i < n; i++) {
    const x = -a + (i + .5) * 2 * a / n;
    plate(near, oblong(2 * a / n, .24, x, front - .12), zf, i % 2 ? WHITE : col, { back: i % 2 ? WHITE : col });
  }
  plate(far, oblong(2.7, .5, 0, front + .28), zf + .02, YELLOW, { back: YELLOW });
}

/** Garden parasol over the seat beside the stand */
function parasol(far, near, x, y, z) {
  far.bar([x, y - .2, z], [x, y + 2.35, z], .03, .03, 4, PIPE);
  const rim = Array.from({ length: 8 }, (_, i) => [x + Math.sin(i * Math.PI / 4) * 1.15, y + 1.95, z + Math.cos(i * Math.PI / 4) * 1.15]);
  rim.forEach((p, i) => {
    const q = rim[(i + 1) % 8];
    far.tri(p, q, [x, y + 2.4, z], PANELS[i % 4]);
    near.tri(q, p, [x, y + 2.38, z], PANELS[i % 4]);
  });
  near.box(x + .3, y + .4, z - .2, .4, .05, .4, [.8, .2, .16], { bottom: true });
  for (const [a, b] of [[-.16, -.16], [.16, -.16], [.16, .16], [-.16, .16]]) near.box(x + .3 + a, y - .1, z - .2 + b, .04, .5, .04, [.8, .2, .16]);
}

function announce(env, out, site) {
  const { board } = site;
  if (!env.free(board.x, board.z, .5)) return;
  const y = env.H(board.x, board.z);
  out.far.at(board.x, y, board.z, board.yaw);
  for (const x of [-.4, .4]) post(out.far, 1.5, { x, r: .03, col: WOOD, sides: 4 });
  plate(out.far, oblong(1, .85, 0, 1.12), .11, WHITE, { border: RED, inner: .9 });
  letters(out, CROPS[site.crop].name, board, { b: .11, half: .42, y: y + 1.16, h: .3, col: RED });
  letters(out, '직판장', board, { b: .11, half: .4, y: y + .8, h: .24 });
  out.solid(board.x, board.z, .35, y + 1.5);
}

export function* build(site, env, out) {
  if (!env.free(site.x, site.z, 2.4)) return;
  const { far, near } = out;
  const y = env.H(site.x, site.z);
  far.at(site.x, y, site.z, site.yaw);
  near.at(site.x, y, site.z, site.yaw);
  (site.hut ? hut : awning)(far, near, site);
  letters(out, site.name, site, { b: site.hut ? 1.82 : 1.62, half: 1.2, y: y + (site.hut ? 2.46 : 2.67), h: .32, col: RED });
  far.box(0, -.4, .78, 3.7, 1.12, .6, WOOD);
  far.box(0, -.4, .22, 3.1, 1.4, .52, WOOD);
  for (const a of [-1.3, 0, 1.3]) {
    const [x, z] = local(site.x, site.z, site.yaw, a, .55);
    out.solid(x, z, .55, y + 1);
  }
  for (const [a, b] of CORNERS) out.solid(...local(site.x, site.z, site.yaw, a, b), .1, y + 2.3);
  yield;
  if (site.sold && openHour(env.hour)) yield* wares(site, env, far, near, y);
  else if (site.sold) {
    far.box(0, .72, .78, 3.8, .24, .68, TARP, { taper: .94 });
    far.box(0, 1, .22, 3.2, .22, .6, TARP, { taper: .94 });
  }
  yield;
  announce(env, out, site);
}

function* wares(site, env, far, near, y) {
  const { crop, seed } = site;
  const { form } = CROPS[crop];
  const ground = (a, b) => env.H(...local(site.x, site.z, site.yaw, a, b)) - y;
  const hung = form === 'strings';
  const whole = form === 'floor';
  lay(far, near, crop, whole || hung ? COUNTER.slice(0, 2) : COUNTER, seed);
  yield;
  if (!whole) lay(far, near, crop, SHELF.slice(0, form === 'sacks' ? 3 : 2), seed + 50);
  yield;
  if (whole) onGround(far, near, crop, 0, ground(0, 1.55), 1.55, seed);
  if (hung) braids(near, crop, -1.7, 1.7, 2.2, 1.2, seed);
  if (form === 'ears') pot(far, near, -2.9, ground(-2.9, .5), .5);
  const seat = local(site.x, site.z, site.yaw, 3.2, -.3);
  if (hash(seed, 6) < .6 && env.free(...seat, .6)) parasol(far, near, 3.2, env.H(...seat) - y, -.3);
  // cartons to carry the fruit home in, folded up behind the counter
  for (let i = 0; i < 3; i++) near.box(-1.45 + i * .06, ground(-1.45, -.9) - .1 + i * .28, -.9, .5, i ? .26 : .36, .4, [.78, .62, .43], { yaw: i * .12 });
}
