// What is known of each mouth while it is out of sight. The terrain reaches some 2 km, a tunnel up to 17: inside one,
// neither mouth may be loaded. A mouth that was drawn is remembered as it was. For one never seen the ground in front of
// it is asked from the elevation tiles, so the floor already leads to the right height and does not jump on arrival.
import { RUN, GRADE } from './approach.js';
const { hypot, max, min } = Math, KEEP = 200, DEEPEST = 26;
const EVERY = 30; // metres between the samples of an approach

// heights: ground from RUN metres out to the mouth. The rule of approach.js, on a straight line.
export function levelFrom(heights, step = EVERY) {
  let y = null;
  for (const h of heights) y = y == null ? h : max(h - DEEPEST, min(h, y + GRADE * step));
  return y;
}

// ask(x, z) resolves to [height, 1 when exact], onNews() is called when an answer came in
export function createMemory({ ask, lift, onNews }) {
  const mouths = new Map(), key = (t, e) => t.id + ':' + e;
  const put = (k, v) => { mouths.delete(k); mouths.set(k, v); if (mouths.size > KEEP) mouths.delete(mouths.keys().next().value); return v; };
  return {
    get: (t, e) => mouths.get(key(t, e)) || null,
    // y: level of the drawn track at the mouth, cover: metres of open tube in front of the hill, -1 without a portal
    seen(t, e, y, cover) { put(key(t, e), { y, cover, seen: true }); },
    // Ask once. A mouth that is drawn later replaces the answer.
    want(t, e) {
      const k = key(t, e); if (mouths.has(k) || !ask) return;
      const own = put(k, { y: null, cover: -1, seen: false });
      const T = t.tracks[0], p = e ? T.at(-1) : T[0], q = e ? T.at(-2) : T[1], l = hypot(q[0] - p[0], q[1] - p[1]) || 1, ux = (p[0] - q[0]) / l, uz = (p[1] - q[1]) / l;
      const asks = []; for (let d = RUN; d >= 0; d -= EVERY) asks.push(ask(p[0] + ux * d, p[1] + uz * d));
      Promise.all(asks).then(a => {
        if (mouths.get(k) !== own) return;
        if (a.some(v => !v || !v[1])) { mouths.delete(k); return; } // only an overview so far: ask again with the next build
        own.y = levelFrom(a.map(v => v[0] + lift)); onNews?.();
      }, () => { if (mouths.get(k) === own) mouths.delete(k); });
    },
  };
}
