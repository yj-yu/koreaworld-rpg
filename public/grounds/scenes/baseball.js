// A game of baseball as parts of the mesh of the ground: nine in the field, the batter and the runners of the other side, four umpires, ball and bat.
import { hash } from '../../nature/kit.js';
import { FIELD, HIT, UMPIRES, createGame, swing } from '../baseball.js';
import { KITS, LIMBS, OFFICIAL, SHOULDER, athlete, ball as ballShape, bat } from '../figures.js';
import { createBody } from '../gait.js';

const NINE = 9;
const RUNNERS = 4;
const SIDE = NINE + RUNNERS;
const FIGURES = SIDE * 2 + UMPIRES.length;
const HANDS = { arm: -1.35 };
const CROUCH = { crouch: 1, arm: -1.2 };
const WIND = { arm: -2.4, arm2: -.5 };
const { hypot, sin, cos } = Math;

export function baseballScene(at, seed, day) {
  const game = createGame(seed * 31 + day);
  const kit = KITS[Math.floor(hash(seed, day, 93) * KITS.length)];
  const bodies = [];
  const b = { x: 0, y: 0, z: 0 };
  const p = { x: 0, y: 0 };
  const last = FIGURES * LIMBS;

  return {
    game,
    bones: last + 2,
    * build(T, first) {
      for (let n = 0; n < FIGURES; n++) {
        const side = Math.floor(n / SIDE);
        const wear = side === 2 ? OFFICIAL : [kit[side][0], side ? 0xf0eee6 : 0xb9bec4];
        athlete(T, first + n * LIMBS, n * 7 + day, wear, { head: side < 2 && n % SIDE >= NINE ? 'helmet' : 'cap', long: true });
        bodies.push(createBody(first + n * LIMBS));
        yield;
      }
      ballShape(T, first + last, .05, 0xf6f5f0); // drawn a little larger than its 7.3 cm, to be seen at all
      bat(T, first + last + 1);
    },
    step(rig, first, t, dt, rain) {
      const { p: now, s, idle } = game.pitch(t);
      const over = t >= game.book.end;
      if (over || rain || t < -1200) {
        for (const body of bodies) body.hide(rig);
        rig.hide(first + last, 2);
        return 0;
      }
      // between two halves the side that takes the field throws the ball about
      const side = idle && t > 0 ? 1 - now.side : now.side;
      const fielding = 1 - side;
      if (!idle) game.ball(now, s, b);
      else { b.x = 20 + 9 * sin(t * .8); b.y = 9 * cos(t * .8); b.z = 1.6; }
      const [bx, bz] = at.flat(b.x, b.y);
      const [hx, hz] = at.flat(0, 0);
      for (let n = 0; n < SIDE * 2; n++) {
        const [team, i] = [Math.floor(n / SIDE), n % SIDE];
        const body = bodies[n];
        if (i < NINE) {
          if (team !== fielding) { body.hide(rig); continue; }
          if (idle) [p.x, p.y] = FIELD[i];
          else game.fielder(i, now, s, p);
          const [x, z] = at.flat(p.x, p.y);
          const ready = !idle && s < HIT;
          const pose = !ready ? null : i === 1 ? CROUCH : i ? null : s > HIT - 1.6 ? WIND : HANDS;
          body.move(rig, x, 0, z, ready ? hx : bx, ready ? hz : bz, dt, pose);
          continue;
        }
        const run = idle || team !== side ? null : game.runner(i - NINE, now, s);
        if (!run) { body.hide(rig); if (i === NINE && team === side) rig.hide(first + last + 1); continue; }
        const [x, z] = at.flat(run.x, run.y);
        const [mx, mz] = at.flat(...FIELD[0]);
        const batting = i === NINE && !run.running;
        body.move(rig, x, 0, z, mx, mz, dt, batting ? HANDS : null);
        if (i === NINE) {
          if (batting) rig.put(first + last + 1, x + .2, SHOULDER - .1, z + .2, body.heading + swing(now, s), .5 + swing(now, s) * .5);
          else rig.hide(first + last + 1);
        }
      }
      UMPIRES.forEach(([u, v], i) => {
        const [x, z] = at.flat(u, v);
        bodies[SIDE * 2 + i].move(rig, x, 0, z, hypot(u, v) < 4 ? bx : hx, hypot(u, v) < 4 ? bz : hz, dt, !i && s < HIT ? { crouch: .5 } : null);
      });
      if (b.z < 0) rig.hide(first + last);
      else rig.put(first + last, bx, b.z, bz);
      return !idle && now.move > 0 && now.what !== 'ball' && s > HIT + .4 && s < HIT + 7 ? now.move / 4 * .6 + .4 : 0;
    },
    tell(t, rain) {
      const { p: now, s, idle } = game.pitch(t);
      if (t < 0) return ['{name}: 경기 시작 전이에요', {}];
      const [a, h] = now.score;
      if (t >= game.book.end) return ['{name}: 경기가 끝났어요. 홈 {a} 대 원정 {b}', { a: h, b: a }];
      if (rain) return ['{name}: 비로 경기가 멈췄어요. 홈 {a} 대 원정 {b}', { a: h, b: a }];
      const done = idle || s > HIT;
      const slots = { n: Math.floor(now.half / 2) + 1, a: h, b: a, o: done ? now.outs + (now.what === 'out' ? 1 : 0) : now.outs };
      return [now.side ? '{name}: {n}회 말 {o}아웃, 홈 {a} 대 원정 {b}' : '{name}: {n}회 초 {o}아웃, 홈 {a} 대 원정 {b}', slots];
    },
    /** 'homer' when somebody has just hit the ball over the fence */
    news(from, t) {
      const { p: now } = game.pitch(t);
      return now.what === 'homer' && now.t + HIT + 2 > from && now.t + HIT + 2 <= t ? 'homer' : '';
    },
  };
}
