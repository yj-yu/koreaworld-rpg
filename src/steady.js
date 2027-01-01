// One failing part must not stop the game. The main loop used to run every system in one row, so an error in any of them
// skipped the rest and the drawing: the picture froze for good while the page still answered.
//   part(name, o, a..f)   o.update(a..f). On an error the frame goes on without this part.
//   piece(name, fn, a..d) the same for a plain function.
//   steadyBody(...)       puts the player back to the last good place when a number breaks (NaN never heals by itself).
// The first error of each kind reaches the console, so the boot and flight checks still fail on it.
const RETRY = 30, STREAK = 5, KINDS = 40;
const bad = new Map(), told = new Set();
let strict = false;
// __game.tick() steps the world for tests and tools. Errors go straight to the caller there.
export const throwFaults = on => { strict = on; };
export const faults = () => [...bad].map(([name, r]) => ({ name, count: r.count, message: r.message }));

export function fault(name, e) {
  if (strict) throw e;
  let r = bad.get(name);
  if (!r) bad.set(name, r = { count: 0, streak: 0, skip: 0, message: '' });
  r.count++; r.message = String(e?.message || e).slice(0, 160);
  // A part that keeps failing is tried twice a second, so it cannot pile up half-made things on every frame.
  if (++r.streak >= STREAK) r.skip = RETRY;
  const key = name + ' ' + r.message;
  if (told.size < KINDS && !told.has(key)) { told.add(key); console.error('[frame] ' + name, e); }
  // An old page that reads newer data fails over and over: index.html looks for a new build and offers it.
  if (r.count === 30) globalThis.dispatchEvent?.(new Event('koop:skew'));
}
const resting = name => { const r = bad.get(name); return !!r && r.skip > 0 && r.skip-- > 0; };
const well = name => { const r = bad.get(name); if (r) r.streak = 0; };

export function part(name, o, a, b, c, d, e, f) {
  if (!o || bad.size && !strict && resting(name)) return;
  try { o.update(a, b, c, d, e, f); if (bad.size) well(name); } catch (err) { fault(name, err); }
}
export function piece(name, fn, a, b, c, d) {
  if (bad.size && !strict && resting(name)) return;
  try { const r = fn(a, b, c, d); if (bad.size) well(name); return r; } catch (err) { fault(name, err); }
}

export function steadyBody({ st, vel, camera, car }) {
  const P = st.pos, good = { x: 0, y: 0, z: 0, yaw: 0, cam: 0, pitch: 0, ok: false };
  return () => {
    const c = camera.position;
    if (Number.isFinite(P.x + P.y + P.z + st.yaw + st.camYaw + st.camPitch + c.x + c.y + c.z)) {
      good.x = P.x; good.y = P.y; good.z = P.z; good.yaw = st.yaw; good.cam = st.camYaw; good.pitch = st.camPitch; good.ok = true;
      return true;
    }
    if (!good.ok) return false;
    const what = [P.x, P.y, P.z, st.yaw, st.camYaw, st.camPitch, c.x, c.y, c.z].map(v => Number.isFinite(v) ? 1 : 0).join('');
    P.set(good.x, good.y, good.z); st.yaw = good.yaw; st.camYaw = good.cam; st.camPitch = good.pitch; st.vy = 0;
    vel.set(0, 0, 0); st.flyVel?.set(0, 0, 0);
    if (car && st.mode === 'drive') { car.pos.copy(P); car.speed = 0; if (!Number.isFinite(car.yaw)) car.yaw = good.yaw; }
    c.set(P.x, P.y + 2, P.z);
    fault('body', Error('position is not a number ' + what));
    return false;
  };
}
