// The sancheoneo ice festival of Hwacheon: days, hours, fee, and the fishing itself. Pure.
//   9 to 31 January 2027 on the Hwacheoncheon, 9:00 to 18:00, night fishing 18:00 to 21:00 (Hwacheon county and KTO, by kukinews.com
//   kuk202612220082 and mom-mom.net 6aa7a643502611a53198a70a). Fee 25,000 won, of which 15,000 come back as local vouchers one day and as farm
//   coupons the next (news.mtn.co.kr 2026121411421620337). The holes are drilled beforehand, about 9,000 and later 12,000 of them in 2026
//   (kukinews.com kuk202601240008): a visitor clears the thin new ice and lets the lure down to the ground, then lifts it by 10 to 50 cm again
//   and again, where the fish swim (m.seoul.co.kr 20060119302003).
//   The dates of later years are not known: 23 days from the second Saturday of January (as in 2026 and 2027).
//   Estimates: depth of the water, how fish bite, sizes of the fish, which stretch of the stream is the field shown here.
import { dayNumber, dateOf } from '../when.js';

export const FEE = 25000, BACK = 15000;
export const first = y => { const a = dateOf(dayNumber(y, 1, 1)); return a.n + (6 - a.dow + 7) % 7 + 7; };
export const inSeason = d => d.n >= first(d.y) && d.n < first(d.y) + 23;
export const nextFirst = d => (d.n < first(d.y) + 23 ? first(d.y) : first(d.y + 1));
export const isOpen = d => inSeason(d) && d.h >= 9 && d.h < 21, isNight = d => d.h >= 18;

// Map metres. The river differs a little with the map tiles that are loaded, so the field is laid where the water is: the place nearest to the
// hint with water under it. { x, z, bank: metres from its middle to the western shore }, null when there is no such place
export const FIELD = { x: 64670, z: -59745, hw: 26, hd: 32, top: .14 };
export function layField(wet) {
  const { hw, hd } = FIELD; let best = null, most = 0;
  for (let i = 0; i < 700; i++) {
    const d = 9 * Math.sqrt(i), a = i * 2.39996, x = FIELD.x + Math.cos(a) * d, z = FIELD.z + Math.sin(a) * d; let n = 0;
    for (let u = -2; u <= 2; u++) for (let v = -3; v <= 3; v++) if (wet(x + u / 2 * hw, z + v / 3 * hd)) n++; if (n > most) { most = n; best = { x, z }; } if (n === 35) break;
  }
  if (most < 30) return null; let bank = 0; while (bank < 120 && wet(best.x - bank, best.z)) bank += 1; return { ...best, bank };
}
/** holes in rows, 2.4 m apart on the part near the gate; metres from the middle of the field */
export const HOLES = Array.from({ length: 96 }, (_, i) => [-18 + (i % 12) * 2.4 + (i / 12 & 1) * .6, -14 + Math.floor(i / 12) * 2.8 + .25 * Math.sin(i * 5.1)]);
export const DEPTH = 1.8, SKIM = 3, PULL = 5;

/** One hole and one rod. press(): what the hand does means something else in each state. rnd: 0 to 1 */
export function createHole(rnd = Math.random) {
  const h = {
    state: 'skim', left: SKIM, deep: 0, lift: 0, charm: 0, need: 5 + rnd() * 5, t: 0, last: -9, up: 0, size: 0,
    press() {
      const gap = h.t - h.last; h.last = h.t;
      if (h.state === 'skim') { if (--h.left <= 0) { h.state = 'sink'; return 'clear'; } return 'skim'; }
      if (h.state === 'wait') { h.lift = 1; const good = gap > .6 && gap < 2.4; h.charm = Math.max(0, h.charm + (good ? 1 : -.4)); return good ? 'jig' : 'wild'; }
      if (h.state === 'bite') { h.state = 'pull'; h.up = 0; h.size = Math.round(20 + 15 * rnd() ** 1.6); return 'hooked'; }
      if (h.state === 'pull') { h.up++; if (h.up < PULL) return 'pull'; h.state = 'done'; return 'catch'; }
      return '';
    },
    step(dt) {
      h.t += dt; h.lift = Math.max(0, h.lift - dt * 1.5);
      if (h.state === 'sink') { h.deep = Math.min(DEPTH, h.deep + dt * 1.1); if (h.deep === DEPTH) { h.state = 'wait'; h.last = h.t; return 'ground'; } }
      if (h.state === 'wait' && h.charm >= h.need && h.t - h.last > .35) { h.state = 'bite'; h.at = h.t; return 'bite'; }
      if (h.state === 'bite' && h.t - h.at > 1.2) { h.state = 'wait'; h.charm = h.need - 3; h.last = h.t; return 'lost'; }
      if (h.state === 'pull' && h.t - h.last > 1.7) { h.last = h.t; if (--h.up < 0) { h.state = 'wait'; h.charm = h.need - 3; return 'off'; } return 'slip'; }
      return '';
    },
    again() { Object.assign(h, { state: 'sink', deep: 0, charm: 0, need: 5 + rnd() * 5, up: 0 }); },
    /** metres of the lure under the ice */
    get lure() { return h.state === 'skim' ? 0 : h.state === 'pull' ? DEPTH * (1 - h.up / PULL) : h.state === 'done' ? -.5 : h.deep - .35 * h.lift; },
  };
  return h;
}
