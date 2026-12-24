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
export function awayNote(m) {
  if (!(m?.away > 0)) return null;
  return m.night ? ['🌙 집에 가지 못하고 밖에서 밤을 보냈어요 (집 일과 {0}개 못 함)', [m.away]] : ['🧳 집에 가지 못해 집 일과 {0}개를 못 했어요', [m.away]];
}
