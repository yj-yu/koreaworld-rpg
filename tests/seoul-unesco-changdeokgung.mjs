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
  'scripts/blender/gen_hero_changdeokgung_donhwamun.py',
  'scripts/blender/gen_hero_changdeokgung_injeongjeon.py',
  'scripts/blender/gen_palaces.py',
  'scripts/palaces/prepare_palaces.py',
  'data/palaces/sites.json',
  'contributions/assets/changdeokgung-donhwamun.json',
  'contributions/assets/changdeokgung.json',
  'tests/seoul-unesco-changdeokgung.mjs',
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
      throw new Error(`Unsupported POSITION componentType ${compType}`);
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

function dequantizedBounds(buf) {
  const { json, bin } = parseGlb(buf);
  const dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  let vertCount = 0;
  let zeroArea = 0;
  let triCount = 0;

  const visit = (ni, parent) => {
    const node = json.nodes?.[ni];
    if (!node) return;
    const m = mul4(parent, nodeMatrix(node));
    if (node.mesh != null) {
      const mesh = json.meshes[node.mesh];
      for (const prim of mesh.primitives || []) {
        const acc = json.accessors[prim.attributes.POSITION];
        const bv = json.bufferViews[acc.bufferView];
        const bpe = compByteSize(acc.componentType);
        const stride = bv.byteStride || (3 * bpe);
        const base = (bv.byteOffset || 0) + (acc.byteOffset || 0);
        const norm = Boolean(acc.normalized);
        const wpos = new Float64Array(acc.count * 3);
        for (let i = 0; i < acc.count; i++) {
          const off = base + i * stride;
          const px = readComp(dv, off, acc.componentType, norm);
          const py = readComp(dv, off + bpe, acc.componentType, norm);
          const pz = readComp(dv, off + 2 * bpe, acc.componentType, norm);
          const wx = m[0] * px + m[4] * py + m[8] * pz + m[12];
          const wy = m[1] * px + m[5] * py + m[9] * pz + m[13];
          const wz = m[2] * px + m[6] * py + m[10] * pz + m[14];
          assert.ok(Number.isFinite(wx) && Number.isFinite(wy) && Number.isFinite(wz), 'Non-finite vertex coordinate');
          wpos[i * 3] = wx;
          wpos[i * 3 + 1] = wy;
          wpos[i * 3 + 2] = wz;
          if (wx < min[0]) min[0] = wx;
          if (wy < min[1]) min[1] = wy;
          if (wz < min[2]) min[2] = wz;
          if (wx > max[0]) max[0] = wx;
          if (wy > max[1]) max[1] = wy;
          if (wz > max[2]) max[2] = wz;
          vertCount++;
        }
        const mode = prim.mode ?? 4;
        if (mode === 4) {
          let nIdx = acc.count;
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
            const nx = by * cz - bz * cy;
            const ny = bz * cx - bx * cz;
            const nz = bx * cy - by * cx;
            if (nx * nx + ny * ny + nz * nz === 0) zeroArea++;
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
  return { min, max, vertCount, triCount, zeroArea, json };
}

// 1) Hygiene: zero forbidden punctuation and zero private home paths across Wave S1 artifacts.
for (const rel of HYGIENE_FILES) {
  assert.equal(fs.existsSync(rel), true, `${rel}: missing Wave S1 file`);
  const text = fs.readFileSync(rel, 'utf8');
  assert.equal(FORBIDDEN_PUNCT.test(text), false, `${rel}: contains forbidden punctuation (U+2014/U+2013/U+00B7)`);
  assert.equal(PRIVATE_PATH_RE.test(text), false, `${rel}: contains private filesystem path`);
}

// 2) Validate all 3 Wave S1 GLBs.
const SPECS = [
  {
    id: 'changdeokgung-donhwamun',
    glb: 'public/models/heroes/changdeokgung-donhwamun.glb',
    maxBytes: 1200 * 1024,
    strictLessBytes: true,
    minTris: 20000,
    maxTris: 45000,
    maxDrawCalls: 5,
    exactDrawCalls: null,
    boundsX: [-15.8, 16.5],
    maxMinY: -2.0,
    manifest: 'contributions/assets/changdeokgung-donhwamun.json',
    expectedOrigin: [126.989937, 37.577858],
    checkAssetStats: true,
  },
  {
    id: 'changdeokgung',
    glb: 'public/models/heroes/changdeokgung.glb',
    maxBytes: 1400 * 1024,
    strictLessBytes: true,
    minTris: 30000,
    maxTris: 55000,
    maxDrawCalls: 5,
    exactDrawCalls: null,
    boundsX: [-17.0, 17.0],
    maxMinY: -2.0,
    manifest: 'contributions/assets/changdeokgung.json',
    expectedOrigin: [126.991079, 37.579456],
    checkAssetStats: true,
  },
  {
    id: 'palace-huwon',
    glb: 'public/models/heroes/palace-huwon.glb',
    maxBytes: 1536 * 1024,
    strictLessBytes: false,
    minTris: 25000,
    maxTris: 60000,
    maxDrawCalls: 3,
    exactDrawCalls: 3,
    boundsX: null,
    maxMinY: null,
    manifest: null,
    expectedOrigin: null,
    checkAssetStats: false,
  },
];

const readExternalUri = (glbRel, uri) => {
  const full = path.join(path.dirname(glbRel), uri);
  return fs.existsSync(full) ? fs.readFileSync(full) : null;
};

const summary = [];

for (const spec of SPECS) {
  assert.equal(fs.existsSync(spec.glb), true, `${spec.glb}: file missing`);
  const buf = fs.readFileSync(spec.glb);
  if (spec.strictLessBytes) {
    assert.ok(buf.length < spec.maxBytes, `${spec.id}: ${buf.length} B must be < ${spec.maxBytes} B`);
  } else {
    assert.ok(buf.length <= spec.maxBytes, `${spec.id}: ${buf.length} B must be <= ${spec.maxBytes} B`);
  }

  // The palace shader positions the two tablets and bay lights in metres.
  if (['changdeokgung','changdeokgung-donhwamun'].includes(spec.id)) {
    const gate=spec.id==='changdeokgung-donhwamun';
    const origin=gate ? [-15.78,-3.5,-8.91] : [-16.95,-3.5,-14.05];
    const {json}=parseGlb(buf);
    const nodes=json.nodes.filter(n=>n.mesh!=null);
    assert.equal(nodes.length,5);
    for(const n of nodes){
      assert.ok(n.translation.every((v,i)=>Math.abs(v-origin[i])<.00001));
      assert.ok(n.scale.every(v=>Math.abs(v-(gate ? .00196789345 : .00323811267))<1e-9));
    }
    assert.deepEqual(json.materials.map(m=>m.name).sort(),
      ['Night_Emissive','Stone_Granite','Roof_Giwa','Timber_Dancheong',gate?'Bronze_Hardware':'Bronze_Gold'].sort());
  }
  const st = inspectGlb(buf, uri => readExternalUri(spec.glb, uri));
  assert.ok(
    st.tris >= spec.minTris && st.tris <= spec.maxTris,
    `${spec.id}: tris ${st.tris} outside [${spec.minTris}, ${spec.maxTris}]`
  );
  if (spec.exactDrawCalls != null) {
    assert.equal(st.drawCalls, spec.exactDrawCalls, `${spec.id}: drawCalls ${st.drawCalls} !== ${spec.exactDrawCalls}`);
  } else {
    assert.ok(st.drawCalls <= spec.maxDrawCalls, `${spec.id}: drawCalls ${st.drawCalls} > ${spec.maxDrawCalls}`);
  }

  // Zero embedded textures on all 3 GLBs.
  const embeddedTex = st.textures.filter(t => !t.uri);
  assert.equal(embeddedTex.length, 0, `${spec.id}: expected 0 embedded textures, got ${embeddedTex.length}`);

  // Extensions: KHR_mesh_quantization required, no meshopt or draco.
  const { min, max, zeroArea, json } = dequantizedBounds(buf);
  assert.equal(zeroArea, 0, `${spec.id}: expected 0 post-quantization zero-area triangles, got ${zeroArea}`);
  const extUsed = new Set([...(json.extensionsUsed || []), ...(json.extensionsRequired || [])]);
  assert.equal(extUsed.has('KHR_mesh_quantization'), true, `${spec.id}: missing KHR_mesh_quantization`);
  assert.equal(extUsed.has('EXT_meshopt_compression'), false, `${spec.id}: forbidden EXT_meshopt_compression`);
  assert.equal(extUsed.has('KHR_meshopt_compression'), false, `${spec.id}: forbidden KHR_meshopt_compression`);
  assert.equal(extUsed.has('KHR_draco_mesh_compression'), false, `${spec.id}: forbidden KHR_draco_mesh_compression`);

  // Night_Emissive material check.
  const mats = json.materials || [];
  const nightMat = mats.find(m => m.name === 'Night_Emissive');
  assert.ok(nightMat, `${spec.id}: missing Night_Emissive material`);
  assert.ok(
    Array.isArray(nightMat.emissiveFactor) && nightMat.emissiveFactor.some(v => v > 0),
    `${spec.id}: Night_Emissive must have positive emissiveFactor`
  );

  // Exact dequantized bounds checks for hero gates/halls.
  if (spec.boundsX) {
    assert.ok(
      min[0] >= spec.boundsX[0] && max[0] <= spec.boundsX[1],
      `${spec.id}: dequantized X=[${min[0].toFixed(3)}, ${max[0].toFixed(3)}] outside [${spec.boundsX[0]}, ${spec.boundsX[1]}]`
    );
  }
  if (spec.maxMinY != null) {
    assert.ok(
      min[1] <= spec.maxMinY,
      `${spec.id}: dequantized minY=${min[1].toFixed(3)} must be <= ${spec.maxMinY}`
    );
  }

  // gltf-validator: 0 errors, 0 warnings.
  const valReport = await validateBytes(new Uint8Array(buf), {
    externalResourceFunction: uri => {
      const extBuf = readExternalUri(spec.glb, uri);
      if (!extBuf) return Promise.reject(new Error(`Missing external resource ${uri}`));
      return Promise.resolve(new Uint8Array(extBuf));
    },
  });
  assert.equal(
    valReport.issues.numErrors,
    0,
    `${spec.id}: gltf-validator errors: ${JSON.stringify(valReport.issues.messages)}`
  );
  assert.equal(
    valReport.issues.numWarnings,
    0,
    `${spec.id}: gltf-validator warnings: ${JSON.stringify(valReport.issues.messages)}`
  );

  // checkGlbStats + checkManifestDoc for hero landmarks.
  if (spec.checkAssetStats) {
    const glbRes = checkGlbStats(st, 'landmark', spec.glb);
    assert.deepEqual(glbRes.errors, [], `${spec.id}: checkGlbStats errors: ${glbRes.errors.join('; ')}`);
    assert.deepEqual(glbRes.warnings, [], `${spec.id}: checkGlbStats warnings: ${glbRes.warnings.join('; ')}`);
  }

  if (spec.manifest) {
    assert.equal(fs.existsSync(spec.manifest), true, `${spec.manifest}: missing manifest`);
    const doc = JSON.parse(fs.readFileSync(spec.manifest, 'utf8'));
    assert.equal(doc.license, 'CC-BY-SA-4.0', `${spec.id}: manifest license must be CC-BY-SA-4.0`);
    assert.deepEqual(doc.origin, spec.expectedOrigin, `${spec.id}: manifest origin [lon, lat] mismatch`);
    const manRes = checkManifestDoc(
      doc,
      spec.id,
      spec.manifest,
      rel => {
        const full = path.join('public', rel);
        return fs.existsSync(full) ? fs.readFileSync(full) : null;
      },
      (rel, uri) => readExternalUri(path.join('public', rel), uri)
    );
    assert.deepEqual(manRes.errors, [], `${spec.manifest}: checkManifestDoc errors: ${manRes.errors.join('; ')}`);
    assert.deepEqual(manRes.warnings, [], `${spec.manifest}: checkManifestDoc warnings: ${manRes.warnings.join('; ')}`);
  }

  summary.push(`${spec.id} (${(buf.length / 1024).toFixed(1)} KB, ${st.tris} tris, ${st.drawCalls} dc)`);
}

// 3) landmarks-meta.json wiring, 1-line JSON, and exact -0 preservation.
const lmRaw = fs.readFileSync('public/data/landmarks-meta.json', 'utf8');
assert.equal(lmRaw.includes('\n'), false, 'public/data/landmarks-meta.json must be strictly 1 line with no trailing newline');
const negZeroCount = (lmRaw.match(/(?<=[:,\[])-0(?=[,\]\}])/g) || []).length;
// 8: the seven ring outlines plus the Gyeongbokgung palace slope (5149c99c0, slope [0.36,0,-243.9,-0,-15.5])
assert.equal(negZeroCount, 8, `public/data/landmarks-meta.json expected 8 -0 tokens, got ${negZeroCount}`);

const lm = JSON.parse(lmRaw);
const donMeta = lm.meta.find(m => m.id === 'changdeokgung-donhwamun');
assert.ok(donMeta, 'landmarks-meta.json missing changdeokgung-donhwamun');
assert.equal(donMeta.glb, 'models/heroes/changdeokgung-donhwamun.glb');
assert.equal(donMeta.ry, 0.2469);
assert.equal(donMeta.emissiveNight, 1.55);
assert.equal(Object.prototype.hasOwnProperty.call(donMeta, 'coll'), false, 'changdeokgung-donhwamun must not define coll');

const injMeta = lm.meta.find(m => m.id === 'changdeokgung');
assert.ok(injMeta, 'landmarks-meta.json missing changdeokgung');
assert.equal(injMeta.glb, 'models/heroes/changdeokgung.glb');
assert.equal(injMeta.ry, 0.1071);
assert.equal(injMeta.emissiveNight, 1.55);
assert.equal(Object.prototype.hasOwnProperty.call(injMeta, 'coll'), false, 'changdeokgung must not define coll');

const huwonMeta = lm.meta.find(m => m.id === 'palace-huwon');
assert.ok(huwonMeta, 'landmarks-meta.json missing palace-huwon');
assert.equal(huwonMeta.glb, 'models/heroes/palace-huwon.glb');
assert.equal(huwonMeta.emissiveNight, 1.5);
assert.ok(Array.isArray(huwonMeta.coll) && huwonMeta.coll.length >= 165, `palace-huwon coll.length ${huwonMeta.coll?.length} < 165`);
assert.ok(
  Array.isArray(lm.farShapes?.['palace-huwon']) && lm.farShapes['palace-huwon'].length >= 15,
  `palace-huwon farShapes length ${lm.farShapes?.['palace-huwon']?.length} < 15`
);

console.log(`Seoul UNESCO Changdeokgung Wave S1 OK: ${summary.join(', ')}`);
