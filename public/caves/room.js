// Inside a cave, on the shell of public/walkin/room.js. The body of the visitor stays at the gate, so that no other part of the city is fetched: every SEGMENT
// metres of the trail the cave is moved back.
import { enterRoom } from '../walkin/room.js';
import { createFlight } from './bats.js';
import { placeEye } from './camera.js';
import { createCrew } from './crew.js';
import { caveMaterial } from './mesh.js';
import { createPieces } from './pieces.js';
import { planRoute } from './route.js';
import { createCaveSound } from './sound.js';
import { SEGMENT, createWalker, segmentOf, walk } from './walk.js';
const { max, min } = Math;
const EXPOSURE = .8;     // the eye has got used to the dark; outside it follows the sun
const HEAD = { dark: 1.7, lit: .16 }, DISTANCE = 3.6;

/** Floor plan of the stretch round the visitor for the minimap (public/ui/indoor-map.js) */
export function planOf(R, k, O) {
  const from = max(0, k * SEGMENT - 6), to = min(R.L, (k + 1) * SEGMENT + 6), ext = [Infinity, -Infinity, Infinity, -Infinity], walls = [];
  for (let s = from; s < to; s += 2) for (const e of [-1, 1]) {
    const [x, z] = R.side(s, e * min(R.w(s) / 2, 14));
    ext[0] = min(ext[0], x - 1); ext[1] = max(ext[1], x + 1); ext[2] = min(ext[2], z - 1); ext[3] = max(ext[3], z + 1);
    walls.push([x - .5, z - .5, x + .5, z + .5]);
  }
  const [dx, dz] = R.side(from ? to - 1 : 1, 0);
  return { O: { ...O }, act: null, built: { ext, walls, solid: [], spots: [{ id: 'door', x: dx, z: dz }] } };
}

/** ctx: { K, cave, low, asleep, canEnter?, onStep(c, dt), near(c, out), onLeave(c, back) } -> the room, or null when the visitor has gone elsewhere */
export async function enterCave({ K, cave, low, asleep, ...calls }) {
  const { THREE: T } = K, { st: s } = K.G(), R = planRoute(cave), body = new T.Group(), material = caveMaterial(T), pieces = createPieces(T, R, body, material, { low, asleep }), c = createWalker(R);
  const drop = () => { pieces.dispose(); material.dispose(); };

  function furnish({ scene, root, zero, from, place }) {
    const sky = new T.HemisphereLight(0xffe2ba, 0x4a4238, 1), lamp = new T.DirectionalLight(0xffdcae, .8), flight = cave.bats && createFlight(T, R, material);
    let sound;
    scene.background = new T.Color(0x010102);
    root.add(body); scene.add(sky, lamp, lamp.target);
    if (flight) body.add(flight.mesh);
    material.uniforms.uHead.value = cave.dark ? HEAD.dark : HEAD.lit;
    let segment = 0;
    function shift(k) {
      segment = k;
      const m = min(R.L, k * SEGMENT);
      zero.x = from.x - R.x(m); zero.y = from.y - R.y(m); zero.z = from.z - R.z(m);
      root.position.set(zero.x, zero.y, zero.z);
      root.updateMatrixWorld(true);
      view.plan = planOf(R, k, zero);
    }
    const view = {
      c, plan: null,
      ready() { sound = createCaveSound(R, low); },
      room: { cave, route: R, pieces, material, to(m) { c.s = m; c.u = 0; [c.x, c.z] = R.side(m, 0); c.y = R.y(m); c.yaw = R.yaw(m); c.far = max(c.far, m); shift(Math.floor(m / SEGMENT)); place(); } },
      walk(dt, ahead, right, camYaw, hurry, jump) {
        walk(R, c, dt, ahead, right, camYaw, hurry, jump);
        const k = segmentOf(c.s, segment);
        if (k !== segment) shift(k);
      },
      step(dt, crew, distance) { crew?.step(dt, c.s); sound.step(dt, c.s, s.camYaw, distance); flight?.step(dt, c.s, asleep); },
      eye(look, eye, target) { pieces.step(c.s); const seen = placeEye(R, c, look, eye, target); material.uniforms.uEye.value.copy(eye); return seen; },
      light(camera, dt) {
        material.uniforms.uTime.value = (material.uniforms.uTime.value + dt) % 1000;
        lamp.position.copy(camera.position); lamp.target.position.copy(s.pos); lamp.target.updateMatrixWorld();
      },
      crew: npc => createCrew(R, npc, zero, scene, low),
      dispose() { sound?.stop(); flight?.dispose(); drop(); },
    };
    shift(0);
    return view;
  }
  return enterRoom({
    K, ...calls, furnish, abandon: drop, work: () => pieces.step(c.s, 12), door: { ...cave.gate, kind: 'cave', id: cave.id },
    look: { key: 'cv', icon: '🕯️', title: cave.ko, colour: '#050607', exposure: EXPOSURE, pitch: .1, distance: DISTANCE },
  });
}
