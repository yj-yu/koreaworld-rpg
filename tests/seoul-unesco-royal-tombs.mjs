import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { validateBytes } from 'gltf-validator';
import { parseGlb, inspectGlb } from '../public/contribute/asset-checks.mjs';

const FORBIDDEN_PUNCT = /[\u2014\u2013\u00b7]/;
const PRIVATE_PATH_RE = new RegExp(
  ['', 'home', ''].join('/') + '|' + ['', 'Users', ''].join('/') + '|[A-Za-z]:\\\\Users\\\\'
);

const TOMBS = [
  'seonjeongneung',
  'heoninneung',
  'uireung',
  'taereung',
  'gangneung',
  'jeongneung',
];

const HYGIENE_FILES = [
  'scripts/blender/gen_palaces.py',
  'scripts/palaces/prepare_royal_tombs.py',
  'scripts/palaces/apply-royal-tomb-meta.mjs',
  'tests/seoul-unesco-royal-tombs.mjs',
  'data/palaces/sites.json',
];

function ident4() {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

function mul4(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
  }
  return o;
}

function nodeMatrix(n) {
  if (n.matrix) return n.matrix.slice();
  const [tx, ty, tz] = n.translation || [0, 0, 0];
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1];
  const [sx, sy, sz] = n.scale || [1, 1, 1];
  return [
    (1 - 2 * (y * y + z * z)) * sx, (2 * (x * y + z * w)) * sx, (2 * (x * z - y * w)) * sx, 0,
    (2 * (x * y - z * w)) * sy, (1 - 2 * (x * x + z * z)) * sy, (2 * (y * z + x * w)) * sy, 0,
    (2 * (x * z + y * w)) * sz, (2 * (y * z - x * w)) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    tx, ty, tz, 1,
  ];
}

function compSize(t) {
  return t === 5126 || t === 5125 ? 4 : (t === 5122 || t === 5123 ? 2 : 1);
}

function readComp(dv, off, compType, normalized) {
  let v;
  switch (compType) {
    case 5126: return dv.getFloat32(off, true);
    case 5122:
      v = dv.getInt16(off, true);
      return normalized ? Math.max(v / 32767, -1) : v;
    case 5123:
      v = dv.getUint16(off, true);
      return normalized ? v / 65535 : v;
    case 5120:
      v = dv.getInt8(off);
      return normalized ? Math.max(v / 127, -1) : v;
    case 5121:
      v = dv.getUint8(off);
      return normalized ? v / 255 : v;
    default:
      throw new Error(`Unsupported componentType ${compType}`);
  }
}

function readIdx(dv, off, compType) {
  if (compType === 5121) return dv.getUint8(off);
  if (compType === 5123) return dv.getUint16(off, true);
  if (compType === 5125) return dv.getUint32(off, true);
  throw new Error(`Unsupported index componentType ${compType}`);
}

