export { createBreakables } from './breakables.js';
import { createRoadImpacts } from './road-impacts.js';
import { wear } from './vehicle-wear.js';
import { createStreetDents } from './street-dents.js';
import { JOLT } from './road-effects.js';

// Planar rigid bodies, metres, seconds and tonnes. Restitution and damage curve
// follow the gameplay estimates in yj-yu/kaist-rpg vehicles.js @ 21031d1.
// Freight uses a passenger vehicle mesh as a proxy, so estimate its working mass.

const freight = { dump: 16, container: 24, mixer: 18, crane: 22, excav: 12, garbage: 8, coach: 12, tow: 4 };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const damage = dv => Math.round(1.45 * Math.max(0, dv - 1.2) ** 1.28);

// 차로를 벗어나 직접 모는 순찰차(pursuit.js)는 이보다 약하게 닿으면 미끄러지지 않고 그대로 몬다: 살살 밀고 막는다(속도 변화 m/s, 추정). 8.6톤 장갑차는 더 세게 부딪혀도 버틴다
const STEADY = { police: 3.2, swat: 9 };
const RACER = 4; // 상금 레이스의 상대 차(racing/rivals.js)도 옆이 스친 정도로는 미끄러지지 않는다 (추정)

const lift = dv => clamp((dv - 5.4) * .45, 0, 5);

function body(x, z, y, yaw, length, width, mass, vx, vz, spin) {
  return { x, z, y, fx: Math.sin(yaw), fz: Math.cos(yaw), length, width, mass,
    vx, vz, spin, inertia: mass * (length ** 2 + width ** 2) / 12 };
}

function trafficBody(ag, specs) {
  const m = ag.motion, p = ag.skid;
  const mass = freight[ag.kind] || specs[ag.kind]?.mass || specs[ag.im?.vehicleModel ?? ag.model]?.mass || (ag.len > 7 ? 10 : 1.5);
  return body(m[4], m[6], m[5], m[9], ag.len, ag.wid, mass,
    p?.vx ?? m[1] * m[7], p?.vz ?? m[1] * m[8], p?.spin || 0);
}

function radius(b, x, z) {
  return .5 * (b.length * Math.abs(b.fx * x + b.fz * z) + b.width * Math.abs(b.fz * x - b.fx * z));
}

// Sweep the two oriented footprints over this step. The last separating axis
// to close gives the bumper normal, even if a fast car crosses the entire side.
function contact(a, b, dt) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const vx = a.vx - b.vx, vz = a.vz - b.vz;
  let enter = -dt, leave = 0, nx, nz, depth = Infinity;
  for (const [x, z] of [[a.fx, a.fz], [a.fz, -a.fx], [b.fx, b.fz], [b.fz, -b.fx]]) {
    const r = radius(a, x, z) + radius(b, x, z);
    const d = dx * x + dz * z, v = vx * x + vz * z;
    const gap = r - Math.abs(d);
    if (Math.abs(v) < 1e-8) {
      if (gap < 0) return;
    } else {
      const start = (d - Math.sign(v) * r) / v;
      leave = Math.min(leave, (d + Math.sign(v) * r) / v);
      if (start > enter) {
        enter = start;
        nx = x * Math.sign(v); nz = z * Math.sign(v);
        depth = -start * Math.abs(v);
      }
      if (leave < enter) return;
    }
    if (enter === -dt && gap < depth) {
      const side = d < 0 ? -1 : 1;
      depth = gap; nx = x * side; nz = z * side;
    }
  }
  if (depth < 0 || leave <= -dt) return;
  // Midpoint of the overlapping contact patch, measured along the tangent.
  const offset = (dx - vx * enter) * nz - (dz - vz * enter) * nx;
  const ra = radius(a, nz, -nx), rb = radius(b, nz, -nx);
  const from = Math.max(-ra, offset - rb), to = Math.min(ra, offset + rb), armA = (from + to) * .5;
  const armB = armA - offset;
  const closing = vx * nx + vz * nz - a.spin * armA + b.spin * armB;
  return { nx, nz, depth, closing, armA, armB, half: Math.max(.1, (to - from) * .5) };
}

function resolve(a, b, hit) {
  const { nx, nz, depth, closing, armA, armB } = hit;
  const inv = 1 / a.mass + 1 / b.mass;
  const correction = (depth + .001) / inv;
  a.x -= nx * correction / a.mass; a.z -= nz * correction / a.mass;
  b.x += nx * correction / b.mass; b.z += nz * correction / b.mass;
  if (closing <= 0) return;
  const impulse = (closing < .3 ? 1 : 1.37) * closing /
    (inv + armA ** 2 / a.inertia + armB ** 2 / b.inertia);
  a.vx -= nx * impulse / a.mass; a.vz -= nz * impulse / a.mass;
  b.vx += nx * impulse / b.mass; b.vz += nz * impulse / b.mass;
  a.spin = clamp(a.spin + impulse * armA / a.inertia, -3.6, 3.6);
  b.spin = clamp(b.spin - impulse * armB / b.inertia, -3.6, 3.6);
  return impulse;
}

