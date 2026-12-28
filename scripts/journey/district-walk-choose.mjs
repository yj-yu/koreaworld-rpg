import { dryLeg } from './district-tour-loop.mjs';
import { earth, metres } from './district-tour-sources.mjs';
import { readWalkSite } from '../../public/journey/district-walk-sites.js';
import { toWorld } from '../heritage-kr/ground.mjs';

// Straight distances on the game map. These do not imply the presence of a
// public path, opening hours or permission to visit a real-world site.
export const MIN_GAP = 300, MAX_LEG = 5000, MAX_LOOP = 10500, MAX_RADIUS = 35000;
export const restricted = /고택|생가|종택|가옥|주택|고가$|묘소|묘역|선생묘|고분|왕릉|개인|통제|군사|민통|서식|보호구역|비무장|천연보호|용아장성/;
const point = site => {
  const [x, z] = toWorld(site.lat, site.lon);
  return { ...site, x, z };
};

// Prefer distinct subjects and shorter sessions. A pair is offered only if
// there is no triangle meeting the distance and land constraints.
function rank(sites, length) {
  const variety = new Set(sites.map(s => s.kind)).size;
  const subjects = new Set(sites.map(s => s.species || s.type || s.kind)).size;
  return length + 0.035 * Math.min(...sites.map(s => s.radius))
    - 1200 * (variety - 1) - 300 * (subjects - variety);
}

export function chooseWalk(city, refs, packs, prior, land, reject = () => {}) {
  const candidates = [], center = point(city);
  for (const ref of refs) {
    const raw = readWalkSite(city.id, ref, packs);
    if (!raw?.name || restricted.test(raw.name)) { reject('restricted'); continue; }
    if (!Number.isFinite(raw.lat + raw.lon)) { reject('unlocated'); continue; }
    const site = point(raw);
    site.radius = Math.max(metres(center, site), earth(center, site));
    if (site.radius > MAX_RADIUS) { reject('radius'); continue; }
    if (prior.some(s => s.name === site.name || metres(s, site) < MIN_GAP)) { reject('firstCourse'); continue; }
    if (!land(site.x, site.z)) { reject('water'); continue; }
    candidates.push({ ...site, ref });
  }
  candidates.sort((a, b) => a.radius - b.radius || a.ref - b.ref);
  // Each edge must touch no water cell, including a diagonal water corner.
  const edges = candidates.map(() => new Map());
  for (let i = 0; i < candidates.length; ++i) {
    for (let j = i + 1; j < candidates.length; ++j) {
      const a = candidates[i], b = candidates[j];
      const d = metres(a, b);
      if (d < MIN_GAP || d > MAX_LEG || a.name === b.name) continue;
      const direct = earth(a, b);
      if (direct < MIN_GAP || direct > MAX_LEG) continue;
      if (!dryLeg(a, b, land)) { reject('wetLeg'); continue; }
      edges[i].set(j, d);
    }
  }
  let pair, triangle;
  function consider(current, indices, length) {
    if (length > MAX_LOOP) return current;
    const sites = indices.map(i => candidates[i]);
    const score = rank(sites, length);
    return !current || score < current.score ? { sites, length, score } : current;
  }
  for (let i = 0; i < edges.length; ++i) {
    for (const [j, a] of edges[i]) {
      if (!triangle) pair = consider(pair, [i, j], a * 2);
      for (const [k, b] of edges[j]) {
        const c = edges[i].get(k);
        if (c) triangle = consider(triangle, a < c ? [i, j, k] : [i, k, j], a + b + c);
      }
    }
  }
  return triangle || pair;
}
