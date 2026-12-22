// The air between here and a low sun glows, and what stands before the sun cuts shafts into the glow.
// aerialLight() and visibleSky() of public/app-ext/street-ao.js and cinematic-glow.js. Costs nothing without a sun in view.
import { HalfFloatType, RedFormat, RenderPipeline, RenderTarget, Vector2, Vector3 } from 'three/webgpu';
import { Fn, If, Loop, dot, exp, float, fract, length, screenCoordinate, smoothstep, texture, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';

export function createSunHaze(renderer, world, camera) {
  const depth = world.getTextureNode('depth'), near = world._cameraNear, far = world._cameraFar;
  const distance = at => near.mul(far).div(far.sub(far.sub(near).mul(depth.sample(at).r)));
  const sun = uniform(new Vector3()), tint = uniform(new Vector3()), shape = uniform(new Vector2(1, 1)), size = new Vector2();
  const target = new RenderTarget(1, 1, { type: HalfFloatType, format: RedFormat, depthBuffer: false });
  target.texture.name = 'light.haze';
  // How much of the way to the sun is open sky.
  const open = Fn(() => {
    const ray = sun.xy.sub(uv()).toVar(), sum = float(0).toVar(), taps = 20;
    If(length(ray.mul(shape)).lessThan(.65), () => {
      const jitter = fract(fract(dot(screenCoordinate.xy, vec2(.06711, .00584))).mul(52.982)).toVar();
      Loop(taps, ({ i }) => {
        const t = float(i).add(jitter).div(taps).toVar();
        sum.addAssign(smoothstep(125, 1100, distance(uv().add(ray.mul(t.mul(t))))).mul(float(1.5).sub(t)));
      });
    });
    return vec4(sum.div(taps), 0, 0, 1);
  })();
  const pipeline = new RenderPipeline(renderer, open);
  pipeline.outputColorTransform = false;
  let sky = null;
  return {
    sun,
    light: Fn(() => {
      const c = vec3(0).toVar();
      If(sun.z.greaterThan(0), () => {
        const angle = length(sun.xy.sub(uv()).mul(shape)).toVar(), z = distance(uv());
        const lobe = smoothstep(.14, .64, angle).oneMinus().div(angle.mul(angle).mul(32).add(1));
        c.assign(tint.mul(sun.z).mul(lobe).mul(texture(target.texture).sample(uv()).r).mul(float(1).sub(exp(z.sub(2).max(0).mul(-.032)))));
      });
      return c;
    })(),
    // Before a picture. The shafts come from the depth of the last one.
    aim(scene, G = globalThis.__game) {
      sun.value.z = 0;
      if (!scene) return;
      sky ||= scene.children.find(o => o.isSky && o.material.uniforms?.sunPosition);
      const at = sky?.material.uniforms.sunPosition.value, { env, weather } = G || {};
      if (!at || !env || env.tod === 'night' || env.cutaway || at.y < -.07) return;
      const e = camera.matrixWorldInverse.elements, p = camera.projectionMatrix.elements, forward = -(at.x * e[2] + at.y * e[6] + at.z * e[10]);
      if (forward <= .2) return;
      const x = .5 + .5 * p[0] * (at.x * e[0] + at.y * e[4] + at.z * e[8]) / forward, y = .5 + .5 * p[5] * (at.x * e[1] + at.y * e[5] + at.z * e[9]) / forward;
      const clear = 1 - Math.max(weather?.cloudO || 0, weather?.wet || 0, weather?.snow || 0), warm = Math.max(0, 1 - 3 * Math.max(0, at.y));
      const power = Math.min(1, Math.min(x, y, 1 - x, 1 - y) * 13) * clear * Math.min(1, (at.y + .07) * 12);
      if (!(power > 0)) return;
      tint.value.set(.105 + .135 * warm, .106 + .036 * warm, .115 - .056 * warm);
      sun.value.set(x, 1 - y, power);
      shape.value.set(camera.aspect, 1);
      renderer.getDrawingBufferSize(size).multiplyScalar(.25).ceil();
      target.setSize(size.x, size.y);
      const was = renderer.getRenderTarget();
      renderer.setRenderTarget(target); pipeline.render(); renderer.setRenderTarget(was);
    },
    dispose() { target.dispose(); pipeline.dispose(); },
  };
}
