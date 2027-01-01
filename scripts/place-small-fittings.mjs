#!/usr/bin/env node
// place-small-fittings.mjs: where the small fittings of public/data/seoul-community-props.json stand (data step, runtime JS 0 B).
//
// Why: the fittings were scattered on any free ground near 36 sites, so roof drains lay on pavements, wheel stops and parking hoops on
//   open plazas, tree braces and hydrant signs had no tree or hydrant, and rain pipes hung on walls in loose pieces.
// Rule: a fitting stands with the thing it belongs to, or it is not placed.
//   rain pipe   wall outlet at the roof edge > hopper > pipe sections > shoe > splash block, one line per wall, guard on every second line
//   roof        hatch, turbine, gooseneck, drain and clothesline on real flat roofs, clear of the stair rooms and tanks drawn there
//   parking     wheel stops (two per bay) and hoops in the bays of baked parking lots (rooftop-props-meta slot 149)
//   partners    hydrant sign beside a hydrant (11), bicycle pump beside a rack (22), stakes around a park tree,
//               conduit above a service box or meter bank, tap beside a hose reel
//   no place    covers, drains and tactile tiles are already drawn along every road by public/props-ext/road-covers.js; door mats, thresholds,
//               stair parts, kerb ramps, dock bumpers, wall weeps, chocks, rain chains and wall-hung bus boards have no door, stair, kerb,
//               dock, retaining wall, vehicle, eave or stop to belong to in the map data.
// Positions are estimates, not surveyed. Input is the scattered data of --from <git rev> (default b593849a, the last scattered version), so a
//   rerun gives the same file. Other keys are never touched. After a change of chunk buildings, trees or lots run it again.
// Usage: node scripts/place-small-fittings.mjs [--check] [--from rev]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { nearWorld } from './lib/near-world.mjs';
import { REMOVED, PLACED } from './lib/small-fittings.mjs';
import { pip, segD, gridIndex } from '../src/street-props.js';
import { placeRoofLife } from '../src/roof-life.js';
import { decodeTerrainOverview, decodeTerrainTile, TERRAIN_TILE_SIZE } from '../src/chunk-format.js';

const ROOT = path.resolve(import.meta.dirname, '..'), FILE = 'public/data/seoul-community-props.json';
const arg = n => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; }, CHECK = process.argv.includes('--check');
const json = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const now = json(FILE), old = JSON.parse(execFileSync('git', ['show', `${arg('--from') || 'b593849a'}:${FILE}`], { cwd: ROOT, maxBuffer: 1 << 26 }));
const meta = json('public/data/rooftop-props-meta.json');
const W = await nearWorld(), { lat: LAT, lon: LON, kx, kz } = W.manifest.origin;
const toX = lo => (lo - LON) * kx, toZ = la => (LAT - la) * kz;
const r7 = v => Math.round(v * 1e7) / 1e7, r3 = v => Math.round(v * 1e3) / 1e3, { sin, cos, hypot, atan2, floor, round, max, min, PI } = Math;

if (!meta.files[43 + meta.ck.indexOf('z')].includes('bike-pump')) throw new Error('key z is not the bicycle pump');

// ── ground as rooftops.js streamHeight reads it, and as it is drawn ──
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const OV = decodeTerrainOverview(ab(path.join(ROOT, 'public', W.manifest.terrain.overview))), tiles = new Map();
const tri = (H, nx, nz, x0, z0, c, x, z) => {
  const fx = min(max((x - x0) / c, 0), nx - 1.0001), fz = min(max((z - z0) / c, 0), nz - 1.0001), i = floor(fx), j = floor(fz), u = fx - i, v = fz - j;
  const a = H[j * nx + i], b = H[j * nx + i + 1], d = H[(j + 1) * nx + i], e = H[(j + 1) * nx + i + 1];
  return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
};
const heightAt = (x, z) => {
  const tx = floor(x / TERRAIN_TILE_SIZE), tz = floor(z / TERRAIN_TILE_SIZE), k = tx + ',' + tz;
  if (!tiles.has(k)) { const f = path.join(ROOT, 'public', W.manifest.terrain.template.replace('{tx}', tx).replace('{tz}', tz)); tiles.set(k, fs.existsSync(f) ? decodeTerrainTile(ab(f)) : null); }
  const t = tiles.get(k);
  return t ? tri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z) : tri(OV.heights, OV.nx, OV.nz, OV.x0, OV.z0, OV.cell, x, z);
};
const slot = k => 43 + meta.ck.indexOf(k);
const streamHeight = (k, x, z, yaw) => { const r = meta.cr[slot(k) - 38], c = cos(yaw) * r, s = sin(yaw) * r; return min(heightAt(x, z), heightAt(x + c, z - s), heightAt(x - c, z + s)) - .015; };
const surface = (x, z) => max(heightAt(x, z), W.coll.roadAt(x, z, Infinity, 0));

