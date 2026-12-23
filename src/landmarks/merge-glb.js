import * as THREE from '../three-ns.js';
import { giveUp } from '../spent.js';
import { softenHighlights, facade } from '../surface-highlights.js';

// One draw per shader for a landmark GLB on phones (draw-call budget). Parts must share
// the same texture image, sampler and render state. What differs per part (roughness,
// metalness, emissive colour, UV transforms, facade highlight roll-off) is read from
// uniform arrays by a flat per-vertex part index, so every pixel computes the same values.
const N = 16, SM = THREE.MeshStandardMaterial.prototype, DEF = SM.onBeforeCompile, KEY = SM.customProgramCacheKey;
const OTHER = ['normalMap', 'bumpMap', 'displacementMap', 'roughnessMap', 'metalnessMap', 'alphaMap', 'aoMap', 'lightMap', 'envMap'];
const END = '#include <lights_fragment_end>';
const SOFT = (s => (softenHighlights(s, 'wall'), s.fragmentShader.slice(END.length)))({ fragmentShader: END });
const tk = t => t ? [t.source.uuid, t.wrapS, t.wrapT, t.magFilter, t.minFilter, t.anisotropy, t.colorSpace, t.flipY, t.channel, t.format, t.type, t.premultiplyAlpha, t.generateMipmaps].join(':') : '-';
const c3 = c => c ? c.r + ',' + c.g + ',' + c.b : '-';

function keyOf(o) {
  const m = o.material, g = o.geometry;
  // Combining index buffers would invalidate the two draw ranges.
  if (o.userData.standardCount) return null;
  if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || o.morphTargetInfluences || Array.isArray(m) || !m?.isMeshStandardMaterial || m.isMeshPhysicalMaterial) return null;
  if ((m.onBeforeCompile !== DEF && m.onBeforeCompile !== facade) || m.customProgramCacheKey !== KEY || o.onBeforeRender !== THREE.Mesh.prototype.onBeforeRender) return null;
  if (OTHER.some(k => m[k]) || Object.keys(m.defines || {}).join() !== 'STANDARD' || m.clippingPlanes?.length) return null;
  const a = g.attributes;
  if (g.groups.length || Object.keys(g.morphAttributes).length || !a.position || !a.normal || g.drawRange.start || g.drawRange.count !== Infinity) return null;
  if ((m.map || m.emissiveMap) && !a.uv) return null;
  if ([m.map, m.emissiveMap].some(t => t && t.channel !== 0)) return null;
  const cs = m.vertexColors ? (a.color ? a.color.itemSize : -1) : 0;
  if (cs < 0) return null;
  return [tk(m.map), tk(m.emissiveMap), cs, c3(m.color), m.side, m.shadowSide, m.transparent, m.opacity, m.depthWrite, m.depthTest, m.alphaTest, m.alphaToCoverage,
    m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits, m.flatShading, m.fog, m._em ? 'G' : m.emissiveIntensity, m._oTr, m._oOp, m.envMapIntensity,
    m.toneMapped, m.dithering, m.blending, m.premultipliedAlpha, m.forceSinglePass, m.wireframe, m.visible, m.colorWrite, m.userData?.roadSurface, m.userData?.receiveShadow,
    o.castShadow, o.receiveShadow, o.renderOrder, o.frustumCulled, o.layers.mask, o.visible].join('|');
}

const RX = {
  map: /\(\s*mapTransform\s*\*\s*vec3\(\s*MAP_UV\s*,\s*1\s*\)\s*\)/,
  emap: /\(\s*emissiveMapTransform\s*\*\s*vec3\(\s*EMISSIVEMAP_UV\s*,\s*1\s*\)\s*\)/,
  em: /vec3\s+totalEmissiveRadiance\s*=\s*emissive\s*;/,
  r: /float\s+roughnessFactor\s*=\s*roughness\s*;/,
  m: /float\s+metalnessFactor\s*=\s*metalness\s*;/,
};
// Shader text comes minified from the build; merge only if every hook is found.
const C = THREE.ShaderChunk;
export const mergeReady = () => RX.map.test(C.uv_vertex) && RX.emap.test(C.uv_vertex) && RX.r.test(C.roughnessmap_fragment) && RX.m.test(C.metalnessmap_fragment);

