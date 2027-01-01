// Puts mapped numbers and names on the buildings the game draws outside Seoul. Pure: the buildings come in through `blocks`.
// Rule: the mapped point (a point inside the OpenStreetMap outline) must lie inside exactly one game outline tall enough for the lettering.
// There is no nearest-neighbour step, because the next block of an estate is 30 m away and would take the wrong number.
import { pip } from '../../patch-korea-buildings-overture.mjs';
import { minAreaRect } from '../../../src/footprint-metrics.js';
import { MIN_H, endWalls, needWidth } from '../../../src/apt-end-walls.js';
import { TOP_RE } from './rules.mjs';

const r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1000) / 1000;

/** A whole-metre point at least 0.3 m inside the outline: the mapped point, else the middle of the bounding rectangle, else null. */
export function anchor(P, x, z) {
  const c = minAreaRect(P);
  for (const [a, b] of [[x, z], [c.cx, c.cz]]) {
    const px = Math.round(a), pz = Math.round(b);
    if ([-.3, .3].every(d => pip(px + d, pz + d, P) && pip(px + d, pz - d, P))) return [px, pz];
  }
  return null;
}

/**
 * points: [{ x, z, num }] -> { rows: [{ tx, tz, x, z, num, sido? }], tally }. Reasons for a blank block:
 *   miss     no game building under the point        low      under MIN_H
 *   overlap  two tall game outlines share the ground  clash    two different numbers fall in one game building
 *   again    the same number twice in one building    wall     no end wall wide enough (src/apt-end-walls.js)
 */
export function matchNumbers(points, blocks) {
  const tally = { miss: 0, low: 0, overlap: 0, clash: 0, again: 0, wall: 0, ok: 0 }, by = new Map();
  for (const p of points) {
    const all = blocks.at(p.x, p.z), hit = all.filter(b => b.h >= MIN_H);
    if (!hit.length) { tally[all.length ? 'low' : 'miss']++; continue; }
    if (hit.length > 1) { tally.overlap++; continue; }
    (by.get(hit[0]) || by.set(hit[0], []).get(hit[0])).push(p);
  }
  const rows = [];
  for (const [b, ps] of by) {
    if (ps.some(p => p.num !== ps[0].num)) { tally.clash += ps.length; continue; }
    tally.again += ps.length - 1;
    const p = ps[0], a = anchor(b.pts, p.x, p.z);
    if (!a || !endWalls(b.pts, needWidth(String(p.num).length, b.h)).length) { tally.wall++; continue; }
    tally.ok++;
    rows.push({ ...p, tx: b.tx, tz: b.tz, x: a[0], z: a[1] });
  }
  return { rows, tally };
}

/**
 * points: [{ x, z, name }] -> rows of public/data/tower-names.json: [cx, cz, ux, uz, a, b, h, name], long axis first.
 * Limits as in scripts/build-tower-names.mjs: 40 m tall, 10 m wide, no rooftop shop sign on the same building. One name per building.
 */
export function matchTowers(points, blocks) {
  const tally = { miss: 0, low: 0, sign: 0, again: 0, ok: 0 }, rows = [], used = new Set();
  for (const p of points) {
    const b = blocks.at(p.x, p.z).sort((q, r) => r.h - q.h)[0];
    if (!b) { tally.miss++; continue; }
    let { cx, cz, w, d, yaw } = minAreaRect(b.pts);
    if (w < d) { [w, d] = [d, w]; yaw += Math.PI / 2; }
    if (b.h < 40 || d < 10) { tally.low++; continue; }
    if (blocks.chunk(b.tx, b.tz).signs.some(s => TOP_RE.test(s.name) && pip(s.x, s.z, b.pts))) { tally.sign++; continue; }
    if (used.has(b)) { tally.again++; continue; }
    used.add(b); tally.ok++;
    rows.push({ ...p, row: [r1(cx), r1(cz), r3(Math.cos(yaw)), r3(Math.sin(yaw)), r1(w / 2), r1(d / 2), r1(b.h), p.name] });
  }
  return { rows, tally };
}
