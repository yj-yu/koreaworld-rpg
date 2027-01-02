// Going through a shop door: the last steps up to it, the hand on the door, a short dip while the room replaces the
// street, and the first steps on the other side. Also the camera indoors, over one shoulder. Used by city-interact.js.
const { PI, sin, cos, tan, atan2, hypot, abs, min, max, exp } = Math;
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
export const WALK_IN = .85, WALK_OUT = 1.1;          // seconds at most, however far the door is
export const ZOOM = 2.9;          // st.camDist indoors: only its change (wheel, pinch) is read
const turn = (a, b, k) => { const d = b - a; return a + atan2(sin(d), cos(d)) * k; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Programs asked for with compile() link in the background where the driver can do that. Each question to the driver can hold the page while
// it is busy with another program, so they are asked one after the other and less often the longer it takes. quit(): nobody waits any more
export async function shadersReady(renderer, materials, limit, quit) {
  const props = renderer.properties, t0 = performance.now(), left = new Set(); let pause = 16;
  for (const m of materials) { const q = props?.get(m), all = q?.programs?.size ? q.programs.values() : [q?.currentProgram]; for (const p of all) if (p?.isReady) left.add(p); }
  const built = () => { for (const p of left) { if (!p.isReady()) return false; left.delete(p); } return true; };
  while (performance.now() - t0 < limit && !quit?.() && !built()) { await sleep(pause); pause = Math.min(100, pause * 1.3); }
}
// A shop room has a scene of its own with its own lamps: the sun, the night lamps and the sky of the street would leave it black on some phones.
export function roomStage(THREE, room, layer) {
  const scene = new THREE.Scene(), hemi = new THREE.HemisphereLight('#fffaf2', '#cfc6ba', 1.25 * (room.light || 1)), sun = new THREE.DirectionalLight('#ffffff', 1.1 * (room.light || 1));
  sun.position.set(2, 6, 4); hemi.layers.set(layer); sun.layers.set(layer); scene.add(hemi, sun, room.group);
  return { scene, sun };
}
// Orders the shaders of the room and of `guests` (the player), one material at a time. They are built while the player still stands in the
// street. The first shop used to be drawn 1.5 s after its order, and the first picture stopped for the 4 to 7 s that were missing.
// crowd: people/stage.js, whose people come in with the player and need shaders for the lamps of the room as well. Gives back all materials.
export function* orderShaders(renderer, stage, camera, layer, guests = [], crowd = null) {
  const materials = new Set(); if (!renderer?.isWebGLRenderer || !renderer.compile) return materials;
  const eye = camera.clone(false), seen = new Set(); eye.layers.set(layer);
  const order = o => { renderer.compile({ traverse: f => f(o), traverseVisible() {}, layers: o.layers }, eye, stage.scene); for (const m of [].concat(o.material)) materials.add(m); };
  for (const root of [stage.scene, ...guests]) {
    const parts = [];
    root?.traverseVisible(o => {
      if (o.isMesh || o.isSprite || o.isPoints || o.isLine) parts.push(o);
      if (o.userData?.nextTray) parts.push(o.userData.nextTray);
    });
    for (const o of parts) {
      // One material can need several programs: for a plain mesh, an instanced one, one with a colour for each copy
      const key = [].concat(o.material).map(m => m.uuid).join() + !!o.isInstancedMesh + !!o.instanceColor + !!o.isSkinnedMesh; if (seen.has(key)) continue; seen.add(key);
      order(o); yield;
    }
  }
  if (crowd) { crowd.light?.(); while (crowd.lightReady === false) yield; yield* crowd.lit(stage.scene, order); }
  return materials;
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
    for (let i = 0; i < 2; i++) {
      const p = i ? z : x, q = i ? dz : dx, lo = s[i] - pad, hi = s[i + 2] + pad;
      if (abs(q) < 1e-6) { if (p < lo || p > hi) { a = 1; b = 0; } continue; }
      const u = (lo - p) / q, v = (hi - p) / q; a = max(a, min(u, v)); b = min(b, max(u, v));
    }
    if (a < b && b > .02 && min(y + dy * a, y + dy * b) < s[4] + .05) t = min(t, a);
  }
  return max(0, t);
}

