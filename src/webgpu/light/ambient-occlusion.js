// Ambient occlusion for sky light only. The usual way is to draw the city's depth first and the city again after it,
// which doubles the draws. This reads the depth of the last frame instead: each surface looks up where it was,
// and ignores the shade if something else stood there.
import { HalfFloatType, LinearFilter, RenderPipeline, RenderTarget, RGBAFormat, RGFormat, Vector2 } from 'three/webgpu';
import { Fn, If, abs, context, exp2, float, floor, fract, ivec2, max, mix, renderGroup, uniform, uv, vec2, vec4 } from 'three/tsl';
import { ao as gtao } from 'three/addons/tsl/display/GTAONode.js';

export function createOcclusion(renderer, scenePass, camera, motion, contact) {
  const target = new RenderTarget(2, 2, { type: HalfFloatType, format: contact ? RGBAFormat : RGFormat, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
  target.texture.name = 'light.occlusion';
  const node = gtao(scenePass.getTextureNode('depth'), null, camera);
  node.radius.value = 1.9;     // metres, the reach of the previous horizon pass within its falloff
  node.thickness.value = 2.6;
  node.scale.value = 1.15;
  node.useTemporalFiltering = true;
  const raw = node.getTextureNode(), viewZ = scenePass.getViewZNode();
  // One value for the whole picture, so that a change of it does not touch the values of every object.
  const strength = uniform(0).setGroup(renderGroup), size = uniform(new Vector2(2, 2)), canvas = new Vector2();
  strength.place = -6; // see motion.js

  // The noise repeats every few pixels. Average one repeat without crossing a depth edge, and keep the distance.
  const blur = Fn(() => {
    const at = uv(), z = viewZ.negate().toVar();
    const sum = raw.sample(at).r.toVar(), weight = float(1).toVar();
    for (const [x, y] of [[-1.5, -.5], [.5, -1.5], [1.5, .5], [-.5, 1.5], [-1.5, 1.5], [1.5, -1.5]]) {
      const p = at.add(vec2(x, y).div(size));
      const d = scenePass.getTextureNode('depth').sample(p).r;
      const far = scenePass._cameraFar, near = scenePass._cameraNear;
      const other = near.mul(far).div(far.sub(far.sub(near).mul(d)));
      const w = exp2(abs(other.sub(z)).div(z.mul(.02).add(.05)).negate());
      sum.addAssign(raw.sample(p).r.mul(w));
      weight.addAssign(w);
    }
    return vec4(sum.div(weight), z, contact ? contact.shade(z) : 1, 1);
  })();
  const pipeline = new RenderPipeline(renderer, blur);
  pipeline.outputColorTransform = false;

  let kept = 0;
  return {
    target, strength,
    // Shade for the surface being drawn: x for the sky, y for the sun at arm's length (contact.js). 1 is open.
    // seen is the TextureNode of target.
    lookup: seen => Fn(() => {
      const clip = motion.lastClip.toVar(), ndc = clip.xy.div(clip.w), left = vec2(1).toVar();
      // Fine contact shade is lost in haze and in the depth buffer beyond 160 m. Nothing is read for those pixels.
      If(ndc.abs().lessThan(1).all().and(clip.w.greaterThan(0)).and(clip.w.lessThan(160)), () => {
        const at = vec2(ndc.x.mul(.5).add(.5), ndc.y.mul(-.5).add(.5)).mul(size).sub(.5).toVar();
        const cell = floor(at).toVar(), f = fract(at).toVar();
        const sum = vec2(0).toVar(), weight = float(0).toVar();
        for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          const tap = seen.load(ivec2(cell.add(vec2(x, y)).clamp(vec2(0), size.sub(1)))).toVar();
          const close = float(1).sub(abs(tap.y.sub(clip.w)).div(clip.w.mul(.03).add(.12))).clamp(0, 1);
          const w = (x ? f.x : f.x.oneMinus()).mul(y ? f.y : f.y.oneMinus()).mul(close).toVar();
          sum.addAssign(tap.xz.mul(w)); weight.addAssign(w);
        }
        const shade = mix(vec2(1), sum.div(max(weight, .0001)), weight.mul(4).min(1));
        left.assign(mix(vec2(1), shade, clip.w.smoothstep(70, 160).oneMinus().mul(strength)));
      });
      return left;
    })().toVar(),
    // True while a view from elsewhere is drawn: this shade is not its own.
    rest(yes) { if (yes) { kept = strength.value; strength.value = 0; } else strength.value = kept; },
    render(tier, scale) {
      node.samples.value = tier.ao;
      // GTAONode sizes itself from the canvas. The depth it reads is smaller by scale.
      node.resolutionScale = tier.aoScale * scale;
      renderer.getDrawingBufferSize(canvas).multiplyScalar(node.resolutionScale).round();
      target.setSize(canvas.x, canvas.y);
      size.value.copy(canvas);
      const before = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      pipeline.render();
      renderer.setRenderTarget(before);
      strength.value = 1;
    },
    dispose() { target.dispose(); node.dispose(); pipeline.dispose(); },
  };
}

// Puts the shade where the lighting model expects it: hemisphere and sky reflections, never the sun or lamps.
// city-lights.js asks for the second part when it lays out the sun.
export const occlusionContext = (shade, contact) => context(null, {
  getAO: (own, { material }) => material.transparent ? own : own ? own.mul(shade.x) : shade.x,
  getSunContact: ({ material }) => material.transparent || !contact ? null : shade.y,
});
