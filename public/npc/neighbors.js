// Called only for nearby street meetings. No timers or population scans.
const pairLimit = 256, newsLimit = 192;
const events = {
  price: ['장바구니 물가가 좀 내렸대요.', '장바구니 물가가 또 올랐대요.'],
  jobs: ['일자리 구하기가 더 어려워졌대요.', '일자리가 좀 늘었대요.'],
  sales: ['가게 매상이 줄었대요.', '가게 매상이 늘었대요.'],
};
function remember(map, key, value, limit) {
  map.delete(key);
  map.set(key, value);
  if (map.size > limit) map.delete(map.keys().next().value);
}
function headline(economy, offset) {
  const keys = Object.keys(events);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[(i + offset) % keys.length];
    const change = economy?.[key];
    if (Number.isFinite(change) && change) return events[key][Number(change > 0)];
  }
  return null;
}
const validId = s => typeof s === 'string' && s.length > 0 && s.length <= 128;
const score = n => Number.isInteger(n) && n >= 0 && n <= 10;
const newBond = () => ({ affinity: 0, fondness: 0, envy: 0, conflict: false, visits: 0 });

const bondKey = (a,b) => JSON.stringify(a < b ? [a,b] : [b,a]);

export function createNeighbors() {
  const bonds = new Map(), news = new Map();
  function meet(a, b, day, region, economy, preview = false) {
    if (!validId(a) || !validId(b) || a === b || !Number.isSafeInteger(day) || !region) return null;
    const key = bondKey(a,b);
    const previous = bonds.get(key);
    // Crossing the same pair repeatedly should not farm trust or quests.
    if (previous?.day === day) return null;
    const bond = previous && previous.day < day ? {...previous} : newBond();
    const recent = who => {
      const item = news.get(who);
      return item && item.region === region.id && day >= item.day && day - item.day <= 3 ? item : null;
    };
    const left = recent(a), right = recent(b);
    // An overheard tip can travel two more streets, never back to its origin.
    const canTell = (from, to, target) => from && from.hops < 2 &&
      from.source !== target && from.text !== to?.text;
    const teller = canTell(left, right, b) ? a : canTell(right, left, a) ? b : null;
    const tip = teller === a ? left : right;
    const update = headline(economy, bond.visits);
    const gap = day - bond.day;
    let lines, action = null, quest = null, topic = 'chat';
    const reconciling = bond.conflict, recalledNews = bond.topic === "news";
    if (bond.conflict) {
      lines = ['지난번에 괜히 서운한 소리를 했네요. 미안해요.', '나도 연락 못 해서 미안했어요. 같이 좀 걸을까요?'];
      bond.conflict = false;
      bond.envy = 0;
      action = 'walk';
    } else if (bond.fondness >= 2 && gap >= 3 && teller && tip.source === teller && tip.day > bond.day) {
      // A friend shared news with a third party first.
      lines = ['다른 사람한테는 먼저 알려 줬다면서요? 나만 몰랐네요.', '요새 통 못 봐서 그랬어요.'];
      if (teller === a) lines.reverse();
      bond.envy = Math.min(10, bond.envy + 2);
      bond.conflict = true;
      bond.affinity = Math.max(0, bond.affinity - 2);
      bond.fondness--;
      topic = 'quarrel';
    } else if (teller && (!update || update === tip.text)) {
      lines = ['이웃한테 들었는데요. ' + tip.text, '그래요? 내가 한번 알아볼게요.'];
      if (teller === b) lines.reverse();
      if (!preview) remember(news, teller === a ? b : a, { ...tip, hops: tip.hops + 1 }, newsLimit);
      topic = 'news';
      quest = region.errand;
    } else if (update && bond.visits % 2 === 0) {
      lines = [update, '그럼 오늘은 동네 가게부터 들러 봐야겠네요.'];
      const item = { text: update, day, source: a, region: region.id, hops: 0 };
      if (!preview) {
        remember(news, a, item, newsLimit);
        remember(news, b, { ...item, hops: 1 }, newsLimit);
      }
      topic = 'news';
      quest = region.errand;
    } else if (!bond.visits) {
      lines = [region.opening, region.reply];
      quest = region.errand;
    } else if (bond.topic === 'news') {
      lines = ['지난번에 들은 동네 소식 기억나요?', '네. 같이 걸으면서 더 얘기해요.'];
      action = 'walk';
    } else if (bond.affinity >= 2 && bond.topic !== 'meal') {
      lines = [region.food + ' 먹으러 갈까요?', '마침 출출했는데 잘됐네요. 같이 가요.'];
      action = 'meal';
    } else {
      lines = [bond.topic === 'meal' ? '지난번에 같이 밥 먹자던 거 기억나요?' : '지난번에 얘기하던 일은 잘돼요?',
        '가는 길에 얘기할게요. 같이 걸어요.'];
      action = 'walk';
    }
    if (!bond.conflict) {
      bond.affinity = Math.min(10, bond.affinity + 1);
      if (action) bond.fondness = Math.min(10, bond.fondness + 1);
    }
    bond.day = day;
    bond.visits++;
    bond.topic = action || topic;
    if (!preview) remember(bonds, key, bond, pairLimit);
    return { lines, action, quest, reconciling, recalledNews };
  }
  function save() {
    const rows = map => Array.from(map, ([key, item]) => [key, { ...item }]);
    return { version: 1, bonds: rows(bonds), news: rows(news) };
  }
  function load(snapshot) {
    bonds.clear();
    news.clear();
    if (snapshot?.version !== 1) return;
    if (Array.isArray(snapshot.bonds)) for (const row of snapshot.bonds.slice(-pairLimit)) {
      if (!Array.isArray(row)) continue;
      const [key, r] = row;
      if (typeof key !== 'string' || key.length > 1600 || !Number.isSafeInteger(r?.day) ||
          !Number.isSafeInteger(r.visits) || r.visits < 1 || typeof r.conflict !== 'boolean' ||
          ![r.affinity, r.fondness, r.envy].every(score) ||
          !['walk', 'meal', 'news', 'quarrel', 'chat'].includes(r.topic)) continue;
      const { day, visits, conflict, affinity, fondness, envy, topic } = r;
      bonds.set(key, { day, visits, conflict, affinity, fondness, envy, topic });
    }
    if (Array.isArray(snapshot.news)) for (const row of snapshot.news.slice(-newsLimit)) {
      if (!Array.isArray(row)) continue;
      const [key, r] = row;
      if (!validId(key) || !Number.isSafeInteger(r?.day) || !validId(r.source) ||
          !validId(r.region) || ![0, 1, 2].includes(r.hops) ||
          !Object.values(events).some(pair => pair.includes(r.text))) continue;
      const { text, day, source, region, hops } = r;
      news.set(key, { text, day, source, region, hops });
    }
  }
  function hasConflict(a,b,day) {
    const row = bonds.get(bondKey(a,b));
    return !!row?.conflict && row.day <= day;
  }
  return { meet, save, load, hasConflict };
}
