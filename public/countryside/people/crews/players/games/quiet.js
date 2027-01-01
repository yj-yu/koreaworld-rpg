// Games without a side to beat at once: gateball, archery, skateboards.
//   Gateball: two sides of five, one hits after the other and the others wait outside the line (World Gateball Union). Korean archery: up to seven stand in a row at
//   the shooting place and loose one after another; 145 m to the targets. ESTIMATED: seconds from one to the next, the ways of the skaters.
import { hash } from '../../../../../nature/kit.js';
import { pathOf } from '../../../sport/play.js';
import { beats, clamp, next, sideOn, stand, toward } from '../script.js';

const { PI, floor, hypot, max, min } = Math;

/** side: metres from the middle to the edge of the free ground */
export function gateball({ long, wide, seed, side: free }) {
  const count = 6 + floor(5 * hash(seed, 31));
  const [L, W] = [long / 2, wide / 2];
  // outside the line on the two long sides, all looking in
  const waiting = Array.from({ length: count }, (_, i) => {
    const half = Math.ceil(count / 2);
    const side = i < half ? 1 : -1;
    const u = ((i % half + .5) / half - .5) * long * .8 + (hash(seed, i, 32) - .5);
    return [u, side * min(W + .55, free)];
  });
  // four of them hit, one every three beats: walk in, hit, walk back
  const turns = Array.from({ length: 4 }, (_, j) => {
    const who = floor((j + .5) * count / 4);
    const [u, v] = waiting[who];
    const ball = [clamp(u + 3 * (hash(seed, j, 33) - .5), -L + 1, L - 1), Math.sign(v) * (W - 1 - 2.2 * hash(seed, j, 34))];
    const to = [clamp(ball[0] + (hash(seed, j, 35) < .5 ? -1 : 1) * (2 + 3 * hash(seed, j, 36)), -L + .4, L - .4), clamp(ball[1] + 3 * (hash(seed, j, 37) - .5), -W + .4, W - .4)];
    const yaw = toward(ball, to);
    return { ball, to, yaw, body: stand(ball, yaw, 'malletHit'), who, beat: 1 + 3 * j };
  });
  const people = waiting.map((home, i) => {
    const turn = turns.find(t => t.who === i);
    const near = k => turn && (k === turn.beat || k === turn.beat - 1);
    return {
      role: 'gateballer', side: i % 2, at: beats(k => (near(k) ? turn.body : home)), yaw: beats(k => (near(k) ? turn.yaw : toward(home, [0, 0]))),
      act: beats(k => (turn && k === turn.beat ? 'malletHit' : 'malletRest')), cycle: 2.4,
    };
  });
  const last = k => turns.findLast(t => t.beat <= k) || turns.at(-1);
  const at = beats(k => {
    const t = last(k + 1);
    const lies = k === t.beat || k === t.beat - 1 ? t.ball : t.to;
    return [...lies, .0375];
  });
  const path = beats(k => (turns.some(t => t.beat === k) ? pathOf('swift') : hypot(at[k][0] - at[next(k)][0], at[k][1] - at[next(k)][1]) > .01 ? pathOf('gone') : pathOf('fly')));
  // some more balls lie where they came to rest
  const balls = [{ name: 'gateBall', at, path }];
  for (let i = 0; i < 2; i++) {
    const p = [(hash(seed, i, 38) - .5) * long * .8, (hash(seed, i, 39) - .5) * wide * .8, .0375];
    balls.push({ name: 'gateBall', at: beats(() => p), path: beats(() => pathOf('fly')) });
  }
  return { beat: 3.4, people, balls, still: [] };
}

/** line: u of the line to shoot from, the targets are towards -u; wide: of the range */
export function archery({ line, wide, seed }) {
  const room = max(1, floor((wide - 2) / 1.5));
  const n = min(7, room, 2 + floor(4 * hash(seed, 41)));
  const yaw = sideOn(-PI / 2);
  const people = Array.from({ length: n }, (_, i) => ({
    role: 'bowman', at: beats(() => [line + .35, (i - (n - 1) / 2) * 1.5]), yaw: beats(() => yaw), act: beats(k => (k % max(n, 4) === i || k % max(n, 4) === i + 6 ? 'loose' : 'bowRest')), cycle: 5,
  }));
  return { beat: 5.2, people, balls: [], still: [] };
}

/** ramps: [{ u, v, r }] that no way may touch */
export function skate({ long, wide, seed, ramps }) {
  const people = [];
  const still = [];
  const count = 1 + floor(3.4 * hash(seed, 51));
  const clear = v => {
    // the longest piece along u that is free at this v
    const cuts = ramps.filter(q => Math.abs(q.v - v) < q.r + .5).map(q => [q.u - q.r - .8, q.u + q.r + .8]).sort((a, b) => a[0] - b[0]);
    let best = null;
    let from = -long / 2 + 1;
    for (const [a, b] of [...cuts, [long / 2 - 1, 0]]) {
      if (!best || a - from > best[1] - best[0]) best = [from, a];
      from = max(from, b);
    }
    return best;
  };
  const taken = [];
  for (let i = 0; i < 24 && people.length < count; i++) {
    const v = (hash(seed, i, 52) - .5) * (wide - 2);
    const [a, b] = clear(v);
    if (b - a < 5 || taken.some(q => Math.abs(q - v) < 1.2)) continue;
    taken.push(v);
    const lane = min(b - a, 20) / 2;
    const mid = (a + b) / 2;
    const shift = floor(12 * hash(seed, i, 53));
    // along the way in two beats, a rest, and back; the left shoulder leads both ways
    const u = [-1, 0, 1, 1, 1, 1, 0, -1, -1, -1, -1, -1];
    const ahead = k => (k >= 11 || k < 4 ? PI / 2 : -PI / 2);
    people.push({
      role: 'skater', at: beats(k => [mid + lane * u[(k + shift) % 12], v]), yaw: beats(k => sideOn(ahead((k + shift) % 12))), act: beats(() => 'glide'), cycle: 2.4, glide: true,
    });
  }
  for (const [k, e] of [-1, 1].entries()) {
    const [u, v] = [(hash(seed, k, 55) - .5) * long * .6, e * (wide / 2 - .5)];
    if (hash(seed, k, 54) < .5 && ramps.every(q => hypot(q.u - u, q.v - v) > q.r + .3)) still.push({ role: 'fan', u, v, yaw: e > 0 ? PI : 0 });
  }
  return { beat: 2.6, people, balls: [], still };
}

