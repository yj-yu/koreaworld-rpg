// The camera, the fog, the exposure and the lights are the same for everything in a picture, yet three sent them to every shader on its own:
// about 100 shaders a frame at Yeouido with some 30 of these numbers each. Here they live in one buffer that all lit shaders read. It is
// filled once per camera and picture, and a shader that is switched on only gets what is its own (colour, maps, the place of the object).
// scripts/vite-three-lean.mjs asks share() for the text of a new shader and calls use() before a draw. A shader that cannot take part
// (its own declaration of one of the names, kinds of lights the game does not use) keeps three's way, and both can stand in one picture.
const LIGHT = ['vec3 direction', 'vec3 color'], SHADOW = ['float shadowIntensity', 'float shadowBias', 'float shadowNormalBias', 'float shadowRadius', 'vec2 shadowMapSize'];
const STRUCTS = {
  DirectionalLight: LIGHT, DirectionalLightShadow: SHADOW,
  PointLight: ['vec3 position', 'vec3 color', 'float distance', 'float decay'],
  SpotLight: ['vec3 position', 'vec3 direction', 'vec3 color', 'float distance', 'float decay', 'float coneCos', 'float penumbraCos'],
  HemisphereLight: ['vec3 direction', 'vec3 skyColor', 'vec3 groundColor'],
};
const ONCE = ['mat4 projectionMatrix', 'mat4 viewMatrix', 'vec3 cameraPosition', 'bool isOrthographic', 'vec3 fogColor', 'float fogNear', 'float fogFar', 'float toneMappingExposure', 'vec3 ambientLightColor'];
// name in the shader, type, how many, where the numbers are in three's light state
const LISTS = [['directionalLights', 'DirectionalLight', p => p.numDirLights, 'directional'], ['directionalLightShadows', 'DirectionalLightShadow', p => p.numDirLightShadows, 'directionalShadow'],
  ['directionalShadowMatrix', 'mat4', p => p.numDirLightShadows, 'directionalShadowMatrix'], ['pointLights', 'PointLight', p => p.numPointLights, 'point'], ['spotLights', 'SpotLight', p => p.numSpotLights, 'spot'],
  ['spotLightMatrix', 'mat4', p => p.numSpotLightMaps, 'spotLightMatrix'], ['hemisphereLights', 'HemisphereLight', p => p.numHemiLights, 'hemi']];
const OTHER = ['numSunLights', 'numRectAreaLights', 'numSpotLightShadows', 'numPointLightShadows', 'numLightProbes', 'numLightProbeGrids'];
const NAMES = [...ONCE.map(s => s.split(' ')[1]), ...LISTS.map(l => l[0])];
const TAKEN = new RegExp(`\\buniform\\s+(?:(?:low|medium|high)p\\s+)?\\w+\\s+(?:${NAMES.join('|')})\\b`);
const highp = s => s.startsWith('bool') ? s : 'highp ' + s;
const SIZE = { float: [1, 1], bool: [1, 1], vec2: [2, 2], vec3: [3, 4], mat4: [16, 4] }; // numbers, alignment (std140)
const up = (n, a) => Math.ceil(n / a) * a;

// Where each number goes: [offset, type, how to get it]
export function layoutOf(p) {
  const at = [], text = [], structs = new Set(); let n = 0;
  const put = (type, key, list, i, field) => { const [size, align] = SIZE[type]; n = up(n, align); at.push([n, type, key, list, i, field]); n += size; };
  for (const s of ONCE) { const [type, name] = s.split(' '); put(type, name); text.push(highp(s) + ';'); }
  for (const [name, type, count, state] of LISTS) {
    const c = count(p) | 0; if (!c) continue;
    text.push(`${type === 'mat4' ? 'highp ' : ''}${type} ${name}[ ${c} ];`);
    for (let i = 0; i < c; i++) {
      n = up(n, 4);
      if (type === 'mat4') { put(type, null, state, i, null); continue; }
      structs.add(type);
      for (const f of STRUCTS[type]) { const [t, field] = f.split(' '); put(t, null, state, i, field); }
      n = up(n, 4);
    }
  }
  const glsl = [...structs].map(s => `struct ${s} { ${STRUCTS[s].map(f => highp(f) + ';').join(' ')} };\n`).join('') + `layout(std140) uniform KoopFrame {\n${text.join('\n')}\n};\n`;
  return { at, size: up(n, 4), glsl, structs: [...structs] };
}

const VIEW = 'uniform mat4 viewMatrix;';
// The build takes the spaces out of three's texts (scripts/vite-three-lean.mjs), so both forms are found.
const DROP = new RegExp(`\\buniform\\s+(?:${ONCE.map(o => o.replace(' ', '\\s+')).join('|')}|(?:${Object.keys(STRUCTS).join('|')}|mat4)\\s+(?:${LISTS.map(l => l[0]).join('|')})\\s*\\[[^\\]]*\\])\\s*;`, 'g');
const OPEN = new Map(Object.keys(STRUCTS).map(s => [s, new RegExp(`\\bstruct\\s+${s}\\s*\\{[^}]*\\}\\s*;`)]));

