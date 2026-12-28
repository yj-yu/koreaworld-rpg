// 드론 체험 (번들 밖 모듈): 조종기로 드론을 띄워 문 셋을 지나 돌아오고, 이어서 감지기를 단 드론을 레이저 총으로 맞힌다. 실제 총알도, 떨어뜨리는 것도 없다.
// 감지기를 단 드론과 레이저 총, 왼손은 높이 오른손은 방향이라는 조종 연습은 공개 기사를 따랐다. 코스, 거리, 시간, 점수는 추정(drone-core.js).
//   openDrone({ site, name, exit, onDone }) -> boolean   site { x, z, yaw }: 서는 자리와 보는 쪽. 앞으로 30 m, 양옆 13 m쯤 트인 곳이어야 한다
//     onDone({ id: 'drone', pass, score, detail })는 두 단계를 다 마칠 때마다 한 번. 도중에 그만두면 부르지 않는다
import { kit } from '../../life/er-build.js';
import { sayAt } from '../../npc/speech-bubble.js';
import { shapes, puppet } from '../rig.js';
import { putOn, takeOff } from './uniform.js';
import { createAim, cue, fill } from './aim.js';
import { PAD, GATES, HOLE, FLY, TARGETS, turns, createFlight, fly, flightScore, createWatch, judge } from './drone-core.js';
import { sway, breathe } from './shoot-core.js';
import './miles-gear.js';

const { sin, cos, PI, min, max, hypot, ceil, round } = Math, G = () => globalThis.__game, SHOW = 4;
const STICKS = `#aim .stick{display:none}body.mb-touch #aim .stick{display:block;position:absolute;bottom:calc(74px + var(--mb-b,0px));width:132px;height:132px;border-radius:50%;background:rgb(16 27 45/55%);box-shadow:inset 0 0 0 1.5px rgb(255 255 255/38%);touch-action:none}#aim .stick[hidden]{display:none!important}
#aim .stick i{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px;border-radius:50%;background:rgb(255 255 255/70%)}#aim .stick.a{left:calc(20px + var(--mb-l,0px))}#aim .stick.b{right:calc(20px + var(--mb-r,0px))}`;
let busy = false;

