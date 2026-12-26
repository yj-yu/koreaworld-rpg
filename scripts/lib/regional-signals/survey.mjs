// The whole reading: survey tiles in, surveyed signals and lamp-free ground out.
import { approaches } from './approaches.mjs';
import { createCoverage } from './coverage.mjs';
import { junctions } from './junctions.mjs';
import { buckets } from './grid.mjs';
import { isControl } from './lamps.mjs';
import { readRows } from './rows.mjs';

// inside(x, z): whether a place belongs to this run (the builder leaves the Seoul map out)
export function surveySignals(reader, inside, wanted) {
  const lamps = [], stops = buckets(80), named = new Map(), links = new Map(), cover = createCoverage();
  // Lamps and lines first: only the lanes a lamp names are kept, the rest of the 720,000 pass through.
  readRows(reader, {
    C1(q) { if (!inside(q.x, q.z)) return; lamps.push(q); if (q.link) named.set(q.link, 1); },
    B2(s) { stops.add((s[0] + s[2]) / 2, (s[1] + s[3]) / 2, s); },
  }, wanted);
  readRows(reader, {
    A2(l) {
      const P = l.paths.find(p => p.length > 1);
      if (!P) return;
      if (named.has(l.id)) (links.get(l.id) || links.set(l.id, []).get(l.id)).push(l);
      if (inside(...P[0]) && inside(...P.at(-1))) cover.link(l);
    },
  }, wanted);
  const { list: arms, lost } = approaches(lamps, links, stops), { list, alone } = junctions(arms, lamps);
  const empty = cover.empty(lamps, list.flatMap(J => [[J.x, J.z], ...J.arms.map(a => [a.x, a.z])]));
  return { lamps, junctions: list, empty, count: { lamps: lamps.length, control: lamps.filter(q => isControl(q.type)).length, unplaced: lost.length, walkAlone: alone.length } };
}
