// Pitches that lie on each other: the same one mapped twice, courts on a larger yard, pitches inside a running track
import { placer } from '../shapes.mjs';
import { FAN } from '../../../../public/grounds/pitches/sizes.js';

const SQUARE = 250;

/** The rectangle a pitch covers. Of a ball park only the inner part, its round side is not a rectangle */
export const plate = p => (p.kind === 'baseball' ? { ...p, long: p.radius * 1.1, wide: p.radius * .95 } : p);
export const reach = p => (p.kind === 'baseball' ? FAN.reach * p.radius : Math.hypot(p.long, p.wide) / 2);

/** Place of a world point in the frame of a pitch */
export const local = (p, x, z) => {
  const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  return [c * (x - p.x) - s * (z - p.z), s * (x - p.x) + c * (z - p.z)];
};

/** Share of a that lies on b, from 64 points. edge: metres by which b counts as larger */
export function shareOn(a, b, edge = 0) {
  const [A, B] = [plate(a), plate(b)];
  const at = placer(A);
  let n = 0;
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) {
      const [u, v] = local(B, ...at(((i + .5) / 8 - .5) * A.long, ((j + .5) / 8 - .5) * A.wide));
      if (Math.abs(u) <= B.long / 2 + edge && Math.abs(v) <= B.wide / 2 + edge) n++;
    }
  }
  return n / 64;
}

/** near(p, r): the pitches put in whose circle comes within r of it */
export function shelf() {
  const of = new Map();
  let most = 0;
  const key = (i, j) => i + ',' + j;
  return {
    put(p) {
      const k = key(Math.floor(p.x / SQUARE), Math.floor(p.z / SQUARE));
      if (!of.has(k)) of.set(k, []);
      of.get(k).push(p);
      most = Math.max(most, reach(p));
    },
    near(p, r = 0) {
      const far = reach(p) + most + r;
      const out = [];
      for (let i = Math.floor((p.x - far) / SQUARE); i <= Math.floor((p.x + far) / SQUARE); i++) {
        for (let j = Math.floor((p.z - far) / SQUARE); j <= Math.floor((p.z + far) / SQUARE); j++) {
          for (const q of of.get(key(i, j)) || []) if (q !== p && Math.hypot(q.x - p.x, q.z - p.z) < reach(p) + reach(q) + r) out.push(q);
        }
      }
      return out;
    },
  };
}

const area = p => plate(p).long * plate(p).wide;
/** What stands first: a track, then what the map names, then the larger */
const rank = p => (p.kind === 'track' ? 4 : 0) + (p.estimated ? 0 : 2);
const OPEN = new Set(['yard', 'plain']);

/**
 * Decides over every pair. all: pitches; drop(p, why). A smaller pitch may lie at the edge of a larger open one and is raised there;
 * in the middle it takes the lines from a yard. Answers those that stay
 */
export function settle(all, drop) {
  const kept = shelf();
  const out = [];
  const order = [...all].sort((a, b) => rank(b) - rank(a) || area(b) - area(a) || (a.id < b.id ? -1 : 1));
  for (let p of order) {
    let why = null;
    for (const q of kept.near(p)) {
      if (q.kind === 'track') {
        why = onTrack(p, q);
        if (why) break;
        continue;
      }
      const [on, under] = [shareOn(p, q), shareOn(q, p)];
      if (on < .04 && under < .04) continue;
      const [small, large] = area(p) <= area(q) ? [p, q] : [q, p];
      const share = Math.max(on, under);
      const alike = area(small) / area(large) > .5;
      if (alike || share < .9 || !OPEN.has(large.kind) || small.raised || large.raised) {
        why = alike && share > .6 ? 'mapped twice' : 'on another pitch';
        break;
      }
      small.raised = true;
      const [u, v] = local(large, small.x, small.z);
      if (large.kind === 'yard' && Math.abs(u) < large.lineLong / 2 && Math.abs(v) < large.lineWide / 2) bare(large);
    }
    if (why) {
      drop(p, why);
      continue;
    }
    kept.put(p);
    out.push(p);
  }
  return out;
}

/** A yard without lines and goals */
function bare(p) {
  p.kind = 'plain';
  delete p.lineLong;
  delete p.lineWide;
}

/** A pitch at a track: inside it belongs to it and lies on its field, outside it stands alone, across the lanes it goes */
function onTrack(p, t) {
  const at = placer(p);
  let [inside, outside] = [true, true];
  const band = t.radius + t.lanes * 1.22;
  for (let i = 0; i <= 8; i++) {
    for (let j = 0; j <= 8; j++) {
      const [u, v] = local(t, ...at((i / 8 - .5) * plate(p).long, (j / 8 - .5) * plate(p).wide));
      const d = Math.hypot(Math.max(0, Math.abs(u) - t.straight / 2), v);
      if (d > t.radius - .2) inside = false;
      if (d < band + .3) outside = false;
    }
  }
  if (inside) {
    p.raised = true;
    return null;
  }
  return outside ? null : 'on another pitch';
}
