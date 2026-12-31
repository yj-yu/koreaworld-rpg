// Draws any number of people with a handful of draw calls: one shared vertex store per material, one texture with everybody's
// joints and one with everybody's settings. The shaders are the ones of materials.js: per person uniforms are turned into
// lookups when the program is built, so a change of the look there reaches every level here.
import { BALLS, REACH, SHADE, groundAlpha } from './ground.js';
import { createMaterials, lamps } from './materials.js';
import { BRIGHT, SLOTS } from './parts-layout.js';
import { PATTERN_ANY, propMaterial } from './props.js';

const FLOAT = 1015, UINT = 1014, RED_INTEGER = 1029;
const LITE = '.28'; // hair without its soft edges would look too bright: less of the strand's own shine
const RIGS = 8;
const DYE_MOST = 2; // the square root of the strongest change of a colour: four times as light
// three factors on a cloth's linear colour in one number; 0 leaves the cloth as it is
export const packDye = c => { let n = 0; for (let i = 2; i >= 0; i--) n = n * 256 + Math.max(1, Math.min(255, Math.round(Math.sqrt(Math.max(0, c[i])) / DYE_MOST * 255))); return n; };
export const LIVE_BONES = 66 + 27 + 1; // a person's own joints, then the shared ones of the far shape, then how the hair swings

const FORMAT = {
  near: { position: [Float32Array, 3], normal: [Int8Array, 4, 1], uv: [Uint16Array, 2, 1], color: [Uint8Array, 4, 1], skinIndex: [Uint8Array, 4], skinWeight: [Uint8Array, 4, 1], tag: [Uint16Array, 2] },
  far: { position: [Float32Array, 3], normal: [Int8Array, 4, 1], color: [Uint8Array, 4, 1], skinIndex: [Uint8Array, 4] },
};
const RENAME = { skinIndex: 'joints', skinWeight: 'weights' };

export function dataTexture(THREE, array, w, h, { type = FLOAT, format = THREE.RGBAFormat, internal } = {}) {
  const t = new THREE.DataTexture(array, w, h, format, type); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; if (internal) t.internalFormat = internal; t.needsUpdate = true; return t;
}

// Many people of one shape follow each other in the texture of places: one entry of a multi-draw then draws them all. three only
// knows the plain multi-draw, so the call is swapped for its instanced twin when one of our own lists comes by.
const TIMES = new WeakMap();
export function instancedDraws(renderer) {
  if (renderer.isWebGPURenderer) return false; const x = renderer.getContext?.()?.getExtension('WEBGL_multi_draw'); if (!x?.multiDrawElementsInstancedWEBGL) return false; if (x.koopTimes) return true; const plain = x.multiDrawElementsWEBGL;
  x.multiDrawElementsWEBGL = function (mode, counts, at, type, starts, from, n) { const t = TIMES.get(counts); if (t?.on) x.multiDrawElementsInstancedWEBGL(mode, counts, at, type, starts, from, t.times, 0, n); else plain.call(x, mode, counts, at, type, starts, from, n); };
  return x.koopTimes = true;
}

// A buffer that lives on the graphics chip alone. three takes it as it is; pieces are written straight into it.
// They go through COPY_WRITE_BUFFER, a binding that belongs to no vertex array. Only the first binding of an index buffer has to be
// its own kind, or the browser refuses it as an index for ever; that one is made with no vertex array in the way.
const TYPES = { Float32Array: 0x1406, Int8Array: 0x1400, Uint8Array: 0x1401, Int16Array: 0x1402, Uint16Array: 0x1403, Uint32Array: 0x1405 }, READ = 0x8F36, WRITE = 0x8F37, OFTEN = 0x88E8, INDEX = 0x8893, ARRAYS = 0x85B5;
export function chipBuffer(gl, T, count, itemSize, normalized, index = false) {
  const a = { isGLBufferAttribute: true, name: '', buffer: null, type: TYPES[T.name], elementSize: T.BYTES_PER_ELEMENT, itemSize, count, normalized, version: 0, gpuType: FLOAT,
    make() { a.buffer = gl.createBuffer(); if (index) { const was = gl.getParameter(ARRAYS); gl.bindVertexArray(null); gl.bindBuffer(INDEX, a.buffer); gl.bindBuffer(INDEX, null); gl.bindVertexArray(was); } gl.bindBuffer(WRITE, a.buffer); gl.bufferData(WRITE, count * itemSize * a.elementSize, OFTEN); gl.bindBuffer(WRITE, null); a.version++; },
    write(from, at) { if (from.constructor !== T) from = new T(from); gl.bindBuffer(WRITE, a.buffer); gl.bufferSubData(WRITE, at * a.elementSize, from); gl.bindBuffer(WRITE, null); },
    // everything a smaller one holds, copied on the chip
    take(from) { gl.bindBuffer(READ, from.buffer); gl.bindBuffer(WRITE, a.buffer); gl.copyBufferSubData(READ, WRITE, 0, 0, from.count * itemSize * a.elementSize); gl.bindBuffer(READ, null); gl.bindBuffer(WRITE, null); },
    free() { gl.deleteBuffer(a.buffer); } };
  a.make(); return a;
}
// The same on the WebGPU renderer, which makes and fills the buffer itself (src/webgpu/people/buffers.js). It never asks for a refill:
// when its device is lost, the page goes back to the normal game.
function rendererBuffer(THREE, renderer, T, count, itemSize, normalized, index = false) {
  const a = new THREE.BufferAttribute(new T(0), itemSize, normalized); a.count = count; return Object.assign(a, renderer.ownBuffer(a, index));
}