function patch(U) {
  return shader => {
    Object.assign(shader.uniforms, U);
    const uv = C.uv_vertex.replace(RX.map, '(lmT[li]*vec3(MAP_UV,1))').replace(RX.emap, '(lmTe[li]*vec3(EMISSIVEMAP_UV,1))');
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float lmI;\nflat varying float vLmI;\nuniform mat3 lmT[${N}], lmTe[${N}];`)
      .replace('#include <uv_vertex>', `int li = int(lmI + .5);\nvLmI = lmI;\n${uv}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nflat varying float vLmI;\nuniform vec4 lmP[${N}];\nuniform vec3 lmE[${N}];`)
      .replace(/void\s+main\s*\(\s*\)\s*\{/, 'void main() {\nint li = int(vLmI + .5);')
      .replace(RX.em, 'vec3 totalEmissiveRadiance = emissive * lmE[li];')
      .replace('#include <roughnessmap_fragment>', C.roughnessmap_fragment.replace(RX.r, 'float roughnessFactor = lmP[li].x;'))
      .replace('#include <metalnessmap_fragment>', C.metalnessmap_fragment.replace(RX.m, 'float metalnessFactor = lmP[li].y;'))
      .replace(END, END + '\nif (lmP[li].z > .5)' + SOFT);
  };
}

function build(parts) {
  const m0 = parts[0].material, g0 = parts[0].geometry, cs = m0.vertexColors ? g0.attributes.color.itemSize : 0, uvOn = !!g0.attributes.uv && !!(m0.map || m0.emissiveMap);
  let nv = 0, ni = 0;
  for (const o of parts) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), Nn = new Float32Array(nv * 3), UV = uvOn ? new Float32Array(nv * 2) : null, C = cs ? new Float32Array(nv * cs) : null;
  const L = new Uint8Array(nv), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3(), U = { lmT: { value: new Float32Array(N * 9) }, lmTe: { value: new Float32Array(N * 9) }, lmP: { value: new Float32Array(N * 4) }, lmE: { value: new Float32Array(N * 3) } };
  let o0 = 0, i0 = 0;
  parts.forEach((o, k) => {
    const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color, m = o.material, ix = g.index, cnt = ix ? ix.count : p.count;
    o.updateMatrix(); nm.getNormalMatrix(o.matrix);
    for (let i = 0, j = o0; i < p.count; i++, j++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrix); P[j * 3] = v.x; P[j * 3 + 1] = v.y; P[j * 3 + 2] = v.z;
      v.fromBufferAttribute(n, i).applyMatrix3(nm); Nn[j * 3] = v.x; Nn[j * 3 + 1] = v.y; Nn[j * 3 + 2] = v.z;
      if (UV) { UV[j * 2] = u.getX(i); UV[j * 2 + 1] = u.getY(i); }
      if (C) { C[j * cs] = c.getX(i); C[j * cs + 1] = c.getY(i); C[j * cs + 2] = c.getZ(i); if (cs > 3) C[j * cs + 3] = c.getW(i); }
      L[j] = k;
    }
    const flip = o.matrix.determinant() < 0;
    for (let i = 0; i < cnt; i += 3) {
      const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, d = ix ? ix.getX(i + 2) : i + 2;
      I[i0 + i] = o0 + a; I[i0 + i + 1] = o0 + (flip ? d : b); I[i0 + i + 2] = o0 + (flip ? b : d);
    }
    for (const [t, arr] of [[m.map, U.lmT.value], [m.emissiveMap, U.lmTe.value]]) { if (t) t.updateMatrix(); (t ? t.matrix : new THREE.Matrix3()).toArray(arr, k * 9); }
    U.lmP.value.set([m.roughness, m.metalness, m.onBeforeCompile === facade ? 1 : 0, 0], k * 4);
    m.emissive.toArray(U.lmE.value, k * 3);
    // 밤 발광 세기(_em)가 부품마다 다르면 색에 비율로 넣는다 (syncGlb가 합친 재질에 m0._em * k를 준다)
    if (m._em) for (let c = 0; c < 3; c++) U.lmE.value[k * 3 + c] *= m._em / m0._em;
    o0 += p.count; i0 += cnt;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
  if (UV) g.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  if (C) g.setAttribute('color', new THREE.BufferAttribute(C, cs));
  g.setAttribute('lmI', new THREE.BufferAttribute(L, 1));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  g.computeBoundingBox(); g.computeBoundingSphere();
  giveUp(g);
  const mat = m0.clone();
  Object.assign(mat, { name: 'lm-merged', emissive: new THREE.Color(1, 1, 1), _em: m0._em, _oTr: m0._oTr, _oOp: m0._oOp });
  mat.onBeforeCompile = patch(U);
  mat.customProgramCacheKey = () => 'lm-merged';
  const o = parts[0], mesh = new THREE.Mesh(g, mat);
  Object.assign(mesh, { name: o.name, castShadow: o.castShadow, receiveShadow: o.receiveShadow, renderOrder: o.renderOrder, frustumCulled: o.frustumCulled });
  mesh.layers.mask = o.layers.mask;
  mesh.userData.lmParts = parts.map(p => p.name);
  return mesh;
}

// group: the landmark's near group with the GLB meshes as direct children.
// mats: the Set of materials the landmark manager drives (night glow, cutaway). Returns draws saved.
export function mergeLandmarkGlb(group, mats) {
  if (!mergeReady()) return 0;
  const by = new Map();
  for (const o of group.children) {
    const k = keyOf(o);
    if (k == null) continue;
    let a = by.get(k);
    if (!a) by.set(k, a = [[]]);
    if (a[a.length - 1].length === N) a.push([]);
    a[a.length - 1].push(o);
  }
  let saved = 0;
  for (const list of by.values()) for (const parts of list) {
    if (parts.length < 2) continue;
    const mesh = build(parts);
    group.add(mesh);
    mats.add(mesh.material);
    for (const o of parts) { o.removeFromParent(); o.geometry.dispose(); }
    saved += parts.length - 1;
  }
  if (saved) {
    const used = new Set();
    group.traverse(o => { if (o.material) for (const m of [].concat(o.material)) used.add(m); });
    for (const m of [...mats]) if (!used.has(m)) { mats.delete(m); m.dispose(); }
  }
  return saved;
}
