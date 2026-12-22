// The eye gets used to the dark, a little. The meter of public/app-ext/cinematic-glow.js: 96 taps of the finished
// light, one number in a texture of a single pixel, and no way back to the processor.
import { HalfFloatType, NearestFilter, RedFormat, RenderPipeline, RenderTarget } from 'three/webgpu';
import { Fn, clamp, dot, exp, exp2, float, log2, mix, texture, uniform, vec2, vec3, vec4 } from 'three/tsl';

export function createExposure(renderer, image) {
  const pixel = name => { const t = new RenderTarget(1, 1, { type: HalfFloatType, format: RedFormat, depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter }); t.texture.name = name; return t; };
  const now = pixel('light.exposure'), before = pixel('light.exposure.last');
  const curve = uniform(1), seconds = uniform(0), last = texture(before.texture), on = uniform(1);
  const meter = Fn(() => {
    let sum = float(0), all = 0;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 12; x++) {
      const u = (x + .5) / 12, v = (y + .5) / 8, weight = 1 / (1 + 12 * ((u - .5) ** 2 + (v - .5) ** 2));
      sum = sum.add(log2(clamp(dot(image.sample(vec2(u, v)).level(0).rgb, vec3(.2126, .7152, .0722)).mul(curve), .008, 2)).mul(weight)).toVar();
      all += weight;
    }
    // Keep the hour of the day. A dark street should still read as night.
    const target = float(Math.log2(.13)).sub(sum.div(all)).mul(.19).clamp(-.46, .38).toVar();
    const past = last.sample(vec2(.5)).r.toVar(), rate = target.lessThan(past).select(3.8, 1.45);
    const step = seconds.greaterThan(0).select(float(1).sub(exp(rate.mul(seconds).negate())), 1);
    return vec4(mix(past, target, step), 0, 0, 1);
  })();
  const pipeline = new RenderPipeline(renderer, meter);
  pipeline.outputColorTransform = false;
  let at = 0;
  return {
    target: now,
    // What the light of the picture is multiplied by.
    gain: exp2(texture(now.texture).sample(vec2(.5)).r.mul(on)),
    // Only the street is metered in WebGL High. Homes, stations and space keep the light they were made with.
    use(yes) { on.value = yes ? 1 : 0; },
    // Call after a picture. The next one uses the result.
    measure() {
      if (!on.value) return;
      const t = performance.now(), gone = (t - at) / 1000;
      at = t;
      // After a pause or a cut there is nothing to get used to.
      seconds.value = gone > 0 && gone < 1 ? Math.min(.1, gone) : 0;
      curve.value = renderer.toneMappingExposure;
      const was = renderer.getRenderTarget();
      renderer.copyTextureToTexture(now.texture, before.texture);
      renderer.setRenderTarget(now);
      pipeline.render();
      renderer.setRenderTarget(was);
    },
    dispose() { now.dispose(); before.dispose(); pipeline.dispose(); },
  };
}
