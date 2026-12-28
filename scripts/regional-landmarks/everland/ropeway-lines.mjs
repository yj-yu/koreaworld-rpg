// The two ropeways as lines: where the rope runs, where its pylons stand and how high. Shared by the model (ropeways.mjs) and the ways of the cars.
// Lines: OpenStreetMap (ODbL) ways 474098693 (Sky Cruise) and 1394470096 (Human Sky), metres on the frame of plan.mjs, cut to the open ground before the
// station buildings. Human Sky has three pylons and Sky Cruise five (remontees-mecaniques.net, reportages 6299 and 6294).
// ESTIMATED: where each pylon stands, its height, the gauge and the sag.
import { PI, cos, groundOf, hypot, max, min, round, sin } from './kit.mjs';
import { place } from './plan.mjs';
import { AT } from './tour-routes.mjs';

const ANCHOR = place(...AT);
/** half: half the gauge; y: height of the rope above the ground at each station; pylons: [share of the way, height of the rope above the ground] */
export const LINES = {
  skycruise: { from: [-84, 127], to: [80, -22], half: 2.7, y: 4.4, sag: .008, pylons: [[.045, 6], [.165, 14.6], [.47, 12.6], [.7, 9.6], [.9, 7.6]] },
  humansky: { from: [262, 11], to: [146, -58], half: 2, y: 3.5, sag: .01, pylons: [[.27, 7.4], [.56, 8], [.84, 6.6]] },
};
const g = groundOf(ANCHOR.lat, ANCHOR.lon);
export const ground = g;

/** Everything about one line, from the anchor of the model */
export function ropeway(name) {
  const L = LINES[name], a = L.from.map((v, i) => v - AT[i]), c = L.to.map((v, i) => v - AT[i]), long = hypot(c[0] - a[0], c[1] - a[1]), d = [(c[0] - a[0]) / long, (c[1] - a[1]) / long];
  const at = (t, off = 0) => [a[0] + d[0] * long * t - d[1] * off, a[1] + d[1] * long * t + d[0] * off];
  const holds = [[0, L.y], ...L.pylons, [1, L.y]].map(([t, h]) => ({ t, y: g(...at(t)) + h }));
  /** height of the rope at a share of the way: straight between two supports, with a little sag */
  const height = t => {
    t = max(0, min(1, t));
    const i = min(holds.length - 2, holds.findIndex((_, k) => k + 1 === holds.length - 1 || t <= holds[k + 1].t)), p = holds[i], q = holds[i + 1], k = (t - p.t) / (q.t - p.t);
    return p.y + (q.y - p.y) * k - 4 * L.sag * (q.t - p.t) * long * k * (1 - k);
  };
  return { ...L, a, c, d, long, at, holds, height };
}

/** The round of a car: up on one side, round the upper wheel, down on the other side and round the lower one. Points [x, y, z] at the rope. */
export function circuit(name, step = 1.5) {
  const R = ropeway(name), n = round(R.long / step), bend = 7, out = [];
  const wheel = ([x, z], from) => { for (let i = 1; i < bend; i++) { const u = from + PI * i / bend, s = R.half * cos(u), t = R.half * sin(u); out.push([x - R.d[1] * s + R.d[0] * t, 0, z + R.d[0] * s + R.d[1] * t]); } };
  for (let i = 0; i <= n; i++) { const [x, z] = R.at(i / n, R.half); out.push([x, R.height(i / n), z]); }
  const top = out.length; wheel(R.c, 0); for (let i = top; i < out.length; i++) out[i][1] = R.height(1);
  for (let i = n; i >= 0; i--) { const [x, z] = R.at(i / n, -R.half); out.push([x, R.height(i / n), z]); }
  const low = out.length; wheel(R.a, PI); for (let i = low; i < out.length; i++) out[i][1] = R.height(0);
  return out;
}
