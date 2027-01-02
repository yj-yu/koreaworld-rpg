// The winter makers fair behind the glass doors of the COEX hall: six stands where one makes or tries something, a card for stamps, a wheel at the end.
//   추정 (estimates): the size of the room (a part of the real halls), the plan of the stands and the hours. The fair and its makers are invented.
//   Kept light: one sheet of 1024 by 512 and two meshes for all that stands still. hall.js frees everything when one leaves.
// Room metres: one comes in at z 0 and looks toward +z.
import { pressPrompt } from './fair-press.js';
import { openHall } from './hall.js';
import { shapes } from './shapes.js';
import { acts, visitors, smooth } from './seongsu-popups-hall.js';
import { fairSheet, INK, RED, CREAM, PINE, GOLD, SKY, PRIZE } from './coex-hall-art.js';
const { PI, sin, cos, min, max, abs, hypot, random, floor } = Math;
export const W = 32, D = 45, H = 8.6, LANE = 4.4, STAR = .75;
const STEEL = '#3b4147', PALE = '#d9d6cf', WOODY = '#b48a5c';
/** The stands: middle x, z, name of the picture, colour */
export const STANDS = { stamp: [-9.2, 15, RED], coffee: [9.2, 15, '#5b3a28'], robot: [-9.2, 23.5, SKY], chair: [9.2, 23.5, GOLD], car: [-9.2, 32, PINE], cafe: [9.2, 32, '#8a4a22'] };
const DAY = () => new Date(Date.now() + 324e5).toISOString().slice(0, 10);
let card = null;
/** The stamp card lasts one day of the player */
export const today = () => (card?.d === DAY() ? card : card = { d: DAY(), has: false, got: new Set(), spun: 0 });
/** Where the wheel stands still: number of the prize under the pointer when it was turned by a */
export const under = a => ((Math.round(-a / (PI / 4)) % 8) + 8) % 8;

