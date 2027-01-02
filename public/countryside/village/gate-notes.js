// What a visitor reads at the entrance of a village: what the thing that stands there is (guardian posts, bird poles, a cairn, the tower of Jeju, the name stone)
// and what the eup, myeon or dong on the card is. General knowledge in our own words, after the Encyclopedia of Korean Culture (E0048619 jangseung, E0030608 sotdae,
// E0038811 cairns, E0021704 bangsatap) and the Local Autonomy Act (article 10: a myeon becomes an eup with 20,000 people or more, the seat of a county with fewer). The name of the eup or myeon and its county are data;
// which village has what is a draw by region (customs.js), so every card says that it is an estimate.
// English: public/i18n/en.json (the key is the Korean sentence).

const SOTDAE = '솟대는 긴 장대 끝에 나무로 깎은 새를 올려 마을 어귀에 세운 것입니다. 새는 대개 오리이고, 풍년과 마을의 평안을 빕니다. 지방에 따라 짐대, 진또배기라고도 부릅니다.';

/** By the kind of customs.js: the accounts of what stands at the entrance */
export const KINDS = {
  guardians: [
    '장승은 마을 어귀에 세워 나쁜 기운과 돌림병이 들지 못하게 막던 사람 얼굴 모양의 기둥입니다. 마을의 경계를 알리고 길을 가리키는 구실도 했습니다.',
    '보통 남녀 한 쌍으로 세우며, 남자 장승에는 천하대장군, 여자 장승에는 지하여장군이라고 가장 흔히 씁니다. 나무 장승은 비바람에 오래 가지 못해 마을 사람들이 몇 해마다 새로 깎아 세웁니다.',
  ],
  birds: [
    SOTDAE,
    '솟대는 음력 정월 대보름 무렵 마을 제사를 지낼 때 새로 세우곤 했습니다. 장승 곁에 함께 세우는 마을도 많습니다.',
  ],
  cairn: [
    '마을 어귀의 돌탑은 막돌을 원뿔 모양으로 쌓은 것으로, 장승이나 솟대처럼 마을로 들어오는 나쁜 기운을 막는다고 믿었습니다. 조탑이라고도 부릅니다.',
    '충북 옥천을 비롯한 금강 상류의 산골 마을에 많이 남아 있고, 음력 정월 대보름 무렵 탑 앞에서 마을 제사인 탑제를 지냅니다.',
  ],
  bangsatap: [
    '방사탑은 제주에서 마을의 한쪽이 허하다고 여긴 곳에 현무암을 쌓아 올린 탑입니다. 나쁜 기운과 재앙을 막는다는 뜻이며 거욱대라고도 부릅니다.',
    '꼭대기에는 새 모양이나 사람 모양의 돌이나 나무를 올립니다.',
  ],
  stone: [
    '마을 표지석은 길가에서 이곳이 어느 고장인지 알리는 돌입니다. 자연석을 세우거나 다듬은 돌을 받침 위에 올립니다.',
    '실제 표지석에는 보통 마을 이름을 새기지만, 자료에 마을 이름이 없어 이 게임에서는 읍면 이름을 적었습니다.',
  ],
};
export const WITH_BIRDS = SOTDAE;

/** By the last letter of the name on the card */
export const AREAS = {
  읍: '읍은 군이나 시에 딸린 행정구역으로, 시가지를 이룬 곳입니다. 면이 읍이 되려면 인구가 2만 명 이상이어야 하지만 군청이 있는 면은 그보다 적어도 읍이 될 수 있고, 그 뒤 인구가 줄어든 읍도 많습니다. 읍 아래에 여러 리가 있고, 리가 곧 마을입니다.',
  면: '면은 군이나 시에 딸린 농어촌의 행정구역입니다. 면 아래에 여러 리가 있고, 리가 곧 마을이며 마을 일은 이장이 맡습니다.',
  동: '동은 시와 구에 딸린 행정구역입니다. 도시에 들어간 옛 농촌 마을은 동 아래의 통으로 묶여 통장이 마을 일을 맡습니다.',
};

export const SOURCE = '읍면과 시군 이름은 행정구역 자료의 값입니다. 어느 마을에 무엇이 서 있는지와 그 모양은 지역별 비율에 따른 추정이고, 실제 조사가 아닙니다.';
export const LABEL = '마을 어귀 살펴보기';
export const TITLE = '마을 어귀';
export const FAILED = '안내문을 불러오지 못했습니다.';

/** Title of the card: the county and the eup or myeon, as the name stone has them */
export const titleOf = m => [m.county, m.town].filter(Boolean).join(' ') || TITLE;

/** The lines of the card for a marker { entrance, birds, town } */
export function reading(m) {
  const lines = [...(KINDS[m.entrance] || [])];
  if (m.entrance === 'guardians' && m.birds) lines.push(WITH_BIRDS);
  const area = AREAS[(m.town || '').slice(-1)];
  if (area) lines.push(area);
  lines.push(SOURCE);
  return lines;
}
