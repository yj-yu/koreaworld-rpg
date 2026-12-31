import { planTrip, transfer } from './refuse-trip.js';

// Last metres of the district collection run. Traffic owns the chassis, routing,
// lights and queues. Distances and handling times are animation estimates.
import { canDraw } from '../people/switch.js';
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const slots = [.41, 0, -.41];
export const TRUCK_CAPACITY = slots.length;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export async function hire(id, needed) {
  const [{ citizenAvatar }, { getStage }, { GESTURES }] = await Promise.all([
    import('../npc/citizen-avatar.js'), import('../people/stage.js'), import('../people/gestures.js')
  ]);
  if (!needed() || !canDraw()) return;
  const stage = await getStage();
  const grip = (o, y, z) => o.hand('R', { point: [-.31, y, z], palm: [-.9, 0, .1],
    fingers: [-.05, .1, 1], pole: [.7, -.8, -.5], hand: 'shaft', via: 'grip' });
  GESTURES.refuse_rail ??= { name: 'refuse_rail', seconds: 0, ease: .12, run(o, t) {
    const { side, rise } = o.arg;
    const sway = Math.sin(3.6 * t + side);
    o.hips(.014 * sway, -.075 + .012 * sway, -.065, false);
    o.spine(.14); o.head(-.1);
    for (const k of [-1, 1]) {
      const limb = k > 0 ? 'L' : 'R', outer = k === side;
      // Plant the inside boot first and keep the outside boot low until push-off.
      const step = Math.sin(Math.PI * rise) * (outer ? -.09 : .22);
      o.foot(limb, [k * .12, .1 + step, step * .75], null, o.w, [k * .1, .2, 1], true);
      o.hand(limb, { point: [k * .146, (outer ? 1.44 : 1.27) + .15 * (1 - rise), .34],
        palm: [k, 0, .1], fingers: [0, .05, 1], pole: [k, -.8, -.6], hand: 'shaft', via: 'grip' });
    }
  } };
  GESTURES.refuse_lift ??= { name: 'refuse_lift', seconds: 0, ease: .12, run(o, t) {
    const k = Math.sin(Math.PI * Math.min(1, t / 1.6));
    o.hips(0, -.48 * o.leg * k, -.09 * k); o.spine(.87 * k); o.head(-.22 * k);
    grip(o, .78 - .4 * k, .16 + .24 * k);
  } };
  GESTURES.refuse_carry ??= { name: 'refuse_carry', seconds: 0, ease: .1, run(o) { grip(o, .78, .16); } };
  GESTURES.refuse_load ??= { name: 'refuse_load', seconds: 1.3, ease: .1, run(o, t) {
    const k = smooth(Math.min(1, t / .8));
    o.spine(.2 * k); grip(o, .78 + .88 * k, .16 + .45 * k);
  } };
  return stage.double(citizenAvatar({ uuid: id, age: 47 }, 'kr-worker', undefined, 1.71), {
    id, age: 47, job: 'worker', stillNeeded: needed,
    gear: { hat: ['cap', '#195945'], gloves: '#e6e2cf',
      outfit: { wear: ['cargo #173d35', 'sweater #145446', 'work-vest'], shoes: 'work-boots #262725' } }
  });
}

// Truck-local footboards. Keep the gesture alive across the climb and the ride.
export const stepBase = side => [side * .94, 0, -3.46];
export function onStep(j, dt, progress) {
  if (!j.rail) {
    j.rail = { side: j.railSide };
    j.actor.acts.start('refuse_rail', { key: 'collection', arg: j.rail });
  }
  const f = j.rail.rise = smooth(Math.max(0, Math.min(1, progress)));
  j.x = j.railSide * .94; j.y = .425 * f; j.z = mix(-3.46, -2.97, f); j.yaw = 0;
  j.actor.obj.position.set(j.x, j.y, j.z); j.actor.obj.rotation.y = 0;
  j.actor.step(dt, 0);
}

