// Eating in Seoul Jungang market: a drum stool at an offal or noodle counter by day, a table on the street from 18 h, a paper bag to take along.
//   Prices from the city's photographs of 2023 (mediahub.seoul.go.kr/archives/2008582: small trotters 8,000, blood sausage 3,000) and March 2025 (corn 3,000,
//   rice cakes 3,000 a pack); the others are estimates (추정). Paid once, before the food is made.
import { visitor } from '../lib/visitor.js';
import { hand, takeSeat, chopsticks, cue, won } from '../visit/market-table.js';
const { sin, cos, PI } = Math, G = () => globalThis.__game;
export const BACK = .26; // a body sits this far before the point it is given, so the point lies behind the middle of the stool
export const FOOD = {
  gop: { name: '곱창볶음', unit: '1인분', won: 12000, bites: 6, cook: 3.6, hot: true, say: '깻잎이랑 당면 넣고 볶아 드릴게요!', done: '쫄깃하고 매콤해요. 깻잎 향이 진하게 올라와요' },
  noodle: { name: '손칼국수', unit: '한 그릇', won: 7000, bites: 6, cook: 3.2, hot: true, soup: true, say: '면 바로 썰어 넣을게요!', done: '멸치 국물이 시원하고 면이 들쭉날쭉 쫄깃해요' },
  jok: { name: '미니족발', unit: '한 접시', won: 8000, bites: 6, cook: 1.8, say: '먹기 좋게 썰어 드릴게요!', done: '껍질이 쫀득하고 살이 촉촉해요' },
  off: { name: '순대', unit: '한 접시', won: 3000, bites: 5, cook: 1.4, say: '간이랑 허파도 조금 넣어 드릴게요!', done: '갓 썬 순대가 따끈하고 고소해요' },
};
export const TAKE = {
  corn: { name: '찰옥수수 두 개', won: 3000, say: '뜨거우니까 천천히 드세요!', done: '알이 쫀득쫀득하고 달아요' }, rice: { name: '떡 한 팩', won: 3000, say: '아침에 뽑은 떡이에요!', done: '말랑말랑하고 고소해요' },
  hen: { name: '생닭 한 마리', won: 7000, say: '볶음탕용으로 토막 내 드렸어요!' }, dry: { name: '반건조 생선 한 바구니', won: 10000, say: '살짝 구워 드시면 맛있어요!' }, veg: { name: '나물 한 바구니', won: 3000, say: '덤으로 한 줌 더 넣었어요!' }, jok: { name: '왕족발 포장', won: 25000, say: '새우젓이랑 쌈도 같이 넣었어요!' },
};
// the moving shapes of market-table.js want a picture; ours is one white point
export function eating(K, voice) {
  const { THREE, L } = K, white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, map: white }), H = hand(K, mat), chop = chopsticks(H); let seat = null, meal = null, busy = false, dead = false;
  const PLATE = H.shape(T => T.plate(0, 0, 0, .12)), BOWL = H.shape(T => T.ring(0xe8e4da, 0, 0, 0, .062, .1, .07, 14)), BROTH = H.shape(T => T.disc(0xd9c79a, 0, .05, 0, .09, 14));
  const BIT = {
    gop: H.shape(T => T.add(new THREE.TorusGeometry(.012, .0065, 6, 10), 0xc4562c, 0, .008, 0, { rx: PI / 2 })), jok: H.shape(T => T.box(0xe7c6a8, 0, 0, 0, .042, .006, .024).box(0x7a3f1c, 0, .001, .013, .042, .006, .004)),
    off: H.shape(T => T.ring(0x3a2622, 0, 0, 0, .017, .017, .013, 10).disc(0x4d3630, 0, .0132, 0, .017, 10)), noodle: H.shape(T => { for (let i = 0; i < 5; i++) T.box(0xf0e4c6, (i - 2) * .005, -.09, sin(i * 9) * .006, .004, .1, .004); }),
  };
  const HEAP = H.shape(T => { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .012 * Math.sqrt(i); T.add(new THREE.TorusGeometry(.018, .0035, 4, 9), i % 3 ? 0xf0e4c6 : 0xe3d3aa, cos(a) * r, .05 + (i % 4) * .004, sin(a) * r, { rx: PI / 2 + sin(i) * .4 }); } });
  const leaf = H.shape(T => { for (let i = 0; i < 5; i++) T.box(0x2f6428, cos(i * 1.3) * .03, .012, sin(i * 1.3) * .03, .02, .002, .012, { ry: i }); });
  const spot = (f, i, n) => (f === 'noodle' ? [0, .07, 0] : [cos(i * 2.4) * .016 * Math.sqrt(i + .4) * 1.5, .012 + (i % 2) * .006, sin(i * 2.4) * .016 * Math.sqrt(i + .4) * 1.5]), PER = { gop: 4, jok: 2, off: 2, noodle: 1 };
  const api = {
    get seat() { return seat; }, get meal() { return meal; }, get busy() { return busy; },
    /** at: { x, y, z, yaw, h, table, plate: [x, y, z] }, foods: keys of FOOD, who(): the person who serves */
    sit(at, foods, who) {
      if (seat || dead) return; const c = takeSeat({ x: at.x - sin(at.yaw) * BACK, y: at.y, z: at.z - cos(at.yaw) * BACK, yaw: at.yaw, h: at.h, table: at.table }, { back: .42, up: () => { if (seat?.c === c) seat = null; chop.reset(); if (meal?.stage === 'eat' && meal.left) voice(who(), '남은 건 싸 드릴게요!'); meal = null; }, ready: () => { G().st.camYaw = at.yaw + PI; voice(who(), '어서 오세요, 편하게 앉으세요!'); } });
      if (c) seat = { c, at, foods, who };
    },
    async order(f) {
      const F = FOOD[f], s = seat, current = visitor(K), valid = () => !dead && current() && seat === s && !!s?.c.on; if (busy || meal && meal.stage !== 'done' || !valid()) return; busy = true;
      try {
        const paid = await K.pay(F.won, valid); if (!valid()) return; if (!paid) { cue('switch', .2); K.say('돈이 모자라요. {n}원이 필요해요', { n: won(F.won) }); return; }
        cue('card_pay', .45); K.say('{name} {unit} {n}원을 냈어요', { name: L(F.name), unit: L(F.unit), n: won(F.won) }); meal = { f, F, t: 0, stage: 'cook', left: F.bites }; if (F.hot) cue('sizzle', .4, undefined, undefined, { dur: F.cook }); voice(s.who(), F.say);
      } finally { busy = false; }
    },
    bite() {
      const m = meal, s = seat; if (!m || !s || m.stage !== 'eat' || chop.busy || !m.left) return; const p = s.at.plate, o = spot(m.f, (m.left - 1) * PER[m.f], 0);
      chop.bite([p[0] + o[0], p[1] + o[1] + .01, p[2] + o[2]], null, BIT[m.f], () => { cue(m.F.soup ? 'puddle' : 'switch', .12, undefined, undefined, { rate: 2 }); if (m.left > 0) return; m.stage = 'done'; m.t = 0; const k = K.kept; k.ate ||= {}; const first = !k.ate[m.f]; k.ate[m.f] = (k.ate[m.f] || 0) + 1; K.save(); K.reward(first ? 25 : 8); K.say(m.F.done); voice(s.who(), '맛있게 드셨어요? 또 오세요!'); }); m.left--;
    },
    async take(k, who) {
      const F = TAKE[k], current = visitor(K); if (busy) return; busy = true;
      try { const paid = await K.pay(F.won, () => !dead && current()); if (dead || !current()) return; if (!paid) { cue('switch', .2); K.say('돈이 모자라요. {n}원이 필요해요', { n: won(F.won) }); return; } cue('card_pay', .45); const b = K.kept.bought ||= {}, first = !b[k]; b[k] = (b[k] || 0) + 1; K.save(); if (first) K.reward(15); K.say('{name} {n}원에 샀어요', { name: L(F.name), n: won(F.won) }); voice(who, F.say); if (F.done) setTimeout(() => !dead && K.say(F.done), 2600); } finally { busy = false; }
    },
    step(dt) {
      if (!seat) { if (H.triangles) { H.begin(0, 0, 0); H.end(); } return; } const { c, at } = seat, m = meal, p = at.plate; H.begin(at.x, at.y, at.z);
      if (m) { m.t += dt; if (m.stage === 'cook' && m.t > m.F.cook) { m.stage = 'eat'; cue('kiosk_tap', .2, undefined, undefined, { rate: .8 }); } }
      if (m && (m.stage !== 'cook' || m.t > m.F.cook - .5)) {
        const u = m.stage === 'cook' ? 1 - (m.F.cook - m.t) / .5 : 1, q = [p[0] + sin(at.yaw) * .5 * (1 - u), p[1] + .12 * sin(PI * u), p[2] + cos(at.yaw) * .5 * (1 - u)];
        if (m.F.soup) { H.put(BOWL, ...q); H.put(BROTH, ...q); if (m.left) H.put(HEAP, q[0], q[1], q[2], 0, 0, 0, .6 + .4 * m.left / m.F.bites); } else { H.put(PLATE, ...q); if (m.f === 'gop') H.put(leaf, ...q); for (let i = 0; i < m.left * PER[m.f]; i++) { const o = spot(m.f, i); H.put(BIT[m.f], q[0] + o[0], q[1] + o[1], q[2] + o[2], i * 1.7); } }
      }
      if (c.on) { const jb = c.job; if (m && (m.stage === 'eat' || m.stage === 'done' && m.t < 1.2)) { chop.step(dt, jb, [p[0], p[1] + .1, p[2]]); chop.draw(jb); } else { jb.do = 'table'; jb.at = null; } }
      H.end();
    },
    clear() { dead = true; seat?.c.end(); mat.dispose(); white.dispose(); },
  };
  return api;
}
