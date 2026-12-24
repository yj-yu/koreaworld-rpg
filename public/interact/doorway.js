// Going through a shop door: the last steps up to it, the hand on the door, a short dip while the room replaces the
// street, and the first steps on the other side. Also the camera indoors, over one shoulder. Used by city-interact.js.
const { PI, sin, cos, tan, atan2, hypot, abs, min, max, exp } = Math;
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
export const WALK_IN = .85, WALK_OUT = 1.1;          // seconds at most, however far the door is
export const ZOOM = 2.9;          // st.camDist indoors: only its change (wheel, pinch) is read
const turn = (a, b, k) => { const d = b - a; return a + atan2(sin(d), cos(d)) * k; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Programs asked for with compile() link in the background where the driver can do that.
export async function shadersReady(renderer, materials, limit) {
  const props = renderer.properties, t0 = performance.now(), left = new Set(materials);
  const waiting = () => { for (const m of left) { const p = props?.get(m)?.currentProgram; if (!p?.isReady || p.isReady()) left.delete(m); } return left.size; };
  while (performance.now() - t0 < limit && waiting()) await sleep(16);
}
// What one view of the city needs to be drawn, a few materials at a time, so that nobody notices.
export async function warmView(THREE, renderer, scene, eye) {
  if (!renderer.compile || !renderer.isWebGLRenderer) return;
  eye.updateProjectionMatrix(); eye.updateMatrixWorld(true);
  const seen = new Map(), frustum = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse));
  scene.traverseVisible(o => { if (o.material && o.layers.test(eye.layers) && (!o.frustumCulled || o.isSprite || !o.geometry || frustum.intersectsObject(o))) for (const m of [].concat(o.material)) if (!seen.has(m)) seen.set(m, o); });
  let t = performance.now();
  for (const o of new Set(seen.values())) {
    // compile() goes through the children as well: hand it the object alone
    try { renderer.compile({ traverse: f => f(o), traverseVisible: f => f(o), layers: o.layers, isLight: false }, eye, scene); } catch { return; }
    if (performance.now() - t > 3) { await sleep(16); t = performance.now(); }
  }
  await shadersReady(renderer, seen.keys(), 4000);
}

// Where to stand in front of the door and which way the street lies. Signs carry the direction of their wall (nx, nz).
export function doorOf(c, p) {
  let { nx, nz } = c; const d = hypot(p.x - c.x, p.z - c.z);
  const known = hypot(nx || 0, nz || 0) > .5;
  if (!known) { nx = d > .3 ? (p.x - c.x) / d : 0; nz = d > .3 ? (p.z - c.z) / d : 1; }
  const l = hypot(nx, nz) || 1; nx /= l; nz /= l;
  // Without a wall, or behind one, there is nothing to walk to: turn and go in from here.
  const near = known && d < 7 && (p.x - c.x) * nx + (p.z - c.z) * nz > -.2;
  return { nx, nz, x: near ? c.x + nx * .9 : p.x, z: near ? c.z + nz * .9 : p.z, y: p.y, heading: atan2(nx, nz), known };
}

// What stands high enough to hide the picture: [left, front, right, back, top] in room space, from the boxes the room is made of.
export function tallThings(THREE, room, from = 1.25) {
  const at = new THREE.Matrix4(), box = new THREE.Box3(), out = room.solid.map(s => [s[0], s[1], s[2], s[3], s[4] || 0]);
  for (const m of room.group.children) {
    if (!m.isInstancedMesh || m.geometry.type === 'SphereGeometry') continue;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, at); box.copy(m.geometry.boundingBox).applyMatrix4(at);
      const { min: a, max: b } = box; if (b.y <= from || a.y > 1.9 || b.x - a.x > room.W - .3 || b.z - a.z > room.D - .3) continue;
      const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
      for (const s of out) if (x > s[0] - .1 && x < s[2] + .1 && z > s[1] - .1 && z < s[3] + .1) s[4] = max(s[4], b.y);
    }
  }
  return out.filter(s => s[4] > from);
}
// Free metres from (x, y, z) along the unit direction, up to len. Walls, floor, ceiling and tall furniture stop it.
export function freeWay(room, tall, x, y, z, dx, dy, dz, len, pad = .18) {
  const w = room.W / 2 - pad, d = room.D / 2 - pad; let t = len;
  if (dx) t = min(t, ((dx > 0 ? w : -w) - x) / dx);
  if (dz) t = min(t, ((dz > 0 ? d : -d) - z) / dz);
  if (dy > 0) t = min(t, (room.H - .15 - y) / dy); else if (dy < 0) t = min(t, (.25 - y) / dy);
  for (const s of tall) {
    let a = 0, b = t;
    for (const [p, q, lo, hi] of [[x, dx, s[0] - pad, s[2] + pad], [z, dz, s[1] - pad, s[3] + pad]]) {
      if (abs(q) < 1e-6) { if (p < lo || p > hi) { a = 1; b = 0; } continue; }
      const u = (lo - p) / q, v = (hi - p) / q; a = max(a, min(u, v)); b = min(b, max(u, v));
    }
    if (a < b && b > .02 && min(y + dy * a, y + dy * b) < s[4] + .05) t = min(t, a);
  }
  return max(0, t);
}

