// What hangs solid round the player in a drying yard, pure rules without three.js: single fish, bundles of leaves, strings of persimmons and the bars and posts that
// carry them, at the places where the flat racks of drying-paint.js show them further away.
import { POST, UNITS } from './drying-paint.js';
import { RACK, hung } from './drying-racks.js';
import { BARE, PERSIMMON } from './drying-sheds.js';

export const MOST = 640;
/** Metres round the player by load: leaves and fruit hang closer than fish */
export const REACH = [6.4, 6.4, 4.4, 4.4];
/** Kinds of a thing: the loads 0 to 3, then a log or pipe */
export const POLE = 4;
export const UPRIGHT = 9; // instead of the slope a bar follows

const { abs, ceil, cos, floor, max, min, sin, sqrt } = Math;
const fract = v => v - floor(v);
/** The draw of the shader, frmH() */
export function draw(x, y) {
  let [a, b, c] = [fract(x * .1031), fract(y * .1030), fract(x * .0973)];
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  a += d;
  b += d;
  c += d;
  return fract((a + b) * c);
}

const loadOf = p => (p.count >= BARE ? p.count - BARE : p.count);

/** Racks with a load whose middle line comes within r of a place, from the blocks of farmland.js */
export function racksNear(blocks, px, pz, r) {
  const out = [];
  for (const block of blocks.values()) {
    if (block?.farm !== 'racks' && block?.farm !== 'sheds') continue;
    if (abs((block.i + .5) * 240 - px) > 180 + r || abs((block.j + .5) * 240 - pz) > 180 + r) continue;
    for (const p of block.pieces) {
      if (p.kind !== RACK || abs(sin(p.yaw) * (px - p.x) + cos(p.yaw) * (pz - p.z)) > r) continue;
      if (abs(cos(p.yaw) * (px - p.x) - sin(p.yaw) * (pz - p.z)) < p.l / 2 + r) out.push(p);
    }
  }
  return out;
}

/** The things of one rack within r: [kind, x, y, z, yaw, length, draw, second draw]. A log or pipe has its load and its slope in place of the draws */
function* things(p, px, pz, r, day) {
  const load = loadOf(p);
  const { bars, step, size } = UNITS[load];
  const [c, s] = [cos(p.yaw), sin(p.yaw)];
  const across = s * (px - p.x) + c * (pz - p.z);
  if (abs(across) > r) return;
  const mid = c * (px - p.x) - s * (pz - p.z) + p.l / 2;
  const half = sqrt(r * r - across * across);
  const at = u => [p.x + c * (u - p.l / 2), p.y + (u / p.l - .5) * p.rise, p.z - s * (u - p.l / 2)];
  for (let k = max(0, floor((mid - half) / POST)); k * POST < min(p.l, mid + half); k++) {
    const [x, y, z] = at(min(p.l, (k + .5) * POST));
    yield [POLE, x, y, z, p.yaw, p.h, load, UPRIGHT];
    for (const h of bars) yield [POLE, x, y + h, z, p.yaw, min(POST, p.l - k * POST), load, p.rise / p.l];
  }
  if (p.count >= BARE || (load < 2 && !hung(day))) return;
  for (let k = max(0, ceil((mid - half) / step - .5)); (k + .5) * step < min(p.l, mid + half); k++) {
    const [x, y, z] = at((k + .5) * step);
    for (const h of bars) {
      const n = draw(k, h + p.seed * 50);
      yield [load, x, y + h, z, p.yaw, size * (load === PERSIMMON ? 1 : .85 + .3 * n), n, draw(k, h + 5)];
    }
  }
}

/** { list, r }: everything within r of the player. Where that is too much the circle shrinks: the flat racks fill what is left */
export function around(racks, px, pz, day) {
  if (!racks.length) return { list: [], r: 0 };
  let r = min(...racks.map(p => REACH[loadOf(p)]));
  for (;;) {
    const list = [];
    for (const p of racks) for (const t of things(p, px, pz, r, day)) list.push(t);
    if (list.length <= MOST || r < 1) return { list: list.slice(0, MOST), r };
    r *= .88;
  }
}