const SPOT = .22, REACH = .74, BACK = 1.12, OPEN = 1.3, PULL = .62;          // m towards the handle, m from the wall with a hand on it and after the step back, how far it opens, s
// Only the street side of the 95 cm leaf, as far as the step back to pull it.
export function atShopDoor(doors, p) {
  if (doors) for (const door of doors) {
    const { x, y, z, nx, nz } = door, dx = p.x - x, dz = p.z - z, depth = dx * nx + dz * nz;
    if (depth > 0 && depth <= BACK && abs(dx * nz - dz * nx) <= .475 && abs(p.y - y) <= .8) return door;
  }
}

function nearestDoor(doors, p, distance = Infinity, rise = Infinity) {
  let near;
  for (const d of doors) {
    const r = hypot(d.x - p.x, d.z - p.z);
    if (abs(p.y - d.y) <= rise && r < distance) { near = d; distance = r; }
  }
  return near;
}

// Street customers have already picked a leaf. Their probe (street-scenes.js)
// is 1.4 m straight out from it, beyond the player's reach. A shopkeeper is
// instead looking for the front nearest a fallen board or crate.
export function shopAtFront(shops, p, data, isOpen, customer) {
  const probe = d => hypot(p.x - d.x - 1.4 * d.nx, p.z - d.z - 1.4 * d.nz) < .12;
  const at = (s, d) => ({ name: s.name, sk: s.sk, clockId: s.clockId, door: true, x: d.x, z: d.z, nx: d.nx, nz: d.nz });
  let best = null, match = null;
  for (const s of shops) {
    const h = s.signY - p.y;
    if (!(h > -1 && h < 5.5 && hypot(s.nx || 0, s.nz || 0) > .5 &&
        (p.x - s.x) * s.nx + (p.z - s.z) * s.nz > -.5) || s.sk === 'info') continue;
    // Resolve ownership before hours. A closed shop cannot admit customers
    // on the strength of an open neighbour's sign.
    if (s.doors) {
      const door = s.doors.find(d => abs(p.y - d.y) <= .8 && probe(d)) || (!customer && atShopDoor(s.doors, p));
      if (door) {
        if (match || !isOpen(s.sk, s)) return null; // the two sides of a narrow alley can share a probe
        match = at(s, door);
      }
    }
    if (!best || s.d < best.d) best = s;
  }
  if (match) return match;
  if (!best || !isOpen(best.sk, best)) return null;
  if (best.doors) {
    if (customer) return null;
    const near = nearestDoor(best.doors, p, 6, .8);
    return near ? at(best, near) : null;
  }
  // No named glass on this front. Keep the sign fallback in reduced mode.
  // Anonymous trade boards have no tenant entry even when frames are on.
  const ways = data?.shopDoors;
  if (data?.shopEntrances && !best.word && (customer || ways?.length)) return null;
  if (!ways?.length) return best.signY - p.y < 4.3 ? best : null;
  let door, distance = 6;
  for (let i = 0; i < ways.length; i += 4) {
    const x = ways[i], z = ways[i + 1], nx = ways[i + 2], nz = ways[i + 3];
    const dx = x - best.x, dz = z - best.z, r = hypot(dx, dz);
    if (r < distance && nx * best.nx + nz * best.nz > .9 && abs(dx * best.nx + dz * best.nz) < 1.2) {
      distance = r; door = { x, z, nx, nz };
    }
  }
  if (!door || customer && !probe(door)) return null;
  return at(best, door);
}