// Moving cradle, striped sill and two hydraulic arms on the 1 t packer.
// One batch for the moving hardware, one for up to three sacks.
export function loader(T, scene, source) {
  const root = new T.Group(), pose = new T.Object3D(), tint = new T.Color();
  root.name = 'curbside-loader';
  const hardware = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial({ roughness: .55 }), 25);
  const bags = new T.InstancedMesh(source.geometry, source.material, 4);
  bags.count = hardware.count = 0;
  bags.frustumCulled = hardware.frustumCulled = false;
  root.add(hardware, bags); scene.add(root);
  function box(x, y, z, w, h, d, color, angle = 0) {
    pose.position.set(x, y, z); pose.rotation.set(angle, 0, 0); pose.scale.set(w, h, d); pose.updateMatrix();
    hardware.setMatrixAt(hardware.count, pose.matrix);
    hardware.setColorAt(hardware.count++, tint.set(color));
  }
  function sack(b, x, y, z, scale, yaw = 0) {
    pose.position.set(x, y, z); pose.rotation.set(0, yaw, 0);
    pose.scale.set(b.s * scale, b.sy * scale, b.s * scale); pose.updateMatrix();
    bags.setMatrixAt(bags.count, pose.matrix); bags.setColorAt(bags.count++, b.color);
  }
  return {
    root,
    place(m) { root.position.set(m[4], m[5], m[6]); root.rotation.y = Math.atan2(m[7], m[8]); },
    draw(load, lift, carried, dump, second) {
      hardware.count = bags.count = 0;
      const y = .97 + lift * .23, z = -2.63 + lift * .14;
      box(0, y, z, 1.46, .07, .4, 0x627078, -.42 * lift);
      for (let i = 0; i < 12; i++) box((i - 5.5) * .12, y - .03, z - .2, .12, .115, .04, i % 2 ? 0xffbd28 : 0x222933);
      for (const side of [-1, 1]) {
        const x = side * .8;
        box(x, .77 + lift * .115, z, .07, .5 + lift * .23, .09, 0x344449);
        box(side * .94, .39, -2.82, .46, .07, .7, 0x384547);
        box(side * .94, .39, -3.17, .46, .055, .018, 0xffbd28);
        box(side * 1.086, 1.56, -2.63, .036, .85, .036, 0xffbd28);
        for (const h of [1.15, 1.97]) box(side * .95, h, -2.63, .3, .04, .04, 0x344449);
      }
      load.forEach((b, i) => {
        if (dump == null) return sack(b, slots[i], 1.09, -2.36, .85, i * 2);
        // Stagger the sacks as they tip off the sill and fall into the grate.
        const t = Math.min(1, Math.max(0, dump * 2 - i * .5));
        if (t < 1) sack(b, slots[i], 1.09 + t * .5 - t * t * 2.18,
          -2.36 - smooth(t) * 1.05, .85, i * 2 + t * 1.4);
      });
      if (carried) sack(...carried);
      if (second) sack(...second);
      for (const mesh of [hardware, bags]) {
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    },
    dispose() {
      root.removeFromParent(); hardware.dispose(); hardware.geometry.dispose(); hardware.material.dispose(); bags.dispose();
    }
  };
}

// Local x is positive to the driver's left, z towards the cab.
export function nextBag(curb, m, pile) {
  let best, score = Infinity;
  for (const b of curb.available.values()) {
    const dx = b.x - m[4], dz = b.z - m[6];
    if (Math.abs(dx) > 10 || Math.abs(dz) > 10 || Math.abs(b.y - m[5]) > .8) continue;
    const x = dx * m[8] - dz * m[7], z = dx * m[7] + dz * m[8];
    if (x > -1.7 || x < -8 || z < -5 || z > .6 || (pile && distance(b, pile) > 1.5)) continue;
    const d = Math.abs(z + 2) - x - (b.player ? 20 : 0);
    if (d < score) { best = { b, x, y: b.y - m[5], z }; score = d; }
  }
  return best;
}

