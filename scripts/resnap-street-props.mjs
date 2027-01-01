#!/usr/bin/env node
/**
 * resnap-street-props.mjs, set the furniture of the Seoul street models (public/models/heroes/*-street.glb) down on the drawn ground.
 *
 * Each of these models is one GLB that holds every lamp, bench, cafe table and planter of a street, at the height the terrain had when
 * the model was made (scripts/gwanghwamun/gen_streets.py: ground + 2 to 6 cm). The terrain and the pavements were rebuilt since, and
 * the Han River banks are lowered when drawn, so tables hung up to 3 m in the air in Jamsil and lamps in Yeouido, others were buried.
 * Pieces that touch are one prop. A prop whose foot is more than ON m off the pavement, road or soil under it moves up or down as a
 * whole. Triangles, colours, materials and file layout stay. A second run changes nothing.
 * Itaewon (bulbs strung overhead), Insadong (paving strips) and the arcades are left out: not everything there stands on the ground.
 * Usage: node scripts/resnap-street-props.mjs [--check] [id ...]   (rerun after the terrain or the roads of one of these streets change)
 */
import fs from 'node:fs';
import path from 'node:path';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { getWorkerBridges } from '../src/han-geo.js';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { manifest } from './lib/seoul-road-worker.mjs';
import { displayedGround } from './lib/displayed-ground.mjs';
import { roadTiles } from './lib/road-tiles.mjs';
import { registerFiles } from './watermark-assets.mjs';

export const STREETS = ['yeouido-park', 'hongdae', 'seongsu', 'apgujeong', 'euljiro', 'namdaemun', 'seochon', 'gyeongnidan', 'saenae', 'sinchon', 'konkuk',
  'yeonnamdong', 'ikseon', 'bukchon', 'daehakro', 'mullae', 'jonggak', 'sindang', 'gangnam-alley'].map(id => id + '-street');
export const ON = .1;
const GAP = .15, FOOT = .12, RISE = 1.2, FRONT = 7; // touching pieces, height of a foot, highest pavement or road over the soil, wider than any furniture
const ROOT = path.resolve(import.meta.dirname, '..'), rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const { floor, min, max, abs } = Math;

const find = (up, i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };

function readGlb(file) {
  const b = fs.readFileSync(file), n = b.readUInt32LE(12), json = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n);
  const views = json.bufferViews.map(v => {
    const e = v.extensions?.EXT_meshopt_compression;
    if (!e) return Uint8Array.from(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength));
    const out = new Uint8Array(e.count * e.byteStride);
    MeshoptDecoder.decodeGltfBuffer(out, e.count, e.byteStride, bin.subarray(e.byteOffset || 0, (e.byteOffset || 0) + e.byteLength), e.mode, e.filter);
    return out;
  });
  const meshes = [];
  for (const node of json.nodes) for (const p of node.mesh == null ? [] : json.meshes[node.mesh].primitives) {
    const A = json.accessors[p.attributes.POSITION], I = json.accessors[p.indices], a = views[A.bufferView], q = views[I.bufferView], t = node.translation || [0, 0, 0], s = node.scale || [1, 1, 1];
    if (A.componentType !== 5122 || !A.normalized || A.byteOffset || node.rotation || node.matrix) throw Error(`${file}: unexpected layout`);
    const pos = new Int16Array(a.buffer), w = (json.bufferViews[A.bufferView].byteStride || 8) / 2, idx = new (I.componentType === 5123 ? Uint16Array : Uint32Array)(q.buffer, I.byteOffset || 0, I.count);
    meshes.push({ A, pos, idx, n: A.count, w, view: A.bufferView, at: (i, c) => pos[i * w + c] / 32767 * s[c] + t[c], unit: s[1] / 32767 });
  }
  return { json, bin, views, meshes };
}

