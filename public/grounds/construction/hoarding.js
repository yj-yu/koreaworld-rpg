// The hoarding round a site, 가설울타리 of EGI sheet: galvanised and coated steel panels between posts, in level steps where the ground rises, with struts on the inner
// side near by. Heights: rules.js. Gates of two leaves with yellow and black boards. Barriers of plastic beside earthworks.
// ESTIMATED: colours, posts every 2 m, struts, which leaf of a gate is open (one, from eight in the morning until six in the evening).
import { hash, tint } from '../../nature/kit.js';
import { levels, solid, spans } from '../barriers/lay.js';
import { DARK, ORANGE, STEEL, WHITE, YELLOW, beam, block, both, seat, stand } from './parts.js';

const DEEP = .15;
const POSTS = 2;
const RIBS = 34; // folds of the sheet drawn on a piece, on each side
const SHEETS = [[.71, .72, .69], [.66, .69, .68], [.72, .71, .66], [.62, .67, .69]];
const STRIPES = [[.28, .42, .47], [.33, .45, .37], [.35, .4, .48], null]; // of the band along the top
const PLAIN = 16;     // look of the plain white hoarding round the large zones of Seoul, and of their gates under an arch
const CLEAN = [.84, .85, .85];
const NAVY = [.1, .16, .34];
const OPEN = [8, 18]; // hours

export function* hoarding(site, env, out) {
  const { far, near } = out;
  const sheet = site.look >= PLAIN ? CLEAN : SHEETS[site.look % 4];
  const band = STRIPES[site.look >> 2];
  const all = levels(site, env, 12, .6);
  const total = all.reduce((s, q) => s + q.long, 0);
  for (const q of all) {
    const top = q.high - q.low + site.high;
    for (const S of [far, near]) S.at(q.x, q.low, q.z, q.yaw);
    const [a, b] = [-q.long / 2, q.long / 2];
    const shade = tint(sheet, .94 + .12 * hash(Math.round(q.x), Math.round(q.z), 71));
    const edge = band ? top - .5 : top;
    both(far, [a, -DEEP, 0], [b, -DEEP, 0], [b, edge, 0], [a, edge, 0], shade);
    if (band) both(far, [a, edge, 0], [b, edge, 0], [b, top, 0], [a, top, 0], band);
    far.box(0, top - .03, 0, q.long, .06, .07, STEEL);
    const folds = Math.floor(RIBS * q.long / total);
    for (let i = 0; i < folds; i++) {
      const x = a + q.long * (i + .5) / folds;
      for (const e of [-1, 1]) near.quad([x - .05 * e, 0, .025 * e], [x + .05 * e, 0, .025 * e], [x + .05 * e, edge - .05, .025 * e], [x - .05 * e, edge - .05, .025 * e], tint(shade, .86));
    }
    yield;
  }
  yield* struts(site, env, near);
  solid(site, env, out);
}

/** Posts and struts of steel tube on the inner side, which lies to the right hand of the line as the bake lays it */
function* struts(site, env, near) {
  for (const q of spans(site, env, POSTS * 1.5)) {
    near.at(q.a.x, q.a.y, q.a.z, q.yaw);
    near.bar([0, -.1, .08], [0, site.high - .1, .08], .03, .03, 3, STEEL);
    near.bar([0, site.high * .72, .1], [0, .02, 1.15], .025, .025, 3, STEEL);
    for (const h of [.35, .8]) near.quad([q.long, q.b.y - q.a.y + site.high * h, .09], [0, site.high * h, .09], [0, site.high * h + .05, .09], [q.long, q.b.y - q.a.y + site.high * h + .05, .09], STEEL);
    yield;
  }
}

/** Yellow and black slants on the face of a board, from x0 to x1 */
function slants(S, x0, x1, y, high, z) {
  const n = Math.round((x1 - x0) / .5);
  const w = (x1 - x0) / n;
  S.quad([x0, y, z], [x1, y, z], [x1, y + high, z], [x0, y + high, z], YELLOW);
  for (let i = 0; i < n; i++) S.quad([x0 + w * i, y, z + .012], [x0 + w * (i + .4), y, z + .012], [x0 + w * (i + .9), y + high, z + .012], [x0 + w * (i + .5), y + high, z + .012], DARK);
}