// Use the same off-camera reassignment as Seoul's night run, but approach
// a real pile from upstream. Only search the nearby road buckets.
export function approach(graph, p, curb, unseen, agents) {
  const { edges, edgeBuckets } = graph;
  if (!edgeBuckets) return;
  const local = [];
  for (const b of curb.available.values()) if (distance(p, b) < 69) local.push(b);
  local.sort((a, b) => distance(p, a) - distance(p, b));
  if (!local.length) return;
  let best, score = Infinity;
  const gx = Math.floor(p.x / 250), gz = Math.floor(p.z / 250);
  for (let i = gx - 1; i <= gx + 1; i++) for (let j = gz - 1; j <= gz + 1; j++) {
    for (const id of edgeBuckets.get(i * 100003 + j) || []) {
      const e = edges[id];
      if (!e || e.c < 1 || e.dead || e.ys || e.bridge || e.ring || e.L < 28 ||
          Math.hypot(e.mx - p.x, e.mz - p.z) > e.L / 2 + 70) continue;
      const q = e.pts;
      for (let k = 0; k + 3 < q.length; k += 2) {
        const len = e.cumLen[k / 2 + 1] - e.cumLen[k / 2];
        if (len < .1) continue;
        const u = (q[k + 2] - q[k]) / len, v = (q[k + 3] - q[k + 1]) / len;
        for (const b of local) {
          const x = b.x - q[k], z = b.z - q[k + 1], along = x * u + z * v, side = z * u - x * v;
          const s = e.cumLen[k / 2] + along;
          if (along < 0 || along > len || s < 16 || s > e.L - 9 || side < 2 || side > 10) continue;
          const d = distance(p, b) + Math.abs(side - e.w / 2) * 2 - (b.player ? 100 : 0);
          if (d >= score) continue;
          // A resident may be standing right by their bag. Look farther
          // upstream than the usual approach, still out of sight.
          if (!unseen) return { e, bag: b };
          const start = Math.max(5, s - (b.player ? 26 : 10));
          let n = k;
          while (n && e.cumLen[n / 2] > start) n -= 2;
          const f = (start - e.cumLen[n / 2]) / (e.cumLen[n / 2 + 1] - e.cumLen[n / 2]);
          const ax = mix(q[n], q[n + 2], f), az = mix(q[n + 1], q[n + 3], f);
          if (Math.hypot(ax - p.x, az - p.z) < (b.player ? 10 : 18) || !unseen(ax, az, 0) ||
              agents.some(a => a.active && !a.off && Math.hypot(a.motion[4] - ax, a.motion[6] - az) < 9)) continue;
          best = { e, start, bag: b }; score = d;
        }
      }
    }
  }
  return best;
}

// Local poses shared by the street crew and the player's passengers.
export function inHand(j, b) {
  const k = j.state === 'pick' ? Math.sin(Math.PI * j.t / 1.6) : 0;
  const up = j.state === 'load' ? smooth(Math.min(1, j.t / .8)) : 0;
  const reach = .16 + .24 * k + .45 * up, c = Math.cos(j.yaw), s = Math.sin(j.yaw);
  return [b, j.x - .31 * c + reach * s, j.y + (.78 - .38 * b.sy + .88 * up) * (1 - k),
    j.z + .31 * s + reach * c, 1, j.yaw];
}

export function ontoTruck(b, t, slot) {
  const f = smooth(Math.min(1, Math.max(0, (t - .8) / .65)));
  const lift = Math.sin(Math.PI * f);
  const carried = t >= .8 ? [b, mix(-.53, slots[slot], f),
    mix(1.66 - .38 * b.sy, 1.09, f) + .18 * lift, mix(-2.75, -2.36, f), 1 - .15 * f] : null;
  return { lift, carried };
}

