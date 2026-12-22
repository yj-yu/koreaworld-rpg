// The street citizens share one merged geometry: every body type one after another, with its number per vertex (aKd). An
// instanced draw therefore ran all twelve bodies for each person and folded eleven away, about 14,000 triangles for the 1,200
// that show, in the colour pass and again in the sun's shadow map.
//
// Here one multi-draw call (still a single draw) gives each person only the triangles of their own body, and fewer of them when
// the person is small in the picture. A multi-draw has no instance attributes, so the same values come from a small texture
// under the same names: the citizen shaders are not changed. The instanced meshes stay the owners of all data (matrices,
// colours, poses, count, visibility) and are only hidden from cameras. Without WEBGL_multi_draw, and on the WebGPU renderer,
// they go on drawing by themselves.
const ROW = 8, WIDE = 128; // texels a person: matrix 4, colour, aAnim (and aAmb), aFade, aLk. People in a line of the texture
const NAMES = [['aAnim', 'vec3', 5], ['aFade', 'vec4', 6], ['aLk', 'vec3', 7]];
const texel = at => `texelFetch(tKindRow,ivec2(gl_DrawID%${WIDE}*${ROW}+${at},gl_DrawID/${WIDE}),0)`;

// Call last, on the finished vertex shader. Three defines USE_BATCHING for the multi-draw; from there on the program is the
// instanced one.
export function pullInstances(sh, uRows) {
  sh.uniforms.tKindRow = uRows;
  let text = sh.vertexShader, decl = '', read = '', keep = '';
  for (const [name, type, at] of NAMES) {
    const line = new RegExp(`attribute\\s+${type}\\s+${name}\\s*;`);
    if (!line.test(text)) continue;
    text = text.replace(line, '');
    keep += `attribute ${type} ${name};\n`;
    decl += `${type} ${name};\n`;
    read += `${name}=${texel(at)}${type === 'vec3' ? '.xyz' : ''};\n`;
  }
  text = text.replaceAll('gl_InstanceID', 'KIND_ROW');
  sh.vertexShader = `#ifdef USE_BATCHING
#undef USE_BATCHING
#define USE_INSTANCING
#define USE_INSTANCING_COLOR
#define KIND_PULL
#define KIND_ROW gl_DrawID
uniform highp sampler2D tKindRow;
mat4 instanceMatrix;
vec3 instanceColor;
${decl}#else
#define KIND_ROW gl_InstanceID
${keep}#endif
` + text.replace(/void\s+main\s*\(\s*\)\s*\{/, `void main(){
#ifdef KIND_PULL
instanceMatrix=mat4(${texel(0)},${texel(1)},${texel(2)},${texel(3)});
instanceColor=${texel(4)}.rgb;
${read}#endif
`);
}
// How much of a far walker shows (ambient-crowd.js), read at the start of main() of a shader that went through pullInstances.
export const READ_AMB = `#ifdef KIND_PULL\nfloat aAmb=${texel(5)}.w;\n#endif\n`;

// [first, count] of each body in the merged geometry's index list (or vertex list).
export function kindRanges(geometry) {
  const kd = geometry.attributes.aKd.array, idx = geometry.index?.array, n = idx ? idx.length : kd.length, out = [];
  const at = i => kd[idx ? idx[i] : i];
  for (let from = 0, i = 3; i <= n; i += 3) if (i === n || at(i) !== at(from)) { out[at(from)] = [from, i - from]; from = i; }
  return out;
}

// Triangles of the lighter bodies, and the height in pixels below which a person gets them. On the real bodies 95% of the
// surface stays within 24 and 40 mm of the full one, about half a pixel at these heights.
export const SIZES = [500, 260], TALL = [40, 20];
// The same vertices with a list of our own, longer than the original by the lighter bodies. They come from a worker a moment
// later: until then, and if that fails, everybody is drawn in full. One list per merged geometry, shared by all that draw it.
export function lightBodies(THREE, G, make = askWorker) {
  if (G.userData.light) return G.userData.light;
  const near = kindRanges(G), n = G.index?.array.length || 0, levels = [near];
  const light = G.userData.light = { geometry: G, levels, bytes: G.index?.array.BYTES_PER_ELEMENT || 1 };
  if (!n || !G.attributes.uv || !G.attributes.normal) return light;
  const kinds = near.map((r, k) => r && [k, ...r]).filter(Boolean), room = kinds.length * SIZES.reduce((a, s) => a + (s + 40) * 3, 0);
  const wide = G.attributes.position.count > 65535, list = new (wide ? Uint32Array : Uint16Array)(n + room);
  list.set(G.index.array);
  const g = light.geometry = new THREE.BufferGeometry();
  for (const k in G.attributes) if (!G.attributes[k].isInstancedBufferAttribute) g.setAttribute(k, G.attributes[k]);
  g.setIndex(new THREE.BufferAttribute(list, 1)); light.bytes = list.BYTES_PER_ELEMENT;
  const a = G.attributes;
  light.ready = Promise.resolve(make({ position: a.position.array, normal: a.normal.array, uv: a.uv.array, cls: a.aCls?.array, index: G.index.array, kinds, sizes: SIZES })).then(out => {
    let at = n;
    for (const { kind, level, index } of out) {
      if (at + index.length > list.length) return;
      list.set(index, at); (levels[level] ||= [])[kind] = [at, index.length]; at += index.length;
    }
    g.index.needsUpdate = true;
  }).catch(e => { console.warn('[npc] light bodies', e?.message || e); });
  return light;
}
const askWorker = job => new Promise((done, fail) => {
  const w = new Worker(new URL('./light-bodies-worker.js', import.meta.url), { type: 'module' });
  w.onmessage = e => { w.terminate(); done(e.data); };
  w.onerror = e => { w.terminate(); fail(e); };
  w.postMessage(job);
});

// meshes: the instanced owners (one, or one per body), all on one merged geometry. uRows: the uniform given to pullInstances.
export function drawKinds({ THREE, DataTexture, mesh, meshes = [mesh], uRows, depth = meshes[0].customDepthMaterial, light, format = 1023, type = 1015 }) {
  const G = light?.geometry || meshes[0].geometry, cap = meshes.reduce((n, m) => n + m.instanceMatrix.count, 0);
  const levels = light?.levels || [kindRanges(G)], wide = light?.bytes || (G.index ? G.index.array.BYTES_PER_ELEMENT : 1);
  const lines = Math.ceil(cap / WIDE), line = WIDE * ROW * 4;
  const data = new Float32Array(lines * line), rows = uRows.value = new DataTexture(data, WIDE * ROW, lines, format, type);
  rows.needsUpdate = true;
  const kind = new Uint8Array(cap), view = { w: 0, copy(v) { this.w = v.w; return this; } }; // the game gives modules no Vector4
  let seen = '';
  const draw = Object.assign(new THREE.Mesh(G, meshes[0].material), {
    name: meshes[0].name + '-own', isBatchedMesh: true, frustumCulled: false, castShadow: true, customDepthMaterial: depth,
    // Three reads these for a multi-draw. The shader above places people itself.
    _matricesTexture: rows, _indirectTexture: rows, _colorsTexture: null,
    _multiDrawStarts: new Int32Array(cap), _multiDrawCounts: new Int32Array(cap), _multiDrawCount: 0,
    raycast() {},
  });
  const sources = meshes.map(m => { const g = m.geometry.attributes; return [[m.instanceColor, 16], [g.aAnim, 20], [g.aAmb, 23], [g.aFade, 24], [g.aLk, 28]].filter(([a]) => a); });
  const shown = m => m.visible && m.parent ? Math.min(m.count, m.instanceMatrix.count) : 0;
  const list = () => {
    let n = 0, key = '';
    meshes.forEach((m, j) => {
      const c = shown(m); if (!c) return;
      n += c; key += j + ':' + c + ':' + m.instanceMatrix.version;
      for (const [a] of sources[j]) key += ',' + a.version;
      key += ';';
    });
    draw._multiDrawCount = n;
    draw.castShadow = meshes[0].castShadow; draw.receiveShadow = meshes[0].receiveShadow;
    if (!n || key === seen) return n;
    seen = key;
    let i = 0;
    meshes.forEach((m, j) => {
      const M = m.instanceMatrix.array;
      for (let p = 0, c = shown(m); p < c; p++, i++) {
        const o = i * ROW * 4;
        for (let k = 0; k < 16; k++) data[o + k] = M[p * 16 + k];
        for (const [a, at] of sources[j]) for (let k = 0, s = a.itemSize; k < s; k++) data[o + at + k] = a.array[p * s + k];
        kind[i] = Math.round(data[o + 22]);
      }
    });
    // Only the lines in use. A range of three stays within one line of the texture.
    rows.clearUpdateRanges?.();
    if (rows.addUpdateRange && n <= cap - WIDE) for (let y = 0; y * WIDE < n; y++) rows.addUpdateRange(y * line, line);
    rows.needsUpdate = true;
    return n;
  };
  // Which list each person gets, from their height in this picture (or shadow map).
  const pick = (n, camera, high) => {
    const S = draw._multiDrawStarts, C = draw._multiDrawCounts, last = high ? levels.length - 1 : 0;
    const e = camera?.matrixWorldInverse?.elements, flat = !camera?.isPerspectiveCamera, tall = high * (camera?.projectionMatrix.elements[5] || 0) * .85;
    for (let i = 0; i < n; i++) {
      let r = levels[0][kind[i]];
      if (last) {
        const o = i * ROW * 4, away = flat ? 1 : -(e[2] * data[o + 12] + e[6] * data[o + 13] + e[10] * data[o + 14] + e[14]), size = tall * data[o + 5];
        for (let l = last; l > 0; l--) if (size < TALL[l - 1] * away) { r = levels[l][kind[i]] || r; break; }
      }
      S[i] = r ? r[0] * wide : 0; C[i] = r ? r[1] : 0;
    }
  };
  const masks = meshes.map(m => m.layers.mask);
  // The context is first known when something is drawn.
  const ready = (renderer, camera) => {
    if (renderer?.extensions?.has('WEBGL_multi_draw') !== false) { const n = list(); if (n) pick(n, camera, renderer.getCurrentViewport?.(view).w || 0); return; }
    draw._multiDrawCount = 0; draw.visible = false;
    meshes.forEach((m, j) => { m.layers.mask = masks[j]; });
  };
  draw.onBeforeRender = (renderer, scene, camera) => ready(renderer, camera);
  draw.onBeforeShadow = (renderer, object, camera, shadowCamera) => ready(renderer, shadowCamera);
  for (const m of meshes) m.layers.mask = 0;
  return draw;
}
