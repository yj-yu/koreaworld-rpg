// 이야기 속에서 직접 하는 일 (encounters.js 의 tale() 이 그 일이 있을 때만 받는다). 해내면 true, 시간이 지나거나 못 하면 false.
//   feed 고양이 밥 주기, pet 천천히 다가가 친해지기, snap 고양이가 볼 때 찍기, ball 공 주고받기, tidy 떨어진 것 모아 버리기, ride 차로 데려다주기
// K: encounters.js 의 KIT. 고양이가 놀라는 빠르기는 journey/cat-core.js 와 같다.
import { COATS, SLOW, FAST } from '../journey/cat-core.js';
import { plainView } from '../lib/plain-view.js';
import { createCat, RUN } from './cat.js';
const { sin, cos, hypot, min, max, sqrt, abs, random } = Math;
const hash = s => { let h = 7; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

// ---- 고양이: 한 이야기 동안 늘 같은 무늬
function cat(K, e, A, near = 7, far = 11) {
  const g = K.G(), S = K.S(), p = K.spot(near, far, 0, A) || K.spot(3, 7, 0, A) || { x: A.x + 2, y: A.y, z: A.z }, c = createCat(g.THREE, g.scene, COATS[hash(e.u) % COATS.length], p, K.ground, () => plainView(g));
  c.look = K.P(); c.dot = 1; S.items.push(c); S.off1 = () => c.free(); let o = { ...K.P() }; c.pace = 0; c.fled = 0;
  c.tick = dt => { const v = K.away(o) / max(dt, .001); o = { ...K.P() }; c.pace += (min(v, 12) - c.pace) * min(1, dt * 5); c.look = K.P(); c.step(dt);
    const d = K.away(c); if (d > 5.5 && !c.el) K.speak(c, '🐈', 400); else if (d < 4 && c.el && !c.love) { c.el.remove(); c.el = null; } }; // 멀리서만 자리를 알려 준다
  // 놀라면 플레이어 반대쪽으로 달아나 거리를 둔다
  c.flee = d => { const q = K.P(); let b = null, bs = -9; for (let i = 0; i < 12; i++) { const s = K.spot(d, d + 4, 0, c); if (s) { const v = hypot(s.x - q.x, s.z - q.z); if (v > bs) { bs = v; b = s; } } } c.eat = 0; if (b) c.go(b.x, b.z, RUN); c.fled++; };
  c.scared = () => !c.to && K.away(c) < 6 && c.pace > FAST;
  return c;
}
const point = (c, d) => { const q = { x: c.x - d.x, z: c.z - d.z }, l = hypot(q.x, q.z) || 1; return { x: q.x / l, z: q.z / l }; };

async function feed(e, A, K, me) {
  const { T, L } = K, S = K.S(), c = cat(K, e, A); K.say(L(T.dFeed));
  const calm = dt => { c.tick(dt); K.follow(A, 3.2, 1.3); if (c.scared()) { c.flee(6); K.speak(A, L(T.dSlow), 4); } };
  S.each = calm; if (!await K.press(c, '🥣', T.dBowl, 200, 4.2, () => !c.v)) return false;
  // 그릇과 사료
  const { Mesh, CylinderGeometry, MeshStandardMaterial } = K.G().THREE, to = point(c, K.P()), at = { x: K.P().x + to.x * .6, z: K.P().z + to.z * .6 }, y = K.ground(at.x, at.z, K.P().y);
  const put = (r1, r2, h, up, color) => { const m = new Mesh(new CylinderGeometry(r1, r2, h, 20), new MeshStandardMaterial({ color, roughness: .6 })); m.position.set(at.x, y + up, at.z); m.name = 'street-encounter-item'; K.G().scene.add(m); S.things.push(m); return m; };
  K.G().hands?.react?.('pick_up', { seconds: 1.4 }); await K.pause(.7); put(.085, .065, .035, .018, '#b9c3c9'); const food = put(.068, .062, .012, .036, '#7a5230'); K.cue('can', .15, at.x, at.z);
  K.say(L(T.dBack)); let ate = 0;
  S.each = dt => {
    c.tick(dt); K.follow(A, 1.6, 1.4); const d = hypot(K.P().x - at.x, K.P().z - at.z), t = point(c, at), g = { x: at.x + t.x * .27, z: at.z + t.z * .27 }, there = hypot(c.x - g.x, c.z - g.z) < .14;
    if (d < 2.2 && (c.eat || c.to && hypot(c.x - at.x, c.z - at.z) < 2.5) || c.scared()) { if (!c.to || c.eat || c.speed !== RUN) { c.flee(5); K.speak(A, L(T.dSlow), 4); } } else if (d > 3 && there) { c.look = at; c.eat = 1; if (c.pose === 'eat') { ate += dt; food.scale.y = max(.1, 1 - ate / 7); } }
    else if (d > 3 && !c.to) c.go(g.x, g.z, .55);
  };
  if (!await K.until(() => ate > 6, 200)) return false;
  S.each = dt => { c.look = at; c.tick(dt); }; return true;
}

async function pet(e, A, K) {
  const { T, L } = K, S = K.S(), c = cat(K, e, A); K.say(L(T.dNear)); let still = 0, came = 0, said = 0;
  S.each = dt => {
    c.tick(dt); K.follow(A, 4, 1.3); const d = K.away(c); if (c.scared()) { c.flee(7); came = still = said = 0; K.speak(A, L(T.dSlow), 4); return; }
    still = c.pace < .25 ? still + dt : 0; if (c.to || came) return;
    if (d < 3.4 && c.pace < SLOW) { if (!said) { said = 1; K.speak(A, L(T.dStill), 5); } if (still > 2) { const t = point(c, K.P()); if (d > .75) c.go(K.P().x + t.x * .62, K.P().z + t.z * .62, .45); else came = 1; } }
  };
  if (!await K.press(c, '🐈', T.dPet, 240, 1.3, () => !c.v)) return false;
  K.G().hands?.react?.('pick_up', { seconds: 2.4 }); c.love = 1; K.speak(c, '💗', 6); K.cue('ripple_chime', .25); S.each = dt => { c.tick(dt); K.follow(A, 1.8, 1.2); }; await K.pause(2.6);
  if (!c.fled) K.say(L(T.dFriend)); return true;
}

async function snap(e, A, K) {
  const { T, L } = K, S = K.S(), c = cat(K, e, A, 5, 8); K.say(L(T.dSnap)); let t = 0, looks = 1;
  S.each = dt => {
    c.tick(dt); K.follow(A, 3, 1.3); if (c.scared()) { c.flee(5); K.speak(A, L(T.dSlow), 4); }
    if ((t -= dt) < 0) { looks ^= 1; t = looks ? 2.4 : 1.6 + random() * 1.8; } if (!looks) c.look = { x: c.x * 2 - K.P().x + 3, z: c.z * 2 - K.P().z }; const a = Math.atan2(K.P().x - c.x, K.P().z - c.z) - c.yaw; S.see = !c.to && cos(a) > .85; // 정말 이쪽을 보고 있는가
  };
  return shoot(K, c, { up: .2, eye: 1.3, r: 5, near: .8, label: T.dShot, hint: T.dLook, away: T.dAway, out: T.dOut, got: T.dGot });
}
/** 사진 틀을 띄우고 찍는다. S.see 가 참일 때 틀 안에 있으면 잘 나온 것. o: { up 맞출 높이, eye 눈과의 높이 차, r, near, size 화면에서 차지할 높이, 글들 } */
export async function shoot(K, c, o) {
  const { L } = K, S = K.S(), g = K.G(), cam = g.camera, v = new cam.position.constructor(), end = S.off1; let ok = 0;
  for (let n = 0; n < 8 && !ok; n++) {
    if (!await K.press(c, '📷', o.label, n ? 60 : 200, o.r, () => K.away(c) > o.near)) return false;
    if (!n) { // 눈높이로 바꾸고 사진 틀을 띄운다
      const cj = g.cj; if (cj?.setFp && !cj.fp) { cj.setFp(true, true); S.off1 = () => { end?.(); if (cj.fp) cj.setFp(false, true); }; }
      g.st.camYaw = Math.atan2(K.P().x - c.x, K.P().z - c.z); g.st.camPitch = min(.9, Math.atan2(o.eye ?? .1, K.away(c))); const f = S.frame = document.createElement('div'); f.className = 'sx-vf'; document.body.append(f); K.say(L(o.hint)); continue;
    }
    K.cue('shutter', .6); const f = document.createElement('div'); f.className = 'sx-fl'; document.body.append(f); setTimeout(() => f.remove(), 300);
    v.set(c.x, c.y + o.up, c.z).project(cam); const inside = v.z < 1 && abs(v.x) < K.FW() * .8 && abs(v.y) < K.FH * .85, see = S.see;
    if (inside) await K.print(); ok = inside && see ? 1 : 0; K.speak(c.npc || !S.people[0] ? c : S.people[0], L(ok ? o.got : inside ? o.away : o.out), 4);
  }
  S.frame?.remove(); if (g.cj?.fp && S.off1 !== end) g.cj.setFp(false, true); S.off1 = end; if (ok) dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'flash' } })); return true;
}

