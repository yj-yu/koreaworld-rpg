// Runs a whole ShaderMaterial of the game from its own GLSL text: attributes, varyings, main() of both stages.
// The river is far too long to keep a second copy of, and dozens of small lights and mists need nothing special.
// The text is read when the shader is built, because the game may still edit it after making the material.
import * as TSL from 'three/tsl';
import { CubeTexture, DataTexture, Vector2, Vector3, Vector4, WebGPUCoordinateSystem } from 'three/webgpu';
import { ShaderChunk } from 'three/src/renderers/shaders/ShaderChunk.js';
import { pointScale } from './sky-points.js';
import { Shader, parse, val } from './glsl-to-tsl.js';
import { screenShader } from '../light/display.js';

const { Fn, attribute, cubeTexture, float, reference, referenceAttribute, uniformArray, varyingProperty, vec2, vec3, vec4 } = TSL;
const SIZE = { float: 1, vec2: 2, vec3: 3, vec4: 4 }, VECTOR = { vec2: Vector2, vec3: Vector3, vec4: Vector4 };

// Uniform arrays arrive as vectors, colours or one flat list. Pad them into a buffer again at every render.
function arrayNode(u, type, size) {
  const n = SIZE[type], items = Array.from({ length: size }, () => type === 'float' ? 0 : new VECTOR[type]());
  const node = uniformArray(items, type), update = node.update.bind(node);
  const read = () => {
    const v = u.value; if (!v) return;
    for (let i = 0; i < size; i++) {
      const e = v[i];
      if (typeof e === 'number' || e === undefined) { if (n === 1) items[i] = e ?? 0; else if (v.length >= (i + 1) * n) items[i].fromArray(v, i * n); }
      else if (e.isColor) items[i].set(e.r, e.g, e.b);
      else items[i].copy(e);
    }
  };
  node.update = frame => { read(); return update(frame); };
  read();
  return { t: type + '[]', of: type, n: node };
}
// The sky probe, which arrives later. It is rendered, so WebGL needs no mirrored x. WebGPU always does.
let noSky;
function cubeNode(u) {
  if (!noSky) {
    const face = () => Object.assign(new DataTexture(new Uint8Array(4), 1, 1), { needsUpdate: true });
    noSky = Object.assign(new CubeTexture([face(), face(), face(), face(), face(), face()]), { needsUpdate: true });
  }
  const node = cubeTexture(noSky, vec3(0, 1, 0));
  node.setupUV = (builder, at) => builder.renderer.coordinateSystem === WebGPUCoordinateSystem ? vec3(at.x.negate(), at.yz) : at;
  Object.defineProperty(node, 'value', { get: () => u.value || noSky, set() {} });
  return node;
}
// Three's own chunks that matter here. Tone mapping and the output colour space run once at the end of the frame.
const include = text => text.replace(/^[ \t]*#include\s*<(\w+)>/gm, (_, k) => k.startsWith('fog_') ? ShaderChunk[k] : '');
// Written out: a macro with an argument, and a matrix made from one number, which WGSL does not have.
const inline = text => text.replace(/\blinearToOutputTexel\b/g, 'vec4').replace(/\bmat2\(1\.0?\)/g, 'mat2(1.,0.,0.,1.)').replace(/^[ \t]*#define\s+(\w+)\(x\)\s+clamp\(x,\s*0\.,\s*1\.\)\s*$/gm, '#define $1 saturate');

function camera() {
  return { cameraPosition: val(TSL.cameraPosition, 'vec3'), viewMatrix: val(TSL.cameraViewMatrix, 'mat4'), projectionMatrix: val(TSL.cameraProjectionMatrix, 'mat4') };
}
function stage(material, builder, text, macros, inputs) {
  const g = parse(inline(include(text)), macros), main = g.functions.get('main')[0];
  for (const [name, v] of g.varyings) if (!(name in inputs)) inputs[name] = v.attribute ? () => attributeOf(name, v.type, builder) : () => v.size ? listOf(name, v) : val(varyingProperty(v.type, 'g_' + name), v.type);
  for (const [name, type] of [['fogColor', 'color'], ['fogNear', 'float'], ['fogFar', 'float'], ['fogDensity', 'float']]) {
    const fog = builder.scene.fog; if (!fog || !g.uniforms.has(name)) continue;
    g.uniforms.delete(name); inputs[name] = val(reference(name === 'fogColor' ? 'color' : name[3].toLowerCase() + name.slice(4), type, fog), type === 'color' ? 'vec3' : 'float');
  }
  const shader = new Shader(g, material.uniforms, inputs);
  for (const [name, { type, size }] of g.uniforms) {
    const u = material.uniforms[name] ||= { value: null };
    if (size) shader.root.vars.set(name, arrayNode(u, type, size));
    else if (type === 'samplerCube') shader.root.vars.set(name, val(cubeNode(u), type));
  }
  return { shader, main };
}
// A varying that is a list, such as the joints of a citizen's shadow under a street lamp (public/npc/lamp-shade.js).
function listOf(name, { type, size }) {
  const items = Array.from({ length: size }, (_, i) => val(varyingProperty(type, `g_${name}_${i}`), type));
  return { t: type + '[]', list: i => items[i] || (() => { throw Error('GLSL: index of varying ' + name); })() };
}
function attributeOf(name, type, builder) {
  return val(builder.hasGeometryAttribute(name) ? attribute(name, type) : TSL[type](float(0)), type);
}
const macrosOf = (material, builder) => {
  const m = new Map(Object.entries(material.defines || {}).filter(([, v]) => v !== false).map(([k, v]) => [k, v === '' ? [] : [String(v)]]));
  const { object, scene } = builder;
  if (object.isInstancedMesh) { m.set('USE_INSTANCING', []); if (object.instanceColor) m.set('USE_INSTANCING_COLOR', []); }
  if (material.fog && scene.fog) m.set('USE_FOG', []);
  if (material.vertexColors) m.set('USE_COLOR', []);
  return m;
};

// options.vertex replaces the vertex text by a function (builder) => clip position. options.prepare runs before a build.
// onError(e) is told about text this cannot run. Such a material draws nothing, never something wrong.
// options.light: the text writes light already, although it leaves out Three's tone mapping.
export function portText(material, { vertex, prepare, light = false, onError = e => { throw e; } } = {}) {
  // gl_FragCoord.w is one over the distance along the view.
  const away = /gl_FragCoord\s*\.\s*w/.test(material.fragmentShader) ? varyingProperty('float', 'g_away') : null;
  // Such a text multiplies its colour by the cover itself, unless it asks Three to (premultipliedAlpha). Once more leaves spray and smoke too faint.
  if (!/#include\s*<premultiplied_alpha_fragment>/.test(material.fragmentShader)) material.setupPremultipliedAlpha = (builder, colour) => colour;
  const guard = (body, nothing) => Fn((_, builder) => { try { prepare?.(builder); return body(builder); } catch (e) { onError(e); return nothing(); } })();
  material.vertexNode = guard(builder => {
    if (vertex) return vertex(builder);
    const point = builder.hasGeometryAttribute('pointAt'), position = vec4(2, 2, 2, 1).toVar(), size = float(1).toVar();
    const { shader, main } = stage(material, builder, material.vertexShader, macrosOf(material, builder), {
      ...camera(), modelMatrix: val(TSL.modelWorldMatrix, 'mat4'), modelViewMatrix: val(TSL.modelViewMatrix, 'mat4'), 
      normalMatrix: val(TSL.mat3(TSL.cameraViewMatrix).mul(TSL.modelNormalMatrix), 'mat3'), // into the camera's view, as in GLSL
      position: point ? attributeOf('pointAt', 'vec3', builder) : val(TSL.positionGeometry, 'vec3'),
      normal: () => attributeOf('normal', 'vec3', builder), uv: () => attributeOf('uv', 'vec2', builder), color: () => attributeOf('color', 'vec3', builder),
      instanceMatrix: () => val(referenceAttribute('instanceMatrix', 'mat4'), 'mat4'), instanceColor: () => val(referenceAttribute('instanceColor', 'vec3'), 'vec3'),
      gl_Position: val(position, 'vec4'), gl_PointSize: val(size, 'float'),
    });
    shader.body(main.body, shader.scope(), null);
    if (point) position.assign(vec4(position.xy.add(TSL.positionGeometry.xy.mul(size).mul(pointScale).mul(2).div(TSL.viewportSize).mul(position.w)), position.zw));
    away?.assign(position.w);
    return position;
  }, () => vec4(2, 2, 2, 1));
  // userData.lone: GLSL that is above .5 where the shader draws something that moves by itself, such as the lens of a car lamp.
  // The step that joins several frames would take it for a fault of one frame and wipe it out (light/motion.js).
  const { lone } = material.userData;
  if (lone) material.airborneNode = guard(builder => {
    const said = vec4(0).toVar(), { shader, main } = stage(material, builder, lone, macrosOf(material, builder), { gl_FragColor: val(said, 'vec4') });
    shader.body(main.body, shader.scope(), null);
    return said.x;
  }, () => float(0));
  material.fragmentNode = guard(builder => {
    const colour = vec4(0, 0, 0, 1).toVar(), depth = material.fragmentShader.includes('gl_FragDepth') ? float(1).toVar() : null;
    const { shader, main } = stage(material, builder, material.fragmentShader, macrosOf(material, builder), {
      ...camera(), gl_FragColor: val(colour, 'vec4'), gl_FrontFacing: () => val(TSL.frontFacing, 'bool'),
      gl_PointCoord: () => val(vec2(TSL.uv().x, TSL.uv().y.oneMinus()), 'vec2'),
      gl_FragCoord: () => val(vec4(TSL.screenCoordinate.x, TSL.screenSize.y.sub(TSL.screenCoordinate.y), 0, away ? away.reciprocal() : 1), 'vec4'),
      ...depth && { gl_FragDepth: val(depth, 'float') },
    });
    shader.body(main.body, shader.scope(), null);
    if (depth) TSL.depth.assign(depth);
    if (light || /#include\s*<tonemapping_fragment>/.test(material.fragmentShader)) return colour;
    return screenShader(builder, colour, material, !/linearToOutputTexel|<colorspace_fragment>/.test(material.fragmentShader));
  }, () => vec4(0));
}
export { arrayNode };
