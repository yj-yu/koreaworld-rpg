// Original touring shows. Crew sizes, running times and props are fictional.
// Each troupe has one entrance side, one large prop and a running time.
export const company = [
  ['빛을 줍는 아이들', 'Collecting Light', 3, 8, 0, 0,
    '아이들이 빈 그물로 물에 비친 달을 건져 올려요.', 'Children scoop up the moon in an empty net.'],
  ['여우의 가면 가게', 'The Fox Mask Shop', 4, 9, 1, 1,
    '여우가 사람 얼굴을 빌려 주다 자기 얼굴을 잊어버려요.', 'A fox lends out human faces and forgets its own.'],
  ['종이섬 우체국', 'Paper Island Post', 2, 6, 2, 0,
    '편지 봉투를 펼칠 때마다 새로운 섬이 나타나요.', 'Every envelope unfolds into another island.'],
  ['장독대 그림자', 'Jar Shadows', 3, 7, 0, 1,
    '밤마다 뚜껑을 바꿔 쓰는 항아리들의 그림자극이에요.', 'Jars trade lids by night in a shadow play.'],
  ['첫눈과 허수아비', 'First Snow', 5, 10, 1, 0,
    '허수아비가 철새를 따라 남쪽으로 걸음을 옮겨요.', 'A scarecrow follows migrating birds south.'],
  ['사라진 한 칸', 'The Missing Square', 4, 7, 2, 1,
    '재주꾼들이 사라진 마루 한 칸을 건너뛰며 춤춰요.', 'Dancers leap over a missing floorboard.'],
  ['수선집의 하루', 'The Tailor', 2, 9, 1, 1,
    '재단사는 해진 소매 속에 숨어 있던 계절을 꺼내요.', 'A tailor finds a season in a frayed sleeve.'],
  ['거꾸로 걷는 흰새', 'The Backward Bird', 6, 8, 0, 0,
    '새의 발자국을 뒤로 따라가 잊고 있던 둥지를 찾아요.', 'A trail of footprints leads back to a lost nest.'],
  ['우물 속 기차', 'A Train in the Well', 5, 12, 2, 1,
    '우물의 메아리가 정거장을 지날 때마다 바뀌어요.', 'An echo changes at every station.'],
  ['게들의 줄다리기', 'Crab Tug of War', 6, 10, 1, 0,
    '옆으로만 걷는 두 팀이 밧줄을 사이에 두고 겨뤄요.', 'Two teams tug a rope while walking sideways.'],
  ['지붕 위 배달부', 'Rooftop Courier', 2, 5, 0, 1,
    '기와 사이로 떠내려온 구름을 주인에게 돌려줘요.', 'A courier returns a cloud found between roof tiles.'],
  ['할머니의 돋보기', 'Through the Lens', 3, 11, 2, 0,
    '작은 들꽃을 키워 온 무대를 꽃밭으로 만들어요.', 'A tiny flower grows until it fills the stage.'],
  ['여름밤 책갈피', 'Summer Bookmark', 4, 8, 0, 0,
    '책을 펼치면 반딧불이 한 줄씩 문장을 밝혀요.', 'Fireflies illuminate a book one line at a time.'],
  ['모래 산성', 'The Sand Fortress', 5, 7, 1, 1,
    '밀물을 피해 성문을 옮기는 성지기 이야기예요.', 'A gatekeeper moves the gate ahead of the tide.'],
  ['바늘귀를 지나는 달', 'Needle Moon', 2, 8, 2, 1,
    '은빛 실에 달을 꿰어 어두운 골목을 이어요.', 'A silver thread links dark streets to the moon.'],
  ['장터를 나온 의자', 'The Wandering Chair', 4, 10, 1, 0,
    '시장을 빠져나온 의자가 쉬어 갈 자리를 찾아요.', 'A chair leaves the market to find a place to rest.'],
  ['두루마리 산책', 'A Scroll Walk', 5, 9, 0, 1,
    '화공들이 걸음마다 길을 새로 그려요.', 'Painters draw the road as they walk.'],
  ['새벽 소쿠리', 'Dawn Basket', 3, 6, 2, 0,
    '고양이가 잠든 소쿠리에 아침 햇살이 담겨요.', 'A basket catches sunbeams and a sleeping cat.'],
].map(([ko, en, people, minutes, prop, wing, storyKo, storyEn], id) =>
  ({id, ko, en, people, minutes, prop, wing, storyKo, storyEn}));

export function propName(prop, t) {
  return [
    t('그림자막', 'Screen'),
    t('나무틀', 'Frame'),
    t('수레 무대', 'Cart'),
  ][prop];
}

export function orderOf(items, seed) {
  let state = seed >>> 0;
  const shuffled = items.slice();
  for (let i = items.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((state / 4294967296) * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Different decisions draw from independent random streams. Entering the same
// line-up in a different tap order should not generate a new puzzle.
export function companySeed(seed, ids) {
  return ids.slice().sort((a,b) => a-b)
    .reduce((s, id) => (Math.imul(s, 16777619) ^ (id+1)) >>> 0, seed >>> 0);
}

export function counts(ids) {
  let people = 0, minutes = 0;
  for (const id of ids) {
    people += company[id].people;
    minutes += company[id].minutes;
  }
  return {people, minutes};
}

export function validIds(ids) {
  return Array.isArray(ids) && new Set(ids).size === ids.length &&
    ids.every(id => Number.isInteger(id) && id >= 0 && id < company.length);
}

// The green room seats and allotted stage time have to match the booking.
// Prefer a call with more than one solution so later rounds reflect the cast.
export function audition(seed, level) {
  const count = level + 2;
  const pool = orderOf(company.map(act => act.id), seed).slice(0, count * 2);
  const choices = new Map();
  function append(ids, start) {
    if (ids.length === count) {
      const {people, minutes} = counts(ids);
      const code = people * 100 + minutes;
      if (!choices.has(code)) choices.set(code, {people, minutes, solutions:[]});
      choices.get(code).solutions.push(ids);
      return;
    }
    for (let i = start; i <= pool.length + ids.length - count; i++) {
      append([...ids,pool[i]], i+1);
    }
  }
  append([], 0);
  const grouped = orderOf([...choices.values()], seed ^ 0x25a14c6);
  const goal = grouped.find(g => g.solutions.length > 1 && g.solutions.length <= 4) || grouped[0];
  return {count, pool, ...goal};
}

export function fits(audition, ids) {
  if (!validIds(ids) || ids.length !== audition.count || ids.some(id => !audition.pool.includes(id))) return false;
  const used = counts(ids);
  return used.people === audition.people && used.minutes === audition.minutes;
}

export function castingHint(audition, ids) {
  if (fits(audition, ids)) return null;
  const common = line => ids.filter(id => line.includes(id)).length;
  const best = audition.solutions.reduce((a,b) => common(b) > common(a) ? b : a);
  const remove = ids.find(id => !best.includes(id));
  if (remove != null) return {id:remove, remove:true};
  return {id:best.find(id => !ids.includes(id)), remove:false};
}
