// The swing of Gwanghalluwon in Namwon: opening hours, fees, and the swing itself. Pure. Test: tests/visit-west-gwanghallu.mjs
//   Open 8:00 to 20:00 from November to March, to 21:00 from April to October, every day; 4,000 won, free from 18:00 (ktriptips.com 126397, 2026). From
//   1 January 2027 the evening costs the same 4,000 won, half of it given back as a local voucher (Newsis, 21 December 2026, NISX20261221_0003918195).
//   The swing stands outside Wolmaejip, left of the main gate (bizhankook.com 21516). Who swings highest wins: a bell hangs on a pole before the swing and
//   is kicked with the feet (encykorea.aks.ac.kr E0007319). It is told that Chunhyang swung here on Dano, the 5th day of the 5th month.
//   Estimates: posts of 6.2 m, ropes of 5.2 m, where the bell hangs, and how much one good push brings.
const { sin, cos, sqrt, abs, max, min, PI } = Math;
export const ROPE = 5.2, BOARD = .42, LIMIT = 72 * PI / 180, BELL = 56 * PI / 180, POSTS = 6.2;
export const hours = month => [8, month >= 4 && month <= 10 ? 21 : 20];
export const isOpen = (month, h) => h >= hours(month)[0] && h < hours(month)[1];
export const fee = (iso, h) => (h < 18 || iso >= '2027-01-01' ? 4000 : 0);

/** height of the feet over the lowest point, metres */
export const lift = angle => ROPE * (1 - cos(angle));
const G = 9.81, DRAG = .045, PUSH = .34, WINDOW = .3;
/** One rider who stands on the board. angle: radians, forward positive. push(): bending the knees as the board goes through the lowest point */
export function createSwing() {
  const s = {
    angle: -.12, speed: 0, best: 0, dip: 0, slow: false,
    /** 'good', 'soft' or 'late': near the lowest point it gives speed, on the way up it takes some */
    push() {
      if (s.dip > .35) return null; s.dip = 1; const w = abs(s.angle) / max(.22, WINDOW), dir = s.speed >= 0 ? 1 : -1; if (s.best < .16 && abs(s.speed) < .25) { s.speed += dir * .3; return 'good'; }
      if (w < 1) { s.speed += dir * PUSH * (1 - w * .55); return w < .6 ? 'good' : 'soft'; } s.speed *= .86; return 'late';
    },
    /** 'turn' at each end, 'bell' when the feet reach it */
    step(dt) {
      let got = null; for (let left = dt; left > 1e-6; left -= .01) {
        const h = min(left, .01), was = s.angle, v = s.speed; s.speed += (-G / ROPE * sin(s.angle) - (s.slow ? .9 : DRAG) * s.speed) * h; s.angle += s.speed * h; if (abs(s.angle) > LIMIT) { s.angle = LIMIT * (s.angle > 0 ? 1 : -1); s.speed = 0; }
        if (v * s.speed < 0) { s.best = max(s.best, abs(s.angle)); got ||= 'turn'; } if (was < BELL && s.angle >= BELL) got = 'bell';
      }
      s.dip = max(0, s.dip - dt * 2.2); return got;
    },
  };
  return s;
}
export const period = 2 * PI * sqrt(ROPE / G);
