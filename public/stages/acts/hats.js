// Whirling hats: the streamer goes round to one side (oesa), to both in turn (yangsa), the leaping round in which the body lies in the air (jaban dwijipgi), and the
// long streamer of twelve spans. The names of the figures: Encyclopedia of Korean Culture E0029931. Lengths, tempo and heights are estimates (ribbon.js).
import { at, bounce, seat, walk } from '../figure.js';
import { hump, play, ring, smooth, sway } from './players.js';

const FOUR = ['sogo1', 'sogo2', 'sogo3', 'sogo4'], { PI, sin, cos, floor, max, min } = Math;

/** Leaps round the yard: the body leans far over and turns once in two beats, both feet off the ground in the middle of each turn */
function leap(p, k, a, r) {
  const turn = k / 2, f = turn - floor(turn);
  ring(p, a, r);
  p.plant = false;
  p.yaw = a + PI / 2 + turn * 2 * PI;
  p.pitch = .95;
  p.y = -.28 + .55 * sin(f * PI);
  for (let i = 0; i < 2; i++) {
    const q = i ? -1 : 1, l = p.legs[i], r = p.arms[i];
    l[0] = q * .75 * cos(f * 2 * PI) + .25; l[1] = q * .3; l[2] = .35 + .4 * hump(f);
    r[0] = -.5; r[1] = q * 1.15; r[2] = -.25;
  }
  p.head[0] = -.45;
}
export const sangmo = {
  seconds: 42, text: '상모놀이: 고갯짓으로 긴 띠를 돌리고, 몸을 눕혀 돌며 뛰어오릅니다', needs: ['soe', 'jing', 'jang1', 'buk', ...FOUR],
  parts: [[0, 'samchae'], [27, 'hwimori']],
  pose(C, t, k, name, s) {
    FOUR.forEach((id, i) => {
      const p = C.cast[id], a = i / 4 * 2 * PI + min(t, 27) * .3 + max(0, t - 27) * .72;
      if (t < 13) { ring(p, a, 3.6); walk(p, k, .85); play(p, id, name, s); }
      else if (t < 27) {
        // squats and springs up while the streamer changes sides
        const e = smooth((t - 13) / 2), low = .5 + .5 * cos(k * PI / 2);
        ring(p, a, 3.6 - e); p.yaw += e * PI / 2;
        for (const l of p.legs) { l[0] = -.35 - .75 * low * e; l[2] = .6 + 1.15 * low * e; }
        play(p, id, name, s);
      } else leap(p, k + i * .5, a, 2.6 + 1.4 * smooth((t - 27) / 2));
      p.head[0] += .1 * sin(k * 2 * PI); p.head[2] = .1 * cos(k * 2 * PI);
    });
    C.streamers(k, t < 13 ? 'round' : t < 27 ? 'both' : 'round');
  },
};
export const yeoldubal = {
  seconds: 30, text: '열두 발 상모: 마당을 덮을 만큼 긴 띠를 땅에서 하늘까지 휘돌립니다', needs: ['soe', 'jing', 'jang1', 'buk', 'sogo1'],
  parts: [[0, 'samchae']],
  pose(C, t, k) {
    const p = at(C.cast.sogo1, 0, .3, t * .35), down = smooth((t - 11) / 1.5) * (1 - smooth((t - 20) / 1.5));
    if (down > .98) { seat(p); p.legs[0][0] += .08 * sin(k * PI); } else { bounce(p, k, .3); for (const l of p.legs) { l[0] -= 1.05 * down; l[2] += 2 * down; } }
    sway(p, k, .7);
    p.head[0] = .16 * sin(k * PI / 2); p.head[2] = .16 * cos(k * PI / 2);
    C.streamers(k, 'long');
  },
};
