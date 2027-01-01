// Runs the GLSL that a game patch adds to MeshStandardMaterial inside the node material.
// The patched source is cut at the #include lines. Text found after an include runs at the same place here, and
// Three's own nodes do what the include did. The patch text itself is translated by glsl-to-tsl.js.
import * as TSL from 'three/tsl';
import { ShaderChunk } from 'three';
import { Color, MeshStandardNodeMaterial, Vector3 } from 'three/webgpu';
import { Shader, parse, parseBody, textureNode, val } from './glsl-to-tsl.js';
import { openMirror } from './mirror.js';

const { property, varyingProperty, attribute, materialReference, uniform, vec3, vec4, float } = TSL;
// Lines of Three's own main(). They are done by nodes, so they are removed from the patch text.
const STOCK = [
  /vec4\s+diffuseColor\s*=\s*vec4\(\s*diffuse,\s*opacity\s*\);/, /ReflectedLight\s+reflectedLight\s*=[^;]*;/, /vec3\s+totalEmissiveRadiance\s*=\s*emissive;/,
  /vec3\s+totalDiffuse\s*=[^;]*;/, /vec3\s+totalSpecular\s*=[^;]*;/, /vec3\s+outgoingLight\s*=[^;]*;/, /vViewPosition\s*=\s*-\s*mvPosition\.xyz;/,
];
function cut(source) {
  const at = source.search(/void\s+main\s*\(/), head = source.slice(0, at).replace(/#include\s*<\w+>/g, '');
  let main = source.slice(source.indexOf('{', at) + 1, source.lastIndexOf('}'));
  for (const s of STOCK) main = main.replace(s, '');
  const parts = main.split(/#include\s*<(\w+)>/), after = { start: parts[0] };
  for (let i = 1; i < parts.length; i += 2) after[parts[i]] = (after[parts[i]] || '') + parts[i + 1];
  return { head, after };
}

const VERTEX = ['uv_vertex', 'color_vertex', 'beginnormal_vertex', 'defaultnormal_vertex', 'normal_vertex', 'begin_vertex', 'project_vertex', 'worldpos_vertex', 'shadowmap_vertex', 'fog_vertex'];
const SURFACE = ['start', 'clipping_planes_fragment', 'logdepthbuf_fragment', 'map_fragment', 'color_fragment', 'alphamap_fragment', 'alphatest_fragment', 'alphahash_fragment',
  'roughnessmap_fragment', 'metalnessmap_fragment', 'normal_fragment_begin', 'normal_fragment_maps', 'clearcoat_normal_fragment_begin', 'clearcoat_normal_fragment_maps', 'emissivemap_fragment'];
const LIGHT = ['lights_physical_fragment', 'lights_fragment_begin', 'lights_fragment_maps', 'lights_fragment_end', 'aomap_fragment', 'transmission_fragment'];
// Varyings of Three's own shader that have a node already.
const STAGE = new Set(['vViewPosition', 'vNormal', 'vFogDepth']);
const MAPS = [['map', 'MAP', 'vMapUv'], ['roughnessMap', 'ROUGHNESSMAP', 'vRoughnessMapUv'], ['emissiveMap', 'EMISSIVEMAP', 'vEmissiveMapUv'], ['normalMap', 'NORMALMAP', 'vNormalMapUv']];

// Light values as the GLSL sees them: colour times intensity, direction in view space.
const lightValue = (light, get, type) => uniform(type === 'color' ? new Color() : new Vector3(), type).setGroup(TSL.renderGroup).onRenderUpdate(({ camera }, self) => get(self.value, light, camera));
const sunColor = (v, l) => { v.copy(l.color).multiplyScalar(l.intensity); };
const away = new Vector3(), sunWay = (v, l, camera) => { v.setFromMatrixPosition(l.matrixWorld).sub(away.setFromMatrixPosition(l.target.matrixWorld)).transformDirection(camera.matrixWorldInverse); };
const perLight = new WeakMap(), remember = (light, key, make) => { let m = perLight.get(light); if (!m) perLight.set(light, m = {}); return m[key] ||= make(); };
const hemi = l => ({ t: 'HemisphereLight', f: { skyColor: val(remember(l, 'sky', () => lightValue(l, sunColor, 'color')), 'vec3') } });
const sun = l => ({ t: 'DirectionalLight', f: { color: val(remember(l, 'color', () => lightValue(l, sunColor, 'color')), 'vec3'), direction: val(remember(l, 'way', () => lightValue(l, sunWay, 'vec3')), 'vec3') } });

export function portStandard(node, shader, material) {
  openMirror(material, shader);
  const vert = cut(shader.vertexShader), frag = cut(shader.fragmentShader), proto = MeshStandardNodeMaterial.prototype;
  const maps = MAPS.filter(([k]) => material[k]);
  // Read through the material, so that a map bound later is picked up.
  const mapNode = Object.fromEntries(maps.map(([k]) => [k, textureNode({ get value() { return material[k]; } })]));
  const normal = property('vec3', 'patchedNormal'), rough = property('float', 'patchedRoughness'), glow = property('vec3', 'patchedEmissive'), clipPlace = property('vec4', 'patchedClip');
  const parsed = new Map();

  // One translation per build. The defines depend on the lights and maps of that build.
  const begin = builder => {
    const lights = builder.lightsNode?.getLights() || [], hemis = lights.filter(l => l.isHemisphereLight), suns = lights.filter(l => l.isDirectionalLight);
    const defs = { STANDARD: 1, NUM_HEMI_LIGHTS: hemis.length, NUM_DIR_LIGHTS: suns.length, NUM_SPOT_LIGHTS: lights.filter(l => l.isSpotLight).length, ...material.defines };
    for (const [, d] of maps) defs['USE_' + d] = 1;
    if (material.normalMap) defs.USE_NORMALMAP_TANGENTSPACE = 1;
    if (material.vertexColors) defs.USE_COLOR = 1;
    if (builder.isOpaque()) defs.OPAQUE = 1;
    if (material.side === 2) defs.DOUBLE_SIDED = 1;
    if (builder.environmentNode || material.envMap) defs.USE_ENVMAP = defs.ENVMAP_TYPE_PMREM = 1;
    const fog = material.fog && builder.scene.fog;
    if (fog) { defs.USE_FOG = 1; if (fog.isFogExp2) defs.FOG_EXP2 = 1; }
    const key = JSON.stringify(defs);
    let p = parsed.get(key);
    if (!p) {
      const read = ({ head, after }, names) => {
        const macros = new Map(Object.entries(defs).map(([k, v]) => [k, v === '' ? [] : [String(v)]]));
        const globals = parse(head, macros), body = {};
        for (const n of names) if (after[n]?.trim()) body[n] = parseBody(after[n], macros, globals.structs);
        return { globals, body };
      };
      parsed.set(key, p = { v: read(vert, VERTEX), f: read({ head: frag.head, after: { ...frag.after, fog_fragment: ShaderChunk.fog_fragment } }, [...SURFACE, ...LIGHT, 'opaque_fragment', 'fog_fragment']) });
    }
    // WebGPU passes at most 16 vectors between the stages and Three uses some itself. The vertex half writes plain
    // variables, and the values are packed into full vectors at its end.
    const kinds = new Map(material.vertexColors ? [['vColor', 'vec3']] : []);
    for (const [, , name] of maps) kinds.set(name, 'vec2');
    for (const part of [p.v, p.f]) for (const [name, { type, attribute: a }] of part.globals.varyings) if (!a && !STAGE.has(name)) kinds.set(name, type);
    const varyings = new Map([...kinds].map(([name, type]) => [name, val(property(type, 'vertex_' + name), type)])), packs = [];
    const width = t => t === 'float' ? 1 : +t.at(-1);
    for (const [name, type] of [...kinds].sort((a, b) => width(b[1]) - width(a[1]))) {
      const w = width(type); let pack = packs.find(k => k.used + w <= 4);
      if (!pack) packs.push(pack = { used: 0, parts: [], node: varyingProperty('vec4', 'v_pack' + packs.length) });
      pack.parts.push({ name, type, at: 'xyzw'.slice(pack.used, pack.used += w) });
    }
    const camera = {
      cameraPosition: val(TSL.cameraPosition, 'vec3'), viewMatrix: val(TSL.cameraViewMatrix, 'mat4'), projectionMatrix: val(TSL.cameraProjectionMatrix, 'mat4'),
    };
    const inputsFor = (part, more) => {
      const o = { ...camera, ...more };
      for (const [name, { type, attribute: a }] of part.globals.varyings) if (a && !(name in o)) o[name] = () => val(attribute(name, type), type);
      return o;
    };
    const v = new Shader(p.v.globals, shader.uniforms, inputsFor(p.v, {
      ...Object.fromEntries(varyings), transformed: val(TSL.positionLocal, 'vec3'), objectNormal: val(TSL.normalLocal, 'vec3'), modelMatrix: val(TSL.modelWorldMatrix, 'mat4'), gl_Position: val(clipPlace, 'vec4'),
      position: val(TSL.positionGeometry, 'vec3'), normal: val(TSL.normalGeometry, 'vec3'), uv: () => val(TSL.uv(), 'vec2'), color: () => val(attribute('color', 'vec3'), 'vec3'),
    }));
    const fogValue = (k, type) => () => val(remember(fog, k, () => uniform(fog[k], type).setGroup(TSL.renderGroup).onRenderUpdate(() => fog[k])), type === 'color' ? 'vec3' : type);
    const view = TSL.positionView.negate();
    const f = new Shader(p.f.globals, shader.uniforms, inputsFor(p.f, {
      vViewPosition: val(view, 'vec3'), vNormal: val(TSL.normalViewGeometry, 'vec3'), normal: val(normal, 'vec3'), roughnessFactor: val(rough, 'float'),
      diffuseColor: val(TSL.diffuseColor, 'vec4'), totalEmissiveRadiance: val(glow, 'vec3'), metalnessFactor: val(TSL.metalness, 'float'), gl_FrontFacing: () => val(TSL.frontFacing, 'bool'), faceDirection: () => val(TSL.faceDirection, 'float'),
      hemisphereLights: { list: i => hemi(hemis[i]) }, directionalLights: { list: i => sun(suns[i]) },
      fogColor: fogValue('color', 'color'), fogNear: fogValue('near', 'float'), fogFar: fogValue('far', 'float'), fogDensity: fogValue('density', 'float'), vFogDepth: () => val(view.z, 'float'),
    }), !!builder.renderer.backend.isWebGPUBackend);
    for (const [k] of maps) f.inputs[k] = () => val(mapNode[k], 'sampler2D');
    return { p, v, f, fog, scope: f.scope(), varyings, packs };
  };
  const step = (c, name) => { const b = c.p.f.body[name]; if (b) c.f.run(b, c.scope); };

  let now; // set by the vertex half, read by the fragment half of the same setup() call
  node.setupPosition = function (builder) {
    const out = proto.setupPosition.call(this, builder), c = now = begin(builder), scope = c.v.scope();
    const text = shader.vertexShader;
    let placed = !/gl_Position\s*[-+]=/.test(text);
    for (const n of VERTEX) {
      if (n === 'uv_vertex') for (const [k, , name] of maps) c.varyings.get(name).n.assign(materialReference(k + '.matrix', 'mat3', material).mul(vec3(TSL.uv(material[k].channel), 1)).xy);
      if (n === 'color_vertex' && material.vertexColors) c.varyings.get('vColor').n.assign(attribute('color', 'vec3'));
      // Shaders read the place on the screen as well as move it, so it starts as what it is and not as zero.
      if (!placed && vert.after[n]?.includes('gl_Position')) { placed = true; clipPlace.assign(TSL.cameraProjectionMatrix.mul(TSL.modelViewMatrix.mul(vec4(TSL.positionLocal, 1)))); }
      const b = c.p.v.body[n]; if (b) c.v.run(b, scope);
    }
    for (const { node: pack, parts, used } of c.packs) pack.assign(vec4(...parts.map(k => c.varyings.get(k.name).n), ...Array(4 - used).fill(float(0))));
    return out;
  };
  if (/gl_Position\s*[-+]=/.test(shader.vertexShader)) node.setupModelViewProjection = () => clipPlace;

  node.setupDiffuseColor = function (builder) {
    const c = now, { diffuseColor } = TSL, sampled = {}, passed = {};
    for (const { node: pack, parts } of c.packs) for (const { name, type, at } of parts) c.f.root.vars.set(name, passed[name] = val(pack[at].toVar(), type));
    for (const [k, , name] of maps) sampled[k] = mapNode[k].sample(passed[name].n);
    const flip = material.side === 2 ? TSL.faceDirection : float(1);
    const own = {
      start: () => {
        c.f.root.vars.set('vViewPosition', val(TSL.positionView.negate().toVar(), 'vec3'));
        diffuseColor.assign(vec4(materialReference('color', 'color'), materialReference('opacity', 'float'))); glow.assign(materialReference('emissive', 'color').mul(materialReference('emissiveIntensity', 'float')));
      },
      map_fragment: () => { if (sampled.map) { const s = sampled.map.toVar(); c.f.define(c.scope, 'sampledDiffuseColor', s, 'vec4'); diffuseColor.mulAssign(s); } },
      color_fragment: () => { if (material.vertexColors) diffuseColor.rgb.mulAssign(passed.vColor.n); },
      alphatest_fragment: () => { if (material.alphaTest > 0) diffuseColor.a.lessThan(materialReference('alphaTest', 'float')).discard(); },
      roughnessmap_fragment: () => {
        rough.assign(materialReference('roughness', 'float'));
        if (sampled.roughnessMap) { const s = sampled.roughnessMap.toVar(); c.f.define(c.scope, 'texelRoughness', s, 'vec4'); rough.mulAssign(s.g); }
      },
      normal_fragment_begin: () => normal.assign(TSL.normalViewGeometry.normalize().mul(flip)),
      normal_fragment_maps: () => { if (sampled.normalMap) normal.assign(TSL.normalMap(sampled.normalMap, materialReference('normalScale', 'vec2'))); },
      emissivemap_fragment: () => { if (sampled.emissiveMap) glow.mulAssign(sampled.emissiveMap.rgb); },
    };
    // Light added before the lights run, for example the city glow on far ground.
    c.early = vec3(0).toVar();
    c.f.root.vars.set('reflectedLight', { t: 'ReflectedLight', f: { indirectDiffuse: val(c.early, 'vec3') } });
    for (const n of SURFACE) { own[n]?.(); step(c, n); }
    if (builder.isOpaque()) diffuseColor.a.assign(1);
  };
  node.normalNode = normal; node.roughnessNode = rough; node.emissiveNode = glow;

  node.setupLightingModel = function (builder) {
    const c = now, model = proto.setupLightingModel.call(this, builder), start = model.start;
    model.start = function (b) {
      const { reflectedLight, radiance } = b.context;
      reflectedLight.indirectDiffuse.addAssign(c.early);
      start.call(this, b);
      c.f.root.vars.set('reflectedLight', { t: 'ReflectedLight', f: Object.fromEntries(Object.entries(reflectedLight).map(([k, n]) => [k, val(n, 'vec3')])) });
      c.f.define(c.scope, 'radiance', radiance, 'vec3');
      for (const n of LIGHT) step(c, n);
    };
    return model;
  };
  node.setupOutput = function (builder, out) {
    const c = now, color = out.toVar();
    c.f.define(c.scope, 'gl_FragColor', color, 'vec4');
    step(c, 'opaque_fragment');
    if (c.fog) step(c, 'fog_fragment');
    const fog = this.fog; this.fog = false;
    try { return proto.setupOutput.call(this, builder, color); } finally { this.fog = fog; }
  };
}
