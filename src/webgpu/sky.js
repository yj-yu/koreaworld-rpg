// Three's SkyMesh with the uniforms object the game edits on Sky.
import { SkyMesh } from 'three/addons/objects/SkyMesh.js';

const NAMES = ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG', 'sunPosition', 'cloudScale', 'cloudSpeed', 'cloudCoverage', 'cloudDensity', 'cloudElevation', 'showSunDisc'];
export class Sky extends SkyMesh {
  constructor() {
    super();
    // uniform() nodes already carry .value. City glow, haze and overcast are extra
    // entries the game adds to this object. Their port is still open.
    this.material.uniforms = Object.fromEntries(NAMES.map(n => [n, this[n]]));
    this.material.uniforms.time = { value: 0 };
    this.material.fragmentShader = '';
  }
}