// One vertex and index store with a free list. It is a plain mesh that tells the renderer it is a batched one.
// make(kind of array, how many, numbers in each, normalized, index): gives buffers that live on the graphics chip only, which saves a
// second copy of the same size in script memory. After a lost context such a store is empty (empty()), and whoever put something in
// has to bring it again. Without make three keeps the copy. Buffers of the chip start small and grow up to the full size when somebody
// needs the room (grow()), because the full size is what the worst crowd needs. warm: draw nothing once, see show().
let warming = null, warmAt = 0;
const FIRST = 1 / 8, MORE = 1 / 8; // of the full size: how a store starts, and the least it grows by
export class Store {
  constructor(THREE, format, vertices, indices, draws, material, { geometry, make, warm = false } = {}) {
    const g = this.geometry = geometry || new THREE.BufferGeometry(); this.chip = make && !geometry ? [] : null; this.size = { v: vertices, i: indices }; this.room = this.chip ? { v: Math.ceil(vertices * FIRST), i: Math.ceil(indices * FIRST) } : { ...this.size }; this.free = { v: [[0, this.room.v]], i: [[0, this.room.i]] };
    if (this.chip) { const own = this.own = (T, n, count, norm, index) => { const a = make(T, count, n, !!norm, index); this.chip.push(a); return a; }; for (const [k, [T, n, norm]] of Object.entries(format)) g.setAttribute(k, own(T, n, this.room.v, norm)); g.setIndex(own(Uint32Array, 1, this.room.i, false, true)); g.boundingSphere = new THREE.Sphere(); }
    else if (!geometry) { for (const [k, [T, n, norm]] of Object.entries(format)) { const a = new THREE.BufferAttribute(new T(vertices * n), n, !!norm); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.setIndex(new THREE.BufferAttribute(new Uint32Array(indices), 1)); }
    const m = this.mesh = new THREE.Mesh(g, material), side = Math.ceil(Math.sqrt(draws));
    Object.assign(m, { isBatchedMesh: true, frustumCulled: false, receiveShadow: true, raycast() {}, _multiDrawCounts: new Int32Array(draws), _multiDrawStarts: new Int32Array(draws), _multiDrawCount: 0, _colorsTexture: null,
      _matricesTexture: dataTexture(THREE, new Float32Array(16), 1, 1), _indirectTexture: dataTexture(THREE, new Uint32Array(side * side), side, side, { type: UINT, format: RED_INTEGER }) });
    this.freed = 0; this.draws = draws; this.fresh = warm; if (warm) m.onAfterRender = () => { if (!m._multiDrawCount) return; this.fresh = false; m.onAfterRender = () => {}; }; this.names = Object.keys(format); this.format = format;
  }
  // onAfterRender comes after an empty list too, which made no shader: only a list that was drawn ends `fresh`.
  // One store warms at a time: all eight made their shaders in the same frame when the crowd came in (160 ms on a phone without
  // background compiling). The next takes its turn once the last has drawn, or after half a second if it never did.
  turn() { const t = performance.now(); if (warming && warming !== this && warming.fresh && t - warmAt < 500) return false; if (warming !== this) { warming = this; warmAt = t; } return true; }
  static grab(list, n) { for (let k = 0; k < list.length; k++) { const f = list[k]; if (f[1] < n) continue; const at = f[0]; f[0] += n; f[1] -= n; if (!f[1]) list.splice(k, 1); return at; } return -1; }
  static give(list, at, n) { let k = 0; while (k < list.length && list[k][0] < at) k++; list.splice(k, 0, [at, n]); if (list[k + 1] && at + n === list[k + 1][0]) { list[k][1] += list[k + 1][1]; list.splice(k + 1, 1); } if (k && list[k - 1][0] + list[k - 1][1] === at) { list[k - 1][1] += list[k][1]; list.splice(k, 1); } }
  // Larger buffers, one after the other, so that at most one of them is there twice. A new attribute each time: that is how three
  // notices. Nothing moves, so ranges stay good. k: 'v' or 'i'
  grow(k, need) {
    const had = this.room[k], last = this.free[k].at(-1), tail = last && last[0] + last[1] === had ? last[1] : 0, room = Math.min(this.size[k], had + Math.max(need - tail, Math.ceil(this.size[k] * MORE), had >> 2)); if (!this.chip || had - tail + need > this.size[k]) return false;
    const g = this.geometry, larger = (old, T, n, norm, index) => { this.chip.splice(this.chip.indexOf(old), 1); const a = this.own(T, n, room, norm, index); a.take(old); old.free(); return a; };
    if (k === 'i') g.setIndex(larger(g.index, Uint32Array, 1, false, true)); else for (const [name, [T, n, norm]] of Object.entries(this.format)) g.setAttribute(name, larger(g.attributes[name], T, n, norm));
    this.room[k] = room; Store.give(this.free[k], had, room - had); return true;
  }
  grab(k, n, grow) { const at = Store.grab(this.free[k], n); return at < 0 && grow && this.grow(k, n) ? Store.grab(this.free[k], n) : at; }
  // null when the store is full: that person then keeps the lighter shape. grow: false leaves the buffers as large as they are
  put(a, grow = true) {
    const nv = a.position.length / 3, ni = a.index.length, v = this.grab('v', nv, grow); if (v < 0) return null; const i = this.grab('i', ni, grow); if (i < 0) { Store.give(this.free.v, v, nv); return null; }
    for (const k of this.names) { const t = this.geometry.attributes[k], from = a[RENAME[k] || k], w = t.itemSize; if (this.chip) { t.write(from, v * w); continue; } t.array.set(from, v * w); t.addUpdateRange(v * w, nv * w); t.needsUpdate = true; }
    const x = this.geometry.index, to = this.chip ? new Uint32Array(ni) : x.array, o = this.chip ? 0 : i; for (let k = 0; k < ni; k++) to[o + k] = a.index[k] + v; if (this.chip) x.write(to, i); else { x.addUpdateRange(i, ni); x.needsUpdate = true; }
    return a.solid < ni ? { v, nv, i, ni, solid: a.solid, soft: { i: i + a.solid, ni: ni - a.solid } } : { v, nv, i, ni }; // hair up close: solid strips first, then what the blended pass draws
  }
  drop(r) { this.freed++; Store.give(this.free.v, r.v, r.nv); Store.give(this.free.i, r.i, r.ni); }
  // new buffers after a lost context; every range handed out before is void
  empty() { if (!this.chip) return false; this.chip.forEach(a => a.make()); this.free = { v: [[0, this.room.v]], i: [[0, this.room.i]] }; this.freed++; return true; }
  // list: [range, number, range, number, ...]; the number reaches the shader as `who`
  // many: [range, first number, how many, ...], people of one shape with numbers in a row
  show(list, n = list.length, many = null) {
    const m = this.mesh, ids = m._indirectTexture, d = ids.image.data; let c = 0, moved = false; const put = (r, who) => { m._multiDrawStarts[c] = r.i * 4; m._multiDrawCounts[c] = r.solid || r.ni; if (d[c] !== who) { d[c] = who; moved = true; } };
    for (let k = 0; k < n && c < this.draws; k += 2, c++) put(list[k], list[k + 1]);
    const T = this.times; if (T) { T.on = !!many?.length; if (T.on) T.times.fill(1, 0, c); }
    if (many) for (let k = 0; k < many.length; k += 3) { if (T) { if (c >= this.draws) break; put(many[k], many[k + 1]); T.times[c++] = many[k + 2]; } else for (let i = 0; i < many[k + 2] && c < this.draws; i++, c++) put(many[k], many[k + 1] + i); }
    if (!c && this.fresh && this.turn()) { m._multiDrawStarts[0] = m._multiDrawCounts[0] = 0; c = 1; } // one draw of nothing: shader and pictures are made ready while nobody is close, not when somebody comes
    m._multiDrawCount = c; if (moved) ids.needsUpdate = true;
  }
  // allows `many` to be drawn in one go
  repeat() { TIMES.set(this.mesh._multiDrawCounts, this.times = { on: false, times: new Int32Array(this.draws).fill(1) }); }
  dispose() { this.geometry.dispose(); this.chip?.forEach(a => a.free()); /* three only knows those it has drawn */ this.mesh._matricesTexture.dispose(); this.mesh._indirectTexture.dispose(); }
}

// ---- shaders
// Weights are bytes and need not add up to exactly one: without the division a person far from the group's origin is torn apart.
const SKINNED = '{ vec4 skinned = skinMatrix * vec4(transformed, 1.); transformed = skinned.xyz / skinned.w; }';
const JOINTS = `uniform highp sampler2D uJoints; mat4 jointAt(sampler2D t, int x, int y) { x *= 3; return transpose(mat4(texelFetch(t, ivec2(x, y), 0), texelFetch(t, ivec2(x + 1, y), 0), texelFetch(t, ivec2(x + 2, y), 0), vec4(0., 0., 0., 1.))); }\n`;
const MAP_KEYS = ['map', 'normalMap', 'uOld', 'uDet'];
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error(`people batch: "${a.slice(0, 40)}" is not in the shader`); return s.replace(a, b); };
const main = (s, code) => { const m = /void\s+main\s*\(\s*(void)?\s*\)\s*\{/.exec(s); return s.slice(0, m.index + m[0].length) + '\n' + code + s.slice(m.index + m[0].length); };

// where each setting sits in its row: { name: { at, size } }
export function layoutOf(uniforms, extra = []) {
  const o = {}; let at = 0; const put = (n, size) => { o[n] = { at, size }; at += size; };
  for (const k of Object.keys(uniforms).sort()) { const x = uniforms[k].value; if (typeof x === 'number') put(k, 1); else if (x?.isVector2) put(k, 2); else if (x?.isVector3) put(k, 3); else if (x?.isVector4 || Array.isArray(x)) put(k, 4); }
  for (const k of extra) put(k, 1); if (at > 32) throw new Error('people batch: a material has too many settings'); return o;
}
const TYPE = { 1: 'float', 2: 'vec2', 3: 'vec3', 4: 'vec4' };
// Takes `uniform` declarations of per person settings out of a shader and reads them from the settings texture instead.
function lookup(code, own, face, row, slot) {
  const used = [];
  code = code.replace(/uniform\s+((?:highp|mediump|lowp)\s+)?(float|vec[234])\s+([^;{}()]+);/g, (all, p, type, names) => {
    const mine = [], rest = []; for (const n of names.split(',').map(x => x.trim())) (own[n] || face?.[n] ? mine : rest).push(n);
    if (!mine.length) return all; used.push(...mine); return `${rest.length ? `uniform ${p || ''}${type} ${rest.join(', ')};` : ''} ${type} ${mine.join(', ')};`;
  });
  const texels = new Set(), get = (n, l, pre) => { const c = []; for (let i = 0; i < l.size; i++) { const a = l.at + i; texels.add(pre + (a >> 2)); c.push(`${pre}${a >> 2}.${'xyzw'[a & 3]}`); } return `${n} = ${TYPE[l.size]}(${c.join(', ')});`; };
  const sets = [...new Set(used)].map(n => (own[n] ? get(n, own[n], 'own') : get(n, face[n], 'face')));
  const layers = Object.keys(own).filter(n => n.startsWith('at_')).map(n => get(n, own[n], 'own'));
  const load = keep => { const all = keep ? [...sets, ...layers] : sets; return `{ ${[...texels].map(t => `vec4 ${t} = texelFetch(uSettings, ivec2(${t.startsWith('face') ? 0 : `${slot} * 8`} + ${t.replace(/\D/g, '')}, ${row}), 0);`).join(' ')} ${all.join(' ')} }\n`; };
  return { code, load, layers };
}

// Whose shadow falls into one shadow map. Several maps of very different width are drawn in a frame (22 m around the viewer up to
// 520 m), and everybody drawn into each of them costs far more than the people in the picture. In the widest one a person
// is two texels across, and the narrower ones cover them anyway: nobody goes in there.
const SPARE = 2.3, WIDEST = 600; // metres: a tall person with an umbrella; the width of a map that is too coarse for people
const some = [], runs = [];
export function inShadow(lists, place, light, at) {
  if (!light?.isOrthographicCamera) return [lists.shadow, lists.shadowMany]; some.length = runs.length = 0;
  const x0 = Math.min(light.left, light.right), x1 = Math.max(light.left, light.right), y0 = Math.min(light.bottom, light.top), y1 = Math.max(light.bottom, light.top); if (x1 - x0 > WIDEST) return [some, runs];
  const e = light.matrixWorldInverse.elements, zoom = 1 / (light.zoom || 1), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = (x1 - x0) / 2 * zoom + SPARE, h = (y1 - y0) / 2 * zoom + SPARE;
  const ox = e[0] * at[12] + e[4] * at[13] + e[8] * at[14] + e[12] - cx, oy = e[1] * at[12] + e[5] * at[13] + e[9] * at[14] + e[13] - cy;
  const inside = seat => { const k = seat * 16 + 4, x = place[k], y = place[k + 1], z = place[k + 2]; return Math.abs(e[0] * x + e[4] * y + e[8] * z + ox) < w && Math.abs(e[1] * x + e[5] * y + e[9] * z + oy) < h; };
  const { shadow, shadowMany } = lists; for (let i = 0; i < shadow.length; i += 2) if (inside(shadow[i + 1])) some.push(shadow[i], shadow[i + 1]);
  for (let i = 0; i < shadowMany.length; i += 3) { const first = shadowMany[i + 1], end = first + shadowMany[i + 2]; for (let from = first, k = first; k <= end; k++) if (k === end || !inside(k)) { if (k > from) runs.push(shadowMany[i], from, k - from); from = k + 1; } }
  return [some, runs];
}

// One RGBA row per live person. Pending writes survive skipped renders
// and repeated material edits until Three confirms an upload. Prefer one
// full transfer over many texSubImage2D calls in a dense crowd.
export function rowUploads(texture) {
  const width = texture.image.width * 4, limit = Math.min(6, texture.image.height >> 1);
  let full = true; // dataTexture already requested the first complete upload
  texture.onUpdate = () => { full = false; };
  function reset() {
    full = true;
    texture.clearUpdateRanges();
    texture.needsUpdate = true;
  }
  function mark(row) {
    if (full) return;
    const start = row * width, pending = texture.updateRanges;
    for (const r of pending) if (r.start === start) return;
    if (pending.length >= limit) return reset();
    texture.addUpdateRange(start, width);
    texture.needsUpdate = true;
  }
  return { mark, reset };
}

export function createBatches({ THREE, renderer, live = 32, people = 256, sizes, art, lost = () => {} }) {
  const gl = renderer.isWebGPURenderer ? null : renderer.getContext?.() || null;
  const make = gl ? (...a) => chipBuffer(gl, ...a) : renderer.ownBuffer && renderer.initialized ? (...a) => rendererBuffer(THREE, renderer, ...a) : null, kept = { make, warm: !!gl };
  const times = instancedDraws(renderer), who = `int(getIndirectIndex(gl_DrawID))${times ? ' + gl_InstanceID' : ''}`; // the WebGPU renderer has no such number: there everybody is an entry of the list
  const joints = dataTexture(THREE, new Float32Array(LIVE_BONES * 3 * live * 4), LIVE_BONES * 3, live), settings = dataTexture(THREE, new Float32Array(SLOTS * 8 * live * 4), SLOTS * 8, live);
  const poses = gl && rowUploads(joints), looks = gl && rowUploads(settings);
  const place = dataTexture(THREE, new Float32Array(4 * people * 4), 4, people), mats = createMaterials(THREE, renderer), clock = mats.clock, group = new THREE.Group(); group.name = 'people';
  const blank = dataTexture(THREE, new Uint8Array(4).fill(255), 1, 1, { type: 1009 }), look = { uMoves: { value: null } }, stores = {}, layouts = {};
  const face0 = { uMood: { value: [0, 0, 0, 0] }, uMood2: { value: [0, 0, 0, 0] }, uLife: { value: [0, 0, 0, 0] }, uFit: { value: 1 } }; layouts.face = layoutOf(face0);
  const faceWithMoves = { ...face0, uMoves: look.uMoves };

  function near(kind, material, arrays, extra = []) {
    const own = layouts[kind] = layoutOf(material.userData.u, [...new Set([...extra, ...Object.values(arrays).flatMap(a => a.map(x => x.at))])]), build = material.onBeforeCompile, face = layouts.face;
    material.customProgramCacheKey = () => 'people-batch-' + material.name;
    material.onBeforeCompile = (sh, r) => {
      build(sh, r); Object.assign(sh.uniforms, look, { uSettings: { value: settings }, uJoints: { value: joints } });
      let v = lookup(sh.vertexShader, own, face, 'who', 'int(tag.x)'), f = lookup(sh.fragmentShader, own, face, 'vWho.x', 'vWho.y'), vs = v.code, fs = f.code;
      vs = vs.replace('attribute float point;', '#define point tag.y\n');
      vs = swap(vs, '#include <skinning_pars_vertex>', `#define USE_SKINNING\nattribute vec4 skinIndex, skinWeight; attribute vec2 tag;\n${JOINTS}`);
      if (material.vertexColors) vs = swap(vs, '#include <color_vertex>', `vColor = color; vColor.rgb *= ${BRIGHT};`);
      vs = swap(vs, '#include <batching_vertex>', 'const mat4 batchingMatrix = mat4(1.);'); vs = vs.replace('uniform vec4 uSwing;', `\n#define uSwing texelFetch(uJoints, ivec2(${(LIVE_BONES - 1) * 3}, who), 0)\n`);
      vs = swap(vs, '#include <skinbase_vertex>', 'mat4 skinMatrix = skinWeight.x * jointAt(uJoints, int(skinIndex.x), who) + skinWeight.y * jointAt(uJoints, int(skinIndex.y), who) + skinWeight.z * jointAt(uJoints, int(skinIndex.z), who) + skinWeight.w * jointAt(uJoints, int(skinIndex.w), who);');
      vs = swap(vs, '#include <skinnormal_vertex>', 'objectNormal = mat3(skinMatrix) * objectNormal;'); vs = swap(vs, '#include <skinning_vertex>', SKINNED);
      // expression() and friends use the attribute before three declares it
      vs = 'attribute vec2 tag; int who; flat varying ivec2 vWho; uniform highp sampler2D uSettings;\n' + vs.replace('attribute vec2 tag;', '');
      vs = main(vs, `who = int(getIndirectIndex(gl_DrawID)); vWho = ivec2(who, int(tag.x)); ${v.load(false)}`);
      if (/^(hair|soft)$/.test(kind)) { vs = 'flat varying float vLite;\n' + main(vs, `vLite = tag.y > .5 ? 1. : ${LITE};\n`); fs = 'flat varying float vLite;\n' + fs.replace(/texture2D\(\s*map\s*,\s*vMapUv\s*\)/, 'texture2D(map, vMapUv) * vec4(vLite, 1., 1., 1.)'); }
      let head = `precision highp sampler2DArray; flat varying ivec2 vWho; uniform highp sampler2D uSettings;\n${Object.keys(own).filter(k => k.startsWith('at_')).map(k => `float ${k};`).join(' ')}\n`;
      for (const [key, list] of Object.entries(arrays)) {
        for (const a of list) { head += `uniform sampler2DArray ${a.name};\n`; sh.uniforms[a.name] = a.texture; }
        const read = a => `texture(${a.name}, vec3(p, ${a.at}))`; head += `vec4 of_${key}(vec2 p) { return ${list.length > 1 ? `${list[0].at} >= 0. ? ${read(list[0])} : ${read(list[1])}` : read(list[0])}; }\n`;
        if (key === 'map') fs = fs.replace('#include <map_fragment>', 'diffuseColor *= of_map(vMapUv);');
        if (key === 'normalMap') fs = swap(fs, '#include <normal_fragment_maps>', '{ vec3 mapN; mapN.xy = of_normalMap(vNormalMapUv).xy * 2. - 1.; mapN.z = sqrt(clamp(1. - dot(mapN.xy, mapN.xy), 0., 1.)); mapN.xy *= normalScale; normal = normalize(tbn * mapN); }');
        fs = fs.replace(new RegExp(`texture2D\\(\\s*${key}\\s*,`, 'g'), `of_${key}(`);
      }
      if (own.roughness) fs = fs.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness;');
      sh.vertexShader = vs; sh.fragmentShader = head + main(fs, f.load(true));
    };
    return material;
  }

  // stripes and the like (props.js): `pat` is where a point lies in them, up to 2 m either way, the alpha of its colour says sleeve
  function patterned(m) {
    const build = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => {
      build(sh, r); sh.vertexShader = 'attribute vec4 pat; varying vec4 vPat; varying float vPatOn;\n' + swap(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvPat = pat * 2.; vPatOn = color.a - .5;');
      sh.fragmentShader = 'uniform float uPattern, uCuff; varying vec4 vPat; varying float vPatOn;\n' + swap(sh.fragmentShader, '#include <normal_fragment_begin>', PATTERN_ANY);
    }; return m;
  }
  const eye = art.plain('eye', { colour: true }), line = art.plain('hairline'), strand = art.plain('strand'), marks = art.plain('marks'), close = art.plain('close'), pores = art.plain('weave-pores', { repeat: true });
  const u3 = [1, 1, 1], M = {
    skin: near('skin', mats.skin({ map: blank, old: blank, fine: pores, tile: 1, hair: u3, marks, close, face: faceWithMoves }), { map: [art.skin], uOld: [art.old] }),
    eyes: near('eyes', mats.eyes({ map: eye, face: faceWithMoves }), {}),
    teeth: near('teeth', mats.teeth({ face: faceWithMoves }), {}),
    lash: near('lash', Object.assign(mats.lash({ map: line, colour: u3, face: faceWithMoves }), { vertexColors: true }), {}), // the colour is for beards
    cloth: near('cloth', patterned(mats.cloth({ map: blank, normalMap: blank, fine: blank, tile: 1 })), { map: [art.big.c, art.small.c], normalMap: [art.big.n, art.small.n], uDet: [art.weave] }, ['roughness', 'uPattern', 'uCuff']),
    hair: near('hair', mats.hair({ map: strand, colour: u3 }), {}), soft: near('soft', mats.hair({ map: strand, colour: u3, soft: true }), {}),
  };
  { // hats, glasses, bags: no pictures and no settings, all of it in the points; the cut edge of a cloth travels in the colour's alpha.
    // At night they take the lamps and the light of the city as the clothes they lie on do: a scarf was dark blue on a lit coat.
    const m = propMaterial(THREE), build = m.onBeforeCompile; m.defines = { ...m.defines, GLOW_BODY: '' }; m.onBeforeCompile = sh => { build(sh); lamps(sh); sh.vertexShader = swap(swap(sh.vertexShader, 'attribute float edge;', ''), 'vEdge = edge;', 'vEdge = color.a * 2. - 1.;'); }; M.prop = near('prop', m, {});
  }
  const near_ = k => ({ ...FORMAT.near, ...(k === 'skin' ? { lid: [Uint8Array, 4, 1] } : k === 'hair' ? { strand: [Int8Array, 4, 1] } : k === 'cloth' ? { pat: [Int16Array, 4, 1] } : k === 'prop' ? { uv: [Float32Array, 2], color: [Uint16Array, 4, 1], finish: [Float32Array, 4] } : {}) });
  for (const k of ['skin', 'eyes', 'teeth', 'cloth', 'lash', 'hair', 'prop']) stores[k] = new Store(THREE, near_(k), sizes[k][0], sizes[k][1], live, M[k], kept);
  stores.soft = new Store(THREE, near_('hair'), 0, 0, live, M.soft, { geometry: stores.hair.geometry, warm: !!gl });

  // ---- far shape: colours in the points, joints from a baked walk or, close up, from the live row (for its shadow)
  const bake = { value: null }, farUniforms = { uPlace: { value: place }, uJoints: { value: joints }, uBake: bake };
  const FAR_HEAD = `${JOINTS} attribute vec4 skinIndex; uniform highp sampler2D uPlace, uBake;
    mat4 farJoint(float b, vec4 at) { if (at.w > .5) return jointAt(uJoints, int(b) + 66, int(at.w) - 1); float f = fract(at.x); return jointAt(uBake, int(b), int(at.x)) * (1. - f) + jointAt(uBake, int(b), int(at.y)) * f; }\n`;
  // A single row lets WebGL upload all used seats with one call. Keep the
  // original layout for WebGPU and devices with a smaller texture limit.
  const wide = renderer.isWebGLRenderer && 4 * people <= renderer.capabilities?.maxTextureSize;
  if (wide) { place.image.width = 4 * people; place.image.height = 1; }
  const seat = i => wide ? `ivec2(who * 4 + ${i}, 0)` : `ivec2(${i}, who)`;
  const readPlace = `int who = ${who}; vec4 at = texelFetch(uPlace, ${seat(0)}, 0), put = texelFetch(uPlace, ${seat(1)}, 0), way = texelFetch(uPlace, ${seat(2)}, 0);`;
  const layout = wide ? '-wide' : '';
  // way: cosine and sine of the turn, or for somebody in a leaning seat x + 4 and y of a whole rotation, with its z in put.w (lean() in levels.js)
  const FAR_BASE = `${readPlace}
    float share = skinIndex.z / 255.; mat4 skinMatrix = farJoint(skinIndex.x, at) * share; if (share < .996) skinMatrix += farJoint(skinIndex.y, at) * (1. - share); if (at.w < .5) {
      if (way.x > 2.) { vec4 lean = vec4(way.x - 4., way.y, put.w, 0.); lean.w = sqrt(max(0., 1. - dot(lean.xyz, lean.xyz))); vec3 a = lean.xyz * 2., b = a * lean.xyz; float ab = a.x * lean.y, bc = a.y * lean.z, ca = a.z * lean.x; vec3 w = a * lean.w;
        skinMatrix = mat4((1. - b.y - b.z) * way.z, (ab + w.z) * way.z, (ca - w.y) * way.z, 0., (ab - w.z) * way.z, (1. - b.x - b.z) * way.z, (bc + w.x) * way.z, 0., (ca + w.y) * way.z, (bc - w.x) * way.z, (1. - b.x - b.y) * way.z, 0., put.xyz, 1.) * skinMatrix; }
      else skinMatrix = mat4(way.x * way.z, 0., -way.y * way.z, 0., 0., way.z, 0., 0., way.y * way.z, 0., way.x * way.z, 0., put.xyz, 1.) * skinMatrix; }`;
  const farVertex = (s, normals) => { s = s.includes('#include <skinning_pars_vertex>') ? s : s.replace('#include <common>', '#include <common>\n#include <skinning_pars_vertex>'); s = s.replace('#include <skinning_pars_vertex>', FAR_HEAD).replace('#include <batching_vertex>', 'const mat4 batchingMatrix = mat4(1.);').replace('#include <skinbase_vertex>', '').replace('#include <skinning_vertex>', SKINNED); if (normals) s = s.replace('#include <skinnormal_vertex>', 'objectNormal = normalize(mat3(skinMatrix) * objectNormal);'); return main(s, FAR_BASE); };
  const farMat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .85, vertexColors: true, envMapIntensity: .6 }); farMat.name = 'far'; farMat.customProgramCacheKey = () => 'people-batch-far' + layout;
  farMat.defines = { ...farMat.defines, GLOW_BODY: '' };
  farMat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, farUniforms); sh.vertexShader = 'flat varying float vShow;\n' + swap(farVertex(sh.vertexShader, true), '#include <color_vertex>', `#include <color_vertex>
      { vec4 dye = texelFetch(uPlace, ${seat(3)}, 0); vShow = dye.w; int part = int(skinIndex.w); float c = part == 1 ? dye.x : part == 2 ? dye.y : part == 3 ? dye.z : 0.; if (c > 0.) vColor.rgb *= vec3(mod(c, 256.), mod(floor(c / 256.), 256.), floor(c / 65536.)) * ${(DYE_MOST / 255).toFixed(6)}; }`);
    sh.fragmentShader = 'flat varying float vShow;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'if (vShow < .999 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) > vShow) discard;\n#include <color_fragment>').replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.rgb * vColor.rgb;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= vColor.a; reflectedLight.indirectSpecular *= vColor.a * vColor.a;'); lamps(sh);
  };
  const dark = new THREE.MeshBasicMaterial(); dark.name = 'far-shadow'; dark.customProgramCacheKey = () => 'people-batch-shadow' + layout; dark.onBeforeCompile = sh => { Object.assign(sh.uniforms, farUniforms); sh.vertexShader = farVertex(sh.vertexShader.replace(/#if defined \( USE_ENVMAP \) \|\| defined \( USE_SKINNING \)[\s\S]*?#endif/, ''), false); };
  stores.far = new Store(THREE, FORMAT.far, sizes.far[0], sizes.far[1], people, farMat, kept); const far = stores.far.mesh; far.customDepthMaterial = dark; far.castShadow = true;
  // ---- what each person keeps off the ground under them (ground.js), from the same joints as the far shape
  const rest = { value: new Float32Array(BALLS.length * RIGS * 4) }, spots = BALLS.length;
  const groundMat = new THREE.MeshBasicMaterial({ color: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); groundMat.name = 'people-ground'; groundMat.customProgramCacheKey = () => 'people-batch-ground' + layout;
  groundMat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, farUniforms, { uRest: rest });
    let vs = swap(sh.vertexShader, '#include <common>', `#include <common>\n${FAR_HEAD.replace('attribute vec4 skinIndex;', '')}uniform vec4 uRest[${spots * RIGS}]; varying vec2 vSpot; flat varying vec4 vBall[${spots}];`);
    vs = swap(vs, '#include <batching_vertex>', 'const mat4 batchingMatrix = mat4(1.);');
    vs = swap(vs, '#include <begin_vertex>', `${readPlace}
      vSpot = position.xz; vec3 transformed = put.xyz + position;
      for (int i = 0; i < ${spots}; i++) { vec4 b = uRest[int(way.w) * ${spots} + i]; vec2 id = vec2(floor(b.w), fract(b.w) * 2.); vec3 p = (farJoint(id.x, at) * vec4(b.xyz, 1.)).xyz; if (at.w > .5) p -= put.xyz; else p = vec3(way.x * p.x + way.y * p.z, p.y, way.x * p.z - way.y * p.x) * way.z; vBall[i] = vec4(p.x, p.z, max(min(id.y, .05), p.y), id.y); }`);
    sh.vertexShader = vs;
    sh.fragmentShader = `varying vec2 vSpot; flat varying vec4 vBall[${spots}];${SHADE}\n` + swap(sh.fragmentShader, '#include <color_fragment>', groundAlpha('vBall'));
  };
  stores.ground = new Store(THREE, { position: [Float32Array, 3] }, 4, 6, people, groundMat); const square = stores.ground.put({ position: new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1].map((v, i) => (i % 3 === 1 ? .006 : v * REACH))), index: new Uint32Array([0, 1, 2, 0, 2, 3]) });
  if (times) { stores.far.repeat(); stores.ground.repeat(); }
  // joint number and ball size share one number; both are known when the shared bodies are
  function setRigs(rigs, names) { rigs.forEach((r, j) => BALLS.forEach(([bone, side, size], i) => { const name = side ? `${bone}.${side}` : bone; rest.value.set([...r.bones.find(b => b.name === name).bindP, names.indexOf(name) + size / 2], (j * spots + i) * 4); })); }

  for (const k in stores) { stores[k].mesh.name = 'people-' + k; group.add(stores[k].mesh); } for (const [k, o] of [['lash', 1], ['ground', 2], ['soft', 3]]) stores[k].mesh.renderOrder = o;
  // the same store draws everybody's shadow and, in the picture, only those far away
  const lists = { far: [], shadow: [], farMany: [], shadowMany: [] }; far.onBeforeRender = () => stores.far.show(lists.far, undefined, lists.farMany); far.onBeforeShadow = (r, o, c, light) => { const [one, many] = inShadow(lists, place.image.data, light, group.matrixWorld.elements); stores.far.show(one, undefined, many); };

  // writes the settings of one material of one person
  function set(row, slot, values, layout) {
    const d = settings.image.data, o = (row * SLOTS + slot) * 32; for (const k in layout) { const x = values[k], { at, size } = layout[k]; if (x === undefined) continue; if (size === 1) d[o + at] = x; else for (let i = 0; i < size; i++) d[o + at + i] = x[i]; }
    if (looks) looks.mark(row); else settings.needsUpdate = true;
  }
  // a lost graphics context comes back with empty buffers: `lost` hears that every shape has to be brought again
  const again = () => { poses.reset(); looks.reset(); for (const k in stores) stores[k].empty(); lost(); }; if (gl) renderer.domElement?.addEventListener?.('webglcontextrestored', again);
  const room = () => { let n = 0; for (const k in stores) n += stores[k].freed; return n; }; // changes when a shape has left: worth trying again for whoever found the stores full
  return { group, stores, room, square, setRigs, lists, joints, poses, settings, place, look, bake, clock, layouts, set, materials: M,
    dispose() { renderer.domElement?.removeEventListener?.('webglcontextrestored', again); for (const k in stores) stores[k].dispose(); for (const m of [...Object.values(M), farMat, groundMat, dark, joints, settings, place, blank]) m.dispose(); group.removeFromParent(); } };
}
