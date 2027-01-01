import { put, heading } from './paper.js';

// The search revisits the scene after the report. Each stop recovers part
// of the opening incident, irrespective of which ending the player saw.
const notes = {
  bicycle: ["열쇠의 번호표", "바구니에 걸린 실", "담벼락의 바퀴 자국", "두 번 울린 종소리"],
  ticket: ["바닥에 남은 반쪽 표", "고장 난 개찰기", "별 모양 종잇조각", "손으로 자른 단면"],
  thermos: ["빈 뚜껑", "벤치의 둥근 물기", "컵에 남은 생강 향", "햇빛에 반짝인 병"],
  parcel: ["구겨진 종이 테이프", "선반에 남은 네모난 자리", "테이프에 붙은 초록 실", "바람에 날리는 실의 영상"],
  kite: ["담장에 걸린 꼬리", "끊어진 연줄 끝", "공터의 붉은 종잇조각", "바람이 멎은 순간의 사진"],
  photo: ["빈 액자", "뒤집힌 사진", "연필로 눌러 쓴 날짜", "유리에 비친 손"],
  milk: ["수레의 빈 칸", "마른 우유 자국", "병에 찍힌 파란 고리", "병이 부딪힌 소리"],
  radio: ["창가의 둥근 자국", "먼지 사이의 손자국", "창문에 비친 안테나", "중간에 끊긴 시보 녹음"],
  ball: ["벽돌 틈의 먼지", "빠져나온 실밥", "초승달 모양 자국", "공이 한 번 튄 소리"],
  lantern: ["매달린 전구", "종이등을 묶던 끈", "축제 길에 떨어진 종이", "바스락거리는 소리"],
  apron: ["빈 옷걸이", "줄무늬 천 조각", "옷걸이에 남은 밀가루", "옷걸이가 흔들린 소리"],
  map: ["게시판의 자석", "종이 모서리 자국", "손으로 그린 골목 선", "지도가 접히는 소리"],
};

export function journal(log, { s, word, tr }, state) {
  log.replaceChildren();
  if (!s.solved || !state.mask) return;
  heading(log, word('sweepTaken'));
  for (const [i, note] of notes[s.file.id].entries()) {
    if (state.mask & (1 << i)) put(log, 'p', '+' + (i + 2) + '  ' + tr(note));
  }
  if (state.complete) {
    put(log, 'p', tr(s.sites[s.timeline[s.slot].place][1]), 'rw-tip');
  }
}
