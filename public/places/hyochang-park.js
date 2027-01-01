// Hyochang Park (효창공원, Yongsan-gu, Seoul; 37.5455 N, 126.9612 E): the resting place of Korea's independence fighters.
//   The main gate 창열문, the shrine 의열사 in its walled yard, the graves of Kim Koo, of the three martyrs beside the empty one kept for An Jung-geun, of three men of the
//   Provisional Government, the bronze of Yi Bong-chang, fences and the paved court of the museum (its building is a landmark of its own). To do: bow at the graves and the shrine.
// Sources: outlines of paths, terraces and shrine: OpenStreetMap contributors (ODbL). Places of yard, walls, graves and court: read by eye off satellite pictures (about 1 m sure).
//   Looks: road view of July 2026 and photographs of Seoul city's news (mediahub.seoul.go.kr/archives/2003933, March 2022), only looked at.
// Estimates (추정): all heights, sizes of mounds, steles, posts and roofs, number of posts and doors, the tombs of the Provisional Government under the trees, writing on small stones, hours. Left out: the round pond near the gate, because the ground of the game falls two metres across it.
import { picture } from './hyochang-park-art.js';
import { build, AT } from './hyochang-park-build.js';
import { bubble } from '../street/encounters.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
const { sin, cos, atan2, hypot, min, PI, random } = Math, ID = 'hyochang-park', FAR = 420, NEAR = 150, wait = ms => new Promise(r => setTimeout(r, ms));

