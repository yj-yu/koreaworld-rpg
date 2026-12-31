// East wing, facing east from the Open Plaza. In the room, -Z points east.
// Museum plans: https://www.museum.go.kr/MUSEUM/contents/M0804030000.do
// Public hours: https://www.museum.go.kr/MUSEUM/contents/M0101000000.do
// Group adjacent rooms by collection. Individual rooms are listed in seoul/collection.js.
import { wings } from './seoul/collection.js';

export const seoul = {
  id: 'seoul', roomCount: wings.flat(2).length + 1, ko: '국립중앙박물관',
  gate: { x: 174.8, z: 4720.2, yaw: -1.627 },
  hours: [9.5, 17.5], evenings: [3, 6], last: .5,
  rest: { nth: { months: [3, 6, 9, 12], n: 1, week: 1 } },
  welcome: '으뜸홀입니다. 정면은 역사의 길, 양쪽 계단은 2층으로 이어집니다.',
  interior: () => import('./seoul/hall.js'),
  halls: [
    { ko: '역사의 길', text: '으뜸홀에서 동쪽으로 걸으면 경천사 십층석탑을 만납니다.', show: [
      { ko: '경천사 십층석탑', era: '고려 1348년', dims: [['높이', 1350]], rank: '국보', text: '대리석으로 만든 탑입니다. 아래 세 층과 위 일곱 층의 평면이 다릅니다.' },
    ] },
    { ko: '선사 고대관', text: '토기의 형태와 신라 금관의 장식에서 생활과 의례의 흔적을 찾아보세요.' },
    { ko: '중세 근세관', text: '고려와 조선의 도자기에서 유약과 형태의 변화를 살펴보세요.' },
    { ko: '서화관', text: '먹의 농담과 여백이 산의 원근을 어떻게 나타내는지 살펴보세요.' },
    { ko: '기증관', text: '수집가들의 기증으로 남은 문화유산을 소개하는 공간입니다.' },
    { ko: '사유의 방', text: '어두운 통로 안쪽에 두 반가사유상이 나란히 앉아 있습니다.', show: [
      { ko: '금동반가사유상 (6세기 후반)', era: '삼국시대', dims: [['높이', 81.5]], rank: '국보', text: '높은 관 아래로 오른손 손가락이 뺨에 살짝 닿습니다.' },
      { ko: '금동반가사유상 (7세기 전반)', era: '삼국시대', dims: [['높이', 90.8]], rank: '국보', text: '세 봉우리 모양의 관과 아래로 흐르는 옷주름을 살펴보세요.' },
    ] },
    { ko: '조각 공예관', text: '청자의 맑은 빛깔과 백자의 부드러운 곡선을 비교해 보세요.' },
    { ko: '세계문화관', text: '서로 다른 지역의 조각과 그릇에서 재료와 기법의 차이를 살펴보세요.' },
  ],
};
for (const hall of seoul.halls) hall.show ??= [];
