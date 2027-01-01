// Seoripul trees (서리풀 트리): each winter Seocho-gu dresses some of its folded crosswalk shades as Christmas trees.
//   When and where: 1 December to the end of January, ten busy places, 3.5 m high on 2 m2 of ground, LEDs in five colour patterns that
//   come on by themselves at sunset (heraldk.com/article/2025120114254049472, winter 2025; the same dates in other years are an estimate).
//   Six of the ten places are here. Banpo, Isu, Hamjibak and Yeomgok crossings are left out: our data does not say where they are.
//   The tree stands round the folded shade nearest to the place. Shape, ornaments and patterns are estimates: the district changes
//   the design every year. Earlier ones had green garlands with red and gold balls and a ribbon (mediahub.seoul.go.kr/archives/2003457).
//   One mesh, +1 draw, only within NEAR m of a tree. The stand is solid (collider extra list), as the festival huts are.
import { kstMD, inWindow } from './winter-festa.js';

export const SEASON = ['1201', '0131'], HEIGHT = 3.5, NEAR = 300, REACH = 220;
// [lat, lon]: stations from data/subway-stations.json, the Arts Center from data/world-static.json
export const PLACES = { 강남역: [37.4979, 127.0276], 양재역: [37.4841, 127.0344], 교대역: [37.4934, 127.0141], 신사역: [37.51611, 127.01951], 사당역: [37.4766, 126.9817], 예술의전당: [37.4791, 127.0118] };

/** triangles as flat arrays; led > 0: a lamp, its fraction tells the patterns apart (order along the tree) */
export function treeShape() {
  const P = [], C = [], L = [], T = Math.PI * 2;
  const tri = (a, b, c, col, led = 0) => { P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) { C.push(...col); L.push(led); } };
  const GREENS = [[.012, .055, .024], [.018, .08, .034], [.008, .04, .018]], RED = [.42, .012, .015], GOLD = [.72, .42, .07], GLASS = [.75, .72, .62];
  const on = (r, a, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
  const ball = ([x, y, z], r, col, led) => {
    const v = [[r, 0, 0], [0, 0, r], [-r, 0, 0], [0, 0, -r]].map(([a, b, c]) => [x + a, y + b, z + c]), t = [x, y + r, z], b = [x, y - r, z];
    for (let i = 0; i < 4; i++) { const q = v[i], w = v[(i + 1) % 4]; tri(q, t, w, col, led); tri(w, b, q, col, led); }
  };
  // round stand
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * T, b = (i + 1) / 20 * T, c = i % 5 ? RED : GOLD;
    tri(on(.8, a, 0), on(.8, b, 0), on(.76, b, .34), c); tri(on(.8, a, 0), on(.76, b, .34), on(.76, a, .34), c);
    tri(on(.76, a, .34), on(.76, b, .34), [0, .36, 0], GREENS[2]);
  }
  // branches: seven skirts of garland, each with a ragged hem and a dark underside
  const edge = y => .74 * (1 - (y - .4) / (HEIGHT - .4)) + .05, TIERS = 7;
  for (let k = 0; k < TIERS; k++) {
    const y0 = .4 + k * .41, y1 = y0 + .56, n = 26, r0 = edge(y0), r1 = edge(y1) * .62;
    for (let i = 0; i < n; i++) {
      const a = (i + k * .5) / n * T, b = (i + 1 + k * .5) / n * T, m = (a + b) / 2, col = GREENS[(i * 7 + k * 3) % 3];
      const hem = on(r0 * 1.05, m, y0 - .05), ha = on(r0 * .9, a, y0 + .05), hb = on(r0 * .9, b, y0 + .05), ta = on(r1, a, y1), tb = on(r1, b, y1);
      tri(ha, hem, tb, col); tri(ha, tb, ta, GREENS[(i + k) % 3]); tri(hem, hb, tb, col);
      tri(hem, ha, [0, y0 + .12, 0], GREENS[2]); tri(hb, hem, [0, y0 + .12, 0], GREENS[2]);
    }
  }
  // balls and lamps wind up the tree
  const wind = (n, turns, out, put) => { for (let i = 0; i < n; i++) { const t = Math.sqrt((i + .5) / n), y = HEIGHT - .3 - t * (HEIGHT - .75); put(on(edge(y) * out, i * 2.39996 + turns, y), i, (y - .45) / (HEIGHT - .75)); } };
  wind(64, 0, .98, (p, i) => ball(p, .034 + (i % 3) * .008, i % 2 ? RED : GOLD, 0));
  wind(210, 1.1, 1.04, (p, i, h) => ball(p, .021, GLASS, 1 + (i % 5) + Math.min(.98, Math.max(.02, h))));
  // ribbon in front
  for (const s of [-1, 1]) for (const [x, y, dx, dy] of [[0, 2.02, .2, .09], [0, 2.02, .1, -.26]]) {
    const z = edge(y) + .06, a = [x, y, z], b = [x + s * dx, y + dy + .07, z + .02], c = [x + s * dx * (dy < 0 ? 1.3 : 1), y + dy - .07, z + .02];
    for (const t of s > 0 ? [[a, c, b]] : [[a, b, c]]) { tri(...t, RED); tri(t[0], t[2], t[1], RED); }
  }
  // star
  const star = i => { const a = i / 10 * T, r = i % 2 ? .055 : .14; return [Math.sin(a) * r, HEIGHT - .1 + Math.cos(a) * r, 0]; };
  for (let i = 0; i < 10; i++) for (const z of [.035, -.035]) { const a = star(i), b = star(i + 1), m = [0, HEIGHT - .1, z]; z > 0 ? tri(m, b, a, GOLD, 9.5) : tri(m, a, b, GOLD, 9.5); }
  return { P, C, L };
}