export { acts as fairActions };
export function plan(THREE, K, A, { low, hour, pavilion=false }) {
  const sheet = fairSheet(THREE), uv = sheet.uv, S = shapes(THREE), G = shapes(THREE), solids = [], group = new THREE.Group(), st = today();
  const box = (x0, z0, x1, z1, top = 9) => solids.push([min(x0, x1), min(z0, z1), max(x0, x1), max(z0, z1), top]);
  // When the fair occupies the centre of Hall A, the surrounding hall owns the walls.
  if (!pavilion) {
    // ---- the room: concrete with a red carpet, folding walls, dark ceiling with lamps
    for (let i = 0; i < 8; i++) for (let j = 0; j < 11; j++) { const x = -W / 2 + 4 * i, z = j * D / 11, k = .56 + .035 * ((i * 7 + j * 5) % 4); S.quad([x, 0, z + D / 11], [x + 4, 0, z + D / 11], [x + 4, 0, z], [x, 0, z], [k, k * .99, k * .96]); }
    S.quad([-2.3, .012, 38], [2.3, .012, 38], [2.3, .012, 8.4], [-2.3, .012, 8.4], '#8f3a30');
    for (const [x, z, yaw, L] of [[-W / 2, 0, 0, W], [W / 2, D, PI, W], [-W / 2, D, PI / 2, D], [W / 2, 0, -PI / 2, D]]) {
      S.move(x, 0, z, yaw); const n = Math.round(L / 3.2); for (let i = 0; i < n; i++) { const a = L * i / n, b = L * (i + 1) / n, k = .74 + .05 * (i % 2); S.quad([a, 0, 0], [b, 0, 0], [b, H, 0], [a, H, 0], [k, k * .985, k * .95]); S.box(a, 0, .01, .05, H, .03, '#8f8b84'); } S.box(L / 2, 0, .03, L, .25, .06, '#55585a'); S.box(L / 2, 5.6, .04, L, .3, .08, '#6c7073');
    } S.at(null);
    S.quad([-W / 2, H, 0], [W / 2, H, 0], [W / 2, H, D], [-W / 2, H, D], '#3a4047');
    for (let j = 0; j < 6; j++) { const z = 4 + j * 7.5; for (const y of [H - .3, H - 1.1]) S.box(0, y, z, W, .1, .12, '#4a5057'); for (let i = 0; i < 12; i++) S.bar([-W / 2 + i * W / 12, i % 2 ? H - .25 : H - 1.05, z], [-W / 2 + (i + 1) * W / 12, i % 2 ? H - 1.05 : H - .25, z], .03, '#4a5057', 4); for (const x of [-10.5, -3.5, 3.5, 10.5]) { S.tube(x, H - 1.45, z, .3, .16, .3, '#2b2f34', 10); G.tube(x, H - 1.47, z, .27, .27, .02, '#fff3da', 10); } }
    // the way out: the lit doors one came through
    const open = hour >= 7.5 && hour < 17.5; S.box(0, 2.75, .12, 7, .35, .24, STEEL); for (let i = 0; i < 4; i++) { const x = -2.55 + i * 1.7; G.face(x, 0, .05, 1.6, 2.7, 0, uv.white, open ? '#c5d6de' : '#26364a'); S.box(x + .85, 0, .09, .1, 2.75, .14, STEEL); S.box(x + .5, .8, .16, .04, .9, .05, PALE); } S.box(-3.4, 0, .09, .1, 2.75, .14, STEEL);
  }
  // ---- registration, and the banner over the way in
  S.box(-6, 0, 5, 5.2, 1, .8, INK); S.box(-6, 1, 5, 5.4, .05, 1, WOODY); G.face(-6, .22, 4.59, 2.6, .6, PI, uv.desk); box(-8.7, 4.5, -3.3, 5.5, 1.05); for (let i = 0; i < 8; i++) S.box(-7.9 + i * .22, 1.05, 4.9, .15, .02 + (i % 3) * .015, .21, CREAM); G.face(-4.3, 1.06, 4.75, .3, .41, PI, uv.card);
  S.box(5.9, .25, 5, 4.6, 1.15, .1, PALE); G.face(5.9, .3, 4.94, 4.4, .92, PI, uv.map); box(3.6, 4.9, 8.2, 5.1, 1.4);
  for (const x of [-7.6, 7.6]) { S.box(x, 0, 8.6, .4, 5.6, .4, PINE); box(x - .2, 8.4, x + .2, 8.8); } S.box(0, 3.1, 8.6, 15.2, 2.6, .24, PINE); G.face(0, 3.2, 8.46, 7.7, 2.4, PI, uv.hero, '#e8e4da'); S.box(0, 3.2, 8.75, 7.7, 2.4, .02, '#264a3d');
  // ---- stands. local: u along the aisle, d towards it
  const frame = id => { const [x, z] = STANDS[id], yaw = x < 0 ? PI / 2 : -PI / 2, c = cos(yaw), s = sin(yaw); return { yaw, at: (u, d) => ({ x: x + c * u + s * d, z: z - s * u + c * d }) }; }, F = {};
  const table = (f, u, d, w, t, top, c = PALE) => { S.box(u, 0, d, w - .06, top - .05, t - .06, c); S.box(u, top - .05, d, w, .05, t, WOODY); const a = f.at(u - w / 2, d - t / 2), b = f.at(u + w / 2, d + t / 2); box(a.x, a.z, b.x, b.z, top); };
  for (const id in STANDS) {
    const f = F[id] = frame(id), [x, z, c] = STANDS[id]; S.move(x, 0, z, f.yaw); G.move(x, 0, z, f.yaw);
    S.box(0, 0, -2.5, 6, 2.9, .1, CREAM); { const a = f.at(-3, -2.56), b = f.at(3, -2.44); box(a.x, a.z, b.x, b.z); } for (const u of [-3, 3]) { S.box(u, 0, -1.6, .08, 2.9, 1.8, c); const a = f.at(u - .05, -2.5), b = f.at(u + .05, -.7); box(a.x, a.z, b.x, b.z); S.box(u, 0, 2.3, .09, 2.9, .09, STEEL); }
    S.box(0, 2.9, 2.3, 6.1, .72, .1, c); G.face(0, 2.94, 2.36, 2.56, .64, 0, uv[id]); S.box(0, 2.95, -.1, 6.1, .07, .07, STEEL); for (const u of [-1.8, 0, 1.8]) { S.tube(u, 2.72, -.1, .11, .07, .2, INK, 8); G.tube(u, 2.70, -.1, .095, .095, .02, '#fff0cf', 8); }
    S.quad([-3, .014, 2.4], [3, .014, 2.4], [3, .014, -2.5], [-3, .014, -2.5], [.62, .6, .55]);
  }
  const use = (id, f) => { const [x, z] = STANDS[id]; S.move(x, 0, z, F[id].yaw); G.move(x, 0, z, F[id].yaw); f(F[id]); };
  use('stamp', f => { table(f, 0, 1.1, 4.2, .9, .95); for (let i = 0; i < 9; i++) { S.tube(-1.7 + i * .2, .95, 1.1 + (i % 2) * .16, .045, .035, .13, [WOODY, RED, PINE][i % 3], 7); } S.box(.75, .95, 1.1, .36, .04, .26, INK); S.box(.75, .985, 1.1, .3, .01, .2, RED); for (let i = 0; i < 6; i++) G.face(-2 + i * .8, 1.45 + (i % 2) * .35, -2.43, .56, .39, 0, uv.paper, ['#ffffff', '#f4d8cf', '#dfe9e2'][i % 3]); });
  use('coffee', f => { table(f, 0, 1.1, 4.4, .9, 1.02, '#6d4a34'); for (const u of [-.4, .4]) { S.tube(u, 1.02, 1.32, .045, .055, .09, CREAM, 10); S.tube(u, 1.105, 1.32, .046, .046, .004, u < 0 ? '#4a2a16' : '#2b170c', 10); } S.box(1.5, 1.02, 1, .5, .5, .4, STEEL); S.tube(1.5, 1.52, 1, .16, .2, .28, '#8a5a36', 10); for (let i = 0; i < 12; i++) S.box(-2.2 + (i % 6) * .85, .9 + (i / 6 | 0) * .7, -2.3, .3, .44, .16, ['#8a4a22', CREAM, PINE][i % 3]); for (const y of [.86, 1.56]) S.box(0, y, -2.3, 5.4, .04, .3, WOODY); });
  use('robot', f => { table(f, 0, .3, 3, 1.5, .8); S.box(0, .8, .75, .84, .008, .6, '#ffffff'); for (const u of [-2.1, 2.1]) G.face(u, 1.3, -2.43, .9, .63, 0, uv.paper); S.box(-1.15, .8, .8, .3, .22, .24, INK); G.box(-1.15, .85, .93, .24, .13, .01, '#8fe0c0'); });
  const chairs = [];
  use('chair', f => { [['#c2452f', .44, 1], ['#b48a5c', .40, 0], ['#4f7f9b', .52, 2]].forEach(([c, h, kind], i) => {
    const u = -1.9 + i * 1.9; S.box(u, .014, .2, 1.4, .05, 1.6, CREAM); if (kind === 1) { S.box(u, .06, .1, .8, h - .1, .74, c); S.box(u, h - .04, -.3, .8, .55, .16, c); for (const s of [-.44, .44]) S.box(u + s, .06, .1, .12, .58, .74, c); }
    else { for (const a of [-.2, .2]) for (const b of [-.1, .3]) S.bar([u + a * 1.15, .06, b * 1.1], [u + a, h, b], .018, kind ? STEEL : '#8d6840', 5); S.box(u, h - .03, .1, .5, .05, .48, c); if (!kind) S.box(u, h + .3, -.14, .48, .16, .03, c); else S.tube(u, .24, .1, .22, .22, .02, STEEL, 12); }
    const p = f.at(u, .12); chairs.push({ ...p, h: h + .02, yaw: f.yaw, i }); }); });
  use('car', f => { table(f, 0, 1.2, LANE + .8, .7, .8); S.quad([-LANE / 2, .806, 1.42], [LANE / 2, .806, 1.42], [LANE / 2, .806, .98], [-LANE / 2, .806, .98], '#ffffff', uv.lane); S.box(LANE / 2 + .16, .8, 1.2, .1, .16, .6, RED); for (let i = 0; i < 5; i++) { S.box(-1.8 + i * .9, 1.4, -2.3, .34, .12, .2, [RED, GOLD, SKY, PINE, CREAM][i]); for (const a of [-.1, .1]) S.tube(-1.8 + i * .9 + a, 1.36, -2.2, .04, .04, .06, INK, 7); } S.box(0, 1.32, -2.3, 5, .04, .34, WOODY); });
  use('cafe', f => { table(f, 0, .9, 4.4, .9, 1.02, '#7a4423'); S.box(-1.1, 1.02, .9, 1.1, .07, .66, INK); for (let i = 0; i < 6; i++) S.tube(-1.45 + (i % 3) * .34, 1.09, .74 + (i / 3 | 0) * .3, .12, .12, .03, i % 2 ? '#c98a3d' : '#dba552', 10); S.box(1, 1.02, .9, 1, .2, .62, '#b9bdbd'); for (let i = 0; i < 7; i++) S.bar([.62 + i * .13, 1.15, .8], [.58 + i * .14, 1.5, .66], .008, '#d8bd8a', 3); });
  S.at(null); G.at(null);
  for (const [x, z] of [[-4.4, 38.6], [4.4, 38.6]]) { S.box(x, .40, z, 2, .06, .46, WOODY); for (const s of [-.8, .8]) S.box(x + s, 0, z, .08, .4, .4, STEEL); box(x - 1, z - .23, x + 1, z + .23, .46); }
  // ---- the wheel on its stage
  const wz = 42; S.box(0, 0, wz + .5, 7, .12, 3.2, INK); S.box(0, .12, wz + 1.2, 6.4, 4.5, .12, RED); G.face(0, 3.78, wz + 1.13, 2.6, .65, PI, uv.draw); for (const x of [-.5, .5]) S.bar([x, .12, wz + .55], [0, 1.95, wz + .2], .05, STEEL, 6); box(-1, wz - .1, 1, wz + 1.3); box(-3.5, wz + 1.1, 3.5, wz + 1.3); S.bar([0, 3.15, wz], [0, 3.42, wz], .035, GOLD, 3);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: sheet.map, roughness: .86, side: THREE.DoubleSide }), lit = new THREE.MeshBasicMaterial({ vertexColors: true, map: sheet.map });
  for (const [q, m, n] of [[S, mat, 'fair'], [G, lit, 'fair-lit']]) { const e = q.mesh(m, 'coex-hall-' + n); e.castShadow = e.receiveShadow = false; group.add(e); }
  // ---- what moves shares the same two materials
  const part = (f, m = mat) => { const q = shapes(THREE); f(q); const e = q.mesh(m, 'coex-hall-part'); e.castShadow = e.receiveShadow = false; return e; };
  const wheel = part(q => { const g = new THREE.CircleGeometry(1.2, 40); g.rotateY(PI); q.geo(g, '#ffffff', null, uv.wheel); g.dispose(); for (let i = 0; i < 24; i++) { const a = i * PI / 12; q.ball(cos(a) * 1.2, sin(a) * 1.2, -.02, .035, GOLD, 6); } q.ball(0, 0, -.03, .1, GOLD, 8); }, lit); wheel.position.set(0, 1.95, wz); group.add(wheel);
  const lane = u => { const p = F.car.at(u * LANE - LANE / 2, 1.2); return [p.x, .81, p.z]; }, car = part(q => { q.box(0, .05, 0, .26, .06, .13, RED); q.box(-.02, .11, 0, .13, .05, .11, CREAM); for (const a of [-.08, .08]) for (const b of [-.07, .07]) q.ball(a, .035, b, .035, INK, 7); }), mark = part(q => { q.box(0, 0, .29, .03, .10, .05, GOLD); q.box(0, 0, -.29, .03, .10, .05, GOLD); }, lit); for (const e of [car, mark]) { e.rotation.y = F.car.yaw; e.position.set(...lane(.02)); group.add(e); } mark.visible = false;
  const base = F.robot.at(0, .05), arm = new THREE.Group(), fore = part(q => { q.bar([0, 0, 0], [0, -.42, .44], .035, CREAM, 7); q.bar([0, -.42, .44], [0, -.60, .44], .012, RED, 5); }); arm.add(part(q => { q.tube(0, 0, 0, .15, .12, .16, INK, 12); q.bar([0, .16, 0], [0, .62, .1], .05, CREAM, 8); q.ball(0, .62, .1, .07, SKY, 8); })); fore.position.set(0, .62, .1); arm.add(fore); arm.position.set(base.x, .8, base.z); arm.rotation.y = F.robot.yaw; group.add(arm);

  // ---- people
  const duty = (id, u, d, o) => ({ ...F[id].at(u, d), yaw: F[id].yaw, duty: true, col: 0x2f5a4a, age: [22, 55], stay: 1, ...o }), staff = { desk: { x: -6, z: 5.9, yaw: PI, duty: true, col: 0x1f2a33, age: [22, 40], stay: 1 }, stamp: duty('stamp', 0, .3), coffee: duty('coffee', 0, .3), robot: duty('robot', 1.9, .4), chair: duty('chair', 2.6, 1.6), car: duty('car', -1.2, .4), cafe: duty('cafe', 0, .1), draw: { x: 1.7, z: wz - .5, yaw: PI, y: .12, duty: true, col: 0xc2452f, age: [22, 40], stay: 1 } };
  const spots = []; for (const id in STANDS) for (const [u, d] of id === 'robot' ? [[-.9, 2], [.9, 1.9]] : id === 'chair' ? [[-1.2, 1.7], [.5, 1.8]] : [[-1.5, 2.1], [1.4, 2.1]]) { const p = F[id].at(u, d); spots.push([p.x, p.z, F[id].yaw + PI]); }
  spots.push([-4.8, 38.6, PI, 'sit', .47], [4.0, 38.6, PI, 'sit', .47], [4.8, 38.6, PI, 'sit', .47], [5, 3.8, 0], [-2, 39.7, .3], [2.6, 39.4, -.4]);
  const V = visitors(spots, low ? 6 : 14, { lane: 0, seed: hour * 9 | 0 });
  const hit = (x, z, y = 0) => { if (!pavilion && (abs(x) > W / 2 - .34 || z < .45 || z > D - .34)) return true; for (const b of solids) if (y < b[4] - .1 && x > b[0] - .28 && x < b[2] + .28 && z > b[1] - .28 && z < b[3] + .28) return true; return false; };
  const block = (x, y, z) => { if (!pavilion && (abs(x) > W / 2 - .2 || z < .25 || z > D - .2 || y > H - 1.2)) return true; for (const b of solids) if (y < b[4] + .05 && x > b[0] - .1 && x < b[2] + .1 && z > b[1] - .1 && z < b[3] + .1) return true; return false; };

  // ---- what one does
  let busy = false, t = 0, race = 0, aim = 0, armOn = 0, spin = null, seat = null;
  const say = (id, s, o) => A.say(staff[id], s, 5, o), stand = (id, u, d) => { const p = F[id].at(u, d); A.hall.move(p.x, p.z, 0, F[id].yaw + PI); };
  const stamped = async (id, xp) => {
    if (A.closed) return;
    st.has = true; const first = !st.got.has(id); st.got.add(id); await K.reward(id, xp, { fx: 'fun', icon: '🔖' }); if (A.closed || !first) return;
    K.cue('note', .35); const n = st.got.size; if (n === 3) K.toast('도장 셋을 모았어요. 안쪽 끝 추첨 바퀴를 돌려 보세요'); else K.say('도장 카드에 도장 하나! 지금 {n}개예요', { n });
  };
  const act = (id, u, d, f) => async () => { if (busy) return; busy = true; if (id) stand(id, u, d); try { await f(); } finally { busy = false; if (!A.closed) A.doing(null); } };
  const near = [
    { x: -6, z: 4.05, r: 1.7, icon: '🎫', label: '도장 카드 받기', ok: () => !st.has, run: act(null, 0, 0, async () => { A.doing('take'); say('desk', '어서 오세요! 부스에서 도장 셋을 모으면 추첨을 한 번 해요'); await A.pause(1.6); st.has = true; K.cue('switch', .3); }) },
    { ...F.stamp.at(0, 1.95), r: 1.7, icon: '🔖', label: '도장 새기기', run: act('stamp', 0, 1.9, async () => {
      const i = await K.ask('도장 공방', '지우개에 무엇을 새길까요?', ['눈송이', '귤', '내 이름 첫 글자']); if (i < 0 || A.closed) return;
      A.doing('sort'); K.cue('switch', .2); await A.pause(2.4); if (A.closed) return; A.doing('press'); say('stamp', ['여섯 갈래가 고르네요. 손이 좋으세요', '꼭지까지 새기셨네요. 귀여워요', '글자는 거꾸로 새겨야 하는데, 잘하셨어요!'][i]); K.cue('puddle', .1); await A.pause(1.2); await stamped('stamp', 25); }) },
    { ...F.coffee.at(0, 1.95), r: 1.7, icon: '☕', label: '두 잔 맛보기', run: act('coffee', 0, 1.9, async () => {
      const dark = random() < .5 ? 0 : 1, T = ['꽃향기에 레몬 같은 신맛이 나요', '구운 견과와 쌉쌀한 초콜릿 맛이 나요'], cup = async (s, k) => { A.doing('sip'); await A.pause(1.8); if (!A.closed) K.say(s, { t: K.tr(T[k]) }); await A.pause(1.6); };
      await cup('왼쪽 잔: {t}', dark ? 0 : 1); if (A.closed) return; await cup('오른쪽 잔: {t}', dark ? 1 : 0); if (A.closed) return; A.doing('think'); const i = await K.ask('겨울 원두', '더 오래 볶은 쪽은 어느 잔일까요?', ['왼쪽', '오른쪽']); if (i < 0 || A.closed) return;
      if (i === dark) { say('coffee', '맞아요! 오래 볶으면 신맛이 줄고 쓴맛이 올라와요'); await stamped('coffee', 30); } else say('coffee', '아쉬워요. 신맛이 살아 있으면 짧게 볶은 콩이에요. 다시 드셔 보세요'); }) },
    { ...F.robot.at(0, 1.85), r: 1.7, icon: '🤖', label: '로봇에게 그림 부탁하기', run: act('robot', 0, 1.8, async () => {
      const i = await K.ask('로봇 화가', '무엇을 그려 달라고 할까요?', ['눈사람', '우리 동네', '로봇 자신']); if (i < 0 || A.closed) return;
      say('robot', '잠깐만요, 붓을 들었어요'); armOn = 1; await A.pause(5); armOn = 0; if (A.closed) return; A.doing('take'); K.toast(['눈사람 옆에 단추 셋을 정성껏 찍었어요', '골목이 조금 휘었지만 우리 동네가 맞아요', '팔이 두 배로 길게 나왔어요. 자신감이 있네요'][i]); await A.pause(1.2); await stamped('robot', 25); }) },
    ...chairs.map(c => ({ x: c.x, z: c.z, r: 1.1, icon: '🪑', label: '앉아 보기', run: () => { if (busy) return; busy = true; const s = seat = { c, t: 0 }; A.hall.pose({ x: c.x, z: c.z, yaw: c.yaw }, { seat: c.h, doing: 'hands_lap', stop: '일어나기', onEnd: () => { if (seat !== s) return; seat = null; busy = false; (st.sat ||= new Set()).add(c.i); if (A.closed) return; say('chair', ['푹 꺼지죠? 일어나기 싫은 의자예요', '등이 곧게 서죠? 식탁에 어울려요', '발이 살짝 뜨죠? 작업대용이에요'][c.i]); if (st.sat.size === 3 && !st.got.has('chair')) stamped('chair', 25); } }); } })),
    { ...F.car.at(0, 1.95), r: 1.8, icon: '🏁', label: '태엽 감기', ok: () => !race, run: act('car', 0, 1.95, async () => {
      say('car', '금색 표시가 별에 왔을 때 놓으세요. 태엽이 그만큼 가요'); car.position.set(...lane(.02)); race = 1; aim = random(); mark.visible = true; A.doing('sort'); const left = () => A.closed || hypot(A.hall.at.x - F.car.at(0, 1.95).x, A.hall.at.z - F.car.at(0, 1.95).z) > 1;
      const ok = await A.until(() => race === 2 || left(), 60); mark.visible = false; const go = race === 2 && ok && !left(); race = go ? 3 : 0; if (!go) return; const to = max(.06, min(.97, pos(aim) + (random() - .5) * .03)); A.doing(null); K.cue('race_go', .3); await A.run(1.9, k => car.position.set(...lane(.02 + (to - .02) * (1 - (1 - k) ** 2.4)))); race = 0; if (A.closed) return;
      if (abs(to - STAR) < .055) { A.doing('cheer'); K.cue('race_fanfare', .35); say('car', '별 위에 딱 섰어요! 오늘 처음이에요'); await A.pause(1); await stamped('car', 35); } else say('car', to < STAR ? '조금 모자랐어요. 한 번 더 감아 보세요' : '너무 감았나 봐요. 한 번 더 해 보세요'); }) },
    { ...F.car.at(0, 1.95), r: 1.8, icon: '🏁', label: '지금 놓기', ok: () => race === 1, free: 1, run: () => { race = 2; } },
    { ...F.cafe.at(-1, 1.95), r: 1.3, icon: '🥞', label: '호떡 먹기 (2,500원)', run: act('cafe', -1, 1.75, async () => { if (!await K.pay(2500) || A.closed) return; K.cue('card_pay', .3); say('cafe', '속이 뜨거우니까 천천히 드세요'); A.doing('eat'); await A.pause(3.2); if (!A.closed) await K.reward('hotteok', 10, { fx: 'eat', icon: '🥞' }); }) },
    { ...F.cafe.at(1.1, 1.95), r: 1.3, icon: '🍢', label: '어묵 먹기 (2,000원)', run: act('cafe', 1.1, 1.75, async () => { if (!await K.pay(2000) || A.closed) return; K.cue('card_pay', .3); say('cafe', '국물은 그냥 드려요. 종이컵 쓰세요'); A.doing('eat'); await A.pause(3.2); if (!A.closed) await K.reward('eomuk', 10, { fx: 'eat', icon: '🍢' }); }) },
    { x: 0, z: wz - 1, r: 1.9, icon: '🎡', label: '추첨 바퀴 돌리기', run: act(null, 0, 0, async () => {
      if (st.got.size < 3) { say('draw', '도장 셋이 있어야 해요. 지금은 {n}개네요', { n: st.got.size }); return; } if (st.spun) { say('draw', '오늘 추첨은 하셨어요. 내일 또 오세요'); return; }
      A.hall.move(0, wz - 1, .12, 0); A.doing('high_hand'); K.cue('switch', .4); const from = wheel.rotation.z, by = 14 + random() * 9; await A.run(5, k => { wheel.rotation.z = from + by * (1 - (1 - k) ** 3); }); if (A.closed) return; A.doing(null); const i = under(wheel.rotation.z);
      if (i === 7) { say('draw', '한 번 더! 다시 돌리세요'); return; } st.spun = 1; if (i === 4) { say('draw', '꽝이네요. 대신 귤 하나 드릴게요'); await K.reward('wheel', 30, { fx: 'eat', icon: '🍊' }); return; }
      A.doing('cheer'); K.cue('race_fanfare', .45); say('draw', '축하해요!'); await K.reward('wheel', 60, { fx: 'fun', icon: '🎁' }); if (!A.closed) K.say('추첨 선물: {p}', { p: K.tr(PRIZE[i]) }); }) },
    { ...pressPrompt(K, A, run => act(null, 0, 0, run), st.got), ok: () => st.has },
  ];
  const pos = a => .5 - .47 * cos(a * PI * 2);
  const api = { group, start: { x: 0, z: 1.8, yaw: 0 }, exits: [{ x: 0, z: 1.1, r: 1.5 }], hit, block, floor: (x, z) => abs(x) < 3.5 && z > wz - 1.1 && z < wz + 2.1 ? .12 : 0, people: [...Object.values(staff), ...V.list], sky: ['#fff4e4', '#a9a49b', 3.1], back: '#2b3036', exposure: .78, camMax: 4,
    near(p, out) { if (A.hall) for (const q of near) if ((!busy || q.free) && (!q.ok || q.ok())) A.hall.offer(out, q); },
    tick(dt, p) {
      if (!A.hall) return; t += dt; A.tick(dt); V.tick(dt, p); if (race === 1) { aim += dt * .36; mark.position.set(...lane(pos(aim))); }
      const k = armOn ? 1 : .12; arm.rotation.y = F.robot.yaw + sin(t * 2.1) * .32 * k; fore.rotation.x = smooth(.5 + .5 * sin(t * 3.3)) * .16 * k;
    },
    dispose() { A.close(); }, test: { st, near, F, get race() { return race; }, get mark() { return pos(aim); }, get busy() { return busy; }, triangles: S.triangles + G.triangles } };
  return api;
}

export async function enter(K, { onExit } = {}) {
  const A = acts(K), hall = await openHall(K, { guards: true, name: '코엑스 전시장', build: (T, o) => plan(T, K, A, o), onEnter: h => { A.hall = h; }, onExit: () => { A.close(); onExit?.(); } });
  if (!hall) { A.close(); onExit?.(); } else A.hall = hall; return hall;
}
