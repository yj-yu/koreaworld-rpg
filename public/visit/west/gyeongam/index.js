// Gyeongam-dong railway village: the rails of the paper mill run between the house fronts, three metres apart. The player walks on a rail, makes a dalgona at
// the stand of the lane, reads when the last train went. Visitors stroll and take pictures while the shops are open. Rules and sources: rules.js.
import { visitor } from '../../../lib/visitor.js';
import * as R from './rules.js';
import { BOARDS, STAND, STORY, build } from './build.js';
import { createPlace } from '../kit/place.js';

const { sin, cos, hypot, min, abs } = Math, STATES = ['white', 'gold', 'brown', 'black'], PARTS = ['ladle', ...STATES, 'foam', 'sweet', 'press', 'star'];

function ease(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * (3 - 2 * t);
}

// The phone guide, the button and the sugar in the ladle use the same
// boundaries as the recipe. Early and late presses are still possible.
const RESULT = {
  gritty: '설탕이 씹혀요. 다음엔 알갱이가 다 녹으면 소다를 넣어 보세요',
  bitter: '끝맛이 쓰네요. 다음엔 노릇해지자마자 소다를 넣어 보세요',
  sticky: '누름판에 붙었어요. 다음엔 조금 더 식혀 보세요',
  cracked: '가장자리가 갈라졌어요. 다음엔 조금 더 일찍 눌러 보세요',
  hard: '별이 흐릿해요. 다음엔 누른 뒤 바로 찍어 보세요',
};
const ACTION = {
  unmelted: '소다는 잠시 후', gritty: '소다 넣기 (덜 녹음)', melt: '지금 소다 넣기', bitter: '소다 넣기 (진해짐)',
  foam: '부풀어 오르는 중', sticky: '누르기 (뜨거움)', cool: '지금 누르기', cracked: '누르기 (굳음)',
  flat: '별 모양 찍기', hard: '굳은 달고나에 별 찍기',
};

