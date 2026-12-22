// The game adds two lights that are not what their class says, see public/app-ext/street-glow.js and far-shadow.js.
// Keep the formula equal to patchGlow there: tests/webgpu-parity.mjs compares the two.
// street-glow: a map of all lamp light around the viewer, laid flat over the ground and marked by a negative decay.
// far-shadow: a black sun that only carries a second, wide shadow map. SunCascades already reaches further.
import { DirectionalLight, DirectionalLightNode } from 'three/webgpu';
import { If, float, max, mix, normalView, normalWorld, normalize, positionWorld, renderGroup, smoothstep, texture, cameraViewMatrix, uniform, vec2, vec3, vec4 } from 'three/tsl';

const UP = 1000; // metres from the glow light to the ground under the viewer, as in street-glow.js
export class CityLightNode extends DirectionalLightNode {
  static get type() { return 'CityLightNode'; }
  setup(builder) {
    if (this.light.name === 'far-shadow') return;
    super.setup(builder);
  }
  setupDirect(builder) {
    const { light } = this;
    if (!(light.decay < 0)) return super.setupDirect(builder);
    this.toMap ??= uniform(light.shadow.matrix).setGroup(renderGroup);
    this.level ??= uniform(0).setGroup(renderGroup).onRenderUpdate(() => light.position.y);
    const at = this.toMap.mul(vec4(positionWorld, 1)).xy.toVar();
    const inside = at.sub(.5).abs().lessThan(.5).all();
    // By day the light is black. Skip the map for every pixel.
    const seen = vec3(0).toVar();
    If(this.colorNode.greaterThan(0).any().and(inside), () => {
      // A drawn texture starts at the top here, at the bottom in the GLSL original.
      const spot = texture(light.map, vec2(at.x, at.y.oneMinus())).level(0).toVar();
      const sum = max(spot.r, 1e-5).toVar();
      const over = float(UP).sub(this.level.sub(positionWorld.y)).sub(spot.a.div(sum)).toVar();
      const lit = smoothstep(6, 13, over).oneMinus().mul(smoothstep(-6, -2.5, over));
      seen.assign(spot.rgb.mul(lit).div(sum.mul(.3).add(1)).mul(mix(float(.3), 1, smoothstep(-.5, 1, normalWorld.y))));
    });
    const up = cameraViewMatrix.transformDirection(vec3(0, 1, 0));
    return { lightDirection: normalize(up.mul(1.2).add(normalView)), lightColor: this.colorNode.mul(seen) };
  }
}
export const useCityLights = () => DirectionalLight.registerNode(CityLightNode);
