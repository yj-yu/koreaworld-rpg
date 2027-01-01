#!/usr/bin/env node
/**
 * fix-stream-crossings.mjs, ground roads that dip into a stream channel or gully where OSM has a bridge or a culvert.
 *
 * Input: scripts/audit-stream-crossings.mjs dips (a ground road whose centreline drops more than 2 m below the line between the
 *   high points within 40 m on each side) and raw/overture/stream-bridges.json (scripts/fetch-overture-stream-bridges.py:
 *   Overture/OSM road segments flagged is_bridge, and streams under the road as tunnel=culvert or covered).
 * Rule (real data only, nothing is guessed from the terrain alone):
 *   - An OSM bridge within 12 m of the dip, running along our road (|cos| >= 0.8): the road piece over the dip (widened to the
 *     projected OSM bridge range, at most 20 m past the dip) becomes an explicit at-grade bridge (tier 3, the worker's low bridge:
 *     a deck on the line between its two ground ends). The other pieces keep their flags.
 *   - An OSM culvert or covered stream within 15 m of the dip (and no bridge): the stream runs in a pipe under the road, so the
 *     terrain under the road (centre distance <= half width + 4 m) is filled up to the line between the dip's high points and
 *     its water cover (3) becomes paved ground (0). Deck heights over culverts are not drawn.
 *   - No bridge and no culvert in OSM: left as it is (listed by the audit).
 * Writes: chunk files (+ arch-inst SHA, arch-map, manifest bytes), height tiles. Idempotent: fixed dips no longer show up.
 * Afterwards: build-playgrounds, grade-road-terrain, audit-road-terrain. Usage: node scripts/fix-stream-crossings.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { encodeChunk, decodeChunk, RFLAG_BRIDGE, RFLAG_EXPLICIT, RFLAG_LAYER_SHIFT, RFLAG_LAYER_MASK, RFLAG_CONT0, RFLAG_CONT1 } from '../src/chunk-format.js';

const ROOT = path.resolve(import.meta.dirname, '..'), CH = path.join(ROOT, 'public/chunks'), MAN = path.join(CH, 'manifest.json');
const INST_DIR = path.join(ROOT, 'public/data/arch-inst'), ARCH_MAP = path.join(ROOT, 'public/data/arch-map/index.json');
const CHECK = process.argv.includes('--check');
const manifest = JSON.parse(fs.readFileSync(MAN, 'utf8')), O = manifest.origin;
const toXZ = (lo, la) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const tmp = path.join(ROOT, 'node_modules/.cache/stream-dips.json');
fs.mkdirSync(path.dirname(tmp), { recursive: true });
const au = spawnSync(process.execPath, [path.join(ROOT, 'scripts/audit-stream-crossings.mjs'), `--json=${tmp}`, '--top=0'], { encoding: 'utf8', maxBuffer: 1e8 });
if (au.status) throw new Error(au.stderr);
const dips = JSON.parse(fs.readFileSync(tmp, 'utf8'));
// OSM bridges and culverts: the full Overture pull (raw/, not in git) when present, else the committed subset near dips
const RAW = path.join(ROOT, 'raw/overture/stream-bridges.json'), SUB = path.join(ROOT, 'data/roads/osm-stream-crossings.json');
const ov = JSON.parse(fs.readFileSync(fs.existsSync(RAW) ? RAW : SUB, 'utf8'));
if (fs.existsSync(RAW) && !CHECK) { // keep features near dips (union with earlier runs, fixed dips no longer show up)
  const prev = fs.existsSync(SUB) ? JSON.parse(fs.readFileSync(SUB, 'utf8')) : { segments: [], culverts: [] };
  const near = pts => pts.some(p => { const [x, z] = toXZ(...p); return dips.some(d => Math.abs(d.x - x) < 60 && Math.abs(d.z - z) < 60); });
  const r7 = pts => pts.map(p => p.map(v => Math.round(v * 1e7) / 1e7)), keep = (old, now) => [...new Map([...old, ...now].map(o => [o.id, o])).values()];
  fs.writeFileSync(SUB, JSON.stringify({ source: 'Overture Maps ' + ov.release + ' transportation segments (is_bridge) and base water (culvert, covered), ODbL, via scripts/fetch-overture-stream-bridges.py',
    segments: keep(prev.segments, ov.segments.filter(s => s.br.length && near(s.pts)).map(({ id, c, br, pts }) => ({ id, c, br, pts: r7(pts) }))),
    culverts: keep(prev.culverts, ov.culverts.filter(c => near(c.pts)).map(({ id, pts }) => ({ id, pts: r7(pts) }))) }));
}

// OSM pieces in world x, z
const lenOf = P => { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; };
function cut(P, a, b) {
  const L = lenOf(P), out = [];
  let s = 0;
  const at = t => { let acc = 0; for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (acc + l >= t) { const f = (t - acc) / (l || 1); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f]; } acc += l; } return P.at(-1); };
  out.push(at(a * L));
  for (let i = 1; i < P.length - 1; i++) { s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (s > a * L && s < b * L) out.push(P[i]); }
  out.push(at(b * L));
  return out;
}
const bridges = [], culverts = [];
for (const s of ov.segments) { const P = s.pts.map(p => toXZ(...p)); for (const r of s.br) bridges.push(cut(P, ...r)); }
for (const c of ov.culverts) culverts.push(c.pts.map(p => toXZ(...p)));
const segT = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)); return [Math.hypot(x - ax - dx * t, z - az - dz * t), t]; };
const nearPoly = (x, z, P, R) => P.some((p, i) => i && segT(x, z, ...P[i - 1], ...p)[0] < R);

// arc position of (x, z) on a flat point list [x0, z0, ...]
function proj(F, x, z) {
  let best = [Infinity, 0], acc = 0;
  for (let i = 2; i < F.length; i += 2) {
    const ax = F[i - 2], az = F[i - 1], bx = F[i], bz = F[i + 1], l = Math.hypot(bx - ax, bz - az), [d, t] = segT(x, z, ax, az, bx, bz);
    if (d < best[0]) best = [d, acc + t * l];
    acc += l;
  }
  return best;
}
function pointAt(F, s) {
  let acc = 0;
  for (let i = 2; i < F.length; i += 2) {
    const ax = F[i - 2], az = F[i - 1], bx = F[i], bz = F[i + 1], l = Math.hypot(bx - ax, bz - az);
    if (acc + l >= s) { const f = (s - acc) / (l || 1); return [Math.round((ax + (bx - ax) * f) * 10) / 10, Math.round((az + (bz - az) * f) * 10) / 10]; }
    acc += l;
  }
  return [F.at(-2), F.at(-1)];
}
function slice(F, s0, s1) { // flat points between arc s0..s1
  const out = [...pointAt(F, s0)];
  let acc = 0;
  for (let i = 2; i < F.length - 2; i += 2) { acc += Math.hypot(F[i] - F[i - 2], F[i + 1] - F[i - 1]); if (acc > s0 + .3 && acc < s1 - .3) out.push(F[i], F[i + 1]); }
  out.push(...pointAt(F, s1));
  return out;
}

const chunks = new Map(), loadC = ck => {
  if (!chunks.has(ck)) { const f = `c_${ck.replace(',', '_')}.bin`; chunks.set(ck, { f, dec: decodeChunk(ab(fs.readFileSync(path.join(CH, f)))), dirty: false }); }
  return chunks.get(ck);
};
const sigOf = r => r.c + ':' + r.w + ':' + Array.from(r.pts, v => Math.round(v * 2)).join(',');
const plans = new Map(), fills = [], stat = { bridge: 0, culvert: 0, none: 0, skipped: 0 };
for (const d of dips) {
  const c = loadC(d.ck), r = c.dec.roads[d.ri];
  if (!r || r.flags & RFLAG_BRIDGE) continue;
  const F = Array.from(r.pts), L = lenOf(F.reduce((a, v, i) => (i & 1 ? a[a.length - 1].push(v) : a.push([v]), a), []));
  const sa = proj(F, ...d.a)[1], sb = proj(F, ...d.b)[1], s0 = Math.min(sa, sb), s1 = Math.max(sa, sb);
  const ux = (d.b[0] - d.a[0]), uz = (d.b[1] - d.a[1]), ul = Math.hypot(ux, uz) || 1;
  const br = bridges.find(P => nearPoly(d.x, d.z, P, 12) && (() => { const vx = P.at(-1)[0] - P[0][0], vz = P.at(-1)[1] - P[0][1], vl = Math.hypot(vx, vz) || 1; return Math.abs((ux * vx + uz * vz) / ul / vl) >= .8; })());
  if (br) {
    let lo = s0, hi = s1;
    for (const p of [br[0], br.at(-1)]) { const [dd, s] = proj(F, ...p); if (dd < 12) { lo = Math.min(lo, Math.max(s0 - 20, s)); hi = Math.max(hi, Math.min(s1 + 20, s)); } }
    // a stub of a metre or two would stand between this bridge and the road before it, with a step at its end
    lo = lo < 3 ? 0 : lo; hi = L - hi < 3 ? L : hi;
    if (hi - lo < 6) { stat.skipped++; continue; }
    const k = sigOf(r);
    (plans.get(k) || plans.set(k, { sig: k, R: [] }).get(k)).R.push([lo, hi]);
    stat.bridge++;
    continue;
  }
  if (culverts.some(P => nearPoly(d.x, d.z, P, 15))) { fills.push({ d, F, s0, s1, w: r.w }); stat.culvert++; continue; }
  stat.none++;
}
console.log(`[stream-crossings] ${dips.length} dips: ${stat.bridge} under an OSM bridge, ${stat.culvert} over an OSM culvert, ${stat.none} with neither (left), ${stat.skipped} too short`);
if (CHECK) { if (plans.size || fills.length) { console.error('[stream-crossings] --check: crossings left, run node scripts/fix-stream-crossings.mjs'); process.exit(1); } console.log('[stream-crossings] --check: clean'); process.exit(0); }

// bridges: split each road into ground / at-grade bridge / ground pieces (copies of the same road in other chunks too)
const BR = RFLAG_BRIDGE | RFLAG_EXPLICIT | (3 << RFLAG_LAYER_SHIFT);
const bySig = plans;
let pieces = 0;
for (const ck of Object.keys(manifest.chunks)) {
  const c = loadC(ck);
  // the first piece keeps the number of its road, the others go last: tests and builders name roads by number
  const out = [], last = [];
  let hit = false;
  for (const r of c.dec.roads) {
    const w = r.flags & RFLAG_BRIDGE ? null : bySig.get(sigOf(r));
    if (!w) { out.push(r); continue; }
    hit = true;
    const F = Array.from(r.pts), L = proj(F, F.at(-2), F.at(-1))[1];
    const R = w.R.sort((a, b) => a[0] - b[0]).reduce((m, x) => (m.length && x[0] <= m.at(-1)[1] + 2 ? (m.at(-1)[1] = Math.max(m.at(-1)[1], x[1]), m) : (m.push([...x]), m)), []);
    const cut = [];
    let s = 0;
    for (const [lo, hi] of R) {
      if (lo - s >= 1) cut.push({ ...r, pts: slice(F, s, lo), flags: r.flags & ~RFLAG_CONT1 });
      cut.push({ ...r, pts: slice(F, Math.max(s, lo), hi), flags: (r.flags & ~(RFLAG_LAYER_MASK | RFLAG_CONT0 | RFLAG_CONT1)) | BR });
      pieces++; s = hi;
    }
    if (L - s >= 1) cut.push({ ...r, pts: slice(F, s, L), flags: r.flags & ~RFLAG_CONT0 });
    out.push(cut[0]); last.push(...cut.slice(1));
  }
  if (hit) { c.dec.roads = [...out, ...last].map(r => ({ ...r, pts: Array.from(r.pts) })); c.dirty = true; }
}

// culverts: fill the channel under the road (height tiles, decimetres) and pave its water cover
const tilesW = new Map();
for (const { d, F, s0, s1, w } of fills) {
  const A = pointAt(F, s0), B = pointAt(F, s1), hw = w / 2 + 4;
  for (let tx = Math.floor((Math.min(A[0], B[0]) - hw) / 1000); tx <= Math.floor((Math.max(A[0], B[0]) + hw) / 1000); tx++)
    for (let tz = Math.floor((Math.min(A[1], B[1]) - hw) / 1000); tz <= Math.floor((Math.max(A[1], B[1]) + hw) / 1000); tz++) {
      const f = `height_${tx}_${tz}.bin`;
      if (!tilesW.has(f)) { const p = path.join(CH, f); if (!fs.existsSync(p)) continue; tilesW.set(f, { b: fs.readFileSync(p), dirty: false }); }
    }
  // chord heights from the tiles at the two high points
  const hAt = (x, z) => { for (const t of tilesW.values()) { const b = t.b, n = b.readUInt16LE(12), halo = b.readUInt16LE(14), x0 = b.readInt16LE(6) * 1000 - halo * 10, z0 = b.readInt16LE(8) * 1000 - halo * 10, i = Math.round((x - x0) / 10), j = Math.round((z - z0) / 10); if (i >= 0 && j >= 0 && i < n && j < n) return b.readInt16LE(16 + (j * n + i) * 2); } return null; };
  const yA = hAt(...A), yB = hAt(...B);
  if (yA == null || yB == null) continue;
  for (const t of tilesW.values()) {
    const b = t.b, n = b.readUInt16LE(12), halo = b.readUInt16LE(14), x0 = b.readInt16LE(6) * 1000 - halo * 10, z0 = b.readInt16LE(8) * 1000 - halo * 10, co = 16 + n * n * 2;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = x0 + i * 10, z = z0 + j * 10, [dd, t2] = segT(x, z, ...A, ...B);
      if (dd > hw) continue;
      const y = Math.round(yA + (yB - yA) * t2), q = j * n + i;
      if (b.readInt16LE(16 + q * 2) < y) { b.writeInt16LE(y, 16 + q * 2); t.dirty = true; }
      if (b[co + q] === 3) { b[co + q] = 0; t.dirty = true; }
    }
  }
}

const dirty = [...chunks.values()].filter(c => c.dirty);
const archMap = JSON.parse(fs.readFileSync(ARCH_MAP, 'utf8'));
for (const ch of dirty) {
  const raw = Buffer.from(encodeChunk(ch.dec.tx, ch.dec.tz, ch.dec.buildings, ch.dec.roads));
  fs.writeFileSync(path.join(CH, ch.f), raw);
  const dg = createHash('sha256').update(raw).digest();
  const inst = path.join(INST_DIR, `${ch.dec.tx}_${ch.dec.tz}.bin`);
  if (fs.existsSync(inst)) { const ib = fs.readFileSync(inst); dg.copy(ib, 16, 0, 32); fs.writeFileSync(inst, ib); }
  if (archMap.chunks[ch.f]) archMap.chunks[ch.f].chunkSha256 = dg.toString('hex');
  const ck = ch.dec.tx + ',' + ch.dec.tz;
  const was = manifest.chunks[ck];
  manifest.stats.totalChunkBytes += raw.byteLength - was.bytes; manifest.stats.roads += ch.dec.roads.length - was.r;
  manifest.chunks[ck] = { ...was, bytes: raw.byteLength, r: ch.dec.roads.length };
}
if (dirty.length) { fs.writeFileSync(ARCH_MAP, JSON.stringify(archMap)); fs.writeFileSync(MAN, JSON.stringify(manifest)); }
const tw = [...tilesW.entries()].filter(([, t]) => t.dirty);
for (const [f, t] of tw) fs.writeFileSync(path.join(CH, f), t.b);
console.log(`[stream-crossings] ${pieces} at-grade bridge pieces in ${dirty.length} chunks, ${fills.length} culvert fills in ${tw.length} tiles`);