/** closed: true once the owner is disposed; the module then clears itself */
export function createShadeTrees({ THREE }, scene, closed = () => false) {
  const G = () => globalThis.__game, uOn = { value: 0 }, uT = { value: 0 }, M = new THREE.Matrix4();
  let mesh = null, at = '', dead = false, box = null;
  const solid = b => {
    const ex = G()?.streamer?.collider;
    if (box) { const i = ex?.extra?.indexOf(box); if (i >= 0) ex.extra.splice(i, 1); }
    box = b; if (b) ex?.extra?.push(b);
  };
  const stand = ([, x, y, z]) => {
    const pts = [];
    for (let i = 0; i < 8; i++) pts.push(x + Math.cos(i * Math.PI / 4) * .8, z + Math.sin(i * Math.PI / 4) * .8);
    return { pts, x0: x - .8, z0: z - .8, x1: x + .8, z1: z + .8, low: y, top: y + HEIGHT, ashade: 1 };
  };
  const hide = () => { if (mesh?.visible) { mesh.visible = false; at = ''; solid(null); } };
  const spots = Object.values(PLACES).map(([lat, lon]) => { const o = G()?.manifest?.origin || { lat: 37.5665, lon: 126.978, kx: 88250, kz: 111320 }; return [(lon - o.lon) * o.kx, (o.lat - lat) * o.kz]; });
  const on = () => { const g = G(), m = g?.month; if (m) return m === 12 || m === 1; return inWindow(kstMD(g?.news?.now?.() ?? Date.now()), SEASON); };
  const build = () => {
    const s = treeShape(), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(s.P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(s.C, 3)); g.setAttribute('aLed', new THREE.Float32BufferAttribute(s.L, 1));
    g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, metalness: 0 });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uOn, uT });
      sh.vertexShader = 'attribute float aLed;\nvarying float vLed;\nvarying float vUp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLed = aLed; vUp = position.y;');
      sh.fragmentShader = 'uniform float uOn;\nuniform float uT;\nvarying float vLed;\nvarying float vUp;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  // five patterns, 8 seconds each: warm white, red and green, blue and white, a rainbow that climbs, twinkling gold
  float pat = floor(mod(uT / 8., 5.)), k = floor(vLed) - 1., h = fract(vLed);
  vec3 warm = vec3(1., .62, .26), c = warm;
  if (pat > 3.5) c = warm * (.35 + .65 * step(.35, fract(uT * .7 + k * .2 + h * 7.)));
  else if (pat > 2.5) c = clamp(abs(fract(h - uT * .12 + vec3(0., .667, .333)) * 6. - 3.) - 1., .04, 1.);
  else if (pat > 1.5) c = mod(k, 2.) < .5 ? vec3(.1, .28, 1.) : vec3(.8, .88, 1.);
  else if (pat > .5) c = mod(k, 2.) < .5 ? vec3(1., .06, .04) : vec3(.05, .9, .16);
  if (vLed > 9.) c = vec3(1., .7, .22);
  // the lamps shine, and light the needles and balls round them a little
  totalEmissiveRadiance += vLed > .5 ? c * uOn * 1.5 : diffuseColor.rgb * (.5 + c) * uOn * 1.1;
}`);
    };
    m.customProgramCacheKey = () => 'shade-trees';
    const o = new THREE.Mesh(g, m); o.name = 'shade-tree'; o.castShadow = o.receiveShadow = true;
    return o;
  };
  function update(px, pz) {
    if (dead) return;
    let best = null;
    if (on()) for (const s of spots) { const d = Math.hypot(s[0] - px, s[1] - pz); if (d < NEAR + REACH && (!best || d < best[0])) best = [d, s]; }
    const folds = best && scene.getObjectByName('seoul-crosswalk-shade-folded');
    let near = null;
    if (folds?.visible) for (let i = 0; i < folds.count; i++) {
      folds.getMatrixAt(i, M); const e = M.elements, d = Math.hypot(e[12] - best[1][0], e[14] - best[1][1]);
      if (d < REACH && (!near || d < near[0])) near = [d, e[12], e[13], e[14]];
    }
    // the shades are only placed near the player: keep the tree while its shade is not in the list
    if (!near || Math.hypot(near[1] - px, near[3] - pz) > NEAR) { if (mesh && !(best && Math.hypot(mesh.position.x - px, mesh.position.z - pz) < NEAR)) hide(); return; }
    if (!mesh) { mesh = build(); scene.add(mesh); }
    const key = near.slice(1).map(v => v.toFixed(2)).join();
    if (key !== at) { at = key; mesh.position.set(near[1], near[2], near[3]); solid(stand(near)); }
    mesh.visible = true;
  }
  function dispose() { if (dead) return; dead = true; clearInterval(iv); clearInterval(tick); solid(null); if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh = null; } }
  const iv = setInterval(() => { if (closed()) return dispose(); const p = G()?.st?.pos; if (p) update(p.x, p.z); }, 1000);
  const tick = setInterval(() => { if (!mesh?.visible) return; uT.value = performance.now() / 1000 % 4000; uOn.value = Math.max(0, Math.min(1, G()?.streetlights?.glow || 0)); }, 100);
  iv.unref?.(); tick.unref?.();
  return { update, get mesh() { return mesh; }, dispose };
}
