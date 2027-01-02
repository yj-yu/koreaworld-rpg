import * as THREE from '../three-ns.js';
import { giveUp, spent } from '../spent.js';
import { softenHighlights, facade } from '../street-surfaces.js';
import { runAll, work } from '../frame-work.js';
import { boundsOf, copyRow, orderOf, rowOf } from '../../public/lib/corner-rows.js';

// One draw per shader for a landmark GLB on phones (draw-call budget). Parts must share
// the same texture image, sampler and render state. What differs per part (roughness,
// metalness, emissive colour, UV transforms, facade highlight roll-off) is read from
// uniform arrays by a flat per-vertex part index, so every pixel computes the same values.
// Plain parts (vertex colours, no picture) join the textured ones and skip the picture, lit parts join the walls round them: a tower
// is one draw. Parts with fine triangles for near by keep them at the end of the shared list (userData.standardCount).
const N = 16, SM = THREE.MeshStandardMaterial.prototype, DEF = SM.onBeforeCompile, KEY = SM.customProgramCacheKey;
const OTHER = ['normalMap', 'bumpMap', 'displacementMap', 'roughnessMap', 'metalnessMap', 'alphaMap', 'aoMap', 'lightMap', 'envMap'];
const END = '#include <lights_fragment_end>';
const SOFT = (s => (softenHighlights(s, 'wall'), s.fragmentShader.slice(END.length)))({ fragmentShader: END });
const tk = t => t ? [t.source.uuid, t.wrapS, t.wrapT, t.magFilter, t.minFilter, t.anisotropy, t.colorSpace, t.flipY, t.channel, t.format, t.type, t.premultiplyAlpha, t.generateMipmaps].join(':') : '-';
const c3 = c => c ? c.r + ',' + c.g + ',' + c.b : '-';

const black = m => !m.emissiveMap && m.emissive.r + m.emissive.g + m.emissive.b === 0;
// Fine triangles behind the first standardCount corners are drawn only near by.
const fine = ({ geometry: { index }, userData: { standardCount: n } }) => Number.isInteger(n) && n > 0 && n % 3 === 0 && n < index?.count;

// Parts that other modules look up by the name of their material: plaza paving and lawns (snow, seasons), fountain water, floodlit castle walls.
const KEEP = /^(Plaza|Square|Fountain|Gold_Trim)/;

function keyOf(o) {
  const m = o.material, g = o.geometry, u = o.userData;
  if (u.strips || u.levels || u.standardVerts || KEEP.test(o.material?.name)) return null;
  if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || o.morphTargetInfluences || Array.isArray(m) || !m?.isMeshStandardMaterial || m.isMeshPhysicalMaterial) return null;
  if ((m.onBeforeCompile !== DEF && m.onBeforeCompile !== facade) || m.customProgramCacheKey !== KEY || o.onBeforeRender !== THREE.Mesh.prototype.onBeforeRender) return null;
  if (OTHER.some(k => m[k]) || Object.keys(m.defines || {}).join() !== 'STANDARD' || m.clippingPlanes?.length) return null;
  const a = g.attributes;
  if (g.groups.length || Object.keys(g.morphAttributes).length || !a.position || !a.normal || g.drawRange.start || g.drawRange.count !== Infinity) return null;
  if ([m.map, m.emissiveMap].some(t => t && (t.channel > 1 || !a[t.channel ? 'uv1' : 'uv']))) return null;
  const cs = m.vertexColors ? (a.color ? a.color.itemSize : -1) : 0;
  if (cs < 0) return null;
  // Black emission is no light: such a part fits any glow. A lit part without shadows may take those of the wall it sits in.
  const lit = m._em, still = lit && !m.transparent && !o.castShadow && !o.receiveShadow;
  const key = [cs > 3, c3(m.color), m.side, m.shadowSide, m.transparent, m.opacity, m.depthWrite, m.depthTest, m.alphaTest, m.alphaToCoverage,
    m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits, m.flatShading, m.fog, lit || black(m) ? 'G' : m.emissiveIntensity, m._oTr, m._oOp, m.envMapIntensity,
    m.toneMapped, m.dithering, m.blending, m.premultipliedAlpha, m.forceSinglePass, m.wireframe, m.visible, m.colorWrite, m.userData?.roadSurface,
    o.renderOrder, o.frustumCulled, o.layers.mask, o.visible].join('|');
  return { o, key, tex: m.map || m.emissiveMap ? tk(m.map) + '|' + tk(m.emissiveMap) : '', shade: still ? '' : o.castShadow + '|' + o.receiveShadow, near: fine(o) ? u.detailWithin + '|' + u.everyDevice : '' };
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
const SKIP = /\bdiffuseColor\s*\*=\s*sampledDiffuseColor\s*;/, SKIP_LIT = /\btotalEmissiveRadiance\s*\*=\s*emissiveColor\.rgb\s*;/;
export const mergeReady = () => RX.map.test(C.uv_vertex) && RX.emap.test(C.uv_vertex) && RX.r.test(C.roughnessmap_fragment) && RX.m.test(C.metalnessmap_fragment) && SKIP.test(C.map_fragment) && SKIP_LIT.test(C.emissivemap_fragment);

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
      .replace('#include <map_fragment>', C.map_fragment.replace(SKIP, 'diffuseColor *= mix(sampledDiffuseColor, vec4(1.), lmP[li].w);'))
      .replace('#include <emissivemap_fragment>', C.emissivemap_fragment.replace(SKIP_LIT, 'totalEmissiveRadiance *= mix(emissiveColor.rgb, vec3(1.), lmP[li].w);'))
      .replace(END, END + '\nif (lmP[li].z > .5)' + SOFT);
  };
}

