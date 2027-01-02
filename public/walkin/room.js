// The shell of a room that stands in for the city while the visitor is in it, as in the greenhouse of Seoul Forest (public/sights/insecthouse.js): a scene of its own
// for museums, caves and literature houses. The renderer draws this scene instead of the world, walking.js hands the steps to control() through st.seat, st.home gives
// the E key, the floor plan and the way out. Nothing of it is left after leave(). What the room looks like and how one walks in it comes from furnish().
import { open as openRoom, roomId } from '../online/place.js';
import { visitor } from '../lib/visitor.js';
import { roomShaders } from '../lib/room-shaders.js';
import { indoorUi } from '../interact/indoor-ui.js';
const { hypot, min, PI } = Math;

function curtain(colour) {
  const it = document.createElement('div'), s = it.style;
  s.cssText = `position:fixed;inset:0;background:${colour};opacity:0;pointer-events:none;z-index:60;transition:opacity .3s`;
  document.body.append(it);
  it.getBoundingClientRect(); s.opacity = 1;
  return {
    remove: () => it.remove(),
    open() { s.opacity = 0; },
    /** shut at once, then opened slowly on the city */
    away() { s.transition = 'none'; s.opacity = 1; it.getBoundingClientRect(); s.transition = 'opacity .6s'; s.opacity = 0; setTimeout(() => it.remove(), 700); },
  };
}

/** look: { key: prefix of the classes on the page, icon, title, colour: of the curtain, exposure, pitch, distance };  door: { kind, id, x, z, yaw } outside
 *  work(): builds for some milliseconds -> whether all is there; abandon(): gives back what was built when the visitor has gone elsewhere
 *  furnish({ scene, root, zero, from, place }) -> {
 *    c: the walker { x, y?, z, yaw }, plan: what the minimap shows, room: what callers get besides the shell's own,
 *    walk(dt, ahead, right, camYaw, hurry), step(dt, crew), eye(look, eye, target) -> whether the walker is seen, light(camera, dt), crew(npc) -> people, dispose() }
 *  canEnter?() checks the original offer until the room takes control.
 *  onStep(room, dt), near(room, out), onLeave(room, back)
 *  -> the room, or null */
