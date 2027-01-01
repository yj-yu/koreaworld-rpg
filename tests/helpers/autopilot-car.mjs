// 자동 주행 시험의 차: 게임과 같은 움직임(public/app-ext/fleet-drive.js)을 그대로 쓴다. 충돌만 원 하나로 줄였다
import { createDrive, follow } from '../../public/app-ext/fleet-drive.js';
const drives = new WeakMap(), I = { acc: 0, brk: 0, rev: 0, steer: 0, hand: false, boost: false, slope: 0, mu: 1, roll: 0, vmax: 0 };
const IDLE = { st: 0, a: 0, b: 0 };
export function stepCar(c, spec, dt, coll) {
  let D = drives.get(c); if (!D) drives.set(c, D = createDrive());
  const ai = c.ai; c.ai = ai || IDLE; follow(I, c, spec); c.ai = ai; I.vmax = spec.maxSpeed;
  const { vx, vz } = D.step(c, spec, I, dt);
  c.pos.x += vx * dt; c.pos.z += vz * dt;
  const hit = coll.push(c.pos, Math.max(1.1, Math.min(2.6, spec.width * 0.88)), 0.6);
  if (hit) { const dot = -Math.sin(c.yaw) * hit.nx - Math.cos(c.yaw) * hit.nz; c.speed *= dot < -0.3 ? -0.25 : 0.9; }
  return hit;
}