/** What stands on the ground: the pad, three frames to fly through, a ring of light round the next one, and the drones in one draw */
export function buildCourse(THREE, at, yaw) {
  const group = new THREE.Group(), own = [], b = kit(THREE), add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = 'reserve-drone-' + name; m.castShadow = false; own.push(geo, mat); group.add(m); return m; }, p = at(...PAD);
  const face = i => yaw - turns[i];                                                       // the way through a gate in the world, as a yaw
  b.box('#30363a', p.x, p.y + .02, p.z, 2.2, .04, 2.2, { ry: yaw }); b.tube('#f0f0ea', [p.x, p.y + .04, p.z], [p.x, p.y + .05, p.z], .95, 28); b.tube('#30363a', [p.x, p.y + .05, p.z], [p.x, p.y + .056, p.z], .8, 28);
  for (const u of [-.25, .25]) b.box('#f0f0ea', p.x - cos(yaw) * u, p.y + .06, p.z + sin(yaw) * u, .12, .01, .8, { ry: yaw }); b.box('#f0f0ea', p.x, p.y + .06, p.z, .5, .01, .12, { ry: yaw });
  const spots = GATES.map(q => at(q[0], q[1]));
  GATES.forEach(([, , h], i) => { const q = spots[i], f = face(i), c = cos(f), s = sin(f), w = HOLE + .12, hue = i % 2 ? '#e8e8e2' : '#e0662c', S = u => [q.x + c * u, q.z - s * u];
    for (const e of [-1, 1]) { const [x, z] = S(e * w); b.box(hue, x, q.y + h, z, .16, 2 * w + .16, .16, { ry: f }); b.tube('#8f989c', [x, q.y, z], [x, q.y + h - w, z], .035, 7); b.box('#53595c', x, q.y + .04, z, .5, .08, .5, { ry: f }); } for (const e of [-1, 1]) b.box(hue, q.x, q.y + h + e * w, q.z, 2 * w, .16, .16, { ry: f }); });
  add(b.done(), new THREE.MeshLambertMaterial({ vertexColors: true }), 'course');
  const l = kit(THREE), w = HOLE - .02; for (const e of [-1, 1]) { l.box('#7dffa8', e * w, 0, 0, .06, 2 * w + .06, .22); l.box('#7dffa8', 0, e * w, 0, 2 * w, .06, .22); } const light = add(l.done(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), 'next');
  // a practice drone about 0.9 m across: body, four arms with blades, an orange band with the detector, a lamp that tells of a hit
  const T = shapes(THREE), N = 7; for (let i = 0; i < SHOW; i++) { const o = i * N; T.lit = .25;
    T.box(o, 0x3a4046, 0, 0, 0, .24, .10, .34).box(o, 0xe0762c, 0, -.085, 0, .20, .07, .20).box(o, 0x14161a, 0, -.02, .18, .10, .08, .05).box(o, 0x596067, 0, .06, 0, .16, .04, .22);
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { T.box(o, 0x4a5157, x * .17, .02, z * .17, .035, .03, .42, { ry: x * z * PI / 4 }); T.geo(o, new THREE.CylinderGeometry(.035, .04, .07, 8), 0x23272b, x * .31, .05, z * .31); } for (const s of [-1, 1]) T.box(o, 0x2a2e32, s * .14, -.17, 0, .02, .02, .34).box(o, 0x2a2e32, s * .13, -.11, .1, .02, .12, .02).box(o, 0x2a2e32, s * .13, -.11, -.1, .02, .12, .02);
    for (let k = 0; k < 4; k++) T.box(o + 1 + k, 0x1c1f22, 0, 0, 0, .34, .008, .032).box(o + 1 + k, 0x1c1f22, 0, 0, 0, .032, .008, .34); T.lit = 1; T.box(o + 5, 0x57ff8e, 0, 0, 0, .09, .05, .05); T.box(o + 6, 0xff4a35, 0, 0, 0, .16, .09, .09); }
  const O = at(0, 0), P = puppet(THREE, T, SHOW * N, { name: 'reserve-drones', x: O.x, y: O.y, z: O.z, reach: 90, night: { value: 1 } }); P.mesh.castShadow = false; own.push(P.mesh.geometry, P.mat, { dispose: P.free }); group.add(P.mesh); let t = 0;
  function drone(i, q) { // q: { x, y, z, yaw, lean, roll, spin, hit }
    const o = i * N; if (!q) return P.hide(o, N); P.body(o, q.x - O.x, q.y - O.y + .19, q.z - O.z, q.yaw, q.lean || 0, q.roll || 0); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, z], k) => P.limb(o + 1 + k, x * .31, .09, z * .31, 0, 0, q.spin ? t * (k % 2 ? 41 : -41) + k : k)); q.hit ? P.hide(o + 5) : P.limb(o + 5, 0, 0, -.19); q.hit && t % .3 < .16 ? P.limb(o + 6, 0, -.09, .0) : P.hide(o + 6);
  }
  return { group, drone, step(dt) { t += dt; P.flush(); }, next(i) { light.visible = i >= 0 && i < GATES.length; if (!light.visible) return; const q = spots[i]; light.position.set(q.x, q.y + GATES[i][2], q.z); light.rotation.set(0, face(i), 0); }, dispose() { group.removeFromParent(); for (const o of own) o.dispose(); } };
}

