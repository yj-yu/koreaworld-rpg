// The street citizens share one merged geometry: every body type one after another, with its number per vertex (aKd). An
// instanced draw therefore ran all twelve bodies for each person and folded eleven away, about 14,000 triangles for the 1,200
// that show, in the colour pass and again in the sun's shadow map.
//
// Here one multi-draw call (still a single draw) gives each person only the triangles of their own body. A multi-draw has no
// instance attributes, so the same values come from a small texture, one row per person, under the same names: the citizen
// shaders are not changed. The instanced mesh stays the owner of all data (matrices, colours, poses, count, visibility) and is
// only hidden from cameras. Without WEBGL_multi_draw, and on the WebGPU renderer, it goes on drawing by itself.
const ROW = 8; // texels: matrix 4, colour, aAnim, aFade, aLk
const NAMES = [['aAnim', 'vec3', 5], ['aFade', 'vec4', 6], ['aLk', 'vec3', 7]];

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
    read += `${name}=texelFetch(tKindRow,ivec2(${at},gl_DrawID),0)${type === 'vec3' ? '.xyz' : ''};\n`;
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
instanceMatrix=mat4(texelFetch(tKindRow,ivec2(0,gl_DrawID),0),texelFetch(tKindRow,ivec2(1,gl_DrawID),0),texelFetch(tKindRow,ivec2(2,gl_DrawID),0),texelFetch(tKindRow,ivec2(3,gl_DrawID),0));
instanceColor=texelFetch(tKindRow,ivec2(4,gl_DrawID),0).rgb;
${read}#endif
`);
}

// [first, count] of each body in the merged geometry's index list (or vertex list).
export function kindRanges(geometry) {
  const kd = geometry.attributes.aKd.array, idx = geometry.index?.array, n = idx ? idx.length : kd.length, out = [];
  const at = i => kd[idx ? idx[i] : i];
  for (let from = 0, i = 3; i <= n; i += 3) if (i === n || at(i) !== at(from)) { out[at(from)] = [from, i - from]; from = i; }
  return out;
}

// mesh: the instanced owner. uRows: the uniform given to pullInstances.
export function drawKinds({ THREE, DataTexture, mesh, uRows, format = 1023, type = 1015 }) {
  const G = mesh.geometry, cap = mesh.instanceMatrix.count, ranges = kindRanges(G), wide = G.index ? G.index.array.BYTES_PER_ELEMENT : 1;
  const data = new Float32Array(cap * ROW * 4), rows = uRows.value = new DataTexture(data, ROW, cap, format, type);
  rows.needsUpdate = true;
  let seen = '';
  const draw = Object.assign(new THREE.Mesh(G, mesh.material), {
    name: mesh.name + '-own', isBatchedMesh: true, frustumCulled: false, castShadow: true, customDepthMaterial: mesh.customDepthMaterial,
    // Three reads these for a multi-draw. The shader above places people itself.
    _matricesTexture: rows, _indirectTexture: rows, _colorsTexture: null,
    _multiDrawStarts: new Int32Array(cap), _multiDrawCounts: new Int32Array(cap), _multiDrawCount: 0,
    raycast() {},
  });
  const list = () => {
    const n = mesh.visible && mesh.parent ? Math.min(mesh.count, cap) : 0, g = G.attributes;
    draw._multiDrawCount = n;
    draw.castShadow = mesh.castShadow; draw.receiveShadow = mesh.receiveShadow;
    if (!n) return;
    const src = [[mesh.instanceColor, 16], [g.aAnim, 20], [g.aFade, 24], [g.aLk, 28]];
    const key = n + ':' + mesh.instanceMatrix.version + src.map(([a]) => ',' + a?.version).join('');
    if (key === seen) return;
    seen = key;
    const M = mesh.instanceMatrix.array;
    for (let i = 0; i < n; i++) {
      const o = i * ROW * 4;
      for (let k = 0; k < 16; k++) data[o + k] = M[i * 16 + k];
      for (const [a, at] of src) if (a) for (let k = 0, s = a.itemSize; k < s; k++) data[o + at + k] = a.array[i * s + k];
      const r = ranges[Math.round(data[o + 22])];
      draw._multiDrawStarts[i] = r ? r[0] * wide : 0;
      draw._multiDrawCounts[i] = r ? r[1] : 0;
    }
    rows.needsUpdate = true;
  };
  const mask = mesh.layers.mask;
  // The context is first known when something is drawn.
  const ready = renderer => {
    if (renderer?.extensions?.has('WEBGL_multi_draw') !== false) return list();
    draw._multiDrawCount = 0; draw.visible = false;
    mesh.layers.mask = mask;
  };
  draw.onBeforeRender = ready;
  draw.onBeforeShadow = ready;
  mesh.layers.mask = 0;
  return draw;
}