// The loops over vertices and corners hand the frame back every PART + 1 of them: a palace hall of 160,000 vertices took 134 ms in one
// piece on arrival, and 134 models are joined on the way into Jongno. The numbers written are the same either way.
const PART = 4095;
// Corners of one hand over as three reads them, before they are turned: doubles, so nothing is rounded twice.
const PIECE = new Float64Array((PART + 1) * 3);

// One attribute of all parts. Bytes and shorts of the file stay what they are when every part has the same kind, else floats.
// turn: normals of a part that is turned or scaled unevenly.
function* join(parts, arrays, name, size, nv, none, turn) {
  const all = parts.map(o => name === 'color' && !o.material.vertexColors ? null : o.geometry.attributes[name]), T = all.map(a => (a?.isInterleavedBufferAttribute ? a.data : a)?.array.constructor), one = all.find(Boolean);
  const raw = one.normalized && all.every((a, k) => !a || T[k] === one.array.constructor && a.normalized) && !turn;
  const Kind = raw ? one.array.constructor : Float32Array, full = raw ? 2 ** (8 * Kind.BYTES_PER_ELEMENT - (Kind.name[0] === 'I' ? 1 : 0)) - 1 : 1;
  // Byte vectors of three take four bytes on the card anyway.
  const n = raw && Kind.BYTES_PER_ELEMENT === 1 ? 4 : size, out = new Kind(nv * n);
  arrays?.push(out);
  let j = 0;
  for (const [k, o] of parts.entries()) {
    const a = all[k], end = o.geometry.attributes.position.count, r = a && raw ? rowOf(a) : null, own = a ? Math.min(n, a.itemSize) : 0;
    for (let i = 0; i < end;) {
      // As far as the next hand over of the frame.
      const to = Math.min(end, i + PART + 1 - (j & PART)), at = j * n, stop = (j += to - i) * n;
      if (!a) out.fill(none * full, at, stop);
      else if (r) {
        for (let q = at, p = r.from + i * r.step; q < stop; q += n, p += r.step) {
          for (let c = 0; c < own; c++) out[q + c] = r.row[p + c];
          for (let c = own; c < n; c++) out[q + c] = none * full;
        }
      } else copyRow(a, i, to, n, out, at, none);
      if (turn) {
        const e = turn[k].elements;
        copyRow(a, i, to, 3, PIECE);
        for (let q = at, p = 0; q < stop; q += 3, p += 3) {
          const x = PIECE[p], y = PIECE[p + 1], z = PIECE[p + 2];
          out[q] = e[0] * x + e[3] * y + e[6] * z; out[q + 1] = e[1] * x + e[4] * y + e[7] * z; out[q + 2] = e[2] * x + e[5] * y + e[8] * z;
        }
      }
      i = to;
      if (!(j & PART)) yield;
    }
  }
  return new THREE.BufferAttribute(out, n, raw);
}

