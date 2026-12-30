// Where the towers of a section stand and how high they are. Pure.
//   No open map that this project may use gives the towers of these lines, so they are ESTIMATED from the ground as an engineer starts:
//   the rope hangs from station to station; where it would come too near to the ground or the trees, a tower stands on the highest place of
//   dry land there, and spans that are too long for the rope get one more. Published numbers are kept: one tower at Tongyeong, 86 m at
//   Songdo, 155 m at Mokpo.
import { rope } from '../sites/namsan-cable-rules.js';

export const RULE = { step: 20, clear: 15, sea: 26, least: 9, spare: 7, span: 420, over: 1000, apart: 120, most: 75 };
// metres. step: between two looks at the ground; clear, sea: cabin floor over ground and water; spare: what a new tower is higher for the sag beside
// it; span, over: longest span over land and over water; apart: least distance of two towers; most: highest tower without a published height

/** L metres; ya, yb: rope at the ends; ground(s), wet(s): along the section; hang: rope over the cabin floor. -> [[s, y, ground], ...] with both ends */
export function planTowers(L, ya, yb, ground, wet, hang, { towers = Infinity, tall = 0 } = {}) {
  const R = RULE, n = Math.max(2, Math.ceil(L / R.step)), at = i => L * i / n, G = [], W = []; for (let i = 0; i <= n; i++) { G.push(ground(at(i))); W.push(wet(at(i))); }
  const cap = p => (top === Infinity ? top : Math.min(top, 24 + .4 * Math.min(p[0], L - p[0]))); // a high tower close to a station would make the rope too steep
  const need = i => G[i] + hang + (W[i] ? R.sea : R.clear) * Math.min(1, Math.min(i, n - i) * L / n / 110), sup = [[0, ya, G[0]], [L, yb, G[n]]], top = towers < 3 ? Infinity : Math.max(R.most, tall);
  /** place nearest to i between towers a and a + 1 that is dry, or any when the water is too wide for one span */
  const site = (i, a) => {
    const lo = sup[a][0] + R.apart * (a ? 1 : .4), hi = sup[a + 1][0] - R.apart * (a + 1 < sup.length - 1 ? 1 : .4); let any = -1;
    for (let d = 0; d <= n; d++) for (const j of [i - d, i + d]) if (at(j) >= lo && at(j) <= hi) { if (!W[j]) return j; if (any < 0) any = j; }
    return sup[a + 1][0] - sup[a][0] > R.over ? any : -1;
  };
  const put = (j, a, y) => sup.splice(a + 1, 0, [at(j), Math.max(y, G[j] + hang + R.least), G[j]]), free = () => sup.length - 2 < towers;
  for (let turn = 0; turn < 200; turn++) {
    let worst = .5, w = -1, a = 0; for (let i = 1; i < n; i++) { const lack = need(i) - rope(sup, at(i)); if (lack > worst) { worst = lack; w = i; } }
    if (w < 0) break;
    while (sup[a + 1][0] < at(w)) a++;
    const j = free() ? site(w, a) : -1; if (j >= 0) { put(j, a, need(j) + R.spare); continue; } // on the ridge, or on the shore nearest to it
    // no place left: the towers beside it grow, the nearer one more
    const k = (at(w) - sup[a][0]) / (sup[a + 1][0] - sup[a][0]), up = [[a, 1 - k], [a + 1, k]].filter(([q]) => q > 0 && q < sup.length - 1 && sup[q][1] - sup[q][2] < cap(sup[q])), sum = up.reduce((t, [, f]) => t + f * f, 0);
    if (sum < .01) break; for (const [q, f] of up) sup[q][1] = Math.min(sup[q][2] + cap(sup[q]), sup[q][1] + worst * f / sum + .1);
  }
  for (let a = 0; a < sup.length - 1 && free(); a++) { // long spans are divided
    const long = sup[a + 1][0] - sup[a][0], mid = (sup[a][0] + sup[a + 1][0]) / 2; let water = false; for (let i = 0; i <= n; i++) if (W[i] && at(i) > sup[a][0] && at(i) < sup[a + 1][0]) water = true;
    if (long <= (water ? R.over : R.span)) continue;
    const j = site(Math.round(mid / L * n), a); if (j < 0) continue; put(j, a, Math.max(rope(sup, at(j)) + .022 * long, need(j))); a = -1;
  }
  if (tall && sup.length > 2) { // the published height is that of the tallest tower
    const room = p => Math.min(p[0], L - p[0]) > tall * 1.2, high = sup.slice(1, -1).reduce((m, p) => (room(p) - room(m) || p[1] - p[2] - m[1] + m[2]) > 0 ? p : m); if (high[1] - high[2] < tall) high[1] = high[2] + tall;
  }
  return sup;
}
