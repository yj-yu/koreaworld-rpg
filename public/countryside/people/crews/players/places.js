// What the crews of players have to know of a pitch besides the pitch itself: how large the place is, whether a second pitch lies in it, what stands on it.
import { hash } from '../../../../nature/kit.js';
import { homeOf } from '../../../../grounds/pitches/diamond.js';
import { NETS } from '../../../../grounds/pitches/marks/courts.js';

const { abs, ceil, cos, hypot, sin } = Math;
const NEAR = 1500; // metres to the village that tells what kind of place this is
/** The last letter of its name: eup is a town, myeon the country, dong a part of a city */
const KIND = { 면: 0, 읍: .6, 동: 1 };
const TOWN = .8; // no village near: a built-up place

/** 0 in the country to 1 in a city, or null as long as the villages are on their way */
export function sizeOf(env, x, z) {
  const all = env.villages.near(x, z, NEAR);
  if (!all.length) return null;
  let best = all[0];
  for (const v of all) if (hypot(v.x - x, v.z - z) < hypot(best.x - x, best.z - z)) best = v;
  return KIND[env.villages.town(best)?.town.slice(-1)] ?? TOWN;
}
export const UNKNOWN = TOWN;

const local = (p, x, z) => [cos(p.yaw) * (x - p.x) - sin(p.yaw) * (z - p.z), sin(p.yaw) * (x - p.x) + cos(p.yaw) * (z - p.z)];
/** Share of q that lies on p, by a grid of points */
function share(p, q) {
  let n = 0;
  for (let i = -3; i <= 3; i++) {
    for (let j = -3; j <= 3; j++) {
      const [u, v] = [i / 6 * q.long * .96, j / 6 * q.wide * .96];
      const [a, b] = local(p, q.x + cos(q.yaw) * u + sin(q.yaw) * v, q.z - sin(q.yaw) * u + cos(q.yaw) * v);
      if (abs(a) < p.long / 2 && abs(b) < p.wide / 2) n++;
    }
  }
  return n / 49;
}
const rank = p => (p.raised ? 2 : 1) + hash(Math.round(p.x), Math.round(p.z), 95);

/** Does another pitch lie in this one, on which they play instead? The field inside a running track is none of its lanes. others: pitches near by */
export const givesWay = (p, others) => p.kind !== 'track' && others.some(q => q !== p && q.kind !== 'track' && q.kind !== 'plain' && hypot(q.x - p.x, q.z - p.z) < q.r + p.r && rank(q) > rank(p) && (share(p, q) > .02 || share(q, p) > .02));

/** The things that stand on a pitch: [[u, v, r] ...] in its frame, from the sites it is drawn with (public/grounds/pitches/parts.js) */
export function thingsOn(pitch, parts) {
  const out = [];
  for (const t of parts) {
    if (t.part === 'mast') out.push([t.u, t.v, .3]);
    else if (t.part === 'goal') for (const e of [-1, 0, 1]) out.push([t.way * (t.end + t.size[2] / 2), e * t.size[0] / 2, t.size[2] / 2]);
    else if (t.part === 'hoop' || t.part === 'net') {
      const { turned, u, v, long, wide, kind } = t.court;
      const at = (a, b) => (turned ? [u - b, v + a] : [u + a, v + b]);
      if (t.part === 'hoop') out.push([...at(t.way * (long / 2 + .6), 0), .3]);
      else {
        const half = wide / 2 + NETS[kind][3];
        for (let i = 0, n = ceil(half * 2); i <= n; i++) out.push([...at(0, (i / n * 2 - 1) * half), .1]);
      }
    } else if (t.part === 'ramp') out.push([t.u, t.v, t.r]);
    else if (t.part === 'target') out.push([t.u, t.v, 1.2]);
  }
  if (pitch.kind === 'baseball') out.push([homeOf(pitch)[0], homeOf(pitch)[1] + 9, .1]);
  return out;
}
