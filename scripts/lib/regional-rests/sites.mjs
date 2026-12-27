// Service areas (휴게소) and rest stops (졸음쉼터) of the survey: an A4 outline with the lanes that lead in, through and out of it.
import { at, dist, lengthOf } from '../regional-tolls/plane.mjs';

const { abs, max, min, round } = Math;
export const SERVICE = 1, STOP = 2;
export const LANES = { 7: 'in', 8: 'through', 9: 'out', 10: 'in', 11: 'through', 12: 'out' };
const LEAST = 250; // square metres. The smaller outlines of these types are walkways with a wrong code.
const node = p => round(p[0] * 10) + ',' + round(p[1] * 10);

export const inside = (x, z, R) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if ((R[i][1] > z) !== (R[j][1] > z) && x < (R[j][0] - R[i][0]) * (z - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c; };
export const areaOf = R => abs(R.reduce((s, p, i) => { const q = R[(i + 1) % R.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;

// "사천휴게소_부산방향" is one name and one heading. "보도" (footway) in the name field is a slip of the survey, no name.
export function readName(raw) {
  const s = (raw || '').trim(), m = /^(.*?(?:휴게소|졸음쉼터|쉼터))[\s_(]*(?:([가-힣]{2,6}?)\s*방향)?/.exec(s);
  if (!m) return { name: '', toward: '' };
  const name = m[1].replace(/\s+/g, '');
  return { name: /^(휴게소|졸음쉼터|쉼터)$/.test(name) ? '' : name, toward: m[2] || '' };
}

// areas: [{ p, R }], lanes: [{ p, P }]. Returns [{ kind, name, toward, gas, lpg, ev, toilet, ring, area, paths: [{ role, P }] }].
export function restSites(areas, lanes) {
  const ends = new Map(), put = (k, l) => (ends.get(k) || ends.set(k, []).get(k)).push(l), seen = new Set(), L = [];
  for (const l of lanes) { const k = node(l.P[0]) + '>' + node(l.P.at(-1)) + round(lengthOf(l.P)); if (seen.has(k)) continue; seen.add(k); const q = { P: l.P, role: LANES[l.p.linktype], stop: +l.p.linktype > 9 }; L.push(q); put(node(l.P[0]), q); put(node(l.P.at(-1)), q); }
  const middle = L.map(l => at(l.P, lengthOf(l.P) / 2)), out = [];
  for (const a of [...areas].sort((p, q) => areaOf(q.R) - areaOf(p.R))) {
    const kind = +a.p.subtype, area = areaOf(a.R);
    if (area < LEAST || out.some(s => s.kind === kind && inside(...a.R[0], s.ring) && inside(...a.R[a.R.length >> 1], s.ring))) continue;
    const own = L.filter((l, i) => l.role === 'through' && l.stop === (kind === STOP) && (inside(middle[i][0], middle[i][1], a.R) || inside(...l.P[0], a.R) && inside(...l.P.at(-1), a.R)));
    if (!own.length) continue;
    // Ways in and out hang on the lanes inside, in one or more pieces.
    const paths = new Set(own);
    for (const [role, end] of [['in', -1], ['out', 0]]) for (let front = own; front.length;) {
      const next = [];
      for (const l of front) for (const q of ends.get(node(l.P.at(end ? 0 : -1))) || []) if (q.role === role && !paths.has(q) && node(q.P.at(end)) === node(l.P.at(end ? 0 : -1))) { paths.add(q); next.push(q); }
      front = next;
    }
    const flag = k => a.p[k] === '1';
    out.push({ kind, ...readName(a.p.name), gas: flag('gasstation'), lpg: flag('lpgstation'), ev: flag('evcharger'), toilet: flag('toilet'), ring: a.R, area, paths: [...paths].map(l => ({ role: l.role, P: l.P })) });
  }
  return out;
}

// The heading of the expressway past a site: from where its lanes leave the road to where they join it again.
export function travel(site) {
  const first = role => site.paths.filter(p => p.role === role), I = first('in'), O = first('out'), T = first('through');
  const a = I.length ? I.map(p => p.P[0]) : T.map(p => p.P[0]), b = O.length ? O.map(p => p.P.at(-1)) : T.map(p => p.P.at(-1));
  let best = [0, a[0], b[0]]; for (const p of a) for (const q of b) if (dist(p, q) > best[0]) best = [dist(p, q), p, q];
  return best[0] > 20 ? [(best[2][0] - best[1][0]) / best[0], (best[2][1] - best[1][1]) / best[0]] : null;
}
export const boxOf = (R, m = 0) => R.reduce((b, [x, z]) => [min(b[0], x - m), min(b[1], z - m), max(b[2], x + m), max(b[3], z + m)], [Infinity, Infinity, -Infinity, -Infinity]);
