// Smooth edges and full resolution from several jittered frames.
// Adapted from TAAUNode in Three r187 (three/addons/tsl/display/TAAUNode.js, MIT, Three.js authors). Changes:
// history remembers which pixels moved on their own, so ground that a walker or car just left does not keep its colour,
// and how dark a thin bar was that some frame hit a moment ago, so it stays while single frames miss it,
// taps stop at the border of the picture, and a resolution step keeps the history. Two targets take turns as result and
// history, so the full-size picture is never copied.
import { DepthTexture, HalfFloatType, LinearFilter, Matrix4, Node, NodeMaterial, NodeUpdateType, QuadMesh, RenderTarget, RendererUtils, Vector2, WebGLCoordinateSystem } from 'three/webgpu';
import { Fn, OnAfterRenderPipeline, OnBeforeRenderPipeline, context, exp, float, getViewPosition, ivec2, luminance, max, min, mix, passTexture, perspectiveDepthToViewZ, step, texture, uniform, uv, vec2, vec4, viewZToPerspectiveDepth } from 'three/tsl';
import { clipAABB, computeHaltonOffsets, flickerReduction, sampleCurrentDepth } from 'three/addons/tsl/utils/TAAUtils.js';

const quad = new QuadMesh(), canvas = new Vector2(), offsets = computeHaltonOffsets(32);
export class Temporal extends Node {
  static get type() { return 'Temporal'; }
  constructor(image, depth, motion, camera) {
    super('vec4');
    this.updateBeforeType = NodeUpdateType.FRAME;
    Object.assign(this, { image, depth, motion, camera, index: 0, saved: undefined });
    const target = name => { const t = new RenderTarget(1, 1, { depthBuffer: false, type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter }); t.texture.name = name; return t; };
    this.result = target('light.temporal.a'); this.history = target('light.temporal.b');
    // The finished picture for others, and what this step remembers. Both change their texture every frame.
    this.latest = texture(this.result.texture); this.past = texture(this.history.texture);
    this.lastDepth = new RenderTarget(1, 1, { depthBuffer: false, depthTexture: new DepthTexture() });
    this.material = new NodeMaterial(); this.material.name = 'light.temporal';
    this.jitter = uniform(new Vector2()); this.fresh = uniform(1);
    this.nearFar = uniform(new Vector2()); this.finer = uniform(1);
    this.steady = new Matrix4(); this.lastSteady = new Matrix4();
    this.world = new Matrix4(); this.lastWorld = new Matrix4();
    for (const k of ['unproject', 'lastUnproject', 'back', 'here', 'there']) this[k] = uniform(new Matrix4());
    this.textureNode = passTexture(this, this.result.texture);
  }
  getTextureNode() { return this.textureNode; }
  updateBefore({ renderer }) {
    const { camera } = this;
    const lastWorld = this.lastWorld.copy(this.world);
    this.lastUnproject.value.copy(this.unproject.value);
    this.nearFar.value.set(camera.near, camera.far);
    this.finer.value = Math.max(1, renderer.getDrawingBufferSize(canvas).x / this.image.value.image.width);
    this.world.copy(camera.matrixWorld);
    // From the last view to this one in one step. Through the world, places far from its origin lose their millimetres.
    this.back.value.multiplyMatrices(camera.matrixWorldInverse, lastWorld);
    this.unproject.value.copy(camera.projectionMatrixInverse);
    // Take a drawn point to its place without jitter, now and in the last frame, as if the world stood still.
    this.here.value.multiplyMatrices(this.steady, camera.projectionMatrixInverse);
    this.there.value.copy(lastWorld).invert().premultiply(this.lastSteady).multiply(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
    this.lastSteady.copy(this.steady);
    renderer.getDrawingBufferSize(canvas);
    if (this.result.width !== canvas.x || this.result.height !== canvas.y) {
      this.result.setSize(canvas.x, canvas.y); this.history.setSize(canvas.x, canvas.y);
      this.fresh.value = 1;
    }
    // The last result becomes the history, and its place is free for the new one.
    [this.result, this.history] = [this.history, this.result];
    this.past.value = this.history.texture;
    this.saved = RendererUtils.resetRendererState(renderer, this.saved);
    renderer.setRenderTarget(this.result);
    quad.material = this.material; quad.name = this.material.name;
    quad.render(renderer);
    renderer.setRenderTarget(null);
    this.textureNode.value = this.latest.value = this.result.texture;
    const from = this.depth.value, { width, height } = from.image;
    if (this.lastDepth.width !== width || this.lastDepth.height !== height) this.lastDepth.setSize(width, height);
    renderer.copyTextureToTexture(from, this.lastDepth.depthTexture);
    this.fresh.value = 0;
    RendererUtils.restoreRendererState(renderer, this.saved);
  }
  setup(builder) {
    const { camera, image, depth, motion } = this;
    depth.build(builder); motion.build(builder); image.build(builder);
    // Shift the camera by part of a pixel, another part every frame. Setup runs again for each step that reads
    // the result, but the shift may happen once only.
    const state = builder.context.renderPipelineState;
    if (state && !state.viewOffsetOwner) {
      state.viewOffsetOwner = this;
      OnBeforeRenderPipeline(() => {
        const { width, height } = image.passNode.renderTarget, o = offsets[this.index];
        camera.updateProjectionMatrix();
        this.steady.copy(camera.projectionMatrix);
        this.jitter.value.set(o[0] - .5, o[1] - .5);
        camera.setViewOffset(width, height, o[0] - .5, o[1] - .5, width, height);
      });
      OnAfterRenderPipeline(() => { camera.clearViewOffset(); this.index = (this.index + 1) % offsets.length; });
    }
    this.lastDepth.depthTexture.format = depth.value.format;
    this.lastDepth.depthTexture.type = depth.value.type;
    // Asked of the renderer: before the first picture the camera has not been told yet, and this shader is built once.
    const gl = builder.renderer.coordinateSystem === WebGLCoordinateSystem;
    const history = this.past, lastDepth = texture(this.lastDepth.depthTexture);

    this.material.contextNode = context(builder.getSharedContext());
    this.material.fragmentNode = Fn(() => {
      const at = uv(), size = vec2(image.size()).toVar(), pixel = at.mul(size).toVar();
      // The drawn sample nearest to this output pixel.
      const nearest = pixel.sub(this.jitter.add(.5)).round().toVar();
      const around = sampleCurrentDepth(depth, nearest.clamp(vec2(1), size.sub(2)), this.nearFar);
      const close = around.get('closestDepth'), deep = around.get('farthestDepth');
      const shift = min(vec2(2), max(vec2(-2), motion.load(ivec2(around.get('closestPositionTexel'))).xy)).mul(vec2(.5, -.5)).toVar();
      const speed = shift.mul(size).length(), was = at.sub(shift).toVar();
      // The part of the motion that the camera does not explain: people, cars, doors.
      const spot = vec2(around.get('closestPositionTexel')).add(.5).div(size), z = gl ? close.mul(2).sub(1) : close;
      const point = vec4(spot.x.mul(2).sub(1), spot.y.mul(-2).add(1), z, 1).toVar();
      const here = this.here.mul(point), there = this.there.mul(point);
      const own = here.xy.div(here.w).sub(there.xy.div(there.w)).mul(vec2(.5, -.5)).sub(shift).mul(size).length().sub(.1).max(0).toVar();
      const far = this.back.mul(vec4(getViewPosition(was, lastDepth.sample(was).r, this.lastUnproject), 1)).z.toVar(), before = viewZToPerspectiveDepth(far, this.nearFar.x, this.nearFar.y);
      const inside = was.greaterThanEqual(0).all().and(was.lessThanEqual(1).all());
      const gap = close.sub(before).toVar();
      const known = inside.and(this.fresh.lessThan(.5)), same = deep.sub(close).greaterThan(.001).or(gap.lessThanEqual(.0005));

      // Rebuild the current picture from nine samples, and learn which colours are possible here.
      // At rest a sample counts for the output pixels it really fell on, and a frame that hit none of them close by adds little:
      // the frames together then draw finer than any one of them. In motion few frames add up, and the wide reach hides the grain.
      const reach = mix(this.finer.mul(this.finer), 1, known.select(speed.smoothstep(.05, 1.5), float(1))).mul(2.29).toVar();
      const taps = [], sum = vec4(0).toVar(), weight = float(0).toVar(), m1 = vec4(0).toVar(), m2 = vec4(0).toVar();
      for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
        const tap = nearest.add(vec2(x, y)).clamp(vec2(0), size.sub(1)).toVar();
        const d = pixel.sub(tap.add(.5).add(this.jitter)), w = exp(d.dot(d).mul(reach.negate())).toVar();
        // This order turns an undefined colour into black. One such pixel would white out the whole glow.
        const c = min(vec4(512), max(vec4(0), image.load(ivec2(tap)))).toVar();
        taps.push(luminance(c.rgb).toVar()); sum.addAssign(c.mul(w)); weight.addAssign(w); m1.addAssign(c); m2.addAssign(c.mul(c));
      }
      const now = sum.div(weight.max(1e-5)).toVar(), mean = m1.div(9).toVar();
      const fast = speed.div(128).saturate().toVar();
      const spread = m2.div(9).sub(mean.mul(mean)).max(0).sqrt().mul(mix(.5, 1, fast.oneMinus().pow(2))).toVar();
      const kept = history.sample(was).toVar(), past = max(vec4(0), kept).toVar(), old = vec4(past.rgb, 1).toVar();
      // Something else crossed this place a moment ago and is gone. The memory fades over a few frames.
      const uncovered = past.a.sub(own).smoothstep(.1, .5).toVar(), still = uncovered.oneMinus().mul(speed.smoothstep(.02, 1).oneMinus()).toVar();
      // A dark bar thinner than a pixel is missed by most frames. The alpha of the memory, below zero, keeps by which share
      // it was darker than both its sides, a little less every frame, and so much darker the old colour may be. The edge of
      // a wider thing has one light side only. It does not count, or people who set off would leave their outline behind.
      // And where something else stands now, more than 30 cm nearer or farther, nothing is kept.
      const light = luminance(mean.rgb).toVar(), sides = [[3, 5], [1, 7], [0, 8], [2, 6]].map(([a, b]) => min(taps[a], taps[b])).reduce((a, b) => max(a, b)).toVar();
      const dark = max(sides.sub(taps[4]).div(sides.max(1e-4)), kept.a.negate().mul(.78).mul(step(perspectiveDepthToViewZ(close, this.nearFar.x, this.nearFar.y).sub(far).abs(), .3))).saturate().mul(still).toVar();
      const clipped = clipAABB(vec4(mean.rgb, 1), old, min(mean.sub(spread), mean.mul(dark.oneMinus())), mean.add(spread)).toVar();
      // A wire or lane line thinner than a pixel is missed by some frames. Do not clip it away while all is still.
      const thin = luminance(now.rgb).sub(light).abs().div(light.max(1e-4)).smoothstep(0, .2);
      const lock = inside.and(gap.abs().lessThan(.0005)).select(thin, float(0)).mul(still);
      // Another depth means something new came into view, but only when the picture moves. Between the leaves of a tree
      // each frame hits a leaf or the wall behind it, and starting over every time would leave grains.
      const other = same.select(float(0), speed.smoothstep(.05, 2).mul(.9).add(.08));
      const hit = weight.mul(reach).div(Math.PI).clamp(.2, 2);
      const amount = max(hit.mul(.03).add(fast), uncovered.mul(.9), other).saturate();
      const out = flickerReduction(vec4(now.rgb, 1), mix(clipped, old, lock), known.select(amount, float(1)));
      const moved = max(own, past.a.mul(.6)).toVar();
      return vec4(out.rgb, moved.greaterThan(.05).select(moved, dark.negate()).mul(this.fresh.oneMinus()));
    })();
    this.material.needsUpdate = true;
    return this.textureNode;
  }
  dispose() { super.dispose(); this.result.dispose(); this.history.dispose(); this.lastDepth.dispose(); this.material.dispose(); }
}
