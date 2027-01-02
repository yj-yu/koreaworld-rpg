#!/usr/bin/env node
// Take the old houses and lanes off the redevelopment zones of Seoul that are building sites today (data/seoul-sites/sites.json).
// A house goes when its middle lies in the zone, when at least 6 of 10 corners do, or when its middle is listed under gone. With it go what clear-houses.mjs lists.
// Lanes (class 4 and up) end EDGE metres inside the outline, so that the street along the zone stays whole, or right at it where the site says `edge`: 0, its outline being the hoarding. Wider roads stay.
//   node scripts/clear-building-sites.mjs [--check]
// The new towers of a zone (its field towers) stay.
// Then: scripts/bake-seoul-sites.mjs. Running it again changes nothing.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { decodeChunk, encodeChunk } from '../src/chunk-format.js';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';
import { clearHouses } from './lib/clear-houses.mjs';
import { clearedZones, inRing, newTowers, readSeoulSites, toRing } from './lib/seoul-sites.mjs';

const EDGE = 6, SHORT = 12, GRAZE = 25, MOUTH = 4; // metres; MOUTH: what such a lane loses outside, so that a hoarding closes it; a stub of a lane shorter than SHORT goes too, a lane that dips into a zone for less than GRAZE stays
const ROOT = path.resolve(import.meta.dirname, '..'), at = f => path.join(ROOT, 'public', f), CHECK = process.argv.includes('--check');
const MAN = at('chunks/manifest.json'), ARCH = at('data/arch-map/index.json');
const isNew = newTowers(), sites = clearedZones().map(s => ({ ...s, ring: s.down || s.ring })).map(s => ({ ...s, box: [0, 1].flatMap(k => [Math.min(...s.ring.map(p => p[k])), Math.max(...s.ring.map(p => p[k]))]) }));
const inBox = (x, z, b) => x > b[0] && x < b[1] && z > b[2] && z < b[3];
const within = (x, z, s) => inBox(x, z, s.box) && inRing(x, z, s.ring);
const deep = (x, z) => sites.some(s => within(x, z, s) && toRing(x, z, s.ring) > (s.edge ?? EDGE));
const shutOff = (x, z) => sites.some(s => s.edge === 0 && within(x, z, s));

/** What is left of a lane outside the zones: pieces, or null if it is untouched */
export function outside(pts) {
  const fine = [], out = [];
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const [ax, az, bx, bz] = pts.slice(i, i + 4), n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)));
    for (let k = 0; k < n; k++) fine.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n, !k]);
  }
  fine.push([pts.at(-2), pts.at(-1), true]);
  const off = fine.map(([x, z]) => deep(x, z));
  for (let i = 0; i < off.length; i++) {
    let j = i; while (off[j]) j++;
    if (j === i) continue;
    if (j - i < (i && j < off.length ? GRAZE : 3)) off.fill(false, i, j); // an end a step too deep is the rounding of the last cut
    i = j;
  }
  if (!off.includes(true)) return null;
  const shut = off.flatMap((v, i) => (v && shutOff(fine[i][0], fine[i][1]) ? [fine[i]] : []));
  fine.forEach(([x, z], i) => { off[i] ||= shut.some(p => Math.hypot(p[0] - x, p[1] - z) < MOUTH); });
  let run = [];
  const close = () => {
    let len = 0; for (let i = 1; i < run.length; i++) len += Math.hypot(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1]);
    if (len >= SHORT) out.push(run.filter((p, i) => p[2] || !i || i === run.length - 1).flatMap(p => [p[0], p[1]]));
    run = [];
  };
  fine.forEach((p, i) => { if (off[i]) close(); else run.push(p); });
  close();
  return out;
}

const readCity = () => {
  const manTxt = fs.readFileSync(MAN, 'utf8'), manifest = JSON.parse(manTxt), chunks = new Map();
  for (const [ck, meta] of Object.entries(manifest.chunks)) {
    if (meta.kr) continue;
    const buf = fs.readFileSync(at('chunks/' + meta.file));
    chunks.set(ck, { ck, meta, buf, dec: decodeChunk(Uint8Array.from(buf).buffer) });
  }
  return { manTxt, manifest, chunks };
};

