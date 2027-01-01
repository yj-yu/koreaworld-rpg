// 28차 비평: 시간 넘기기(npc-ui.js skipBand)가 몸이 집에서 9.5 km(성남 일터 앞), 327 km(부산역) 떨어져 있어도
//   집밥, 아침 씻기, 가족과 아침 이야기, '집에서 쉬기'를 쌓고 배고픔을 100으로 채웠다. 넘기는 동안 몸은 그 자리에 있다
//   (끝날 때 450 m 안에서만 옮김). 그래서 집 80 m 밖이면 집에서만 하는 칸(집에서 쉬기와 잠, 집밥)과 아침 일과는 하지 않은 것으로 두고,
//   요약에 한 줄로 알린다 ('집에 가지 못해 ...', 밤을 넘겼으면 '밖에서 밤을 보냈어요'). 밖에서 사 먹는 칸(외식, 카페, 장보기)과 일은 그대로.
//   집 밖에서는 끼니때 집밥을 차리지 않으므로 사 먹은 끼니가 없으면 배고픔은 줄기만 한다 (단순화: 넘기는 동안 집으로 가는 길은 풀지 않는다)
export const HOME_R = 80;
/** 몸(px, pz)이 집 둘레(80 m) 밖인지. 집 자리를 모르면 밖으로 보지 않는다 (예전처럼) */
export const isAway = (home, px, pz, toX, toZ) => !!home && Math.hypot(toX(home.lon) - px, toZ(home.lat) - pz) > HOME_R;
/** 집에서만 하는 칸: 집에서 쉬기(잠, 낮잠 포함)와 집밥 */
export const homeBound = (row, homeMealSlot) => !!row && (row[2] === 'home_rest' || !!homeMealSlot(row));
/** 넘기는 동안 이 칸을 화면 밖에서 마친 것으로 칠지 */
export const skipCredits = (row, away, homeMealSlot) => !(away && homeBound(row, homeMealSlot));
/** 요약에 붙일 한 줄 [한국어 틀, 값] 또는 null. m.away: 못 한 집 칸 수, m.night: 잠 칸을 밖에서 넘김 */
//   29차: m.stay 찜질방 값(원), m.rough 돈이 없어 밖에서 지새움. 밤을 넘겼으면 집 칸 수와 관계없이 밤 줄
export function awayNote(m) {
  if (!(m?.away > 0) && !m?.night) return null;
  const a = m.away || 0;
  if (m.night && m.stay > 0) return ['🌙 집에 가지 못하고 근처 찜질방에서 밤을 보냈어요 {1}원 (집 일과 {0}개 못 함)', [a, m.stay.toLocaleString()]];
  if (m.night && m.rough) return ['🌙 돈이 모자라 집 밖에서 밤을 지새웠어요 (집 일과 {0}개 못 함)', [a]];
  return m.night ? ['🌙 집에 가지 못하고 밖에서 밤을 보냈어요 (집 일과 {0}개 못 함)', [a]] : ['🧳 집에 가지 못해 집 일과 {0}개를 못 했어요', [a]];
}
// 29차 비평: 생활권 밖(부산역 329 km, 일터 앞 9 km)에서 밤을 넘기면 욕구 다섯 개가 모두 0이 되고 HUD는 '일정 멈춤' 한 줄뿐이었다.
//   넘기는 동안 몸은 그 자리에 있으니 실제 사람처럼 끼니때 근처에서 사 먹고(지갑에서, 요약에), 밤에는 근처 찜질방에서 잔다
//   (씻기 포함, 지갑이 모자라면 밖에서 밤을 지새워 에너지가 절반만 찬다). 값은 모형 추정 (동네 식당 한 끼, 찜질방 하룻밤)
export const EAT_OUT = 9000, STAY = 15000, MEALS = [8, 12.5, 18.5];
const ago = (a, b) => (a - b + 24) % 24;
/** 집 밖 끼니로 셀 예정 칸: 밖에서 사 먹는 칸(lunch_local, 일터 점심과 저녁)만. 집밥 칸은 집 밖에서 하지 않는다 */
export function awayPlanned(plan, t, homeMealSlot) {
  if (t === 12.5) return !!plan?.some(r => !homeMealSlot(r) && (r[6] === 'work_lunch' || r[2] === 'lunch_local' && r[0] < 16 && r[6] === 'lunch_local'));
  if (t === 18.5) return !!plan?.some(r => !homeMealSlot(r) && (r[6] === 'work_dinner' || r[2] === 'lunch_local' && r[0] >= 16 && r[6] === 'lunch_local'));
  return false;
}
/**
 * 집 밖에서 넘기는 15분 칸 하나에 할 일. s: { ph(지난 칸 시각), h, sleeping, woke(방금 깸), ate(마지막 끼니 시각), won(지갑), stay(오늘 밤 잔 자리 {at}), planned(t) }
 * 돌려줌: [{ eat: 끼니 시각, price }] (price 0이면 돈이 없어 거름), [{ stay: 값 }] (0이면 밖에서 지새움)
 */
