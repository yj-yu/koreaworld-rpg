// The game's street graph around every turn rule, for the bake: the regional chunks as the game decodes them
// (paint-regions.mjs) through the same regionalWays and buildRoadGraph as traffic-ext/regional.js. Decks have no heights here,
// which the turns do not read. The country is cut into blocks of BLOCK chunks. A graph covers its block and MARGIN chunks round
// it, so the roads at a rule are whole.
import { regionalChunks } from '../paint-regions.mjs';
import { regionalWays } from '../../../public/traffic-ext/regional.js';
import { buildRoadGraph } from '../../../src/traffic/road-graph.js';

export const CHUNK = 500, BLOCK = 3, MARGIN = 1;
const cell = v => Math.floor(v / CHUNK), block = v => Math.floor(cell(v) / BLOCK);
export const blockOf = (x, z) => block(x) + '_' + block(z);

export function streetGraph(roads) {
  const ways = roads.filter(r => r.c <= 4 && r.pts.length > 2).map(r => ({
    c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1),
    pts: Array.from({ length: r.pts.length / 2 }, (_, k) => [r.pts[k * 2], r.pts[k * 2 + 1]]),
  }));
  const [lines, oneway] = regionalWays(ways);
  return buildRoadGraph(lines, null, null, oneway, undefined, { arms: 1 });
}

// Yields [block id, its rules, graph] for every block with a rule. rules: [{ x, z, ... }]
export async function* ruleGraphs(rules) {
  const blocks = new Map(), want = new Map();
  for (const r of rules) { const k = blockOf(r.x, r.z), a = blocks.get(k); a ? a.push(r) : blocks.set(k, [r]); }
  const cells = k => {
    const [i, j] = k.split('_').map(v => v * BLOCK), out = [];
    for (let x = i - MARGIN; x < i + BLOCK + MARGIN; x++) for (let z = j - MARGIN; z < j + BLOCK + MARGIN; z++) out.push(x + ',' + z);
    return out;
  };
  for (const k of blocks.keys()) for (const c of cells(k)) want.set(c, null);
  for await (const { tx, tz, roads } of regionalChunks()) if (want.has(tx + ',' + tz)) want.set(tx + ',' + tz, roads);
  for (const [k, list] of [...blocks].sort(([a], [b]) => (a < b ? -1 : 1))) yield [k, list, streetGraph(cells(k).flatMap(c => want.get(c) || []))];
}