// ---- 공 주고받기: 공은 interact/loose.js 의 진짜 공이다. 걸어서 차거나 E로 찬다
export const pass = (d, roll = .55) => min(9, sqrt(2 * roll * max(0, d - .4)) + .7); // 굴러서 d 미터쯤 가는 빠르기
async function ball(e, A, K, me) {
  const { T, L } = K, S = K.S(), lo = K.G().loose; if (!lo?.add) return true;
  // 차도에서 떨어진 빈터로 먼저 옮긴다 (둘레에 차도와 벽이 가장 적은 곳)
  let H = null, bs = -99; for (let i = 0; i < 16; i++) {
    const p = K.spot(2, 26, 0, A); if (!p) continue; let v = -hypot(p.x - A.x, p.z - A.z) * .06;
    for (const r of [2.5, 5, 8]) for (let a = 0; a < 6.2; a += .785) { const q = { x: p.x + sin(a) * r, z: p.z + cos(a) * r }; if (K.road(q) === 1) v -= 8 / r; else if (!K.clear(q.x, q.z, .3)) v -= 1.5 / r; }
    if (v > bs) { bs = v; H = p; }
  }
  if (!H) return true;
  if (K.away(H, A) > 5) { K.say(L(T.dField)); K.dest(H.x, H.z, T.dFieldD); let t = 0; S.each = dt => { if ((t -= dt) < 0) { t = 3; if (K.away(H, A) > 1) K.go(A, H.x, H.z, 1.6); } }; if (!await K.until(() => K.away(H) < 5 && K.away(H, A) < 3, 120)) return false; K.undest(); }
  const N = 4, b = lo.add('football', H.x, H.y + .02, H.z, { moved: true, key: 'story-ball' }); let n = 0, mine = true, wait = 1.2, re = 0, lost = 0, by = 0;
  S.off1 = () => lo.remove?.(b); b.dot = 1; K.speak(b, '⚽', 600); S.items.push(b); K.say(K.fill(T.dBall, { m: N }));
  const back = () => { b.x = H.x; b.z = H.z; b.y = H.y + .12; lost = 0; b.vx = b.vy = b.vz = 0; b.awake = true; b.still = 0; mine = true; wait = 1; };
  S.each = dt => {
    wait -= dt; const d = K.away(b, A), v = hypot(b.vx, b.vz), q = K.P(), me = K.away(b);
    if (b.by > by + .01 && me < 1.6) mine = true; by = b.by || 0; // 플레이어 발에 맞았다 (loose.js 가 by 를 다시 센다)
    lost = K.road(b) === 1 || me > 28 && d > 28 ? lost + dt : 0; if (lost > .8) { back(); K.speak(A, L(T.dRoad), 4); return; }
    A.face = d < 12 ? b : 1; if (d < .85 && wait < 0) {
      K.stop(A); A.face = 1; const l = hypot(q.x - A.x, q.z - A.z) || 1; if (l > 14) { K.follow(A, 8, 1.6); return; }
      const s = pass(l), a = (random() - .5) * .16, x = (q.x - A.x) / l, z = (q.z - A.z) / l; K.act(A, 'kick'); b.vx = (x * cos(a) - z * sin(a)) * s; b.vz = (z * cos(a) + x * sin(a)) * s; b.vy = .6; b.y += .02; b.by = by = .35; b.awake = true; b.still = 0; b.down = false; b.moved = true; K.cue('ball', .4, b.x, b.z);
      wait = .9; if (mine && n++) K.speak(A, n > N ? L(T.dLast) : `${n - 1}!`, 2); mine = false;
      if (l < 3.4 && n <= N) { const p = K.spot(2, 4.5, 0, A); if (p && hypot(p.x - q.x, p.z - q.z) > l + 1) K.go(A, p.x, p.z, 1.8); } return; // 너무 가까우면 물러난다
    }
    // 내 쪽으로 온 공이나 멀리 간 공은 가서 잡는다
    if ((re -= dt) < 0 && wait < 0 && (mine || v < .5 && d < 3 && me > 4)) { re = .5; const lead = min(1.2, d * .18); K.go(A, b.x + b.vx * lead, b.z + b.vz * lead, d > 5 ? 3.2 : 2); }
  };
  return K.until(() => n > N, 300);
}