// Same file with the position streams packed again; every other stream is copied byte for byte.
function writeGlb(file, { json, bin, views, meshes }) {
  const packed = new Map(meshes.map(m => [m.view, m])), parts = []; let at = 0;
  json.bufferViews.forEach((v, i) => {
    const c = v.extensions?.EXT_meshopt_compression, e = c || v, m = packed.get(i);
    const bytes = m && !c ? views[i] : m ? MeshoptEncoder.encodeGltfBuffer(views[i], e.count, e.byteStride, e.mode) : bin.subarray(e.byteOffset || 0, (e.byteOffset || 0) + e.byteLength);
    e.byteOffset = at; e.byteLength = bytes.length; at += bytes.length;
    parts.push(bytes); const pad = -at & 3; if (pad) { parts.push(new Uint8Array(pad)); at += pad; }
    if (m) for (let c = 0; c < 3; c++) {
      let lo = Infinity, hi = -Infinity;
      for (let k = 0; k < m.n; k++) { const x = m.pos[k * m.w + c]; lo = min(lo, x); hi = max(hi, x); }
      m.A.min[c] = lo; m.A.max[c] = hi;
    }
  });
  json.buffers[0].byteLength = at;
  let text = Buffer.from(JSON.stringify(json)); text = Buffer.concat([text, Buffer.alloc(-text.length & 3, 32)]);
  const head = Buffer.alloc(20), mid = Buffer.alloc(8);
  head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + text.length + at, 8); head.writeUInt32LE(text.length, 12); head.write('JSON', 16);
  mid.writeUInt32LE(at); mid.write('BIN\0', 4);
  fs.writeFileSync(file + '.tmp', Buffer.concat([head, text, mid, ...parts])); fs.renameSync(file + '.tmp', file);
}

// Which prop each vertex belongs to: pieces joined by triangles, then pieces whose boxes touch.
function props(meshes) {
  const boxes = [], owner = [];
  for (const m of meshes) {
    const up = Int32Array.from({ length: m.n }, (_, i) => i), id = new Map(), own = new Int32Array(m.n);
    for (let t = 0; t < m.idx.length; t += 3) { const a = find(up, m.idx[t]); up[find(up, m.idx[t + 1])] = a; up[find(up, m.idx[t + 2])] = a; }
    for (let i = 0; i < m.n; i++) {
      const r = find(up, i); let k = id.get(r);
      if (k === undefined) { id.set(r, k = boxes.length); boxes.push([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]); }
      own[i] = k; const b = boxes[k];
      for (let c = 0; c < 3; c++) { const v = m.at(i, c); b[c] = min(b[c], v); b[c + 3] = max(b[c + 3], v); }
    }
    owner.push(own);
  }
  const up = boxes.map((_, i) => i), grid = new Map();
  boxes.forEach((p, i) => {
    for (let a = floor((p[0] - GAP) / 2); a <= floor((p[3] + GAP) / 2); a++) for (let b = floor((p[2] - GAP) / 2); b <= floor((p[5] + GAP) / 2); b++) {
      const key = a * 131071 + b, near = grid.get(key) || grid.set(key, []).get(key);
      for (const j of near) { const q = boxes[j]; if ([0, 1, 2].every(c => p[c] - GAP <= q[c + 3] && q[c] - GAP <= p[c + 3])) up[find(up, i)] = find(up, j); }
      near.push(i);
    }
  });
  return owner.map(own => own.map(k => find(up, k)));
}

let build;
export async function surfaceOf(x0, z0, x1, z1) {
  build ||= await roadTiles(manifest, decodeTerrainOverview(Uint8Array.from(fs.readFileSync(path.join(ROOT, 'public', manifest.terrain.overview))).buffer), getWorkerBridges());
  const keys = [], tris = new Map();
  for (let a = floor(x0 / 1e3); a <= floor(x1 / 1e3); a++) for (let b = floor(z0 / 1e3); b <= floor(z1 / 1e3); b++) if (fs.existsSync(path.join(ROOT, `public/chunks/height_${a}_${b}.bin`))) keys.push(a + ',' + b);
  const soil = await displayedGround(keys);
  for (let a = floor(x0 / 500); a <= floor(x1 / 500); a++) for (let b = floor(z0 / 500); b <= floor(z1 / 500); b++) {
    const road = (await build(a, b))?.road; if (!road) continue;
    const { pos: p, idx } = road;
    for (let t = 0; t < idx.length; t += 3) {
      const [i, j, k] = [3 * idx[t], 3 * idx[t + 1], 3 * idx[t + 2]], d = (p[j] - p[i]) * (p[k + 2] - p[i + 2]) - (p[k] - p[i]) * (p[j + 2] - p[i + 2]);
      if (abs(d) < 1e-4) continue;
      const T = [p[i], p[i + 1], p[i + 2], p[j], p[j + 1], p[j + 2], p[k], p[k + 1], p[k + 2], d];
      for (let u = floor(min(T[0], T[3], T[6]) / 4); u <= floor(max(T[0], T[3], T[6]) / 4); u++) for (let v = floor(min(T[2], T[5], T[8]) / 4); v <= floor(max(T[2], T[5], T[8]) / 4); v++) {
        const key = u * 131071 + v; (tris.get(key) || tris.set(key, []).get(key)).push(T);
      }
    }
  }
  return (x, z) => {
    const g = soil(x, z); let y = g;
    for (const [ax, ay, az, bx, by, bz, cx, cy, cz, d] of tris.get(floor(x / 4) * 131071 + floor(z / 4)) || []) {
      const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / d, v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / d;
      if (u < -1e-3 || v < -1e-3 || u + v > 1.001) continue;
      const h = ay + (by - ay) * u + (cy - ay) * v; if (h > y && h < g + RISE) y = h;
    }
    return y;
  };
}

