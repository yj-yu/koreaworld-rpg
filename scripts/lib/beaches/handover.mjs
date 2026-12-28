// The beaches that public/beach/ draws (sites/*.js) and the one that public/visit/east/surf/ surfs on. A beach of the list whose sand lies within APART of one of
// them is left to that module: two rows of parasols on one strand would stand in each other.
import fs from 'node:fs';
import { SITE } from '../../../public/visit/east/surf/plan.js';
import { toXZ } from './cover.mjs';

export const APART = 400; // metres between the two water lines

const DIR = new URL('../../../public/beach/sites/', import.meta.url);

/** [{ id, name, line: [[x, z], ...] }] in metres of the game */
export async function theirs() {
  const files = fs.readdirSync(DIR).filter(f => f.endsWith('.js')).sort();
  const sites = (await Promise.all(files.map(f => import(new URL(f, DIR))))).flatMap(m => m.SITES);
  return [...sites, { id: 'surf', name: SITE.name, line: [[SITE.at[1], SITE.at[0]]] }].map(s => ({ id: s.id, name: s.name, line: s.line.map(([lon, lat]) => toXZ(lat, lon)) }));
}

const { hypot, max, min } = Math;

/** Metres from a point to a line of points */
function off([x, z], L) {
  let best = hypot(x - L[0][0], z - L[0][1]);
  for (let i = 1; i < L.length; i++) {
    const [[a, b], [c, d]] = [L[i - 1], L[i]];
    const t = max(0, min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / (hypot(c - a, d - b) ** 2 || 1)));
    best = min(best, hypot(x - a - (c - a) * t, z - b - (d - b) * t));
  }
  return best;
}

/** Metres between two lines that do not cross */
export const between = (A, B) => min(...A.map(p => off(p, B)), ...B.map(p => off(p, A)));

/** The site of theirs that lies on or beside a line, if any */
export const takenBy = (sites, L) => sites.find(s => between(s.line, L) < APART);

// A traced strand can continue into a neighbour's bay. For a separate,
// mapped beach keep just the connected section around its own marker.
// WorldCover cells are 40 m and trace() samples the shore every 20 m.
export function anchoredShore(line, point, ring, sites) {
  if (off(point, ring) > 40 || takenBy(sites, [point])) return [];
  const mid = line.reduce((best, p, i) => off(point, [p]) < off(point, [line[best]]) ? i : best, 0);
  // Include a full step of clearance so the chords stay outside the
  // handover band too. Never bridge a gap between two eligible runs.
  const clear = p => off(p, ring) <= 40 && sites.every(s => off(p, s.line) >= APART + 20);
  if (!clear(line[mid])) return [];
  let lo = mid, hi = mid;
  while (lo && clear(line[lo - 1])) lo--;
  while (hi + 1 < line.length && clear(line[hi + 1])) hi++;
  const kept = line.slice(lo, hi + 1);
  return takenBy(sites, kept) ? [] : kept;
}