let city = readCity(), lanes = 0;
// 1. lanes: the record of the chunk is written anew, and the hash pins follow
{
  const { manTxt, manifest: man, chunks } = city, archTxt = fs.readFileSync(ARCH, 'utf8'), arch = JSON.parse(archTxt), write = (f, v, old) => fs.writeFileSync(f, JSON.stringify(v, null, old.startsWith('{\n') ? 2 : 0) + (old.endsWith('\n') ? '\n' : ''));
  for (const [ck, { buf, dec, meta }] of chunks) {
    let cut = 0;
    const roads = dec.roads.flatMap(r => {
      const left = r.c >= 4 && outside([...r.pts]);
      if (!left) return [r];
      cut++;
      return left.map(pts => ({ ...r, pts }));
    });
    if (!cut) continue;
    lanes += cut;
    if (CHECK) continue;
    const out = Buffer.from(encodeChunk(dec.tx, dec.tz, dec.buildings, roads)), dg = createHash('sha256').update(out).digest(), inst = at(`data/arch-inst/${dec.tx}_${dec.tz}.bin`);
    fs.writeFileSync(at('chunks/' + meta.file), out);
    if (fs.existsSync(inst)) { const ib = fs.readFileSync(inst); dg.copy(ib, 16, 0, 32); fs.writeFileSync(inst, ib); }
    if (arch.chunks[meta.file]) arch.chunks[meta.file].chunkSha256 = dg.toString('hex');
    man.stats.roads += roads.length - dec.roads.length; man.stats.totalChunkBytes += out.length - buf.length;
    Object.assign(man.chunks[ck], { r: roads.length, bytes: out.length });
  }
  if (lanes && !CHECK) { write(ARCH, arch, archTxt); write(MAN, man, manTxt); city = readCity(); }
}
// 2. asphalt of the lanes in the metre-wide ground survey (HBM1 of src/survey-surface.js, 2 bits a post: 0 is plain ground), 50 m patches
let posts = 0;
for (let tx = Math.floor(Math.min(...sites.map(s => s.box[0])) / 1000); tx <= Math.max(...sites.map(s => s.box[1])) / 1000; tx++) for (let tz = Math.floor(Math.min(...sites.map(s => s.box[2])) / 1000); tz <= Math.max(...sites.map(s => s.box[3])) / 1000; tz++) {
  if (!sites.some(s => s.box[0] < tx * 1000 + 1000 && s.box[1] > tx * 1000 && s.box[2] < tz * 1000 + 1000 && s.box[3] > tz * 1000)) continue;
  const file = at(`chunks/height_${tx}_${tz}.bin`), b = fs.readFileSync(file), n = b.readUInt16LE(12);
  let o = 16 + n * n * 3, was = posts;
  if (b.toString('latin1', o, o + 4) === 'YDM1') o += 6 + b.readUInt16LE(o + 4) * 5206;
  if (b.toString('latin1', o, o + 4) !== 'HBM1') continue;
  const patches = b.readUInt16LE(o + 4); o += 6;
  for (let k = 0; k < patches; k++, o += 5206 + 652) {
    const x0 = b.readInt16LE(o) * 50, z0 = b.readInt16LE(o + 2) * 50, codes = o + 5206;
    for (let j = 0; j < 2601; j++) {
      const w = codes + (j >> 3) * 2, bits = 3 << (j & 7) * 2, v = b.readUInt16LE(w);
      if (v & bits && deep(x0 + j % 51, z0 + Math.floor(j / 51))) { b.writeUInt16LE(v & ~bits & 65535, w); posts++; }
    }
  }
  if (posts > was && !CHECK) fs.writeFileSync(file, b);
}
// 3. houses with all that hangs on them
const targets = [], lots = {}, count = {};
for (const [ck, { dec }] of city.chunks) {
  const [tx, tz] = ck.split(',').map(Number), near = sites.filter(s => s.box[1] > tx * 500 - 300 && s.box[0] < tx * 500 + 800 && s.box[3] > tz * 500 - 300 && s.box[2] < tz * 500 + 800);
  if (!near.length) continue;
  let any = false;
  dec.buildings.forEach((b, bi) => {
    const P = b.pts, n = P.length / 2; let cx = 0, cz = 0;
    for (let i = 0; i < n; i++) { cx += P[i * 2] / n; cz += P[i * 2 + 1] / n; }
    if (isHiddenFootprint(P)) return;
    const site = near.find(s => {
      if (isNew(s, cx, cz)) return false;
      if (inRing(cx, cz, s.ring) || s.gone?.some(([x, z]) => Math.hypot(x - cx, z - cz) < 1)) return true;
      let k = 0; for (let i = 0; i < n; i++) k += inRing(P[i * 2], P[i * 2 + 1], s.ring);
      return k >= n * .6;
    });
    if (!site) return;
    targets.push({ ck, bi, h: b.h, P, cx, cz }); count[site.key] = (count[site.key] || 0) + 1; any = true;
  });
  if (any) lots[ck] = near.map(s => s.ring.flat());
}
console.log(`[clear-building-sites] ${lanes} lanes cut, ${posts} posts of asphalt, ${targets.length} houses still stand`, count);
// 4. shops in the houses that still stand behind the fence of a zone with a part pulled down (`down`): everybody has moved out
const empty = readSeoulSites().filter(s => s.down), shut = [];
for (const [ck, { meta }] of city.chunks) {
  if (!meta.sFile) continue;
  const rows = JSON.parse(fs.readFileSync(at('chunks/' + meta.sFile), 'utf8')), rest = rows.filter(([x, z]) => !empty.some(s => inRing(x, z, s.ring)));
  if (rest.length < rows.length) shut.push({ ck, rest, n: rows.length - rest.length });
}
console.log(`[clear-building-sites] ${shut.reduce((a, s) => a + s.n, 0)} shops moved out of fenced zones`);
if (CHECK) process.exit(lanes || posts || targets.length || shut.length ? 1 : 0);
if (targets.length) clearHouses({ ROOT, manifest: city.manifest, manTxt: city.manTxt, chunks: city.chunks, targets, lots, bare: (x, z) => sites.some(s => inBox(x, z, s.box) && inRing(x, z, s.ring) && toRing(x, z, s.ring) > 1.5), tag: 'clear-building-sites' });
if (shut.length) {
  const txt = fs.readFileSync(MAN, 'utf8'), man = JSON.parse(txt);
  for (const { ck, rest } of shut) {
    const meta = man.chunks[ck], file = meta.sFile && at('chunks/' + meta.sFile);
    if (!file) continue;
    const left = JSON.parse(fs.readFileSync(file, 'utf8')).filter(r => rest.some(q => q[0] === r[0] && q[1] === r[1] && q[4] === r[4]));
    if (left.length) { fs.writeFileSync(file, JSON.stringify(left)); meta.s = left.length; } else { fs.unlinkSync(file); delete meta.sFile; delete meta.s; }
  }
  man.stats.signs = Object.values(man.chunks).reduce((a, m) => a + (m.s || 0), 0); man.stats.signChunks = Object.values(man.chunks).filter(m => m.sFile).length;
  fs.writeFileSync(MAN, JSON.stringify(man, null, txt.startsWith('{\n') ? 2 : 0) + (txt.endsWith('\n') ? '\n' : ''));
}
