import { times, sun } from './solar.js';
import { footprint, covers } from './garden.js';

export const crops = [
  { name: ['빈 화단', 'Bare soil'], color: '#ad7b57' },
  { name: ['달잎', 'Moonleaf'], min: 0, max: 3, color: '#bcd2ff' },
  { name: ['나비풀', 'Winggrass'], min: 4, max: 6, color: '#8bffcb' },
  { name: ['금빛꽃', 'Goldbloom'], min: 7, max: 9, color: '#ffb044' }
];
export const heights = [0, .75, 1.5, 2.25];
export const courtyards = [
  {
    name: ['골목 온실', 'Lane greenhouse'],
    plants: ['.......', '.33333.', '..222..', '.21112.', '..222..', '.33333.', '.......'],
    roofs: ['.......', '.......', '.......', '..111..', '..222..', '.......', '.......']
  },
  {
    name: ['아치 길', 'Arch walk'],
    plants: ['.3...3.', '.2...2.', '.2...2.', '.1...1.', '.1...1.', '.2...2.', '.3...3.'],
    roofs: ['.......', '.......', '.22222.', '.3...3.', '.3...3.', '.1...1.', '.......']
  },
  {
    name: ['빈 마당', 'Empty yard'],
    plants: Array(7).fill('.......'), roofs: Array(7).fill('.......')
  }
];

export function start(i) {
  const { plants, roofs } = courtyards[i];
  const digits = rows => Array.from(rows.join(''), c => c === '.' ? 0 : Number(c));
  return { plants: digits(plants), roofs: digits(roofs) };
}

export function pack({ plants, roofs }) {
  return plants.map((p, i) => (p + roofs[i] * 4).toString(16)).join('');
}

export function unpack(raw) {
  if (typeof raw !== 'string' || raw.length !== 49 || /[^0-9a-f]/.test(raw)) return null;
  const digits = Array.from(raw, v => Number.parseInt(v, 16));
  return { plants: digits.map(v => v % 4), roofs: digits.map(v => v >> 2) };
}

export function setTile(design, layer, index, value) {
  if (!['plants', 'roofs'].includes(layer) || !Number.isInteger(index) || index < 0 || index >= 49 ||
      !Number.isInteger(value) || value < 0 || value >= 4) throw new RangeError('Invalid edit');
  const next = design[layer].slice();
  next[index] = value;
  return { ...design, [layer]: next };
}

export function daylight(design, season) {
  const roofs = [];
  design.roofs.forEach((v, i) => {
    if (v) roofs.push({ i, x: i % 7 + .5, y: Math.floor(i / 7) + .5, h: heights[v], width: 1, depth: 1 });
  });
  const day = times.map(hour => {
    const sky = sun(hour, season);
    const shadows = roofs.map(roof => footprint(roof, sky));
    const blocked = design.plants.map((_, i) => shadows.filter(rect => covers(rect, i)).map(rect => rect.i));
    return { hour, sky, blocked, shadows };
  });
  let planted = 0, happy = 0;
  const report = design.plants.map((p, i) => {
    const count = day.filter(frame => !frame.blocked[i].length).length;
    if (!p) return { count, need: null };
    planted++;
    const { min, max } = crops[p];
    const need = count < min ? min - count : count > max ? max - count : 0;
    if (!need) happy++;
    return { count, need };
  });
  return { day, report, planted, happy };
}
