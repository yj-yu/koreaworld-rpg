// The old renderer lights matte materials (Lambert, Phong) with the sky of scene.environment. Three's node versions
// leave it out, which turned plazas and street furniture yellow: only the sun and the warm ambient lamp were left.
import { EnvironmentNode } from 'three/webgpu';
import { float, materialEnvIntensity, normalWorld, pmremTexture } from 'three/tsl';

class SkyLightNode extends EnvironmentNode {
  static get type() { return 'SkyLightNode'; }
  setup(builder) {
    const cache = this._getPMREMNodeCache(builder.renderer);
    let sky = cache.get(this.envNode);
    if (!sky) cache.set(this.envNode, sky = pmremTexture(this._getEnvTexture(builder)));
    // updateBefore() of EnvironmentNode swaps the texture in when the sky changes.
    this._pmremNode = sky;
    this.updateBeforeType = 'render';
    // No mirror image here, so only the wide blur around the normal is read.
    const light = sky.context({ getUV: () => normalWorld, getTextureLevel: () => float(1) }).mul(Math.PI).mul(materialEnvIntensity);
    builder.context.irradiance.addAssign(light);
  }
}

export function lightWithSky(node, material) {
  if (!material.isMeshLambertMaterial && !material.isMeshPhongMaterial) return;
  const usual = node.setupEnvironment;
  node.setupEnvironment = function (builder) {
    // A picture of its own to mirror goes first, as in WebGL.
    return usual.call(this, builder) || (builder.environmentNode?.isTextureNode ? new SkyLightNode(builder.environmentNode) : null);
  };
}
