// 잠깐 머무는 실내의 껍데기 (번들 밖 모듈): 유치장(custody-room.js)과 응급실(er-room.js)이 함께 쓴다.
// 방의 모양은 부르는 쪽이 만들고, 여기서는 걷기, 벽, 카메라, 그리기, 방 안의 사람들, 미니맵, 나가기를 맡는다.
// 바깥 장면 대신 자기 조명을 가진 장면 하나를 그린다(가게 안 city-interact.js와 같은 방식). 바깥은 그리지 않는 동안에도 계속 돈다.
//
// The shell of a room the player stays in for a while.
//   const S = await openStay({ kind, name, room, start, onGone });      // null when the player is not on foot
//     room    { group, W, D, H, solid: [[x0, z0, x1, z1], ...], door: [x, z], counter?: [x, z], dispose?() }. Metres, the origin in the
//             middle of the floor, the outer walls at W / 2 and D / 2. solid may change while the room is open (a cell door)
//     start   { x, z, yaw } in the room.   kind: 'custody' | 'er' (picture on the loading screen), name: its heading
//     at      { x, z } where the building stands in the world (default: where the player is now)
//     site    { x, z } of the building on the map, the same for everybody: friends in the same building meet (default: at)
//     lights  [{ x, y, z, color, power, reach }] a few point lights. hemi, sun: strength of the light from above
//     ready(S)   async, before the loading screen fades: add people and set S.pose here
//     signal    cancels the visit while entering or staying
//     room      openStay takes ownership, even on refusal or cancellation
//   S.onClose() release local resources on any exit, including S.close()
//     covered()  the loading screen hides the street: let go of whatever still held the player outside
//     onGone(why)   the room is over without S.close(): 'left' (the player flew off, teleported or drove)
//   S.crew.add({ id, dress, x, z, yaw })   people of the room, as in traffic-ext/emergency-crew.js, but every x, z is world:
//   S.at(x, z) -> [x, z] world.   S.y: the floor
//   S.pose = (dt) => ({ x, y, z, yaw, doing })   the player lies or sits there (room metres, y above the floor); null: free to walk
//   S.walk(x, z, { speed, yaw }) -> true once there: the player is led there (call it every frame); any key does nothing meanwhile
//   S.lx, S.lz    where the player is in the room.   S.near(x, z, r)
//   S.offer({ title, line, button, run, alt } | null)   the card at the bottom with its button (E). alt { button, run }: a second one (Q). Show it every frame or once
//   S.tick = dt => {}   called every frame before the people move
//   S.close({ x, z, yaw, cam })   out of the room, standing there in the street. Without a place: where they came in
import { createCrew } from '../traffic-ext/emergency-crew.js';
import { card, lock } from './carried.js';
import { roomShaders } from '../lib/room-shaders.js';
import { loadRoom } from '../ui/room-transition.js';
import '../ui/indoor-map.js';
import { open as openPlace, roomId } from '../online/place.js';

const { sin, cos, atan2, hypot, min, max, abs, PI } = Math;
const G = () => globalThis.__game;
const wrap = a => atan2(sin(a), cos(a));
export const inside = (solid, x, z, r) => solid.some(([a, b, c, d]) => x > a - r && x < c + r && z > b - r && z < d + r);
/** 벽과 가구에서 가장 가까운 쪽으로 밀어낸다. p: 방 좌표 { x, z } */
export function pushOut(room, p, r) {
  let hit = false; const w = room.W / 2 - r, d = room.D / 2 - r;
  for (const [a, b, c, e] of room.solid) {
    const L = p.x - (a - r), R = c + r - p.x, N = p.z - (b - r), S = e + r - p.z, m = min(L, R, N, S);
    if (m <= 0) continue; hit = true;
    if (m === L) p.x = a - r; else if (m === R) p.x = c + r; else if (m === N) p.z = b - r; else p.z = e + r;
  }
  if (abs(p.x) > w) { p.x = max(-w, min(w, p.x)); hit = true; } if (abs(p.z) > d) { p.z = max(-d, min(d, p.z)); hit = true; }
  return hit;
}