function* build(parts, arrays) {
  const m0 = (parts.find(o => o.material._em) || parts[0]).material, some = f => parts.some(o => f(o.geometry.attributes, o.material));
  const pic = (parts.find(o => o.material.map || o.material.emissiveMap) || parts[0]).material, wall = parts.find(o => o.castShadow || o.receiveShadow) || parts[0];
  const used = c => some((_, m) => [m.map, m.emissiveMap].some(t => t && (t.channel || 0) === c)), colours = some((_, m) => m.vertexColors);
  let nv = 0, ni = 0;
  for (const o of parts) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), L = new Uint8Array(nv), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  arrays?.push(P, L, I);
  const v = new THREE.Vector3(), U = { lmT: { value: new Float32Array(N * 9) }, lmTe: { value: new Float32Array(N * 9) }, lmP: { value: new Float32Array(N * 4) }, lmE: { value: new Float32Array(N * 3) } };
  // The far set of triangles comes first, the fine ones of all parts after it.
  const size = o => o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count, base = o => fine(o) ? o.userData.standardCount : size(o);
  let first = 0, last = parts.reduce((n, o) => n + base(o), 0); const standard = last;
  let o0 = 0;
  for (const [k, o] of parts.entries()) {
    const g = o.geometry, p = g.attributes.position, m = o.material, ix = g.index, cnt = size(o), far = base(o);
    o.updateMatrix();
    const e = o.matrix.elements, n = p.count, order = orderOf(ix);
    L.fill(k, o0, o0 + n);
    for (let i = 0; i < n;) {
      const to = Math.min(n, i + PART + 1);
      copyRow(p, i, to, 3, PIECE);
      for (let q = (o0 + i) * 3, c = 0, stop = (o0 + to) * 3; q < stop; q += 3, c += 3) {
        const x = PIECE[c], y = PIECE[c + 1], z = PIECE[c + 2], w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
        P[q] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w; P[q + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w; P[q + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w;
      }
      if ((i = to) < n) yield;
    }
    const flip = o.matrix.determinant() < 0;
    for (let i = 0, c = 0; i < cnt; i += 3) {
      if ((++c & PART) === 0) yield;
      const a = order ? order[i] : ix ? ix.getX(i) : i, b = order ? order[i + 1] : ix ? ix.getX(i + 1) : i + 1, d = order ? order[i + 2] : ix ? ix.getX(i + 2) : i + 2, to = i < far ? first : last;
      I[to] = o0 + a; I[to + 1] = o0 + (flip ? d : b); I[to + 2] = o0 + (flip ? b : d);
      if (i < far) first += 3; else last += 3;
    }
    for (const [t, arr] of [[m.map, U.lmT.value], [m.emissiveMap, U.lmTe.value]]) { if (t) t.updateMatrix(); (t ? t.matrix : new THREE.Matrix3()).toArray(arr, k * 9); }
    U.lmP.value.set([m.roughness, m.metalness, m.onBeforeCompile === facade ? 1 : 0, (pic.map || pic.emissiveMap) && !(m.map || m.emissiveMap) ? 1 : 0], k * 4);
    m.emissive.toArray(U.lmE.value, k * 3);
    // 밤 발광 세기(_em)가 부품마다 다르면 색에 비율로 넣는다 (syncGlb가 합친 재질에 m0._em * k를 준다)
    if (m._em) for (let c = 0; c < 3; c++) U.lmE.value[k * 3 + c] *= m._em / m0._em;
    o0 += p.count;
  }
  const g = new THREE.BufferGeometry();
  // Finely modelled towers keep short positions like their files: one even grid for all parts, at most 2 mm off for a tower of 250 m.
  let grid = 0, mid = null;
  if (standard < ni) {
    const b = yield* boundsOf(P, nv, 3); grid = Math.max(...b.max.map((x, c) => x - b.min[c])) / 65534; mid = new THREE.Vector3(...b.center);
    const S = new Int16Array(nv * 4), [mx, my, mz] = b.center;
    arrays?.push(S);
    yield;
    for (let i = 0; i < nv; i++) { S[i * 4] = Math.round((P[i * 3] - mx) / grid); S[i * 4 + 1] = Math.round((P[i * 3 + 1] - my) / grid); S[i * 4 + 2] = Math.round((P[i * 3 + 2] - mz) / grid); if ((i & PART) === PART) yield; }
    // The short grid owns the positions now. Release the private float copy before joining the other attributes.
    spent(P);
    g.setAttribute('position', new THREE.BufferAttribute(S, 4));
  } else g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  // A part that is only moved or scaled evenly keeps the normals of its file.
  const turned = parts.some(({ matrix: { elements: e } }) => [1, 2, 4, 6, 8, 9].some(i => Math.abs(e[i]) > 1e-6 * Math.abs(e[0])) || e[0] <= 0 || Math.abs(e[5] / e[0] - 1) + Math.abs(e[10] / e[0] - 1) > 1e-5);
  g.setAttribute('normal', yield* join(parts, arrays, 'normal', 3, nv, 0, turned && parts.map(o => new THREE.Matrix3().getNormalMatrix(o.matrix))));
  if (used(0)) g.setAttribute('uv', yield* join(parts, arrays, 'uv', 2, nv, 0));
  if (used(1)) g.setAttribute('uv1', yield* join(parts, arrays, 'uv1', 2, nv, 0));
  if (colours) g.setAttribute('color', yield* join(parts, arrays, 'color', some((a, m) => m.vertexColors && a.color.itemSize > 3) ? 4 : 3, nv, 1));
  g.setAttribute('lmI', new THREE.BufferAttribute(L, 1));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  yield;
  const p = g.attributes.position, round = yield* boundsOf(p.array, nv, p.itemSize);
  g.boundingBox = new THREE.Box3(new THREE.Vector3(...round.min), new THREE.Vector3(...round.max));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...round.center), round.radius);
  giveUp(g);
  const mat = m0.clone(), kind = pic.map || pic.emissiveMap ? 'lm-merged-pictures' : 'lm-merged';
  Object.assign(mat, { name: 'lm-merged', map: pic.map, emissiveMap: pic.emissiveMap, vertexColors: colours, emissive: new THREE.Color(1, 1, 1), _em: m0._em, _oTr: m0._oTr, _oOp: m0._oOp });
  mat.onBeforeCompile = patch(U);
  mat.customProgramCacheKey = () => kind;
  const o = wall, mesh = new THREE.Mesh(g, mat);
  Object.assign(mesh, { name: o.name, castShadow: o.castShadow, receiveShadow: o.receiveShadow, renderOrder: o.renderOrder, frustumCulled: o.frustumCulled });
  if (grid) { mesh.position.copy(mid); mesh.scale.setScalar(grid); mesh.updateMatrix(); }
  mesh.layers.mask = o.layers.mask;
  mesh.userData.lmParts = parts.map(p => p.name);
  if (standard < ni) { const { detailWithin, everyDevice } = parts.find(fine).userData; Object.assign(mesh.userData, { standardCount: standard, detailWithin, everyDevice }); }
  return mesh;
}