const bakes = new Map(), baked = (x, z, r) => {
  const out = [];
  for (let i = floor((x - r) / 1000); i <= floor((x + r) / 1000); i++) for (let j = floor((z - r) / 1000); j <= floor((z + r) / 1000); j++) {
    const k = i + '_' + j; if (!bakes.has(k)) { const f = path.join(ROOT, `public/chunks/bake_${k}.json`); bakes.set(k, fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : []); }
    for (const q of bakes.get(k)) if (hypot(q[1] - x, q[3] - z) < r) out.push(q);
  }
  return out;
};

const OUT = now.map(s => { const o = { ...s }; for (const k of [...REMOVED, ...PLACED]) delete o[k]; return o; }), count = {};
const used = []; // [x, z, r] of everything that stays or has been placed
for (const s of OUT) for (const k of meta.ck) for (const e of s[k] || []) used.push([toX(e[1]), toZ(e[0]), .8]);
const free = (x, z, r) => used.every(u => hypot(u[0] - x, u[1] - z) > u[2] + r);
// y = world height of the model origin; the file keeps it as the offset from streamHeight
const put = (site, k, x, z, yaw, y) => {
  yaw = r3(atan2(sin(yaw), cos(yaw))); const la = r7(LAT - z / kz), lo = r7(LON + x / kx), o = r3(y - streamHeight(k, toX(lo), toZ(la), yaw));
  (OUT[site][k] ||= []).push(o ? [la, lo, yaw, o] : [la, lo, yaw]); count[k] = (count[k] || 0) + 1;
};
const wasAt = keys => old.flatMap((s, i) => keys.flatMap(k => (s[k] || []).map(e => ({ site: now.findIndex(n => n.id === s.id), id: s.id, k, x: toX(e[1]), z: toZ(e[0]), yaw: e[2] }))));
const host = (b) => !b.bx && !b.tank && !b.in && !b.ledge && b.pts?.length >= 6;
const edgeD = (x, z, P) => { let m = Infinity; for (let i = 0, n = P.length; i < n; i += 2) m = min(m, segD(x, z, P[i], P[i + 1], P[(i + 2) % n], P[(i + 3) % n])); return m; };
// the wall behind (x, z), looking out along yaw: building, or null when the point is not on a straight plain wall r m to each side
const wallAt = async (x, z, yaw, r) => {
  const bs = (await W.around(x, z)).flatMap(c => c.coll).filter(host);
  if (bs.some(b => [[-r, .12], [0, .3], [r, .12]].some(([u, v]) => pip(x + u * cos(yaw) + v * sin(yaw), z - u * sin(yaw) + v * cos(yaw), b.pts)))) return null;
  return bs.find(b => [-r, 0, r].every(u => edgeD(x + u * cos(yaw), z - u * sin(yaw), b.pts) < .05)) || null;
};

// ── rain pipes ──
const PIPE = [.12, 2.5], HOP = .28, LINES = 30;
{
  let n = 0;
  for (const w of wasAt(['F', 'Z', 'G8', 'S8', 'S2', 'A'])) {
    if (n >= LINES) break;
    const yaw = w.k === 'A' ? w.yaw + PI : w.yaw, host = await wallAt(w.x, w.z, yaw, .3); if (!host) continue; // the hopper's back is its +z side
    // rain pipes run down beside a corner, not across the windows: slide along the wall to .35 m from its nearer clear end
    let at = null; for (const [u] of Array.from({ length: 160 }, (_, i) => [(i % 2 ? 1 : -1) * (i >> 1) * .1])) {
      const x = w.x + u * cos(yaw), z = w.z - u * sin(yaw), end = [-.4, .4].some(e => edgeD(x + e * cos(yaw), z - e * sin(yaw), host.pts) > .06);
      if (end && await wallAt(x, z, yaw, .3) === host) { at = [x, z]; break; }
    }
    if (!at) continue; const [x, z] = at, b = host;
    if (b.ridge || b.gw || b.pil || !free(x, z, 1.2)) continue;
    const g = surface(x + .1 * sin(yaw), z + .1 * cos(yaw)), H = b.top - g; if (H < 3.6 || H > 16) continue;
    const hop = b.top - .24 - HOP, shoe = g + .06;
    put(w.site, 'S2', x, z, yaw, b.top - .2);
    put(w.site, 'A', x, z, yaw + PI, hop);
    for (let y = hop + .04 - PIPE[1]; ; y -= PIPE[1] - PIPE[0] - .02) { const at = max(y, shoe + .15 - PIPE[0]); put(w.site, 'F', x, z, yaw, at); if (at > y || y + PIPE[0] <= shoe + .16) break; }
    put(w.site, 'S8', x, z, yaw, shoe - .01);
    put(w.site, 'Z', x, z, yaw, g - .01);
    if (n++ % 2) put(w.site, 'G8', x, z, yaw, g + .3);
    used.push([x, z, .9]);
  }
}

