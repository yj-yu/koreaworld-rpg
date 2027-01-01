// The glow around lamps for the WebGPU backend: BloomNode of Three r187 (three/addons/tsl/display/BloomNode.js, MIT,
// Three.js authors) as raw passes, with the same steps, weights, sizes and numbers. BloomNode draws each of its twelve
// steps as a picture of its own, with an encoder, a submit and values to send. Here all steps share one encoder, a blur
// step has no value to send, and bind groups live until the size changes. The WebGL 2 backend keeps BloomNode.
import { HalfFloatType, Node, NodeUpdateType, RenderTarget, Vector2 } from 'three/webgpu';
import { passTexture, uniform } from 'three/tsl';

const KERNELS = [6, 10, 14, 18, 22], FACTORS = [1, .8, .6, .4, .2], canvas = new Vector2();

const corners = `
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(f32(i & 1u) * 4. - 1., f32(i >> 1u) * 4. - 1., 0., 1.); }`;
const look = `struct Look { threshold: f32, smoothWidth: f32, strength: f32, radius: f32, size: vec2f }
@group(0) @binding(0) var<uniform> look: Look;
@group(0) @binding(1) var smoothly: sampler;`;

// Only what is brighter than the threshold.
const brightest = `${look}
@group(0) @binding(2) var image: texture_2d<f32>;
${corners}
@fragment fn fs(@builtin(position) p: vec4f) -> @location(0) vec4f {
  let c = textureSampleLevel(image, smoothly, p.xy / look.size, 0.);
  return mix(vec4f(0.), c, smoothstep(look.threshold, look.threshold + look.smoothWidth, dot(c.rgb, vec3f(.2126, .7152, .0722))));
}`;

// One blur step. Two neighbouring texels come with one linear tap between them. HALF is 2 where the source is twice as
// large as the target.
function blur(radius) {
  const weight = i => i < radius ? .39894 * Math.exp(-.5 * i * i / (radius / 3) ** 2) / (radius / 3) : 0, taps = [];
  for (let i = 1; i < radius; i += 2) { const w = weight(i) + weight(i + 1); taps.push([(i * weight(i) + (i + 1) * weight(i + 1)) / w, w]); }
  const tap = at => `textureSampleLevel(image, smoothly, ${at}, 0.).rgb`;
  return `override HALF: u32; override DOWN: bool;
@group(0) @binding(0) var smoothly: sampler;
@group(0) @binding(1) var image: texture_2d<f32>;
${corners}
@fragment fn fs(@builtin(position) p: vec4f) -> @location(0) vec4f {
  let texel = 1. / vec2f(max(textureDimensions(image) / HALF, vec2u(1u)));
  let at = p.xy * texel; let step = select(vec2f(texel.x, 0.), vec2f(0., texel.y), DOWN);
  var sum = ${tap('at')} * ${weight(0)};
${taps.map(([o, w]) => `  sum += (${tap(`at + step * ${o}`)} + ${tap(`at - step * ${o}`)}) * ${w};`).join('\n')}
  return vec4f(sum, 1.);
}`;
}

const together = `${look}
${KERNELS.map((_, i) => `@group(0) @binding(${i + 2}) var blur${i}: texture_2d<f32>;`).join('\n')}
${corners}
@fragment fn fs(@builtin(position) p: vec4f) -> @location(0) vec4f {
  let at = p.xy / look.size; var sum = vec4f(0.);
${FACTORS.map((f, i) => `  sum += mix(${f}, 1.2 - ${f}, look.radius) * textureSampleLevel(blur${i}, smoothly, at, 0.);`).join('\n')}
  return sum * look.strength;
}`;

// Rooms and halls have a chain of their own. The shaders are the same for all of them.
const kits = new WeakMap();
function kitOf(device) {
  let k = kits.get(device);
  if (k) return k;
  const layout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.FRAGMENT, sampler: {} }, { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: {} }] });
  const shader = (label, code) => device.createShaderModule({ label, code });
  const draw = (module, layout = 'auto', constants = {}) => device.createRenderPipeline({ label: module.label, layout, vertex: { module }, fragment: { module, constants, targets: [{ format: 'rgba16float' }] } });
  const shared = device.createPipelineLayout({ bindGroupLayouts: [layout] });
  k = {
    layout, sampler: device.createSampler({ magFilter: 'linear', minFilter: 'linear' }),
    brightest: draw(shader('bloom.bright', brightest)), together: draw(shader('bloom.together', together)),
    blurs: KERNELS.map((radius, i) => { const module = shader('bloom.blur ' + i, blur(radius)); return [0, 1].map(down => draw(module, shared, { HALF: i && !down ? 2 : 1, DOWN: down })); }),
  };
  kits.set(device, k);
  return k;
}