export function awayActs(s) {
  const out = [];
  let won = s.won ?? 0, ate = s.ate;
  if (s.sleeping) {
    if (!(s.stay && ago(s.h, s.stay.at) < 14)) out.push({ stay: won >= STAY ? STAY : 0 });
    return out;
  }
  const fed = at => ate != null && ago(at, ate) < 3;
  const buy = t => { const p = won >= EAT_OUT ? EAT_OUT : 0; won -= p; if (p) ate = t; out.push({ eat: t, price: p }); };
  if (s.woke && !fed(s.h)) buy(s.h);
  const span = ago(s.h, s.ph ?? s.h);
  for (const t of MEALS) if (ago(t, s.ph ?? s.h) < span && !s.planned?.(t) && !fed(t)) buy(t);
  return out;
}
/** 집으로 가는 길 (모형 추정): 150 km 넘으면 KTX, 40 km 넘으면 시외버스, 그 안은 지하철과 버스. [수단, 시간(분)] */
export function homeTrip(km) {
  if (km >= 150) return ['ktx', Math.round((.45 + km / 150) * 60 / 5) * 5];
  if (km >= 40) return ['bus', Math.round((.5 + km / 70) * 60 / 5) * 5];
  return ['metro', Math.round((.25 + km / 22) * 60 / 5) * 5];
}
const TRIP = { ktx: ['🚄', '집으로: KTX 약 {0}'], bus: ['🚌', '집으로: 시외버스 약 {0}'], metro: ['🚇', '집으로: 지하철, 버스 약 {0}'] };
/** 걸리는 시간 글 (en: 영어 화면). 틀 키를 따로 두지 않는다 ('{0}분' 같은 짧은 틀은 다른 글에 잘못 맞는다) */
export const durText = (m, en) => { const h = Math.floor(m / 60), r = m % 60; return en ? [h && h + ' h', r && r + ' min'].filter(Boolean).join(' ') : [h && h + '시간', r && r + '분'].filter(Boolean).join(' '); };
/**
 * 생활권 밖 HUD 목표 줄에 쓸 할 일 하나: 배고프면(또는 끼니때) 근처 식당과 거리, 아니면 집으로 가는 수단과 시간.
 * o: { hun, h, km, eat: { label, d } | null, en }. 돌려줌 { kind, icon, tpl, args, label?, d }
 */
export function awayTask(o) {
  const mealTime = MEALS.some(t => ago(o.h, t - .5) < 1.5);
  if (o.eat && (o.hun < 45 || mealTime && o.hun < 70)) return { kind: 'eat', icon: '🍜', tpl: '근처에서 식사', args: [], label: o.eat.label, d: o.eat.d };
  const [mode, min] = homeTrip(o.km), [icon, tpl] = TRIP[mode];
  return { kind: mode, icon, tpl, args: [durText(min, o.en)], d: Math.round(o.km * 1000) };
}
/** 욕구가 20 아래로 떨어졌을 때 한 번 띄울 말 (가장 낮은 욕구 하나). n: { hun, ene, fun, soc, hyg } */
export const LOW_TIP = { hun: '🍙 배가 고파요. 근처 식당에서 사 먹어요', ene: '⚡ 졸려요. 근처 찜질방이나 숙소에서 쉬어요', fun: '🎈 심심해요. 근처 공원이나 노래방에 가 보세요', soc: '💬 외로워요. 가족이나 친구에게 전화해 보세요', hyg: '🫧 씻고 싶어요. 근처 목욕탕이나 찜질방에 가 보세요' };
export function lowNeed(n) {
  let k = null;
  for (const x in LOW_TIP) if (Number.isFinite(n?.[x]) && n[x] < 20 && (k == null || n[x] < n[k])) k = x;
  return k;
}
// 31차 비평: 집에서 1.1 km(74세 시민)인데 밤마다 '집에 가지 못하고 근처 찜질방에서' 15,000원을 냈다. 실제 사람은 그 거리면 집에 가서 잔다.
//   넘기는 동안 집으로 돌아갈 수 있으면(도시 안 3 km 안, 또는 생활권 40 km 안에서 걷기나 지하철, 버스로 넘기는 시간 안에 닿으면)
//   가는 시간만큼 지난 뒤부터는 집에 있는 것으로 보고 집에서 잔다 (숙박비 0원). 찜질방은 생활권 밖(40 km 넘게)에서만.
//   걷기는 1.5 km까지 (시속 4.8 km), 그 너머는 homeTrip의 지하철, 버스 (모형 추정). 요금은 지하철 기본요금 카드 1,550원(2025년 6월 서울),
//   65세 이상은 지하철 무임 (도시철도 경로 우대, 버스는 유료지만 단순화로 같은 값)
export const GO_HOME_KM = 3, WALK_HOME_KM = 1.5, LIFE_KM = 40, FARE = 1550;
/** 넘기는 동안 집으로 돌아가는 길 { mode, min, fare } 또는 null(그 자리에 남음). km: 집까지, skipH: 넘기는 시간, age */
export function goHome(km, skipH, age) {
  if (!(km > HOME_R / 1000) || !(km < LIFE_KM)) return null;
  const walk = km <= WALK_HOME_KM, [mode, min] = walk ? ['walk', Math.max(5, Math.round(km / 4.8 * 60 / 5) * 5)] : homeTrip(km);
  if (km > GO_HOME_KM && !(min / 60 <= skipH)) return null;
  return { mode, min, fare: walk || +age >= 65 ? 0 : FARE };
}
/** 집으로 돌아갔을 때 요약 한 줄 [한국어 틀, 값]. t.dur: 걸린 시간 글 (durText) */
export function homeNote(t) {
  if (!t) return null;
  if (t.mode === 'walk') return ['🏠 걸어서 집에 돌아갔어요 (약 {0})', [t.dur]];
  return t.fare > 0 ? ['🏠 지하철, 버스로 집에 돌아갔어요 (약 {0}, {1}원)', [t.dur, t.fare.toLocaleString()]] : ['🏠 지하철, 버스로 집에 돌아갔어요 (약 {0}, 경로 우대 무임)', [t.dur]];
}
