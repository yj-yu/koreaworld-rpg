// Runs a patched built-in material on the node renderer. The game's own additions come from its GLSL
// (facade-glsl.js). Three's nodes keep the parts around them: transforms, lights, shadows, environment.
import * as TSL from 'three/tsl';
import { Color, NoToneMapping, NormalBlending, BackSide, DoubleSide, TangentSpaceNormalMap } from 'three/webgpu';
import { parse, preprocess } from './facade-glsl-parse.js';
import { Program, uniformOf, uniformValue } from './facade-glsl.js';
import { MirrorNode, openMirror } from './mirror.js';

const { attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, diffuseColor, emissive, float, frontFacing, batchColor, materialReference, modelViewMatrix, modelWorldMatrix, normalLocal, normalViewGeometry, output, positionLocal, positionView, property, screenCoordinate, uv, vec3, vec4 } = TSL;

// Chunks whose work Three's node material already does.
const SKIP = /^(lights_|shadowm|envmap_|lightmap_|aomap_|dithering_|logdepthbuf_|clipping_|transmission_|clearcoat_|iridescence_|tonemapping_|colorspace_|cube_uv|morph|skin|batching_|displacementmap_|bsdfs|fog_pars|fog_vertex|project_vertex|defaultnormal_vertex|normal_vertex|normal_pars_vertex|worldpos_vertex|specularmap_|gradientmap_|alphahash_|premultiplied|packing|bumpmap_)/;
const MAPS = ['map', 'alphaMap', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'normalMap', 'aoMap', 'lightMap'];
const cut = (list, name) => { const i = list.findIndex(s => s.k === 'part' && s.n === name); return i < 0 ? [list, []] : [list.slice(0, i), list.slice(i + 1)]; };

function definesFor(material, builder) {
  const { object, geometry, scene, renderer } = builder, d = { ...material.defines };
  for (const key of MAPS) if (material[key]) {
    const name = key.toUpperCase();
    d['USE_' + name] = true;
    d[name + '_UV'] = material[key].channel ? 'uv' + material[key].channel : 'uv';
  }
  if (material.normalMap) d[material.normalMapType === TangentSpaceNormalMap ? 'USE_NORMALMAP_TANGENTSPACE' : 'USE_NORMALMAP_OBJECTSPACE'] = true;
  if (material.vertexColors) d.USE_COLOR = true;
  if (material.vertexColors && geometry.attributes.color?.itemSize === 4) d.USE_COLOR_ALPHA = true;
  if (object.isInstancedMesh) d.USE_INSTANCING = true;
  if (object.instanceColor) d.USE_COLOR = d.USE_INSTANCING_COLOR = true;
  if (object.isSkinnedMesh) d.USE_SKINNING = true;
  if (object.isBatchedMesh) d.USE_BATCHING = true;
  if (object.isBatchedMesh && object._colorsTexture) d.USE_COLOR = d.USE_BATCHING_COLOR = true;
  if (!material.vertexColors && d.USE_COLOR) d.VERTEX_WHITE = true;
  if (material.alphaTest > 0) d.USE_ALPHATEST = true;
  if (material.alphaToCoverage && (renderer.main || renderer.currentSamples > 1)) d.ALPHA_TO_COVERAGE = true;
  if (material.fog !== false && scene?.fog) d.USE_FOG = true;
  if (d.USE_FOG && scene.fog.isFogExp2) d.FOG_EXP2 = true;
  // A clear surface with two sides is drawn twice, once for each side.
  const { side } = builder.material?.isNodeMaterial ? builder.material : material;
  if (side === DoubleSide) d.DOUBLE_SIDED = true;
  if (side === BackSide) d.FLIP_SIDED = true;
  if (material.flatShading) d.FLAT_SHADED = true;
  if (!material.transparent && material.blending === NormalBlending && !material.alphaToCoverage) d.OPAQUE = true;
  // Stills drawn aside (portraits, garage) go to a target of their own, where WebGL applies no tone mapping.
  // The world pass maps tones at its very end. It is the only one with several outputs.
  if (renderer.getMRT() || renderer.toneMapping !== NoToneMapping && (!renderer.builds?.scenes || renderer.builds.scenes.includes(scene))) d.TONE_MAPPING = true;
  if (builder.environmentNode || material.envMap) d.USE_ENVMAP = true;
  const lights = lightsOf(builder);
  d.NUM_DIR_LIGHTS = lights.dir.length;
  d.NUM_HEMI_LIGHTS = lights.hemi.length;
  return d;
}