export async function enterRoom({ K, look, door, work, abandon, furnish, canEnter, onStep, near, onLeave }) {
  const { THREE: T, L } = K, g = K.G(), s = g.st, { renderer, camera } = g, valid = visitor(K), from = { x: s.pos.x, y: s.pos.y, z: s.pos.z }, fade = curtain(look.colour);
  const rest = ms => new Promise(done => setTimeout(done, ms));
  // A few steps during the fade may still cross a door. A new day or a
  // restored save can also invalidate a paid pass at the same coordinates.
  const arrived = () => valid() && K.onFoot() && !s.home && hypot(s.pos.x - from.x, s.pos.z - from.z) < 5 &&
    (!canEnter || canEnter());
  const giveUp = () => { abandon?.(); fade.remove(); return null; };
  let done = false;
  try {
    await rest(320);
    while (arrived() && !(done = work())) await rest(0);
  } catch (e) { giveUp(); throw e; }
  if (!done || !arrived()) return giveUp();

  const scene = new T.Scene(), root = new T.Group(), zero = { ...from }, eye = new T.Vector3(), target = new T.Vector3(), kept = { camPitch: s.camPitch, camDist: s.camDist, near: camera.near };
  let crew = null, npc = null, over = false, last = 0, px = 0, pz = 0;
  scene.add(root);
  const V = furnish({ scene, root, zero, from, place }), { c } = V;

  // Build programs after furnishing, while the visitor is still outside.
  // The view now owns the materials, including those allocated by work().
  const built = await roomShaders(renderer, scene, camera, {
    guests: [g.getPerson?.()], quit: () => !arrived(), name: L(look.title),
  }).catch(e => (console.warn('[' + door.kind + '] shaders', e), true));
  if (!built || !arrived()) {
    V.dispose();
    scene.clear();
    fade.remove();
    return null;
  }
  V.ready?.();

  function place() {
    s.pos.set(zero.x + c.x, zero.y + (c.y || 0), zero.z + c.z);
    px = s.pos.x; pz = s.pos.z;
    s.yaw = c.yaw; s.vy = c.vy ?? 0; s.onGround = c.grounded ?? true;
  }
  const live = () => !over && valid() && s.home === home && s.seat === control && s.mode === 'walk' && hypot(s.pos.x - px, s.pos.z - pz) < 3;

  function control(dt) {
    if (!live()) { leave(true); return false; }
    dt = min(dt || 1 / 60, .1);
    const key = g.keys, stick = g.mobile?.axes?.(), on = (a, b) => key.has(a) || key.has(b) ? 1 : 0, x = c.x, z = c.z;
    let ahead = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), right = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft');
    if (stick && hypot(stick[0], stick[1]) > .15) { right = stick[0]; ahead = -stick[1]; }
    V.walk(dt, ahead, right, s.camYaw, key.has('ShiftLeft') || key.has('ShiftRight'), key.has('Space'));
    g.velVec?.set((c.x - x) / dt, 0, (c.z - z) / dt);
    place();
    V.step(dt, crew, hypot(c.x - x, c.z - z));
    onStep(room, dt);
    return true;
  }
  control.walks = () => !over;
  Object.defineProperties(control, { indoors: { get: () => !over }, focusY: { get: () => 1.5 } });
  const home = { active: true, get room() { return V.plan; }, near: out => { if (live()) near(room, out); }, exit: stay => leave(stay) };

  const draw0 = renderer.render;
  function render(sc, cam) {
    if (over || sc !== g.scene) return draw0.call(renderer, sc, cam);
    if (!live()) { leave(true); return draw0.call(renderer, sc, cam); }
    const t = performance.now(), dt = min(.1, (t - (last || t)) / 1000), person = g.getPerson?.() || null, parent = person?.parent, visible = person?.visible;
    last = t;
    const seen = V.eye({ yaw: s.camYaw, pitch: s.camPitch, dist: min(s.camDist, 5), own: !!g.cj?.fp }, eye, target);
    cam.position.set(zero.x + eye.x, zero.y + eye.y, zero.z + eye.z);
    if (cam.near !== .06) { cam.near = .06; cam.updateProjectionMatrix(); }
    cam.lookAt(zero.x + target.x, zero.y + target.y, zero.z + target.z);
    cam.updateMatrixWorld();
    V.light(cam, dt);
    if (person) { person.position.copy(s.pos); person.rotation.set(0, c.yaw, 0); person.visible = seen; scene.add(person); }
    const e = renderer.toneMappingExposure;
    renderer.toneMappingExposure = look.exposure;
    try { draw0.call(renderer, scene, cam); } finally { renderer.toneMappingExposure = e; if (person) { if (parent) parent.add(person); else person.removeFromParent(); person.visible = visible; } }
  }

  /** stay: the visitor is somewhere else already and must not be brought back to the door */
  function leave(stay = false) {
    if (over) return;
    const back = stay !== true && live();
    over = true;
    company(); bar.dispose();
    if (renderer.render === render) renderer.render = draw0;
    if (npc && crew && npc.guests === crew.guests) { npc.guests = []; npc.guestOnly = false; }
    if (s.home === home) s.home = null;
    if (s.seat === control) s.seat = null;
    document.body.classList.remove(cls);
    if (!s.home?.active) document.body.classList.remove('hm-in');
    style.remove();
    s.camDist = kept.camDist;
    camera.near = kept.near; camera.updateProjectionMatrix();
    V.dispose(); scene.clear();
    if (back) {
      s.pos.set(from.x, from.y, from.z); s.yaw = door.yaw; s.camYaw = s.yaw + PI; s.camPitch = kept.camPitch; s.vy = 0; s.onGround = true;
      g.velVec?.set(0, 0, 0);
      const p = g.getPerson?.();
      if (p) { p.visible = true; p.position.copy(s.pos); p.rotation.set(0, s.yaw, 0); }
      fade.away();
    } else fade.remove();
    onLeave(room, back);
  }

  const cls = look.key + '-in', ui = look.key + '-ui', style = document.createElement('style');
  style.textContent = `body.${cls} #${ui}{display:flex}body.${cls} #hm-ui{display:none!important}`;
  document.head.append(style);
  document.body.classList.add('hm-in', cls);
  const bar = indoorUi({ cls: 'hm-in', id: ui, active: live, toast: m => g.toast?.(m), noOut: L('밖으로 나가면 쓸 수 있어요') });
  bar.draw([look.icon, L(look.title)], [['x', L('밖으로 나가기'), () => leave()]]);
  place();
  s.home = home; s.seat = control;
  s.camYaw = c.yaw + PI; s.camPitch = look.pitch; s.camDist = look.distance;
  g.velVec?.set(0, 0, 0);
  const company = openRoom({ id: roomId(door.kind, door.id, door.x, door.z), scene, o: zero, at: { x: door.x, z: door.z } });
  renderer.render = render;
  fade.open();

  /** Citizens come when the people of the game are there; a visit does not wait for them */
  async function people() {
    const n = (typeof g.npc === 'function' ? g.npc() : g.npc) || await g.ensureNpc?.().catch(() => null);
    await n?.readyPromise;
    if (over || !n?.citizens?.length) return;
    npc = n;
    crew = V.crew(n);
    n.guests = crew.guests; n.guestOnly = true;
  }
  const room = Object.defineProperties({ ...V.room, walker: c, root, scene, leave }, { crew: { get: () => crew }, over: { get: () => over } });
  people().catch(e => console.warn(`[${door.kind}]`, e));
  return room;
}
