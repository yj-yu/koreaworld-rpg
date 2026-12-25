// Weathered street furniture (public/app-ext/prop-wear.js) as one mesh, as copies and as a batch, plain and glossy.
import { camera, converted, daylight, n, picture, steadySlopes } from './facade-kit.js';
import { wearProp } from '/public/app-ext/prop-wear.js';
import { thinLine } from '/public/lib/thin-line.js';
import { setts } from '/public/props/ped-streets.js';
import { patch, tint } from '/public/props/prop-dress.js';

const wave = (x, f) => .5 + .5 * Math.sin(6.2832 * x * f);
async function worn(T, gl) {
  if (!gl) await import('/src/webgpu/draw-lists.js');
  const scene = new T.Scene(); daylight(T, scene);
  const map = n(picture(T, 64, (x, y) => [wave(x, 3), wave(y, 4), wave(x + y, 2), wave(x - y, 5)]));
  const box = () => { const g = new T.BoxGeometry(1, 1.6, 1).toNonIndexed(), count = g.attributes.position.count; g.setAttribute('color', new T.Float32BufferAttribute(Float32Array.from({ length: count * 3 }, (_, i) => .35 + .1 * (i % 3)), 3)); return g; };
  const place = new T.Matrix4(), at = (x, y, s) => place.makeScale(s, 1.2 - s * .3, s).setPosition(x, y, 0);
  ['MeshLambertMaterial', 'MeshStandardMaterial'].forEach((type, row) => {
    const make = () => {
      const m = wearProp(new T[type]({ vertexColors: true })), patched = m.onBeforeCompile;
      m.onBeforeCompile = (s, r) => { patched.call(m, s, r); s.uniforms.uWear = n(1); s.uniforms.tWear = map; steadySlopes(s); };
      return converted(T, m);
    };
    const y = 1.2 - row * 2.4, one = new T.Mesh(box(), make()); one.position.set(-3.4, y, 0);
    const copies = new T.InstancedMesh(box(), make(), 2); copies.setMatrixAt(0, at(-1.7, y, 1)); copies.setMatrixAt(1, at(-.2, y, .7));
    const batch = new T.BatchedMesh(3, 200, 0, make()), shape = batch.addGeometry(box());
    for (let i = 0; i < 3; i++) batch.setMatrixAt(batch.addInstance(shape), at(1.1 + i * 1.3, y, .6 + i * .2));
    batch.setVisibleAt(1, false); // the entry no longer equals the turn it is drawn in
    copies.frustumCulled = batch.frustumCulled = false; scene.add(one, copies, batch);
  });
  return { scene, views: [['front', camera(T, [0, 1, 9], [0, 0, 0], 50)], ['side', camera(T, [6, 3, 7], [0, 0, 0], 50)]] };
}
// Furniture painted by the colour of its copy (public/props/prop-dress.js). In a batch the paint is looked up by the draw list.
async function painted(T, gl) {
  if (!gl) await import('/src/webgpu/draw-lists.js');
  const scene = new T.Scene(); daylight(T, scene);
  const box = () => { const g = new T.BoxGeometry(1, 1.6, 1).toNonIndexed(); g.setAttribute('color', new T.Float32BufferAttribute(Float32Array.from({ length: g.attributes.position.count * 3 }, (_, i) => i % 36 < 18 ? 1 : .4), 3)); return g; };
  const make = () => { const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 }); patch(m, 'painted', '', [['color_vertex', tint('step(.99, color.r)')], ['begin_vertex', '#include <begin_vertex>\ntransformed.y *= 1. + iCol.b;']]); return converted(T, m); };
  const place = new T.Matrix4(), paint = [0xc03020, 0x2050c0, 0x209040].map(c => new T.Color(c));
  const copies = new T.InstancedMesh(box(), make(), 2), batch = new T.BatchedMesh(3, 200, 0, make()), shape = batch.addGeometry(box());
  for (let i = 0; i < 2; i++) { copies.setMatrixAt(i, place.makeTranslation(-3 + i * 1.5, 0, 0)); copies.setColorAt(i, paint[i]); }
  for (let i = 0; i < 3; i++) { const k = batch.addInstance(shape); batch.setMatrixAt(k, place.makeTranslation(.4 + i * 1.5, 0, 0)); batch.setColorAt(k, paint[i]); }
  batch.setVisibleAt(1, false);
  copies.frustumCulled = batch.frustumCulled = false; scene.add(copies, batch);
  return { scene, views: [['front', camera(T, [1, 2, 7], [0, 0, 0], 50)]] };
}
// Overhead wires (public/lib/thin-line.js) fade with distance on both sides alike: solid near, faint far.
async function wires(T) {
  const scene = new T.Scene(); scene.background = new T.Color(0xc8d0d8);
  const at = []; for (let i = 0; i < 24; i++) { const z = -4 * 1.3 ** i, w = -z; at.push(-w, w * (.35 - i * .03), z, w, w * (.36 - i * .03), z); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3));
  const line = thinLine(new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x1c1d1f })), .03);
  line.material = converted(T, line.material); line.frustumCulled = false; scene.add(line);
  return { scene, views: [['front', camera(T, [0, 0, 0], [0, 0, -10], 50)]] };
}
// Stone setts of the pedestrian streets: slabs in running bond, a band and an edge strip of squares.
async function paving(T) {
  const scene = new T.Scene(); daylight(T, scene);
  const m = new T.MeshLambertMaterial({ vertexColors: true }), g = new T.BoxGeometry(1, 1, 1).toNonIndexed(), M = new T.Matrix4();
  g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(108).fill(1), 3));
  m.onBeforeCompile = s => { setts(s); steadySlopes(s); };
  const copies = new T.InstancedMesh(g, converted(T, m), 4), tone = [[.35, .3, .26], [.35, .3, .26], [.22, .1, .07], [.15, .15, .15]].map(c => new T.Color(...c));
  [[6, .3, 4.3, 0, -.15, 0], [6, .3, 4.3, 0, -.15, -4], [5, .02, .6, 0, .006, 0], [.35, .02, 4.3, 2.8, .004, 0]].forEach(([a, b, c, x, y, z], i) => { copies.setMatrixAt(i, M.makeScale(a, b, c).setPosition(x, y, z)); copies.setColorAt(i, tone[i]); });
  copies.frustumCulled = false; scene.add(copies);
  return { scene, views: [['near', camera(T, [1, 2, 3], [0, 0, -1], 50)], ['far', camera(T, [0, 9, 14], [0, 0, 0], 40)]] };
}
export default { worn, painted, wires, paving };