// WebGLRenderer puts lights with a shadow first.
const lightsOf = builder => {
  const all = [...(builder.lightsNode?.getLights?.() || [])].filter(l => l.isLight).sort((a, b) => b.castShadow - a.castShadow);
  return { dir: all.filter(l => l.isDirectionalLight), hemi: all.filter(l => l.isHemisphereLight) };
};
// The strength of the sun creeps by a few millionths all day. One value for the whole picture keeps that from writing
// every object of the city again, so it belongs to the picture and not to the material.
const strengths = new WeakMap();
const lit = (light, key) => {
  let made = strengths.get(light);
  if (!made) strengths.set(light, made = {});
  return made[key] ||= TSL.uniform(new Color(), 'color').setGroup(TSL.renderGroup).onRenderUpdate((_, self) => self.value.copy(light[key]).multiplyScalar(light.intensity));
};

const trees = new Map();
function treeOf(source, defines) {
  const key = JSON.stringify(defines) + source;
  let t = trees.get(key);
  if (!t) trees.set(key, t = parse(preprocess(source, defines, c => SKIP.test(c))));
  return t;
}

const COMMON = '#include <common>', LIGHT = `struct ReflectedLight{vec3 directDiffuse;vec3 directSpecular;vec3 indirectDiffuse;vec3 indirectSpecular;};
struct IncidentLight{vec3 color;vec3 direction;bool visible;};
struct PhysicalMaterial{vec3 diffuseColor;vec3 diffuseContribution;vec3 specularColor;vec3 specularColorBlended;float roughness;float metalness;float specularF90;};
`;
const VERTEX_ONLY = { position: 'vec3', normal: 'vec3', uv: 'vec2', uv1: 'vec2', uv2: 'vec2', uv3: 'vec2' };

// The bones of a vertex as one matrix, for directions of its own such as a hair strand.
function skinMatrix(object) {
  const bones = TSL.referenceBuffer('skeleton.boneMatrices', 'mat4', object.skeleton.bones.length), index = attribute('skinIndex', 'uvec4'), weight = attribute('skinWeight', 'vec4');
  const sum = ['x', 'y', 'z', 'w'].map(k => bones.element(index[k]).mul(weight[k])).reduce((a, b) => a.add(b));
  return TSL.reference('bindMatrixInverse', 'mat4').mul(sum).mul(TSL.reference('bindMatrix', 'mat4'));
}

// One number from the list a batch keeps, by the place in the draw.
const entry = (list, at) => { const t = TSL.textureLoad(list), wide = TSL.int(TSL.textureSize(t, 0).x).toConst(); return float(TSL.textureLoad(list, TSL.ivec2(at.mod(wide), at.div(wide))).x); };
// The place of an entry of a batch: four texels, one per column, as in batching_pars_vertex.
const placeOf = (list, id) => { const wide = TSL.int(TSL.textureSize(TSL.textureLoad(list), 0).x).toConst(), at = TSL.int(id).mul(4).toConst(); return TSL.mat4(...[0, 1, 2, 3].map(i => TSL.textureLoad(list, TSL.ivec2(at.mod(wide).add(i), at.div(wide))))); };
const tintOf = (list, id) => { const wide = TSL.int(TSL.textureSize(TSL.textureLoad(list), 0).x).toConst(), at = TSL.int(id).toConst(); return TSL.textureLoad(list, TSL.ivec2(at.mod(wide), at.div(wide))); };

// The batch node of Three brings the list up to date before a draw. These meshes do without that node.
const updateDraws = builder => { const format = builder.renderer.backend.isWebGPUBackend ? 'merged' : 'multiDraw'; TSL.OnObjectUpdate(({ object, camera, material }) => object._updateDrawParameters(camera, object.geometry, material, format)); };

// Uniform objects of a material that borrows a shader built for another one.
const uniforms = new WeakMap();
function uniformsOf(material) {
  if (!uniforms.has(material)) {
    const s = { uniforms: {}, vertexShader: '', fragmentShader: '', defines: {} };
    material.onBeforeCompile(s, globalThis.__koopRenderer); // some patches ask which renderer it is
    uniforms.set(material, s.uniforms);
  }
  return uniforms.get(material);
}
const mapMatrix = m => { if (m?.matrixAutoUpdate) m.updateMatrix(); return m?.matrix; };

