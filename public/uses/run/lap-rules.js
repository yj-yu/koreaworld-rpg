// One lap of a running track in a lane: where one starts, how far one has come, when it does not count. Pure.
//   READ from the data: straight, radius, lanes and lap of the track. World Athletics, technical rule 14: the first lane is measured .3 m outside the inner edge, the
//   others .2 m outside the line on their inside; lanes 1.22 m; everybody runs with the left hand to the inside; who runs farther out starts farther on.
//   ESTIMATED: a runner may leave the lane by half of another one, and for a moment, before the lap does not count.
import { LANE } from '../../grounds/pitches/sizes.js';

const { PI, atan2, hypot, max, min } = Math;
export const LOOSE = LANE / 2;
export const LEFT = 1.5; // seconds outside the lane

/** Radius of the line along which lane n (from 1) is measured */
export const radiusOf = (track, n) => track.radius + (n - 1) * LANE + (n > 1 ? .2 : .3);
export const longOf = (track, n) => 2 * track.straight + 2 * PI * radiusOf(track, n);
/** Metres past the finish line at which lane n starts */
export const staggerOf = (track, n) => max(0, longOf(track, n) - longOf(track, 1));

/** Metres across from the inner edge of the track, below 0 on the field */
export function acrossOf(track, u, v) {
  const d = max(0, Math.abs(u) - track.straight / 2);
  return hypot(d, v) - track.radius;
}
export const laneAt = (track, u, v) => max(1, min(track.lanes, Math.floor(acrossOf(track, u, v) / LANE) + 1));
export const onTrack = (track, u, v, more = 0) => {
  const a = acrossOf(track, u, v);
  return a > -more && a < track.lanes * LANE + more;
};

/** Metres from the finish line along lane n. The finish lies at the end of the straight at +v, runners come towards +u there */
export function progress(track, n, u, v) {
  const r = radiusOf(track, n);
  const [s, h] = [track.straight, track.straight / 2];
  if (u > h) return r * atan2(u - h, v);
  if (u < -h) return PI * r + s + r * atan2(-u - h, -v);
  return v < 0 ? PI * r + h - u : 2 * PI * r + s + u + h;
}

/** The place [u, v] in lane n so many metres from the finish line, and the way one runs there [du, dv] */
export function placeAt(track, n, metres) {
  const r = radiusOf(track, n);
  const [s, h, bend] = [track.straight, track.straight / 2, PI * r];
  let d = metres % longOf(track, n);
  if (d < bend) {
    const t = d / r;
    return { at: [h + r * Math.sin(t), r * Math.cos(t)], way: [Math.cos(t), -Math.sin(t)] };
  }
  d -= bend;
  if (d < s) return { at: [h - d, -r], way: [-1, 0] };
  d -= s;
  if (d < bend) {
    const t = d / r;
    return { at: [-h - r * Math.sin(t), -r * Math.cos(t)], way: [-Math.cos(t), Math.sin(t)] };
  }
  return { at: [-h + d - bend, r], way: [1, 0] };
}

export function createLap(track, n) {
  const long = longOf(track, n);
  const lap = longOf(track, 1);
  const from = staggerOf(track, n);
  const L = { lane: n, lap, from, gone: 0, t: 0, out: 0, over: '' };
  let last = null;
  /** The runner at u, v after dt seconds. 'finish', 'left' once, else '' */
  L.step = (dt, u, v) => {
    if (L.over) return '';
    const s = progress(track, n, u, v);
    let d = last === null ? 0 : s - last;
    if (d > long / 2) d -= long;
    if (d < -long / 2) d += long;
    last = s;
    L.t += dt;
    const inside = (n - 1) * LANE;
    const a = acrossOf(track, u, v);
    L.out = a < inside - LOOSE || a > inside + LANE + LOOSE ? L.out + dt : 0;
    if (L.out > LEFT) return (L.over = 'left');
    L.gone += d;
    if (L.gone < lap) return '';
    if (d > 0) L.t -= dt * (L.gone - lap) / d; // the line was crossed within this step
    return (L.over = 'finish');
  };
  return L;
}

export function clock(t) {
  const m = Math.floor(t / 60);
  const s = (t - 60 * m).toFixed(2);
  return m ? `${m}:${s.padStart(5, '0')}` : s;
}
