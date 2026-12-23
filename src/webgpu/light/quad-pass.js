// A full screen step drawn into its own texture, sized from the world pass.
import { HalfFloatType, Node, NodeMaterial, NodeUpdateType, QuadMesh, RenderTarget, RendererUtils } from 'three/webgpu';
import { context, passTexture } from 'three/tsl';

const quad = new QuadMesh();
export class QuadPass extends Node {
  static get type() { return 'QuadPass'; }
  constructor(name, scenePass, fragment, scale = 1) {
    super('vec4');
    this.updateBeforeType = NodeUpdateType.FRAME;
    this.scenePass = scenePass; this.fragment = fragment; this.scale = scale;
    this.renderTarget = new RenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
    this.renderTarget.texture.name = name;
    this.material = new NodeMaterial();
    this.material.name = name;
    this.textureNode = passTexture(this, this.renderTarget.texture);
  }
  getTextureNode() { return this.textureNode; }
  setup(builder) {
    // The world must be drawn before anything reads it.
    this.scenePass.getTextureNode().build(builder);
    this.material.contextNode = context(builder.getSharedContext());
    this.material.fragmentNode = this.fragment;
    this.material.needsUpdate = true;
    return this.textureNode;
  }
  sizeOf(from) { return [Math.max(1, Math.round(from.width * this.scale)), Math.max(1, Math.round(from.height * this.scale))]; }
  updateBefore({ renderer }) {
    this.renderTarget.setSize(...this.sizeOf(this.scenePass.renderTarget));
    this.saved = RendererUtils.resetRendererState(renderer, this.saved);
    renderer.setRenderTarget(this.renderTarget);
    quad.material = this.material;
    quad.name = this.material.name;
    quad.render(renderer);
    RendererUtils.restoreRendererState(renderer, this.saved);
  }
  dispose() { super.dispose(); this.renderTarget.dispose(); this.material.dispose(); }
}