function probeBinary(buf) {
  const { json, bin } = parseGlb(buf);
  const dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  let triCount = 0;
  let glowTris = 0;
  let zeroArea = 0;
  let dupIdx = 0;
  let dupGeom = 0;
  let negDot = 0;
  const geomKeys = new Set();

  const visit = (ni, parent) => {
    const node = json.nodes?.[ni];
    if (!node) return;
    const m = mul4(parent, nodeMatrix(node));
    if (node.mesh != null) {
      const mesh = json.meshes[node.mesh];
      for (const prim of mesh.primitives || []) {
        const matName = prim.material != null ? (json.materials[prim.material]?.name || '') : '';
        const pa = json.accessors[prim.attributes.POSITION];
        const pbv = json.bufferViews[pa.bufferView];
        const pbpe = compSize(pa.componentType);
        const pstr = pbv.byteStride || 3 * pbpe;
        const pbase = (pbv.byteOffset || 0) + (pa.byteOffset || 0);
        const pnorm = Boolean(pa.normalized);

        const na = json.accessors[prim.attributes.NORMAL];
        const nbv = json.bufferViews[na.bufferView];
        const nbpe = compSize(na.componentType);
        const nstr = nbv.byteStride || 3 * nbpe;
        const nbase = (nbv.byteOffset || 0) + (na.byteOffset || 0);
        const nnorm = Boolean(na.normalized);

        const wp = new Float64Array(pa.count * 3);
        const wn = new Float64Array(pa.count * 3);
        // Compute cofactor (inverse-transpose * det) of upper-left 3x3 for normal transform
        const a00 = m[0], a01 = m[4], a02 = m[8];
        const a10 = m[1], a11 = m[5], a12 = m[9];
        const a20 = m[2], a21 = m[6], a22 = m[10];
        const c00 = a11 * a22 - a12 * a21, c01 = a12 * a20 - a10 * a22, c02 = a10 * a21 - a11 * a20;
        const c10 = a02 * a21 - a01 * a22, c11 = a00 * a22 - a02 * a20, c12 = a01 * a20 - a00 * a21;
        const c20 = a01 * a12 - a02 * a11, c21 = a02 * a10 - a00 * a12, c22 = a00 * a11 - a01 * a10;
        const det = a00 * c00 + a01 * c01 + a02 * c02;
        const invDet = Math.abs(det) > 1e-12 ? 1 / det : 1;
        for (let i = 0; i < pa.count; i++) {
          const po = pbase + i * pstr;
          const px = readComp(dv, po, pa.componentType, pnorm);
          const py = readComp(dv, po + pbpe, pa.componentType, pnorm);
          const pz = readComp(dv, po + 2 * pbpe, pa.componentType, pnorm);
          const wx = m[0] * px + m[4] * py + m[8] * pz + m[12];
          const wy = m[1] * px + m[5] * py + m[9] * pz + m[13];
          const wz = m[2] * px + m[6] * py + m[10] * pz + m[14];
          wp[i * 3] = wx; wp[i * 3 + 1] = wy; wp[i * 3 + 2] = wz;
          if (wx < min[0]) min[0] = wx;
          if (wy < min[1]) min[1] = wy;
          if (wz < min[2]) min[2] = wz;
          if (wx > max[0]) max[0] = wx;
          if (wy > max[1]) max[1] = wy;
          if (wz > max[2]) max[2] = wz;
          const no = nbase + i * nstr;
          const nx = readComp(dv, no, na.componentType, nnorm);
          const ny = readComp(dv, no + nbpe, na.componentType, nnorm);
          const nz = readComp(dv, no + 2 * nbpe, na.componentType, nnorm);
          wn[i * 3] = (c00 * nx + c01 * ny + c02 * nz) * invDet;
          wn[i * 3 + 1] = (c10 * nx + c11 * ny + c12 * nz) * invDet;
          wn[i * 3 + 2] = (c20 * nx + c21 * ny + c22 * nz) * invDet;
        }
        const ia = json.accessors[prim.indices];
        const ibv = json.bufferViews[ia.bufferView];
        const istr = ibv.byteStride || compSize(ia.componentType);
        const ibase = (ibv.byteOffset || 0) + (ia.byteOffset || 0);
        for (let t = 0; t + 2 < ia.count; t += 3) {
          const i0 = readIdx(dv, ibase + t * istr, ia.componentType);
          const i1 = readIdx(dv, ibase + (t + 1) * istr, ia.componentType);
          const i2 = readIdx(dv, ibase + (t + 2) * istr, ia.componentType);
          triCount++;
          if (matName === 'Night_Emissive') glowTris++;
          if (i0 === i1 || i1 === i2 || i2 === i0) { dupIdx++; continue; }
          const ax = wp[i0 * 3], ay = wp[i0 * 3 + 1], az = wp[i0 * 3 + 2];
          const bx = wp[i1 * 3], by = wp[i1 * 3 + 1], bz = wp[i1 * 3 + 2];
          const cx = wp[i2 * 3], cy = wp[i2 * 3 + 1], cz = wp[i2 * 3 + 2];
          const fx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
          const fy = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
          const fz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
          const fl = Math.hypot(fx, fy, fz);
          if (fl < 2e-6) { zeroArea++; continue; }
          const dot = fx * (wn[i0 * 3] + wn[i1 * 3] + wn[i2 * 3])
            + fy * (wn[i0 * 3 + 1] + wn[i1 * 3 + 1] + wn[i2 * 3 + 1])
            + fz * (wn[i0 * 3 + 2] + wn[i1 * 3 + 2] + wn[i2 * 3 + 2]);
          if (dot < 0) negDot++;
          const qk = (x, y, z) => `${Math.round(x * 1000)},${Math.round(y * 1000)},${Math.round(z * 1000)}`;
          const gk = [qk(ax, ay, az), qk(bx, by, bz), qk(cx, cy, cz)].sort().join('|');
          if (geomKeys.has(gk)) dupGeom++;
          else geomKeys.add(gk);
        }
      }
    }
    for (const c of node.children || []) visit(c, m);
  };

  const sc = json.scenes?.[json.scene ?? 0];
  for (const r of sc?.nodes || []) visit(r, ident4());
  return { json, triCount, glowTris, zeroArea, dupIdx, dupGeom, negDot, min, max };
}

