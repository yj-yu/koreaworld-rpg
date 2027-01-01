// Inside a cave: a scene of its own that stands in for the city while the visitor is in it, as the greenhouse of Seoul Forest does (public/sights/insecthouse.js).
// The renderer draws this scene instead of the world, walking.js hands the steps to control() through st.seat, and st.home gives the E key, the floor plan and the
// way out. The body of the visitor stays at the gate, so that no other part of the city is fetched: every SEGMENT metres of the trail the cave is moved back.
// Nothing of it is left after leave().
import { open as openPlace, roomId } from '../online/place.js';
import { visitor } from '../lib/visitor.js';
import { roomShaders } from '../lib/room-shaders.js';
import { indoorUi } from '../interact/indoor-ui.js';
import { createFlight } from './bats.js';
import { placeEye } from './camera.js';
import { createCrew } from './crew.js';
import { caveMaterial } from './mesh.js';
import { createPieces } from './pieces.js';
import { planRoute } from './route.js';
import { createCaveSound } from './sound.js';
import { SEGMENT, createWalker, segmentOf, walk } from './walk.js';
const { cos, hypot, max, min, PI, sin } = Math;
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

/** ctx: { K, cave, low, asleep, onStep(c, dt), near(c, out), onLeave(c, back) } -> the room, or null when the visitor has gone elsewhere */
export async function enterCave({ K, cave, low, asleep, onStep, near, onLeave }) {
  const { THREE: T, L } = K, g = K.G(), s = g.st, renderer = g.renderer, camera = g.camera, valid = visitor(K);
  const from = { x: s.pos.x, y: s.pos.y, z: s.pos.z }, fade = document.createElement('div');
  fade.style.cssText = 'position:fixed;inset:0;background:#050607;opacity:0;pointer-events:none;z-index:60;transition:opacity .3s';
  document.body.append(fade);
  fade.getBoundingClientRect();
  fade.style.opacity = 1;
  const rest = ms => new Promise(done => setTimeout(done, ms));
  const R = planRoute(cave), scene = new T.Scene(), root = new T.Group(), material = caveMaterial(T), zero = { x: from.x, y: from.y, z: from.z };
  const pieces = createPieces(T, R, root, material, { low, asleep }), c = createWalker(R);
  const arrived = () => valid() && K.onFoot() && !s.home && hypot(s.pos.x - from.x, s.pos.z - from.z) < 5;
  const abandon = () => { pieces.dispose(); material.dispose(); fade.remove(); return null; };
  try {
    await rest(320);
    while (arrived() && !pieces.step(c.s, 12)) await rest(0);
  } catch (e) { abandon(); throw e; }
  if (!arrived()) return abandon();

  scene.background = new T.Color(0x010102);
  const sky = new T.HemisphereLight(0xffe2ba, 0x4a4238, 1), lamp = new T.DirectionalLight(0xffdcae, .8);
  scene.add(root, sky, lamp, lamp.target);
  const flight = cave.bats && createFlight(T, R, material);
  if (flight) root.add(flight.mesh);
  const built = await roomShaders(renderer, scene, camera, { guests: [g.getPerson?.()], quit: () => !arrived(), name: L(cave.ko) }).catch(e => (console.warn('[caves] shaders', e), true));
  if (!built || !arrived()) { flight?.dispose(); return abandon(); }
  const sound = createCaveSound(R, low);
  material.uniforms.uHead.value = cave.dark ? HEAD.dark : HEAD.lit;
  const kept = { camPitch: s.camPitch, camDist: s.camDist, near: camera.near };
  let segment = 0, crew = null, npc = null, over = false, last = 0, px = 0, pz = 0;
  const eye = new T.Vector3(), target = new T.Vector3();

  function shift(k) {
    segment = k;
    const m = min(R.L, k * SEGMENT);
    zero.x = from.x - R.x(m); zero.y = from.y - R.y(m); zero.z = from.z - R.z(m);
    root.position.set(zero.x, zero.y, zero.z);
    root.updateMatrixWorld(true);
    home.room = planOf(R, k, zero);
  }
  function place() {
    s.pos.set(zero.x + c.x, zero.y + c.y, zero.z + c.z);
    px = s.pos.x; pz = s.pos.z;
    s.yaw = c.yaw; s.vy = c.vy; s.onGround = c.grounded;
  }
  const live = () => !over && valid() && s.home === home && s.seat === control && s.mode === 'walk' && hypot(s.pos.x - px, s.pos.z - pz) < 3;

  function control(dt) {
    if (!live()) { leave(true); return false; }
    dt = min(dt || 1 / 60, .1);
    const key = g.keys, stick = g.mobile?.axes?.(), on = (...k) => k.some(q => key.has(q)) ? 1 : 0;
    let ahead = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), right = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft');
    if (stick && hypot(...stick) > .15) { right = stick[0]; ahead = -stick[1]; }
    const x = c.x, z = c.z;
    walk(R, c, dt, ahead, right, s.camYaw, key.has('ShiftLeft') || key.has('ShiftRight'), key.has('Space'));
    g.velVec?.set((c.x - x) / dt, 0, (c.z - z) / dt);
    const k = segmentOf(c.s, segment);
    if (k !== segment) shift(k);
    place();
    crew?.step(dt, c.s);
    sound.step(dt, c.s, s.camYaw, hypot(c.x - x, c.z - z));
    flight?.step(dt, c.s, asleep);
    onStep(room, dt);
    return true;
  }
  control.walks = () => !over;
  Object.defineProperties(control, { indoors: { get: () => !over }, focusY: { get: () => 1.5 } });

  const home = { active: true, room: null, near: out => { if (live()) near(room, out); }, exit: stay => leave(stay) };
  const draw0 = renderer.render;
  function render(sc, cam) {
    if (over || sc !== g.scene) return draw0.call(renderer, sc, cam);
    if (!live()) { leave(true); return draw0.call(renderer, sc, cam); }
    const t = performance.now(), dt = min(.1, (t - (last || t)) / 1000), person = g.getPerson?.() || null, parent = person?.parent, visible = person?.visible;
    last = t;
    pieces.step(c.s);
    material.uniforms.uTime.value = (material.uniforms.uTime.value + dt) % 1000;
    const seen = placeEye(R, c, { yaw: s.camYaw, pitch: s.camPitch, dist: min(s.camDist, 5), own: !!g.cj?.fp }, eye, target);
    material.uniforms.uEye.value.copy(eye);
    cam.position.set(zero.x + eye.x, zero.y + eye.y, zero.z + eye.z);
    if (cam.near !== .06) { cam.near = .06; cam.updateProjectionMatrix(); }
    cam.lookAt(zero.x + target.x, zero.y + target.y, zero.z + target.z);
    cam.updateMatrixWorld();
    lamp.position.copy(cam.position); lamp.target.position.copy(s.pos); lamp.target.updateMatrixWorld();
    if (person) { person.position.copy(s.pos); person.rotation.set(0, c.yaw, 0); person.visible = seen; scene.add(person); }
    const e = renderer.toneMappingExposure;
    renderer.toneMappingExposure = EXPOSURE;
    try { draw0.call(renderer, scene, cam); } finally { renderer.toneMappingExposure = e; if (person) { if (parent) parent.add(person); else person.removeFromParent(); person.visible = visible; } }
  }

  /** stay: the visitor is somewhere else already and must not be brought back to the gate */
  function leave(stay = false) {
    if (over) return;
    const back = stay !== true && live();
    over = true;
    company(); sound.stop(); bar.dispose();
    if (renderer.render === render) renderer.render = draw0;
    if (npc && npc.guests === crew.guests) { npc.guests = []; npc.guestOnly = false; }
    if (s.home === home) s.home = null;
    if (s.seat === control) s.seat = null;
    document.body.classList.remove('cv-in');
    if (!s.home?.active) document.body.classList.remove('hm-in');
    style.remove();
    s.camDist = kept.camDist;
    camera.near = kept.near; camera.updateProjectionMatrix();
    pieces.dispose(); flight?.dispose(); material.dispose(); scene.clear();
    if (back) {
      s.pos.set(from.x, from.y, from.z); s.yaw = cave.gate.yaw; s.camYaw = s.yaw + PI; s.camPitch = kept.camPitch; s.vy = 0; s.onGround = true;
      g.velVec?.set(0, 0, 0);
      const p = g.getPerson?.();
      if (p) { p.visible = true; p.position.copy(s.pos); p.rotation.set(0, s.yaw, 0); }
      fade.style.transition = 'none'; fade.style.opacity = 1;
      fade.getBoundingClientRect();
      fade.style.transition = 'opacity .6s'; fade.style.opacity = 0;
      setTimeout(() => fade.remove(), 700);
    } else fade.remove();
    onLeave(room, back);
  }

  const style = document.createElement('style');
  style.textContent = 'body.cv-in #cv-ui{display:flex}body.cv-in #hm-ui{display:none!important}';
  document.head.append(style);
  document.body.classList.add('hm-in', 'cv-in');
  const bar = indoorUi({ cls: 'hm-in', id: 'cv-ui', active: live, toast: m => g.toast?.(m), noOut: L('밖으로 나가면 쓸 수 있어요') });
  bar.draw(['🕯️', L(cave.ko)], [['x', L('밖으로 나가기'), () => leave()]]);
  shift(0); place();
  s.home = home; s.seat = control;
  s.camYaw = c.yaw + PI; s.camPitch = .1; s.camDist = DISTANCE;
  g.velVec?.set(0, 0, 0);
  const company = openPlace({ id: roomId('cave', cave.id, cave.gate.x, cave.gate.z), scene, o: zero, at: { x: cave.gate.x, z: cave.gate.z } });
  renderer.render = render;
  fade.style.opacity = 0;

  /** Citizens come when the people of the game are there; a visit does not wait for them */
  async function people() {
    const n = (typeof g.npc === 'function' ? g.npc() : g.npc) || await g.ensureNpc?.().catch(() => null);
    await n?.readyPromise;
    if (over || !n?.citizens?.length) return;
    npc = n;
    crew = createCrew(R, n, zero, scene, low);
    n.guests = crew.guests; n.guestOnly = true;
  }
  const room = { cave, route: R, walker: c, pieces, root, scene, material, leave, get crew() { return crew; }, get segment() { return segment; }, get over() { return over; }, to(m) { c.s = m; c.u = 0; [c.x, c.z] = R.side(m, 0); c.y = R.y(m); c.yaw = R.yaw(m); c.far = max(c.far, m); shift(Math.floor(m / SEGMENT)); place(); } };
  people().catch(e => console.warn('[caves]', e));
  return room;
}
