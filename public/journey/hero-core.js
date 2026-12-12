// 동네 영웅 (DOM 없음, node 테스트 가능): 광역시마다 지어낸 흔한 동네 사람 한 명(시장 할머니, 포구 어부, 택시 기사님, 정원 지킴이. 이름 없음, 실제 인물 아님)이
// 그 도시 명소를 도는 작은 부탁 세 가지를 차례로 줌. 영웅 곁(HERO_R)에서 Shift+R 로 말을 걸면 시작, 부탁 장소(STEP_R 안)에 걸어서 닿으면 다음 부탁,
// 세 번째를 끝내면 그 도시 '동네 영웅 도장'. 자리는 모두 이미 있는 자료의 이름으로 가리킴(spot: city-data 명소, legend: legend-data 동네 이야기,
// food: food-data 맛 지도 시장): 새 좌표를 지어내지 않음. 부탁 글은 존댓말 한 문장, 쉼표 없음(영어 번역이 ', ' 에서 나뉨), 돈,지갑 이야기 없음
export const HERO_R = 25, STEP_R = 60, STEPS = 3, HERO_REWARD = { step: [20, 0], done: [120, 1500] };
// 키는 여정 안내 KEYS.hero(Shift+R, guide-core.js)
// [도시, 그림 글자, 누구(역할), 첫 인사, 시작 자리, [[종류, 이름, 부탁] x3], 몸 색]
export const HEROES = [
  ['부산', '🎣', '민락 포구 어부 할아버지', '바다 바람 좋은 날인데 부탁 하나 들어 주실래요?', ['legend', '민락 포구 어선'], [
    ['spot', '부산 광안리', '광안리 횟집 골목에 갓 잡은 생선 한 상자 전해 주기'],
    ['spot', '부산 해운대해수욕장', '해운대 바닷가에서 그물 고칠 실 한 타래 받아 오기'],
    ['legend', '민락 포구 어선', '포구로 돌아와 할아버지께 실 전해 드리기'],
  ], 0x2f5d8a],
  ['대구', '👵', '서문시장 할머니', '시장 구경 온 김에 심부름 하나 해 줄 수 있어요?', ['food', '서문시장'], [
    ['spot', '대구 동성로', '동성로 옷 가게에서 일하는 손녀에게 따뜻한 떡 전해 주기'],
    ['legend', '반월당 환승역 출입구', '반월당역 앞에서 기다리는 단골에게 반찬 통 전해 주기'],
    ['food', '서문시장', '시장으로 돌아와 할머니께 빈 통 돌려드리기'],
  ], 0x8a3f5d],
  ['인천', '🚕', '차이나타운 택시 기사님', '길 잘 아시는 분 같은데 부탁 하나 드려도 될까요?', ['spot', '인천 차이나타운'], [
    ['food', '신포시장', '손님이 두고 내린 장바구니를 신포시장 가게에 돌려주기'],
    ['food', '연안부두 어시장', '연안부두 어시장에서 기사님 점심 도시락 받아 오기'],
    ['spot', '인천 차이나타운', '차이나타운 택시 승강장으로 도시락 가져다드리기'],
  ], 0xc9a227],
  ['광주', '👵', '대인시장 할머니', '손이 모자라서 그런데 좀 도와줄래요?', ['food', '대인시장'], [
    ['spot', '광주 국립아시아문화전당', '문화전당 앞에서 공연 준비하는 손자에게 김밥 전해 주기'],
    ['food', '남광주시장', '남광주시장 생선 가게에서 할머니 몫 생선 받아 오기'],
    ['food', '대인시장', '대인시장으로 돌아와 할머니께 생선 전해 드리기'],
  ], 0x5d8a3f],
  ['대전', '🚕', '대전역 택시 기사님', '가는 길에 부탁 하나만 드려도 될까요?', ['spot', '대전역 KTX'], [
    ['food', '대전 중앙시장', '손님이 두고 간 우산을 중앙시장 가게에 돌려주기'],
    ['spot', '중앙로역', '중앙로역 앞에서 기다리는 손님에게 두고 내린 모자 전해 주기'],
    ['spot', '대전역 KTX', '역 택시 승강장으로 돌아와 기사님께 소식 전하기'],
  ], 0xc9a227],
  ['울산', '🌳', '태화강 정원 지킴이 아저씨', '꽃이 한창인데 정원 일 좀 거들어 줄래요?', ['spot', '울산 태화강 국가정원'], [
    ['legend', '태화강 강변길', '강변길 산책하는 이웃 어르신께 꽃씨 한 봉지 전해 주기'],
    ['food', '태화시장', '태화시장 모종 가게에서 정원에 심을 모종 받아 오기'],
    ['spot', '울산 태화강 국가정원', '정원으로 돌아와 아저씨께 모종 전해 드리기'],
  ], 0x3f7d4a],
];
export const THANKS = '도와주셔서 정말 고마워요';

// place(kind, name) → { x, z } 또는 null. 하나라도 못 찾으면 그 영웅은 뺌(자료가 바뀌면 테스트가 잡음)
export function resolveHeroes(place, list = HEROES) {
  const out = [];
  for (const [city, icon, who, hello, at, steps, color] of list) {
    const p = place(...at), st = steps.map(([kind, name, task]) => ({ kind, name, task, ...place(kind, name) }));
    if (!p || st.some(s => !Number.isFinite(s.x))) continue;
    out.push({ city, icon, who, hello, color, x: p.x, z: p.z, steps: st });
  }
  return out;
}

// saved.hero = { [도시]: 끝낸 부탁 수 0..STEPS } (없음 = 아직 말 안 걺, STEPS = 도장)
export function createHeroes(saved, heroes) {
  if (!saved.hero || typeof saved.hero !== 'object' || Array.isArray(saved.hero)) saved.hero = {};
  const S = saved.hero, d = (a, x, z) => Math.hypot(a.x - x, a.z - z);
  const state = city => (Number.isInteger(S[city]) ? Math.max(0, Math.min(STEPS, S[city])) : null);
  const near = (x, z, r = HERO_R) => heroes.find(h => d(h, x, z) <= r) || null;
  // 말 걸기: { start } 처음, { remind, step } 하는 중, { done } 끝냄
  function talk(h) {
    const k = state(h.city);
    if (k == null) { S[h.city] = 0; return { start: true, step: h.steps[0], k: 0, h }; }
    if (k < STEPS) return { remind: true, step: h.steps[k], k, h };
    return { done: true, h };
  }
  // 걸어서 부탁 장소에 닿으면 다음으로. 돌려줌 [{ h, k(끝낸 수), next(다음 부탁 또는 null), done }]
  function tick(x, z) {
    const out = [];
    for (const h of heroes) {
      const k = state(h.city);
      if (k == null || k >= STEPS) continue;
      const s = h.steps[k];
      if (d(s, x, z) > STEP_R) continue;
      S[h.city] = k + 1;
      out.push({ h, k: k + 1, did: s, next: h.steps[k + 1] || null, done: k + 1 === STEPS });
    }
    return out;
  }
  const progress = () => ({ got: heroes.filter(h => state(h.city) === STEPS).length, n: heroes.length });
  return { heroes, state, near, talk, tick, progress, get saved() { return S; } };
}