export function createCollection(T, scene, curb, recruit = hire, unseen) {
  let passenger, truck, kit, rider, job, spawn, day, trip, retry = 0, dispatch = 0, check = 0;
  const load = [], searching = new Map();
  function finish() {
    if (!job) return;
    if (job.held) curb.release(job.target.b, false);
    if (rider) {
      if (!job.rail) job.actor.acts.end('collection');
      rider.rail = job.rail;
      onStep(rider, 0, 1);
    }
    kit.draw(load, 0);
    if (truck.spawnN === spawn && truck.motion[2] <= .6) { truck.motion[2] = 0; truck.sig = 0; }
    job = null;
  }
  function dispose() {
    passenger?.leave();
    trip?.dispose(); trip = null; retry = 0;
    if (truck?.way === searching) truck.way = null;
    finish(); rider?.actor.dispose(); rider = null; kit?.dispose(); kit = truck = null; load.length = 0;
  }
  function phase(name, action) {
    job.state = name; job.t = 0;
    job.rail = null;
    job.actor.acts.end('collection');
    if (action) job.actor.acts.start('refuse_' + action, { key: 'collection' });
  }
  function bind(ag) {
    truck = ag; spawn = ag.spawnN; day = curb.day;
    // A truck reassigned across town may still be interpolating from the
    // old road. Sample the local street before freezing it for boarding.
    if (passenger && !ag.edge.ys && !ag.edge.bridge && !ag.edge.deckLanes) {
      const g = globalThis.__game, m = ag.motion;
      const y = g?.heightAt?.(m[4], m[6]);
      if (Number.isFinite(y) && Math.abs(m[5] - y) > 1.5) {
        m[5] = g.surfaceAt?.(m[4], m[6], y + .5, .2) ?? y;
        ag._gx = NaN;
      }
    }
    const rig = kit = loader(T, scene, curb.source);
    kit.place(ag.motion); kit.draw(load, 0);
    const needed = () => rig === kit;
    recruit('collection-' + ag.slot, needed).then(actor => {
      if (!needed()) return actor?.dispose();
      if (!actor) return dispose();
      rig.root.add(actor.obj);
      rider = { actor, railSide: -1 };
      onStep(rider, 0, 1);
      if (job) Object.assign(job, rider, { state: 'down', t: 0 });
    }).catch(() => { if (needed()) dispose(); });
  }
  function start(ag, target) {
    if (!truck) bind(ag);
    job = { ...rider, state: rider ? 'down' : 'wait', target, t: 0,
      origin: { x: ag.motion[4], z: ag.motion[6] } };
    ag.motion[1] = 0; ag.motion[2] = .6; ag.sig = 3;
  }
  function work(dt, player) {
    const j = job, m = truck.motion, a = j.actor, target = j.target, b = target.b;
    j.t += dt;
    if (Math.hypot(m[4] - j.origin.x, m[6] - j.origin.z) > .8 || j.t > 9) return finish();
    m[2] = .6; m[1] = 0; truck.sig = 3;
    if (!a) return;
    if (!j.held && (j.state === 'walk' || j.state === 'pick') && !curb.available.has(b.id)) return finish();
    let speed = 0, lift = 0, carried;
    function walk(x, y, z) {
      const d = Math.hypot(x - j.x, z - j.z);
      if (d < .025) return true;
      speed = j.held ? 1.32 : 1.56;
      const f = Math.min(1, speed * dt / d);
      j.yaw = Math.atan2(x - j.x, z - j.z);
      j.x = mix(j.x, x, f); j.y = mix(j.y, y, f); j.z = mix(j.z, z, f);
      return f === 1;
    }
    const t = j.t;
    switch (j.state) {
      case 'down':
        onStep(j, dt, 1 - t / .85);
        if (t >= .85) phase('approach');
        return;
      case 'approach':
        if (walk(-1.45, 0, -3.46)) phase('walk');
        break;
      case 'walk': {
        // Stand on the free side of the knot if the owner is still beside
        // it. Keep the same hand offset used by the lift animation.
        let yaw = -Math.PI / 2;
        if (b.player && player && distance(player, b) < 1.25) {
          const dx = player.x - b.x, dz = player.z - b.z;
          const away = Math.atan2(dz * m[7] - dx * m[8], -dx * m[7] - dz * m[8]);
          yaw = away - Math.atan2(.31, -.4);
        }
        const x = target.x + .31 * Math.cos(yaw) - .4 * Math.sin(yaw);
        const z = target.z - .31 * Math.sin(yaw) - .4 * Math.cos(yaw);
        if (walk(x, target.y, z)) { j.yaw = yaw; phase('pick', 'lift'); }
        break;
      }
      case 'pick':
        if (!j.held && t >= .8) {
          const current = curb.available.get(b.id);
          if (!current || (b.player && current !== b) || !curb.take(current)) return finish();
          j.held = true;
        }
        if (t >= 1.6) phase('corner', 'carry');
        break;
      case 'corner':
        if (walk(-1.34, 0, -3.36)) phase('rear', 'carry');
        break;
      case 'rear':
        if (walk(-.22, 0, -3.36)) { j.yaw = 0; phase('load', 'load'); }
        break;
      case 'load': {
        ({ lift, carried } = ontoTruck(b, t, load.length));
        if (t >= 1.45) {
          curb.release(b, true); j.held = false; carried = null; load.push(b);
          phase('leave');
        }
        break;
      }
      case 'leave':
        if (walk(-1.34, 0, -3.36)) {
          const more = load.length < TRUCK_CAPACITY && nextBag(curb, m, b);
          if (more) { j.target = more; phase('walk'); }
          else phase('return');
        }
        break;
      case 'return':
        if (walk(...stepBase(j.railSide))) phase('up');
        break;
      case 'up':
        onStep(j, dt, t / .85);
        if (t >= .85) finish();
        return;
    }
    if (j.held && !carried) carried = inHand(j, b);
    a.obj.position.set(j.x, j.y, j.z);
    a.obj.rotation.y = j.yaw;
    a.step(dt, speed);
    kit.draw(load, lift, carried);
  }
  // The street route retains ownership of the truck and its cargo. A player
  // takes the free left step and handles the stops until leaving the shift.
  function reserve() {
    if (passenger || trip || load.length === TRUCK_CAPACITY) return;
    dispatch = check = 0;
    let waiting = true, skip = 0, lift = 0;
    const ticket = passenger = {
      get valid() { return passenger === ticket; },
      get motion() { return this.valid && rider && !job && truck?.spawnN === spawn ? truck.motion : null; },
      get waiting() { return waiting; },
      get transferring() { return !!trip; },
      get loaded() { return load.length; },
      depart() {
        if (!this.motion || !waiting) return;
        waiting = false; skip = 0;
        truck.motion[2] = 0; truck.sig = 0;
      },
      stop() {
        if (!this.motion || trip || load.length === TRUCK_CAPACITY || truck.cv) return;
        waiting = true;
        truck.motion[1] = 0; truck.motion[2] = .6; truck.sig = 3;
      },
      add(bag) {
        if (!this.motion || !waiting || load.length >= TRUCK_CAPACITY || !curb.held.has(bag.id)) return false;
        curb.release(bag, true); load.push(bag); lift = 1;
        kit.draw(load, 0);
        return true;
      },
      update(dt) {
        const m = this.motion;
        if (!m || trip) return;
        // Keep the normal off-camera traffic recycler from moving this truck.
        if (truck.way !== searching) { truck.way = searching; truck.hl = null; }
        if (lift > 0) { lift = Math.max(0, lift - dt); kit.draw(load, Math.sin(lift * Math.PI)); }
        if (waiting) {
          m[1] = 0; m[2] = .6; truck.sig = 3;
          return;
        }
        // Keep the usual collection speed even with a pinned route.
        if (load.length === TRUCK_CAPACITY) return;
        m[1] = Math.min(m[1], 2.8);
        skip += Math.abs(m[1]) * dt;
        if (skip >= 3 && !truck.cv) {
          for (const b of curb.available.values()) {
            if (b.player || Math.abs(b.y - m[5]) > .8) continue;
            const x = b.x - m[4], z = b.z - m[6], ahead = x * m[7] + z * m[8];
            if (ahead <= .6 && ahead >= -5 && Math.hypot(x, z) <= 8) { this.stop(); break; }
          }
        }
      },
      leave() {
        if (!this.valid) return;
        if (this.motion && waiting) this.depart();
        if (truck?.way === searching && load.length < TRUCK_CAPACITY) truck.way = null;
        passenger = null;
      }
    };
    return ticket;
  }
  return {
    dispose, reserve,
    get state() { return job?.state ?? trip?.state; },
    get loaded() { return load.length; },
    update(tr, p, dt) {
      if (!canDraw()) { if (truck) dispose(); return; }
      check -= dt; dispatch -= dt;
      const near = (ag, range = 72) => ag.active && ag.edge && !ag.off && !ag.c0 && ag !== tr.riding?.agent &&
        Math.hypot(ag.motion[4] - p.x, ag.motion[6] - p.z) < range;
      if (truck) {
        if (!near(truck, trip || load.length === TRUCK_CAPACITY ? 470 : 72) || spawn !== truck.spawnN || day !== curb.day) return dispose();
        kit.place(truck.motion);
        if (job) return work(dt, p);
        if (rider) onStep(rider, dt, 1);
        if (passenger && !trip) {
          passenger.update(dt);
          if (passenger.waiting || load.length < TRUCK_CAPACITY) return;
        }
        if (trip) {
          if (trip.step(p, dt)) { trip.dispose(); trip = null; retry = 1; }
          return;
        }
        if (load.length === TRUCK_CAPACITY) {
          if ((retry -= dt) <= 0 && !truck.cv) {
            const g = globalThis.__game;
            const plan = planTrip(g, tr.graph, truck.edge, truck.motion[0], p);
            if (plan) trip = transfer(T, scene, truck, kit, load, plan, g);
            else {
              // Keep driving with cargo, but suspend off-camera reassignment.
              truck.way = searching;
              retry = 4;
            }
          }
          return;
        }
      }
      if (check > 0 || (!passenger && !curb.available.size)) return;
      check = .3;
      if (passenger && !truck) {
        const local = tr.agents.filter(a => a.kind === 'garbage' && near(a) && !a.cv && !a.way &&
          !a.edge.ys && !a.edge.bridge && Math.abs(a.motion[5] - p.y) < 3);
        local.sort((a, b) => Math.hypot(a.motion[4] - p.x, a.motion[6] - p.z) -
          Math.hypot(b.motion[4] - p.x, b.motion[6] - p.z));
        if (local.length) { bind(local[0]); return; }
      }
      const ownerBag = curb.available.get('player');
      const nearby = ownerBag && distance(p, ownerBag) < 69;
      if (!truck && unseen && (!tr.regional || nearby || passenger) && dispatch <= 0) {
        dispatch = passenger ? 1 : nearby ? 3 : 8;
        const ag = tr.agents.find(a => a.kind === 'garbage' && !a.off && !a.c0 && a.active && !a.cv &&
          a !== tr.riding?.agent && Math.hypot(a.motion[4] - p.x, a.motion[6] - p.z) > (nearby || passenger ? 48 : 150) &&
          (passenger || unseen(a.motion[4], a.motion[6])));
        const run = ag && approach(tr.graph, p, curb, passenger ? () => true : unseen, tr.agents);
        if (run && (!tr.regional || ((run.bag.player || passenger) && run.e.kr))) {
          const m = ag.motion;
          // Reassignment can span hills. Do not ease from the previous road's
          // elevation while the new driver is waiting at the boarding point.
          if (passenger) { m[5] = run.bag.y; ag._gx = NaN; }
          ag.edge = ag._collectionEdge = run.e; ag.lane = 0; ag.lo = NaN; ag.nf = ag.nx = ag.hl = null;
          ag.turn = ag.pt = ag.sig = 0; m[0] = run.start; m[1] = 2; m[2] = 0; ag._gd = 30;
          return;
        }
      }
      for (const ag of truck ? [truck] : tr.agents) {
        if (ag.kind !== 'garbage' || !near(ag) || (ag.edge.c < 2 && ag.edge !== ag._collectionEdge) || ag.cv || ag.edge.ys || ag.edge.bridge) continue;
        const m = ag.motion;
        // A dispatched truck can still be approaching at traffic speed.
        if (!truck && ag.edge === ag._collectionEdge) bind(ag);
        if (m[0] < 8 || ag.edge.L - m[0] < 8 || m[1] > 4 || m[2] > 0) {
          if (truck) break;
          continue;
        }
        const target = nextBag(curb, m);
        if (target) { start(ag, target); break; }
        if (truck) break;
      }
    }
  };
}