export async function create(K) {
  const { THREE, g } = K, st = g.st, P = st.pos;
  // the slope is refined when its tiles arrive: wait until the heights stay the same
  const probe = () => Object.values(AT).reduce((a, p) => a + g.heightAt(p.x, p.z), 0);
  for (let a = probe(), same = 0, i = 0; i < 24 && same < 3 && !K.closed; i++) { await wait(350); const b = probe(); same = Math.abs(a - b) < .01 && b > 200 ? same + 1 : 0; a = b; }
  if (K.closed) return {};
  const map = picture(THREE, K.low), W = build(K), still = K.add(W.S.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, map, roughness: .86, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 'place-' + ID)), soft = K.add(W.P.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, map, alphaTest: .5, side: THREE.DoubleSide, roughness: .8 }), 'place-' + ID + '-fence'));
  for (const m of [still, soft]) m.userData.place = ID; K.solid(W.solids);
  const R = solidsOf(K.coll()), groups = new Map(), floors = []; for (const { F, p } of W.parts) { if (!groups.has(F)) groups.set(F, []); groups.get(F).push(p); }
  if (R) for (const [F, list] of groups) { const b = R.add(list); R.move(b, F.x, 0, F.z, sin(F.yaw), cos(F.yaw)); floors.push(b); }

  // ---- visitors: some stand before a grave, some walk up from the gate
  const spot = (k, u, v) => { const a = AT[k]; return [a.x + u * cos(a.yaw) + v * sin(a.yaw), a.z - u * sin(a.yaw) + v * cos(a.yaw)]; };
  const folk = [], add = (id, [x, z], yaw, o) => { const q = { id: ID + id, uid: ID + id, x, z, y: K.ground(x, z), yaw, face: yaw, mode: 'stand', p: random(), smile: 0, gest: 'none', gestT: 0, h: 0, t: 2 + random() * 6, ...o }; folk.push(q); return q; };
  add('-a', spot('kim', -.6, 7.2), AT.kim.yaw + PI, { age: 67, sex: '남자', bow: 1 }); add('-b', spot('kim', .7, 7.4), AT.kim.yaw + PI, { age: 63, sex: '여자', bow: 1 }); add('-c', spot('three', 2.4, 5.6), AT.three.yaw + PI, { age: 35, sex: '남자', bow: 1 }); add('-d', spot('shrine', -.8, 7.8), AT.shrine.yaw + PI, { age: 44, sex: '여자', bow: 1 });
  const WAY = [[-1406, 2466], [-1401, 2450], [-1399.5, 2434], [-1401, 2420]], walkers = [0, 1, 2].map(i => add('-w' + i, WAY[i], 0, { age: [70, 71, 29][i], sex: i === 1 ? '여자' : '남자', k: .15 + (i === 2 ? .5 : 0), off: i === 1 ? .8 : 0, v: i === 2 ? 1.25 : .8 }));
  const nod = (q, n = 'bow', s = 2.4) => { q.gest = n; q.gestT = s; };
  function people(dt) {
    for (const q of folk) { if (q.gestT > 0 && (q.gestT -= dt) <= 0) q.gest = 'none'; if (q.lk && q.own !== q.lk) { q.own = q.lk; try { Object.defineProperty(q.lk, 'gesture', { get: () => q.gest, set() {}, configurable: true }); } catch {} } bubble(q, dt); const w = atan2(sin(q.face - q.yaw), cos(q.face - q.yaw)); q.yaw += w * min(1, dt * 5); if (q.bow && (q.t -= dt) < 0) { q.t = 9 + random() * 14; nod(q, 'bow_deep', 3); } }
    for (const q of walkers) { q.k += (q.back ? -1 : 1) * dt * q.v / 47; if (q.k > .98 || q.k < .02) { q.back = q.k > .5; q.k = Math.max(.02, min(.98, q.k)); } const v = q.k * 3, n = min(2, Math.floor(v)), f = v - n, a = WAY[n], b = WAY[n + 1], d = q.back ? -1 : 1, yaw = atan2((b[0] - a[0]) * d, (b[1] - a[1]) * d); q.x = a[0] + (b[0] - a[0]) * f + cos(yaw) * (q.off - .4); q.z = a[1] + (b[1] - a[1]) * f - sin(yaw) * (q.off - .4); q.y = K.ground(q.x, q.z, q.y); q.face = yaw; q.mode = 'walk'; }
  }
  let mine = false; const leave = () => { const c = K.coll(); if (c?.outdoorVisitors === folk) delete c.outdoorVisitors; mine = false; };

  // ---- a silent bow: one bow, a moment of silence, one bow
  let act = null; const free = () => !act && K.onFoot() && !g.hands?.busy, day = () => { const h = K.hour(); return h >= 6 && h < 22; };
  function bow(q) {
    const yaw = atan2(q.to[0] - q.x, q.to[1] - q.z), a = act = { t: 0, n: 0 }; a.pose = K.hold({ x: q.x, y: K.ground(q.x, q.z, P.y), z: q.z, yaw }, { doing: 'polite', focusY: 1.1, onStop: () => { if (act === a) act = null; } }); if (!a.pose.on) { act = null; return; }
    st.camYaw = yaw + PI + .45; st.camPitch = -.1; const pose = n => { if (st.seat && act === a) st.seat.doing = { do: n, arg: {}, side: 'R', still: true, fresh: true }; };
    a.tick = () => { if (!a.n && a.t > .5) { a.n = 1; pose('bow'); } else if (a.n === 1 && a.t > 2.6) { a.n = 2; pose('polite'); K.toast(q.say); } else if (a.n === 2 && a.t > 7) { a.n = 3; pose('bow'); } else if (a.n === 3 && a.t > 9) { a.pose.stop(); K.reward(q.id, 30, { fx: 'reststop', icon: '🙏' }); } };
  }
  const stand = (k, u, v) => { const [x, z] = spot(k, u, v); return { x, z, to: [AT[k].x, AT[k].z], r: 3.4, icon: '🙏', label: '묵념하기', ok: free }; };
  const list = [
    { ...stand('kim', 0, 6.7), id: 'kim', say: '백범 김구 선생이 1949년부터 이곳에 잠들어 있어요' },
    { ...stand('three', 0, 4), id: 'three', r: 9, say: '이봉창, 윤봉길, 백정기 의사의 묘와 안중근 의사를 기다리는 빈 묘예요' },
    { ...stand('cabinet', 0, 5.2), id: 'cabinet', r: 7, say: '대한민국 임시정부를 이끈 이동녕, 차리석, 조성환 선생의 묘예요' },
    { ...stand('shrine', 0, 7.4), id: 'shrine', say: '독립을 위해 싸운 선열들의 영정과 위패를 모신 사당이에요', ok: () => free() && day() },
    { ...stand('statue', 0, 3.4), id: 'statue', say: '이봉창 의사는 이 근처 효창동에서 살았어요' },
  ];
  for (const q of list) q.run = () => { const near = { ...q }; if (q.r > 4) { near.x = P.x; near.z = P.z; } bow(near); };
  let shown = true, sec = 0; const mid = { x: -1490, z: 2400 };
  return {
    W, folk, list, get act() { return act; }, // for tests
    near(x, z, out) { for (const q of list) K.prompt(out, q); },
    tick(dt) {
      const d = hypot(P.x - mid.x, P.z - mid.z), show = d < FAR && !st.home?.active; if (shown !== show) shown = still.visible = soft.visible = show; if (!show) { act?.pose.stop(); if (mine) leave(); return; }
      if ((sec -= dt) < 0) { sec = .5; const c = K.coll(), want = d < NEAR && day(); if (c && want && !c.outdoorVisitors) c.outdoorVisitors = folk; mine = c?.outdoorVisitors === folk; if (mine && !want) leave(); }
      if (mine) people(dt); if (act) { act.t += dt; act.tick?.(dt); }
    },
    dispose() { act?.pose.stop(); leave(); for (const q of folk) q.el?.remove(); for (const b of floors) R.remove(b); map.dispose(); },
  };
}
