import { checkAbort, surveyReader } from './fetch.js';
import { nextLeg } from './itinerary.js';
import { elevationLedger } from './effort.js';
import { rest } from './guidance.js';
import { distance } from './line.js';

// Inspect one continuous run on demand. Only scalar summaries survive the
// scan, so planning a week does not keep a week of spatial indices alive.
export const maxStages = 8;
const maxPoints = 1400;
const maxSpots = 600;
const spacing = 100;

export async function readRoute(rows, signal, read = surveyReader(signal)) {
  if (!rows.length || rows.length > maxStages || new Set(rows.map(r => r.pack)).size > 3) {
    throw new RangeError('Route outside planning bounds');
  }
  const stages = [], spots = [], nodes = [];
  const ids = new Set();
  let up = 0, down = 0, length = 0, endpoint;
  const first = rows[0];
  for (const [index, row] of rows.entries()) {
    checkAbort(signal);
    const line = await read(row);
    checkAbort(signal);
    if (line.row.key !== row.key || line.row.revision !== row.revision ||
        row.group !== first.group || row.parts !== first.parts ||
        endpoint && distance(endpoint, line.points[0]) > 1.5 ||
        index + 1 < rows.length && nextLeg(line, rows) !== rows[index + 1]) {
      throw new Error('Unconnected stages');
    }
    const start = length;
    const stage = { row, start, end: start + line.length };
    stages.push(stage);
    const ledger = elevationLedger(line);
    const stops = new Map();
    for (const stop of line.stops) {
      if ((!rest(stop) && stop.kind !== 'viewpoint') || ids.has(stop.id)) continue;
      if (spots.length >= maxSpots) throw new RangeError('Too many facilities');
      const at = Math.round(stop.at);
      const item = {
        key: row.key, kind: stop.kind, id: stop.id, at: start + stop.at, local: stop.at,
        gap: distance(stop, line.point(stop.at)),
      };
      ids.add(item.id);
      spots.push(item);
      // A cut very near a stage boundary could trigger the game's normal
      // endpoint tolerance. Keep the facility, but use the stage end instead.
      if (at >= 50 && at < line.length - 50) stops.set(at, item);
    }
    const candidates = new Set(stops.keys());
    if (!index) candidates.add(0);
    for (let s = spacing; s < line.length - 50; s += spacing) candidates.add(s);
    candidates.add(line.length);
    for (const at of [...candidates].sort((a, b) => a - b)) {
      const mark = ledger.totals(at);
      nodes.push({
        at: start + at, up: up + mark.up, down: down + mark.down,
        boundary: at === line.length, stop: stops.get(at) ?? null,
      });
    }
    if (nodes.length > maxPoints) throw new RangeError('Too many candidate days');
    const total = nodes.at(-1);
    up = total.up;
    down = total.down;
    length = total.at;
    endpoint = line.points.at(-1);
  }
  spots.sort((a, b) => a.at - b.at);
  return { stages, nodes, spots, length, up, down, cycling: first.group === 'cycle' };
}

// A stage-end target requires a real certificate. An intermediate target
// only requests that the existing recorder pause at a whole metre.
export function sections(route, from, to) {
  const result = [];
  for (const { row, start, end } of route.stages) {
    if (end <= from || start >= to) continue;
    const offset = from <= start ? 0 : Math.round(from - start);
    const target = to >= end ? null : Math.round(to - start);
    result.push({ row, offset, target, length: end - start });
  }
  return result;
}