export function createFrameBlock(gl) {
  const layouts = new Map(); let turn = 0, bound = null, last = null, lastLights = null, lastFog = null, near = 0, far = 0, shine = 0;
  const fogValues = { fogColor: { value: { r: 0, g: 0, b: 0 } }, fogNear: { value: 0 }, fogFar: { value: 0 } };

  function share(vertex, fragment, p) {
    if (!fragment.includes('uniform vec3 ambientLightColor;') || !vertex.includes(VIEW) || !fragment.includes(VIEW) || p.fogExp2 || OTHER.some(k => p[k] > 0)) return null;
    const key = LISTS.map(l => l[2](p) | 0).join(); let layout = layouts.get(key);
    if (!layout) { layout = layoutOf(p); layout.views = new WeakMap(); layouts.set(key, layout); }
    const turnInto = s => {
      const i = s.indexOf(VIEW); let rest = s.slice(i + VIEW.length).replace(DROP, '');
      for (const name of layout.structs) rest = rest.replace(OPEN.get(name), '');
      return [s.slice(0, i).replace(DROP, ''), rest];
    };
    const v = turnInto(vertex), f = turnInto(fragment);
    if ([...v, ...f].some(s => TAKEN.test(s))) return null;
    return { layout, vertex: v.join(layout.glsl), fragment: f.join(layout.glsl) };
  }

  const same = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
  function fill(layout, view, camera, lights, exposure, fog, materials) {
    const { f, i32 } = view, one = { projectionMatrix: camera.projectionMatrix, viewMatrix: camera.matrixWorldInverse, isOrthographic: camera.isOrthographicCamera === true, toneMappingExposure: exposure, ambientLightColor: lights.ambient };
    if (fog) { materials.refreshFogUniforms(fogValues, fog); for (const k in fogValues) one[k] = fogValues[k].value; }
    for (const [o, type, key, list, i, field] of layout.at) {
      if (key === 'cameraPosition') { const m = camera.matrixWorld.elements; f[o] = m[12]; f[o + 1] = m[13]; f[o + 2] = m[14]; continue; }
      const v = key ? one[key] : field ? lights[list][i]?.[field] : lights[list][i];
      if (v === undefined) continue;
      if (type === 'float') f[o] = v;
      else if (type === 'bool') i32[o] = v ? 1 : 0;
      else if (type === 'mat4') f.set(v.elements, o);
      else if (type === 'vec2') { f[o] = v.x; f[o + 1] = v.y; }
      else if (v.isColor || v.r !== undefined) { f[o] = v.r; f[o + 1] = v.g; f[o + 2] = v.b; }
      else if (Array.isArray(v)) { f[o] = v[0]; f[o + 1] = v[1]; f[o + 2] = v[2]; }
      else { f[o] = v.x; f[o + 1] = v.y; f[o + 2] = v.z; }
    }
  }

  // Before a draw. Nearly always nothing has changed since the draw before it.
  function use(layout, camera, lights, exposure, fog, materials) {
    let view = layout.views.get(camera);
    if (view === undefined) {
      const f = new Float32Array(layout.size); view = { f, i32: new Int32Array(f.buffer), sent: new Float32Array(layout.size).fill(NaN), buffer: gl.createBuffer(), turn: -1, eye: new Array(7).fill(NaN) };
      view.sent32 = new Int32Array(view.sent.buffer); layout.views.set(camera, view);
      gl.bindBuffer(gl.UNIFORM_BUFFER, view.buffer); gl.bufferData(gl.UNIFORM_BUFFER, layout.size * 4, gl.DYNAMIC_DRAW);
    }
    const p = camera.projectionMatrix.elements, w = camera.matrixWorldInverse.elements, e = view.eye; // compared as three keeps them: the buffer holds rounded numbers
    if (view.turn !== turn || view !== last || lastLights !== lights || lastFog !== fog || shine !== exposure || fog && (fog.near !== near || fog.far !== far)
      || e[0] !== p[0] || e[1] !== p[5] || e[2] !== p[8] || e[3] !== p[9] || e[4] !== w[12] || e[5] !== w[13] || e[6] !== w[14]) {
      fill(layout, view, camera, lights, exposure, fog, materials);
      e[0] = p[0]; e[1] = p[5]; e[2] = p[8]; e[3] = p[9]; e[4] = w[12]; e[5] = w[13]; e[6] = w[14]; block.filled++;
      view.turn = turn; last = view; lastLights = lights; lastFog = fog; shine = exposure; if (fog) { near = fog.near; far = fog.far; }
      if (!same(view.i32, view.sent32)) { gl.bindBuffer(gl.UNIFORM_BUFFER, view.buffer); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, view.f); view.sent.set(view.f); block.sent++; }
    }
    if (bound !== view.buffer) { gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, view.buffer); bound = view.buffer; }
  }

  const block = { share, use, sent: 0, filled: 0, next() { turn++; }, reset() { for (const l of layouts.values()) l.views = new WeakMap(); bound = last = null; } };
  return block;
}
