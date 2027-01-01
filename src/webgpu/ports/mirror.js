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

// Roads, walls, shops, cars and water put in their alpha how much they mirror, for the ray pass of the old renderer,
// and only while it runs. light/reflections.js always wants to know.
const MARK = /if\(uTrace>\.5\)(?=gl_FragColor\.a=1\.-)/;
// The road was written for a renderer that often has no picture to mirror. There a film of water stays faint, ends
// 30 m away and gets painted lamp streaks. With real mirror images the film covers the road as far as it is seen.
export const FILM = [
  // By day the open sky already fills the film. At night it takes more water to carry the few bright signs and lamps.
  ['float film=.16+.19*S(-.21,.19,edge);', 'float film=mix(.5,.74,uNight)+.24*S(-.21,.19,edge);'],
  ['mix(film,1.,pool)*(1.-S(.14,.65,rdFw))', 'mix(film,1.,pool)*(1.-mix(.45,.2,uNight)*S(.14,.65,rdFw))'],
  ['float rdFilm=mix(.60,.26,rdPud);', 'float rdFilm=mix(.26,.1,rdPud);'],
  // The sky probe and the fronts baked for two avenues stand in for what is off the picture. Where a ray finds the
  // real thing they would count twice, so they stay a hint.
  ['vec3 ref=sky*mix(.16,1.,facade)', 'vec3 ref=.4*sky*mix(.5,1.,facade)'],
  ['totalEmissiveRadiance+=(nRef*', 'totalEmissiveRadiance+=(.4*nRef*'],
];
// on: the picture pipeline draws mirror images. Set before the first material is built.
export const mirrors = { on: false };
// Materials that say how much they mirror. Not a mark on the material: Three names a shader after all that a material holds,
// and one that changes while its shader is made is stored under a name that nobody asks for again.
export const mirrored = new WeakSet();
export function openMirror(material, shader) {
  if (!MARK.test(shader.fragmentShader)) return;
  let text = shader.fragmentShader.replace(MARK, '');
  if (mirrors.on && text.includes('rdWater')) for (const [from, to] of FILM) {
    if (!text.includes(from)) console.warn('[webgpu] wet road: the shader no longer says ' + from);
    text = text.replace(from, to);
  }
  shader.fragmentShader = text;
  mirrored.add(material);
}