export function create(K) {
  let spots = null, sweet = null, clock = 0, mark = 0, eaten = null; const G = K.G, rail = R.createRailWalk(), open = () => R.shopsOpen(K.hour());
  /** metres from the middle of the track to the first wall of the streamed map */
  function wall(s, side) {
    const p = R.at(s), chunks = G().streamer?.collider?.byChunk, near = new Set([-18, 18].map(d => `${Math.floor((p.x + d) / 500)},${Math.floor(p.z / 500)}`)), list = [...near].flatMap(k => chunks?.get(k) || []).filter(b => b.pts && p.x > b.x0 - 4 && p.x < b.x1 + 4);
    for (let d = .6; d < 3.4; d += .05) { const q = R.at(s, side * d); if (list.some(b => q.x >= b.x0 && q.x <= b.x1 && q.z >= b.z0 && q.z <= b.z1 && inside(b.pts, q.x, q.z))) return d; } return Infinity;
  }
  const inside = (P, x, z) => { let c = false; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) if (P[i * 2 + 1] > z !== P[j * 2 + 1] > z && x < (P[j * 2] - P[i * 2]) * (z - P[i * 2 + 1]) / (P[j * 2 + 1] - P[i * 2 + 1]) + P[i * 2]) c = !c; return c; };

  // ---- dalgona
  // A second press, an expired ladle and the next customer can all have
  // the same spot. Keep the offer tied to this visit and this serving.
  let serving = {}, customer, served, mentioned;
  const start = c => {
    const current = visitor(K), turn = serving;
    const available = () => !sweet && turn === serving && current() && open() &&
      K.onFoot() && !c.acts.away(spots.guest, 1.6);
    return c.acts.only(async () => {
      if (!available()) return;
      const q = spots.stand;
      if (!await c.acts.touch({ x: q.x, y: q.y + .7, z: q.z }, { stand: spots.guest })) return;
      if (!await c.acts.buy(R.PRICE, available)) return;
      serving = {};
      customer = current;
      served = null;
      sweet = R.createDalgona();
      c.sounds.straw(q.x, q.z, .06);
      K.say('연탄불에 설탕을 녹여요. 다 녹아 맑아지면 소다를 넣으세요. 늦으면 타요');
    });
  };
  function next(c) {
    const q = spots.stand, got = sweet.next(); if (!got) { if (sweet.part === 'melt') K.say('아직 설탕 알갱이가 보여요'); return; } G().hands?.react('prep', { seconds: .5, arg: { height: .7 } });
    if (got === 'foam') { c.sounds.fizz(q.x, q.z, 1.4, .14); K.say(sweet.why === 'gritty' ? '조금 일렀어요. 덜 녹은 설탕이 씹히겠어요' : sweet.why ? '색이 진해졌어요. 조금 쓰겠어요' : '소다를 넣자 보글보글 부풀어요'); }
    else if (got === 'flat') { c.sounds.thud(q.x, q.z, .25); K.say(sweet.press === 'sticky' ? '너무 뜨거워 누름판에 붙었어요. 별을 찍어 보세요' : sweet.press ? '벌써 굳어서 금이 갔어요. 별을 찍어 보세요' : '납작하게 눌렀어요. 굳기 전에 별을 찍으세요'); }
    else {
      c.sounds.stone(q.x, q.z, .2);
      const n = sweet.stars;
      c.acts.done('sweets', 60, 5 + n * 7);
      K.say(RESULT[sweet.why] || '노릇하고 얇은 별 달고나! 뽑기 대장이에요');
      served = customer;
      mentioned = false;
      eaten = 5;
    }
  }
  function cook(c, dt) {
    for (const k of PARTS) c.stage.hide(k);
    if (!sweet) return;
    if (!customer()) { sweet = null; return; }
    const { stage } = c, q = spots.stand, a = q.yaw;
    const w = (x, y, z) => [q.x + cos(a) * x + sin(a) * z, q.y + y, q.z - sin(a) * x + cos(a) * z];
    const got = sweet.step(dt);
    if (got === 'lost') { sweet = null; c.sounds.fizz(q.x, q.z, .6, .1); K.say('까맣게 타 버렸어요. 불에서는 눈을 떼면 안 돼요'); return; } if (got === 'cool') K.say('철판에 부었어요. ‘지금 누르기’가 보이면 눌러 보세요');
    // Ease the ladle off the coals, tip above the tray, then put it back.
    // The press is visible before use. Only the current serving moves.
    const ladle = (t, stir = 0) => stage.put('ladle',
      ...w(-.55 + .92 * t + stir, .775 + .12 * sin(Math.PI * t) - .09 * t, stir),
      a, 0, 1.11 * ease(3 * t - 2));
    const press = (t = 0, down = 0) => stage.put('press',
      ...w(.52 - .22 * t, .56 + .085 * sin(Math.PI * t) + .049 * t - .04 * down, .08 * (1 - t)), a);
    if (sweet.part === 'melt') {
      const stir = .006 * sin(clock * 7);
      ladle(0, stir);
      press();
      const colour = sweet.melted < .97 ? 0 : sweet.timing === 'melt' ? 1 : sweet.colour < .7 ? 2 : 3;
      stage.put(STATES[colour], ...w(-.55 + stir, .787, stir), clock);
      if (Math.random() < dt * 4) c.sounds.crackle(q.x, q.z, .05);
      return;
    }
    if (sweet.part === 'foam') {
      const t = ease((sweet.foam - .55) / .34), pour = ease((sweet.foam - .84) / .16);
      ladle(t);
      press();
      const h = .79 + sweet.foam * .02 + .12 * sin(Math.PI * t) - .09 * t;
      stage.put('foam', ...w(-.55 + .92 * t - .07 * pour, h + (.575 - h) * pour, 0),
        a, 0, 0, [1 + .05 * pour, .25 + sweet.foam - .75 * pour, 1 + .05 * pour]);
      return;
    }
    if (sweet.part === 'cool') {
      ladle(1 - ease(sweet.cool / .56));
      stage.put('foam', ...w(.3, .575, 0), a, 0, 0, [1.05, .5, 1.05]);
      press();
      return;
    }
    ladle(0);
    // A fast second tap can stamp before the press has physically lifted.
    // Count the stamp once on input, then let the same press finish moving.
    const stamped = sweet.part === 'done';
    const t = sweet.cool + (stamped ? 5 - eaten : 0), down = ease((t - .18) / .1);
    if (down < 1) {
      const span = 1.05 + .38 * down;
      stage.put('foam', ...w(.3, .575 - .018 * down, 0), a, 0, 0, [span, .5 - .4 * down, span]);
    } else stage.put('sweet', ...w(.3, .557, 0), a);
    const reach = ease(t / .18) - ease((t - .36) / .24);
    press(reach, down * reach);
    if (stamped) {
      if (t >= .54) stage.put('star', ...w(.3, .557, 0), a, 0, 0, sweet.why === 'hard' ? .82 : 1);
      if ((eaten -= dt) <= 0) sweet = null;
    }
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
  let railFrom;
  function balance(dt) {
    if (!K.onFoot()) return;
    const p = G().st.pos, sample = R.find(p.x, p.z);
    if (!rail.metres) railFrom = sample.s;
    const got = rail.step(dt, sample);
    if (got === 'on') {
      if (mark < R.MARKS.length && rail.metres >= R.MARKS[mark]) {
        // Give fun while balancing. The final distance is known only after stepping off.
        if (mark === 0) K.fun?.();
        const n = R.MARKS[mark];
        // One clue on the way out, in place of the usual distance message.
        if (!mark && !mentioned && served?.() && abs(railFrom - STAND.s) < 2 && sample.s > STAND.s + n - 2 && sample.s < STORY.s) {
          mentioned = true;
          K.say('레일 {n} m, 철길 이야기판은 {left} m 앞', { n, left: Math.round(STORY.s - sample.s) });
        } else K.say('레일 위로 {n} m째 걷고 있어요', { n });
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
    build(c) { spots = c.spots = build(c, wall); },
    slow(c) {
      strollers(c);
      if (sweet && sweet.part !== 'done' && c.acts.away(spots.guest, 3)) sweet = null;
    },
    step(c, dt) { clock += dt; cook(c, dt); const m = balance(dt); if (m) best = m; for (const q of c.people.list) if (q.wait > 0 && (q.wait -= dt) <= 0) stroll(c, q); },
    // A completed stamp ends the guided trip. The stall remains available
    // in person and a new trip or another citizen gets the normal directions.
    target(c) {
      if (sweet?.part === 'done' || (served?.() && c.acts.away(spots.guest, 1.6))) return null;
      return spots.guest;
    },
    near(c, x, z, out) {
      if (!K.onFoot()) return; const { acts } = c;
      if (sweet && sweet.part !== 'done') {
        const batch = sweet, part = batch.part;
        if (customer()) acts.offer(out, x, z, serving[part] ||= {}, spots.guest, '🍬', ACTION[batch.timing], () => {
          if (sweet === batch && batch.part === part && customer() && K.onFoot() && !acts.away(spots.guest, 2)) next(c);
        }, { r: 2 });
      } else if (!sweet) acts.offer(out, x, z, serving, spots.guest, '🍬', open() ? '달고나 만들기 3,000원' : '달고나는 10시부터 18시까지', open() ? start(c) : () => K.say('철길마을 가게는 10시에 열어요'));
      acts.offer(out, x, z, 'story', spots.story, '📜', '철길 이야기 읽기', () => K.say('1944년에 놓은 종이 공장 철길이에요. 집 사이를 천천히 지나던 기차는 2008년에 멈췄어요'), { r: 2.25 });
    },
  });
}
