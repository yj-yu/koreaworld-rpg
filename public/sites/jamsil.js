import { football } from './jamsil-football/index.js';
import { access } from './jamsil-plan.js';
import { buildHall } from './jamsil-hall.js';

export function create(kit) {
  const { g, st, coll, THREE } = kit;
  const canvas = globalThis.__game?.renderer?.domElement;
  let entry = null, route, hall, match, ride, controller, down, firstPerson = false;
  const eligible = () => st.mode === 'walk' && !st.bike && !st.metro && !st.stay && !g.traffic?.()?.riding;
  const walking = {
    walk(p, x, z) {
      if (eligible() && route) return route.walk(p, x, z);
    }
  };

  // A seated avatar can lean forward beyond the eye, especially with
  // headgear. Hide the local body only while this camera owns the view.
  function eyeMode(on) {
    if (firstPerson === on) return;
    firstPerson = on;
    const person = g.getPerson?.();
    if (person && st.mode !== 'drive') person.visible = !on;
  }
  // Use the existing C camera toggle. Keep the boom below the passage
  // ceilings and above the backs of the steeper upper rows.
  const view = {
    model: null, inside: true, dark: true, step() {}, dispose: reset,
    next() { if (!match?.playing) eyeMode(!firstPerson); },
    act() { return false; },
    apply(camera, target) {
      if ((!route?.foot && !firstPerson) || !eligible()) return;
      const p = st.pos, yaw = st.camYaw, pitch = st.camPitch;
      const sx = Math.sin(yaw), cz = Math.cos(yaw);
      const hall = !match?.playing && route?.foot?.hall;
      const zoom = Math.min(1, st.camDist / 6);
      const eye = match?.playing ? 1.58 : ride ? (firstPerson ? 1.2 : 1.39) : 1.58;
      const distance = firstPerson ? 0 : (hall ? 1.17 : ride ? 1.45 : 2.2) * zoom;
      // Players are anchored at the lead foot. Place the eye above the
      // trailing foot so a ball at the instep clears the controls.
      const d = match?.playing ? .29 : Math.cos(pitch) * distance;
      const h = Math.sin(pitch) * distance;
      camera.position.set(p.x + sx * d, p.y + eye + (hall ? Math.min(.29, h) : h), p.z + cz * d);
      target.copy(camera.position);
      target.x -= sx * Math.cos(pitch); target.z -= cz * Math.cos(pitch);
      target.y -= Math.sin(pitch) - (hall && !firstPerson ? .17 : 0);
    }
  };
  function reset() {
    ride?.stop();
    route?.clear();
    if (st.airView === view) st.airView = null;
    eyeMode(false);
    down = null;
  }
  function step() {
    const stadium = globalThis.__game?.landmarks?.get('jamsil-stadium');
    if ((stadium?.nearLoaded ? stadium : null) !== entry) {
      match?.dispose(); match = null;
      reset();
      hall?.(); hall = route = entry = null;
      if (stadium?.nearLoaded) {
        entry = stadium;
        hall = buildHall(kit, entry);
        route = access(entry);
        match = football(kit, entry, {
          eligible, eye: () => firstPerson, onRoute: () => !!route.foot, seated: () => !!ride,
          stand() { ride?.stop(); },
          view(on) {
            if (on && !st.airView) st.airView = view;
            eyeMode(on && st.airView === view);
          }
        });
      }
    }
    if (ride && (st.seat !== controller || !eligible())) ride.stop();
    const active = match?.step();
    if (route?.foot && !eligible()) reset();
    if (st.airView !== view) eyeMode(false);
    if (route?.foot && !st.airView) st.airView = view;
    if (!route?.foot && !active && st.airView === view) reset();
  }
  function sit(seat) {
    if (!seat || st.seat || !eligible() || !route?.foot || route.foot.hall) return;
    const p = st.pos, x = entry.x + seat.x, y = entry.y + seat.y, z = entry.z + seat.z;
    const close = () => Math.hypot(p.x - x, p.z - z) < 1.45 && Math.abs(p.y - y) < .48;
    if (!close()) return;
    const arrival = st.tpFrom;
    const pose = { x, y, z, yaw: seat.yaw };
    st.camYaw = seat.yaw + Math.PI; st.camPitch = seat.y > 16 ? .33 : .22;
    ride = kit.ride({
      sit: .435, leave: true,
      at() { return arrival === st.tpFrom && close() && !g.keys?.has('Space') ? pose : null; },
      done() {
        ride = controller = null;
        if (eligible() && !st.seat && arrival === st.tpFrom && close()) {
          p.set(x + Math.sin(seat.yaw) * .21, y, z + Math.cos(seat.yaw) * .21);
        }
      }
    });
    controller = st.seat;
    match?.start();
  }
  function near(x, z, out) {
    if (!route?.foot || !eligible()) return;
    if (ride) {
      kit.point(out, x, z, { x, z, icon: '🧍', label: kit.tr('일어나기'), low: -1, run: () => ride?.stop() });
      return;
    }
    if (st.seat || !entry.seating?.nearestSeat) return;
    const seat = entry.seating.nearestSeat(route.foot, x - entry.x, z - entry.z);
    if (seat) kit.point(out, x, z, {
      x: entry.x + seat.x, z: entry.z + seat.z, r: .85, icon: '🪑', low: -1,
      label: kit.fill('{block}구역 {row}열 {number}번 앉기', seat), run: () => sit(seat)
    });
  }
  function press(e) {
    if (e.button === 0 && e.isPrimary && route?.foot && !route.foot.hall && !st.seat) down = e;
  }
  function release(e) {
    const start = down; down = null;
    if (!start || start.pointerId !== e.pointerId || e.timeStamp - start.timeStamp > 500 ||
      Math.hypot(start.clientX - e.clientX, start.clientY - e.clientY) > 6 ||
      document.body.classList.contains('ui-modal') || !entry?.seating?.seats?.visible) return;
    const rect = canvas.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera({ x: 2 * (e.clientX - rect.left) / rect.width - 1,
      y: 1 - 2 * (e.clientY - rect.top) / rect.height }, g.camera);
    const hit = ray.intersectObject(entry.seating.seats, false)[0];
    if (hit) sit(entry.seating.seatAt(hit.instanceId));
  }

  canvas?.addEventListener('pointerdown', press);
  canvas?.addEventListener('pointerup', release);
  coll.stadium = walking;
  return { step, near, dispose() {
    match?.dispose(); reset(); hall?.();
    if (coll.stadium === walking) delete coll.stadium;
    canvas?.removeEventListener('pointerdown', press);
    canvas?.removeEventListener('pointerup', release);
  } };
}
