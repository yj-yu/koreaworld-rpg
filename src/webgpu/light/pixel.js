// The world is drawn small and rebuilt at full size from several frames (temporal.js). Textures and shaders do not know that. A texture
// read at the small size gives a blurred step of itself, and a rule such as "thicken what is thinner than a pixel" acts too early:
// on Low walls and paving lost their grain. So both work with the pixels of the finished picture.
import { TextureNode } from 'three/webgpu';
import { renderGroup, uniform } from 'three/tsl';

// Width of a finished pixel in drawn ones, for dFdx, dFdy and fwidth of the game's shaders, and what it means in steps of a texture.
export const pixelStep = uniform(1).setGroup(renderGroup);
const sharper = uniform(0).setGroup(renderGroup);
export const drawnAt = scale => { pixelStep.value = scale; sharper.value = Math.log2(scale); };

const steps = new Set([1004, 1005, 1007, 1008]); // the filters that read smaller steps of a texture
const setup = TextureNode.prototype.setup;
TextureNode.prototype.setup = function (builder) {
  const out = setup.call(this, builder), p = builder.getNodeProperties(this), t = this.value;
  // Only what the world picture shows. The probe of the sky, shadows and the last steps are drawn at their own size.
  if (builder.shaderStage === 'fragment' && builder.renderer.getMRT() && steps.has(t.minFilter) && !t.isDepthTexture && !t.isCubeTexture && this.sampler !== false
    && !p.levelNode && !p.gradNode && !p.compareNode && !p.compareStepNode && !p.gatherNode && !builder.isUnfilterable?.(t)) p.biasNode = p.biasNode ? p.biasNode.add(sharper) : sharper;
  return out;
};
