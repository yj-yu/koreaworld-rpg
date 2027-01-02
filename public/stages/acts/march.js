// The big round of the farmers' band (pangut): in single file from the side and round the yard, coiled up like a straw mat to chilchae, back out, then in ranks before the audience.
// Coiling and ranks are named steps of the bands (Encyclopedia of Korean Culture E0060081, E0040532); pace, radii and the number of players are estimates.
import { at, bounce, walk } from '../figure.js';
import { play, ring, smooth, sway } from './players.js';

const FILE = ['soe', 'jing', 'jang1', 'jang2', 'buk', 'sogo1', 'sogo2', 'sogo3', 'sogo4', 'kid1', 'kid2'];
const RANKS = { soe: [0, 2.9], jing: [4, 0], jang1: [1.3, 1.6], jang2: [-1.3, 1.6], buk: [-4, 0], sogo1: [-3, -.2], sogo2: [3, -.2], sogo3: [-1, -.2], sogo4: [1, -.2], kid1: [1.2, -1.9], kid2: [-1.2, -1.9] };
const PACE = 1.45, GAP = .98, R = 4.6, IN = 1, TURNS = 1.5, LAPS = 1;

/** The way of the file as points with the metres walked: a round, the coil in, the coil out between its own arms, a part of the ring again */
export const PATH = (() => {
  const pts = [], TAU = 2 * Math.PI, add = (a, r) => { const x = Math.sin(a) * r, z = Math.cos(a) * r, q = pts.at(-1); pts.push([x, z, q ? q[2] + Math.hypot(x - q[0], z - q[1]) : 0]); };
  const N = 48, lap = (TURNS * N) | 0;
  // in from the right behind the yard, where the ring runs to the left
  for (const x of [13, 9, 5, 2]) { const q = pts.at(-1); pts.push([x, -R, q ? q[2] + q[0] - x : 0]); }
  const a0 = Math.PI + LAPS * TAU;
  for (let i = 0; i < LAPS * N; i++) add(Math.PI + i / N * TAU, R);
  for (let i = 0; i <= lap; i++) add(a0 + i / N * TAU, R + (IN - R) * i / lap);
  // round the innermost point into the free lane half a turn away
  const a1 = a0 + TURNS * TAU;
  for (let i = 1; i < 8; i++) add(a1 + i / 8 * Math.PI, IN * (1 - .45 * Math.sin(i / 8 * Math.PI)));
  for (let i = 0; i <= lap; i++) add(a1 + Math.PI - i / N * TAU, IN + (R - IN) * i / lap);
  const a2 = a1 + Math.PI - TURNS * TAU;
  for (let i = 1; i < N * .4; i++) add(a2 - i / N * TAU, R);
  return pts;
})();
const WHOLE = PATH.at(-1)[2], WALK = (WHOLE - 2.1) / PACE, COILS = (13 + LAPS * 2 * Math.PI * R) / PACE;
let hint = 0;
export function along(u, out) {
  const s = Math.max(0, Math.min(WHOLE - .01, u));
  if (PATH[hint][2] > s) hint = 0;
  while (PATH[hint + 1][2] <= s) hint++;
  const [ax, az, a] = PATH[hint], [bx, bz, b] = PATH[hint + 1], f = (s - a) / (b - a || 1);
  out[0] = ax + (bx - ax) * f; out[1] = az + (bz - az) * f; out[2] = Math.atan2(bx - ax, bz - az);
  return out;
}

const spot = [0, 0, 0], RANK = 15;
export const pangut = {
  seconds: Math.round(WALK + RANK), text: '판굿: 한 줄로 마당을 돌다가 칠채 장단에 멍석처럼 말아 들어갑니다',
  parts: [[0, 'samchae'], [COILS - 4, 'chilchae'], [WALK - 9, 'samchae'], [WALK, 'hwimori']],
  needs: FILE, own: true,
  pose(C, t, k, name, s) {
    FILE.forEach((id, i) => {
      const p = C.cast[id];
      if (!p) return;
      const u = 2 + Math.min(t, WALK) * PACE - i * GAP;
      if (u < 0) return;
      along(u, spot);
      const e = smooth((t - WALK - i * .12) / 3), [x, z] = RANKS[id];
      at(p, spot[0] + (x - spot[0]) * e, spot[1] + (z - spot[1]) * e, spot[2] * (1 - e));
      if (e > 0 && e < 1) { p.yaw = Math.atan2(x - spot[0], z - spot[1]); walk(p, k, .7); }
      else if (e) bounce(p, k, .3);
      else walk(p, k, id.startsWith('sogo') ? .75 : .5);
      if (id.startsWith('kid')) sway(p, k + i, .8); else play(p, id, name, s);
      if (e === 1 && id === 'soe') { p.x += 1.6 * Math.sin((t - WALK - 3) * .7); p.yaw = .5 * Math.sin((t - WALK) * 1.1); }
    });
    C.streamers(k, 'round');
  },
};
/** The two hourglass drums in front: side steps, a turn on the spot, both sides of the drum in the air */
export const janggu = {
  seconds: 34, text: '설장구: 장구잽이가 앞으로 나와 발놀림을 뽐냅니다', needs: ['soe', 'jing', 'jang1', 'jang2', 'buk'],
  parts: [[0, 'gutgeori'], [12, 'samchae'], [25, 'hwimori']],
  pose(C, t, k, name, s) {
    for (const [id, q] of [['jang1', -1], ['jang2', 1]]) {
      const p = C.cast[id], e = smooth(t / 3), wide = 1.5 + .8 * Math.sin(k * Math.PI / 8);
      const turn = name === 'samchae' ? smooth((k % 8) - 6) + smooth((k % 8) - 7) : 0;
      at(p, q * wide, -3 + 4.6 * e + .5 * Math.cos(k * Math.PI / 8), q * -.25 + q * turn * Math.PI);
      if (e < 1) walk(p, k, .6);
      else {
        bounce(p, k, .3);
        // one leg swings out to the side on every other beat
        const kick = Math.max(0, Math.sin(k * Math.PI)), l = p.legs[Math.floor(k) % 2 ? 0 : 1], w = Math.floor(k) % 2 ? 1 : -1;
        l[0] = -.55 * kick; l[1] = w * .35 * kick; l[2] = .5 * kick;
      }
      play(p, id, name, s);
      p.roll = q * .07 * Math.sin(k * Math.PI / 2);
    }
  },
};
const HOLD_BACK = new Set(['lion1', 'lion2', 'nojang']);
/** All come out and go round; the audience may join */
export const together = {
  seconds: 26, text: '뒤풀이: 모두 나와 둥글게 돌며 함께 춤춥니다', needs: [], parts: [[0, 'samchae'], [16, 'hwimori']],
  pose(C, t, k, name, s) {
    const all = C.ids.filter(id => !HOLD_BACK.has(id)), n = all.length;
    all.forEach((id, i) => {
      const p = ring(C.cast[id], -i / n * 2 * Math.PI + t * .26, 4.3 + .3 * (i % 2));
      walk(p, k, .7);
      if (C.plays(id)) play(p, id, name, s); else sway(p, k + i % 3, 1);
      p.yaw += .45 * Math.sin(k * Math.PI / 4 + i);
    });
    C.streamers(k, 'round');
  },
};
