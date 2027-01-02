// Cuts the pens of a zoo into sites of the countryside, small enough to come and go one by one: lengths of fence, things, the net over an aviary, boards.
import { hash } from '../nature/kit.js';
import { circle, walk } from './format.js';
import { STYLES, styleOf } from './styles.js';

const PANELS = 10; // of a fence in one site
const LONE = { shelter: 7, pool: 5, ledge: 3, log: 3, frame: 4.2, ropes: 4.4, rack: 2.4, tall: 2, bales: 2.6, perch: 2.4, reeds: 2.4, trough: 2 };

export function fenceSites(pen) {
  const style = styleOf(pen);
  const line = walk(pen.outline, STYLES[style].step);
  const n = Math.ceil((line.length - 1) / PANELS);
  const each = (line.length - 1) / n;
  return Array.from({ length: n }, (_, i) => {
    const points = line.slice(Math.round(i * each), Math.round((i + 1) * each) + 1);
    const c = circle(points);
    return { kind: 'fence', style, points, ...c, r: c.r + .5, k: `${pen.key}f${i}` };
  });
}

const thingSite = (pen, t, i) => ({ kind: 'thing', ...t, breed: pen.breeds[0], r: LONE[t.t] * Math.max(1, t.t === 'pool' ? t.a : 1), seed: Math.floor(hash(t.x, t.z, 51) * 1e5), k: `${pen.key}t${i}` });

/** Every site of a decoded zoo */
export function sitesOf(zoo) {
  const out = [];
  for (const pen of zoo.pens) {
    out.push(...fenceSites(pen), ...pen.things.map((t, i) => thingSite(pen, t, i)));
    if (pen.kind === 'net') {
      const c = circle(pen.outline);
      out.push({ kind: 'net', outline: walk(pen.outline, 5.5).slice(0, -1), ...c, r: c.r + .5, k: `${pen.key}n` });
    }
    if (pen.board) out.push({ kind: 'board', ...pen.board, name: pen.name, zoo, high: STYLES[styleOf(pen)].high, r: 1.6, k: `${pen.key}b` });
  }
  return out;
}
