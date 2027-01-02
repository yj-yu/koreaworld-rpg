// A large walkable interior for a place, drawn as a scene of its own instead of the city (the way shops do it, public/interact).
//   const hall = await openHall(K, { build, name, ... }) puts the player inside; hall.exit() returns them to where they stood.
//   While inside st.home is set, so the city's own prompts, cars and keys rest and near() of the hall offers the E prompts.
// plan = build(THREE, { low, hour }) returns
//   group          Object3D in room metres, y 0 = floor of the entry
//   start          { x, z, yaw } where one comes in; yaw 0 looks toward +z
//   floor(x, z, y) height of the floor there, y = height the player is at now (stairs, balconies, escalators). Optional: 0
//   hit(x, z, y)   true where a wall or furniture stops a body of .3 m
//   block(x, y, z) true where the camera may not be. Optional: hit
//   openHall(K, { guards: true }) for a place with security staff of its own (npc/place-police.js)
//   exits          [{ x, z, y?, r?, label?, run? }]; run instead of leaving
//   near(p, out)   prompts, p = { x, y, z } in room metres. Use hall.offer(out, { x, z, y?, r, icon, label, run })
//   tick(dt, p)    every frame; people: list for hall.people, see there
//   exposure       of the picture, .56 when left out
//   lights         array of lights in room metres, sky: [skyColour, groundColour, strength], back: background colour
//   dispose()      extra clean up; geometry and materials of the group are freed here
import { visitor } from '../lib/visitor.js';
import { roomShaders } from '../lib/room-shaders.js';
import { indoorUi } from '../interact/indoor-ui.js';
import { friends, open as openPlace, roomId } from '../online/place.js';
const { hypot, sin, cos, atan2, min, max, abs, PI, ceil } = Math;
const D = document, LAYER = 5;
let ui = null, cur = null;
export const hallNow = () => cur;

function curtain() { let f = D.getElementById('pl-fade'); if (!f) { f = D.createElement('div'); f.id = 'pl-fade'; f.style.cssText = 'position:fixed;inset:0;background:#0b0d12;opacity:0;pointer-events:none;transition:opacity .35s;z-index:38'; D.body.append(f); } return f; }
const wait = ms => new Promise(r => setTimeout(r, ms));

function disposePlan(plan) {
  try { plan.dispose?.(); }
  finally {
    plan.group.traverse(m => {
      m.geometry?.dispose?.();
      for (const q of [].concat(m.material || [])) if (!q.userData?.keep) { q.map?.dispose?.(); q.emissiveMap?.dispose?.(); q.dispose?.(); }
      m.dispose?.();
    });
  }
}