export async function openDrone({ site, name = '예비군 훈련장', exit = site, onDone } = {}) {
  const g = G(), st = g?.st; if (busy || !site || st?.mode !== 'walk' || st.stay || st.seat) return false; busy = true;
  const { THREE, scene } = g, yaw = site.yaw || 0, fx = sin(yaw), fz = cos(yaw), P = st.pos, floor = (x, z) => { const y = g.heightAt(x, z); return Number.isFinite(y) ? y : P.y; }, at = (a, r, y = 0) => { const x = site.x + fx * a - fz * r, z = site.z + fz * a + fx * r; return { x, z, y: floor(x, z) + y }; };
  const C = buildCourse(THREE, at, yaw), mine = putOn(st), base = floor(site.x, site.z), me = { x: site.x, z: site.z, id: 'reserve-drone-lead' }, was = { dist: st.camDist, yaw: st.camYaw, pitch: st.camPitch }, air = { air: 1 };
  let phase = 'brief', over = false, A = null, F = createFlight(), W = null, calm = 0, gap = 0, wait = 0, stick = { up: 0, turn: 0, ahead: 0, side: 0 }, hand = [[0, 0], [0, 0]], doing = null, told = 0; scene.add(C.group); C.next(-1); for (let i = 0; i < SHOW; i++) C.drone(i, null);
  const lead = text => sayAt(text, () => over ? null : { x: me.x - fz * 2, y: base + 1.95, z: me.z + fx * 2 }, g.toast, 'info', me.id);

  A = createAim({ scene, yaw: yaw + PI, own: false, laser: true, wide: 1.25, high: .85, close: 22, steady: (t, dt) => { calm += ((phase === 'shoot' ? breathe(air, dt, A?.still) || 0 : 1) - calm) * min(1, dt * 5); return phase === 'shoot' ? sway(t, calm) : [0, 0]; } });
  const css = document.createElement('style'); css.textContent = STICKS; A.el.append(css);
  const sticks = ['a', 'b'].map((k, i) => { const e = document.createElement('div'), n = document.createElement('i'); e.className = 'stick ' + k; e.hidden = true; e.append(n); A.el.append(e); let id = null; const move = q => { const b = e.getBoundingClientRect(), x = (q.clientX - b.x - b.width / 2) / 48, y = (q.clientY - b.y - b.height / 2) / 48, l = max(1, hypot(x, y)); hand[i] = [x / l, -y / l]; n.style.transform = `translate(${hand[i][0] * 44}px,${-hand[i][1] * 44}px)`; }, end = q => { if (q.pointerId !== id) return; id = null; hand[i] = [0, 0]; n.style.transform = ''; };
    e.addEventListener('pointerdown', q => { q.preventDefault(); q.stopPropagation(); id = q.pointerId; try { e.setPointerCapture(id); } catch {} move(q); }); e.addEventListener('pointermove', q => { if (q.pointerId === id) { q.stopPropagation(); move(q); } }); for (const t of ['pointerup', 'pointercancel']) e.addEventListener(t, end); return e; });
  function close(back = exit) {
    if (over) return; over = true; busy = false; clearInterval(watch); A.close(); C.dispose(); if (mine) takeOff(st); if (st.seat === seat) st.seat = null; if (st.stay === api) st.stay = null;
    if (st.mode === 'walk') { st.camDist = was.dist; st.camPitch = was.pitch; if (back) { st.yaw = yaw; st.camYaw = yaw + PI; } st.vy = 0; }
  }
  A.quit = () => close();

  // ---- flying: keys as in the published practice, the left hand for height, the right hand for the way
  function hands() {
    const K = g.keys, on = c => K.has(c) ? 1 : 0, [l, r] = hand; stick.up = on('KeyW') - on('KeyS') || l[1]; stick.turn = on('KeyD') - on('KeyA') || l[0]; stick.ahead = on('ArrowUp') - on('ArrowDown') || r[1]; stick.side = on('ArrowRight') - on('ArrowLeft') || r[0]; return stick;
  }
  function start() { phase = 'fly'; F = createFlight(); C.next(0); A.say(''); lead('왼손으로 천천히 띄우고, 초록 테두리 문을 차례로 지나세요'); cue('switch', .4); }
  function flight(dt) {
    fly(F, hands(), dt); const q = at(F.a, F.r), p = { x: q.x, y: q.y + F.y, z: q.z };
    if (F.y > .3 && g.streamer?.collider?.push?.(p, .4, p.y)) { const dx = p.x - site.x, dz = p.z - site.z; F.a = dx * fx + dz * fz; F.r = -dx * fz + dz * fx; F.va *= -.2; F.vr *= -.2; }
    const w = at(F.a, F.r, F.y); A.eye.x = w.x; A.eye.y = w.y + .24; A.eye.z = w.z; A.turn(-F.yaw, -.06 - F.lean * .7);
    for (const s of F.said) { if (s === 'gate') { cue('race_beep', .4); C.next(F.gate); A.hit(fill(F.gate < GATES.length ? '{n}번 문 통과' : '모두 통과. 착륙장으로 돌아가 내리세요', { n: F.gate }), 1.6); } else if (s === 'missed') A.hit(fill('문을 비껴갔어요. 돌아와 다시 지나세요'), 1.6); else if (s === 'land') { cue('door_close', .3); wait = 1; } else if (s === 'late') wait = .5; }
    const goal = GATES[F.gate] || PAD, d = hypot(goal[0] - F.a, goal[1] - F.r);
    A.show({ left: fill(F.gate < GATES.length ? '다음 {n}번 문까지 {d} m' : '착륙장까지 {d} m', { n: F.gate + 1, d: round(d) }), right: fill('높이 {h} m', { h: F.y.toFixed(1) }), small: fill('남은 시간 {t}초', { t: ceil(max(0, FLY - F.t)) }), note: A.touch ? '왼쪽 막대는 높이와 돌기, 오른쪽 막대는 앞뒤와 옆으로 가기' : 'W, S로 높이, A, D로 돌기, 화살표로 앞뒤와 옆으로 가기' });
    if (F.over && (wait -= dt) < 0) { phase = 'between'; C.next(-1); }
  }
  // ---- the laser
  function arm() { phase = 'shoot'; W = createWatch(Date.now() | 0); A.say(''); A.turn(0, .28); A.fire = fire; A.shown = true; lead('감지기를 단 드론이 들어옵니다. 레이저로 맞히세요'); cue('latch', .4); }
  function fire() {
    if (phase !== 'shoot' || gap > 0) return false; const d = A.dir(), r = W.shoot([0, 0, 1.55], [d.x * fx + d.z * fz, -d.x * fz + d.z * fx, d.y]); if (r === null) { cue('switch', .3); return false; } gap = .28; cue('miles_shot', .5);
    if (r) { A.hit(fill('감지기에 맞았어요'), .9); cue('miles_out', .35); } return true;
  }
  function shoot(dt) {
    gap -= dt; W.step(dt); let i = 0; for (const q of W.list) if (i < SHOW && (q.state === 'on' || q.state === 'hit')) { const w = at(q.a, q.r); C.drone(i++, { x: w.x, y: q.state === 'hit' ? w.y + q.y : max(base + q.y, w.y + 3), z: w.z, yaw: yaw - q.yaw, lean: .16, spin: q.y > 0, hit: q.state === 'hit' }); } for (; i < SHOW; i++) C.drone(i, null);
    A.armed = !W.over; A.show({ left: fill('맞힌 드론 {a}/{b}', { a: W.down, b: TARGETS }), right: `${W.rounds}`, small: fill('남은 신호'), note: A.touch ? '화면을 밀어 조준하고, 돋보기로 숨을 참고, 오른쪽 단추로 쏘세요' : '오른쪽 클릭이나 F로 조준, Shift로 숨 참기, 클릭이나 Space로 쏘기' });
    if (W.over) finish();
  }
  function finish() {
    phase = 'over'; const r = judge(F, W), { score, pass, ...detail } = r; A.armed = false; A.shown = false; A.aim(false); A.show({}); for (let i = 0; i < SHOW; i++) C.drone(i, null); cue(pass ? 'race_fanfare' : 'race_beep', .35); onDone?.({ id: 'drone', pass, score, detail });
    A.say(fill(pass ? '합격이에요. {n}점' : '아쉬워요. {n}점, 60점부터 합격이에요', { n: score }), fill('조종 {a}점, 대공사격 {b}/{c}대', { a: detail.flight, b: detail.down, c: detail.targets }), '장비 반납하기', () => close());
  }

  function seat(dt) {
    if (over) return false; dt = min(dt, .1); if (hypot(P.x - site.x, P.z - site.z) > 4 && told) { close(null); return false; } told = 1;
    P.set(site.x, base, site.z); st.vy = 0; st.onGround = true; g.velVec?.set(0, 0, 0); st.yaw = phase === 'shoot' ? yaw + A.turned[0] : yaw; const body = g.getPerson?.(); if (body) { body.position.copy(P); body.rotation.set(0, st.yaw, 0, 'YXZ'); }
    if (phase !== 'fly') { A.eye.x = site.x; A.eye.y = base + 1.55; A.eye.z = site.z; } for (const e of sticks) e.hidden = phase !== 'fly'; A.el.querySelector('.pad').hidden = phase !== 'shoot';
    if (phase === 'brief') { A.say('드론 조종 연습', A.touch ? '왼쪽 막대로 띄우고 오른쪽 막대로 움직여, 문 셋을 지나 착륙장으로 돌아오세요' : 'W로 띄우고 화살표로 움직여, 문 셋을 지나 착륙장으로 돌아오세요', '조종기 켜기', start); C.drone(0, { ...at(...PAD, .05), yaw }); }
    else if (phase === 'fly') { C.drone(0, null); flight(dt); }
    else if (phase === 'between') { A.turn(0, .1); A.show({}); A.say(fill('조종 연습 {n}점', { n: max(0, flightScore(F)) }), '이제 감지기를 단 드론 열 대를 레이저 총으로 맞혀요', '레이저 총 받기', arm); }
    else if (phase === 'shoot') shoot(dt);
    doing = phase === 'shoot' ? { do: 'rifle_aim', still: true, arg: { low: 0, pitch: A.turned[1], kick: 0 } } : { do: 'text', still: true };
    C.step(dt); A.step(dt); return true;
  }
  Object.defineProperty(seat, 'doing', { get: () => doing }); seat.focusY = 1.5; seat.netPose = () => doing && { ...doing, y: base };
  const api = { id: 'reserve-drone', job: { get phase() { return phase; }, get flight() { return F; }, get watch() { return W; }, get aim() { return A; }, course: C, at, close } };
  const watch = setInterval(() => { if (!over && (st.mode !== 'walk' || st.seat !== seat)) close(null); }, 400); // flew off, teleported or drove
  P.set(site.x, base, site.z); st.seat = seat; st.stay = api; return true;
}
