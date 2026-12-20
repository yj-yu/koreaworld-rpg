// public/app-ext/fleet.js updateGroundVehicle의 지상 주행 부분(자동 주행 입력만)
export function stepCar(c, spec, dt, coll) {
  const ai = c.ai;
  let steerIn = 0, acc = 0, brk = 0;
  if (ai) { steerIn = ai.st / spec.steer; acc = ai.a; brk = ai.b; }
  if (acc) c.speed += spec.accel * acc * (c.speed > 0 ? 1 - 0.55 * Math.min(1, c.speed / spec.maxSpeed) ** 2 : 1) * dt;
  if (brk) c.speed -= (c.speed > 0.3 ? spec.brake * 1.4 : ai ? 0 : spec.accel * 0.65) * brk * dt;
  if (!acc && !brk || ai && !acc) c.speed = Math.abs(c.speed) < 0.3 ? 0 : c.speed * Math.pow(0.78, dt) - Math.sign(c.speed) * 0.35 * dt;
  const spd = Math.abs(c.speed);
  c.speed = Math.max(-12, Math.min(spec.maxSpeed, c.speed));
  const sLim = Math.max(-1, Math.min(1, steerIn)) * spec.steer / (ai ? 1 : 1 + spd / 38);
  c.steer += (sLim - c.steer) * Math.min(1, dt * (steerIn ? 7.5 - Math.min(3.5, spd * 0.1) : 9));
  c.yaw += c.steer * c.speed / Math.max(3, spec.length * 0.85) / (1 + spd / 30) * dt;
  c.pos.x += -Math.sin(c.yaw) * c.speed * dt; c.pos.z += -Math.cos(c.yaw) * c.speed * dt;
  const hit = coll.push(c.pos, Math.max(1.1, Math.min(2.6, spec.width * 0.88)), 0.6);
  if (hit) { const dot = -Math.sin(c.yaw) * hit.nx - Math.cos(c.yaw) * hit.nz; c.speed *= dot < -0.3 ? -0.25 : 0.9; }
  return hit;
}
