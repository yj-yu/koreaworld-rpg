// Stands in for Three's Sky, on a material that runs the sky's own GLSL. The game edits that text after making
// the mesh (environment.js: clouds, haze, twilight, city glow), and the port reads it when the shader is built.
import { BackSide, BoxGeometry, Mesh } from 'three/webgpu';
import { Sky as ThreeSky } from 'three/addons/objects/Sky.js';
import { GlslMaterial } from './glsl-material.js';

const copy = uniforms => Object.fromEntries(Object.entries(uniforms).map(([k, { value: v }]) => [k, { value: v?.clone ? v.clone() : v }]));
export class Sky extends Mesh {
  constructor() {
    const { name, uniforms, vertexShader, fragmentShader } = ThreeSky.SkyShader;
    super(new BoxGeometry(1, 1, 1), new GlslMaterial({ name, uniforms: copy(uniforms), vertexShader, fragmentShader, side: BackSide, depthWrite: false }));
    this.isSky = true;
  }
}
