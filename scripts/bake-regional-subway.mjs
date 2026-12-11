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
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/regional-subway.json'), OUT = path.join(ROOT, 'public/props-ext/regional-metro.json');
const CHECK = process.argv.includes('--check');
if (!fs.existsSync(RAW)) {
  if (CHECK && fs.existsSync(OUT)) { const j = JSON.parse(fs.readFileSync(OUT, 'utf8')); console.log(`[regional-subway] --check: no raw input, output has ${j.s.length} stations, ${j.e.length} entrances (skipped)`); process.exit(0); }
  console.log('[regional-subway] raw/osm/regional-subway.json missing, run node scripts/fetch-osm-regional-subway.mjs first (skipped)'); process.exit(0);
}
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const xz = (lo, la) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const segP = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); return [Math.hypot(x - ax - dx * t, z - az - dz * t), ax + dx * t, az + dz * t, dx, dz]; };

// regional road tiles, the same reader as scripts/build-korea-railways.mjs (carriageways: class <= 5, not flagged)
const atlas = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/korea-atlas.json'), 'utf8')), rSet = new Set();
for (let i = 0; i < atlas.rTiles.length; i += 2) rSet.add(atlas.rTiles[i] + '_' + atlas.rTiles[i + 1]);
const rMac = new Map(), rGrid = new Map(), G = 20, gk = (x, z) => Math.floor(x / G) + ',' + Math.floor(z / G), slotDone = new Set();
const loadRoads = (tx, tz) => {
  const sk = tx + '_' + tz; if (slotDone.has(sk)) return; slotDone.add(sk);
  const mk = (tx >> 5) + '_' + (tz >> 5); if (!rSet.has(mk)) return;
  if (!rMac.has(mk)) { const f = path.join(ROOT, `public/korea/r_${mk}.bin`); rMac.set(mk, fs.existsSync(f) ? new Uint8Array(zlib.inflateRawSync(fs.readFileSync(f))) : null); }
  const u8 = rMac.get(mk); if (!u8) return;
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), sl = ((tz & 31) << 5) | (tx & 31), o0 = dv.getUint32(4 + sl * 4, true), o1 = dv.getUint32(8 + sl * 4, true);
  if (o1 <= o0 + 2) return;
  let o = o0; const ox = tx * 500 + 250, oz = tz * 500 + 250, nr = dv.getUint16(o, true); o += 2;
  for (let k = 0; k < nr; k++) {
    const c = u8[o++], flags = u8[o++], w = dv.getUint16(o, true) * .1, np = dv.getUint16(o + 2, true); o += 4;
    const P = []; for (let i = 0; i < np; i++, o += 4) P.push(ox + dv.getInt16(o, true) * .1, oz + dv.getInt16(o + 2, true) * .1);
    if (c > 5 || (flags & 1)) continue;
    for (let i = 0; i + 3 < P.length; i += 2) {
      const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3], e = [ax, az, bx, bz, w / 2];
      for (let gx = Math.floor((Math.min(ax, bx) - w) / G); gx <= Math.floor((Math.max(ax, bx) + w) / G); gx++)
        for (let gz = Math.floor((Math.min(az, bz) - w) / G); gz <= Math.floor((Math.max(az, bz) + w) / G); gz++) { const kk = gx + ',' + gz; (rGrid.get(kk) || rGrid.set(kk, []).get(kk)).push(e); }
    }
  }
};
// regional building footprints (public/korea/m_*.bin, read only; the src/korea-stream.js readSlot format): polygons in a 20 m grid
const mSet = new Set(); for (let i = 0; i < atlas.mTiles.length; i += 2) mSet.add(atlas.mTiles[i] + '_' + atlas.mTiles[i + 1]);
const mMac = new Map(), bGrid = new Map(), bDone = new Set();
const loadBlds = (tx, tz) => {
  const sk = tx + '_' + tz; if (bDone.has(sk)) return; bDone.add(sk);
  const mk = (tx >> 5) + '_' + (tz >> 5); if (!mSet.has(mk)) return;
  if (!mMac.has(mk)) { const f = path.join(ROOT, `public/korea/m_${mk}.bin`); mMac.set(mk, fs.existsSync(f) ? new Uint8Array(zlib.inflateRawSync(fs.readFileSync(f))) : null); }
  const u8 = mMac.get(mk); if (!u8) return;
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); if (dv.getUint32(0, true) !== 0x42524b53) return;
  const sl = ((tz & 31) << 5) | (tx & 31), o0 = dv.getUint32(4 + sl * 4, true), o1 = dv.getUint32(8 + sl * 4, true);
  if (o1 <= o0 + 2) return;
  let o = o0; const cx0 = tx * 500, cz0 = tz * 500, dc = (q, b) => b - 250 + q / 64, nb = dv.getUint16(o, true); o += 2;
  for (let k = 0; k < nb; k++) {
    const hd = dv.getUint16(o, true), ay = u8[o + 3], nv = hd & 15; o += 4;
    let P;
    if (!nv) {
      const cx = dc(dv.getUint16(o, true), cx0), cz = dc(dv.getUint16(o + 2, true), cz0), hw = u8[o + 4] * .25, hd2 = u8[o + 5] * .25, a = ay * Math.PI / 256;
      const ux = Math.cos(a) * hw, uz = Math.sin(a) * hw, nx = -Math.sin(a) * hd2, nz = Math.cos(a) * hd2; o += 6;
      P = [cx - ux - nx, cz - uz - nz, cx + ux - nx, cz + uz - nz, cx + ux + nx, cz + uz + nz, cx - ux + nx, cz - uz + nz];
    } else { P = []; for (let i = 0; i < nv; i++, o += 4) P.push(dc(dv.getUint16(o, true), cx0), dc(dv.getUint16(o + 2, true), cz0)); }
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); }
    const b = { P, x0, z0, x1, z1 };
    for (let gx = Math.floor(x0 / G); gx <= Math.floor(x1 / G); gx++) for (let gz = Math.floor(z0 / G); gz <= Math.floor(z1 / G); gz++) { const kk = gx + ',' + gz; (bGrid.get(kk) || bGrid.set(kk, []).get(kk)).push(b); }
  }
};
const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const inBld = (x, z) => { for (const b of bGrid.get(gk(x, z)) || []) if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && pip(x, z, b.P)) return true; return false; };
const around = (x, z) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { loadRoads(Math.floor(x / 500) + i, Math.floor(z / 500) + j); loadBlds(Math.floor(x / 500) + i, Math.floor(z / 500) + j); } };
const segsNear = (x, z, r) => { const o = new Set(); for (let i = Math.floor((x - r) / G); i <= Math.floor((x + r) / G); i++) for (let j = Math.floor((z - r) / G); j <= Math.floor((z + r) / G); j++) for (const e of rGrid.get(i + ',' + j) || []) o.add(e); return [...o]; };
const inRoad = (x, z) => { for (const e of rGrid.get(gk(x, z)) || []) if (segP(x, z, e[0], e[1], e[2], e[3])[0] < e[4] + .3) return true; return false; };
// canopy footprint (3.8 m wide, 5.4 m long, centre at (x, z), yaw y): its corners and edge midpoints clear of the carriageway and buildings
const clear = (x, z, y) => { const s = Math.sin(y), c = Math.cos(y); for (const [u, v] of [[-1.9, -2.7], [1.9, -2.7], [-1.9, 2.7], [1.9, 2.7], [0, -2.7], [0, 2.7], [-1.9, 0], [1.9, 0], [0, 0]]) { const px = x + c * u + s * v, pz = z - s * u + c * v; if (inRoad(px, pz) || inBld(px, pz)) return false; } return true; };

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