class Glow extends Node {
  static get type() { return 'Glow'; }
  constructor(image, strength, radius, threshold) {
    super('vec4');
    this.updateBeforeType = NodeUpdateType.FRAME;
    Object.assign(this, { image, strength, threshold, radius: uniform(radius), smoothWidth: uniform(.01), scale: .5, own: [], from: new WeakMap() });
    this.values = new Float32Array(6); this.sent = new Float32Array(6);
    // Three owns the result, so that the last step reads it like any other texture.
    this.result = new RenderTarget(1, 1, { depthBuffer: false, type: HalfFloatType });
    this.result.texture.name = 'light.bloom';
    this.textureNode = passTexture(this, this.result.texture);
  }
  getTextureNode() { return this.textureNode; }
  setResolutionScale(scale) { this.scale = scale; }
  setup(builder) { this.image.build(builder); return this.textureNode; }
  group(pipeline, textures) {
    const { sampler } = kitOf(this.device);
    return this.device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [{ buffer: this.look }, sampler, ...textures].map((resource, binding) => ({ binding, resource })) });
  }
  // All textures and what reads them. passes is the list of [name, pipeline, group, target] after the first step.
  resize(renderer, w, h) {
    const { device } = this, kit = kitOf(device), views = [];
    for (const t of this.own) t.destroy();
    this.own = [];
    const make = (label, w, h) => {
      const t = device.createTexture({ label: 'bloom.' + label, size: [w, h], format: 'rgba16float', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
      this.own.push(t); return t.createView();
    };
    this.result.setSize(w, h); renderer.initRenderTarget(this.result);
    const result = renderer.backend.get(this.result.texture).texture.createView();
    const read = view => device.createBindGroup({ layout: kit.layout, entries: [{ binding: 0, resource: kit.sampler }, { binding: 1, resource: view }] });
    // The first level goes to the result and back, as the bright parts and the first row are read only once.
    let source = this.bright = make('0', w, h);
    this.passes = [];
    kit.blurs.forEach(([across, down], i) => {
      const width = Math.max(1, w >> i), height = Math.max(1, h >> i), row = i ? make(i + ' across', width, height) : result, whole = i ? make('' + i, width, height) : source;
      this.passes.push(['bloom.across ' + i, across, read(source), row], ['bloom.down ' + i, down, read(row), whole]);
      views.push(source = whole);
    });
    this.passes.push(['bloom.together', kit.together, this.group(kit.together, views), result]);
  }
  updateBefore({ renderer }) {
    const { backend } = renderer, device = this.device = backend.device, kit = kitOf(device), { values, sent } = this;
    this.look ||= device.createBuffer({ label: 'bloom.look', size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    renderer.getDrawingBufferSize(canvas);
    const w = Math.max(1, Math.floor(canvas.x * this.scale)), h = Math.max(1, Math.floor(canvas.y * this.scale));
    if (w !== values[4] || h !== values[5]) this.resize(renderer, w, h);
    [this.threshold, this.smoothWidth, this.strength, this.radius].forEach((u, i) => { values[i] = u.value; });
    values[4] = w; values[5] = h;
    if (values.some((v, i) => v !== sent[i])) { sent.set(values); device.queue.writeBuffer(this.look, 0, values); }
    // The picture comes in two textures by turns, see temporal.js.
    const image = backend.get(this.image.value).texture;
    let first = this.from.get(image);
    if (!first) this.from.set(image, first = this.group(kit.brightest, [image.createView()]));
    const encoder = device.createCommandEncoder({ label: 'bloom' });
    const draw = ([label, pipeline, group, view]) => {
      const pass = encoder.beginRenderPass({ label, colorAttachments: [{ view, loadOp: 'clear', storeOp: 'store' }] });
      pass.setPipeline(pipeline); pass.setBindGroup(0, group); pass.draw(3); pass.end();
    };
    draw(['bloom.bright', kit.brightest, first, this.bright]);
    this.passes.forEach(draw);
    device.queue.submit([encoder.finish()]);
  }
  dispose() { super.dispose(); this.result.dispose(); for (const t of this.own) t.destroy(); this.look?.destroy(); }
}

// Takes what bloom() of BloomNode takes.
export const bloom = (image, strength, radius, threshold) => new Glow(image, strength, radius, threshold);
