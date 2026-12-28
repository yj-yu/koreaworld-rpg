// What a mapped mast or tank is and how large. MEASURED: outline, and the height where it has a tag. The rest is ESTIMATED from the usual proportions, the same ones as
// for the tanks of the building tiles (scripts/mark-korea-tanks.py), and from what is round the place.
import { hash } from '../../../../public/nature/kit.js';
import { NOTE } from '../../../../public/grounds/masts/format.js';
import { area, centroid, smallestRect } from '../shapes.mjs';

const ROUND = .86;     // share of the circle of the same outline length that a round thing fills
const TOWN = 10;       // buildings within 100 m from which a place counts as built up
const LARGEST_TOWER = 14;
const FOREST = 1;      // land cover
const LARGEST = 10;    // metres of radius: a larger outline without a building of the game is that of a site, or a basin
const POINT = { r: 1.6, high: 4 }; // tank without an outline

const chance = (x, z, k) => hash(Math.round(x), Math.round(z), k);
const between = (a, b, t) => Math.round((a + (b - a) * t) * 2) / 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Metres of a height tag, or null. Under 5 m it is not the height of a tower */
export function heightOf({ height }, least = 0) {
  const v = Number(String(height ?? '').replace(/\s*m$/, ''));
  return height !== undefined && v > least && v < 400 ? v : null;
}

/** { x, z, r, round, box }: middle, radius of a circle as large, whether it is round, the smallest rectangle. r is 0 for a point */
export function shapeOf(points) {
  if (points.length < 3) return { x: points[0][0], z: points[0][1], r: 0, round: true, box: null };
  const [x, z] = centroid(points);
  const size = Math.abs(area(points));
  const long = points.reduce((s, p, i) => s + Math.hypot(p[0] - points.at(i - 1)[0], p[1] - points.at(i - 1)[1]), 0);
  return { x, z, r: Math.sqrt(size / Math.PI), round: points.length > 5 && 4 * Math.PI * size / long ** 2 > ROUND, box: smallestRect(points) };
}

/** Usual height of an upright tank */
export const tankHeight = r => (r < 6 ? clamp(r * 2.2, Math.min(5, r * 3.2), 11) : Math.min(20, 10.5 + (r - 6) * .3));

function tank({ tags, shape }) {
  const { r, round, box } = shape;
  const { content = '' } = tags;
  if (!r) {
    if (/fuel|oil|gas/.test(content)) return { kind: 'drum', r: 2.4, deep: .95, high: 2.4, size: true };
    return { kind: 'cone', ...POINT, size: true };
  }
  if (!round && box) {
    const [a, b] = [box.long / 2, box.wide / 2];
    if (b < .5 || a > 16) return { why: 'not the outline of a tank' };
    const lying = /fuel|oil|gas/.test(content) || (a / b > 2.4 && b < 1.9);
    return lying
      ? { kind: 'drum', r: a, deep: Math.min(b, 1.9), high: 2 * Math.min(b, 1.9) + .5, yaw: box.yaw, x: box.x, z: box.z }
      : { kind: 'panel', r: a, deep: b, high: clamp(Math.round(b), 2, 5) + .3, yaw: box.yaw, x: box.x, z: box.z };
  }
  return r > LARGEST ? { why: 'the outline of a site' } : { kind: 'cone', r, high: tankHeight(r) };
}

function silo({ shape: { r } }, seed) {
  if (r > 3) return { why: 'the outline of a site' };
  return { kind: 'bin', r: r ? Math.max(.9, r) : 1.25, high: between(5.5, 7.5, seed(1)), size: !r };
}

function water({ shape: { r, round, box } }, seed) {
  if (r > LARGEST) return { why: 'the outline of a site' };
  const half = r ? clamp(round || !box ? r : box.wide / 2, 1.5, 5) : 2.6;
  return { kind: seed(1) < .55 ? 'legs' : 'shaft', r: half, high: clamp(half * 5, 12, 26), size: !r };
}

/** A mast for aerials: on a hill a frame, among houses a pole */
function mast({ tags, shape, cover, houses }, seed, mobile) {
  const how = tags['tower:construction'] || '';
  const told = heightOf(tags, 5);
  if (how === 'parabol_antenna') return { kind: 'dish', r: shape.r ? clamp(shape.r, 1.5, 12) : 3, high: 6, size: !shape.r, known: true };
  if (/guyed/.test(how)) return { kind: 'guyed', r: .4, high: told ?? between(45, 80, seed(1)), size: true, known: true };
  const pole = how === 'mast' || (!/lattice/.test(how) && (houses >= TOWN || (cover !== FOREST && seed(2) < .5) || (mobile && seed(2) < .7)));
  if (pole) return { kind: 'pole', r: .32, high: told ?? between(16, 26, seed(1)), size: true, known: how === 'mast' };
  const high = told ?? (mobile ? between(20, 30, seed(1)) : between(25, 45, seed(1)));
  return { kind: 'lattice', r: clamp(high / 16, 1.2, 4), high, size: true, known: /lattice/.test(how) };
}

function lookout({ tags, shape: { r, box }, cover }, seed) {
  if (r > LARGEST_TOWER) return { why: 'the outline of a site' };
  const told = heightOf(tags, 5);
  if (told > 40) return { why: 'too high for a frame' };
  const [a, b] = r ? [box.long / 2, box.wide / 2].map(v => clamp(v, 1.9, 4)) : [2.4, 2];
  const high = told ?? (cover === FOREST ? between(8, 12, seed(1)) : between(10, 17, seed(1)));
  return { kind: 'lookout', r: a, deep: b, yaw: r ? box.yaw : seed(3) * Math.PI, high, size: !r };
}

const BY = {
  storage_tank: tank, silo, gasometer: () => ({ why: 'no place without a building' }), water_tower: water, observation: lookout, communication_tower: mast, mobile_phone_tower: (s, seed) => mast(s, seed, true),
};

/** place: { kind, tags, shape, cover, houses }. Answers { kind, x, z, yaw, high, r, deep, look, notes } or { why } */
export function decide(place) {
  const { x, z } = place.shape;
  const seed = k => chance(x, z, 60 + k);
  const made = BY[place.kind](place, seed);
  if (made.why) return made;
  const told = heightOf(place.tags, 5) === made.high;
  const { size, known, ...rest } = made;
  const guess = known === false || ['silo', 'water_tower', 'storage_tank'].includes(place.kind);
  return {
    x, z, deep: 0, yaw: seed(8) * Math.PI * 2, ...rest, look: Math.floor(seed(9) * 16),
    notes: (told ? 0 : NOTE.height) + (size ? NOTE.size : 0) + (guess ? NOTE.kind : 0) + (place.kind === 'mobile_phone_tower' ? NOTE.mobile : 0),
  };
}
