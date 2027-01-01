// Per-map-road data files must be built for the current map roads (public/chunks/manifest.json mapRoads). The game skips a file whose
// sig differs: 4a2d79747 moved four points of one map road without a rebake, and lane paint, street traffic and speed limits were
// all off on main ('[lane-paint] road-lanes.json is for other map roads, skipped'). bus-lane-roads.json went stale too (its builder's
// --check). Autopilot now verifies all road coordinates and the order of the entries.
// Rebake: scripts/build-bus-lane-roads.mjs, scripts/match-osm-lanes.mjs --osm=..., scripts/build-speed-limits.mjs; without their raw
// inputs and with the road count unchanged, scripts/resign-road-data.mjs --from=<rev>.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { matchingBusLanes } from '../src/traffic/bus-lanes.js';
import { alignTables } from '../scripts/lib/map-road-data.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// the signature the game computes (public/carjack/street-traffic.js, scripts/build-road-paint.mjs)
const roadSig = rs => { let h = 2166136261; for (const r of rs) for (let i = 0; i < r.length; i += 7) h = Math.imul(h ^ Math.round(r[i] * 10), 16777619); return (h >>> 0).toString(36) + ':' + rs.length; };
const { mapRoads: roads, mapOW, mapW } = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
assert.ok(Array.isArray(roads) && roads.length > 1000, 'manifest.mapRoads');
const sig = roadSig(roads);

// file, characters per road in v, builder
const KNOWN = [
  ['road-lanes.json', 2, 'scripts/match-osm-lanes.mjs'],
  ['speed-limits.json', 1, 'scripts/build-speed-limits.mjs'],
  ['bus-lane-roads.json', 1, 'scripts/build-bus-lane-roads.mjs'],
];
// any other file in public/data signed for map roads (a sig ending in ':<road count>') is checked too
const dir = path.join(ROOT, 'public/data'), seen = new Set();
const files = KNOWN.map(([f, w, b]) => ({ f, w, b }));
for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith('.json') || KNOWN.some(k => k[0] === f)) continue;
  const m = /^\{[^{]{0,200}?"sig":"([0-9a-z]+):(\d+)"/.exec(fs.readFileSync(path.join(dir, f), 'utf8').slice(0, 400));
  if (m && Math.abs(+m[2] - roads.length) < roads.length * 0.2) files.push({ f, w: 0, b: 'its builder' });
}
const bad = [];
for (const { f, w, b } of files) {
  const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  seen.add(f);
  if (f === 'bus-lane-roads.json') assert.ok(matchingBusLanes(roads, j, mapOW, mapW) === j.v, 'autopilot rejected the current bus lanes');
  if (j.sig !== sig) bad.push(`${f} (sig ${j.sig}, map roads ${sig}): rerun ${b}`);
  else if (w && j.v.length !== roads.length * w) bad.push(`${f}: ${j.v.length} values for ${roads.length} roads x ${w}`);
  if (j.n !== undefined) assert.equal(j.n, roads.length, `${f}: n`);
}
assert.deepEqual(bad, [], 'per-map-road data built for other map roads');

// Retain the two indexed values on an interior edit, and rematch bus paint.
// A single processed bus line runs from (18,0) to (18,90).
{
  const a = [1,14,0,0,0,90], b = [2,10,80,0,80,90];
  const m = {mapRoads:[a,b], mapOW:'11'}, sig = roadSig(m.mapRoads);
  const moved = {...m, mapRoads:[[1,14,0,0,18,10,18,80,0,90],b]};
  const lanes = {sig,v:'4020'}, speed = {n:2,sig,v:'65',s:'oe'};
  const align = (target, limits=speed) => alignTables(m,target,lanes,limits,Uint8Array.of(1,2,36,0,0,180,1));
  assert.equal(align(m).tables[2].v,'00');
  assert.equal(align({...m,mapW:{0:28}}).tables[2].v,'10','width-only edit rematches bus lanes');
  const {changed,tables} = align(moved);
  assert.deepEqual(changed,[0]);
  assert.ok(tables.every(t => t.sig===roadSig(moved.mapRoads) && t.sig!==sig));
  assert.deepEqual(tables.map(t=>t.v),['4020','65','10']);
  assert.equal(tables[1].s,speed.s);
  assert.throws(()=>align({...m,mapRoads:[b,a]}),/start changed/);
  assert.throws(()=>align({...m,mapOW:'10'}),/directions/);
  assert.throws(()=>align(moved,{...speed,s:'e'}),/provenance/);
  assert.throws(()=>align(moved,{...speed,sig:'old'}),/another map/);
  assert.equal(lanes.sig,sig,'a failed operation must leave the first table intact');
}
console.log(`[PASS] ${[...seen].join(', ')} built for the current ${roads.length} map roads (${sig})`);
