#!/usr/bin/env node
// [BLDG-B] Keep the regional riverside bike paths (public/traffic-ext/bike-paths.json) off the water the runtime draws: the bake traces
// them from 40 m ESA WorldCover cells, but the terrain the browser renders (src/korea-stream.js buildTerrain: online MVT water and DEM,
// 10 m cover) has water where those cells say land (gpu-a shots-1213-c 1: Taehwa riders over the water at 35.55369,129.30589).
// For each river in RIVERS, on the traced paths (bake --raw), sampled every 2 m on the rendered cover (scripts/lib/render-terrain.mjs,
// cached under raw/; a point on a WorldCover water or wetland cell counts as wet too):
//  1. a segment with water under it gets a point every 4 m (at least its middle)
//  2. each point with water within 1.5 m across the path (riders keep 0.9 m to either side) moves along the path normal, away from the
//     river side of that path, to the nearest place up to 60 m out that is dry; the search stops 6 m short of an OSM river park path
//     (public/props/river-parks.json, e 0), as tests/regional-river-parks keeps those over 5 m off the bike line
//  3. moved runs are smoothed where that stays dry; points that turn the path back on itself are dropped; up to PASSES rounds
//  4. points with no such place (the rendered river much wider than the cells) are cut and the path splits there
//  5. moved stretches are simplified (chords within 1 m, dry, over 5.5 m from park path segment middles), corners become 6 m radius arcs
//     where dry, and a bend still tighter than 5.5 m radius splits the path (promenade rails 2.6 m out stay over 1 m long);
//     pieces under 100 m are dropped. Points that need no move stay as traced.
// Output: scripts/bike-paths-water-fix.json ({ rivers: { id: { in: sha1 of the traced paths, moved, paths } } }), which the bake
// applies offline. Usage: node scripts/fix-bike-paths-water.mjs (then node scripts/bake-regional-bike-paths.mjs)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import zlib from 'node:zlib';
import { renderTerrain } from './lib/render-terrain.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'scripts/bike-paths-water-fix.json');
const RIVERS = ['taehwa'], SIDE = 1.5, PARK_D = 6, MAXD = 60, DENSE = 4, PASSES = 16, MIN_PIECE = 100, SIMP = 1, PARK_MID = 5.5, FILLET = 6, MIN_R = 5.5;
const raw = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'scripts/bake-regional-bike-paths.mjs'), '--raw'], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').find(l => l.startsWith('RAW ')).slice(4));
const parks = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/props/river-parks.json'), 'utf8'));
const RT = await renderTerrain({});
const r1 = v => Math.round(v * 10) / 10;
// ESA WorldCover cells (public/korea/lc_*.bin, as the bake and tests/korea-cyclists read them): a point on a water (13) or wetland (12) cell counts as wet
// too (tests/korea-cyclists counts the points on them), so it moves or is cut like one over rendered water
const lcT = new Map(), lcTile = (gx, gz) => { const k = gx + '_' + gz; if (!lcT.has(k)) { const f = path.join(ROOT, `public/korea/lc_${k}.bin`); let t = null; if (fs.existsSync(f)) { const u8 = zlib.inflateRawSync(fs.readFileSync(f)); if (u8.readUInt32LE(0) === 0x434c4b53) t = { n: u8[4] | u8[5] << 8, cell: u8[6] | u8[7] << 8, u8 }; } lcT.set(k, t); } return lcT.get(k); };
const LC_SPAN = 16000, esaWet = (x, z) => { const gx = Math.floor(x / LC_SPAN), gz = Math.floor(z / LC_SPAN), t = lcTile(gx, gz); if (!t) return false; const c = t.u8[8 + Math.floor((z - gz * LC_SPAN) / t.cell) * t.n + Math.floor((x - gx * LC_SPAN) / t.cell)]; return c === 12 || c === 13; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const fix = { version: 1, source: 'scripts/fix-bike-paths-water.mjs: rendered cover (src/korea-stream.js buildTerrain with the online map tiles, 10 m) under the traced bank paths; points over water moved along the path normal onto dry ground, 6 m or more from OSM river park paths', rivers: {} };
for (const id of RIVERS) {
  const P = raw[id]; if (!P) { console.log(`[water-fix] ${id}: no traced paths`); continue; }
  const key = crypto.createHash('sha1').update(JSON.stringify(P)).digest('hex');
  const osm = (parks.rivers.find(r => r.id === id)?.paths || []).filter(q => q.e === 0).map(q => q.pts);
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of P) for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
  for (let tx = Math.floor((x0 - 200) / 1000); tx <= Math.floor((x1 + 200) / 1000); tx++) for (let tz = Math.floor((z0 - 200) / 1000); tz <= Math.floor((z1 + 200) / 1000); tz++) await RT.tileOf(tx, tz);
  const wetAt = (x, z) => RT.coverNow(x, z) === 3;
  const parkD = (x, z) => { let b = Infinity; for (const q of osm) for (let j = 0; j + 3 < q.length; j += 2) { if (q[j] - x > 80 && q[j + 2] - x > 80 || x - q[j] > 80 && x - q[j + 2] > 80 || q[j + 1] - z > 80 && q[j + 3] - z > 80 || z - q[j + 1] > 80 && z - q[j + 3] > 80) continue; b = Math.min(b, segD(x, z, q[j], q[j + 1], q[j + 2], q[j + 3])); } return b; };
  const mids = []; for (const q of osm) for (let j = 0; j + 3 < q.length; j += 2) mids.push([(q[j] + q[j + 2]) / 2, (q[j + 1] + q[j + 3]) / 2]);
  const midD = (ax, az, bx, bz) => { let b = Infinity; const x0 = Math.min(ax, bx) - 20, x1 = Math.max(ax, bx) + 20, z0 = Math.min(az, bz) - 20, z1 = Math.max(az, bz) + 20; for (const [x, z] of mids) if (x > x0 && x < x1 && z > z0 && z < z1) b = Math.min(b, segD(x, z, ax, az, bx, bz)); return b; };
  const segWet = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az); for (let s = 0; s <= L; s += 2) { const t = L ? s / L : 0; if (wetAt(ax + (bx - ax) * t, az + (bz - az) * t)) return true; } return false; };
  let moved = 0, before = 0, after = 0, samples = 0, stuckAll = 0, parkNear = 0, pts = 0, esaN = 0, sharpAll = 0;
  let outN = 0; const out_n = () => outN;
  const out = P.flatMap(p => {
    const nrm = (i, A) => { const a = A[Math.max(0, i - 1)], b = A[Math.min(A.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
    const dry = (x, z, n) => !wetAt(x, z) && !esaWet(x, z) && !wetAt(x + n[0] * SIDE, z + n[1] * SIDE) && !wetAt(x - n[0] * SIDE, z - n[1] * SIDE);
    // up to PASSES rounds: points every DENSE m on segments with water under them, then the points with water across them move
    let S = []; for (let i = 0; i < p.length; i += 2) S.push([p[i], p[i + 1]]);
    // the river side of this path (it was traced along one bank): the side of the normal with more water 10 to 40 m out; points move
    // only away from it, onto the bank (moving either way let neighbours jump to opposite sides of a narrow inlet)
    let wl = 0; S.forEach((q, i) => { const n = nrm(i, S); for (let d = 10; d <= 40; d += 10) wl += wetAt(q[0] + n[0] * d, q[1] + n[1] * d) - wetAt(q[0] - n[0] * d, q[1] - n[1] * d); });
    const land = wl > 0 ? -1 : 1;
    const mvAll = new Set();
    for (let pass = 0; pass < PASSES; pass++) {
      const Q = [S[0]], was = [mvAll.has(S[0])];
      for (let i = 1; i < S.length; i++) {
        const [ax, az] = S[i - 1], [bx, bz] = S[i];
        if (!S[i - 1].cut && !S[i].cut && segWet(ax, az, bx, bz)) { const L = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.ceil(L / DENSE)); for (let k = 1; k < n; k++) Q.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); }
        Q.push(S[i]);
      }
      let changed = 0;
      const R2 = Q.map((q, i) => {
        const n = nrm(i, Q);
        if (q.cut || dry(q[0], q[1], n)) return q;
        // never past a park path: the search stops where it comes within PARK_D of one (the line would cross it)
        for (let d = 0.5; d <= MAXD; d += 0.5) { const x = q[0] + n[0] * d * land, z = q[1] + n[1] * d * land; if (parkD(x, z) < PARK_D) break; if (dry(x, z, n)) { changed++; const r = [x, z]; mvAll.add(r); return r; } }
        const r = [q[0], q[1]]; r.cut = 1; return r;
      });
      // smooth the moved points once (a 3-point mean) where the result stays dry and off the park paths
      S = R2.map((q, i) => { if (q.cut || !mvAll.has(q) || !i || i === R2.length - 1) return q; const m = [(R2[i - 1][0] + q[0] + R2[i + 1][0]) / 3, (R2[i - 1][1] + q[1] + R2[i + 1][1]) / 3]; if (dry(m[0], m[1], nrm(i, R2)) && parkD(m[0], m[1]) >= PARK_D) { mvAll.add(m); return m; } return q; });
      // drop points that turn the path back on itself (a moved point behind its neighbour)
      for (let k = 0; k < 3; k++) S = S.filter((q, i) => { if (!i || i === S.length - 1) return true; const a = S[i - 1], b = S[i + 1]; return (q[0] - a[0]) * (b[0] - q[0]) + (q[1] - a[1]) * (b[1] - q[1]) > 0; });
      if (!changed && !S.some((q, i) => i && !q.cut && !S[i - 1].cut && segWet(S[i - 1][0], S[i - 1][1], q[0], q[1]))) break;
    }
    // points with no dry place within MAXD (the rendered river is much wider there) are cut: the path splits there, pieces under
    // MIN_PIECE m are dropped
    const pieces = []; let cur = [];
    S.forEach((q, i) => { if (q.cut || !dry(q[0], q[1], nrm(i, S))) { stuckAll++; if (cur.length) pieces.push(cur); cur = []; } else cur.push(q); });
    if (cur.length) pieces.push(cur);
    const keep = pieces.filter(c => { let L = 0; for (let i = 1; i < c.length; i++) L += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]); return L >= MIN_PIECE; });
    const mv = S.map(q => mvAll.has(q));
    // simplify the moved stretches of each kept piece (other points stay as traced): from a point, the farthest next point whose chord stays within SIMP m of the points it skips, has no
    // rendered water under it and stays over PARK_MID m from every OSM park path segment middle (the tests/regional-river-parks rule)
    for (let k = 0; k < keep.length; k++) {
      const c = keep[k], o = [c[0]]; let i = 0;
      while (i < c.length - 1) {
        let j = i + 1;
        for (let t = i + 2; t < c.length && mvAll.has(c[t - 1]); t++) {
          const [ax, az] = c[i], [bx, bz] = c[t];
          let okC = !segWet(ax, az, bx, bz) && midD(ax, az, bx, bz) > PARK_MID;
          for (let u = i + 1; okC && u < t; u++) okC = segD(c[u][0], c[u][1], ax, az, bx, bz) <= SIMP;
          if (okC) j = t; else if (t - i > 40) break;
        }
        o.push(c[j]); i = j;
      }
      keep[k] = o;
    }
    moved += mv.filter(Boolean).length;
    for (let i = 1; i < p.length / 2; i++) { const L = Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]); for (let s = 0; s < L; s += 2) { samples++; const t = s / L; if (wetAt(p[i * 2 - 2] + (p[i * 2] - p[i * 2 - 2]) * t, p[i * 2 - 1] + (p[i * 2 + 1] - p[i * 2 - 1]) * t)) before++; } }
    for (const c of keep) for (let i = 1; i < c.length; i++) { const [ax, az] = c[i - 1], [bx, bz] = c[i], L = Math.hypot(bx - ax, bz - az); for (let s = 0; s < L; s += 2) { const t = s / L; if (wetAt(ax + (bx - ax) * t, az + (bz - az) * t)) after++; } }
    // no sharp corners: public/props/promenades.js hangs rails 2.6 m out between posts 2.5 m apart along the line, and a rail must stay
    // under 4.5 m (tests/regional-promenades): on a bend of radius R the outer rail is 2.5 (R + 2.6) / R, so every corner turning over
    // 8 degrees becomes an arc of radius FILLET (tangent to both segments, a point every metre) where the arc fits in half of each
    // segment, is dry and stays clear of the park paths
    const turn = (a, b, c) => { const ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1]; return Math.acos(Math.max(-1, Math.min(1, (ux * vx + uz * vz) / ((Math.hypot(ux, uz) * Math.hypot(vx, vz)) || 1)))) * 180 / Math.PI; };
    const fillet = (a, b, c) => {
      const th = turn(a, b, c) * Math.PI / 180, t = FILLET * Math.tan(th / 2), l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
      if (t > l1 / 2 || t > l2 / 2) return null;
      const u = [(b[0] - a[0]) / l1, (b[1] - a[1]) / l1], v = [(c[0] - b[0]) / l2, (c[1] - b[1]) / l2], p0 = [b[0] - u[0] * t, b[1] - u[1] * t];
      const cr = u[0] * v[1] - u[1] * v[0], nx = cr > 0 ? -u[1] : u[1], nz = cr > 0 ? u[0] : -u[0], cx = p0[0] + nx * FILLET, cz = p0[1] + nz * FILLET;
      const a0 = Math.atan2(p0[1] - cz, p0[0] - cx), n = Math.max(2, Math.ceil(FILLET * th)), out = [];
      for (let k = 0; k <= n; k++) { const ang = a0 + (cr > 0 ? -1 : 1) * th * k / n * -1; out.push([cx + Math.cos(ang) * FILLET, cz + Math.sin(ang) * FILLET]); }
      // the arc must end on the second segment (else the sense was wrong): the last point t from b along v
      const e = [b[0] + v[0] * t, b[1] + v[1] * t];
      if (Math.hypot(out.at(-1)[0] - e[0], out.at(-1)[1] - e[1]) > 0.05) { out.length = 0; for (let k = 0; k <= n; k++) { const ang = a0 + (cr > 0 ? -1 : 1) * th * k / n; out.push([cx + Math.cos(ang) * FILLET, cz + Math.sin(ang) * FILLET]); } }
      if (Math.hypot(out.at(-1)[0] - e[0], out.at(-1)[1] - e[1]) > 0.05) return null;
      for (let k = 0; k < out.length; k++) { const q = out[k]; if (wetAt(q[0], q[1]) || esaWet(q[0], q[1]) || parkD(q[0], q[1]) < PARK_D || k && segWet(out[k - 1][0], out[k - 1][1], q[0], q[1])) return null; }
      return out;
    };
    for (let k = 0; k < keep.length; k++) {
      const c = keep[k], o = [c[0]];
      for (let i = 1; i < c.length - 1; i++) {
        const prev = o.at(-1);
        if (turn(prev, c[i], c[i + 1]) <= 8) { o.push(c[i]); continue; }
        const f = fillet(prev, c[i], c[i + 1]);
        if (f) { for (const q of f) { mvAll.add(q); o.push(q); } } else o.push(c[i]);
      }
      o.push(c.at(-1)); keep[k] = o;
    }
    // a corner that could not be rounded splits the path there (pieces under MIN_PIECE m dropped): a bend tighter than MIN_R m radius
    // (the inner rail 2.5 (R - 2.6) / R m must stay over 1 m)
    // (the turn at a point over the shorter of its two segments)
    const sharpAt = (c, i) => { const th = turn(c[i - 1], c[i], c[i + 1]) * Math.PI / 180; if (th < 0.02) return false; const l = Math.min(Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]), Math.hypot(c[i + 1][0] - c[i][0], c[i + 1][1] - c[i][1])); return l / th < MIN_R; };
    const split = [];
    for (const c of keep) { let cur = [c[0]]; for (let i = 1; i < c.length; i++) { cur.push(c[i]); if (i < c.length - 1 && sharpAt(c, i)) { sharpAll++; split.push(cur); cur = [c[i]]; } } split.push(cur); }
    keep.length = 0;
    for (const c of split) { let L = 0; for (let i = 1; i < c.length; i++) L += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]); if (L >= MIN_PIECE) keep.push(c); }
    for (const c of keep) for (let i = 1; i < c.length; i++) if (midD(c[i - 1][0], c[i - 1][1], c[i][0], c[i][1]) <= 5) parkNear++;
    for (const c of keep) for (const q of c) { pts++; if (esaWet(q[0], q[1])) esaN++; }
    outN += keep.length;
    return keep.map(c => c.flatMap(q => [r1(q[0]), r1(q[1])]));
  });
  console.log(`[water-fix] ${id}: ${moved} points moved, ${stuckAll} cut (no dry place within 60 m), 2 m samples over rendered water ${before} -> ${after} (of ${samples}); ${pts} points after simplifying, ${esaN} on WorldCover water or wetland cells; ${parkNear} segments within 5 m of an OSM park path middle; ${sharpAll} bends under ${MIN_R} m radius split; ${out_n()} paths`);
  fix.rivers[id] = { in: key, moved, paths: out };
}
fs.writeFileSync(OUT, JSON.stringify(fix) + '\n');
console.log(`[water-fix] wrote ${OUT}`);
process.exit(0);
