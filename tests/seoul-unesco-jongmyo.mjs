import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { validateBytes } from 'gltf-validator';
import {
  parseGlb,
  inspectGlb,
  checkGlbStats,
  checkManifestDoc,
} from '../public/contribute/asset-checks.mjs';

const FORBIDDEN_PUNCT = /[\u2014\u2013\u00b7]/;
const PRIVATE_PATH_RE = new RegExp(
  ['', 'home', ''].join('/') + '|' + ['', 'Users', ''].join('/') + '|[A-Za-z]:\\\\Users\\\\'
);

const HYGIENE_FILES = [
  'scripts/blender/gen_hero_jongmyo.py',
  'contributions/assets/jongmyo.json',
  'tests/seoul-unesco-jongmyo.mjs',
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

function compByteSize(compType) {
  if (compType === 5126) return 4;
  if (compType === 5122 || compType === 5123) return 2;
  if (compType === 5120 || compType === 5121) return 1;
  throw new Error(`Unsupported componentType ${compType}`);
}

function readIndex(dv, off, compType) {
  switch (compType) {
    case 5121: return dv.getUint8(off);
    case 5123: return dv.getUint16(off, true);
    case 5125: return dv.getUint32(off, true);
    default:
      throw new Error(`Unsupported INDICES componentType ${compType}`);
  }
}

function decodeGeometryProbe(buf) {
  const { json, bin } = parseGlb(buf);
  const dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  let vertCount = 0;
  let triCount = 0;
  let zeroArea = 0;
  let negDot = 0;

  const visit = (ni, parent) => {
    const node = json.nodes?.[ni];
    if (!node) return;
    const m = mul4(parent, nodeMatrix(node));
    if (node.mesh != null) {
      const mesh = json.meshes[node.mesh];
      for (const prim of mesh.primitives || []) {
        const pa = json.accessors[prim.attributes.POSITION];
        const pbv = json.bufferViews[pa.bufferView];
        const pbpe = compByteSize(pa.componentType);
        const pstr = pbv.byteStride || (3 * pbpe);
        const pbase = (pbv.byteOffset || 0) + (pa.byteOffset || 0);
        const pnorm = Boolean(pa.normalized);

        assert.ok(prim.attributes.NORMAL != null, 'Primitive missing NORMAL attribute');
        const na = json.accessors[prim.attributes.NORMAL];
        const nbv = json.bufferViews[na.bufferView];
        const nbpe = compByteSize(na.componentType);
        const nstr = nbv.byteStride || (3 * nbpe);
        const nbase = (nbv.byteOffset || 0) + (na.byteOffset || 0);
        const nnorm = Boolean(na.normalized);

        assert.ok(prim.attributes.COLOR_0 != null, 'Primitive missing COLOR_0 attribute');

        const wpos = new Float64Array(pa.count * 3);
        const wnor = new Float64Array(pa.count * 3);
        for (let i = 0; i < pa.count; i++) {
          const po = pbase + i * pstr;
          const px = readComp(dv, po, pa.componentType, pnorm);
          const py = readComp(dv, po + pbpe, pa.componentType, pnorm);
          const pz = readComp(dv, po + 2 * pbpe, pa.componentType, pnorm);
          const wx = m[0] * px + m[4] * py + m[8] * pz + m[12];
          const wy = m[1] * px + m[5] * py + m[9] * pz + m[13];
          const wz = m[2] * px + m[6] * py + m[10] * pz + m[14];
          assert.ok(Number.isFinite(wx) && Number.isFinite(wy) && Number.isFinite(wz), 'Non-finite vertex coordinate');
          if (json.materials[prim.material].name === "Night_Emissive") {
            assert.ok(wz > 10 || Math.abs(wx) > 46, "Keep artificial light strips and glowing windows off the main shrine");
          }
          wpos[i * 3] = wx;
          wpos[i * 3 + 1] = wy;
          wpos[i * 3 + 2] = wz;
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
          const nlen = Math.hypot(nx, ny, nz);
          assert.ok(Number.isFinite(nlen) && nlen > 0.5, `Invalid decoded vertex normal length ${nlen}`);
          wnor[i * 3] = nx;
          wnor[i * 3 + 1] = ny;
          wnor[i * 3 + 2] = nz;
          vertCount++;
        }

        const mode = prim.mode ?? 4;
        if (mode === 4) {
          let nIdx = pa.count;
          let idxAcc = null;
          let idxBase = 0;
          let idxStride = 0;
          if (prim.indices != null) {
            idxAcc = json.accessors[prim.indices];
            const idxBv = json.bufferViews[idxAcc.bufferView];
            const ibpe = idxAcc.componentType === 5125 ? 4 : compByteSize(idxAcc.componentType);
            idxStride = idxBv.byteStride || ibpe;
            idxBase = (idxBv.byteOffset || 0) + (idxAcc.byteOffset || 0);
            nIdx = idxAcc.count;
          }
          for (let t = 0; t + 2 < nIdx; t += 3) {
            const i0 = idxAcc ? readIndex(dv, idxBase + t * idxStride, idxAcc.componentType) : t;
            const i1 = idxAcc ? readIndex(dv, idxBase + (t + 1) * idxStride, idxAcc.componentType) : t + 1;
            const i2 = idxAcc ? readIndex(dv, idxBase + (t + 2) * idxStride, idxAcc.componentType) : t + 2;
            const ax = wpos[i0 * 3], ay = wpos[i0 * 3 + 1], az = wpos[i0 * 3 + 2];
            const bx = wpos[i1 * 3] - ax, by = wpos[i1 * 3 + 1] - ay, bz = wpos[i1 * 3 + 2] - az;
            const cx = wpos[i2 * 3] - ax, cy = wpos[i2 * 3 + 1] - ay, cz = wpos[i2 * 3 + 2] - az;
            const fx = by * cz - bz * cy;
            const fy = bz * cx - bx * cz;
            const fz = bx * cy - by * cx;
            if (fx * fx + fy * fy + fz * fz === 0) {
              zeroArea++;
            } else {
              const avgNx = wnor[i0 * 3] + wnor[i1 * 3] + wnor[i2 * 3];
              const avgNy = wnor[i0 * 3 + 1] + wnor[i1 * 3 + 1] + wnor[i2 * 3 + 1];
              const avgNz = wnor[i0 * 3 + 2] + wnor[i1 * 3 + 2] + wnor[i2 * 3 + 2];
              if (fx * avgNx + fy * avgNy + fz * avgNz < 0) negDot++;
            }
            triCount++;
          }
        }
      }
    }
    for (const c of node.children || []) visit(c, m);
  };

  const scene = json.scenes?.[json.scene ?? 0];
  for (const r of scene?.nodes || []) visit(r, ident4());
  assert.ok(vertCount > 0, 'GLB has zero decoded vertices');
  assert.ok(triCount > 0, 'GLB has zero decoded triangles');
  return { min, max, vertCount, triCount, zeroArea, negDot, json };
}

// 1) Hygiene: zero forbidden punctuation and zero private home paths across Wave S2 files.
for (const rel of HYGIENE_FILES) {
  assert.equal(fs.existsSync(rel), true, `${rel}: missing Wave S2 file`);
  const text = fs.readFileSync(rel, 'utf8');
  assert.equal(FORBIDDEN_PUNCT.test(text), false, `${rel}: contains forbidden punctuation (U+2014/U+2013/U+00B7)`);
  assert.equal(PRIVATE_PATH_RE.test(text), false, `${rel}: contains private filesystem path`);
}

// 2) Validate public/models/heroes/jongmyo.glb budgets, materials, extensions & decoded geometry.
const GLB_REL = 'public/models/heroes/jongmyo.glb';
const MANIFEST_REL = 'contributions/assets/jongmyo.json';
assert.equal(fs.existsSync(GLB_REL), true, `${GLB_REL}: missing hero GLB`);
const buf = fs.readFileSync(GLB_REL);
assert.ok(buf.length < 1400 * 1024, `jongmyo: ${buf.length} B must be < ${1400 * 1024} B`);

const readExternalUri = (glbRel, uri) => {
  const full = path.join(path.dirname(glbRel), uri);
  return fs.existsSync(full) ? fs.readFileSync(full) : null;
};

const st = inspectGlb(buf, uri => readExternalUri(GLB_REL, uri));
assert.ok(st.tris >= 35000 && st.tris <= 55000, `jongmyo: tris ${st.tris} outside [35000, 55000]`);
assert.equal(st.drawCalls, 4, `jongmyo: expected exactly 4 draw calls, got ${st.drawCalls}`);
assert.equal(st.textures.length, 0, `jongmyo: expected 0 textures, got ${st.textures.length}`);

const { min, max, vertCount, zeroArea, negDot, json } = decodeGeometryProbe(buf);
assert.equal(zeroArea, 0, `jongmyo: expected 0 post-quantization zero-area tris, got ${zeroArea}`);
assert.equal(negDot, 0, `jongmyo: expected 0 inverted-normal tris (negDot), got ${negDot}`);

// Strict clearance envelope vs palace-jongmyo.glb and HDEM terrain skirt.
assert.ok(
  min[0] >= -55.0 && max[0] <= 55.0,
  `jongmyo: X=[${min[0].toFixed(3)}, ${max[0].toFixed(3)}] outside [-55.0, +55.0]`
);
assert.ok(
  min[2] >= -11.0 && max[2] <= 52.0,
  `jongmyo: Z=[${min[2].toFixed(3)}, ${max[2].toFixed(3)}] outside [-11.0, +52.0]`
);
assert.ok(min[1] <= -9.45, `jongmyo: minY=${min[1].toFixed(3)} must be <= -9.45`);
assert.ok(max[1] <= 13.0, `jongmyo: maxY=${max[1].toFixed(3)} must be <= 13.0`);

// Extensions: KHR_mesh_quantization + KHR_materials_emissive_strength, no meshopt/draco.
const extUsed = new Set([...(json.extensionsUsed || []), ...(json.extensionsRequired || [])]);
assert.equal(extUsed.has('KHR_mesh_quantization'), true, 'jongmyo: missing KHR_mesh_quantization');
assert.equal(extUsed.has('KHR_materials_emissive_strength'), true, 'jongmyo: missing KHR_materials_emissive_strength');
assert.equal(extUsed.has('EXT_meshopt_compression'), false, 'jongmyo: forbidden EXT_meshopt_compression');
assert.equal(extUsed.has('KHR_meshopt_compression'), false, 'jongmyo: forbidden KHR_meshopt_compression');
assert.equal(extUsed.has('KHR_draco_mesh_compression'), false, 'jongmyo: forbidden KHR_draco_mesh_compression');

// Exact 4 PBR material names.
const expectedMats = ['Stone_Granite', 'Timber_Dancheong', 'Roof_Giwa', 'Night_Emissive'];
const matNames = (json.materials || []).map(m => m.name).sort();
assert.deepEqual(matNames, expectedMats.slice().sort(), `jongmyo: material names mismatch: ${JSON.stringify(matNames)}`);
const nightMat = json.materials.find(m => m.name === 'Night_Emissive');
assert.ok(
  Array.isArray(nightMat.emissiveFactor) && nightMat.emissiveFactor.some(v => v > 0),
  'jongmyo: Night_Emissive must have positive emissiveFactor'
);

// 3) gltf-validator: 0 errors, 0 warnings.
const valReport = await validateBytes(new Uint8Array(buf));
assert.equal(
  valReport.issues.numErrors,
  0,
  `jongmyo: gltf-validator errors: ${JSON.stringify(valReport.issues.messages)}`
);
assert.equal(
  valReport.issues.numWarnings,
  0,
  `jongmyo: gltf-validator warnings: ${JSON.stringify(valReport.issues.messages)}`
);

// 4) checkGlbStats + checkManifestDoc: 0 errors, 0 warnings.
const glbRes = checkGlbStats(st, 'landmark', GLB_REL);
assert.deepEqual(glbRes.errors, [], `jongmyo: checkGlbStats errors: ${glbRes.errors.join('; ')}`);
assert.deepEqual(glbRes.warnings, [], `jongmyo: checkGlbStats warnings: ${glbRes.warnings.join('; ')}`);

const doc = JSON.parse(fs.readFileSync(MANIFEST_REL, 'utf8'));
assert.equal(doc.id, 'jongmyo');
assert.equal(doc.license, 'CC-BY-SA-4.0');
assert.deepEqual(doc.origin, [126.993979, 37.574938]);
const manRes = checkManifestDoc(
  doc,
  'jongmyo',
  MANIFEST_REL,
  rel => {
    const full = path.join('public', rel);
    return fs.existsSync(full) ? fs.readFileSync(full) : null;
  },
  (rel, uri) => readExternalUri(path.join('public', rel), uri)
);
assert.deepEqual(manRes.errors, [], `${MANIFEST_REL}: checkManifestDoc errors: ${manRes.errors.join('; ')}`);
assert.deepEqual(manRes.warnings, [], `${MANIFEST_REL}: checkManifestDoc warnings: ${manRes.warnings.join('; ')}`);

// 5) Preserve world-static.json & landmarks-meta.json invariants untouched.
const ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
const wsJongmyo = (ws.heroLandmarks || []).find(l => l.id === 'jongmyo');
assert.ok(wsJongmyo, 'world-static.json missing jongmyo');
assert.equal(wsJongmyo.lat, 37.574938);
assert.equal(wsJongmyo.lon, 126.993979);
assert.equal(wsJongmyo.exclusionRadius, 62);

const lmRaw = fs.readFileSync('public/data/landmarks-meta.json', 'utf8');
assert.equal(lmRaw.includes('\n'), false, 'public/data/landmarks-meta.json must remain strictly 1 line');
const negZeroCount = (lmRaw.match(/(?<=[:,\[])-0(?=[,\]\}])/g) || []).length;
// 4: the three ring outlines plus the Gyeongbokgung palace slope (5149c99c0, slope [0.36,0,-243.9,-0,-15.5])
assert.equal(negZeroCount, 4, `public/data/landmarks-meta.json expected 4 -0 tokens, got ${negZeroCount}`);

