// The sea of clouds (운해) round a high summit at dawn: one disc of fog that lies in the valleys under the player and hides what is below it. One draw call,
//   no texture, only there while season.js cloudSea says so; its shader is made the first time such a morning comes.
//   Ridges stand out of it by the depth test; near the ground its edge is soft because the fog thins towards its rim and over rising waves.
// ESTIMATES: height of the fog, how thick it looks, its slow drift. Air is not simulated.
const SIZE = 9000, VERT = `varying vec3 vAt; uniform float uT; void main() { vec4 w = modelMatrix * vec4(position, 1.); w.y += 14. * sin(w.x * .0011 + uT * .02) * sin(w.z * .0013 - uT * .017); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = `precision highp float; varying vec3 vAt; uniform float uT, uK; uniform vec3 uSky, uSun, uEye; uniform vec2 uTo;
float h(vec2 p) { p = fract(p * vec2(.1031, .11369)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
void main() {
  vec2 q = (mod(vAt.xz, 65536.) + uTo * uT * 1.6) * .0022; float a = n(q), b = n(q * 3.1 + a * 1.7), c = a * .6 + b * .4, d = length(vAt.xz - uEye.xz);
  float lit = clamp((n(q + uSun.xz * .22) - a) * 1.6 + .5, 0., 1.), rim = 1. - smoothstep(${(SIZE * .62).toFixed(1)}, ${(SIZE * .98).toFixed(1)}, d), near = smoothstep(30., 240., d + abs(uEye.y - vAt.y));
  vec3 col = mix(vec3(.60, .66, .76), vec3(1., .93, .86), lit) * (.5 + .62 * c); gl_FragColor = vec4(mix(col, uSky, smoothstep(2500., ${(SIZE * .9).toFixed(1)}, d) * .45), uK * rim * near * smoothstep(.12, .5, c + .25));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function createClouds(THREE, scene) {
  let mesh = null; const U = { uT: { value: 0 }, uK: { value: 0 }, uSky: { value: new THREE.Color(.8, .85, .92) }, uSun: { value: new THREE.Vector3(1, .3, 0) }, uEye: { value: new THREE.Vector3() }, uTo: { value: new THREE.Vector2(1, 0) } };
  return {
    get on() { return !!mesh?.visible; },
    /** k 0..1: how much of it; y: height of its surface; to: wind; dt in seconds */
    step(dt, k, x, y, z, to, sky, sun) {
      const v = U.uK.value; U.uK.value += Math.max(-dt * .05, Math.min(dt * .05, k - v)); if (!mesh && U.uK.value < .02) return;
      if (!mesh) { const g = new THREE.CircleGeometry(SIZE, 40, 0, Math.PI * 2); g.rotateX(-Math.PI / 2); mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: false })); mesh.name = 'mountain-cloud-sea'; mesh.frustumCulled = false; mesh.renderOrder = 3; scene.add(mesh); }
      mesh.visible = U.uK.value > .02; mesh.position.set(x, y, z); U.uT.value = (U.uT.value + dt) % 36e3; U.uEye.value.set(x, y + 300, z); U.uTo.value.set(...to); if (sky) U.uSky.value.copy(sky); if (sun) U.uSun.value.copy(sun).normalize();
    },
    dispose() { if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh = null; } },
  };
}
