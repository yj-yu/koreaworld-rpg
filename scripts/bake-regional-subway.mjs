#!/usr/bin/env node
// Bake regional metro stations and entrances (Busan, Daegu, Gwangju, Daejeon) for public/props-ext/metro-entrances.js.
// Input: raw/osm/regional-subway.json (node scripts/fetch-osm-regional-subway.mjs, OpenStreetMap contributors, ODbL).
// Output: public/props-ext/regional-metro.json
//   s: [[name, lat, lon, kind, city]]  underground stations (station=subway, or railway=station + subway=yes), one per name within 400 m
//   e: [[station index, x, z, yaw deg, ref, est]]  entrance canopy centre in game metres (0.1 m), yaw of the model (stair mouth at -z)
// Entrances: OSM railway=subway_entrance nodes within 400 m of a station (the node is the stair mouth). Elevated lines (light rail,
// monorail: Busan-Gimhae, Daegu line 3) have no canopy entrances and are left out. A station without any OSM entrance gets 2 estimated
// ones (est 1) on the pavement either side of the nearest road, 18 m from the station point along it.
// Direction (estimated, OSM has none): the canopy runs along the nearest regional road within 30 m (public/korea/r_*.bin, read only), its
// mouth facing away from the station point (the Seoul rule in src/subway.js); with no road near, the mouth faces away from the station.
// A canopy that would stand on the carriageway or in a building (public/korea/m_*.bin footprints, read only) is moved sideways up to
// 6 m; if it cannot be, it is dropped. An entrance node inside a building footprint has no street canopy.
// Use: node scripts/bake-regional-subway.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { xz, segP, around, inBld, segsNear, clear } from './lib/metro-pavement.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/regional-subway.json'), OUT = path.join(ROOT, 'public/props-ext/regional-metro.json');
const CHECK = process.argv.includes('--check');
if (!fs.existsSync(RAW)) {
  if (CHECK && fs.existsSync(OUT)) { const j = JSON.parse(fs.readFileSync(OUT, 'utf8')); console.log(`[regional-subway] --check: no raw input, output has ${j.s.length} stations, ${j.e.length} entrances (skipped)`); process.exit(0); }
  console.log('[regional-subway] raw/osm/regional-subway.json missing, run node scripts/fetch-osm-regional-subway.mjs first (skipped)'); process.exit(0);
}
// U+00B7, U+2013, U+2014 are banned in repo files (tests/community-oss.mjs): ',' and '-' as the fetch writes them
const J = JSON.parse(fs.readFileSync(RAW, 'utf8').replace(/\u00b7/g, ',').replace(/[\u2013\u2014]/g, '-')), st = {}, inc = k => (st[k] = (st[k] || 0) + 1);
const S = [], E = [];
for (const [city, els] of Object.entries(J.cities)) {
  const ll = e => e.type === 'node' ? [e.lat, e.lon] : e.center ? [e.center.lat, e.center.lon] : null;
  const isSub = t => t.station === 'subway' || (t.railway === 'station' && t.subway === 'yes' && !/light_rail|monorail/.test(t.station || ''));
  const cs = [];
  for (const e of els) {
    const t = e.tags || {}, p = ll(e); if (!p || !t.name) continue;
    if (!isSub(t) || t.public_transport === 'stop_area') { if (/light_rail|monorail/.test(t.station || '')) inc('elevated station (left out)'); continue; }
    const nm = t.name.replace(/\s*\(.*\)$/, ''), [x, z] = xz(p[1], p[0]);
    const dup = cs.find(s => s.name === nm && Math.hypot(s.x - x, s.z - z) < 400);
    if (dup) { if (e.type === 'node' && dup.type !== 'node') Object.assign(dup, { x, z, lat: p[0], lon: p[1], type: 'node' }); continue; }
    cs.push({ name: nm, x, z, lat: p[0], lon: p[1], type: e.type, city, ex: [] });
  }
  for (const e of els) {
    const t = e.tags || {}; if (e.type !== 'node' || t.railway !== 'subway_entrance') continue;
    const [x, z] = xz(e.lon, e.lat); let b = null, bd = 400;
    for (const s of cs) { const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; b = s; } }
    if (!b) { inc('entrance with no station in 400 m'); continue; }
    if (b.ex.some(q => Math.hypot(q.x - x, q.z - z) < 4)) { inc('entrance duplicate (< 4 m)'); continue; }
    b.ex.push({ x, z, ref: String(t.ref || '').slice(0, 6) });
  }
  for (const s of cs) {
    const si = S.push([s.name, +s.lat.toFixed(6), +s.lon.toFixed(6), 'subway', city]) - 1;
    around(s.x, s.z);
    // estimated (est 1) when OSM has no entrance here, or none of them could stand on the street: either side of the nearest road,
    // 18 m along it from the station point
    const estEx = () => {
      const r = segsNear(s.x, s.z, 60).map(e => [segP(s.x, s.z, e[0], e[1], e[2], e[3]), e]).sort((a, b) => a[0][0] - b[0][0])[0];
      if (!r) return [];
      const [[, cx, cz, dx, dz], e] = r, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, off = e[4] + 3.2;
      return [[1, 1], [-1, -1]].map(([sd, al]) => ({ x: cx + ux * 18 * al - uz * off * sd, z: cz + uz * 18 * al + ux * off * sd, ref: '' }));
    };
    let placed = 0;
    for (const [ex, est] of [[s.ex, 0], [null, 1]]) {
      if (est && placed) break;
      const list = ex || estEx(); if (est) inc(list.length ? 'stations with estimated entrances' : 'station with no entrance and no road (left out)');
      for (const q of list) {
        // mouth direction: along the nearest road within 30 m, pointing away from the station point; else straight away from it
        const r = segsNear(q.x, q.z, 30).map(e => segP(q.x, q.z, e[0], e[1], e[2], e[3])).filter(p => p[0] < 30).sort((a, b) => a[0] - b[0])[0];
        let fx = q.x - s.x, fz = q.z - s.z;
        if (r) { const l = Math.hypot(r[3], r[4]) || 1, ux = r[3] / l, uz = r[4] / l, sg = ux * fx + uz * fz >= 0 ? 1 : -1; fx = ux * sg; fz = uz * sg; }
        const fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
        // model: mouth at -z, so the outward direction (fx, fz) = (-sin y, -cos y); centre 2.6 m behind the mouth
        const y = Math.atan2(-fx, -fz);
        // an entrance inside a building (a station hall in a basement or a department store) has no street canopy
        if (inBld(q.x, q.z)) { inc('inside a building (no canopy)'); continue; }
        let cx = q.x - fx * 2.6, cz = q.z - fz * 2.6, ok = clear(cx, cz, y);
        // off the carriageway: try sideways steps (across the canopy) up to 6 m
        for (let d = .5; !ok && d <= 6; d += .5) for (const sg of [1, -1]) { const nx = cx + fz * d * sg, nz = cz - fx * d * sg; if (clear(nx, nz, y)) { cx = nx; cz = nz; ok = true; inc('moved sideways'); break; } }
        if (!ok) { inc('dropped (no clear pavement for the canopy)'); continue; }
        E.push([si, +cx.toFixed(1), +cz.toFixed(1), +(y * 180 / Math.PI).toFixed(1), q.ref, est]); inc(est ? 'entrances estimated' : 'entrances OSM'); placed++;
      }
    }
  }
}
const cities = {}; for (const s of S) cities[s[4]] = (cities[s[4]] || 0) + 1;
const out = { source: J.source + ', fetched ' + J.fetched + '; scripts/bake-regional-subway.mjs (directions and est 1 entrances estimated)', s: S, e: E };
const txt = JSON.stringify(out);
console.log(`[regional-subway] stations ${S.length} ${JSON.stringify(cities)}, entrances ${E.length}`, st, `${(txt.length / 1024).toFixed(1)} KB`);
if (CHECK) {
  const old = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (old !== txt) { console.error('[regional-subway] --check: output differs, rerun the bake'); process.exit(1); }
  console.log('[regional-subway] --check OK'); process.exit(0);
}
fs.writeFileSync(OUT, txt);
console.log('[regional-subway] wrote', path.relative(ROOT, OUT));
