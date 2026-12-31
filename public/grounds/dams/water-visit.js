// A four-day game on the roadside. No measurements or controls from the
// simulated works feed into it. Only the player's choices go into the save.
import { visitor } from '../../lib/visitor.js';
import { WATER_SITES } from './water-sites.js';
import { simulate, ROUNDS, MIN_LEVEL, MAX_LEVEL } from './water-game.js';

const RANGE = 35;
const DAY = 5000;
const XP = 100;
const byId = new Map(WATER_SITES.map((site, i) => [site.id, i]));

export function offerWater(K, id, x, z, out) {
  const i = byId.get(id);
  if (i === undefined || !K.onFoot()) return;
  const site = WATER_SITES[i];
  const d = Math.hypot(x - site.x, z - site.z);
  // Things to do drops visitors near the centre, away from the roadside.
  if (d > RANGE && K.G().map) {
    const { x: cx, z: cz } = K.place;
    const far = Math.hypot(x - cx, z - cz);
    if (far <= 80) {
      const owns = visitor(K);
      out.push({
        kind: 'visit', x: cx, z: cz, d: far, r: 80, low: 1, icon: '💧',
        label: K.L('물 게임 관측지 표시'), run() {
          const pos = K.G().st.pos;
          if (!owns() || !K.onFoot() || !(Math.hypot(pos.x - cx, pos.z - cz) <= 80)) return;
          K.G().map.dest = { x: site.x, z: site.z, label: K.L(site.name) };
          K.say('표시한 곳 35m 안에서 걸으며 관측하세요.');
        },
      });
    }
    return;
  }
  if (!(d <= RANGE)) return;
  const owns = visitor(K);
  const here = () => {
    if (!owns() || !K.onFoot()) return false;
    const pos = K.G().st.pos;
    return Math.hypot(pos.x - site.x, pos.z - site.z) <= RANGE;
  };
  out.push({
    kind: 'visit', x: site.x, z: site.z, d, r: RANGE, icon: '💧',
    label: K.L('가상 수위 관측'), run() {
      if (here()) observe(K, i, here);
    },
  });
}

function observe(K, i, here) {
  const site = WATER_SITES[i], { L } = K;
  const book = K.kept, old = book.waterGame;
  if (old != null && old.v !== 1) return K.say('다른 버전의 물 게임 기록입니다.');
  const choices = old?.choices ?? [];
  const game = simulate(i, choices);
  if (!game || old && (!Array.isArray(old.choices) || !Number.isSafeInteger(old.at))) {
    return K.say('물 게임 기록을 읽지 못했습니다.');
  }
  const current = () => here() && K.kept === book && book.waterGame === old;
  const elapsed = Date.now() - old?.at;
  if (game.round && elapsed >= 0 && elapsed < DAY) {
    return K.say('물이 가고 있어요. {n}초 후에 다시 관측하세요.', { n: Math.ceil((DAY - elapsed) / 1000) });
  }
  const { round, level, village, garden, goal, forecast, status, history } = game;
  const last = history.at(-1);
  const title = L('{name} 가상 물 게임', { name: L(site.name) });
  const lines = [
    L('{n}일 경과, 수위 {level}칸, 마을 {v}/{goal}, 텃밭 {g}/{goal}', { n: round, level, v: village, g: garden, goal }),
  ];
  if (last) lines.push(L('지난 하루에 물 {f}칸을 얻어 마을에 {v}칸, 텃밭에 {g}칸을 보냈어요.', {
    f: last.forecast, v: last.village, g: last.garden,
  }));
  const rows = [];
  function write(next, stamp = old?.stamp, at = Date.now()) {
    if (!current()) return false;
    book.waterGame = { v: 1, choices: next, at, stamp };
    // The browser's god save can silently fail on quota. Check this visit
    // before granting XP, which is stored separately by the quest manager.
    try {
      if (K.save() !== false) {
        if (!('localStorage' in globalThis)) return true;
        const saved = JSON.parse(localStorage.getItem('seoulworld-rpg.god.v1'));
        const entry = saved?.visit?.[K.place.id]?.waterGame;
        if (JSON.stringify(entry) === JSON.stringify(book.waterGame)) return true;
      }
    } catch { /* storage unavailable */ }
    if (old) book.waterGame = old;
    else delete book.waterGame;
    K.say('물 게임을 저장하지 못했습니다.');
    return false;
  }

  const stamped = simulate(i, old?.stamp ?? [])?.status === 'won';
  if (status === 'playing') {
    lines.push(L('{days}일 동안 매일 수위 {min}~{max}칸을 지키고 두 곳에 각각 {goal}칸 이상 보내세요.',
      { days: ROUNDS, min: MIN_LEVEL, max: MAX_LEVEL, goal }));
    lines.push(L('오늘 비로 {n}칸이 늘어요. 나눠 주고 5초 후 다시 관측하세요.', { n: forecast }));
    for (const [choice, part] of game.options.entries()) {
      const label = L('마을 {v}칸, 텃밭 {g}칸', { v: part.village, g: part.garden });
      rows.push([label, null, () => {
        if (write([...choices, choice])) K.say('물을 보냈어요. 5초 후 다시 관측하세요.');
      }]);
    }
  } else if (status === 'won' && !stamped) {
    lines.push(L('마을과 텃밭에 물이 닿았어요. 첫 성공입니다.'));
    rows.push([L('물방울 도장 받기 (+{xp} XP)', { xp: XP }), null, async () => {
      if (!current()) return;
      const q = await K.G().ensureQuests?.().catch(() => null);
      if (!current()) return;
      if (!q?.addXp) return K.say('보상을 다시 받아 주세요.');
      if (write(choices, choices, old.at)) {
        q.addXp(XP);
        K.say('{name} 물방울 도장, +{xp} XP', { name: L(site.name), xp: XP });
      }
    }]);
  } else {
    if (status === 'won') lines.push(L('마을과 텃밭에 물이 닿았어요.'));
    else if (level < MIN_LEVEL) lines.push(L('물이 모자랍니다. 다음에는 조금 남겨 보세요.'));
    else if (level > MAX_LEVEL) lines.push(L('물이 넘쳤어요. 다음에는 더 나눠 주세요.'));
    else lines.push(village < goal ? L('마을에 보낸 물이 부족해요.') : L('텃밭에 보낸 물이 부족해요.'));
    rows.push([L('첫날부터 다시 하기'), null, () => {
      if (write([])) observe(K, i, here);
    }]);
  }
  if (stamped) {
    lines.push(L('{name} 물방울 도장을 받았어요.', { name: L(site.name) }));
    const next = WATER_SITES[(i + 1) % WATER_SITES.length];
    const map = K.G().map;
    if (map) rows.push([L('다음 관측지 표시, {name}', { name: L(next.name) }), null, () => {
      if (!current()) return;
      map.dest = { x: next.x, z: next.z, label: L(next.name) };
      K.say('다음 관측지 표시, {name}', { name: L(next.name) });
    }]);
  }
  return K.G().interact.show(title, lines, rows);
}
