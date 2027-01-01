// The three games in the yard of Namsangol Hanok Village: rules and numbers. Pure: no page, no THREE (tests/visit-namsangol.mjs).
//   Tuho and jegi are kept in the yards all year (Seoul city news, 2020 and 2023: hoops, tuho and yut in the yards of the houses).
//   The seesaw is brought out for the Lunar New Year and Chuseok feasts; here it stands every open day (a liberty, not a record).
//   Houses open Tuesday to Sunday, 9 to 21 from April to October, 9 to 20 from November to March, garden always, entrance free.
import { fly, ARROWS, POT_D, POT_H, EAR_H, EAR_OFF, HAND_H, PERIOD_MS, meterAt } from '../journey/tuho-core.js';
export { ARROWS, POT_D, POT_H, EAR_H, EAR_OFF, HAND_H, PERIOD_MS, meterAt };
const { sin, cos, sqrt, hypot, max, min, abs, PI, atan2 } = Math, G = 9.81;

export const isOpen = (h, day, month) => day !== 1 && h >= 9 && h < (month >= 4 && month <= 10 ? 21 : 20);          // day: 0 Sunday, month: 1 to 12
export const closing = month => (month >= 4 && month <= 10 ? 21 : 20);

// ---- tuho. The swing of the arm goes back and forth (meterAt); let go inside SPOT and the arrow has the right strength for this distance.
// Three metres and a mouth of 17 cm forgive nothing, so a throw close to right is helped the rest of the way (both margins are for play).
// Aim at the pot itself for the mouth. Aim clearly past its side and the arrow is meant for the ear there: two points, half the room for error.
export const SPOT = [.51, .73], MID = .62, AIM = .08, EAR_AIM = .16, GOAL = 5;
const turnOf = (a, b) => atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]);          // from direction a to b
/** speed and direction that drop an arrow into the middle of the mouth, or of an ear (e: 1 or -1) */
export function ideal(hand, pot, e = 0) {
  // an ear is met like a mouth that stands EAR_OFF to the side and a little lower
  const q = e ? { ...pot, x: pot.x + e * pot.ex * EAR_OFF, y: pot.y - (POT_H - EAR_H), z: pot.z + e * pot.ez * EAR_OFF } : pot;
  const d = hypot(q.x - hand[0], q.z - hand[2]) || 1, dir = [(q.x - hand[0]) / d, (q.z - hand[2]) / d]; let a = 2, b = 9;
  for (let i = 0; i < 22; i++) { const v = (a + b) / 2, r = fly(hand, dir, v, [0, 0], q), o = r.hit === 'mouth' ? (r.at[0] - q.x) * dir[0] + (r.at[2] - q.z) * dir[1] : r.hit ? 0 : r.short ? -1 : r.long; if (o < 0) a = v; else b = v; }
  return { v: (a + b) / 2, dir };
}
const past = (x, free) => (abs(x) <= free ? 0 : x - Math.sign(x) * free);
/** which ear lies on that side of the pot: 1, -1, or 0 for the mouth, null when the eye is nowhere near */
export function aimOf(hand, look, pot) {
  const dir = [pot.x - hand[0], pot.z - hand[2]], off = turnOf(dir, look); if (abs(off) <= AIM) return 0; if (abs(off) > EAR_AIM) return null;
  return turnOf(dir, [dir[0] + pot.ex * EAR_OFF, dir[1] + pot.ez * EAR_OFF]) * off > 0 ? 1 : -1;
}
/** hand [x, y, z], look: the way the eye goes [x, z], m: the swing 0..1, pot { x, y, z, ex, ez } */
export function toss(hand, look, m, pot) {
  const e = aimOf(hand, look, pot), { v, dir } = ideal(hand, pot, e || 0), off = e == null ? past(turnOf(dir, look), AIM) : 0, c = cos(off), s = sin(off), half = (SPOT[1] - SPOT[0]) / (e ? 4 : 2);
  const r = fly(hand, [dir[0] * c - dir[1] * s, dir[0] * s + dir[1] * c], v + past(m - MID, half) * 1.8, [0, 0], pot);
  r.say = r.hit === 'ear' ? '귀에 걸렸습니다! 두 점' : r.hit ? '들어갔습니다!' : e == null ? '방향이 빗나갔습니다' : m < MID ? '조금 짧았습니다' : '조금 길었습니다'; return r;
}
export function round() {
  const g = { left: ARROWS, pts: 0, row: 0, best: 0, shots: [], add(r) { g.left--; g.pts += r.pts; g.row = r.pts ? g.row + 1 : 0; g.best = max(g.best, g.row); g.shots.push(r.pts); return g.left === 0; } }; return g;
}

