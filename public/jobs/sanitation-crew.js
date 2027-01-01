// Passenger coordinates follow the fleet model (+z forward, +x driver side).
import { CABIN, seatSpot } from '../carjack/occupants.js';
import { hire, inHand, onStep, stepBase, ontoTruck, TRUCK_CAPACITY } from '../traffic-ext/collection.js';

const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const threshold = [-1.48, 0, 1.14];
const corner = side => [side * 1.52, 0, -3.52];

export function createCrew(root, model, curb, cargo, credit, recruit = hire) {
  const door = model.getObjectByName('door-1'), seats = model.userData.seats;
  const cabin = { seats, roofOver: () => () => CABIN.truck_1t.roof };
  const crew = [], assigned = new Set();
  let gone = false, delay = .75, loading, boarding, origin, day;
  const onboard = j => j.state === 'ride' || j.state === 'rail';
  const active = () => crew.some(j => !onboard(j));
  const needed = () => !gone;
  for (let i = 1; i < seats.length; i++) {
    recruit('sanitation-mate-' + i, needed).then(actor => {
      if (!actor || gone) return actor?.dispose();
      const seat = seatSpot(cabin, i, false, actor.obj.scale.y);
      actor.obj.name = 'sanitation-mate-' + i;
      root.add(actor.obj);
      const j = { actor, seat, i, railSide: i === 1 ? -1 : 1, state: 'rail', t: 0 };
      crew.push(j); crew.sort((a, b) => a.i - b.i);
      onStep(j, 0, 1);
    }).catch(() => {}); // Manual collection remains available without the avatar.
  }
  function ride(j, dt) {
    const seat = j.seat;
    j.actor.obj.position.set(seat.x, seat.y, seat.z);
    j.actor.obj.rotation.y = 0;
    j.actor.step(dt, 0, undefined, { sit: true, st: { seatHeight: seat.sit }, gesture: 'none', yaw: 0 });
  }
  function phase(j, state, gesture) {
    j.state = state; j.t = 0;
    j.rail = null;
    j.actor.acts.end('collection');
    if (gesture) j.actor.acts.start('refuse_' + gesture, { key: 'collection' });
  }
  function drop(j) {
    if (j.held) curb.release(j.bag, false);
    if (j.bag) assigned.delete(j.bag.id);
    j.bag = j.carried = null; j.held = false;
  }
  function reset() {
    for (const j of crew) { drop(j); phase(j, 'ride'); }
    loading = boarding = origin = null;
    if (door) door.rotation.y = 0;
    delay = .75;
  }
  function assign(j, car) {
    if (cargo.length + assigned.size >= TRUCK_CAPACITY) return false;
    const c = Math.cos(car.yaw), s = Math.sin(car.yaw);
    let best = Infinity, target;
    for (const b of curb.available.values()) {
      if (b.player || assigned.has(b.id)) continue;
      const dx = b.x - car.pos.x, dz = b.z - car.pos.z, y = b.y - car.pos.y;
      const x = -dx * c + dz * s, z = -dx * s - dz * c;
      const d = Math.hypot(x, z);
      if (d > 8 || Math.abs(y) > .8 || (Math.abs(x) < 1.65 && z > -3.2) || d >= best) continue;
      best = d; target = { x, y, z, b };
    }
    if (!target) return false;
    const { x, y, z, b } = target;
    assigned.add(b.id); j.bag = b;
    j.side = x > 0 ? 1 : -1;
    j.path = [];
    if (j.state === 'rail') j.path.push(corner(j.side));
    else if (z < -3.2) j.path.push(corner(-1));
    else if (j.side > 0) j.path.push(corner(-1), corner(1));
    j.path.push([x - .4 * j.side, y, z - .31 * j.side]);
    return true;
  }
  function walk(j, dt) {
    const [x, y, z] = j.path[0], dx = x - j.x, dz = z - j.z;
    const d = Math.hypot(dx, dz);
    j.speed = j.held ? 1.32 : 1.56;
    const f = d < .01 ? 1 : Math.min(1, dt * j.speed / d);
    if (d > .01) j.yaw = Math.atan2(dx, dz);
    j.x += dx * f; j.y += (y - j.y) * f; j.z += dz * f;
    if (f === 1) j.path.shift();
    return !j.path.length;
  }
  function back(j) {
    j.path = [corner(j.side)];
    if (cargo.length < TRUCK_CAPACITY) {
      j.path.push(stepBase(j.railSide));
      phase(j, 'return');
      return;
    }
    if (j.side > 0) j.path.push(corner(-1));
    j.path.push(threshold);
    phase(j, 'cab');
  }
  function work(j, dt) {
    j.t += dt; j.speed = j.lift = 0; j.carried = null;
    const t = j.t, b = j.bag;
    switch (j.state) {
      case 'rail': return onStep(j, dt, 1);
      case 'down':
        onStep(j, dt, 1 - t / .85);
        if (t >= .85) {
          if (b) phase(j, 'walk');
          else back(j);
        }
        return;
      case 'return':
        if (walk(j, dt)) phase(j, 'up');
        break;
      case 'up':
        onStep(j, dt, t / .85);
        if (t >= .85) j.state = 'rail';
        return;
      case 'ride': return ride(j, dt);
      case 'exit':
      case 'board': {
        const f = ease(((j.state === 'exit' ? t : 1.25 - t) - .28) / .68);
        const seat = j.seat;
        j.x = seat.x + (threshold[0] - seat.x) * f;
        j.y = seat.y * (1 - f); j.z = seat.z + (threshold[2] - seat.z) * f;
        j.yaw = -Math.PI / 2 * Math.sin(f * Math.PI);
        if (t >= 1.25) {
          boarding = null;
          if (j.state === 'board') { phase(j, 'ride'); return ride(j, dt); }
          phase(j, 'walk');
        }
        if (f < .55) {
          ride(j, dt);
          j.actor.obj.position.set(j.x, j.y, j.z); j.actor.obj.rotation.y = j.yaw;
          return;
        }
        break;
      }
      case 'walk':
        if (walk(j, dt)) { j.yaw = j.side * Math.PI / 2; phase(j, 'pick', 'lift'); }
        break;
      case 'pick':
        if (!j.held && t >= .8) {
          const current = curb.available.get(b.id);
          if (!current || current.player || !curb.take(current)) { drop(j); back(j); break; }
          j.bag = current; j.held = true;
        }
        if (t >= 1.6) { j.path = [corner(j.side)]; phase(j, 'corner', 'carry'); }
        break;
      case 'corner':
        if (j.path.length && !walk(j, dt)) break;
        if (!loading) { loading = j; j.path = [[-.22, 0, -3.36]]; phase(j, 'rear', 'carry'); }
        break;
      case 'rear':
        if (walk(j, dt)) { j.yaw = 0; phase(j, 'load', 'load'); }
        break;
      case 'load':
        if (t >= 1.45) {
          if (curb.held.has(b.id) && cargo.length < TRUCK_CAPACITY) {
            curb.release(b, true); j.held = false; credit(b);
          }
          drop(j); loading = null; j.side = j.railSide; back(j);
        } else Object.assign(j, ontoTruck(b, t, cargo.length));
        break;
      case 'cab':
        if (j.path.length && !walk(j, dt)) break;
        if (!boarding) { boarding = j; phase(j, 'board'); }
        break;
    }
    if (j.held && !j.carried) j.carried = inHand(j, j.bag);
    j.actor.obj.position.set(j.x, j.y, j.z); j.actor.obj.rotation.y = j.yaw;
    j.actor.step(dt, j.speed);
  }
  return {
    get outside() { return active(); },
    get collecting() { return assigned.size > 0; },
    get ready() { return crew.length > 0; },
    get lift() { return loading?.lift || 0; },
    carried(i) { return crew[i]?.carried; },
    update(dt, car, canStart) {
      if (origin && (day !== curb.day || Math.abs(car.speed) >= .2 ||
          origin.pos.distanceTo(car.pos) > .45 || Math.cos(origin.yaw - car.yaw) < .995)) reset();
      if (!canStart) delay = .75;
      else if (crew.length && (delay -= dt) <= 0 && !boarding) {
        delay = .35;
        const j = crew.find(onboard);
        if (j && assign(j, car)) {
          origin ??= { pos: car.pos.clone(), yaw: car.yaw };
          day = curb.day;
          if (j.state === 'rail') { j.state = 'down'; j.t = 0; }
          else { boarding = j; phase(j, 'exit'); }
        }
      }
      for (const j of crew) work(j, dt);
      // Transfer runs use the passenger seats, including the idle second rider.
      if (origin && cargo.length === TRUCK_CAPACITY) {
        for (const j of crew) if (j.state === 'rail') {
          j.side = j.railSide; j.state = 'down'; j.t = 0;
        }
      }
      if (door) door.rotation.y = boarding ? 1.12 * ease(Math.min(boarding.t, 1.25 - boarding.t) / .28) : 0;
      if (!active()) origin = null;
    },
    dispose() { gone = true; reset(); for (const j of crew) j.actor.dispose(); }
  };
}