export function createImpacts({ specs, nearby, place, lanePose, surface, blocked, report, street, ramming }) {
  const road = street && createRoadImpacts(street, surface, blocked);
  const dents = globalThis.__koopStreetDents = street && createStreetDents(street.THREE, specs);
  const sliding = new Set(), visited = new Set();
  let contacts = new Set(), touching = new Set();
  function forget(ag) {
    sliding.delete(ag);
    contacts.delete(ag);
    if (ag.unseated) { ag.im.unseated.delete(ag.slot); ag.unseated = false; }
    ag.skid = null;
    ag.condition = 100;
    wear().drop(ag);
    dents?.drop(ag);
  }
  // Smoke, fire, the explosion and the label of a damaged vehicle (vehicle-wear.js).
  function worn(ag, mine) {
    if (ag.condition < 100) wear().traffic(ag, specs[ag.im?.vehicleModel ?? ag.model], mine, burst);
    if (ag.condition < (ag.pursuit ? 35 : 15) && ag.condition > 0) road?.ready(ag); // rams finish a chasing patrol off before it burns
  }
  // The blast jolts the body while it slides on, like the player's own car.
  function burst(ag) {
    const b = trafficBody(ag, specs);
    strike(ag, b, 0, 0, 1);
    ag.skid.vy = Math.max(ag.skid.vy, 2);
    if (twoWheels(ag)) road?.scooter(ag, b, 12, true); else road?.people(ag, b, 0, 0, 0, true); // everybody inside is thrown out (road-effects.js)
  }

  // Dent where the bodies met: arm along the contact line from this car's centre, side 1 when the normal points out of it.
  function crumple(ag, dv, { nx, nz, half }, side, arm) {
    if (ag.veil) return; // 몸을 따로 그리는 차(상금 레이스의 로드스터)는 원래 차체가 드러나지 않게
    dents?.hit(ag, dv, nz * arm, -nx * arm, side * nx, side * nz, half);
  }

  const twoWheels = ag => specs[ag.im?.vehicleModel ?? ag.model]?.kind === 'moto';
  function strike(ag, b, dv, nx, nz) {
    const m = ag.motion;
    const p = ag.skid ??= { x: m[4], z: m[6], tx: m[7], tz: m[8], height: 0, vy: 0 };
    ag.condition = Math.max(0, (ag.condition ?? 100) - damage(dv));
    if (dv > JOLT && !twoWheels(ag)) road?.people(ag, b, dv, nx, nz);
    if (dv > 6 && twoWheels(ag)) {
      road?.scooter(ag,b,dv);
      p.tip = p.tip || Math.sign(nx*b.fz - nz*b.fx) || 1;
    }
    p.target = null; p.late = 0;
    p.vx = b.vx; p.vz = b.vz; p.spin = b.spin;
    // Only severe impacts unload the suspension. Cap the vertical component.
    p.vy = Math.max(p.vy, lift(dv));
    p.bank = (nx * b.fz - nz * b.fx) * .5;
    p.pitch = -(nx * b.fx + nz * b.fz) * .4;
    m[4] = b.x; m[6] = b.z; m[1] = 0;
    m[2] = Math.max(m[2], 1.6);
    sliding.add(ag);
    place(ag, 0, 0);
  }

  // A driver who looks away for `secs` and drives on at the same speed, then brakes as hard as the tyres hold (incidents.js). What stands ahead is hit for real.
  function late(ag, secs, flee = false) {
    const m = ag.motion; if (ag.skid || !ag.active || !(m[1] > 1)) return false;
    ag.skid = { x: m[4], z: m[6], tx: m[7], tz: m[8], height: 0, vy: 0, vx: m[7] * m[1], vz: m[8] * m[1], spin: 0, pitch: 0, bank: 0, target: null, late: secs, fault: flee ? 'flee' : true };
    ag.condition ??= 100; sliding.add(ag); return true;
  }
  // A two-wheeler loses its grip and slides on its side (1 right, -1 left). It lies there until skid.lies is false: after-crash.js spill() moves its rider.
  function slip(ag, side) {
    const m = ag.motion; if (ag.skid || !ag.active || !twoWheels(ag) || !(m[1] > 3)) return false;
    ag.skid = { x: m[4], z: m[6], tx: m[7], tz: m[8], height: 0, vy: 0, vx: m[7] * m[1], vz: m[8] * m[1], spin: side * .7, pitch: 0, bank: 0, target: null, late: 0, tip: side, lies: true };
    ag.condition = Math.max(62, (ag.condition ?? 100) - 8); m[1] = 0; sliding.add(ag); return true;
  }
  // An engine that smokes (hp under 35) or burns (under 15) without a crash: it never explodes (vehicle-wear.js slow)
  function ignite(ag, hp) {
    ag.condition = hp; const W = wear(); W.traffic(ag, specs[ag.im?.vehicleModel ?? ag.model], false, burst); const r = W.recs.get(ag); if (r) r.slow = true;
  }

  function move(ag, dt) {
    const m = ag.motion, p = ag.skid;
    const speed = Math.hypot(p.vx, p.vz);
    if (p.tip) p.roll = Math.min(Math.PI*.5, (p.roll || 0) + dt*5);
    if (!p.height && !p.vy && speed < .2 && Math.abs(p.spin) < .08) {
      if (p.hold && !p.tip && ag.condition && !ag.parked) return; // its driver has stopped here (after-crash.js)
      if (p.tip && ag.condition && !ag.parked) {
        if (p.lies) return;
        p.rest = (p.rest || 0) + dt;
        p.roll = Math.max(0, Math.min(Math.PI*.5, p.lies == null ? (3-p.rest)*3 : Math.PI*.5 - p.rest*1.1)); // lifted by its rider: slower
        place(ag,0,p.roll*p.tip);
        if (p.roll > 0) return;
        if (ag.unseated && p.lies == null) { ag.im.unseated.delete(ag.slot); ag.unseated = false; }
        p.tip = 0;
      }
      if (ag.parked || !ag.condition) {
        if (!ag.condition && !ag.parked && !wear().holds(ag)) ag.respawn = 1;
        sliding.delete(ag); ag.skid = null;
        return;
      }
      // A pursuing patrol driving off its lane (traffic-ext/pursuit.js drive) carries on from where it stopped.
      if (ag.fr) { sliding.delete(ag); ag.skid = null; m[2] = .4; place(ag, 0, 0); return; }
      // Recover onto the same route, advancing its station by the distance
      // already travelled. Never snap a sideways skid back to the lane.
      p.target ??= lanePose(ag, (m[4] - p.x) * p.tx + (m[6] - p.z) * p.tz);
      const t = p.target, dx = t.x - m[4], dz = t.z - m[6], d = Math.hypot(dx, dz);
      const turn = Math.atan2(Math.sin(t.yaw - m[9]), Math.cos(t.yaw - m[9]));
      if (d < .05 && Math.abs(turn) < .02) {
        sliding.delete(ag); ag.skid = null;
        m[7] = t.tx; m[8] = t.tz; m[9] = t.yaw; m[10] = t.pitch;
        place(ag, 0, 0);
        return;
      }
      const k = Math.min(1, dt * 3 / (d || 1));
      const x = m[4] + dx * k, z = m[6] + dz * k;
      if (blocked(x, z, m[5], ag.wid)) { ag.respawn = 1; return; }
      m[4] = x; m[6] = z; m[9] += clamp(turn, -dt, dt);
    } else {
      const steps = Math.max(1, Math.ceil(speed * dt / .4));
      for (let i = 0; i < steps; i++) {
        const x = m[4] + p.vx * dt / steps, z = m[6] + p.vz * dt / steps;
        if (blocked(x, z, m[5], ag.wid)) {
          ag.condition = Math.max(0, ag.condition - damage(speed));
          dents?.hit(ag, speed, p.vx / speed, p.vz / speed, p.vx / speed, p.vz / speed);
          const vx = p.vx, vz = p.vz;
          p.vx = p.vz = p.spin = 0;
          if (speed > JOLT && !twoWheels(ag)) road?.people(ag, trafficBody(ag, specs), speed, -vx / speed, -vz / speed);
          worn(ag);
          break;
        }
        m[4] = x; m[6] = z; m[9] += p.spin * dt / steps;
      }
      p.height = Math.max(0, p.height + (p.vy - 4.905 * dt) * dt);
      p.vy = p.height ? p.vy - 9.81 * dt : 0;
      const drag = p.late > 0 ? 1 : Math.max(0, 1 - (p.height ? .22 : 5.5) * dt / (speed || 1)); p.late = Math.max(0, (p.late || 0) - dt);
      p.vx *= drag; p.vz *= drag; p.spin *= Math.exp(-(p.height ? .5 : 3) * dt);
    }
    m[7] = Math.sin(m[9]); m[8] = Math.cos(m[9]);
    m[5] = surface(m[4], m[6], m[5] - (p.lastHeight || 0)) + p.height;
    p.lastHeight = p.height;
    const bank = Math.min(1, p.height * 1.8);
    place(ag, p.pitch * bank, p.tip ? p.roll*p.tip : p.bank * bank);
  }

  function update(car, dt) {
    if (!(dt > 0)) return;
    for (const ag of sliding) {
      if (!ag.parked && (!ag.active || ag.respawn === 3)) forget(ag);
      else move(ag, dt);
    }
    // Only disturbed vehicles initiate secondary contacts. Ordinary lane
    // traffic keeps its existing following and braking behaviour.
    visited.clear();
    for (const ag of sliding) {
      if (ag.skid.target) continue;
      visited.add(ag);
      const a = trafficBody(ag, specs);
      if (road && Math.hypot(a.vx,a.vz) > .1) {
        const x = a.x, z = a.z;
        road.skid(ag,a,dt);
        worn(ag);
        if (x !== a.x || z !== a.z) place(ag,0,ag.skid.tip ? ag.skid.roll*ag.skid.tip : 0);
      }
      nearby(a.x, a.z, 20, o => {
        const other = o.ref;
        if (o.kind || !other?.motion || visited.has(other) || other.respawn === 3 || (!other.parked && !other.active)) return;
        const b = trafficBody(other, specs);
        if (Math.abs(a.y - b.y) > 2.5) return;
        const hit = contact(a, b, dt);
        if (!hit || hit.closing < .3) return;
        const j = resolve(a, b, hit);
        crumple(ag, j / a.mass, hit, 1, hit.armA); crumple(other, j / b.mass, hit, -1, hit.armB);
        strike(ag, a, j / a.mass, -hit.nx, -hit.nz);
        strike(other, b, j / b.mass, hit.nx, hit.nz);
        worn(ag); worn(other);
        const after = globalThis.__koopAfterCrash; // what the drivers do about it: after-crash.js
        const pair = ag.skid.fault && hit.closing > 1 && !other.skid.fault, flee = ag.skid.fault === 'flee'; ag.skid.fault = false; // one looked away, the other stood there: they settle it between them
        if (after) { after.hit(ag, hit.closing, false, b.x, b.z, pair ? { ag: other, mine: true, flee } : null); after.hit(other, hit.closing, false, a.x, a.z, pair ? { ag, mine: false, flee } : null); }
        if (hit.closing > 2.5) { globalThis.__koopSfx?.impact?.('car', hit.closing, b.x, b.z); globalThis.__koopStreetEvents?.post('crash', b.x, b.z, { y: b.y, power: Math.min(1, hit.closing / 14), who: other }); }
      });
    }
    let spec = car && specs[car.id];
    // wings and rotors pass over the cars: an aircraft strikes with its fuselage
    if (spec?.body < spec?.width) spec = { ...spec, width: spec.body };
    if (!spec || car.wrecked && Math.abs(car.speed) < .5 || car.agl > 3) { // an aircraft only meets traffic on or near the ground
      road?.update(null,null,dt,sliding.size);
      contacts.clear();
      return;
    }
    const yaw = car.yaw + Math.PI, heading = yaw - (car.drift || 0) * .58;
    const a = body(car.pos.x, car.pos.z, car.pos.y, yaw, spec.length, spec.width, spec.mass,
      Math.sin(heading) * car.speed + (car.kickX || 0), Math.cos(heading) * car.speed + (car.kickZ || 0), car.spin || 0);
    touching.clear();
    nearby(a.x, a.z, Math.max(20, spec.length * .5 + 8), o => {
      const ag = o.ref;
      if (o.kind || !ag?.motion || ag.respawn === 3 || (!ag.parked && !ag.active)) return;
      const b = trafficBody(ag, specs);
      if (Math.abs(a.y - b.y) > 2.5) return;
      const hit = contact(a, b, dt);
      if (!hit) return;
      touching.add(ag);
      const approach = a.vx * hit.nx + a.vz * hit.nz;
      const incoming = -(b.vx * hit.nx + b.vz * hit.nz);
      // A pursuing patrol hitting with its front is initiating contact. A roadblock is stationary.
      const copRam = ag.pursuit && !ag.rb && ag.motion[1] > 2 &&
        (a.x - b.x) * b.fx + (a.z - b.z) * b.fz > -ag.len * .25;
      const j = resolve(a, b, hit);
      car.pos.x = a.x; car.pos.z = a.z;
      if (!j) {
        // Separating contacts need clearance only. Keep a stopped agent on its lane.
        a.x -= b.x - ag.motion[4]; a.z -= b.z - ag.motion[6];
        car.pos.x = a.x; car.pos.z = a.z;
        return;
      }
      const fresh = !contacts.has(ag);
      if (fresh) crumple(ag, j / b.mass, hit, -1, hit.armB);
      if (fresh && copRam) ag.bump = (ag.bump || 0) + 1; // 장갑차가 맞힌 것을 안다(chase.js ram)
      if (ag.fr && !ag.skid && j / b.mass < (ag.racing ? RACER : ag.pursuit ? STEADY[ag.kind] : 0)) {
        const m = ag.motion; if (fresh) ag.condition = Math.max(0, (ag.condition ?? 100) - damage(j / b.mass));
        m[4] = b.x; m[6] = b.z; m[1] = Math.max(0, b.vx * b.fx + b.vz * b.fz); place(ag, 0, 0);
      } else strike(ag, b, fresh ? j / b.mass : 0, hit.nx, hit.nz);
      worn(ag, fresh && !ag.racing);
      car.speed = clamp(a.vx * a.fx + a.vz * a.fz, -12, spec.boostSpeed * 1.08);
      car.drift = 0;
      car.kickX = a.vx - a.fx * car.speed; car.kickZ = a.vz - a.fz * car.speed;
      car.spin = a.spin;
      if (fresh) {
        // The receiving car can lift even when the player is at the wheel.
        if (incoming > Math.max(0, approach)) {
          const up = lift(j / a.mass);
          if (up) car.vy = Math.max(car.vy || 0, up);
        }
        car.roll = (car.roll || 0) + clamp((a.fz * hit.nx - a.fx * hit.nz) * j / a.mass * .013, -.28, .28);
        car.pitch = (car.pitch || 0) + clamp((a.fx * hit.nx + a.fz * hit.nz) * j / a.mass * .009, -.2, .2);
        globalThis.__koopSfx?.impact?.('car', hit.closing, b.x, b.z); // public/sfx, when sound effects are on
        // Contact patch seen from the player's centre, for the dent (app-ext/car-dents.js).
        car.hitAt = { x: hit.nz * hit.armA, z: -hit.nx * hit.armA, half: hit.half };
        car.onHit?.(j / a.mass, hit.nx, hit.nz, damage(j / a.mass));
        if (hit.closing > 2.5) globalThis.__koopStreetEvents?.post('crash', b.x, b.z, { y: b.y, power: Math.min(1, hit.closing / 14), who: ag }); // public/npc/street-events.js
        if (copRam && ramming?.() && hit.closing > 2) {
          car.speed *= hit.closing < 5 ? .85 : .6; // 살살 미는 것은 덜 늦춘다
          if (Math.abs(hit.nx * b.fz - hit.nz * b.fx) > .7)
            car.yaw += Math.sign((a.x - b.x) * b.fz - (a.z - b.z) * b.fx) * Math.min(.5, hit.closing * .03);
        }
        // 앞을 막고 선 순찰차에 살살 닿은 것은 경찰관을 친 것으로 세지 않는다(ag.box)
        // 접촉사고 처리와 뺑소니(accident.js). 경찰이 들이받은 것은 사고가 아니다
        const crash = { ag, car, closing: hit.closing, mine: approach, theirs: incoming, lossMe: damage(j / a.mass), lossThem: damage(j / b.mass) };
        if (ag.racing) return; // 경주에서 부딪힌 것은 합의, 뺑소니, 신고가 되지 않는다. 수리비로 치른다 (racing/cup.js)
        if (!copRam && globalThis.dispatchEvent && globalThis.CustomEvent) dispatchEvent(new CustomEvent('koop:crash', { detail: crash }));
        if (!crash.taken) globalThis.__koopAfterCrash?.hit(ag, hit.closing, true, a.x, a.z); // after-crash.js: every crash accident.js does not settle
        if (hit.closing > 3 && !copRam && (!ag.police || approach > .7) && !(ag.box && hit.closing < 8)) report(ag, hit.closing);
      }
    });
    road?.update(car,spec,dt);
    const previous = contacts;
    contacts = touching;
    touching = previous;
  }
  const api = globalThis.__koopImpacts = { late, slip, ignite };
  return { update, forget, late, road, dents, dispose: () => { if (globalThis.__koopImpacts === api) globalThis.__koopImpacts = null; road?.dispose(); dents?.dispose(); if (globalThis.__koopStreetDents === dents) globalThis.__koopStreetDents = null; } };
}