// ---- jegi: height above the ground after t seconds of a flight of P seconds. from: where it was when the foot came up
export const FOOT = .40, UP = .10;
export function jegiHeight(t, P, from = FOOT) {
  if (t < UP) return from + (FOOT - from) * (t / UP); const T = P - UP, s = t - UP; return max(.05, FOOT + G / 2 * s * (T - s));
}

// ---- neolttwigi. One comes down on the high end of the board and the other flies up. Press as the feet land: the harder the push,
// the higher the partner, and the partner gives it back. Board: 2.5 m on a roll of straw 32 cm high (estimate from photographs).
export const NEOL = { arm: 1.10, half: 1.25, high: .32, tilt: .234, swing: .16, start: .45, low: .28, cap: 2.1, perfect: .10, good: .20, late: .12, over: 1.0 };
export const endHeight = k => NEOL.high + k * NEOL.arm * sin(NEOL.tilt);          // k: -1 low, 1 high
export function neol() {
  // side 0: the player, 1: the partner. up: who is in the air. tip: how the board lies, 1 the player's end high
  const s = {
    h: NEOL.start, up: 1, t: 0, phase: 'air', tip: -1, y: [endHeight(-1), endHeight(1)], dip: [0, 0], top: 0, idle: 0, press: null, quit: false, over: false, jumps: 0, last: '',
    get T() { return 2 * sqrt(2 * s.h / G); },
    /** '' when it is not the moment to push, else 'perfect', 'good' or 'early' */
    push() {
      if (s.over || s.press) return ''; if (s.phase === 'swing' && s.up === 0) return s.t <= NEOL.late ? (s.press = 'good') : ''; if (s.phase !== 'air' || s.up !== 0 || s.t < s.T * .5) return '';
      const r = s.T - s.t; return s.press = r <= NEOL.perfect ? 'perfect' : r <= NEOL.good ? 'good' : 'early';
    },
    /** 'land' (the player's feet), 'thump' (the partner's), 'off' (both thrown up in turn), 'end' */
    step(dt) {
      if (s.over) return ''; s.t += dt; const lo = endHeight(-1), hi = endHeight(1), f = s.up, o = 1 - f; let e = '';
      if (s.phase === 'air') {
        if (s.t >= s.T) { s.t = 0; s.phase = 'swing'; e = f ? 'thump' : 'land'; s.y[f] = hi; }
        else { s.y[f] = hi + G / 2 * s.t * (s.T - s.t); s.y[o] = lo; s.dip[f] = max(0, 1 - s.t / .16) * .3 + max(0, 1 - (s.T - s.t) / .12) * .35; s.dip[o] = .45 * max(0, 1 - (s.T - s.t) / .35); return ''; }
      }
      const k = min(1, s.t / NEOL.swing), q = k * k * (3 - 2 * k); s.tip = (f ? -1 : 1) * (1 - 2 * q); s.y[f] = hi + (lo - hi) * q; s.y[o] = lo + (hi - lo) * q; s.dip[f] = .35 + .4 * sin(PI * k); s.dip[o] = .45 * (1 - k);
      if (k >= 1) {
        if (f === 0) { const p = s.press || 'none'; s.last = p; s.jumps++; s.top = max(s.top, s.h); s.h = min(NEOL.cap, max(NEOL.low, p === 'perfect' ? s.h + .20 : p === 'good' ? s.h + .10 : p === 'early' ? s.h * .8 : s.h * .86)); s.idle = p === 'none' || p === 'early' ? s.idle + 1 : 0; s.press = null; if (s.quit || s.idle >= 6) { s.over = true; return 'end'; } }
        s.up = o; s.t = 0; s.phase = 'air'; e = 'off';
      }
      return e;
    },
  };
  return s;
}