// leaf: the glass door of the front, if one is drawn there (shop-door.js)
export function createDoorway({ D, g, st, leaf = null, getGame = () => globalThis.__game || g }) {
  const P = st.pos, veil = D.createElement('div');
  veil.className = 'ci-dip'; (D.body.prepend ? D.body.prepend(veil) : D.body.appendChild(veil));
  const holding = { do: ['use_at'], side: 'R', arg: { hand: 'palm', k: 1 }, at: { point: null } }; let hold = false;
  let stage = null, look = null, pushing = false, tall = null, tallOf = null, side = 1, shift = 0, boom = 0, zoom = 1, aimed = 0, fresh = true;
  const ground = (x, z, y) => { const G = getGame(), v = G.surfaceAt ? G.surfaceAt(x, z, y, 1.2) : g.heightAt(x, z); return Number.isFinite(v) ? v : y; };

  // A shared alley is walkable. Follow the traffic surface at the player's
  // level so a bridge or a road below the pavement does not stop a step.
  const lane = (x, z, y) => g.coll?.inTrafficLane?.(x, z, y);
  const walking = () => st.mode === 'walk' && !g.traffic?.()?.riding;

  // A high sill can be reached along a registered flight. Keep the usual
  // height limit everywhere else, including the sides of this landing.
  function climbTo(p, y) {
    if (!(y > P.y && y <= P.y + 1.2) || !g.coll?.solids?.under?.({ ...p, y }, .02)?.shopSteps) return false;
    const dx = p.x - P.x, dz = p.z - P.z, n = Math.ceil(hypot(dx, dz) / .12);
    let h = P.y;
    for (let i = 1; i <= n; i++) {
      const q = { x: P.x + dx * i / n, z: P.z + dz * i / n }, next = ground(q.x, q.z, h);
      if (abs(next - h) > .2 || lane(q.x, q.z, next) || g.coll.push(q, .35, h + .5)) return false;
      h = next;
    }
    return abs(y - h) < .02;
  }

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
    if (!walking() || hypot(P.x - s.px, P.z - s.pz) > 2) { finish(false); return false; }          // carried off meanwhile
    if (s.out && MOVE.some(k => g.keys.has(k))) { finish(true); return false; }          // the player takes over
    const dx = s.x - P.x, dz = s.z - P.z, d = hypot(dx, dz); let vx = 0, vz = 0;
    if (d > .05 && !s.stuck && dt) {
      const v = min(s.v, d / dt), x = P.x, y = P.y, z = P.z; vx = dx / d * v; vz = dz / d * v;
      P.x += vx * dt; P.z += vz * dt; g.coll?.push?.(P, .3, P.y + .5);
      const h = ground(P.x, P.z, P.y);
      // Do not guide someone off the kerb when pulling the door or walking
      // out. Leave a body radius in front. Someone already in a lane
      // can still walk towards the pavement.
      const road = lane(P.x, P.z, h) || (s.out || s.pull) && lane(P.x + dx / d * .35, P.z + dz / d * .35, h);
      if (abs(h - y) > .6 || road && !lane(x, z, y)) { P.set(x, y, z); s.stuck = true; } else P.y = h;
      s.slow = hypot(P.x - x, P.z - z) < v * dt * .3 ? s.slow + dt : 0;
      if (s.slow > .1) s.stuck = true;
      if (s.stuck) vx = vz = 0;
    }
    const goal = d > .8 && (vx || vz) ? atan2(vx, vz) : s.yaw;
    place(turn(st.yaw, goal, min(1, dt * 12)), vx, vz, dt);
    const k = 1 - exp(-6 * dt); st.camYaw = turn(st.camYaw, s.cam, k); st.camPitch += (s.pitch - st.camPitch) * k; st.camDist += (s.dist - st.camDist) * k;
    s.px = P.x; s.pz = P.z; if (!s.out && !s.leaf && d < .9) pushing = true;
    if (s.leaf) {
      if (s.pull && s.h >= 1) { const k = min(1, (s.k += dt) / PULL), q = k * k * (3 - 2 * k), a = leaf.at(SPOT, REACH + (BACK - REACH) * q); s.x = a.x; s.z = a.z; leaf.swing(OPEN * q, dt); if (k >= 1) { const f = s.pull; s.pull = null; s.pulled = true; f(); } }
      else if (s.out) { s.k += dt; leaf.swing(OPEN, dt); }
      const near = s.out ? s.k < .4 : d < .2 || s.pulled || !!s.pull; if (near) s.h = min(1, (s.h || 0) + dt / .2); holding.at.point = leaf.handle(!s.out, P.y); hold = near && !!holding.at.point; holding.arg.k = s.out ? 1 - s.k / .4 : s.h || 0;
    }
    if (d < (s.leaf ? .1 : .3) || s.stuck || s.t > (s.limit || (s.out ? WALK_OUT : WALK_IN))) { if (s.out) { finish(true); return false; } pushing = !s.leaf; s.done?.(true); }
    return true;
  }
  function finish(ok) {
    const s = stage; stage = null; pushing = hold = false;
    // A cancelled entry can have the handle reserved before the first
    // swing. The closer in tick() only runs on an open leaf.
    if (s?.leaf && (!ok || !leaf.open)) leaf.shut();
    s?.pull?.(); g.velVec?.set(0, 0, 0); s?.done?.(ok);
  }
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
    if (tallOf !== room) { tallOf = room; tall = tallThings(g.THREE, room); shift = 0; boom = 0; zoom = 1; side = 1; aimed = 0; fresh = true; }
    if (st.camDist !== ZOOM && Number.isFinite(st.camDist)) { zoom = min(1.5, max(.45, zoom * min(1.3, max(.75, st.camDist / ZOOM)))); st.camDist = ZOOM; }
    const o = room.group.position, x = P.x - o.x, z = P.z - o.z, pitch = st.camPitch, cp = cos(pitch), fov = 70, half = tan(fov * PI / 360) * cam.aspect;
    const bx = sin(st.camYaw) * cp, by = sin(pitch), bz = cos(st.camYaw) * cp, rx = cos(st.camYaw), rz = -sin(st.camYaw), y = focus + .02;
    // Two faces about 1.5 m apart need lateral clearance even in portrait.
    // At the player's head allow 20 cm plus the two radii projected back
    // from the counter. The room and its shelves can still shorten the arm.
    // That extra room is for a boom at full length. With a wall close behind
    // it would turn the picture away from where the player walks.
    // Measured straight behind the head: the answer must not depend on the shoulder it decides.
    const far = 2.05 * zoom, base = min(.72, .42 * half * far), open = max(0, min(1, (freeWay(room, tall, x, y, z, bx, by, bz, far) / far - .5) * 4));
    const want = base + max(0, .2 + .24 * far - base) * open;
    const room4 = s => freeWay(room, tall, x, y, z, rx * s, 0, rz * s, max(want, abs(shift)));
    // While changing shoulders the camera is still on the old side for
    // a few frames. Keep the start and end of that swing inside the aisle.
    let free = room4(side);
    const tight = free < want * .55, other = tight || shift * side < 0 ? room4(-side) : 0;
    shift = side * max(-other, min(free, shift * side));
    if (tight && other > free + .12) { side = -side; free = other; }
    const k = 1 - exp(-7 * (dt || 1 / 60));
    shift += (min(free, want) * side - shift) * (fresh ? 1 : k);
    const px = x + rx * shift, pz = z + rz * shift, reach = freeWay(room, tall, px, y, pz, bx, by, bz, max(far, boom));
    boom = min(reach, fresh ? far : boom + (far - boom) * k);
    cam.position.set(o.x + px + bx * boom, o.y + y + by * boom, o.z + pz + bz * boom);
    // Aim back by the extra displacement. The walking heading, pitch and
    // zoom control stay unchanged. Never pan through the centre on a side swap.
    // Use the distance actually reached during a pinch, down to the
    // closest zoom. A wall can push the camera even closer.
    const span = max(2.05 * .45, boom), screen = min(.72, .42 * half * span);
    // The heading stays on the screen, and the picture turns at a steady
    // pace when a wall cuts the boom or the shoulder changes.
    const edge = .8 * half, pace = 2 * (dt || 1 / 60);
    const pan = max(-edge, min(edge, (shift - max(-screen, min(screen, shift))) * cp / span * min(open, max(0, (boom / far - .5) * 4))));
    aimed = fresh ? pan : aimed + max(-pace, min(pace, pan - aimed)); fresh = false;
    cam.up.set(0, 1, 0); cam.lookAt(cam.position.x - bx - rx * aimed, cam.position.y - by, cam.position.z - bz - rz * aimed);
    if (cam.fov !== fov || cam.near !== .1) { cam.fov = fov; cam.near = .1; cam.updateProjectionMatrix(); }
    const body = g.getPerson?.(); if (body) body.visible = hypot(shift, boom) > .42;          // squeezed into a corner: look past the head
  }

  return {
    step, afterCamera, view, aim, get busy() { return !!(stage || look); }, get looking() { return !!look?.keep; },
    get doing() { return hold ? holding : pushing ? PUSH : null; }, push(on) { pushing = on; },
    // The glass door that belongs to a front: the place to stand moves to its handle. Nothing changes where none is drawn or somebody has it in hand.
    front(at, c) {
      // A sign can be closer to the next shop's hinge. A busy or retired
      // door keeps its own approach instead of borrowing that neighbour.
      const target = c.entrance || (c.doors ? nearestDoor(c.doors, P) : c);
      if (!target) return at;
      if (target !== c) at = doorOf(target, P);
      if (!leaf || !at.known || !leaf.take(target.x, target.z, at.nx, at.nz, target !== c ? .12 : 4.5)) return at;
      const p = leaf.at(SPOT, REACH), h = leaf.handle(true), y = ground(p.x, p.z, P.y);
      if (abs((p.x - c.x) * at.nx + (p.z - c.z) * at.nz) > 2.2 || h.y - y > 1.7 || h.y - y < .3 || hypot(p.x - P.x, p.z - P.z) > 7 || abs(y - P.y) > .8 && !climbTo(p, y)) { leaf.shut(); return at; }
      return { ...at, x: p.x, z: p.z, leaf: true, door: { x: leaf.at(0, 0).x, z: leaf.at(0, 0).z } };
    },
    // Up to the door. Resolves there, or after the time limit; the hand stays on the door until release().
    approach(at) { const d = hypot(at.x - P.x, at.z - P.z), v = max(1.5, min(at.leaf ? 2.6 : 4.6, d / .5)); return go({ x: at.x, z: at.z, v, leaf: at.leaf, k: 0, limit: at.leaf ? min(2, d / v + .35) : 0, yaw: at.heading + PI, cam: at.heading, pitch: .16, dist: 3.2 }, at.leaf ? 2600 : 1600); },
    // Pulls it open, with a step back as it comes. Resolves when there is room to go in.
    pull() { const s = stage; if (!s?.leaf || hypot(s.x - P.x, s.z - P.z) > .6) return Promise.resolve(); return new Promise(done => { s.k = 0; s.stuck = false; s.v = 1; s.pull = done; setTimeout(done, 1400); }); },
    shut() { leaf?.shut(); },
    // Left to itself it falls shut, unless the player stands in its way
    tick(dt) { if (!leaf || stage || !leaf.open) return; if (!leaf.swing(leaf.inWay(P.x, P.z, .95) ? leaf.open : 0, dt)) leaf.shut(); },
    release() { finish(true); },
    // Out onto the pavement, facing the street
    stepOut(at) {
      if (!walking()) return Promise.resolve(false);
      const { nx, nz } = at;
      let travel = 1.7;
      let on = at.leaf && leaf.take(at.door.x, at.door.z, nx, nz);
      if (on) {
        const from = leaf.at(.08, .5), { x, y, z } = P;
        P.x = from.x; P.z = from.z; g.coll?.push?.(P, .3, y + .5);
        const h = ground(P.x, P.z, y);
        // The first half step happens under the fade. If there is no room
        // to clear the swinging leaf, keep the safe spot saved on entry.
        if (hypot(P.x - from.x, P.z - from.z) > .5 || abs(h - y) > .6 ||
            lane(P.x, P.z, h) || lane(P.x + nx * .85, P.z + nz * .85, h)) {
          P.set(x, y, z); leaf.shut(); on = false;
        } else {
          P.y = h;
          // Avoid dropping into a narrow gutter for a single step under
          // the fade. Use a clear, level spot by the handle. Keep the
          // same destination and all the original exit checks.
          if (y - h > .18 && P.x === from.x && P.z === from.z) {
            const sill = globalThis.__storefronts?.sillAt?.(at.door.x, at.door.z);
            const q = leaf.at(.08, REACH), level = ground(q.x, q.z, y);
            if (sill?.lintel && abs(sill.y - level) < .08 && abs(level - y) < .08 &&
                g.coll?.kindAt?.(q.x, q.z, true, level) === 2 &&
                !lane(q.x, q.z, level) && !lane(q.x + nx * .85, q.z + nz * .85, level) &&
                g.coll.push && !g.coll.push(q, .35, level + .5)) {
              P.set(q.x, level, q.z);
              travel -= REACH - .5;
            }
          }
          leaf.swing(.9, 1);
        }
      }
      return go({ out: true, x: P.x + nx * travel, z: P.z + nz * travel, v: 1.7, leaf: on, k: 0, yaw: at.heading, cam: at.heading + PI, pitch: st.camPitch, dist: st.camDist }, 2500);
    },
    async cover(ms = 70) { veil.style.transition = `opacity ${ms}ms ease-in`; veil.style.opacity = '1'; await sleep(ms + 12); veil.style.transition = 'none'; },
    reveal(ms = 180) { veil.style.transition = `opacity ${ms}ms ease-out`; veil.style.opacity = '0'; },
    // One more drawn frame, so that the new view is there before the dip opens
    frame: () => D.hidden || !globalThis.requestAnimationFrame ? Promise.resolve() : new Promise(r => { let id = RAF(() => { id = RAF(r); }); setTimeout(() => { globalThis.cancelAnimationFrame?.(id); r(); }, 400); }),
  };
}
const PUSH = { do: ['reach'], side: 'R' };