// group: the landmark's near group with the GLB meshes as direct children.
// mats: the Set of materials the landmark manager drives (night glow, cutaway). Returns draws saved.
export const mergeLandmarkGlb = (group, mats) => runAll(mergeSteps(group, mats));
// Until publication we can return every new column, even if a merge
// stopped inside an attribute. The source parts belong to the loader.
// A browser without transfer has no reason to keep this list.
export function pendingMerge(current) {
  const arrays = ArrayBuffer.prototype.transfer ? [] : null;
  return { current, arrays, discard() { if (arrays) for (const a of arrays) spent(a); } };
}

// The same a piece at a time after frames (src/frame-work.js), for a group nobody draws yet. In order, one model after the other.
export function mergeLandmarkGlbSoft(group, mats, visit) {
  const steps = mergeSteps(group, mats, visit?.arrays);
  return work.run(visit ? { next: () => visit.current() ? steps.next() : steps.return() } : steps);
}
export function* mergeSteps(group, mats, arrays) {
  if (!mergeReady()) return 0;
  const sets = [];
  // Parts that decide something (a picture, shadows, a distance) come first, the others go where they fit.
  const rank = q => (q.tex ? 0 : 4) + (q.shade ? 0 : 2) + (q.near ? 0 : 1), fits = (a, b) => !a || !b || a === b;
  for (const q of group.children.map(keyOf).filter(Boolean).sort((a, b) => rank(a) - rank(b))) {
    const s = sets.find(s => s.key === q.key && s.parts.length < N && fits(s.tex, q.tex) && fits(s.shade, q.shade) && fits(s.near, q.near));
    if (s) { s.parts.push(q.o); s.tex ||= q.tex; s.shade ||= q.shade; s.near ||= q.near; } else sets.push({ ...q, parts: [q.o] });
  }
  let saved = 0;
  try {
    for (const { parts } of sets) {
      if (parts.length < 2) continue;
      parts.sort((a, b) => group.children.indexOf(a) - group.children.indexOf(b)); // other modules know parts by number
      const mesh = yield* build(parts, arrays);
      group.add(mesh);
      mats.add(mesh.material);
      for (const o of parts) { o.removeFromParent(); o.geometry.dispose(); }
      saved += parts.length - 1;
    }
  } finally {
    // Some earlier pairs can be complete when a visit ends during the next.
    if (saved) {
      const used = new Set();
      group.traverse(o => { if (o.material) for (const m of [].concat(o.material)) used.add(m); });
      for (const m of [...mats]) if (!used.has(m)) { mats.delete(m); m.dispose(); }
    }
  }
  return saved;
}
