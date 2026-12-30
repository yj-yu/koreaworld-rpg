// Kicks at a goal from the penalty mark: the ball against posts, bar, ground, net and a board in the shape of a goalkeeper. Pure.
//   READ: the penalty mark lies 11 m from the goal line and the ball is 68 to 70 cm round (IFAB laws 1 and 2), 6 m in futsal (FIFA futsal law 1). Goals: goalOf() of
//   the pitches. ESTIMATED: the mark of smaller pitches (8 m, less on the smallest), speeds, bounces, how high a kick goes, how fast the board slides.
import { ball, floor, fly, onBar, touch } from './flight.js';

const { abs, cos, hypot, max, min, sin, PI } = Math;
export const RADIUS = .11;
const POST = .06;
const KEEP = { ground: .6, post: .55, board: .35 };
export const SPEED = [7, 31]; // m/s: 25 to 112 km/h
const RISE = [2, 17];         // degrees over the ground: a harder kick goes higher
export const KEEPER = { half: .27, tall: 1.86, arms: .85, armLow: 1.25, armHigh: 1.5, speed: 3.1, waits: .22 };

export const markOf = pitch => Math.min(pitch.kind === 'futsal' ? 6 : pitch.lineLong >= 90 ? 11 : 8, Math.floor(pitch.lineLong * .35));

/** site: a goal of public/grounds/pitches/parts.js. Places [x, z] in the world */
export function goalAt(site) {
  const { pitch, end, way, size: [wide, high, deep] } = site;
  const [s, c] = [sin(pitch.yaw), cos(pitch.yaw)];
  const at = (u, v) => [pitch.x + c * u + s * v, pitch.z - s * u + c * v];
  const out = [c * way, -s * way]; // from the pitch over the goal line
  return { line: at(way * end, 0), mark: at(way * (end - markOf(pitch)), 0), out, side: [-out[1], out[0]], wide, high, deep, far: markOf(pitch) };
}

/** Metres over the goal line, beside its middle */
const local = (goal, x, z) => {
  const [dx, dz] = [x - goal.line[0], z - goal.line[1]];
  return [dx * goal.out[0] + dz * goal.out[1], dx * goal.side[0] + dz * goal.side[1]];
};

/** yaw: 0 along +z, a quarter turn along +x */
export function kick(goal, ground, yaw, power) {
  const v = SPEED[0] + (SPEED[1] - SPEED[0]) * power;
  const up = (RISE[0] + (RISE[1] - RISE[0]) * power) * PI / 180;
  const b = ball(RADIUS, [goal.mark[0], ground + RADIUS, goal.mark[1]], [sin(yaw) * cos(up) * v, sin(up) * v, cos(yaw) * cos(up) * v]);
  return Object.assign(b, { over: null, speed: v });
}

export const keeper = () => ({ at: 0, t: 0, goes: null });
/** The board slides to where the ball will cross the line, after a moment, never out of the goal */
export function slide(k, b, goal, dt) {
  if (!b || b.over) return;
  k.t += dt;
  if (k.t < KEEPER.waits) return;
  if (k.goes === null) {
    const [d, e] = local(goal, b.p[0], b.p[2]);
    const [vd, ve] = [b.v[0] * goal.out[0] + b.v[2] * goal.out[1], b.v[0] * goal.side[0] + b.v[2] * goal.side[1]];
    k.goes = vd > .5 ? e - d / vd * ve : 0;
  }
  const most = goal.wide / 2 - KEEPER.half;
  const to = max(-most, min(most, k.goes));
  k.at += max(-KEEPER.speed * dt, min(KEEPER.speed * dt, to - k.at));
}

/** Whether a place e beside the middle of the board and y over the ground lies on it, with the ball's radius r round it */
export const saves = (e, y, r) => (abs(e) < KEEPER.half + r && y < KEEPER.tall + r) || (abs(e) < KEEPER.arms + r && y > KEEPER.armLow - r && y < KEEPER.armHigh + r);

/**
 * Answers 'goal', 'saved', 'post', 'wide', 'high' once, else ''. b.over: the same, and b.miss: metres beside or over the goal. k: the keeper or null.
 * ground: height of the pitch at the goal
 */
export function step(b, goal, ground, k, dt) {
  let what = '';
  const half = goal.wide / 2 + POST;
  const top = ground + goal.high + POST;
  const post = e => [goal.line[0] + goal.out[0] * POST + goal.side[0] * e, goal.line[1] + goal.out[1] * POST + goal.side[1] * e];
  const [l, r] = [post(-half), post(half)];
  fly(b, dt, (_, before) => {
    const [d, e] = local(goal, b.p[0], b.p[2]);
    const [was] = local(goal, before[0], before[2]);
    if (b.over !== 'goal') {
      const hit = max(
        touch(b, onBar(b.p, [l[0], ground, l[1]], [l[0], top, l[1]]), POST, KEEP.post),
        touch(b, onBar(b.p, [r[0], ground, r[1]], [r[0], top, r[1]]), POST, KEEP.post),
        touch(b, onBar(b.p, [l[0], top, l[1]], [r[0], top, r[1]]), POST, KEEP.post),
      );
      if (hit > 1 && !b.over) b.hitPost = true;
    }
    if (!b.over && k && d > -.18 && d < .2 && saves(e - k.at, b.p[1] - ground, b.r)) {
      b.over = what = 'saved';
      const into = b.v[0] * goal.out[0] + b.v[2] * goal.out[1];
      for (const [i, n] of [[0, goal.out[0]], [2, goal.out[1]]]) b.v[i] -= (1 + KEEP.board) * into * n;
    }
    // the whole of the ball has to cross the line
    if (!b.over && was < b.r && d >= b.r) {
      const y = b.p[1] - ground;
      if (abs(e) < goal.wide / 2 && y < goal.high) b.over = what = 'goal';
      else {
        b.over = what = abs(e) >= goal.wide / 2 ? 'wide' : 'high';
        b.miss = what === 'wide' ? abs(e) - goal.wide / 2 : y - goal.high;
      }
    }
    if (b.over === 'goal') { // the net
      const deep = goal.deep * max(.45, 1 - (b.p[1] - ground) / goal.high * .55);
      if (d > deep - b.r || abs(e) > goal.wide / 2 - b.r || b.p[1] > ground + goal.high - b.r) {
        b.v[0] *= .8;
        b.v[2] *= .8;
        if (b.v[1] > 0) b.v[1] *= .8;
      }
    }
    floor(b, ground, KEEP.ground, .06);
  });
  if (!b.over && (b.t > 6 || hypot(...b.v) < .2 && b.t > .5)) b.over = what = b.hitPost ? 'post' : 'short';
  if (what && b.hitPost && what !== 'goal' && what !== 'saved') b.over = what = 'post';
  return what;
}
