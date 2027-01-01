// What moves on the open grounds outside Seoul (public/grounds/motion): the table of tracks read in the vertex shader. The still parts stand beside it, from the shared mesh.
import { camera, converted, daylight } from './facade-kit.js';
import { sculpt, naturePool } from '/public/nature/kit.js';
import { take } from '/public/grounds/motion/claims.js';
import { EVER } from '/public/grounds/motion/plan.js';
import { shape } from '/public/grounds/motion/shapes.js';
import { createMesh } from '/public/grounds/motion/mesh.js';
import * as sky from '/public/grounds/construction/skyline.js';
import * as ground from '/public/grounds/construction/theme.js';
import * as tall from '/public/grounds/rides/skyline.js';
import * as low from '/public/grounds/rides/theme.js';
import * as school from '/public/grounds/training/theme.js';
import * as water from '/public/grounds/standing/theme.js';
import { store as building } from '/public/grounds/construction/real.js';
import { store as training } from '/public/grounds/training/real.js';
import { crane } from '/public/grounds/motion/machines/crane.js';
import { dump, excavator } from '/public/grounds/motion/machines/diggers.js';
import { carousel, swing } from '/public/grounds/motion/machines/rounds.js';
import { ship } from '/public/grounds/motion/machines/tall.js';
import { cabins, wheel } from '/public/grounds/motion/machines/wheel.js';
import { signal } from '/public/grounds/motion/machines/signals.js';
import { fountain } from '/public/grounds/motion/machines/water.js';

const yaw = .3;
const thing = (kind, x, z, more = {}) => ({ kind, x, z, yaw, look: 1, seed: 5, k: kind + x, r: 30, state: 'lit', ...more });
const flats = thing('tower', -40, -46, { long: 40, wide: 13, floors: 20, built: 9 });
const PLACES = [
  [sky, flats],
  [sky, thing('crane', -42, -30, { type: 0, high: 40, reach: 40 }), crane, 'work'],
  [ground, thing('excavator', -20, -10, { yaw: 1.2 }), excavator, 'work'],
  [ground, thing('dump', -34, -6, { yaw: 1.9, look: 4 }), dump, 'work'],
  ...['frame', 'cabins'].map((part, i) => [tall, thing('wheel', 40, -50, { size: 40, part, k: 'wheel' + part }), [wheel, cabins][i], 'open']),
  [tall, thing('swing', 14, -34, { size: 14 }), swing, 'open'],
  [tall, thing('ship', 48, -14), ship, 'open'],
  [low, thing('carousel', 22, -12, { size: 12 }), carousel, 'open'],
  [school, thing('signal', 6, 2, { piece: { shape: 'signal', w: 1.8, d: .6 } }), signal, 'run'],
  [water, thing('basin', -2, -12, { wide: 6, deep: 6, high: 3, notes: 0, state: 2 }), fountain, 'run'],
];

async function groundsMotion(T) {
  const scene = new T.Scene();
  daylight(T, scene);
  const floor = new T.Mesh(new T.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: 0x6f6a58 }));
  floor.receiveShadow = true;
  scene.add(floor);
  for (const s of [building, training]) s.near = () => (s === building ? [flats] : []);
  const env = { THREE: T, H: () => 0, cover: () => 11, free: () => true, road: () => null, day: 195, hour: 14 };
  const parts = [];
  const list = [];
  for (const [module, site, kind, mode] of PLACES) {
    let place = null;
    take(new Set(kind ? [site] : []), function* (_, p) { place = p; });
    const out = { far: sculpt(), near: sculpt(), coll: [], solid() {}, text() {}, path() {}, crown() {} };
    for (const _ of module.build(site, env, out));
    const [far, near] = [out.far.done(), out.near.done()];
    parts.push({ id: site.k, d: 1, g: far }, { id: site.k + '+', d: 2, g: near });
    if (!kind) continue;
    const plan = kind.plan(site, mode, place, env);
    for (const _ of shape(plan));
    list.push({ plan, begin: -EVER, until: EVER, near: true });
  }
  take(new Set(), null);
  const pool = naturePool(T, scene);
  pool.show(parts);
  let now = 0;
  const motion = createMesh(T, scene, () => now);
  now = 1.8e9;
  motion.show(list, 0, 0);
  const { mesh } = motion;
  const { onBeforeRender } = mesh;
  mesh.material = converted(T, mesh.material);
  pool.mesh.material = converted(T, pool.mesh.material);
  const view = (name, a, b, t, fov = 60, glow = 0) => [name, camera(T, a, b, fov), () => {
    now = 1.8e9 + t;
    mesh.onBeforeRender = onBeforeRender;
    onBeforeRender();
    motion.uniforms.uGmGlow.value = glow;
  }];
  return {
    scene,
    views: [
      view('site', [8, 16, 26], [-34, 18, -34], 40), view('siteLater', [8, 16, 26], [-34, 18, -34], 95),
      view('park', [2, 9, 22], [36, 12, -34], 60), view('parkLater', [2, 9, 22], [36, 12, -34], 96.4),
      view('digger', [-10, 5, 4], [-24, 2, -10], 12), view('diggerLater', [-10, 5, 4], [-24, 2, -10], 20.5),
      view('carousel', [30, 6, 0], [22, 1.6, -12], 70, 40, 1),
    ],
  };
}
export default { groundsMotion };
