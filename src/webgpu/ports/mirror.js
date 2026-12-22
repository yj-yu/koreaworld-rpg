// getIBLRadiance() of three's GLSL: the sky and city probe in a mirror direction, blurred by roughness.
import { EnvironmentNode } from 'three/webgpu';
import { cameraWorldMatrix, materialEnvIntensity, mix, pmremTexture } from 'three/tsl';

export class MirrorNode extends EnvironmentNode {
  static get type() { return 'MirrorNode'; }
  constructor(environment, view, normal, roughness) {
    super(environment.isLightingNode ? environment.envNode : environment);
    this.view = view; this.normal = normal; this.rough = roughness;
  }
  setup(builder) {
    let { envNode } = this;
    if (envNode.isTextureNode || envNode.isMaterialReferenceNode) {
      // updateBefore() of EnvironmentNode swaps the texture in when the sky changes.
      envNode = this._pmremNode = pmremTexture(this._getEnvTexture(builder));
      this.updateBeforeType = this.envNode.isMaterialReferenceNode ? 'object' : 'render';
    }
    const { view, normal, rough } = this;
    const ray = mix(view.negate().reflect(normal), normal, rough.pow(4)).normalize().transformDirection(cameraWorldMatrix);
    return envNode.context({ getUV: () => ray, getTextureLevel: () => rough }).mul(materialEnvIntensity);
  }
}
