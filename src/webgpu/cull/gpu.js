// The device side of the cluster store: compute pipelines, per-view buffers and the pass order.
// Raw WebGPU rather than TSL compute: prefix sums, a dispatch and a draw that read the same
// argument buffer, and a depth pass over borrowed index buffers have no short form in Three r187.
import { Frustum, Matrix4, Vector2, WebGPUCoordinateSystem } from 'three/webgpu';
import * as wgsl from './shaders.js';

const { BLOCK, PYRAMID_W, PYRAMID_H, LEVELS } = wgsl;
const matrix = new Matrix4(), steady = new Matrix4(), frustum = new Frustum(), size = new Vector2();
// A camera that stopped drawing gives its buffers back after this many culls of other views.
const IDLE = 900;

export class CullGPU {
  constructor(renderer) {
    const device = this.device = renderer.backend.device, U = GPUBufferUsage;
    this.renderer = renderer;
    const compute = (name, code, constants) => device.createComputePipeline({ label: name, layout: 'auto', compute: { module: device.createShaderModule({ label: name, code }), constants } });
    this.choose = compute('cull.choose', wgsl.choose); this.add = compute('cull.add', wgsl.add);
    this.list = compute('cull.list', wgsl.list); this.write = compute('cull.write', wgsl.write);
    this.first = compute('cull.farthest', wgsl.first);
    let texels = 0;
    for (let l = 0; l < LEVELS; l++) texels += (PYRAMID_W >> l) * (PYRAMID_H >> l);
    this.pyramid = device.createBuffer({ label: 'cull.pyramid', size: texels * 4, usage: U.STORAGE });
    this.reduce = [];
    for (let l = 1; l < LEVELS; l++) {
      const pipeline = compute('cull.farthest ' + l, wgsl.reduce, { LEVEL: l });
      this.reduce.push([pipeline, this.bind(pipeline, { 1: this.pyramid })]);
    }
    const module = device.createShaderModule({ label: 'cull.depth', code: wgsl.depth });
    // Both kinds share one explicit layout, so one bind group serves them.
    this.depthLayout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX, buffer: {} }] });
    const depth = cullMode => device.createRenderPipeline({
      label: 'cull.depth', layout: device.createPipelineLayout({ bindGroupLayouts: [this.depthLayout] }),
      vertex: { module, buffers: [{ arrayStride: 12, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }] }] },
      primitive: { cullMode }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'greater' },
    });
    this.depth = { front: depth('back'), double: depth('none') };
    this.views = new Map();
    this.clock = 0;
    this.passes = 0;
  }
  buffer(label, bytes, usage) { return this.device.createBuffer({ label: 'cull.' + label, size: Math.max(16, Math.ceil(bytes / 4) * 4), usage }); }
  bind(pipeline, buffers) {
    return this.device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: Object.entries(buffers).map(([binding, b]) => ({ binding: +binding, resource: b.createView ? b.createView() : { buffer: b } })) });
  }
  // Buffers every view of one page uses in turn. remake(old, make) also copies what the old one held.
  sizePage(page, remake) {
    const S = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST;
    this.forget(page);
    page.clusterBuffer = remake(page.clusterBuffer, () => this.buffer('clusters', page.clusterCap * wgsl.CLUSTER_BYTES, S | GPUBufferUsage.COPY_SRC));
    page.rangeBuffer ||= this.buffer('ranges', page.rangeCap * wgsl.RANGE_BYTES, S);
    page.local = this.buffer('local', page.clusterCap * 16, S);
    page.blocks = this.buffer('blocks', Math.ceil(page.clusterCap / BLOCK) * 8, S);
    page.entries = this.buffer('list', page.clusterCap * 8, S);
  }
  // Lists that are filled again by the next cull.
  forget(page) {
    for (const v of this.views.values()) this.drop(v, page);
    for (const k of ['local', 'blocks', 'entries']) page[k]?.destroy();
  }
  removePage(page) { this.forget(page); page.clusterBuffer.destroy(); page.rangeBuffer.destroy(); }
  view(camera) {
    let v = this.views.get(camera);
    if (!v) {
      const uniform = () => this.buffer('view', wgsl.VIEW_BYTES, GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST);
      const data = new ArrayBuffer(wgsl.VIEW_BYTES);
      this.views.set(camera, v = { pages: new Map(), main: uniform(), occluders: uniform(), F: new Float32Array(data), U: new Uint32Array(data), last: new Float32Array(20), shifts: new Set(), revision: -1, settle: 0, born: this.clock });
      v.depthGroup = this.device.createBindGroup({ layout: this.depthLayout, entries: [{ binding: 0, resource: { buffer: v.occluders } }] });
    }
    v.used = this.clock;
    return v;
  }
  // The index and argument buffers one camera draws a page with.
  pageView(view, page) {
    let p = view.pages.get(page);
    if (p) return p;
    const U = GPUBufferUsage;
    p = {
      index: this.buffer('index', page.indexCap * 4, U.INDEX | U.STORAGE | U.COPY_SRC),
      args: this.buffer('args', wgsl.ARGS_BYTES, U.INDIRECT | U.STORAGE | U.COPY_SRC),
      // The cover and the wall are drawn in one pass. Safari before 27.3 can hang the graphics chip when a pass takes two
      // indirect draws from one buffer (WebKit bug 321876), so the cover reads a copy.
      coverArgs: page.covers ? this.buffer('cover args', 20, U.INDIRECT | U.COPY_DST) : null,
      seen: this.buffer('seen', page.clusterCap * 4, U.STORAGE),
    };
    const choose = uniform => this.bind(this.choose, { 0: uniform, 1: page.clusterBuffer, 2: page.rangeBuffer, 3: p.seen, 4: page.local, 5: page.blocks, 6: this.pyramid });
    p.chooseMain = choose(view.main); p.chooseOccluders = choose(view.occluders);
    p.add = this.bind(this.add, { 0: page.blocks, 1: p.args });
    p.list = this.bind(this.list, { 0: page.local, 1: page.blocks, 2: page.entries });
    p.write = this.bind(this.write, { 0: page.entries, 1: page.clusterBuffer, 2: page.rangeBuffer, 3: page.source, 4: p.index });
    page.wrap(p);
    view.pages.set(page, p);
    return p;
  }
  drop(view, page) {
    const p = view.pages.get(page);
    if (!p) return;
    page.unwrap(p);
    for (const b of [p.index, p.args, p.coverArgs, p.seen]) b?.destroy();
    view.pages.delete(page);
  }

  run(encoder, view, pages, group) {
    // cull.add sums every block, also those past the last used cluster.
    for (const page of pages) encoder.clearBuffer(page.blocks);
    const pass = encoder.beginComputePass({ label: 'cull ' + group });
    const each = (pipeline, fn) => { pass.setPipeline(pipeline); for (const page of pages) fn(page, view.pages.get(page)); };
    each(this.choose, (page, p) => { pass.setBindGroup(0, p[group]); pass.dispatchWorkgroups(Math.ceil(page.clusterTop / BLOCK)); });
    each(this.add, (page, p) => { pass.setBindGroup(0, p.add); pass.dispatchWorkgroups(1); });
    each(this.list, (page, p) => { pass.setBindGroup(0, p.list); pass.dispatchWorkgroups(Math.ceil(page.clusterTop / BLOCK)); });
    each(this.write, (page, p) => { pass.setBindGroup(0, p.write); pass.dispatchWorkgroupsIndirect(p.args, wgsl.DISPATCH_AT); });
    pass.end();
  }
  resizeDepth(w, h) {
    if (this.w === w && this.h === h) return;
    this.w = w; this.h = h;
    this.target?.destroy();
    this.target = this.device.createTexture({ label: 'cull.depth', size: [w, h], format: 'depth32float', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
    this.firstGroup = this.bind(this.first, { 0: this.target, 1: this.pyramid });
  }

  // Chooses the clusters of every page for one camera. Runs before Three opens its render pass.
  cull(camera, pages, { shadow, revision, target, options }) {
    this.clock++;
    const view = this.view(camera), live = pages.filter(p => p.clusterTop && p.ranges.size && (!shadow || p.casts));
    if (!live.length) return;
    for (const p of live) this.pageView(view, p);
    if (target) size.set(target.width, target.height); else this.renderer.getDrawingBufferSize(size);
    const perspective = !!camera.isPerspectiveCamera, on = options.enabled;
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    // A one-off camera is drawn once. Its occluder pass would cost more than it saves.
    const occlude = on && options.occlusion && perspective && !shadow && !camera.isArrayCamera && view.born !== this.clock;
    // light/temporal.js shifts the lens by another part of a pixel in every frame. That does not count as a move.
    const { F, U, last, shifts } = view, e = matrix.elements, lens = camera.view;
    const shifted = !!lens?.enabled && lens.width === lens.fullWidth && lens.height === lens.fullHeight, dx = shifted ? lens.offsetX : 0, dy = shifted ? lens.offsetY : 0;
    if (shifted) {
      steady.copy(camera.projectionMatrix);
      steady.elements[8] -= 2 * dx / lens.width; steady.elements[9] += 2 * dy / lens.height;
      steady.multiply(camera.matrixWorldInverse);
    } else steady.copy(matrix);
    const key = [size.x, size.y, +on, +occlude];
    let same = view.revision === revision && view.pageCount === live.length;
    // last holds floats, and taking the shift out leaves a rest in the last digits.
    for (let i = 0; same && i < 16; i++) same = Math.abs(last[i] - steady.elements[i]) <= 1e-7 * (1 + Math.abs(last[i]));
    for (let i = 0; same && i < 4; i++) same = last[16 + i] === key[i];
    // The snapped sun and a parked camera keep their lists. Occlusion needs two more
    // frames after a change, because occluders are those seen in the frame before.
    view.settle = same ? view.settle + 1 : 0;
    const settled = view.settle - (occlude ? 2 : 0), shift = dx + ' ' + dy;
    if (settled <= 0) shifts.clear();
    // Each shift of the lens looks past other edges. The clusters add up over all shifts, then the lists hold for every one.
    if (shifts.has(shift)) return;
    shifts.add(shift);
    last.set(steady.elements); last.set(key, 16); view.revision = revision; view.pageCount = live.length;

    F.set(e);
    F.fill(0, 16, 40);
    if (on) frustum.setFromProjectionMatrix(matrix, WebGPUCoordinateSystem, camera.reversedDepth).planes.forEach((p, i) => { F.set([p.normal.x, p.normal.y, p.normal.z, p.constant], 16 + i * 4); });
    F[40] = on && perspective ? camera.near : 0; F[41] = options.tiny; F[42] = options.bigOccluder; F[43] = 0;
    if (occlude) {
      // Two pixels more on every side, on the same pixel grid: multisampling looks past the outermost pixel centres.
      for (let i = 0; i < 16; i += 4) { F[i] *= size.x / (size.x + 4); F[i + 1] *= size.y / (size.y + 4); }
      size.addScalar(4);
    }
    F[44] = size.x; F[45] = size.y; U[47] = shadow ? 3 : 1;
    const { queue } = this.device;
    U[46] = (occlude ? wgsl.TEST_DEPTH : 0) | (occlude || shifted ? wgsl.KEEP_SEEN : 0) | (settled > 0 ? wgsl.ADD_SEEN : 0) | (options.tiny ? wgsl.SKIP_TINY : 0);
    queue.writeBuffer(view.main, 0, F);
    const encoder = this.device.createCommandEncoder({ label: 'cull' });
    if (occlude) {
      U[46] = wgsl.OCCLUDERS; queue.writeBuffer(view.occluders, 0, F);
      const solid = live.filter(p => p.solid), k = options.depthScale;
      this.resizeDepth(Math.max(PYRAMID_W / 2, Math.ceil(size.x * k)), Math.max(PYRAMID_H / 2, Math.ceil(size.y * k)));
      if (solid.length) this.run(encoder, view, solid, 'chooseOccluders');
      const pass = encoder.beginRenderPass({ label: 'cull.depth', colorAttachments: [], depthStencilAttachment: { view: this.target.createView(), depthClearValue: 0, depthLoadOp: 'clear', depthStoreOp: 'store' } });
      pass.setBindGroup(0, view.depthGroup);
      for (const page of solid) {
        const p = view.pages.get(page);
        pass.setPipeline(this.depth[page.doubleSided ? 'double' : 'front']);
        pass.setVertexBuffer(0, page.positions); pass.setIndexBuffer(p.index, 'uint32');
        pass.drawIndexedIndirect(p.args, 0);
      }
      pass.end();
      const far = encoder.beginComputePass({ label: 'cull.farthest' });
      far.setPipeline(this.first); far.setBindGroup(0, this.firstGroup); far.dispatchWorkgroups(PYRAMID_W / 8, PYRAMID_H / 8);
      this.reduce.forEach(([pipeline, group], i) => { far.setPipeline(pipeline); far.setBindGroup(0, group); far.dispatchWorkgroups(Math.ceil((PYRAMID_W >> i + 1) / 8), Math.ceil((PYRAMID_H >> i + 1) / 8)); });
      far.end();
    }
    this.run(encoder, view, live, 'chooseMain');
    if (perspective && !shadow) for (const page of live) if (page.covers) { const p = view.pages.get(page); encoder.copyBufferToBuffer(p.args, 0, p.coverArgs, 0, 20); }
    queue.submit([encoder.finish()]);
    this.passes++;
    for (const [cam, v] of this.views) if (this.clock - v.used > IDLE) {
      for (const page of [...v.pages.keys()]) this.drop(v, page);
      v.main.destroy(); v.occluders.destroy(); this.views.delete(cam);
    }
  }
  // Triangles and clusters the GPU chose for a camera, per page. For tests and the console only: it waits for the GPU.
  async read(camera) {
    const view = this.views.get(camera), out = [];
    if (!view) return out;
    const list = [...view.pages], bytes = Math.max(16, list.length * wgsl.ARGS_BYTES);
    const copy = this.device.createBuffer({ size: bytes, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
    const encoder = this.device.createCommandEncoder();
    list.forEach(([, p], i) => encoder.copyBufferToBuffer(p.args, 0, copy, i * wgsl.ARGS_BYTES, wgsl.ARGS_BYTES));
    this.device.queue.submit([encoder.finish()]);
    await copy.mapAsync(GPUMapMode.READ);
    const U = new Uint32Array(copy.getMappedRange().slice(0));
    copy.destroy();
    list.forEach(([page], i) => out.push({ page, triangles: U[i * 12] / 3, clusters: U[i * 12 + 8] }));
    return out;
  }
}
