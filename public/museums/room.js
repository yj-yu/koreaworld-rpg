// Inside a museum: a scene of its own that stands in for the city while the visitor is in it, as in the greenhouse of Seoul Forest (public/sights/insecthouse.js).
// The renderer draws this scene instead of the world, walking.js hands the steps to control() through st.seat, st.home gives the E key, the floor plan and the way
// out. Nothing of it is left after leave().
import { open as openPlace, roomId } from '../online/place.js';
import { visitor } from '../lib/visitor.js';
import { roomShaders } from '../lib/room-shaders.js';
import { indoorUi } from '../interact/indoor-ui.js';
import { createCrew } from './crew.js';
import { fitOut } from './fit.js';
import { createLabels } from './labels.js';
import { createSink, hallMaterials, hallMesh } from './mesh.js';
import { planMuseum } from './plan.js';
import { createHush } from './sound.js';
import { createWalker, placeEye, walk } from './walk.js';
const { hypot, min, PI } = Math;
const EXPOSURE = 1, DISTANCE = 3.4;

/** ctx: { K, museum, at (the door outside), low, onStep(room, dt), near(room, out), onLeave(room, back) } -> the room, or null when the visitor has gone elsewhere */
export async function enterMuseum({ K, museum, at, low, onStep, near, onLeave }) {
  const { THREE: T, L } = K, g = K.G(), s = g.st, renderer = g.renderer, camera = g.camera, valid = visitor(K), from = { x: s.pos.x, y: s.pos.y, z: s.pos.z }, fade = document.createElement('div');
  fade.style.cssText = 'position:fixed;inset:0;background:#0a0b0c;opacity:0;pointer-events:none;z-index:60;transition:opacity .3s';
  document.body.append(fade);
  fade.getBoundingClientRect();
  fade.style.opacity = 1;
  const rest = ms => new Promise(done => setTimeout(done, ms)), arrived = () => valid() && K.onFoot() && !s.home && hypot(s.pos.x - from.x, s.pos.z - from.z) < 5;
  const c = createWalker();
  let P, made, layout;
  try {
    [layout] = await Promise.all([museum.interior?.(), rest(320)]);
    P = layout ? layout.plan(museum) : planMuseum(museum);
    if (P.entry) c.z = P.entry.z;
    const job = (layout?.fit || fitOut)(P, createSink);
    for (let t = performance.now(); arrived(); ) { made = job.next(); if (made.done) break; if (performance.now() - t > 12) { await rest(0); t = performance.now(); } }
  } catch (e) { fade.remove(); throw e; }
  if (!made?.done || !arrived()) { fade.remove(); return null; }

  const scene = new T.Scene(), root = new T.Group(), M = (layout?.materials || hallMaterials)(T), solid = hallMesh(T, made.value.solid, M.solid, 'museum-halls'), glass = hallMesh(T, made.value.glass, M.glass, 'museum-glass'), labels = (layout?.labels || createLabels)(T, museum, P);
  const zero = { ...from }, sky = new T.HemisphereLight(0xfff2e0, 0x6a5f54, 1.5), lamp = new T.DirectionalLight(0xffecd0, 1.5), hush = createHush(), eye = new T.Vector3(), target = new T.Vector3();
  glass.renderOrder = 3;
  scene.background = new T.Color(0x060606);
  root.position.set(zero.x, zero.y, zero.z); root.add(solid, glass, labels.mesh); scene.add(root, sky, lamp, lamp.target); root.updateMatrixWorld(true);
  const built = await roomShaders(renderer, scene, camera, { guests: [g.getPerson?.()], quit: () => !arrived(), name: L(museum.ko) }).catch(e => (console.warn('[museums] shaders', e), true));
  if (!built || !arrived()) { fade.remove(); solid.geometry.dispose(); glass.geometry.dispose(); labels.dispose(); M.dispose(); return null; }
  const kept = { camPitch: s.camPitch, camDist: s.camDist, near: camera.near };
  let crew = null, npc = null, over = false, px = 0, pz = 0;

  function place() { s.pos.set(zero.x + c.x, zero.y + (c.y || 0), zero.z + c.z); px = s.pos.x; pz = s.pos.z; s.yaw = c.yaw; s.vy = 0; s.onGround = true; }
  const live = () => !over && valid() && s.home === home && s.seat === control && s.mode === 'walk' && hypot(s.pos.x - px, s.pos.z - pz) < 3;
  function control(dt) {
    if (!live()) { leave(true); return false; }
    dt = min(dt || 1 / 60, .1);
    const key = g.keys, stick = g.mobile?.axes?.(), on = (a, b) => key.has(a) || key.has(b) ? 1 : 0, x = c.x, z = c.z;
    let ahead = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), right = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft');
    if (stick && hypot(stick[0], stick[1]) > .15) { right = stick[0]; ahead = -stick[1]; }
    walk(P, c, dt, ahead, right, s.camYaw, key.has('ShiftLeft') || key.has('ShiftRight'));
    g.velVec?.set((c.x - x) / dt, 0, (c.z - z) / dt);
    place();
    hush.step(dt, crew?.step(dt, c));
    onStep(room, dt);
    return true;
  }
  control.walks = () => !over;
  Object.defineProperties(control, { indoors: { get: () => !over }, focusY: { get: () => 1.5 } });
  const home = { active: true, room: { O: zero, act: null, built: { ext: P.ext, walls: P.walls, solid: P.solids, spots: [{ id: 'door', x: 0, z: -.4 }] } }, near: out => { if (live()) near(room, out); }, exit: stay => leave(stay) };

  const draw0 = renderer.render;
  function render(sc, cam) {
    if (over || sc !== g.scene) return draw0.call(renderer, sc, cam);
    if (!live()) { leave(true); return draw0.call(renderer, sc, cam); }
    const person = g.getPerson?.() || null, parent = person?.parent, visible = person?.visible, seen = placeEye(P, c, { yaw: s.camYaw, pitch: s.camPitch, dist: min(s.camDist, 5), own: !!g.cj?.fp }, eye, target);
    M.eye.copy(eye);
    cam.position.set(zero.x + eye.x, zero.y + eye.y, zero.z + eye.z);
    if (cam.near !== .06) { cam.near = .06; cam.updateProjectionMatrix(); }
    cam.lookAt(zero.x + target.x, zero.y + target.y, zero.z + target.z);
    cam.updateMatrixWorld();
    lamp.position.copy(s.pos).y += 4; lamp.position.x += 1.4; lamp.target.position.copy(s.pos); lamp.target.updateMatrixWorld();
    if (person) { person.position.copy(s.pos); person.rotation.set(0, c.yaw, 0); person.visible = seen; scene.add(person); }
    const e = renderer.toneMappingExposure;
    renderer.toneMappingExposure = EXPOSURE;
    try { draw0.call(renderer, scene, cam); } finally { renderer.toneMappingExposure = e; if (person) { if (parent) parent.add(person); else person.removeFromParent(); person.visible = visible; } }
  }

  /** stay: the visitor is somewhere else already and must not be brought back to the door */
  function leave(stay = false) {
    if (over) return;
    const back = stay !== true && live();
    over = true;
    company(); hush.stop(); bar.dispose();
    if (renderer.render === render) renderer.render = draw0;
    if (npc && npc.guests === crew.guests) { npc.guests = []; npc.guestOnly = false; }
    if (s.home === home) s.home = null;
    if (s.seat === control) s.seat = null;
    document.body.classList.remove('mu-in');
    if (!s.home?.active) document.body.classList.remove('hm-in');
    style.remove();
    s.camDist = kept.camDist;
    camera.near = kept.near; camera.updateProjectionMatrix();
    solid.geometry.dispose(); glass.geometry.dispose(); labels.dispose(); M.dispose(); scene.clear();
    if (back) {
      s.pos.set(from.x, from.y, from.z); s.yaw = at.yaw; s.camYaw = s.yaw + PI; s.camPitch = kept.camPitch; s.vy = 0;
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
  style.textContent = 'body.mu-in #mu-ui{display:flex}body.mu-in #hm-ui{display:none!important}';
  document.head.append(style);
  document.body.classList.add('hm-in', 'mu-in');
  const bar = indoorUi({ cls: 'hm-in', id: 'mu-ui', active: live, toast: m => g.toast?.(m), noOut: L('밖으로 나가면 쓸 수 있어요') });
  bar.draw(['🏛️', L(museum.ko)], [['x', L('밖으로 나가기'), () => leave()]]);
  place();
  s.home = home; s.seat = control;
  s.camYaw = c.yaw + PI; s.camPitch = P.entry?.pitch ?? .12; s.camDist = DISTANCE;
  g.velVec?.set(0, 0, 0);
  const company = openPlace({ id: roomId('museum', museum.id, at.x, at.z), scene, o: zero, at: { x: at.x, z: at.z } });
  renderer.render = render;
  fade.style.opacity = 0;

  /** Citizens come when the people of the game are there; a visit does not wait for them */
  async function people() {
    const n = (typeof g.npc === 'function' ? g.npc() : g.npc) || await g.ensureNpc?.().catch(() => null);
    await n?.readyPromise;
    if (over || !n?.citizens?.length) return;
    npc = n;
    crew = createCrew(P, n, zero, scene, low);
    n.guests = crew.guests; n.guestOnly = true;
  }
  const room = { museum, plan: P, walker: c, root, scene, triangles: made.value.triangles, leave, get crew() { return crew; }, get over() { return over; }, to(x, z, yaw = c.yaw) { c.x = x; c.z = z; c.yaw = yaw; place(); s.camYaw = yaw + PI; } };
  people().catch(e => console.warn('[museums]', e));
  return room;
}