// ---- 떨어진 것 모아 버리기: 주워서 상자에 넣거나 던져 넣는다
async function tidy(e, A, K) {
  const { T, L } = K, S = K.S(), lo = K.G().loose; if (!lo?.add) return true;
  const q = K.spot(1.2, 2.4, 0, A) || A, W = '#4d7a5a', bin = new (K.G().THREE.InstancedMesh)(new (K.G().THREE.BoxGeometry)(1, 1, 1), new (K.G().THREE.MeshStandardMaterial)({ color: W, roughness: .7 }), 5), one = new (K.G().THREE.Object3D)(), B = { x: q.x, y: q.y, z: q.z, height: .55 };
  // 위가 열린 수거함: 바닥과 옆면 넷을 한 번에 그린다
  [[0, 0, .46, .03, .46], [0, .22, .46, .5, .03], [0, -.22, .46, .5, .03], [.22, 0, .03, .5, .46], [-.22, 0, .03, .5, .46]].forEach(([x, z, w, h, d], i) => { one.position.set(x, h / 2 + .01, z); one.scale.set(w, h, d); one.updateMatrix(); bin.setMatrixAt(i, one.matrix); });
  bin.name = 'street-encounter-item'; bin.position.set(q.x, q.y, q.z); K.G().scene.add(bin); S.things.push(bin);
  const mine = []; for (const kind of ['can', 'bottle', 'cup']) { const p = K.spot(3, 9, 0, A) || K.spot(2, 5, 0, A); if (!p) continue; const o = lo.add(kind, p.x, p.y + .02, p.z, { moved: true, key: 'story-' + kind }); o.dot = 1; K.speak(o, '🥤', 600); S.items.push(o); mine.push(o); }
  const all = mine.length; let n = 0; S.off1 = () => { for (const o of mine) lo.remove?.(o); }; B.dot = 1; K.speak(B, '♻️', 600); S.items.push(B); K.say(K.fill(T.dTidy, { m: all }));
  const into = (o, thrown) => { mine.splice(mine.indexOf(o), 1); lo.remove(o); o.el?.remove(); o.el = null; S.items = S.items.filter(i => i !== o); K.cue('can', .5, B.x, B.z); n++; K.speak(A, thrown ? L(T.dNice) : `${n}/${all}`, 2.5); };
  const p = { A: B, icon: '♻️', label: T.dIn, r: 1.7, ok: () => mine.includes(lo.held), run: () => { const o = lo.held; if (o) { K.G().hands?.react?.('give', { seconds: .9 }); lo.drop(); into(o); } } };
  // 문이나 엘리베이터보다 발밑의 캔이 먼저 잡힌다
  const take = { icon: '🫳', label: T.dTake, r: 1.15, ok: () => !lo.held && !lo.busy, run: () => { void lo.pick(take.A); } };
  S.each = () => { A.face = 1; const near = lo.held ? null : mine.find(o => K.away(o) < 1.15); if (near) take.A = near; S.prompt = near ? take : p; for (const o of [...mine]) if (o === lo.held) { if (o.el) { o.el.remove(); o.el = null; } } else if (abs(o.x - B.x) < .3 && abs(o.z - B.z) < .3 && o.y < B.y + .5) into(o, 1); };
  const done = await K.until(() => n >= all, 300); if (K.S() === S) S.prompt = null; return done;
}