/** A wide gate between navy posts under a beam with the name of the work. The leaves are folded back in working hours */
function* arch(site, f, env, out) {
  const at = seat(site, f, env, site.long, 1, 2.4);
  if (!at) return;
  const { far } = out;
  const [half, high] = [site.long / 2, site.high];
  stand(out, site, at.y);
  for (const e of [-1, 1]) {
    far.box(e * (half - .4), -at.drop, 0, .8, at.drop + high, .5, NAVY);
    block(out, f, e * (half - .4), 0, .8, .5, at.y + high);
  }
  far.box(0, high - 1, 0, site.long - 1.6, 1, .5, NAVY, { bottom: true });
  const open = env.hour >= OPEN[0] && env.hour < OPEN[1];
  const inner = half - .8;
  const top = high - 1.15;
  for (const e of [-1, 1]) {
    const [a, b] = open ? [[e * inner, -.3], [e * inner, -inner]] : [[e * inner, 0], [.03 * e, 0]];
    const leaf = (y0, y1, col) => both(far, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], col);
    leaf(.1, top * .55, tint(STEEL, .9));
    leaf(top * .55, top, [.7, .64, .5]);
    if (open) block(out, f, e * inner, -inner / 2, .3, inner, at.y + top);
  }
  if (!open) block(out, f, 0, 0, 2 * inner, .3, at.y + top);
  yield;
  const [x, z] = f.world(0, .28);
  out.text('주택재개발정비사업', x, z, Math.sin(site.yaw), Math.cos(site.yaw), inner - .5, at.y + high - .5, .62, [.92, .93, .95]);
}

export function* gate(site, f, env, out) {
  const plain = site.look === PLAIN + 1; // two white leaves of sheet in the hoarding itself
  if (site.look === PLAIN) return yield* arch(site, f, env, out);
  const at = seat(site, f, env, site.long, 1, 1.6);
  if (!at) return;
  const { far, near } = out;
  const [half, high] = [site.long / 2, site.high];
  stand(out, site, at.y);
  for (const e of [-1, 1]) {
    far.box(e * (half + .15), -at.drop, 0, .3, at.drop + high + (plain ? 0 : .5), .3, plain ? CLEAN : YELLOW);
    if (!plain) for (let y = .3; y < high; y += .8) near.box(e * (half + .15), y, 0, .32, .4, .32, DARK);
    block(out, f, e * (half + .15), 0, .3, .3, at.y + high);
  }
  const open = env.hour >= OPEN[0] && env.hour < OPEN[1];
  const sheet = plain ? CLEAN : SHEETS[site.look % 4];
  // the right leaf stands open into the yard in working hours
  for (const e of [-1, 1]) {
    const turned = open && e > 0;
    const to = turned ? [half, -half + .1] : [.05 * e, 0];
    const leaf = (S, y0, y1, col) => both(S, [half * e, y0, 0], [to[0], y0, to[1]], [to[0], y1, to[1]], [half * e, y1, 0], col);
    leaf(far, .12, high, sheet);
    for (const y of [.12, high / 2, high]) beam(near, [half * e, y, 0], [to[0], y, to[1]], .04, STEEL);
    beam(far, [to[0], 0, to[1]], [to[0], high, to[1]], .05, STEEL);
    if (turned) block(out, f, half, -half / 2, .3, half, at.y + high);
    else {
      block(out, f, e * half / 2, 0, half, .3, at.y + high);
      if (!plain) slants(near, e < 0 ? -half + .2 : .2, e < 0 ? -.2 : half - .2, .5, .4, .06);
    }
  }
  if (plain) return;
  yield;
  const [x, z] = f.world(-half / 2, .08);
  const [nx, nz] = [Math.sin(site.yaw), Math.cos(site.yaw)];
  out.text('공사차량 출입문', x, z, nx, nz, half / 2 - .3, at.y + high * .62, .36, [.12, .2, .42]);
}

/** Hollow barriers of plastic, orange and white in turn, filled with water: 1.2 m long and .8 m high as they are sold */
export function* barrier(site, env, out) {
  const { far, near } = out;
  for (const [i, q] of spans(site, env, 2.4).entries()) {
    const col = tint((i + site.look) % 2 ? WHITE : ORANGE, .92);
    const [x, z, y] = [(q.a.x + q.b.x) / 2, (q.a.z + q.b.z) / 2, Math.min(q.a.y, q.b.y)];
    if (env.cover(x, z) === 3) continue;
    for (const S of [far, near]) S.at(x, y, z, q.yaw);
    far.box(0, -.1, 0, q.long - .5, site.high + .1, .42, col, { taper: .88 });
    near.box(0, .28, 0, q.long - .8, .1, .44, tint(col, .7));
    if (i % 3 === 2) yield;
  }
  solid(site, env, out);
}