// 1. Validate all 6 Seoul UNESCO Joseon Royal Tomb GLBs
for (const pid of TOMBS) {
  const glbPath = path.join('public/models/heroes', `palace-${pid}.glb`);
  assert.ok(fs.existsSync(glbPath), `Missing GLB: ${glbPath}`);
  const buf = fs.readFileSync(glbPath);
  assert.ok(buf.length <= 1536 * 1024, `${pid}: exceeds 1536 KiB (${buf.length} B)`);
  assert.ok(buf.length <= 1350 * 1024, `${pid}: exceeds 1350 KiB target (${(buf.length / 1024).toFixed(1)} KiB)`);

  const report = await validateBytes(new Uint8Array(buf), {
    externalResourceFunction: uri => {
      const p = path.join(path.dirname(glbPath), uri);
      return Promise.resolve(new Uint8Array(fs.readFileSync(p)));
    },
  });
  assert.equal(report.issues.numErrors, 0, `${pid}: gltf-validator errors: ${JSON.stringify(report.issues.messages)}`);
  assert.equal(report.issues.numWarnings, 0, `${pid}: gltf-validator warnings: ${JSON.stringify(report.issues.messages)}`);

  const st = inspectGlb(buf, uri => {
    const p = path.join(path.dirname(glbPath), uri);
    return fs.existsSync(p) ? fs.readFileSync(p) : null;
  });
  assert.equal(st.drawCalls, 3, `${pid}: expected 3 drawCalls, got ${st.drawCalls}`);

  const p = probeBinary(buf);
  assert.ok(p.triCount >= 18000 && p.triCount <= 60000, `${pid}: triangles ${p.triCount} outside [18000, 60000]`);
  assert.ok(p.glowTris > 0, `${pid}: expected Night_Emissive triangles > 0`);
  assert.equal(p.zeroArea, 0, `${pid}: zero-area triangles ${p.zeroArea}`);
  assert.equal(p.dupIdx, 0, `${pid}: duplicate-index triangles ${p.dupIdx}`);
  assert.equal(p.dupGeom, 0, `${pid}: duplicate-geometry triangles ${p.dupGeom}`);
  assert.equal(p.negDot, 0, `${pid}: inverted-normal triangles ${p.negDot}`);
  assert.ok(p.min[1] >= -20.0, `${pid}: minY ${p.min[1]} < -20.0`);
  if (pid === 'seonjeongneung') {
    assert.ok(p.min[1] >= -19.20, `seonjeongneung: minY ${p.min[1]} < -19.20`);
  }

  const matNames = (p.json.materials || []).map(m => m.name);
  assert.ok(matNames.includes('Palace_Atlas'), `${pid}: missing Palace_Atlas material`);
  assert.ok(matNames.includes('Palace_Giwa'), `${pid}: missing Palace_Giwa material`);
  const glowMat = (p.json.materials || []).find(m => m.name === 'Night_Emissive');
  assert.ok(glowMat, `${pid}: missing Night_Emissive material`);
  assert.ok((glowMat.emissiveFactor?.[0] || 0) > 0.5, `${pid}: Night_Emissive emissiveFactor not warm golden`);

  const uris = (p.json.images || []).map(im => im.uri);
  assert.ok(uris.includes('tex/palace-atlas.jpg'), `${pid}: missing shared tex/palace-atlas.jpg URI`);
  assert.ok(uris.includes('tex/palace-giwa.jpg'), `${pid}: missing shared tex/palace-giwa.jpg URI`);
  assert.ok((p.json.images || []).every(im => im.bufferView == null), `${pid}: found embedded image bufferView`);

  const exts = new Set([...(p.json.extensionsUsed || []), ...(p.json.extensionsRequired || [])]);
  assert.ok(exts.has('KHR_mesh_quantization'), `${pid}: missing KHR_mesh_quantization`);
  assert.ok(!exts.has('EXT_meshopt_compression'), `${pid}: forbidden EXT_meshopt_compression`);
  assert.ok(!exts.has('KHR_meshopt_compression'), `${pid}: forbidden KHR_meshopt_compression`);
  assert.ok(!exts.has('KHR_draco_mesh_compression'), `${pid}: forbidden KHR_draco_mesh_compression`);
}