const lm = JSON.parse(lmRaw);
const jMeta = lm.meta.find(m => m.id === 'jongmyo');
assert.ok(jMeta, 'landmarks-meta.json missing jongmyo');
assert.equal(jMeta.glb, 'models/heroes/jongmyo.glb');
assert.equal(jMeta.ry, -0.3923);
assert.equal(jMeta.emissiveNight, 1.55);
assert.deepEqual(jMeta.coll, [
  [-47.5, 47.5, -9.5, 8.8, 13],
  [-52.7, -44.4, 2.5, 19.6, 8],
  [43.8, 53, 2, 19.6, 8],
  // The two stone terraces, solid up to their floor (scripts/add-terrace-walls.mjs)
  { pts: [[-58.052, -2.375], [42.76, 39.336], [34.138, 60.173], [-66.673, 18.462]], h: -.53, ry: 0 },
  { pts: [[-44.959, -29.965], [52.988, 10.56], [41.327, 38.743], [-56.62, -1.782]], h: 1.42, ry: 0 },
]);

console.log(
  `Seoul UNESCO Jongmyo Wave S2 OK: ${(buf.length / 1024).toFixed(1)} KiB, ` +
  `${st.tris} tris, ${vertCount} verts, ${st.drawCalls} dc, zeroArea=0, negDot=0, ` +
  `bbox=[${min.map(v => v.toFixed(2)).join(',')} .. ${max.map(v => v.toFixed(2)).join(',')}]`
);
