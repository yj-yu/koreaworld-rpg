// WebGPU draws a point as one pixel. Points keeps the interface of THREE.Points for the game and draws
// every point as an instanced quad that reads the game's own attributes, so updates need no copy.
import { InstancedBufferGeometry, Mesh, Object3D, PlaneGeometry, PointsNodeMaterial, Vector4 } from 'three/webgpu';
import { Fn, attribute, cameraProjectionMatrix, float, modelViewMatrix, positionGeometry, reference, select, texture, uniform, uv, vec3, vec4, viewportSize } from 'three/tsl';

// The world is drawn smaller than the canvas and scaled up. The game sizes its points for the canvas.
export const pointScale = uniform(1);
export const pointAt = () => attribute('pointAt', 'vec3');
// Clip position of a quad corner for a point of `size` device pixels, as gl_PointSize would draw it.
export const pointClip = (centre, size, shown = null) => Fn(() => {
  const clip = cameraProjectionMatrix.mul(modelViewMatrix.mul(vec4(centre, 1))).toVar();
  const corner = positionGeometry.xy.mul(size).mul(pointScale).mul(2).div(viewportSize).mul(clip.w);
  const at = vec4(clip.xy.add(corner), clip.zw);
  return shown === null ? at : select(shown, at, vec4(2, 2, 2, 1));
})();

// A built-in PointsMaterial, read live so that the game can keep changing size, colour and opacity.
function spriteMaterial(source, hasColour) {
  const node = new PointsNodeMaterial(), live = (key, type) => reference(key, type, source);
  node.name = source.name;
  for (const k of ['transparent', 'depthWrite', 'depthTest', 'blending', 'toneMapped', 'fog', 'sizeAttenuation', 'alphaTest']) node[k] = source[k];
  node.positionNode = pointAt();
  node.sizeNode = live('size', 'float').mul(pointScale);
  let colour = live('color', 'color'), opacity = live('opacity', 'float');
  if (source.vertexColors && hasColour) colour = colour.mul(attribute('color', 'vec3'));
  if (source.map) { const t = texture(source.map, uv()); colour = colour.mul(t.rgb); opacity = float(opacity).mul(t.a); }
  node.colorNode = vec4(vec3(colour), 1);
  node.opacityNode = opacity;
  return node;
}

// Hooks of the game work out how many pixels a metre is, for the canvas: pointScale does the rest. The world pass has a smaller
// target, so they are told of none there. getCurrentViewport is a call that only WebGLRenderer has.
const canvases = new WeakMap(), whole = new Vector4();
function onCanvas(renderer) {
  let r = canvases.get(renderer);
  if (!r) canvases.set(renderer, r = Object.create(renderer, {
    getRenderTarget: { value: () => renderer.getMRT() ? null : renderer.getRenderTarget() },
    getCurrentViewport: { value: to => { const { width, height } = r.getRenderTarget() || renderer.domElement; return to.copy(whole.set(0, 0, width, height)); } },
  }));
  return r;
}

export class Points extends Object3D {
  constructor(geometry, material) {
    super();
    this.type = 'Points';
    this.geometry = geometry; this.material = material;
    const quad = this.quad = new Mesh(new InstancedBufferGeometry(), material);
    const plane = new PlaneGeometry(1, 1), g = quad.geometry;
    g.index = plane.index; g.setAttribute('position', plane.attributes.position); g.setAttribute('uv', plane.attributes.uv);
    // The number of points can change every frame through the draw range.
    Object.defineProperty(g, 'instanceCount', { get: () => { const { drawRange: r, attributes: { position: p } } = this.geometry; return p ? Math.max(0, Math.min(r.count, p.count - r.start)) : 0; }, set() {} });
    Object.defineProperty(quad, 'renderOrder', { get: () => this.renderOrder, set() {} });
    quad.frustumCulled = false; // The quad geometry has no bounds of its own.
    quad.raycast = () => {};
    // The game puts its hook on the points, and only the quad is drawn.
    const hook = (renderer, scene, camera, g, m, group) => this.onBeforeRender(onCanvas(renderer), scene, camera, this.geometry, this.material, group), { onBeforeRender: none } = Object3D.prototype;
    Object.defineProperty(quad, 'onBeforeRender', { get: () => this.onBeforeRender === none ? none : hook, set() {} });
    this.sync();
    geometry.addEventListener('dispose', () => g.dispose());
    this.add(quad);
  }
  sync() {
    const { geometry, quad, material } = this, to = quad.geometry;
    for (const [name, a] of Object.entries(geometry.attributes)) {
      const key = name === 'position' ? 'pointAt' : name;
      if (name === 'uv' || name === 'normal' || to.attributes[key] === a) continue;
      a.isInstancedBufferAttribute = true; a.meshPerAttribute = 1;
      to.setAttribute(key, a);
    }
    if (this.source !== material) {
      this.source = material;
      quad.material = material.isPointsMaterial ? spriteMaterial(material, !!geometry.attributes.color) : material;
    }
    quad.layers.mask = this.layers.mask;
  }
  updateMatrixWorld(force) { this.sync(); super.updateMatrixWorld(force); }
}