export function createDoorway({ D, g, st, getGame = () => globalThis.__game || g }) {
  const P = st.pos, veil = D.createElement('div');
  veil.className = 'ci-dip'; (D.body.prepend ? D.body.prepend(veil) : D.body.appendChild(veil));
  let stage = null, look = null, pushing = false, tall = null, tallOf = null, side = 1, shift = 0, boom = 0, zoom = 1;
  const ground = (x, z, y) => { const G = getGame(), v = G.surfaceAt ? G.surfaceAt(x, z, y, 1.2) : g.heightAt(x, z); return Number.isFinite(v) ? v : y; };

  function place(yaw, vx, vz, dt) {
    st.yaw = yaw; st.vy = 0; st.onGround = true; g.velVec?.set(vx, 0, vz);
    const v = hypot(vx, vz); st.walkPhase = v ? (st.walkPhase || 0) + dt * v * 1.7 : (st.walkPhase || 0) * .85;
    const o = g.getPerson?.(); if (o) { o.position.copy(P); o.rotation.set(0, yaw, 0); }
  }
  // One frame of the guided steps outdoors. true: it moved the player, the usual walking stays out of it.
  function step(dt = 1 / 60) {
    dt = min(.1, max(0, dt));
    if (look) { aimNow(); return true; }
    if (!stage) return false;
    const s = stage; s.t += dt;
    if (st.mode !== 'walk' || hypot(P.x - s.px, P.z - s.pz) > 2) { finish(false); return false; }          // carried off meanwhile
    if (s.out && MOVE.some(k => g.keys.has(k))) { finish(true); return false; }          // the player takes over
    const dx = s.x - P.x, dz = s.z - P.z, d = hypot(dx, dz); let vx = 0, vz = 0;
    if (d > .05 && !s.stuck && dt) {
      const v = min(s.v, d / dt), x = P.x, y = P.y, z = P.z; vx = dx / d * v; vz = dz / d * v;
      P.x += vx * dt; P.z += vz * dt; g.coll?.push?.(P, .3, P.y + .5);
      const h = ground(P.x, P.z, P.y);
      if (abs(h - y) > .6) { P.set(x, y, z); s.stuck = true; } else P.y = h;
      s.slow = hypot(P.x - x, P.z - z) < v * dt * .3 ? s.slow + dt : 0;
      if (s.slow > .1) s.stuck = true;
      if (s.stuck) vx = vz = 0;
    }
    const goal = d > .8 && (vx || vz) ? atan2(vx, vz) : s.yaw;
    place(turn(st.yaw, goal, min(1, dt * 12)), vx, vz, dt);
    const k = 1 - exp(-6 * dt); st.camYaw = turn(st.camYaw, s.cam, k); st.camPitch += (s.pitch - st.camPitch) * k; st.camDist += (s.dist - st.camDist) * k;
    s.px = P.x; s.pz = P.z; if (!s.out && d < .9) pushing = true;
    if (d < .3 || s.stuck || s.t > (s.out ? WALK_OUT : WALK_IN)) { if (s.out) { finish(true); return false; } pushing = true; s.done?.(true); }
    return true;
  }
  function finish(ok) { const s = stage; stage = null; pushing = false; g.velVec?.set(0, 0, 0); s?.done?.(ok); }
  const go = (s, limit) => new Promise(done => {
    stage = { t: 0, slow: 0, px: P.x, pz: P.z, ...s, done };
    setTimeout(done, limit, true);          // a page that draws no frames still gets in
  });

  // The camera of the game looks out of the door for one frame, below the closed dip. copy() runs right after the picture is
  // drawn and before the browser shows it.
  const RAF = f => globalThis.requestAnimationFrame?.(f);
  function aim(shot, copy) {
    return new Promise(done => {
      if (!globalThis.requestAnimationFrame || D.hidden) return done(false);
      const G = getGame(), cam = g.camera, from = G.worldFrames; let tries = 0, over = false;
      look = { shot, live: shot.live, keep: null };
      const end = ok => {
        if (over) return; over = true;
        const { keep, live } = look; look = null;
        if (keep) {
          P.set(...keep.p); Object.assign(st, keep.st); cam.fov = keep.fov; cam.position.copy(keep.at); cam.quaternion.copy(keep.q); cam.layers.mask = keep.mask; cam.updateProjectionMatrix();
          const o = g.getPerson?.(); if (o) o.visible = keep.seen;
          // Indoors nothing covers the screen: the room is drawn over the street in the same frame.
          if (live) { cam.updateMatrixWorld(); G.renderer.render(g.scene, cam); }
        }
        done(ok);
      };
      const after = () => {
        if (over) return;
        if (!look.keep || G.worldFrames === from) { if (++tries > 5) return end(false); return RAF(after); }
        let ok = true; try { copy(); } catch (e) { ok = false; console.warn('[street view]', e); } end(ok);
      };
      RAF(after); setTimeout(() => { if (!look?.keep) end(false); }, 3000);
    });
  }
  function aimNow() {
    const { shot, live } = look, cam = g.camera;
    if (!look.keep) {
      const o = g.getPerson?.();
      look.keep = { p: [P.x, P.y, P.z], st: { camYaw: st.camYaw, camPitch: st.camPitch, camDist: st.camDist }, fov: cam.fov, at: cam.position.clone(), q: cam.quaternion.clone(), mask: cam.layers.mask, seen: o?.visible ?? true };
      if (live) cam.layers.mask = live.mask ?? 1;
    }
    P.set(...shot.eye); st.camYaw = shot.yaw + PI; st.camPitch = shot.pitch; st.camDist = .05; cam.fov = shot.fov; g.velVec?.set(0, 0, 0);
  }
  // After the game placed its own camera
  function afterCamera() {
    if (!look?.keep) return false;
    const cam = g.camera, { shot } = look; cam.fov = shot.fov; cam.updateProjectionMatrix();
    const o = g.getPerson?.(); if (o) o.visible = false;
    return true;
  }

  // Over the shoulder: the body stands left or right of the middle and the camera keeps clear of walls and shelves.
  function view(room, dt, focus = 1.55) {
    const cam = g.camera, G = getGame(); if (!room || G.cj?.fp || cam.zoom !== 1) return;
    if (tallOf !== room) { tallOf = room; tall = tallThings(g.THREE, room); shift = 0; boom = 0; zoom = 1; side = 1; }
    if (st.camDist !== ZOOM && Number.isFinite(st.camDist)) { zoom = min(1.5, max(.45, zoom * min(1.3, max(.75, st.camDist / ZOOM)))); st.camDist = ZOOM; }
    const o = room.group.position, x = P.x - o.x, z = P.z - o.z, pitch = st.camPitch, cp = cos(pitch), fov = 70, half = tan(fov * PI / 360) * cam.aspect;
    const bx = sin(st.camYaw) * cp, by = sin(pitch), bz = cos(st.camYaw) * cp, rx = cos(st.camYaw), rz = -sin(st.camYaw), y = focus + .02;
    const far = 2.05 * zoom, want = min(.72, .42 * half * far);
    const room4 = s => freeWay(room, tall, x, y, z, rx * s, 0, rz * s, want);
    let free = room4(side); if (free < want * .55) { const other = room4(-side); if (other > free + .12) { side = -side; free = other; } }
    const k = 1 - exp(-7 * (dt || 1 / 60)), goal = free * side; shift = abs(shift) > free && shift * side > 0 ? goal : shift + (goal - shift) * (boom ? k : 1);
    const px = x + rx * shift, pz = z + rz * shift, reach = freeWay(room, tall, px, y, pz, bx, by, bz, far);
    boom = !boom || reach < boom ? reach : boom + (reach - boom) * k;
    cam.position.set(o.x + px + bx * boom, o.y + y + by * boom, o.z + pz + bz * boom);
    cam.up.set(0, 1, 0); cam.lookAt(cam.position.x - bx, cam.position.y - by, cam.position.z - bz);
    if (cam.fov !== fov || cam.near !== .1) { cam.fov = fov; cam.near = .1; cam.updateProjectionMatrix(); }
    const body = g.getPerson?.(); if (body) body.visible = hypot(shift, boom) > .42;          // squeezed into a corner: look past the head
  }

  return {
    step, afterCamera, view, aim, get busy() { return !!(stage || look); }, get looking() { return !!look?.keep; },
    get doing() { return pushing ? PUSH : null; }, push(on) { pushing = on; },
    // Up to the door. Resolves there, or after the time limit; the hand stays on the door until release().
    approach(at) { return go({ x: at.x, z: at.z, v: max(1.5, min(4.6, hypot(at.x - P.x, at.z - P.z) / .5)), yaw: at.heading + PI, cam: at.heading, pitch: .16, dist: 3.2 }, 1600); },
    release() { finish(true); },
    // Out onto the pavement, facing the street
    stepOut(at) { return go({ out: true, x: P.x + at.nx * 1.7, z: P.z + at.nz * 1.7, v: 1.7, yaw: at.heading, cam: at.heading + PI, pitch: st.camPitch, dist: st.camDist }, 2500); },
    async cover(ms = 70) { veil.style.transition = `opacity ${ms}ms ease-in`; veil.style.opacity = '1'; await sleep(ms + 12); veil.style.transition = 'none'; },
    reveal(ms = 180) { veil.style.transition = `opacity ${ms}ms ease-out`; veil.style.opacity = '0'; },
    // One more drawn frame, so that the new view is there before the dip opens
    frame: () => D.hidden || !globalThis.requestAnimationFrame ? Promise.resolve() : new Promise(r => { let id = RAF(() => { id = RAF(r); }); setTimeout(() => { globalThis.cancelAnimationFrame?.(id); r(); }, 400); }),
  };
}
const PUSH = { do: ['reach'], side: 'R' };