export async function openHall(K, o) {
  const g = K.g, st = g.st, THREE = K.THREE, R = g.renderer;
  const signal = K.signal, here = visitor({ G: () => K.g, signal }), priorSeat = st.seat ?? null;
  // The visitor, the seat or the entrance can change during the fade and shader warmup.
  const blocked = () => K.closed || !here() || (st.seat ?? null) !== priorSeat || st.home?.active ||
    g.interact?.inside || st.mode !== 'walk' || o.canEnter?.() === false;
  if (cur || blocked()) return null;
  const fade = curtain(), H = cur = { K, active: true, closed: false };
  const unlisten = () => {
    signal?.removeEventListener('abort', leave);
    globalThis.removeEventListener?.('koop:body', changeBody);
  };
  const cancel = () => {
    unlisten();
    if (cur === H) { H.active = false; H.closed = true; cur = null; fade.style.opacity = 0; }
    return null;
  };
  const leave = () => H.exit ? H.exit(true, true) : cancel();
  // Returning to yourself in the phone feed does not teleport. Exit before
  // life changes hands, but never replace a position another action set.
  const changeBody = () => {
    if (!H.exit) return cancel();
    const atRoom = st.home === H && st.seat === control && st.mode === 'walk' &&
      here() && hypot(st.pos.x - px, st.pos.y - O.y - y, st.pos.z - pz) < .1;
    H.exit(true, !atRoom);
  };
  signal?.addEventListener('abort', leave, { once: true });
  globalThis.addEventListener?.('koop:body', changeBody);
  fade.style.opacity = 1; K.cue('door', .5); await wait(360);
  // 화면이 어두워지는 동안 이미 떠났으면 실내를 만들지 않는다.
  if (cur !== H || blocked()) return cancel();
  const ent = { x: st.pos.x, y: st.pos.y, z: st.pos.z, yaw: st.yaw, camYaw: st.camYaw, camPitch: st.camPitch, camDist: st.camDist };
  let plan; try { plan = await o.build(THREE, { low: K.low, hour: K.hour() }); } catch (e) { cancel(); throw e; }
  if (cur !== H || blocked()) { cancel(); disposePlan(plan); return null; }
  const scene = new THREE.Scene(), O = { x: ent.x - plan.start.x, y: ent.y, z: ent.z - plan.start.z }, root = plan.group;
  root.position.set(O.x, O.y, O.z); scene.add(root); scene.background = new THREE.Color(plan.back || '#11141a');
  const sky = plan.sky || ['#fff8ee', '#b9ae9f', 2.4], hemi = new THREE.HemisphereLight(sky[0], sky[1], sky[2]); hemi.layers.enableAll(); scene.add(hemi);
  for (const l of plan.lights || []) { l.layers.enableAll(); root.add(l); if (l.target) root.add(l.target); }
  root.updateMatrixWorld(true); root.traverse(m => { if (m.isMesh) m.layers.enable(LAYER); });
  const N = typeof g.npc === 'function' ? g.npc() : g.npc, cam = g.camera, mask = cam.layers.mask, R0 = R.render, person = () => g.getPerson();
  let x = plan.start.x, z = plan.start.z, y = plan.floor?.(x, z, 0) ?? 0, yaw = plan.start.yaw || 0, px = null, pz = null, pose = null;
  const hit = (a, b) => plan.hit?.(a, b, y) || false, block = plan.block || ((a, b, c) => plan.hit?.(a, c, b) || false);
  const v = new THREE.Vector3(), dir = new THREE.Vector3();

  // people: guests of npc.js, drawn with the same bodies as the street. list items are the q of shop-people.js: { x, y, z, yaw, mode, npc, seatHeight, an, duty } in ROOM metres
  const guests = [];
  H.people = list => {
    if (!N?.nearAv) return []; const pool = (N.pool?.(ent.x, ent.z) || N.citizens || []).filter(c => c?.uuid && c.uuid !== N.life?.n?.uuid), used = new Set();
    guests.length = 0;
    for (const p of list) {
      let c = p.npc; if (!c && pool.length) for (let i = 0; i < 40; i++) { const q = pool[Math.random() * pool.length | 0], a = +q.age || 35; if (!used.has(q.uuid) && a >= (p.age?.[0] ?? 8) && a <= (p.age?.[1] ?? 85)) { c = q; break; } } if (c) used.add(c.uuid);
      const q = { npc: c, id: c?.uuid || 'hall:' + K.site.id + ':' + guests.length, age: +c?.age || 35, sex: c?.sex || '여자', kid: (+c?.age || 35) < 13, target: { label: o.name }, spawnTag: o.name, activity: p.duty ? 'work_focus' : 'culture_visit', guestScene: scene, guestLayer: LAYER, guestLow: K.low, inside: p.coat ? undefined : true, p: Math.random(), mode: 'stand', ...p, room: p };
      const put = () => { q.x = O.x + p.x; q.y = O.y + (p.y || 0); q.z = O.z + p.z; q.yaw = p.yaw || 0; q.mode = p.mode || 'stand'; if (p.seatHeight != null) q.seatHeight = p.seatHeight; q.an = p.an; }; q.put = put; put(); guests.push(q);
    }
    N.guests = guests; N.guestOnly = true; return guests;
  };
  // The prompt may outlive the room, the seat or the visitor who saw it.
  const ownsRoom = () => cur === H && st.home === H && st.seat === control && !K.closed && here();
  H.current = () => ownsRoom() && st.mode === 'walk';
  const available = (q, d) => d < q.r && abs((q.y ?? y) - y) < 1.6
    && !friends().some(f => (f.sit || f.do) && hypot(f.x - q.x, f.z - q.z) < .45);
  H.offer = (out, q) => {
    const d = hypot(q.x - x, q.z - z);
    if (!available(q, d) || !H.current()) return;
    // A terminal can reuse q for a different seat or boarding gate on the next frame.
    const previous = pose, target = q.s, run = q.run;
    const option = { ...q, kind: 'home', s: q, d, label: K.tr(q.label) };
    if (run) option.run = c => {
      if (!H.current() || pose !== previous || q.s !== target) return false;
      if (q.x !== option.x || q.z !== option.z || q.y !== option.y) return false;
      if (!available(q, hypot(q.x - x, q.z - z)) || q.ok && !q.ok()) return false;
      return run(c);
    };
    out.push(option);
  };
  /** Holds the player at a room spot: at { x, z, y?, yaw }, seat height or undefined, doing: movement name. Ends with a movement key, then onEnd() */
  H.pose = (at, p = {}) => { if (!H.current()) return null; pose?.onEnd?.(); pose = { at, t: 0, ...p }; return pose; };
  H.stand = () => { const p = pose; pose = null; p?.onEnd?.(); };
  Object.defineProperties(H, { at: { get: () => ({ x, y, z }) }, plan: { value: plan }, scene: { value: scene }, origin: { value: O }, posed: { get: () => pose } });
  /** Moves the player to a room spot at once (lifts, tests) */
  H.move = (a, b, c, d) => { if (!H.current()) return; pose = null; x = a; z = b; y = c ?? plan.floor?.(a, b, y) ?? 0; if (d != null) { yaw = d; st.camYaw = d + PI; } px = null; place(); };
  const place = () => { st.pos.set(O.x + x, O.y + y, O.z + z); st.yaw = yaw; st.vy = 0; st.onGround = true; px = st.pos.x; pz = st.pos.z; };

  const control = dt => {
    if (cur !== H) { if (st.seat === control) st.seat = null; return false; }
    if (!ownsRoom()) { H.exit(true, true); return false; }
    if (st.mode !== 'walk') { H.exit(true); return false; }
    if (px != null && hypot(st.pos.x - px, st.pos.z - pz) > 12) { H.exit(true, true); return false; }
    dt = min(dt || 1 / 60, .25);
    const k = g.keys, a = K.stick(); let f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0), s = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    if (abs(a[0]) > .1 || abs(a[1]) > .1) { s = a[0]; f = -a[1]; }
    g.velVec.set(0, 0, 0);
    if (pose) {
      pose.t += dt; if ((f || s) && !pose.lock) H.stand();
      else { x = pose.at.x; z = pose.at.z; y = pose.at.y ?? plan.floor?.(x, z, y) ?? 0; yaw = pose.at.yaw ?? yaw; place(); return true; }
    }
    if (f || s) {
      const b = st.camYaw + PI - atan2(s, f), sp = (k.has('ShiftLeft') || k.has('ShiftRight') ? 3.6 : 2) * min(1, hypot(f, s)) * (N?.room?.ease(sin(b), cos(b)) ?? 1), vx = sin(b) * sp, vz = cos(b) * sp, n = max(1, ceil(sp * dt / .08)), x0 = x, z0 = z;
      for (let i = 0; i < n; i++) {
        const u = x + vx * dt / n, w = z + vz * dt / n; if (!hit(u, z)) x = u; if (!hit(x, w)) z = w;
        if (plan.floor) { const t = plan.floor(x, z, y); y += max(-.08, min(.08, t - y)); }
      }
      if (dt > 0) g.velVec.set((x - x0) / dt, 0, (z - z0) / dt); yaw += atan2(sin(b - yaw), cos(b - yaw)) * min(1, dt * 12);
    }
    const push = plan.push?.(x, z, y, dt); if (push) { if (!hit(x + push[0], z)) x += push[0]; if (!hit(x, z + push[1])) z += push[1]; } // escalators
    if (plan.floor) { const t = plan.floor(x, z, y); y = abs(t - y) < .02 ? t : y + (t - y) * min(1, dt * 14); }
    place(); return true;
  };
  control.netPose = () => (pose ? { sit: pose.seat, do: pose.doing } : null); // for friends: online/place.js
  control.walks = () => !pose; // on their own feet: npc/room-reacts.js
  control.indoor = () => cur === H ? { kind: 'hall', where: o.guards ? { type: 'store' } : null, o: O, y, hit: (a, b, c) => plan.hit?.(a, b, c) || false, level: (a, b, c) => plan.floor?.(a, b, c) ?? 0, exits: plan.exits || [plan.start], call: ent, scene, layer: LAYER, out: () => H.exit() } : null; // who comes in: npc/room-help.js
  Object.defineProperties(control, { doing: { get: () => pose?.doing ? { do: pose.doing, arg: pose.arg } : null }, focusY: { get: () => pose?.seat ? 1.15 : undefined } });

  let lastT = 0;
  const render = function (sc, camera) {
    // 지역이 닫혔다면 공유 텍스처를 다시 올리기 전에 원래 장면으로 돌아간다.
    if (cur === H && !H.current()) H.exit(true, !ownsRoom());
    if (sc !== g.scene || cur !== H) return R0.call(R, sc, camera);
    const now = performance.now(), dt = min(.1, (now - (lastT || now)) / 1e3); lastT = now;
    plan.tick?.(dt, H.at); for (const q of guests) if (!q.held) q.put();
    const b = person();
    if (b) { b.position.copy(st.pos); b.rotation.set(0, st.yaw, 0); if (pose?.seat) g.avatar?.sit?.(pose.seat); }
    // the camera comes in when a wall is behind it
    const at = v.set(st.pos.x, st.pos.y + (pose?.seat ? 1.15 : 1.55), st.pos.z), cp = cos(st.camPitch); dir.set(sin(st.camYaw) * cp, sin(st.camPitch), cos(st.camYaw) * cp);
    const far = min(st.camDist, plan.camMax || 4.5); let d = far;
    for (let i = .3; i <= far; i += .1) { const cx = at.x + dir.x * i - O.x, cy = at.y + dir.y * i - O.y, cz = at.z + dir.z * i - O.z; if (cy < (plan.floor?.(cx, cz, y) ?? 0) + .12 || block(cx, cy, cz)) { d = max(.35, i - .2); break; } }
    const own = !!g.cj?.fp && !H.shot;
    if (H.shot) { const [c, t, f] = H.shot; camera.position.set(O.x + c[0], O.y + c[1], O.z + c[2]); camera.up.set(0, 1, 0); camera.lookAt(O.x + t[0], O.y + t[1], O.z + t[2]); if (f && camera.fov !== f) { camera.fov = f; camera.updateProjectionMatrix(); } }
    else { camera.position.set(at.x + dir.x * (own ? 0 : d), at.y + dir.y * (own ? 0 : d), at.z + dir.z * (own ? 0 : d)); camera.lookAt(own ? at.sub(dir) : at); }
    camera.updateMatrixWorld(); const par = b?.parent, vis = b?.visible; if (b) { b.visible = !own && !(H.shot && H.hidePlayer) && d > .45; scene.add(b); }
    const ex = R.toneMappingExposure; R.toneMappingExposure = plan.exposure || .56; // the light of a hall does not follow the clouds outside
    try { R0.call(R, scene, camera); } finally { R.toneMappingExposure = ex; if (b && par) { par.add(b); b.visible = vis; } }
  };
  render.__ci = 1; render.__hall = 1;

  H.near = out => {
    if (!H.current()) return;
    if (pose) {
      const prior = pose;
      if (!pose.lock) out.push({ kind: 'home', d: 0, r: 1, icon: '⏹️', label: K.tr(pose.stop || '그만하기'),
        run() { if (H.current() && pose === prior) H.stand(); } });
      return;
    }
    plan.near?.(H.at, out);
    for (const e of plan.exits || [plan.start]) H.offer(out, Object.assign(e, { r: e.r || 1.6, icon: e.icon || '🚪', label: e.label || '밖으로 나가기', run: e.run || (() => H.exit()) }));
  };
  // Behind the closed curtain, before the room takes over the picture. A visit called off meanwhile leaves the street as it was
  const built = await roomShaders(R, scene, cam, { guests: [person()], layer: LAYER, quit: () => cur !== H || blocked(), name: o.name }).catch(e => (console.warn('[hall] shaders', e), true));
  if (!built || cur !== H || blocked()) { cancel(); disposePlan(plan); return null; }
  let company = null;
  H.exit = (quick, keep) => {
    if (cur !== H) return;
    company?.();
    unlisten();
    // Close the room before a seat's stand-up callback can move the player.
    const p = pose; pose = null; cur = null; H.active = false; H.closed = true; p?.onEnd?.();
    if (N && N.guests === guests) { N.guests = []; N.guestOnly = false; }
    if (R.render?.__hall) R.render = R0;
    if (cam.layers.mask === (1 << LAYER)) cam.layers.mask = mask;
    const b = person(); b?.traverse(q => q.layers.disable(LAYER));
    if (st.home === H) st.home = null;
    if (st.seat === control) st.seat = null;
    D.body.classList.remove('hm-in', 'pl-in');
    if (!st.seat && !st.home?.active) {
      st.camDist = ent.camDist; st.camPitch = ent.camPitch;
      if (!keep && here()) { st.pos.set(ent.x, ent.y, ent.z); st.yaw = ent.yaw + PI; st.camYaw = ent.camYaw + PI; }
    }
    disposePlan(plan);
    if (!quick) K.cue('door', .5); fade.style.opacity = 1; setTimeout(() => { if (!cur) fade.style.opacity = 0; }, 120); o.onExit?.();
  };
  person()?.traverse(q => q.layers.enable(LAYER)); cam.layers.set(LAYER);
  R.render = render; st.home = H; st.seat = control; st.camYaw = yaw + PI; st.camPitch = .16; st.camDist = min(st.camDist, plan.camMax || 4.5); place();
  if (K.site) company = openPlace({ id: roomId('hall', K.site.id + o.name, K.x, K.z), scene, layer: LAYER, o: O, at: { x: K.x, z: K.z } });
  if (plan.people?.length) H.people(plan.people);
  D.body.classList.add('hm-in', 'pl-in');
  if (!ui) { ui = indoorUi({ cls: 'hm-in', id: 'pl-ui', active: () => !!cur, toast: t => g.toast?.(t), noOut: K.tr('안에서는 쓸 수 없어요') }); const c = D.createElement('style'); c.textContent = 'body.pl-in #pl-ui{display:flex}body.pl-in #hm-ui{display:none!important}'; D.head.append(c); }
  ui.draw(K.tr(o.name), [['x', K.tr('밖으로 나가기'), () => { if (H.current()) H.exit(); }], ...(o.buttons || []).map(b => ['', K.tr(b[0]), b[1]])]);
  fade.style.opacity = 0; o.onEnter?.(H); return cur === H ? H : null;
}
