// Horizontal swept bumper against a small target. Distances in metres,
// velocities in m/s, masses in tonnes. Body and support strengths are estimates.
const { abs, sin, cos, min, max } = Math;
export function drivingBody(car, spec) {
  const yaw = car.yaw + Math.PI, heading = yaw - (car.drift || 0) * .58;
  return { x: car.pos.x, y: car.pos.y, z: car.pos.z, fx: sin(yaw), fz: cos(yaw),
    hl: spec.length / 2, hw: (spec.body ?? spec.width) / 2, mass: spec.mass,
    vx: sin(heading) * car.speed + (car.kickX || 0),
    vz: cos(heading) * car.speed + (car.kickZ || 0) };
}

export function touch(b, p, r, dt, ux = 0, uz = 0) {
  const dx = p.x - b.x, dz = p.z - b.z, vx = b.vx - ux, vz = b.vz - uz;
  if (abs(dx) > 16 || abs(dz) > 16 || abs(p.y - b.y) > 2.2) return;
  const f = dx*b.fx + dz*b.fz, s = dx*b.fz - dz*b.fx;
  const vf = vx*b.fx + vz*b.fz, vs = vx*b.fz - vz*b.fx;
  const l = b.hl + r, w = b.hw + r;
  const tf = vf ? (f - Math.sign(vf)*l) / vf : -Infinity;
  const ts = vs ? (s - Math.sign(vs)*w) / vs : -Infinity;
  const start = max(-dt, tf, ts);
  if (start > 0 || abs(f - vf*start) > l + 1e-6 || abs(s - vs*start) > w + 1e-6) return;
  // For an existing overlap use the shallowest face, not the trailing bumper.
  const end = start === -dt ? l - abs(f) <= w - abs(s) : tf >= ts;
  const sign = Math.sign(start === -dt ? (end ? f : s) : (end ? vf : vs)) || 1;
  const nx = (end ? b.fx : b.fz)*sign, nz = (end ? b.fz : -b.fx)*sign;
  const speed = vx*nx + vz*nz;
  if (speed <= .001) return;
  return { nx, nz, speed, depth: max(0, (end ? l : w) - (end ? f : s)*sign) };
}

export function recoil(car, b, hit, dv, percent) {
  const { nx, nz } = hit;
  b.vx -= nx * dv; b.vz -= nz * dv;
  car.speed = b.vx*b.fx + b.vz*b.fz;
  car.kickX = b.vx - b.fx*car.speed;
  car.kickZ = b.vz - b.fz*car.speed;
  car.drift = 0;
  car.onHit?.(dv, nx, nz, percent);
}

// Inelastic transfer at the bumper, with a little rebound. A pedestrian
// receives a glancing component along the side rather than a pure forward push.
export function strikePerson(car, body, hit, mass = .073, ux = 0, uz = 0) {
  const impulse = 1.08 * hit.speed / (1/body.mass + 1/mass);
  const normal = min(19, impulse / mass);
  const tangent = max(-4, min(4, ((body.vx-ux)*hit.nz - (body.vz-uz)*hit.nx)*.25));
  recoil(car, body, hit, impulse/body.mass);
  globalThis.__koopStreetEvents?.post(mass > .08 ? 'crash' : 'hit', body.x, body.z, { y: body.y, power: min(1, hit.speed / 12) }); // public/npc/street-events.js
  globalThis.__koopSfx?.impact?.(mass > .08 ? 'bike' : 'person', hit.speed, body.x, body.z); // public/sfx, when sound effects are on
  return { vx: ux + normal*hit.nx + tangent*hit.nz, vz: uz + normal*hit.nz - tangent*hit.nx,
    vy: min(7, 1.5 + normal*.28), spin: min(7, 2 + normal*.29) };
}

// A long step can carry the centre of the body through a thin wall.
// Keep each step within the person's radius. Absorb only the speed
// into the wall, so the body can still slide along it.
function moveFall(a, t, coll) {
  a.x += a.kdVx*t; a.z += a.kdVz*t;
  const wall = coll.push?.(a, .3, a.y + .5);
  if (!wall) return;
  const into = wall.nx*a.kdVx + wall.nz*a.kdVz;
  if (into < 0) { a.kdVx -= into*wall.nx; a.kdVz -= into*wall.nz; }
}
const fallSteps = (a,t) => min(32, max(1, Math.ceil((abs(a.kdVx)+abs(a.kdVz))*t/.26)));

export function stepFall(a, dt, coll, groundAt) {
  if (!(dt > 0)) return;
  if (a.kdA) {
    const gravity = 19, n = fallSteps(a,dt), h = dt/n;
    for (let i=0; i<n; i++) {
      const y = a.y, v = a.kdVy;
      a.y += (v-.5*gravity*h)*h; a.kdVy -= gravity*h; a.kdR += a.kdS*h;
      moveFall(a,h,coll);
      const floor = groundAt(a, a.y+1);
      if (a.y <= floor && a.kdVy < 0) {
        // Use only the part of this step after landing for friction.
        const flight = (v+Math.sqrt(max(0, v*v+2*gravity*(y-floor))))/gravity;
        const rest = h-min(h,max(0,flight));
        a.x -= a.kdVx*rest; a.z -= a.kdVz*rest;
        a.y = floor; a.kdA = false; a.kdR = -1.5; a.kdVy = 0;
        dt = rest + (n-i-1)*h;
        break;
      }
    }
    if (a.kdA) return;
  }
  const speed = abs(a.kdVx)+abs(a.kdVz);
  if (!speed) return;
  if (speed < .001) { a.kdVx = a.kdVz = 0; return; }
  // Keep 90% of the speed every 1/60 s (estimated). Sum the same
  // geometric series for the distance, including fractional frames.
  const keep = .9**(dt*60), travel = .15*(1-keep);
  const n = fallSteps(a,travel);
  for (let i=0; i<n; i++) moveFall(a,travel/n,coll);
  a.kdVx *= keep; a.kdVz *= keep;
}