// ── conduit above boxes, tap beside reels ──
for (const [k, base, topY] of [['S', 1.55, .23], ['E6', 1.55, .17]]) for (const w of wasAt([k])) {
  const b = await wallAt(w.x, w.z, w.yaw, .15); if (!b || b.ridge) continue;
  const y = streamHeight(k, w.x, w.z, w.yaw) + base + topY + .25; if (y + 1.0 > b.top) continue;
  put(w.site, 'K', w.x, w.z, w.yaw, y);
}
for (const w of wasAt(['R'])) for (const u of [-.5, .55]) {
  const x = w.x + u * cos(w.yaw), z = w.z - u * sin(w.yaw); if (!await wallAt(x, z, w.yaw, .1)) continue;
  put(w.site, 'H', x, z, w.yaw, streamHeight('R', w.x, w.z, w.yaw) + .6); break;
}

// ── partners among the baked street props ──
const beside = async (key, src, partner, off, reach, r) => {
  const seen = new Set();
  for (const w of src) {
    for (const q of baked(w.x, w.z, reach).filter(q => q[0] === partner).sort((a, b) => hypot(a[1] - w.x, a[3] - w.z) - hypot(b[1] - w.x, b[3] - w.z))) {
      const id = q[1] + ',' + q[3]; if (seen.has(id)) continue;
      const at = []; for (const u of [off, -off]) {
        const x = q[1] + u * cos(q[4]), z = q[3] - u * sin(q[4]), cs = await W.around(x, z, 10);
        if (Math.abs(q[2] - surface(x, z)) > .25 || baked(q[1], q[3], 1.8).length > 1 && partner === 11 || W.coll.kindAt(x, z) === 1 || !free(x, z, r) || baked(x, z, 1).some(p => p !== q) || cs.some(c => c.coll.some(b => b.pts && (pip(x, z, b.pts) || edgeD(x, z, b.pts) < r)))) continue;
        at.push([x, z]); break;
      }
      if (!at.length) continue;
      seen.add(id); put(w.site, key, ...at[0], q[4], max(q[2], surface(...at[0]))); used.push([...at[0], r]); break;
    }
  }
};
await beside('M7', wasAt(['M7']), 11, .55, 600, .2);
await beside('z', wasAt(['b', 'z']), 22, .95, 900, .25);

// ── stakes around park trees ──
{
  const seen = new Set();
  for (const w of wasAt(['T6'])) {
    const t = (await W.around(w.x, w.z, 120)).flatMap(c => c.trunks).filter(t => t.k === 'leaf' && !seen.has(t.x + ',' + t.z) && t.h < 9.5 && free(t.x, t.z, .8) && W.coll.kindAt(t.x, t.z) === 0
      && max(...[0, 2.1, 4.2].map(a => heightAt(t.x + .6 * cos(a), t.z + .6 * sin(a)))) - min(...[0, 2.1, 4.2].map(a => heightAt(t.x + .6 * cos(a), t.z + .6 * sin(a)))) < .06)
      .sort((a, b) => hypot(a.x - w.x, a.z - w.z) - hypot(b.x - w.x, b.z - w.z))[0];
    if (!t) continue;
    seen.add(t.x + ',' + t.z); put(w.site, 'T6', t.x, t.z, w.yaw, t.y); used.push([t.x, t.z, .7]);
  }
}

// ── parking bays: 2.5 x 5 m, rows at z -8..-3 and 3..8 of a 20 x 16 m module (scripts/gen-parking-lot-glb.mjs) ──
{
  const lots = [], home = wasAt(['P', 'W', 'C8']), seen = new Set();
  for (const w of home) for (const q of baked(w.x, w.z, 900)) if (q[0] === 149) { const id = q[1] + ',' + q[3]; if (!seen.has(id)) { seen.add(id); lots.push([hypot(q[1] - w.x, q[3] - w.z), w.site, q]); } }
  lots.sort((a, b) => a[0] - b[0]);
  lots.slice(0, 12).forEach(([, site, [, x, y, z, yaw, sx = 1, , sz = 1]], i) => {
    const at = (u, v) => [x + u * sx * cos(yaw) + v * sz * sin(yaw), z - u * sx * sin(yaw) + v * sz * cos(yaw)];
    for (const s of [-1, 1]) for (let b = 0; b < 8; b++) for (const e of [-.75, .75]) put(site, i % 2 ? 'W' : 'C8', ...at(-8.75 + 2.5 * b + e / sx, s * 7), yaw, y + .05);
    if (i < 8) for (const b of [1 + i % 3, 5]) put(site, 'P', ...at(-8.75 + 2.5 * b, (i & 1 ? -1 : 1) * 3.45), yaw, y + .05);
  });
}

