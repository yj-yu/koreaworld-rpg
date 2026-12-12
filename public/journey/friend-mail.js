// 친구 엽서 (DOM 없음, node 테스트 가능): 게임 주(KST ISO 주, 주간 도전과 같은 주)마다 한 번, 다른 광역시에 사는 지어낸 친구(이름 없음, 실제 인물 아님)가
// 짧은 엽서로 그 도시 명소 하나를 권함. 엽서는 게임을 MAIL_DELAY_S 초 한 뒤(불러오자마자가 아니라 깜짝), 지금 있는 도시가 아닌 광역시에서 옴.
// 명소: 그 도시 숨은 명소(city-data spots) 가운데 아직 도장 안 찍은 것 먼저, 주 번호로 고름(무작위 없음, 같은 주엔 같은 엽서)
// saved.mail = { week, city, spot(명소 id), name, msg, at }
export const MAIL_CITIES = ['부산', '대구', '인천', '광주', '대전', '울산'];
export const MAIL_DELAY_S = 90;
// 도시마다 [서명 아이콘, 엽서 문장 둘(쉼표 없음, 반말 아닌 친근한 말)]
export const MAIL_FRIENDS = {
  부산: ['🌊', ['요즘 바닷바람이 참 좋아요. 시간 나면 여기 들러 봐요!', '부산은 걷기 좋은 날씨예요. 같이 바다 보러 가요!']],
  대구: ['🍎', ['대구 골목은 걸을수록 재미있어요. 여기 꼭 가 봐요!', '맛있는 것 많이 먹고 가요. 여기부터 들러 봐요!']],
  인천: ['⚓', ['항구 쪽 노을이 예뻐요. 여기 한번 와 봐요!', '인천은 볼거리가 가까이 모여 있어요. 여기부터 가 봐요!']],
  광주: ['🎨', ['광주는 거리마다 이야기가 있어요. 여기 들러 봐요!', '천천히 걷기 좋은 동네예요. 여기 꼭 가 봐요!']],
  대전: ['🔬', ['대전은 오가는 길에 들르기 좋아요. 여기 한번 가 봐요!', '조용히 걷기 좋은 곳을 찾았어요. 여기 와 봐요!']],
  울산: ['🐋', ['울산은 강도 바다도 가까워요. 여기 들러 봐요!', '산책하기 좋은 계절이에요. 여기 꼭 가 봐요!']],
};

// cities: [{ id, spots: [{ id, name, x, z }] }], stamped(spotId) → bool
export function pickMail(week, here, cities, stamped = () => false) {
  const n = Number.isFinite(week) ? Math.abs(Math.trunc(week)) : 0;
  const order = MAIL_CITIES.filter(c => c !== here && cities.some(q => q.id === c && q.spots?.length));
  if (!order.length) return null;
  const city = order[n % order.length], c = cities.find(q => q.id === city), [icon, msgs] = MAIL_FRIENDS[city];
  const fresh = c.spots.filter(s => !stamped(s.id)), pool = fresh.length ? fresh : c.spots, s = pool[n % pool.length];
  return { city, icon, msg: msgs[n % msgs.length], spot: s.id, name: s.name, x: s.x, z: s.z };
}

export function createFriendMail(saved) {
  const ok = v => v && typeof v === 'object' && !Array.isArray(v) && typeof v.week === 'string';
  if (saved.mail != null && !ok(saved.mail)) saved.mail = null;
  // 이번 주 엽서가 아직이고 세션 시간이 됐으면 새 엽서(저장), 아니면 null
  function due(wk, playedS, here, cities, stamped, now = Date.now()) {
    if (playedS < MAIL_DELAY_S || saved.mail?.week === wk.key) return null;
    const p = pickMail(wk.week, here, cities, stamped); if (!p) return null;
    saved.mail = { week: wk.key, city: p.city, spot: p.spot, name: p.name, msg: p.msg, at: now };
    return { ...p };
  }
  return { due, get last() { return saved.mail || null; } };
}
