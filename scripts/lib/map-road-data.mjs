// Same sampled FNV signature as public/carjack/street-traffic.js.
// It is a version hint. On its own it cannot prove two roads are the same.
import assert from 'node:assert/strict';
import { roadOrder } from '../../src/traffic/bus-lanes.js';
import { busLaneCoverage, decodeBusLanes, enoughLane } from './seoul-bus-lanes.mjs';
import { readFileSync, writeFileSync } from 'node:fs';

export const roadSig = rs => { let h = 2166136261; for (const r of rs) for (let i = 0; i < r.length; i += 7) h = Math.imul(h ^ Math.round(r[i] * 10), 16777619); return (h >>> 0).toString(36) + ':' + rs.length; };

// OA-22396 segment index. Keep in sync with the builder's documented thresholds.
export function busLaneRoads(roads, b, mapOW, mapW) {
  if (mapOW != null) assert.ok(typeof mapOW === 'string' && mapOW.length === roads.length && /^[012]*$/.test(mapOW), 'road directions');
  const measure = busLaneCoverage(decodeBusLanes(b));
  const v = roads.map((r, i) => {
    if (r[0] > 3 || r.length < 6) return '0';
    const travel = mapOW?.[i] === '1' ? 1 : mapOW?.[i] === '2' ? -1 : 0;
    // Match the same carriageway width as buildRoadGraph. A class
    // default can span the bus lane on a separate parallel roadway.
    const base = r[1] || 14, width = mapW?.[i] || base;
    const { total, median, curb } = measure(r, width / 2 + 4, 2, travel);
    if (!total) return '0';
    // A single map width can describe both a broad approach and a
    // narrow merge. Retain a qualifying median only where the survey
    // also reaches the narrower carriageway without the 4 m allowance.
    const central = enoughLane(median, total, .4) ||
      (width < base && median > 0 && measure(r, width / 2, 2).median > 0 &&
       enoughLane(measure(r, base / 2 + 4, 2).median, total, .4));
    return String((central ? 1 : 0) | (enoughLane(curb, total, .4) ? 2 : 0));
  }).join('');
  return { n: roads.length, sig: roadSig(roads), order: roadOrder(roads, roads.length, mapOW, mapW), v };
}

// An alignment can refine intermediate control points and effective widths.
// Never reassign a string position to another street, to a reversed edge,
// or to an inserted road on the strength of an unchanged array length.
export function alignTables(before, after, lanes, speed, busBytes, maxMove = globalThis.__resignMaxMove || 0) {
  const count = after.mapRoads.length, prior = roadSig(before.mapRoads);
  assert.equal(before.mapRoads.length, count, 'road count changed, rebuild the tables');
  assert.equal(before.worldId, after.worldId, 'another map');
  assert.equal(before.mapOW, after.mapOW, 'road directions changed');
  assert.equal(lanes.sig, prior, 'lane data is for another map');
  assert.equal(speed.sig, prior, 'speed data is for another map');
  assert.equal(lanes.v.length, count * 2, 'lane columns');
  assert.equal(speed.n, count, 'speed count');
  assert.equal(speed.v.length, count, 'speed column');
  assert.equal(speed.s.length, count, 'speed provenance');
  const changed = [];
  for (let i=0; i<count; i++) {
    const a = before.mapRoads[i], b = after.mapRoads[i];
    if (a.length === b.length && a.every((p,k) => p === b[k])) continue;
    assert.ok(b.length >= 6 && !(b.length%2) && b.every(Number.isFinite), 'invalid road ' + i);
    // --max-move=m (resign-road-data): ends may move up to m metres (scripts/realign-roads-to-hd.mjs shifts whole roads).
    const mv = maxMove, near = (p, q) => Math.hypot(p[0]-q[0], p[1]-q[1]) <= mv;
    if (mv) {
      assert.deepEqual(b.slice(0,2), a.slice(0,2), 'class or width changed for ' + i);
      assert.ok(near(b.slice(2,4), a.slice(2,4)) && near(b.slice(-2), a.slice(-2)), 'end moved more than ' + mv + ' m for ' + i);
    } else {
      assert.deepEqual(b.slice(0,4), a.slice(0,4), 'class, width or start changed for ' + i);
      assert.deepEqual(b.slice(-2), a.slice(-2), 'end changed for ' + i);
    }
    changed.push(i);
  }
  const bus = busLaneRoads(after.mapRoads, busBytes, after.mapOW, after.mapW);
  return { changed, tables: [{...lanes, sig:bus.sig}, {...speed, sig:bus.sig}, bus] };
}

// Calculate and validate all three files before writing any of them.
export function prepareRoadData(before, after) {
  const files = ['road-lanes', 'speed-limits', 'bus-lane-roads'].map(f => new URL('../../public/data/' + f + '.json', import.meta.url));
  const old = files.map(f => readFileSync(f, 'utf8'));
  const bytes = readFileSync(new URL('../../data/roads/seoul-bus-lanes-oa22396.bin', import.meta.url));
  const { changed, tables } = alignTables(before, after, JSON.parse(old[0]), JSON.parse(old[1]), bytes);
  const next = tables.map((v,i) => JSON.stringify(v) + (old[i].endsWith('\n') ? '\n' : ''));
  const stale = files.filter((_,i) => old[i] !== next[i]);
  return { changed, tables, stale, write() {
    files.forEach((file,i) => assert.equal(readFileSync(file, 'utf8'), old[i], 'another edit to ' + file.pathname));
    files.forEach((file,i) => { if (old[i] !== next[i]) writeFileSync(file, next[i]); });
  } };
}
