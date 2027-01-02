// Scenes of the mask plays of Yangju, Eunyul and of the southern coast, and the mask scene of the strolling players. What happens in them: Encyclopedia of Korean
// Culture E0035761 (Yangju), E0042860 (Eunyul: lion, young monk, eight monks, nobleman, old monk, old couple). Words are left out; how the steps go is an estimate.
import { at, bounce, walk } from '../figure.js';
import { hump, ring, smooth, sway } from './players.js';

const { PI, sin, cos, atan2, max } = Math, CREW = ['soe', 'jing', 'jang1', 'buk'];
const MONKS = ['mok1', 'mok2', 'mok3', 'mok4'];
const towards = (p, q) => atan2(q.x - p.x, q.z - p.z);

/** The leaping step of the monks: a knee drawn high, one sleeve thrown over the shoulder, then the other */
function leaping(p, k, big = 1) {
  const f = k % 1, side = Math.floor(k) % 2, hop = .16 * big * hump(f * 1.4);
  p.y += hop;
  for (let i = 0; i < 2; i++) {
    const q = i ? -1 : 1, free = i === side, l = p.legs[i], a = p.arms[i], e = hump(f);
    l[0] = free ? -1.35 * big * e : -.12; l[2] = free ? 1.5 * big * e : .25 + .2 * (1 - e);
    a[0] = free ? -2.3 * smooth(f * 1.6) : -.5; a[1] = q * (free ? .35 : 1.1); a[2] = free ? -1.1 * (1 - e) : -.2;
  }
  p.head[1] = (side ? -1 : 1) * .5; p.roll = (side ? 1 : -1) * .06;
}
export const sangjwa = {
  seconds: 22, text: '상좌춤: 흰 고깔의 상좌가 사방에 절하며 판을 엽니다', needs: [...CREW, 'sangjwa'], parts: [[0, 'taryeong']],
  pose(C, t, k) {
    const e = smooth(t / 3), p = at(C.cast.sangjwa, 0, -4 + 4 * e, 0), turn = Math.floor(max(0, t - 3) / 4.5), s = max(0, t - 3) % 4.5;
    if (e < 1) { walk(p, k, .4); return; }
    p.yaw = (turn + smooth(s / 1.2) - 1) * PI / 2;
    const bow = hump((s - 1.4) / 1.8);
    bounce(p, k / 2, .2 + .3 * bow);
    sway(p, k * .75, .9 * (1 - bow));
    p.pitch = .75 * bow;
  },
};
export const mokjung = {
  seconds: 32, text: '목중춤: 붉은 탈의 목중들이 한삼을 뿌리며 뛰어오릅니다', needs: [...CREW, ...MONKS], parts: [[0, 'taryeong'], [19, 'samchae']],
  pose(C, t, k) {
    MONKS.forEach((id, i) => {
      const p = C.cast[id], come = smooth((t - i * 3) / 2.5), all = smooth((t - 17) / 2.5);
      if (come <= 0) return;
      // each comes in alone and dances in the middle, then steps aside for the next
      const mine = 1 - smooth((t - i * 3 - 3.2) / 1.5), a = i / 4 * 2 * PI + max(0, t - 17) * .45, x = sin(a) * 2.7, z = cos(a) * 2.7;
      const sx = (i - 1.5) * 2.1, sz = -1.6 + Math.abs(i - 1.5) * .7;
      at(p, (sx * (1 - mine)) * (1 - all) + x * all, ((-4 + 5 * come) * mine + sz * (1 - mine)) * (1 - all) + z * all, (1 - all) * .2 * sin(k) + all * (a + PI / 2));
      if (mine > 0 || all > 0) leaping(p, k + i * .5 * all, .6 + .4 * max(mine, all)); else { bounce(p, k, .2); sway(p, k + i, .35); }
    });
  },
};
export const nojang = {
  seconds: 32, text: '노장춤: 늙은 중이 소무의 춤에 홀려 다가갑니다', needs: [...CREW, 'nojang', 'somu'], parts: [[0, 'gutgeori']],
  pose(C, t, k) {
    const s = at(C.cast.somu, 1.4 * sin(t * .4), .6 + .7 * cos(t * .33), t * .5), n = C.cast.nojang, near = smooth((t - 11) / 9);
    bounce(s, k, .2); sway(s, k, .75);
    const r = 3.6 - 2.5 * near, a = -PI / 2 + t * .11 + near * 1.4;
    at(n, s.x + sin(a) * r, s.z + cos(a) * r, 0);
    n.yaw = towards(n, s);
    if (near > 0 && near < 1) walk(n, k, .3); else bounce(n, k, .15);
    n.pitch = .42 - .3 * near; n.head[0] = -.25;
    n.arms[1][0] = -1.1 - .5 * near + .08 * sin(t * 17) * (1 - near); n.arms[1][2] = -.5; n.arms[0][0] = -.3 - .9 * near; n.arms[0][1] = .2 + .6 * near;
    if (near === 1) sway(n, k + 1, .6);
  },
};
export const yangban = {
  seconds: 32, text: '양반춤: 말뚝이가 채찍을 휘두르며 양반들을 놀려 댑니다', needs: [...CREW, 'yangban1', 'yangban2', 'malttugi'], parts: [[0, 'gutgeori'], [14, 'samchae']],
  pose(C, t, k) {
    const m = C.cast.malttugi, scare = hump((t % 8 - 5.5) / 1.6);
    ['yangban1', 'yangban2'].forEach((id, i) => {
      const q = i ? 1 : -1, p = at(C.cast[id], q * (.75 + .35 * scare), -.4 - .8 * scare, 0);
      bounce(p, k / 2, .12);
      p.pitch = -.12 + .1 * scare; p.head[0] = -.12;
      // the fan opens slowly before the chest; when the whip cracks both draw back
      p.arms[1][0] = -.9 + .15 * sin(k * PI / 2 + i); p.arms[1][2] = -1.1; p.arms[0][0] = .35 * (1 - scare) - 1.5 * scare; p.arms[0][2] = -.5 - .6 * scare;
      p.head[1] = .35 * sin(k * PI / 4 + i * 2);
    });
    const a = t * .75;
    at(m, sin(a) * 2.9, cos(a) * 2.6, a + PI / 2);
    leaping(m, k, .95);
    if (scare > 0) m.yaw = towards(m, C.cast.yangban1);
    m.arms[1][0] = -.8 - 1.7 * scare + .5 * sin(k * PI); m.arms[1][1] = -.7; m.arms[1][2] = -.4;
  },
};
export const deotboegi = { ...yangban, text: '덧뵈기: 탈을 쓴 말뚝이가 샌님을 놀려 댑니다' };
export const halmi = {
  seconds: 30, text: '할미춤: 할미가 헤어진 영감을 찾아 다시 만납니다', needs: [...CREW, 'halmi', 'yeonggam'], parts: [[0, 'gutgeori']],
  pose(C, t, k) {
    const meet = smooth((t - 12) / 3), a = t * .32, h = C.cast.halmi, y = C.cast.yeonggam;
    ring(h, a, 3.2 - 2.5 * meet); ring(y, a + PI, 3.7 - 3 * meet);
    if (t < 12) {
      walk(h, k, .5); h.pitch = .42; h.head[0] = -.4; h.head[1] = .7 * sin(t * 1.3);
      // a hand over the eyes: where is he
      h.arms[1][0] = -2.1; h.arms[1][1] = .1; h.arms[1][2] = -1.75; h.arms[0][0] = .5; h.arms[0][2] = -1.4;
      walk(y, k, .4); y.head[1] = -.6 * sin(t * 1.1);
    } else {
      h.yaw = towards(h, y); y.yaw = towards(y, h);
      bounce(h, k, .3); bounce(y, k, .3); sway(h, k, .9); sway(y, k + 2, .9);
      h.pitch = .28; if (t > 21) h.yaw += (t - 21) * .8;
    }
  },
};
export const lion = {
  seconds: 32, text: '사자춤: 흰 털 사자가 마당을 돌며 잡귀를 쫓습니다', needs: [...CREW, 'lion1', 'lion2'], parts: [[0, 'taryeong'], [18, 'samchae']],
  pose(C, t, k) {
    const f = C.cast.lion1, b = C.cast.lion2, a = t * .42, r = 2.9 + .5 * sin(t * .8), shake = hump((t % 9 - 6) / 2.4), rear = hump((t % 11 - 7.5) / 2);
    ring(f, a, r); ring(b, a - .3, r);
    b.yaw = towards(b, f); f.yaw = b.yaw + .35 * sin(t * 1.6);
    walk(f, k, .6); walk(b, k + .5, .6);
    f.pitch = .5 - .5 * rear; b.pitch = 1.22 - .2 * rear;
    f.head[0] = -.4 + .22 * sin(k * PI) - .3 * rear; f.head[1] = .5 * sin(k * PI / 2) + .35 * shake * sin(t * 19); f.head[2] = .22 * shake * sin(t * 15);
    for (const q of f.arms) { q[0] = -1.7; q[2] = -.9; }
    for (const q of b.arms) { q[0] = -1.4; q[2] = -.2; }
    if (rear) f.y += .22 * rear;
  },
};