// each: several materials share this program with uniforms of their own.
export const portEach = (node, shader, material) => portPatched(node, shader, material, true);
export function portPatched(node, shader, material, each = false) {
  openMirror(material, shader);
  const U = shader.uniforms, own = {};
  uniforms.set(material, U);
  uniforms.set(node, U);
  const readMaterial = (key, type) => own[key] ||= { t: type, n: materialReference(key, type === 'vec3' ? 'color' : type) };
  const mapOf = key => own[key] ||= uniformOf('sampler2D', material, m => m[key]);
  const matrixOf = key => own[key + 'Transform'] ||= uniformOf('mat3', material, m => mapMatrix(m[key]));
  // The shadow pass draws with a material of its own, so uniforms are asked from this one there.
  let casting = false;
  const patched = (n, g) => { const size = g.array ? Number(g.size.v) : 0; return each && !casting ? own[n] ||= uniformOf(g.t, material, m => uniformsOf(m)[n]?.value, size) : uniformValue(g.t, U[n], size); };

  const shared = (n, g) => {
    if (g?.kind === 'uniform') {
      if (U[n]) return patched(n, g);
      if (MAPS.includes(n)) return mapOf(n);
      if (n.endsWith('Transform') && MAPS.includes(n.slice(0, -9))) return matrixOf(n.slice(0, -9));
    }
    switch (n) {
      case 'modelMatrix': return { t: 'mat4', n: modelWorldMatrix };
      case 'modelViewMatrix': return { t: 'mat4', n: modelViewMatrix };
      case 'viewMatrix': return { t: 'mat4', n: cameraViewMatrix };
      case 'projectionMatrix': return { t: 'mat4', n: cameraProjectionMatrix };
      case 'cameraPosition': return { t: 'vec3', n: cameraPosition };
      case 'isOrthographic': return { t: 'bool', lit: false };
      case 'normalMatrix': return { t: 'mat3', n: TSL.mat3(cameraViewMatrix).mul(TSL.modelNormalMatrix) };
      case 'mapTransform': case 'alphaMapTransform': case 'emissiveMapTransform': case 'roughnessMapTransform': case 'metalnessMapTransform': case 'normalMapTransform': case 'aoMapTransform': case 'lightMapTransform': return matrixOf(n.slice(0, -9));
    }
    return null;
  };

  // ---- vertex ----
  // A patch that cannot be read is drawn as the plain material and listed, never as a hole.
  let broken = false;
  const report = (e, on) => {
    broken = true;
    const name = [material.name || material.type, on?.object?.name].filter(Boolean).join(' of ');
    globalThis.__koopUnported?.set('broken ' + name + ' ' + e.message.slice(0, 60), 1);
    console.error('[webgpu] ' + name + ': ' + e.message);
  };
  // After the lights there is no way back to the plain material. A failing part is left out and listed.
  const orSkip = part => { if (!broken) try { part(); } catch (e) { report(e); } };
  const orPlain = (plain, own) => function (builder) {
    if (!broken) {
      try { return own.call(this, builder); } catch (e) {
        report(e, builder);
        restore(this);
      }
    }
    return plain.call(this, builder);
  };
  // Some patches nudge the finished clip position.
  const clip = /gl_Position(\.\w+)?\s*[-+*]?=/.test(shader.vertexShader) ? property('vec4', 'kgClip') : null;
  const setupPosition = node.setupPosition;
  // A mesh that only borrows the draw list of a batch: its shader looks up the entry and places the vertex alone.
  const loose = /getIndirectIndex\s*\(\s*gl_DrawID/.test(shader.vertexShader) && !shader.vertexShader.includes('#include <batching_vertex>');
  const vertexProgram = builder => {
    const defines = definesFor(material, builder), { geometry, object } = builder;
    // One node for the patch and for the transform. A second one would bind the same buffer again.
    const instance = object.isInstancedMesh && !object.isSkinnedMesh && !object.morphTexture ? TSL.referenceAttribute('instanceMatrix', 'mat4') : null;
    // Three places an instance that has its own shape or bones itself, but the patch may still read where it stands.
    let own = null;
    // Three's WebGL2 fallback declares small integers as int but feeds them as float, and then draws nothing.
    if (builder.renderer.backend.isWebGLBackend) {
      const typeOf = builder.getTypeFromAttribute;
      builder.getTypeFromAttribute = function (a) {
        const small = !a.normalized && /^(Ui|I)nt(8|16)/.test((a.kind || a.array)?.constructor.name);
        return small ? this.getTypeFromLength(a.itemSize) : typeOf.call(this, a);
      };
    }
    const color = defines.USE_COLOR_ALPHA ? 'vec4' : 'vec3';
    let skin = null, batchPlace = null;
    const program = new Program(treeOf(shader.vertexShader, defines), (n, g, args) => {
      if (VERTEX_ONLY[n]) return { t: VERTEX_ONLY[n], n: n.startsWith('uv') ? uv(+n[2] || 0) : attribute(n, VERTEX_ONLY[n]) };
      if (n === 'color') return { t: color, n: geometry.attributes.color && material.vertexColors ? attribute('color', color) : TSL[color](1) };
      if (n === 'instanceColor') return { t: 'vec3', n: vec3(TSL.referenceAttribute('instanceColor', 'vec3')) };
      if (n === 'instanceMatrix') return { t: 'mat4', n: instance || (own ||= object.isInstancedMesh ? TSL.referenceAttribute('instanceMatrix', 'mat4') : TSL.mat4(1)) };
      if (loose && n === 'getBatchingMatrix()') return { t: 'mat4', n: placeOf(object._matricesTexture, args[0].n) };
      if ((n === 'batchingMatrix' || n === 'getBatchingMatrix()') && object.isBatchedMesh) return batchPlace ||= { t: 'mat4', n: placeOf(object._matricesTexture, entry(object._indirectTexture, TSL.int(builder.getDrawIndex() === null ? TSL.instanceIndex : TSL.drawIndex))).toVar() };
      if (loose && n === 'gl_DrawID') return { t: 'int', n: TSL.int(builder.getDrawIndex() === null ? TSL.instanceIndex : TSL.drawIndex) };
      if (loose && n === 'getIndirectIndex()') return { t: 'float', n: entry(object._indirectTexture, args[0].n) };
      if (n === 'getIndirectIndex()') return { t: 'int', lit: 0 };
      // Read here and not from Three's batch node, which runs after the first lines of a patch.
      if (n === 'getBatchingColor()') return { t: 'vec4', n: object._colorsTexture ? tintOf(object._colorsTexture, entry(object._indirectTexture, TSL.int(builder.getDrawIndex() === null ? TSL.instanceIndex : TSL.drawIndex))) : vec4(vec3(batchColor), 1) };
      if (n === 'skinIndex' && object.isSkinnedMesh) return { t: 'vec4', n: vec4(attribute('skinIndex', 'uvec4')) };
      if (n === 'skinWeight' && object.isSkinnedMesh) return { t: 'vec4', n: attribute('skinWeight', 'vec4') };
      if (n === 'skinMatrix') return skin ||= { t: 'mat4', n: skinMatrix(object).toVar() };
      if (n === 'gl_DrawID') return { t: 'int', lit: 0 };
      if (n === 'gl_VertexID') return { t: 'int', n: TSL.int(TSL.vertexIndex) }; // in an indexed shape the number in the index, as in GLSL
      if (n === 'vViewPosition' || n === 'vNormal' || n === 'vFogDepth') return { t: n === 'vFogDepth' ? 'float' : 'vec3', drop: true, n: vec3(0) };
      if (n === 'gl_Position') return { t: 'vec4', n: clip };
      if (n === 'mvPosition') return { t: 'vec4', n: modelViewMatrix.mul(vec4(positionLocal, 1)) };
      if (n === 'worldPosition') return { t: 'vec4', n: modelWorldMatrix.mul(vec4(positionLocal, 1)) };
      return shared(n, g);
    });
    const [before, after] = cut(program.tree.functions.get('main')[0].body, 'project_vertex'), scope = program.scope(null);
    return { program, before, after, scope, instance };
  };
  node.setupPosition = orPlain(setupPosition, function (builder) {
    const { program, before, after, scope, instance } = vertexProgram(builder), { object } = builder;
    // Batch colours arrive with the batch matrix.
    // What reads the bones waits until Three has moved them for this frame.
    const late = loose ? [] : object.isBatchedMesh ? before.filter(s => mentions(s, 'vColor')) : object.isSkinnedMesh ? following(before, 'skinMatrix') : [];
    program.begin();
    program.run(before.filter(s => !late.includes(s)), scope);
    if (scope.has('transformed')) positionLocal.assign(scope.get('transformed').n);
    if (scope.has('objectNormal')) normalLocal.assign(scope.get('objectNormal').n);
    let position = positionLocal;
    if (instance) {
      positionLocal.assign(instance.mul(vec4(positionLocal, 1)).xyz);
      normalLocal.assign(TSL.transformNormal(normalLocal, instance));
    } else if (loose) updateDraws(builder);
    else position = setupPosition.call(this, builder);
    if (clip) clip.assign(cameraProjectionMatrix.mul(modelViewMatrix.mul(vec4(position, 1))));
    program.run([...late, ...after], scope);
    return position;
  });
  if (loose || shader.casts) {
    // Shadows use a plain material. Without this every entry of the list would be drawn at one spot.
    material.castShadowPositionNode = TSL.Fn((_, builder) => {
      casting = true;
      try {
        const { program, before, scope, instance } = vertexProgram(builder);
        program.begin();
        program.run(before, scope);
        const at = scope.get('transformed').n;
        return instance ? instance.mul(vec4(at, 1)).xyz : at;
      } finally { casting = false; }
    })();
    node.castShadowPositionNode = material.castShadowPositionNode;
  }
  if (clip) {
    const project = node.setupModelViewProjection;
    node.setupModelViewProjection = function (builder) { const usual = project.call(this, builder); return broken ? usual : clip; };
  }

  // ---- fragment ----
  const lights = node.lights === true && !material.isMeshBasicMaterial, before = { roughnessNode: node.roughnessNode, metalnessNode: node.metalnessNode, normalNode: node.normalNode, emissiveNode: node.emissiveNode, outputNode: node.outputNode, fog: node.fog };
  const restore = target => { for (const k in before) if (k in target) target[k] = before[k]; };
  const R = property('float', 'kgRough'), M = property('float', 'kgMetal'), E = property('vec3', 'kgEmissive'), Nv = property('vec3', 'kgNormal');
  if (lights) {
    if ('roughnessNode' in node && !material.isMeshLambertMaterial) { node.roughnessNode = R; node.metalnessNode = M; }
    node.normalNode = Nv;
    node.emissiveNode = E;
  }
  node.fog = false; // the fog chunk of the game runs below
  let program, scope, rest, usual;
  const ownLight = /#define\s+RE_Direct\s+(\w+)/.exec(shader.fragmentShader)?.[1];
  node.setupDiffuseColor = orPlain(node.setupDiffuseColor, function (builder) {
    const defines = definesFor(material, builder), found = lightsOf(builder), sheds = {}, environment = node.setupEnvironment(builder) || builder.environmentNode;
    program = new Program(treeOf(shader.fragmentShader.replace(COMMON, LIGHT + COMMON).replaceAll('gl_FragCoord.w', 'kgNear'), defines), (n, g, args) => {
      switch (n) {
        case 'BRDF_Lambert()': return { t: 'vec3', n: args[0].n.mul(1 / Math.PI) };
        case 'RE_Direct_Physical()': usual(args[0], args[6]); return { t: 'void' };
        case 'getIBLRadiance()': return { t: 'vec3', n: vec3(new MirrorNode(environment, ...args.map(a => a.n ?? float(a.lit)))) };
        case 'diffuse': return readMaterial('color', 'vec3');
        case 'opacity': case 'roughness': case 'metalness': case 'alphaTest': return readMaterial(n, 'float');
        case 'emissive': return own.glow ||= { t: 'vec3', n: vec3(materialReference('emissive', 'color').mul(materialReference('emissiveIntensity', 'float'))) };
        case 'normalScale': return readMaterial(n, 'vec2');
        case 'vViewPosition': return { t: 'vec3', n: positionView.negate() };
        case 'vNormal': return { t: 'vec3', n: defines.FLIP_SIDED ? normalViewGeometry.negate() : normalViewGeometry };
        case 'vFogDepth': return { t: 'float', n: positionView.z.negate() };
        case 'gl_FrontFacing': return { t: 'bool', n: frontFacing };
        case 'kgNear': return { t: 'float', n: positionView.z.negate().reciprocal() }; // one over the distance along the view
        case 'gl_FragCoord': return { t: 'vec4', n: vec4(screenCoordinate, 0, 1) };
        case 'fogColor': return uniformValue('vec3', fogSource(builder.scene, 'color'));
        case 'fogNear': case 'fogFar': case 'fogDensity': return uniformValue('float', fogSource(builder.scene, n[3].toLowerCase() + n.slice(4)));
        case 'directionalLights': return sheds.dir ||= shed('DirectionalLight', i => ({ direction: { t: 'vec3', n: TSL.lightTargetDirection(found.dir[i]) }, color: { t: 'vec3', n: vec3(lit(found.dir[i], 'color')) } }));
        case 'hemisphereLights': return sheds.hemi ||= shed('HemisphereLight', i => ({ direction: { t: 'vec3', n: cameraViewMatrix.transformDirection(TSL.lightPosition(found.hemi[i])) }, skyColor: { t: 'vec3', n: vec3(lit(found.hemi[i], 'color')) }, groundColor: { t: 'vec3', n: vec3(lit(found.hemi[i], 'groundColor')) } }));
      }
      return shared(n, g);
    }, !!builder.renderer.backend.isWebGPUBackend);
    scope = program.scope(null);
    const main = program.tree.functions.get('main')[0].body;
    const start = main.findIndex(s => s.k === 'part' && /^lights_\w+_fragment$/.test(s.n));
    const surface = lights && start >= 0 ? main.slice(0, start) : main;
    rest = lights && start >= 0 ? main.slice(start) : [];
    const end = lights ? surface : cutBefore(surface, 'gl_FragColor');
    program.begin();
    program.run(end, scope);
    if (!lights) rest = surface.slice(end.length);
    const v = n => scope.get(n)?.n;
    if (lights) {
      if (v('roughnessFactor')) R.assign(v('roughnessFactor'));
      if (v('metalnessFactor')) M.assign(v('metalnessFactor'));
      Nv.assign(v('normal') || normalViewGeometry);
      E.assign(v('totalEmissiveRadiance') || vec3(0));
    }
    diffuseColor.assign(v('diffuseColor'));
    if (!lights) diffuseColor.assign(vec4(v('outgoingLight') || v('diffuseColor').rgb, v('diffuseColor').a));
  });

  const setupLightingModel = node.setupLightingModel;
  if (lights) node.setupLightingModel = function (builder) {
    const model = setupLightingModel.call(this, builder);
    if (broken) return model;
    const [inside] = cutLate(rest), [direct, late] = cut(inside, 'lights_fragment_end');
    if (!model) return model;
    const start = model.start, indirect = model.indirect, light = model.direct;
    const [before, after] = cut(direct, 'lights_fragment_begin'), split = after.length > 0;
    // Written after a light: what the sun left on this point, with its shadow.
    const sun = { color: property('vec3', 'kgSunColor'), direction: property('vec3', 'kgSunDirection') };
    const usesSun = split && mentions(after, 'directLight');
    if (usesSun) {
      let first = true;
      model.direct = function (data, b) {
        if (first && data.lightNode?.light?.isDirectionalLight && data.lightNode.light.name !== 'far-shadow') {
          first = false;
          sun.color.assign(data.lightColor); sun.direction.assign(data.lightDirection);
          data = { ...data, lightColor: sun.color, lightDirection: sun.direction };
        }
        light.call(this, data, b);
      };
    }
    // A patch with a light formula of its own calls Three's from inside it, or not at all.
    if (ownLight) {
      const formula = program.tree.functions.get(ownLight)[0], standard = model.direct;
      model.direct = function (data, b) {
        const vec = n => ({ t: 'vec3', n: vec3(n) });
        usual = L => standard.call(this, { ...data, lightColor: L.f.color.n, lightDirection: L.f.direction.n }, b);
        reflected(b);
        orSkip(() => program.expand(formula, [{ t: 'IncidentLight', f: { color: vec(data.lightColor), direction: vec(data.lightDirection), visible: { t: 'bool', lit: true } } }, vec(positionView), vec(Nv), vec(TSL.positionViewDirection), vec(Nv), scope.get('material'), scope.get('reflectedLight')]));
      };
    }
    const reflected = b => scope.set('reflectedLight', { t: 'ReflectedLight', f: Object.fromEntries(Object.entries(b.context.reflectedLight).map(([k, n]) => [k, { t: 'vec3', n }])) });
    // Written between the lights and their use: the reflected sky.
    model.indirect = function (b) {
      for (const n of ['radiance', 'irradiance', 'iblIrradiance']) scope.set(n, { t: 'vec3', n: b.context[n] });
      if (split) {
        reflected(b);
        scope.set('directLight', { t: 'IncidentLight', f: { color: { t: 'vec3', n: sun.color }, direction: { t: 'vec3', n: sun.direction }, visible: { t: 'bool', lit: true } } });
      }
      orSkip(() => program.run(split ? after : direct, scope));
      // Three worked this out before the lights. A coat may have changed what is left for the layer below.
      if (split && changes(after, 'material') && this.singleScatteringDielectric) {
        this.singleScatteringDielectric.assign(vec3(0)); this.multiScatteringDielectric.assign(vec3(0));
        this.computeMultiscattering(this.singleScatteringDielectric, this.multiScatteringDielectric, TSL.specularF90, TSL.specularColor, this.iridescenceF0Dielectric);
      }
      indirect.call(this, b);
    };
    model.start = function (b) {
      if (split && isPhysical(material)) {
        scope.set('material', { t: 'PhysicalMaterial', f: { diffuseColor: { t: 'vec3', n: diffuseColor.rgb }, ...Object.fromEntries(['diffuseContribution', 'specularColor', 'specularColorBlended', 'roughness', 'metalness', 'specularF90'].map(k => [k, { t: /rough|metal|F90/.test(k) ? 'float' : 'vec3', n: TSL[k] }])) } });
        scope.set('geometryRoughness', { t: 'float', n: TSL.Fn(() => { const d = normalViewGeometry.dFdx().abs().max(normalViewGeometry.dFdy().abs()); return d.x.max(d.y).max(d.z); })() });
      }
      if (split) {
        scope.set('geometryViewDir', { t: 'vec3', n: TSL.positionViewDirection });
        orSkip(() => program.run(before, scope));
      }
      start.call(this, b);
      reflected(b);
      orSkip(() => program.run(late, scope));
      // The outer material adds this after the lights.
      emissive.assign(scope.get('totalEmissiveRadiance').n);
    };
    return model;
  };

  // Last: opacity changes, then the fog the game defines for every material.
  node.outputNode = TSL.Fn(() => {
    const color = output.toVar();
    if (lights) rest = cutLate(rest)[1];
    const inner = program.scope(scope);
    inner.set('outgoingLight', { t: 'vec3', n: color.rgb });
    inner.set('gl_FragColor', { t: 'vec4', n: color });
    orSkip(() => program.run(rest, inner));
    return color.max(0);
  })();
}

// Statements up to the line that writes the picture, or up to the sum of the lights.
const mentions = (s, name) => { let hit = false; const look = x => { if (!x || typeof x !== 'object' || hit) return; if (x.k === 'id' && x.n === name) hit = true; else Object.values(x).forEach(look); }; look(s); return hit; };
const changes = (list, name) => { let hit = false; const look = x => { if (!x || typeof x !== 'object' || hit) return; if (x.k === 'set') { let l = x.l; while (l.o) l = l.o; if (l.n === name) hit = true; } Object.values(x).forEach(look); }; look(list); return hit; };
// Statements that use a name, or anything they fill in.
const following = (list, name) => { const names = new Set([name]); return list.filter(s => { const hit = [...names].some(n => mentions(s, n)); if (hit) { if (s.k === 'let') for (const v of s.vars) names.add(v.n); if (s.k === 'do' && s.e.k === 'set') { let l = s.e.l; while (l.o) l = l.o; names.add(l.n); } } return hit; }); };
const isPhysical = m => m.isMeshStandardMaterial === true;
const cutBefore = (list, name) => { const i = list.findIndex(s => mentions(s, name)); return i < 0 ? list : list.slice(0, i); };
function cutLate(list) {
  const sum = list.findIndex(s => s.k === 'let' && ['totalDiffuse', 'outgoingLight'].includes(s.vars[0].n)), inside = sum < 0 ? list : list.slice(0, sum);
  const out = list.findIndex(s => mentions(s, 'gl_FragColor'));
  // Alpha is settled just before the picture is written.
  const alpha = list.findIndex((s, i) => i > sum && s.k === 'do' && mentions(s, 'diffuseColor'));
  return [inside, out < 0 ? [] : list.slice(alpha > 0 && alpha < out ? alpha : out)];
}
const shed = (t, make) => ({ t, item: i => { const f = make(i.lit ?? 0); return { t, f }; } });
const fogs = new WeakMap();
const fogSource = (scene, key) => { let f = fogs.get(scene); if (!f) fogs.set(scene, f = {}); return f[key] ||= { get value() { return scene.fog?.[key]; } }; };