// Props of one street with their height over the ground: [{ gap, x, z, id }]
export async function streetProps(id) {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
  const hero = rd('public/data/world-static.json').heroLandmarks.find(l => l.id === id), O = manifest.origin, X = (hero.lon - O.lon) * O.kx, Z = (O.lat - hero.lat) * O.kz;
  const file = path.join(ROOT, `public/models/heroes/${id}.glb`), glb = readGlb(file), owner = props(glb.meshes), all = new Map();
  let x0 = X, z0 = Z, x1 = X, z1 = Z;
  glb.meshes.forEach((m, k) => {
    for (let i = 0; i < m.n; i++) {
      const o = owner[k][i], y = m.at(i, 1), x = X + m.at(i, 0), z = Z + m.at(i, 2);
      if (!all.has(o)) all.set(o, { base: Infinity, pts: [], box: [Infinity, Infinity, -Infinity, -Infinity] });
      const p = all.get(o), b = p.box; p.base = min(p.base, y); p.pts.push(x, y, z);
      b[0] = min(b[0], x); b[1] = min(b[1], z); b[2] = max(b[2], x); b[3] = max(b[3], z);
      x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z);
    }
  });
  const ground = await surfaceOf(x0, z0, x1, z1), y0 = (await displayedGround([floor(X / 1e3) + ',' + floor(Z / 1e3)]))(X, Z);
  for (const p of all.values()) {
    let low = Infinity, sx = 0, sz = 0, n = 0;
    for (let i = 0; i < p.pts.length; i += 3) if (p.pts[i + 1] < p.base + FOOT) { low = min(low, ground(p.pts[i], p.pts[i + 2])); sx += p.pts[i]; sz += p.pts[i + 2]; n++; }
    p.gap = y0 + p.base - low; p.x = sx / n; p.z = sz / n; p.pts = null;
  }
  // A shop front modelled with the street keeps its place, with the doors and windows on it.
  const fronts = [...all.values()].map(p => p.box).filter(b => max(b[2] - b[0], b[3] - b[1]) > FRONT);
  for (const p of all.values()) if (fronts.some(b => p.x > b[0] - 1 && p.x < b[2] + 1 && p.z > b[1] - 1 && p.z < b[3] + 1)) p.gap = 0;
  return { file, glb, owner, all };
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const check = process.argv.includes('--check'), ids = process.argv.slice(2).filter(a => a[0] !== '-'), files = [];
  let off = 0;
  for (const id of ids.length ? ids : STREETS) {
    const { file, glb, owner, all } = await streetProps(id), list = [...all.values()], moved = list.filter(p => abs(p.gap) > ON);
    console.log(`[resnap-street-props] ${id}: ${list.length} props, ${moved.length} off the ground (${min(...list.map(p => p.gap)).toFixed(1)} to ${max(...list.map(p => p.gap)).toFixed(1)} m)`);
    if (!moved.length) continue;
    off += moved.length;
    if (check) continue;
    glb.meshes.forEach((m, k) => { for (let i = 0; i < m.n; i++) { const p = all.get(owner[k][i]); if (abs(p.gap) > ON) m.pos[i * m.w + 1] -= Math.round(p.gap / m.unit); } });
    writeGlb(file, glb); files.push(file);
  }
  if (files.length) registerFiles(files);
  process.exit(check && off ? 1 : 0);
}
