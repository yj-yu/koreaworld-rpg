// Bends and high banks: yellow chevron boards on the outer side of a sharp bend, a steel guard rail where the ground falls away behind it, and slim posts with
// round reflectors along gentle bends.
// Sources: guideline for road safety facilities, part on delineation (Ministry of Land, Infrastructure and Transport, January 2019): boards 45 by 60 cm, black
// on yellow, their lower edge 120 cm up, 8 m apart at a radius up to 50 m, 12 m up to 80 m, 15 m up to 125 m; reflectors of 10 cm at 90 cm, 10 m apart at
// 125 m radius, 12.5 up to 180, 15 up to 245, 17.5 up to 320, both within 2 m of the shoulder.
// ESTIMATED: which bends have them (all below 40 m radius, fewer the wider they are), the drop that calls for a rail, the measures of the rail.
import { STEP, along, beside, towards } from './lines.js';
import { bank, sharpest } from './survey.js';
import { beam, grounded } from './beams.js';
import { BLACK, STEEL, WHITE, YELLOW, face, oblong, plate, polygon, post } from './signs.js';
import { chevron, picture } from './pictures.js';

const REACH = 3; // stations either way
const SHARP = 125;
const GENTLE = 320;
const BOARDS = [[50, 8], [80, 12], [SHARP, 15]];
const POSTS = [[180, 12.5], [245, 15], [GENTLE, 17.5]];
const SHARES = [[40, 1], [80, .6], [SHARP, .3], [GENTLE, .2]]; // of bends without a drop, by radius
const DROP = -1.4; // metres the ground falls behind the verge of a bend
const HIGH = -2.6; // and beside a straight road
const RAIL = { low: .44, high: .75, thick: .06 };
const RIDGES = [[.47, .55], [.64, .72]];
const ZINC = [.67, .69, .7];

/** Metres between boards or posts at a radius */
export const spacing = radius => (radius <= SHARP ? BOARDS : POSTS).find(([most]) => radius <= most)[1];

/** The verge along a line is mostly open ground: no other road, house or pavement */
const open = (env, line, off, side) => line.filter(p => { const q = beside(p, off, side); return env.free(q.x, q.z, .35); }).length >= line.length - 2;

function siteAt(env, road, i, more) {
  const line = road.S.slice(Math.max(0, i - REACH), i + REACH + 1);
  if (line.length < REACH * 2 + 1 || !open(env, line, road.half + 1, more.side)) return null;
  const { x, z } = road.S[i];
  return { x, z, r: REACH * STEP + road.half + 2, half: road.half, line, ...more };
}

export function find(env, s, region, draw) {
  const b = sharpest(s);
  if (b && b.radius <= GENTLE) {
    const side = -b.turn;
    const rail = bank(env, b.road, b.road.S[b.i], side) < DROP;
    const sharp = b.radius <= SHARP;
    if (rail || draw(10) < SHARES.find(([most]) => b.radius <= most)[1]) return siteAt(env, b.road, b.i, { side, turn: b.turn, radius: b.radius, rail, marks: sharp ? 'boards' : 'posts' });
  }
  const [road] = s.roads;
  const i = road.at[road.at.length >> 1];
  const side = bank(env, road, road.S[i], 1) < bank(env, road, road.S[i], -1) ? 1 : -1;
  return bank(env, road, road.S[i], side) < HIGH ? siteAt(env, road, i, { side, turn: 0, radius: Infinity, rail: true, marks: null }) : null;
}

function* rail(env, out, site) {
  const { far, near } = out;
  const steps = (site.line.length - 1) * 2;
  const places = Array.from({ length: steps + 1 }, (_, k) => beside(along(site.line, (k - steps / 2) * STEP / 2), site.half + .9, site.side));
  const P = grounded(env, places, .3);
  yield;
  // the beam goes on from every second post, and stops where a lane comes in
  const held = (k, j) => P[k]?.[3] && P[j]?.[3] && P[(k + j) / 2][3];
  far.at(0, 0, 0);
  near.at(0, 0, 0);
  for (let k = 0; k + 2 <= steps; k += 2) {
    if (!held(k, k + 2)) continue;
    const ends = [!held(k - 2, k), !held(k + 2, k + 4)];
    beam(far, P[k], P[k + 2], RAIL, ZINC, ends);
    for (const [low, high] of RIDGES) beam(near, P[k], P[k + 2], { low, high, thick: .16 }, [.74, .76, .77], ends);
    yield;
  }
  for (const [k, [x, y, z, free]] of P.entries()) {
    if (!free || !(held(k - 2, k) || held(k, k + 2) || (k % 2 && held(k - 1, k + 1)))) continue;
    const q = beside({ ...along(site.line, (k - steps / 2) * STEP / 2), x, z }, .14, site.side); // posts stand behind the beam
    near.at(q.x, y, q.z, q.yaw).box(0, -.3, 0, .11, 1.02, .11, STEEL);
    out.solid(x, z, .16, y + .8);
  }
}

function board(env, out, site, p) {
  const q = beside(p, site.half + (site.rail ? 1.5 : 1.1), site.side);
  if (!env.free(q.x, q.z, .3)) return;
  const { far } = out;
  const y = env.H(q.x, q.z);
  far.at(q.x, y, q.z, towards(p, 1));
  post(far, 1.75);
  plate(far, oblong(.45, .6, 0, 1.5), .14, YELLOW, { back: YELLOW });
  // the right hand of a driver along the line is +x here, for both faces
  picture(far, chevron(site.turn), 0, 1.5, .185, .34, .5, BLACK);
  picture(far, chevron(site.turn), 0, 1.5, .05, .34, .5, BLACK, false);
  out.solid(q.x, q.z, .08, y + 1.8);
}

function reflector(env, out, site, p, side) {
  const q = beside(p, site.half + .6, side);
  if (!env.free(q.x, q.z, .25)) return;
  const { far, near } = out;
  const y = env.H(q.x, q.z);
  far.at(q.x, y, q.z, towards(p, 1));
  near.at(q.x, y, q.z, towards(p, 1));
  post(far, .98, { r: .05, col: WHITE });
  near.mark(0, .5);
  face(near, polygon(8, .06, 0, 0, .9), .1, [1, .97, .85]);
  face(near, polygon(8, .06, 0, 0, .9), -.1, [1, .97, .85], false);
  near.mark();
  out.solid(q.x, q.z, .07, y + 1);
}

export function* build(site, env, out) {
  if (site.rail) yield* rail(env, out, site);
  if (!site.marks) return;
  const gap = spacing(site.radius);
  const half = Math.floor(REACH * STEP / gap);
  for (let k = -half; k <= half; k++) {
    const p = along(site.line, k * gap);
    if (site.marks === 'boards') board(env, out, site, p);
    else for (const side of site.rail ? [-site.side] : [-1, 1]) reflector(env, out, site, p, side);
    yield;
  }
}