// 2. Validate data/palaces/sites.json rich royal tomb specs
const sites = JSON.parse(fs.readFileSync('data/palaces/sites.json', 'utf8'));
assert.equal(sites.seonjeongneung.features.filter(f => f.t === 'mound').length, 3, 'seonjeongneung must have 3 mounds');
assert.ok(sites.seonjeongneung.features.some(f => f.name === '정현왕후릉'), 'seonjeongneung missing Jeonghyeon Queen mound');
assert.equal(sites.heoninneung.features.find(f => f.name === '헌릉')?.kind, 'twin', 'Heolleung must be twin');
assert.equal(sites.heoninneung.features.find(f => f.name === '헌릉')?.extraStatues, true, 'Heolleung must have extraStatues');
assert.equal(sites.heoninneung.features.find(f => f.t === 'bigak')?.doubleStele, true, 'Illeung Bigak must have doubleStele');
assert.equal(sites.uireung.features.find(f => f.t === 'mound')?.kind, 'tandem', 'Uireung must be tandem');
assert.equal(sites.taereung.features.find(f => f.t === 'mound')?.scale, 1.08, 'Taereung must have scale 1.08');
assert.equal(sites.gangneung.features.find(f => f.t === 'mound')?.kind, 'twin', 'Gangneung must be twin');
assert.equal(sites.jeongneung.features.find(f => f.t === 'mound')?.lantern, 'square', 'Jeongneung must have square lantern');

// 3. Validate world-static.json and 1-line landmarks-meta.json with 8 -0 tokens
const ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
const lmRaw = fs.readFileSync('public/data/landmarks-meta.json', 'utf8');
assert.ok(!lmRaw.includes('\n'), 'landmarks-meta.json must remain strictly 1 line with no trailing newline');
const negZeros = (lmRaw.match(/(?<=[:,\[])-0(?=[,\]\}])/g) || []).length;
// 8: the seven ring outlines plus the Gyeongbokgung palace slope (5149c99c0, slope [0.36,0,-243.9,-0,-15.5])
assert.equal(negZeros, 8, `landmarks-meta.json must preserve all 8 -0 tokens, got ${negZeros}`);
const lm = JSON.parse(lmRaw);
for (const pid of TOMBS) {
  const hid = `palace-${pid}`;
  const hero = ws.heroLandmarks.find(h => h.id === hid);
  assert.ok(hero && hero.h >= 8, `${hid}: missing or invalid heroLandmarks entry`);
  const meta = lm.meta.find(m => m.id === hid);
  assert.ok(meta && meta.coll.length >= 5, `${hid}: missing or tiny coll array`);
  assert.equal(meta.emissiveNight, 1.5, `${hid}: emissiveNight must be 1.5`);
  assert.ok((lm.farShapes[hid] || []).length >= 3, `${hid}: farShapes must have >= 3 shapes`);
}

// 4. Text hygiene: no forbidden punctuation, no private home paths
for (const rel of HYGIENE_FILES) {
  const txt = fs.readFileSync(rel, 'utf8');
  assert.ok(!FORBIDDEN_PUNCT.test(txt), `${rel}: contains forbidden U+2014/U+2013/U+00B7`);
  assert.ok(!PRIVATE_PATH_RE.test(txt), `${rel}: contains private path`);
}

console.log('seoul-unesco-royal-tombs: OK (all 6 UNESCO Joseon Royal Tomb GLBs, metadata, and hygiene verified)');
