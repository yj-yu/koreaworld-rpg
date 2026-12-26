// Smoke of the wood boilers on cold evenings: one mesh of soft puffs, one draw call, only there while a flue smokes within SEEN metres.
// The puffs rise, widen and lean with the wind of the game in the vertex shader, so a frame costs nothing but a clock. Rise, size and density are ESTIMATED.
const SEEN = 260;
const FLUES = 10;
const PUFFS = 14;

export function createSmoke(THREE, scene) {
  let mesh = null;
  let key = '';
  const U = { uSmkT: { value: 0 }, uSmkK: { value: 0 }, uSmkWind: { value: new THREE.Vector2(.5, .2) }, uSmkLight: { value: new THREE.Color(1, 1, 1) } };

  function make() {
    const n = FLUES * PUFFS;
    const corner = new Float32Array(n * 12);
    const index = new Uint16Array(n * 6);
    for (let i = 0; i < n; i++) {
      corner.set([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], i * 12);
      index.set([0, 1, 2, 0, 2, 3].map(v => v + i * 4), i * 6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(corner, 3));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    g.setAttribute('aFlue', new THREE.BufferAttribute(new Float32Array(n * 16), 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: U,
      vertexShader: `attribute vec4 aFlue; uniform float uSmkT; uniform vec2 uSmkWind; varying vec3 vSmk;
void main() {
  float t = fract(uSmkT / 9. + aFlue.w), s = .16 + 1.5 * t, a = aFlue.w * 40.;
  vec3 p = aFlue.xyz + vec3(uSmkWind.x, 0., uSmkWind.y) * t * t * 7. + vec3(sin(a + t * 5.) * .3 * t, 5.2 * t * (1. - .35 * t), cos(a * 1.3 + t * 4.) * .3 * t);
  vSmk = vec3(position.xy, t);
  vec4 v = viewMatrix * vec4(p, 1.); v.xy += position.xy * s; gl_Position = projectionMatrix * v;
}`,
      fragmentShader: `uniform float uSmkK; uniform vec3 uSmkLight; varying vec3 vSmk;
void main() {
  float d = 1. - dot(vSmk.xy, vSmk.xy); if (d <= 0.) discard;
  gl_FragColor = vec4(uSmkLight * .8, d * d * .34 * uSmkK * smoothstep(0., .08, vSmk.z) * (1. - vSmk.z));
  #include <colorspace_fragment>
}`,
    });
    mesh = new THREE.Mesh(g, m);
    mesh.name = 'village-smoke';
    mesh.renderOrder = 2;
    mesh.onBeforeRender = () => { U.uSmkT.value = performance.now() / 1000 % 9e3; };
  }

  return {
    get mesh() { return mesh; },
    /** flues: [[x, y, z], ...]; k: 0 no fire to 1; light: 0 night to 1 day; wind: [x, z] metres a second */
    show(flues, px, pz, k, light, wind) {
      const near = k < .03 ? [] : flues.filter(f => Math.hypot(f[0] - px, f[2] - pz) < SEEN).slice(0, FLUES);
      if (!near.length) {
        mesh?.removeFromParent();
        key = '';
        return;
      }
      if (!mesh) make();
      U.uSmkK.value = k;
      U.uSmkLight.value.setScalar(.12 + .88 * light);
      U.uSmkWind.value.set(...wind);
      const now = near.join(';');
      if (now !== key) {
        key = now;
        const a = mesh.geometry.attributes.aFlue;
        near.forEach((f, i) => {
          for (let n = 0; n < PUFFS; n++) for (let e = 0; e < 4; e++) a.array.set([...f, (n + (i * .37) % 1) / PUFFS], ((i * PUFFS + n) * 4 + e) * 4);
        });
        a.needsUpdate = true;
        mesh.geometry.setDrawRange(0, near.length * PUFFS * 6);
        mesh.geometry.boundingSphere.center.set(...near[0]);
        mesh.geometry.boundingSphere.radius = SEEN * 2;
      }
      if (!mesh.parent) scene.add(mesh);
    },
    dispose() {
      mesh?.removeFromParent();
      mesh?.geometry.dispose();
      mesh?.material.dispose();
      mesh = null;
      key = '';
    },
  };
}