// ── roofs ──
{
  const done = new Set(), sets = { t: 0, l: 0 };
  for (const w of wasAt(['H9', 'T9', 'G9', 'R8', 'L8'])) {
    const cs = await W.around(w.x, w.z, 90), all = cs.flatMap(c => c.coll), bl = all.filter(host);
    const bAt = gridIndex(bl.filter(b => b.pts), b => [b.x0 - .4, b.z0 - .4, b.x1 + .4, b.z1 + .4]);
    const life = cs.flatMap(c => { try { return placeRoofLife({ coll: c.coll, bAt, H: heightAt }) || []; } catch { return []; } });
    const want = w.k === 'L8' ? 'l' : 't';
    const pick = bl.map(b => [hypot((b.x0 + b.x1) / 2 - w.x, (b.z0 + b.z1) / 2 - w.z), b]).filter(q => q[0] < 90).sort((a, b) => a[0] - b[0]);
    for (const [, b] of pick) {
      const P = b.pts, id = P[0] + ',' + P[1], g = heightAt((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2);
      if (done.has(id) || b.ridge || b.gw || b.top - g < 4 || b.top - g > 24 || want === 'l' && (b.k !== 2 || b.top - g > 14) || (b.x1 - b.x0) * (b.z1 - b.z0) > 900) continue;
      const bits = [...all.filter(o => o !== b && o.pts && !o.in && !host(o) && o.top > b.top - .1).map(o => [o.x0, o.z0, o.x1, o.z1]), ...life.filter(i => i.t !== 4 && Math.abs(i.y - b.top) < .3).map(i => { const r = max(i.s?.[0] || 1, i.s?.[2] || 1) / 2 + .1; return [i.x - r, i.z - r, i.x + r, i.z + r]; })];
      // the longest wall sets the direction, spots are tried on a .5 m grid from that wall inwards
      let L = 0, dx = 1, dz = 0; for (let i = 0; i < P.length; i += 2) { const ex = P[(i + 2) % P.length] - P[i], ez = P[(i + 3) % P.length] - P[i + 1], l = hypot(ex, ez); if (l > L) { L = l; dx = ex / l; dz = ez / l; } }
      const yaw = atan2(-dz, dx), cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, mine = [];
      const fit = (hx, hz, edge, near) => {
        let best = null;
        for (let u = -14; u <= 14; u += .5) for (let v = -14; v <= 14; v += .5) {
          const x = cx + u * dx - v * dz, z = cz + u * dz + v * dx, R = hypot(hx, hz);
          if (!pip(x, z, P) || edgeD(x, z, P) < edge) continue;
          const pts = [-1, 0, 1].flatMap(a => [-1, 0, 1].map(c => [x + a * hx * dx - c * hz * dz, z + a * hx * dz + c * hz * dx]));
          if (pts.some(([a, c]) => !pip(a, c, P) || bits.some(o => a > o[0] - .25 && a < o[2] + .25 && c > o[1] - .25 && c < o[3] + .25)) || mine.some(m => hypot(m[0] - x, m[1] - z) < m[2] + R + .3)) continue;
          if (bl.some(o => o !== b && o.top > b.top - 1 && pip(x, z, o.pts))) continue;
          const s = near ? edgeD(x, z, P) : -edgeD(x, z, P); if (!best || s < best[0] - 1e-6) best = [s, x, z];
        }
        if (!best) return null; mine.push([best[1], best[2], hypot(hx, hz)]); return best.slice(1);
      };
      const spec = want === 'l' ? [['L8', 1.24, .28, .8, 0], ['R8', .15, .15, .4, 1]] : [['H9', .5, .55, 1, 0], ['T9', .26, .26, .8, 0], ['G9', .4, .18, .8, 0], ['R8', .15, .15, .4, 1]];
      const got = spec.map(([k, ...a]) => [k, fit(...a)]); if (got.some(q => !q[1])) continue;
      for (const [k, [x, z]] of got) put(w.site, k, x, z, yaw, b.top + .005);
      done.add(id); sets[want]++; break;
    }
    if (sets.t >= 15 && want === 't') continue;
  }
}

const text = JSON.stringify(OUT.map(({ id, name, c, ...s }) => ({ id, name, c, ...Object.fromEntries(meta.ck.map(k => [k, s[k] || []])) }))); // readers expect every key
console.log('[small-fittings]', JSON.stringify(count), `${text.length} B`);
if (CHECK) { if (text !== fs.readFileSync(path.join(ROOT, FILE), 'utf8')) { console.error('[small-fittings] --check: run node scripts/place-small-fittings.mjs'); process.exit(1); } }
else fs.writeFileSync(path.join(ROOT, FILE), text);
