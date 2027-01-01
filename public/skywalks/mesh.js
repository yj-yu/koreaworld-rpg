// One mesh for a whole bridge: one draw call. The corners carry what kit.js packs into aNat: the kind of floor or part, how brightly it shines at night and
// how far it swings. The floor pattern (open grating, planks, glass panels) is drawn in the shader from the place on the deck, so that it costs no triangles.
import { LAG } from './sway.js';

export const FLOOR = { grating: .2, wood: .4, glass: .6 };
export const GATE = .8;

const VERTEX = `
  vNat = aNat.xy;
  vDeck = vec2(dot(position.xz, uDir), dot(position.xz, vec2(uDir.y, -uDir.x)));
  if (abs(aNat.x - ${GATE}) < .05) transformed *= uGate;
  transformed.y += uSize.x * aNat.w * sin(uTurn.x + ${LAG} * vDeck.x);
  transformed.xz += vec2(uDir.y, -uDir.x) * uSize.y * aNat.w * sin(uTurn.y);
`;
const FLOORS = `
  float kind = vNat.x, far = smoothstep(9., 30., vViewPosition.z);
  if (abs(kind - ${FLOOR.grating}) < .05) {
    // bearing bars every 4 cm along the bridge, cross rods every 10 cm; from farther away their mean shade
    vec2 g = abs(fract(vDeck.yx / vec2(.04, .1)) - .5);
    float bar = max(step(.36, g.x), step(.43, g.y));
    if (bar < .5 && far < .02) discard;
    diffuseColor.rgb *= mix(mix(.12, 1., bar), .5, far);
  } else if (abs(kind - ${FLOOR.wood}) < .05) {
    float plank = vDeck.x / .145, gap = step(.06, fract(plank));
    diffuseColor.rgb *= mix(gap, .94, far) * (.86 + .22 * fract(sin(floor(plank) * 12.9898) * 43758.5));
  } else if (abs(kind - ${FLOOR.glass}) < .05) {
    vec2 g = abs(fract(vec2(vDeck.x / 1.2, vDeck.y / 1.)) - .5);
    float frame = step(.46, max(g.x, g.y));
    diffuseColor.rgb = mix(diffuseColor.rgb * (.55 + .45 * smoothstep(.0, 1., normalize(vViewPosition).z)), vec3(.2), frame * (1. - far));
  }
`;
// white lamps, or colours that wander slowly along the bridge where the sources tell of a show of lights
const LIGHT = `
  vec3 hue = mix(vec3(1., .93, .8), .55 + .45 * cos(6.2832 * (vDeck.x * .008 + uTime * .035 + vec3(0., .33, .67))), uMedia);
  totalEmissiveRadiance += hue * vNat.y * uNight * 1.5;
`;

/** shape: done() of sculpt(); dir: [x, z] along the bridge; media: the lights change their colours */
export function bridgeMesh(THREE, shape, dir, media) {
  const geo = new THREE.BufferGeometry(), A = THREE.BufferAttribute;
  geo.setAttribute('position', new A(shape.p, 3));
  geo.setAttribute('normal', new A(shape.v, 4, true));
  geo.setAttribute('color', new A(shape.c, 4, true));
  geo.setAttribute('aNat', new A(shape.k, 4, true));
  geo.computeBoundingSphere();
  const U = { uDir: { value: new THREE.Vector2(...dir) }, uSize: { value: new THREE.Vector2() }, uTurn: { value: new THREE.Vector2() }, uGate: { value: 0 }, uNight: { value: 0 }, uTime: { value: 0 }, uMedia: { value: media ? 1 : 0 } };
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'attribute vec4 aNat;\nuniform vec2 uDir, uSize, uTurn;\nuniform float uGate;\nvarying vec2 vNat, vDeck;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + VERTEX);
    s.fragmentShader = 'uniform float uNight, uTime, uMedia;\nvarying vec2 vNat, vDeck;\n' + s.fragmentShader
      .replace('#include <alphatest_fragment>', FLOORS + '#include <alphatest_fragment>')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + LIGHT);
  };
  mat.customProgramCacheKey = () => 'skywalk';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'skywalk'; mesh.receiveShadow = true; // it casts none: the deck is high up, and its triangles would count twice
 
  mesh.position.set(shape.ax, 0, shape.az); mesh.updateMatrixWorld();
  return { mesh, U, dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); } };
}
