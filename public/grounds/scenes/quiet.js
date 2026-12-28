// The days without a match: the mower on the grass, people who run on the track of a municipal stadium, riders on a velodrome.
import { LIMBS, RIDER, athlete, ridingMower, trackRider } from '../figures.js';
import { createBody } from '../gait.js';
import { SPEED, closedWay, mower, onTrack, paceline, runner } from '../laps.js';

const { PI, atan2, cos, floor, hypot, max, sin } = Math;
const COLD = [[0x23262d, 0x1d2b45], [0x7a1f24, 0x23262d], [0x3b5a7a, 0x20222a], [0xe07b2c, 0x23262d], [0x5b5f63, 0x2b2f38]];
const WARM = [[0xe8e6df, 0x23262d], [0x7fb4dc, 0x2b3a52], [0xe06f8b, 0x23262d], [0x9bcf3c, 0x2a2d33], [0xf2c53a, 0x1d2b45]];

export function mowingScene(at, kind) {
  const p = { u: 0, v: 0, dir: 0 };
  // a pitch is cut whole, a ballpark in the outfield behind the bases
  const [long, wide, u0] = kind === 'baseball' ? [38, 76, 66] : [104, 66, 0];
  return {
    bones: 1,
    * build(T, first) { ridingMower(T, first); yield; },
    step(rig, first, t) {
      mower(t, long, wide, p);
      const [x, z] = at.flat(p.u + u0, p.v);
      rig.put(first, x, .02, z, at.yaw(p.dir));
      return 0;
    },
    tell: () => ['{name}: 관리 직원이 잔디를 깎고 있어요', {}],
  };
}

export function joggingScene(at, seed, n, cold) {
  const bodies = [];
  const who = Array.from({ length: n }, (_, i) => runner(seed, i));
  const p = { u: 0, v: 0, dir: 0 };
  return {
    bones: n * LIMBS,
    * build(T, first) {
      for (let i = 0; i < n; i++) {
        athlete(T, first + i * LIMBS, i * 5 + seed, (cold ? COLD : WARM)[(i + seed) % 5], { head: i % 3 ? '' : 'cap', long: cold, sleeves: cold });
        bodies.push(createBody(first + i * LIMBS));
        yield;
      }
    },
    step(rig, first, t, dt) {
      who.forEach((r, i) => {
        onTrack(r.from + r.speed * t, r.lane, p);
        const [x, z] = at.flat(p.u, p.v);
        bodies[i].move(rig, x, 0, z, 0, 0, dt);
      });
      return 0;
    },
    tell: () => ['{name}: 시민들이 트랙을 돌고 있어요', {}],
  };
}

/** line: the racing line in the frame of the mesh, [[x, y, z], ...] */
export function ridingScene(line, n) {
  const way = closedWay(line);
  const middle = line.reduce((m, p) => [m[0] + p[0] / line.length, m[1] + p[2] / line.length], [0, 0]);
  const p = { x: 0, y: 0, z: 0, dx: 0, dz: 0 };
  return {
    bones: n * RIDER,
    * build(T, first) { for (let i = 0; i < n; i++) { trackRider(T, first + i * RIDER, i); yield; } },
    step(rig, first, t) {
      for (let i = 0; i < n; i++) {
        const { behind, up } = paceline(i, n, t);
        way.at(behind - SPEED * t, p); // the points of the line run clockwise, riders the other way
        const [ox, oz] = [p.x - middle[0], p.z - middle[1]];
        const far = max(1, hypot(ox, oz));
        const b = first + i * RIDER;
        rig.body(b, p.x + ox / far * up, p.y + up * .55, p.z + oz / far * up, atan2(-p.dx, -p.dz), 0, -.3);
        const turn = t * SPEED / 6.9 * 2 * PI + i; // 6.9 m for a turn of the pedals: a usual track gear
        for (const e of [0, 1]) rig.limb(b + 1 + e, 0, .29 + .13 * sin(turn + e * PI), .13 * cos(turn + e * PI));
      }
      return 0;
    },
    tell: t => ['{name}: 사이클 선수들이 훈련하고 있어요. {n}바퀴째예요', { n: floor(t * SPEED / way.long) + 1 }],
  };
}
