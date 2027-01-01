// Laying things into a farm (createPlot of ../pits/plot.mjs): long houses in rows, large ones side by side, small ones where there is room
import { KINDS } from '../../../../public/grounds/farms/format.js';
import { hash } from '../../../../public/nature/kit.js';
import { maker } from '../pits/plot.mjs';
import { placer } from '../shapes.mjs';

export const thing = maker(KINDS);
const STEP = 2; // metres between the places looked at along a row
const RISE = .13; // metres the ground may rise for each metre along a house

/** The outline in a frame turned by yaw round its middle: { x, z, yaw, at(u, v) -> world, u0, u1, v0, v1 } */
export function frameOf(ring, { x, z }, yaw) {
  const at = placer({ x, z, yaw });
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const P = ring.map(p => [c * (p[0] - x) - s * (p[1] - z), s * (p[0] - x) + c * (p[1] - z)]);
  const [us, vs] = [0, 1].map(k => P.map(p => p[k]));
  return { x, z, yaw, at, u0: Math.min(...us), u1: Math.max(...us), v0: Math.min(...vs), v1: Math.max(...vs) };
}

/** Whether the ground under a box is even enough for a long house: across it, and from end to end */
export function lies(plot, b, across = 1.3) {
  if (!plot.relief) return true;
  const at = placer(b);
  const h = (u, v) => plot.relief.at(...at(u * b.w / 2, v * b.d / 2));
  const mid = [-1, 0, 1].map(u => h(u, 0));
  if (Math.abs(mid[2] - mid[0]) > RISE * b.w || Math.abs(mid[1] - (mid[0] + mid[2]) / 2) > 1.2) return false;
  return [-1, 0, 1].every(u => Math.abs(h(u, 1) - h(u, -1)) < across);
}

/**
 * Rows of things of one width: make(u, v, long) for every free stretch of a row between `least` and `most` metres, gap metres apart, lane metres between two in line.
 * The rows begin at the lower edge of the frame
 */
export function rows(plot, frame, { wide, gap, lane, least, most }, make) {
  const pitch = wide + gap;
  const count = Math.floor((frame.v1 - frame.v0 + gap) / pitch);
  const first = (frame.v0 + frame.v1) / 2 - (count - 1) / 2 * pitch;
  const slabs = Math.max(1, Math.ceil((frame.u1 - frame.u0 + lane) / (most + lane)));
  const size = (frame.u1 - frame.u0 + lane) / slabs;
  const out = [];
  for (let k = 0; k < slabs; k++) {
    const [a, b] = [frame.u0 + k * size, frame.u0 + (k + 1) * size - lane];
    const n = Math.floor((b - a) / STEP);
    for (let j = 0; j < count; j++) {
      const v = first + j * pitch;
      const free = i => [-.5, 0, .5].every(e => plot.open(...frame.at(a + i * STEP, v + e * (wide + .4))));
      for (let i = 0, from = -1; i <= n + 1; i++) {
        const good = i <= n && free(i);
        if (good && from < 0) from = i;
        if (good || from < 0) continue;
        const long = (i - 1 - from) * STEP;
        if (long >= least) out.push(...split(plot, frame, make, a + from * STEP, long, v, least));
        from = -1;
      }
    }
  }
  return out;
}

/** One house on a stretch, two where the ground bends too much for one */
function split(plot, frame, make, u, long, v, least, deep = 0) {
  const [x, z] = frame.at(u + long / 2, v);
  const t = make(x, z, Math.floor(long * 10) / 10);
  if (lies(plot, t) && !plot.boxes.some(o => near(o, t))) {
    plot.take(t);
    return [t];
  }
  if (deep > 1 || long / 2 - 2 < least) return [];
  return [u, u + long / 2 + 1].flatMap(a => split(plot, frame, make, a, long / 2 - 1, v, least, deep + 1));
}

/** Cheap test of two boxes that lie in line or square to each other, else by circles inside them */
function near(a, b, m = .5) {
  const [s, c] = [Math.sin(a.yaw), Math.cos(a.yaw)];
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  if (Math.hypot(dx, dz) > (Math.hypot(a.w, a.d) + Math.hypot(b.w, b.d)) / 2 + m) return false;
  const [u, v] = [Math.abs(c * dx - s * dz), Math.abs(s * dx + c * dz)];
  const t = Math.abs(Math.sin(a.yaw - b.yaw));
  const q = Math.abs(Math.cos(a.yaw - b.yaw));
  return u < (a.w + b.w * q + b.d * t) / 2 + m && v < (a.d + b.w * t + b.d * q) / 2 + m;
}

/** Large blocks side by side, of each place the largest that fits. sizes: [[long, wide] ...], the best first */
export function blocks(plot, frame, sizes, lane, make) {
  const out = [];
  const [long] = sizes[0];
  const slabs = Math.max(1, Math.round((frame.u1 - frame.u0 + lane) / (long + lane)));
  const size = (frame.u1 - frame.u0 + lane) / slabs;
  for (let k = 0; k < slabs; k++) {
    const u = frame.u0 + (k + .5) * size - lane / 2;
    for (let v = frame.v0 + 1; v < frame.v1 - 10;) {
      let step = 4;
      for (const [l, w] of sizes) {
        if (l > size - lane + .1 && k + 1 < slabs || v + w > frame.v1) continue;
        const t = make(...frame.at(u, v + w / 2), l, w);
        if (!lies(plot, t, 1.6) || !plot.clear(t)) continue;
        plot.take(t);
        out.push(t);
        step = w + lane;
        break;
      }
      v += step;
    }
  }
  return out;
}

/** The first of the places at which a thing has room, taken: the thing or null. yaws: ways it may lie */
export function put(plot, places, yaws, make, { level = .9, margin = .2 } = {}) {
  for (const p of places) {
    if (!plot.open(p.x, p.z)) continue;
    for (const yaw of yaws) {
      const t = make(p.x, p.z, yaw);
      if (!plot.fits([t], { level, margin })) continue;
      plot.take(t);
      return t;
    }
  }
  return null;
}

export const lookOf = (seed, k) => Math.floor(hash(seed, k, 503) * 16);
