// Gyeongam-dong railway village: the rails of the paper mill run between the house fronts, three metres apart. The player walks on a rail, makes a dalgona at
// the stand of the lane, reads when the last train went. Visitors stroll and take pictures while the shops are open. Rules and sources: rules.js.
import * as R from './rules.js';
import { BOARDS, build } from './build.js';
import { createPlace } from '../kit/place.js';

const { sin, cos, hypot, min, abs } = Math, STATES = ['white', 'gold', 'brown', 'black'], PARTS = ['ladle', ...STATES, 'foam', 'sweet', 'press', 'star'];

export function create(K) {
  let spots = null, sweet = null, clock = 0, mark = 0, eaten = null; const G = K.G, rail = R.createRailWalk(), open = () => R.shopsOpen(K.hour());
  /** metres from the middle of the track to the first wall of the streamed map */
  function wall(s, side) {
    const p = R.at(s), chunks = G().streamer?.collider?.byChunk, near = new Set([-18, 18].map(d => `${Math.floor((p.x + d) / 500)},${Math.floor(p.z / 500)}`)), list = [...near].flatMap(k => chunks?.get(k) || []).filter(b => b.pts && p.x > b.x0 - 4 && p.x < b.x1 + 4);
    for (let d = .6; d < 3.4; d += .05) { const q = R.at(s, side * d); if (list.some(b => q.x >= b.x0 && q.x <= b.x1 && q.z >= b.z0 && q.z <= b.z1 && inside(b.pts, q.x, q.z))) return d; } return Infinity;
  }
  const inside = (P, x, z) => { let c = false; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) if (P[i * 2 + 1] > z !== P[j * 2 + 1] > z && x < (P[j * 2] - P[i * 2]) * (z - P[i * 2 + 1]) / (P[j * 2 + 1] - P[i * 2 + 1]) + P[i * 2]) c = !c; return c; };

  // ---- dalgona
  const start = c => c.acts.only(async () => { const q = spots.stand; if (!await c.acts.touch({ x: q.x, y: q.y + .7, z: q.z }, { stand: spots.guest }) || !await c.acts.buy(R.PRICE)) return; sweet = R.createDalgona(); c.sounds.straw(q.x, q.z, .06); K.say('연탄불에 설탕을 녹여요. 다 녹아 맑아지면 소다를 넣으세요. 늦으면 타요'); });
  function next(c) {
    const q = spots.stand, got = sweet.next(); if (!got) { if (sweet.part === 'melt') K.say('아직 설탕 알갱이가 보여요'); return; } G().hands?.react('prep', { seconds: .5, arg: { height: .7 } });
    if (got === 'foam') { c.sounds.fizz(q.x, q.z, 1.4, .14); K.say(sweet.why === 'gritty' ? '조금 일렀어요. 덜 녹은 설탕이 씹히겠어요' : sweet.why ? '색이 진해졌어요. 조금 쓰겠어요' : '소다를 넣자 보글보글 부풀어요'); }
    else if (got === 'flat') { c.sounds.thud(q.x, q.z, .25); K.say(sweet.press === 'sticky' ? '너무 뜨거워 누름판에 붙었어요. 별을 찍어 보세요' : sweet.press ? '벌써 굳어서 금이 갔어요. 별을 찍어 보세요' : '납작하게 눌렀어요. 굳기 전에 별을 찍으세요'); }
    else { c.sounds.stone(q.x, q.z, .2); const n = sweet.stars; c.acts.done('sweets', 60, 5 + n * 7); K.say(['', '별 달고나 완성. 조금 쓰지만 추억의 맛이에요', '별 달고나 완성! 바삭하고 달아요', '노릇하고 얇은 별 달고나! 뽑기 대장이에요'][n]); eaten = 5; }
  }
  function cook(c, dt) {
    for (const k of PARTS) c.stage.hide(k); if (!sweet) return; const { stage } = c, q = spots.stand, a = q.yaw, w = (x, y, z) => [q.x + cos(a) * x + sin(a) * z, q.y + y, q.z - sin(a) * x + cos(a) * z], got = sweet.step(dt);
    if (got === 'lost') { sweet = null; c.sounds.fizz(q.x, q.z, .6, .1); K.say('까맣게 타 버렸어요. 불에서는 눈을 떼면 안 돼요'); return; } if (got === 'cool') K.say('철판에 부었어요. 두세 숨 식힌 다음 누르세요');
    if (sweet.part === 'melt' || sweet.part === 'foam') {
      const stir = sweet.part === 'melt' ? .006 * sin(clock * 7) : 0; stage.put('ladle', ...w(-.55 + stir, .775, stir), a); if (sweet.part === 'foam') stage.put('foam', ...w(-.55, .79 + sweet.foam * .02, 0), a, 0, 0, [1, .25 + sweet.foam, 1]); else stage.put(STATES[sweet.melted < .97 ? 0 : sweet.colour < .05 ? 1 : sweet.colour < .7 ? 2 : 3], ...w(-.55 + stir, .787, stir), clock);
      if (Math.random() < dt * 4) c.sounds.crackle(q.x, q.z, .05); return;
    }
    if (sweet.part === 'cool') { stage.put('foam', ...w(.3, .575, 0), a, 0, 0, [1.05, .5, 1.05]); stage.put('press', ...w(.52, .56, .08), a); return; } stage.put('sweet', ...w(.3, .56, 0), a); if (sweet.part === 'done') { stage.put('star', ...w(.3, .56, 0), a); if ((eaten -= dt) <= 0) sweet = null; } else stage.put('press', ...w(.3, .56 + min(.16, sweet.cool * .3), 0), a);
  }

  // ---- the lane
  function strollers(c) {
    const on = open(), want = on ? 8 : 0, { people } = c; if (people.list.length === want) return; people.clear(); if (!on) return;
    people.add({ id: 'gyeongam-keeper', x: spots.stand.x + sin(spots.stand.yaw) * -.42, z: spots.stand.z - cos(spots.stand.yaw) * .42, yaw: spots.stand.yaw, age: 63, sex: '여자', task: 'prep', taskY: .62, col: 0x9a3f4c });
    for (let i = 1; i < want; i++) { const s = 20 + i * 31 % (R.LENGTH - 40), p = R.at(s, (i % 2 ? 1 : -1) * .32), q = people.add({ id: 'gyeongam-' + i, x: p.x, z: p.z, yaw: 0, age: [22, 24, 31, 33, 57, 19, 20][i - 1], sex: i % 2 ? '여자' : '남자', speed: .75 + i % 3 * .12 }); q.s = s; q.way1 = i % 2 ? 1 : -1; stroll(c, q); }
  }
  function stroll(c, q) {
    if (q.s > R.LENGTH - 12) q.way1 = -1; else if (q.s < 12) q.way1 = 1; const to = q.s + q.way1 * (8 + hypot(q.x, q.z) % 9), way = []; for (let k = 1; k <= 4; k++) { const p = R.at(q.s + (to - q.s) * k / 4, q.way1 * .32); way.push([p.x, p.z]); } q.s = to;
    c.people.walk(q, way, () => { q.wait = 2 + abs(q.x * 7 % 5); c.people.act(q, ['photo', 'look', 'laugh', 'v_sign'][Math.floor(abs(q.x)) % 4], 2.2); });
  }
  function balance(dt) {
    if (!K.onFoot()) return;
    const p = G().st.pos, got = rail.step(dt, R.find(p.x, p.z));
    if (got === 'on') {
      if (mark < R.MARKS.length && rail.metres >= R.MARKS[mark]) {
        // Give fun while balancing. The final distance is known only after stepping off.
        if (mark === 0) K.fun?.();
        K.say('레일 위로 {n} m째 걷고 있어요', { n: R.MARKS[mark] });
        mark++;
      }
      return rail.metres;
    }
    if (got === 'off' && mark) {
      const k = K.kept, m = Math.round(best), record = m > (k.rail || 0);
      mark = 0;
      if (record) {
        k.rail = m;
        K.save();
        K.reward(10 + min(60, m));
      }
      K.say(record ? '레일에서 내려왔어요. {m} m, 새 기록이에요' : '레일에서 내려왔어요. {m} m', { m });
    }
    return 0;
  }
  let best = 0;
  return createPlace(K, 'gyeongam', {
    boards: BOARDS, shadow: false, centre: [K.place.x, K.place.z], ready: () => wall(80, -1) < 3 && wall(200, -1) < 3,
    build(c) { spots = c.spots = build(c, wall); }, slow(c) { strollers(c); if (sweet && sweet.part !== 'done' && c.acts.away(spots.guest, 3)) sweet = null; },
    step(c, dt) { clock += dt; cook(c, dt); const m = balance(dt); if (m) best = m; for (const q of c.people.list) if (q.wait > 0 && (q.wait -= dt) <= 0) stroll(c, q); },
    target() { return sweet?.part === 'done' ? spots.story : spots.guest; },
    near(c, x, z, out) {
      if (!K.onFoot()) return; const { acts } = c;
      if (sweet && sweet.part !== 'done') acts.offer(out, x, z, 'next', spots.guest, '🍬', { melt: '소다 넣기', foam: '부풀어 오르는 중', cool: '누름판으로 누르기', flat: '별 모양 찍기' }[sweet.part], () => next(c), { r: 2 });
      else if (!sweet) acts.offer(out, x, z, 'start', spots.guest, '🍬', open() ? '달고나 만들기 3,000원' : '달고나는 10시부터 18시까지', open() ? start(c) : () => K.say('철길마을 가게는 10시에 열어요'));
      acts.offer(out, x, z, 'story', spots.story, '📜', '철길 이야기 읽기', () => K.say('1944년에 놓은 종이 공장 철길이에요. 집 사이를 천천히 지나던 기차는 2008년에 멈췄어요'), { r: 1.9 });
    },
  });
}
