// The dances of Miryang Baekjung Nori after the third weeding: the slow nobleman, the farmhands who drive him off with a livelier dance, one after the other before
// the drum, and five barrel drums that go round, in and out (Encyclopedia of Korean Culture E0020410, E0022573; knnews.co.kr 697520). Steps are estimates.
import { at, bounce, walk } from '../figure.js';
import { hump, play, ring, smooth, sway } from './players.js';

const { PI, sin, cos, max } = Math, CREW = ['soe', 'jing', 'jang1', 'buk'], FIVE = ['drum1', 'drum2', 'drum3', 'drum4', 'drum5'];
export const yangbanchum = {
  seconds: 28, text: '양반춤: 도포 자락을 날리며 느릿하게 춥니다', needs: [...CREW, 'gent', 'man1', 'man2'], parts: [[0, 'gutgeori']],
  pose(C, t, k) {
    const g = C.cast.gent, out = smooth((t - 23) / 4), lift = max(0, sin(k * PI / 4));
    at(g, 1.3 * sin(t * .23) - 3.8 * out, .8 * cos(t * .19) - 3 * out, .5 * sin(t * .3) - 2.2 * out);
    if (out > 0) walk(g, k, .6); else {
      bounce(g, k / 2, .22);
      // stands on one leg like a crane and lets the sleeves sink
      const l = g.legs[Math.floor(k / 4) % 2]; l[0] = -1.05 * lift; l[2] = 1.35 * lift;
    }
    sway(g, k / 2, .95);
    // the farmhands come and push in
    ['man1', 'man2'].forEach((id, i) => { const e = smooth((t - 20 - i) / 3); if (!e) return; const p = at(C.cast[id], 4.4 - 3.6 * e, -3 + i * 1.3 + 2.4 * e, -PI / 2); walk(p, k * 1.5, .8); sway(p, k * 2, 1); });
  },
};
export const beombu = {
  seconds: 32, text: '범부춤: 두 사람이 장구 앞에서 번갈아 솜씨를 겨룹니다', needs: [...CREW, 'man1', 'man2'], parts: [[0, 'gutgeori'], [16, 'samchae']],
  pose(C, t, k) {
    const both = smooth((t - 22) / 2), turn = Math.floor(t / 5.5) % 2;
    ['man1', 'man2'].forEach((id, i) => {
      const q = i ? 1 : -1, mine = both || (turn === i ? smooth(t % 5.5) * smooth(5.5 - t % 5.5) : 0), p = at(C.cast[id], q * (2 - 1.1 * mine), 1.2 * mine - .3, q * -1.1 * (1 - mine));
      if (mine < .3) { bounce(p, k, .18); p.arms[0][0] = p.arms[1][0] = -.9; p.arms[0][2] = p.arms[1][2] = -1.1; return; }
      // squats and hops sideways with light shoulders
      const low = .5 + .5 * sin(k * PI / 4), hop = .12 * hump((k % 1) * 1.5);
      for (const l of p.legs) { l[0] = -.3 - .8 * low * mine; l[2] = .5 + 1.4 * low * mine; }
      p.y += hop; p.x += .5 * sin(k * PI / 4) * mine; sway(p, k * 1.5, 1);
    });
  },
};
export const obuk = {
  seconds: 34, text: '오북춤: 다섯 북잡이가 둥글게 돌며 안팎으로 드나듭니다', needs: ['soe', 'jing', 'jang1', ...FIVE], parts: [[0, 'gutgeori'], [13, 'samchae'], [27, 'hwimori']],
  pose(C, t, k, name, s) {
    const r = 2.6 + 1.3 * cos(k * PI / 8);
    FIVE.forEach((id, i) => {
      const a = i / 5 * 2 * PI + t * .35, p = ring(C.cast[id], a, r), face = smooth((t - 13) / 1.5) * (1 - smooth((t - 27) / 1.5));
      p.yaw = a + PI / 2 + face * PI / 2;
      walk(p, k, .75);
      const jump = .14 * hump((k % 2 - 1) * 1.3); p.y += jump;
      play(p, id, name, s);
      p.arms[0][0] = -.9; p.arms[0][1] = .8 + .5 * sin(k * PI / 2); p.arms[0][2] = -.5;
      p.roll = .1 * sin(k * PI / 2);
    });
  },
};