let open = null;
export const staying = () => open;

export async function openStay(o) {
  const g = G(), st = g?.st;
  let S = null;
  try {
    if (!st || st.mode !== 'walk' || open || st.metro || o.signal?.aborted) return null;
    await loadRoom(o.kind || 'custody', o.name, async (live = () => true) => {
      o.covered?.();
      const { seat, stay, tpFrom } = st;
      // A cancelled dialog can finish before its shader work. Never take the camera back from a new trip.
      const quit = () => o.signal?.aborted || !live() || G()?.st !== st || st.mode !== 'walk' || st.metro ||
        st.tpFrom !== tpFrom || st.seat !== seat || st.stay !== stay || open;
      if (quit()) return;
      S = await enter(g, st, o, quit);
      if (S && !S.over) await o.ready?.(S);
    }, o.signal);
    return S;
  } catch (e) {
    if (S && !S.over) S.close();
    throw e;
  } finally {
    // A refused visit never transferred ownership to an active stay.
    // Once admitted, leave() is the only owner, including a late cancel.
    if (!S) { o.room.group.removeFromParent(); o.room.dispose?.(); }
  }
}

export const stayId = (kind, name, site) => roomId(kind, name, site.x, site.z);
async function enter(g, st, { kind = 'custody', signal, room, start, lights = [], at = null, site = at, hemi = 2.6, sun = .9, onGone, name = '' }, quit) {
  const { THREE, camera, renderer: R } = g, P = st.pos, from = { x: P.x, y: P.y, z: P.z }, D = globalThis.document, person = () => g.getPerson();
  const center = at || from;
  // 방은 지금 선 자리에 놓는다. 바닥은 그 둘레의 가장 높은 땅
  let y = -Infinity; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) y = max(y, g.heightAt(center.x + a * room.W / 2, center.z + b * room.D / 2)); if (!Number.isFinite(y)) y = P.y;
  const ox = center.x - start.x, oz = center.z - start.z, scene = new THREE.Scene();
  const up = new THREE.HemisphereLight('#f7f9ff', '#bdb6aa', hemi), key = new THREE.DirectionalLight('#ffffff', sun);
  key.position.set(ox + 2, y + 7, oz + 3); key.target.position.set(ox, y, oz); scene.add(up, key, key.target);
  for (const l of lights) { const p = new THREE.PointLight(l.color || '#fff4e2', l.power ?? 6, l.reach ?? 8, 2); p.position.set(ox + l.x, y + l.y, oz + l.z); scene.add(p); }
  room.group.position.set(ox, y, oz); scene.add(room.group); room.group.updateMatrixWorld(true);
  const stage = g.avatar?.realistic
    ? await import('../people/stage.js').then(m => g.avatar?.realistic ? m.getStage() : null).catch(() => null)
    : null;
  // The street is still drawn behind the loading screen. The room takes over once its shaders are built
  if (!quit()) await roomShaders(R, scene, camera, { guests: [person()], quit }).catch(e => console.warn('[stay] shaders', e));
  if (quit()) return null;

  let lx = start.x, lz = start.z, over = false, company = null, lead = null, led = false, asks = false, last = null, doing = null;
  const probe = { x: 0, z: 0 };
  // 방 안 사람들의 벽: 같은 상자들
  const coll = { push(p, r) { probe.x = p.x - ox; probe.z = p.z - oz; const hit = pushOut(room, probe, r); if (hit) { p.x = probe.x + ox; p.z = probe.z + oz; } return hit; } };
  const crew = createCrew({ THREE, scene, coll, surf: () => y, agents: [] });
  const old = { render: R.render, dist: st.camDist, yaw: st.camYaw, pitch: st.camPitch };
  const trip = st.tpFrom;
  const owns = () => !signal?.aborted && g.st === st && st.mode === 'walk' && st.stay === S && st.seat === seat && st.tpFrom === trip;
  const render = R.render = function (sc, cam) {
    if (over || sc !== g.scene) return old.render.call(R, sc, cam);
    const p = person(), par = p?.parent; if (p) scene.add(p);
    try {
      if (stage && stage.levels.group.parent !== scene) stage.room(scene);
      old.render.call(R, scene, cam);
    } finally {
      if (p) { if (par) par.add(p); else p.removeFromParent(); }
    }
  };
  if (stage) stage.guest = scene;
  D?.body?.classList.add('ci-inside', 'stay-inside'); lock('stay');
  if (D && !D.getElementById('stay-css')) { const s = D.createElement('style'); s.id = 'stay-css'; s.textContent = 'body.stay-inside #ci-ui{display:none!important}'; D.head.append(s); }

  function seat(dt) {
    if (over) return false;
    if (!owns() || last && hypot(P.x - last[0], P.z - last[1]) > 3) { gone('left'); return false; }
    try { S.tick?.(dt); } catch (e) { console.warn('[stay]', e); }
    if (over) return false;
    crew.frame(dt);
    const pose = S.pose?.(dt); g.velVec.set(0, 0, 0); doing = pose?.doing || null; let h = 0;
    if (pose) { lx = pose.x; lz = pose.z; h = pose.y || 0; st.yaw = pose.yaw; }
    else {
      const K = g.keys, on = (...k) => +k.some(c => K.has(c)); let f = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), s = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), a = st.camYaw + PI - atan2(s, f), v = f || s ? on('ShiftLeft', 'ShiftRight') ? 3.4 : 1.7 : 0; v *= g.npc?.room?.ease(sin(a), cos(a)) ?? 1; // held by somebody: npc/room-help.js
      if (lead) { const dx = lead.x - lx, dz = lead.z - lz, d = hypot(dx, dz); v = d > .06 ? min(lead.speed, d / max(dt, 1e-3)) : 0; if (v) a = atan2(dx, dz); else if (lead.yaw != null) st.yaw += wrap(lead.yaw - st.yaw) * min(1, dt * 8); }
      if (v) {
        probe.x = lx + sin(a) * v * dt; probe.z = lz + cos(a) * v * dt; if (!lead) pushOut(room, probe, .28);
        g.velVec.set((probe.x - lx) / max(dt, 1e-3), 0, (probe.z - lz) / max(dt, 1e-3)); lx = probe.x; lz = probe.z;
        st.yaw += wrap(a - st.yaw) * min(1, dt * 12); st.walkPhase += dt * v * 1.7;
      }
      led = !!lead; lead = null;
    }
    P.set(ox + lx, y + h, oz + lz); last = [P.x, P.z]; st.vy = 0; st.onGround = true;
    const p = person(); p.position.copy(P); p.rotation.set(0, st.yaw, 0, 'YXZ'); p.visible = true;
    clampCamera(); return true;
  }
  Object.defineProperty(seat, 'doing', { get: () => doing });
  seat.netPose = () => doing && { ...doing, y, lie: doing.lie ? P.y - y : null }; // for friends: online/place.js
  // 카메라가 벽과 천장 밖으로 나가지 않는 거리
  function clampCamera() {
    const c = cos(st.camPitch), dx = sin(st.camYaw) * c, dz = cos(st.camYaw) * c, dy = sin(st.camPitch), W = room.W / 2 - .15, Z = room.D / 2 - .15, eye = (seat.focusY ?? 1.6) + (P.y - y); let m = S.dist ?? 3.2;
    if (dx) m = min(m, ((dx > 0 ? W : -W) - lx) / dx); if (dz) m = min(m, ((dz > 0 ? Z : -Z) - lz) / dz); if (dy > 0) m = min(m, (room.H - .15 - eye) / dy); else if (dy < 0) m = min(m, (eye - .3) / -dy);
    st.camDist = max(.6, m);
  }
  function leave(out) {
    if (over) return; over = true; open = null; S.onClose?.(); company?.(); card.hide(); lock('stay', false); crew.dispose();
    if (R.render === render) R.render = old.render;
    if (stage?.guest === scene) { stage.guest = null; stage.room(g.scene); }
    const restore = owns();
    D?.body?.classList.remove('ci-inside', 'stay-inside'); if (st.seat === seat) st.seat = null; if (st.stay === S) st.stay = null;
    if (restore) Object.assign(st, { camDist: old.dist, camPitch: old.pitch });
    if (restore && out) { P.set(out.x, g.surfaceAt?.(out.x, out.z, out.y ?? g.heightAt(out.x, out.z) + .5) ?? g.heightAt(out.x, out.z), out.z); g.streamer?.collider?.push?.(P, .35, P.y + .5); if (out.yaw != null) { st.yaw = out.yaw; st.camYaw = out.cam ?? out.yaw + PI; } }
    if (restore) { st.vy = 0; const p = person(); if (p) { p.position.copy(P); p.rotation.set(0, st.yaw, 0); } }
    room.group.removeFromParent(); room.dispose?.(); D?.getElementById('mini')?.setAttribute('aria-label', globalThis.__i18n?.tr?.('전국 지도') ?? '전국 지도');
  }
  const gone = why => { if (!over) { leave(); onGone?.(why); } };
  let shown = '';
  // Either button may be pressed after the stay ended but before the next frame.
  const guard = run => run && (() => { if (S.check()) return run(); });
  const S = {
    y, room, scene, crew, name, from, tick: null, pose: null, dist: 3.2, get over() { return over; }, get lx() { return lx; }, get lz() { return lz; }, seat,
    group: { position: { x: ox, y, z: oz } }, W: room.W, D: room.D, solid: room.solid, door: room.door, counter: room.counter,   // 미니맵(ui/indoor-map.js)이 읽는다
    at: (x, z) => [ox + x, oz + z], near: (x, z, r = 1.1) => hypot(lx - x, lz - z) < r,
    /** 제 발로 자유롭게 서 있다: 이때는 방 안 사람과 부딪히고 싸울 수 있다(npc/room-reacts.js). Q를 카드의 둘째 버튼이 쓰면 주먹은 쉰다 */
    get free() { return !S.pose && !led && !asks; }, get led() { return led; },
    /** 두 사람 사이에 창살이 있나: room.bars() 상자들 */
    barred(a, b) { const L = room.bars?.(); if (L) for (let k = 0; k <= 1; k += .04) if (inside(L, a.x + (b.x - a.x) * k - ox, a.z + (b.z - a.z) * k - oz, .02)) return true; return false; },
    walk(x, z, { speed = 1.3, yaw = null } = {}) { lead = { x, z, speed, yaw }; return hypot(lx - x, lz - z) < .1 && (yaw == null || abs(wrap(yaw - st.yaw)) < .15); },
    offer(q) {
      asks = !!q?.alt;
      const k = q ? q.title + '|' + (q.button || '') : '';
      if (q && k === shown) return card.text(q.title, q.line || '');
      shown = k;
      if (!q) return card.hide();
      card.show({ title: q.title, line: q.line, button: q.button, onPress: guard(q.run),
        alt: q.alt && { ...q.alt, run: guard(q.alt.run) } });
    },
    focus(h) { seat.focusY = h; },
    /** 매 프레임: 다른 것이 몸을 가져갔으면(비행, 순간이동, 차) 방을 닫는다 */
    check() { if (!over && !owns()) gone('left'); return !over; },
    close: out => leave(out || from),
  };
  P.set(ox + lx, y, oz + lz); last = null; st.seat = seat; st.stay = S; st.yaw = start.yaw ?? PI; st.camYaw = st.yaw + PI; st.camPitch = .22; open = S;
  if (site) company = openPlace({ id: stayId(kind, name, site), scene, o: { x: ox, y, z: oz }, at: { x: site.x, z: site.z } });
  D?.getElementById('mini')?.setAttribute('aria-label', globalThis.__i18n?.tr?.('위치와 이동 정보') ?? '위치와 이동 정보');
  return S;
}
