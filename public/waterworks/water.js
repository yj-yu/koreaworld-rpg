// The mesh of the moving water: one draw call (three.js draws both faces of a see-through surface apart unless forceSinglePass is set), no shadow, no picture except the face of the notice board. Every gate has its own amount of water, so nothing is
//   rebuilt while the gates move, and nothing is seen of the water of a closed gate. The noise and the grey where a pixel holds more than one ripple follow
//   public/nature/jamsil-weir.js.
import { STEADY } from './flow.js';

const HEAD = `uniform float uFlowT; uniform vec3 uFlowFill; uniform sampler2D uFlowBoard;
varying vec4 vFlow; varying vec3 vFlowP; varying float vFlowOn;
float fh(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
float fn(vec2 p) { vec2 i = floor(p), f = p - i, w = fwidth(p); f = f * f * (3. - 2. * f); float v = mix(mix(fh(i), fh(i + vec2(1., 0.)), f.x), mix(fh(i + vec2(0., 1.)), fh(i + 1.), f.x), f.y); return mix(v, .5, smoothstep(.35, 1.1, max(w.x, w.y))); }
`;
const VERTEX = `attribute vec4 aFlow; uniform float uFlowOn[${STEADY + 1}]; uniform float uFlowT;
varying vec4 vFlow; varying vec3 vFlowP; varying float vFlowOn;
`;
const PLACE = `#include <begin_vertex>
vFlow = aFlow; vFlowOn = uFlowOn[int(aFlow.w + .5)];
if (vFlowOn < .004) transformed = vec3(0., -9999., 0.);
else if (aFlow.x < .5) transformed.y += .2 + 1.1 * vFlowOn;
else if (aFlow.x > 1.5 && aFlow.x < 2.5) transformed.y += aFlow.z * (sqrt(vFlowOn) - 1.) * 6.;
vFlowP = (modelMatrix * vec4(transformed, 1.)).xyz;`;
const COLOUR = `#include <color_fragment>
{ float t = uFlowT, on = vFlowOn, a = 1.; vec3 white = vec3(.80, .85, .86), deep = vec3(.13, .19, .19), c;
  float s = vFlow.y, d = vFlow.z;
  if (vFlow.x < .5) {
    float v = 9. + 14. * on, f = .55 * fn(vec2(s * .9, d * .22 - t * v * .22)) + .45 * fn(vec2(s * 3.1, d * .7 - t * v * .7));
    c = mix(deep * 2.2, white, smoothstep(.12, .62, f + .16 * on + .0035 * d)); a = smoothstep(0., .12, on);
  } else if (vFlow.x < 1.5) {
    float f = .5 * fn(vec2(s * .28, d * 9. - t * .5)) + .5 * fn(vFlowP.xz * .9 + vec2(t * .8, -t * .5)), far = 1. - d;
    c = white; a = smoothstep(.25, .8, f + far * .75 - .3) * smoothstep(0., .25, far) * min(1., .35 + on);
  } else if (vFlow.x < 2.5) {
    float f = .6 * fn(vec2(s * .16, d * 2.2 - t * .55)) + .4 * fn(vec2(s * .5 + 9., d * 5. - t * 1.1));
    c = vec3(.86, .89, .9); a = smoothstep(.3, .85, f + .35 - d * .6) * (1. - d) * smoothstep(0., .12, d + .05) * min(.75, on * 1.6);
  } else if (vFlow.x < 3.5) {
    float f = .6 * fn(vec2(s * 1.7, d * .6 - t * 1.7)) + .4 * fn(vec2(s * 5.3, d * 1.4 - t * 3.1)), fall = smoothstep(1.2, 4.6, d + (f - .5) * 2.);
    c = mix(deep, white, fall * smoothstep(.2, .7, f)); a = mix(.35, .9, fall) * smoothstep(11., 6., d + f * 3.);
  } else c = texture2D(uFlowBoard, vFlow.yz).rgb;
  diffuseColor = vec4(c, a); if (a < .012) discard; }`;

/** lists: createFlow().lists(). near: [x, z] of the middle. picture: canvas of the notice board or null */
export function createWater(THREE, lists, near, picture) {
  const { BufferAttribute: BA } = THREE;
  const on = new Float32Array(STEADY + 1);
  const board = picture && new THREE.CanvasTexture(picture);
  if (board) { board.colorSpace = THREE.SRGBColorSpace; board.anisotropy = 4; }
  const U = { uFlowT: { value: 0 }, uFlowOn: { value: on }, uFlowFill: { value: new THREE.Color(0) }, uFlowBoard: { value: board } };
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new BA(lists.p, 3));
  geo.setAttribute('normal', new BA(lists.n, 3, true));
  geo.setAttribute('aFlow', new BA(lists.k, 4));
  geo.setIndex(new BA(lists.i, 1));
  geo.computeBoundingSphere();
  const mat = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  mat.onBeforeCompile = q => {
    Object.assign(q.uniforms, U);
    q.vertexShader = VERTEX + q.vertexShader.replace('#include <begin_vertex>', PLACE);
    q.fragmentShader = HEAD + q.fragmentShader.replace('#include <color_fragment>', COLOUR).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uFlowFill;');
  };
  mat.customProgramCacheKey = () => 'waterworks-1';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'waterworks-water';
  mesh.position.set(near[0], 0, near[1]);
  mesh.renderOrder = 2; // after the river, so foam lies on water and not on a hole in it
  mesh.onBeforeRender = () => { U.uFlowT.value = performance.now() / 1000 % 1000; };
  return {
    mesh,
    U,
    /** amounts of the gates; steady: water over the fixed sill, and the board */
    set(at, steady) { for (let i = 0; i < at.length && i < STEADY; i++) on[i] = at[i]; on[STEADY] = steady; },
    dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); board?.dispose(); },
  };
}