// ---- 차로 데려다주기: 옆에 세우면 타고, 목적지 가까이에 세우면 내린다. 차가 없으면 같이 걸어가도 된다
async function ride(e, A, K, me) {
  const { T, L } = K, S = K.S(), st = K.G().st, h = K.spot(220, 380) || K.spot(120, 220) || K.spot(50, 120); if (!h) return true;
  S.ride = 1; S.reach = 500; K.say(K.fill(T.dRide, me)); K.dest(h.x, h.z, T.dRideD); let stop = 0, v0 = 0, bumps = 0, quiet = 0, sat = 0;
  const speed = () => st.mode === 'drive' ? abs(st.car.speed) : 0;
  const out = () => { const y = st.car.yaw, x = K.P().x + cos(y) * 1.6, z = K.P().z - sin(y) * 1.6; A.in = 0; A.o.visible = true; A.x = x; A.z = z; A.y = K.ground(x, z, K.P().y); A.v = 0; K.cue('door_close', .4, x, z); };
  S.each = dt => {
    const v = speed(), drive = st.mode === 'drive'; quiet -= dt; stop = drive && v < .6 ? stop + dt : 0;
    if (A.in) {
      A.x = K.P().x; A.y = K.P().y; A.z = K.P().z; if (!drive) { out(); return; }
      if (v0 - v > 3.2 && quiet < 0) { bumps++; quiet = 5; K.speak(A, L(T.dBump), 3); } else if (v > 27 && quiet < 0) { quiet = 12; K.speak(A, L(T.dFast), 3); }
    } else if (stop > .8 && K.away(A) < 8) { K.stop(A); A.in = sat = 1; A.o.visible = false; K.cue('door_close', .4, A.x, A.z); K.speak(A, L(T.dSeat), 4); quiet = 3; }
    else if (!drive) K.follow(A, 1.8, 1.5); else { K.stop(A); A.face = 1; }
    v0 = v;
  };
  const ok = await K.until(() => A.in ? K.away(h) < 22 && stop > .7 : K.away(h) < 6 && K.away(A) < 9, 600); if (K.S() !== S) return false;
  if (A.in) out(); S.each = null; if (ok && sat && !bumps) K.say(L(T.dSmooth)); return ok;
}
export default { feed, pet, snap, ball, tidy, ride };
