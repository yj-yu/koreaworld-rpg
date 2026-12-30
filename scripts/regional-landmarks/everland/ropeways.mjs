// Sky Cruise and Human Sky: ropes, pylons, wheels and the open landings. Cabins and chairs: tour-vehicles.mjs. Lines: ropeway-lines.mjs.
import { FIXED } from '../../../public/rides/everland/tours.js';
import { LIT, WALL, bar, builder, lathe, tube } from './kit.mjs';
import { ground as g, ropeway } from './ropeway-lines.mjs';

const STEEL = '#8d9498', LOOK = { skycruise: { roof: '#c8574a', deck: '#cdbf9f', long: 5 }, humansky: { roof: '#3f7f94', deck: '#b9b2a2', long: 3.6 } };

function rope(b, R) {
  const n = Math.round(R.long / 6);
  for (const s of [-1, 1]) tube(b, Array.from({ length: n + 1 }, (_, i) => { const [x, z] = R.at(i / n, s * R.half); return [x, R.height(i / n) + .06, z]; }), .035, '#3c4043', { sides: 3 });
}
/** Round mast with a cross arm and a battery of wheels on each side */
function pylon(b, R, t) {
  const [x, z] = R.at(t), y = R.height(t), e = 1.7 / R.long;
  lathe(b, x, z, [[.75, g(x, z) - 2.5], [.72, g(x, z) + .4], [.34, y + .7], [0, y + .75]], ['#a9a497', STEEL, STEEL], { sides: 6 });
  const arm = s => { const p = R.at(t, s * (R.half + .3)); return [p[0], y + .55, p[1]]; }; bar(b, arm(-1), arm(1), .16, STEEL, { caps: true });
  for (const s of [-1, 1]) { const p = k => { const q = R.at(t + k * e, s * (R.half + .14)); return [q[0], R.height(t + k * e) + .22, q[1]]; }; bar(b, p(-1), p(1), .13, '#50565a', { r2: .1, caps: true }); }
}
/** Landing: the big wheel on a post under a flat roof, a floor that the cars pass over, steps and lamps. out: 1 at the lower end, -1 at the upper one */
function landing(b, R, t, out, { roof, deck, long }) {
  const far = long + R.half, T = k => t + out * k / R.long, at = (k, w, y) => { const [x, z] = R.at(T(k), w); return [x, y, z]; }, [cx, cz] = R.at(t), y = R.height(t), wide = R.half + 2.6;
  const corners = [[-far, -wide], [far * .55, -wide], [far * .55, wide], [-far, wide]], high = Math.max(...corners.map(([k, w]) => { const [x, , z] = at(k, w, 0); return g(x, z); })), floor = Math.min(high + .15, y - 3.45);
  const slab = (y0, y1, hex, grow = 0) => {
    const q = corners.map(([k, w]) => [k + Math.sign(k) * grow, w + Math.sign(w) * grow]), low = q.map(([k, w]) => at(k, w, y0)), top = q.map(([k, w]) => at(k, w, y1)), flip = out < 0;
    b.pushQuad(WALL, ...(flip ? top : [...top].reverse()), hex); b.pushQuad(WALL, ...(flip ? [...low].reverse() : low), hex);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, f = [low[i], low[j], top[j], top[i]]; b.pushQuad(WALL, ...(flip ? f.reverse() : f), hex); }
  };
  slab(floor - 5, floor, deck); slab(y + 1.5, y + 1.75, roof, .7);
  lathe(b, cx, cz, [[.4, floor - .1], [.34, y - .3], [.34, y + 1.4]], STEEL, { sides: 8 });
  lathe(b, cx, cz, [[.3, y - .08], [R.half, y - .08], [R.half, y + .14], [.3, y + .14]], ['#d9b24c', '#c39a34', '#d9b24c'], { sides: 12 });
  for (const [k, w] of corners) bar(b, at(k * .94, w * .94, floor), at(k * .94, w * .94, y + 1.4), .13, STEEL);
  for (const w of [-1, 1]) { const k = -far * .4; bar(b, at(k, w * (R.half + 1.6), y + 1.2), at(k, w * (R.half + 1.6), y + 1.5), .16, '#ffe2a6', { bucket: LIT, caps: true }); }
  bar(b, at(-far * .96, -wide * .9, floor + 1), at(-far * .96, wide * .9, floor + 1), .05, '#e8dcc0');
}
const lines = () => ['skycruise', 'humansky'].map(name => [ropeway(name), LOOK[name]]);
/** One fixed part of the rides for each line. FIXED says how far it lies from the anchor of the safaris. */
export const ROPES = Object.fromEntries(Object.keys(LOOK).map(name => ['ropes-' + name, out => {
  const b = builder(1988), R = ropeway(name), { p } = FIXED.find(f => f.name === 'ropes-' + name);
  rope(b, R); for (const [t] of R.pylons) pylon(b, R, t); landing(b, R, 0, 1, LOOK[name]); landing(b, R, 1, -1, LOOK[name]);
  b.buckets.forEach((k, i) => { for (let c = 0; c < k.pos.length; c++) k.pos[c] -= p[c % 3]; Object.assign(out.buckets[i], k); });
}]));

const near = p => p.map(v => +v.toFixed(1));
/** Clear circles under the ropes, wider at the pylons and the landings */
export const underRopes = () => lines().flatMap(([R]) => { const n = Math.round(R.long / 9); return [...[0, ...R.pylons.map(p => p[0]), 1].map(t => [...near(R.at(t)), 8]), ...Array.from({ length: n }, (_, i) => [...near(R.at((i + .5) / n)), 6])]; });
