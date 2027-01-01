import { regionalStoryTopic } from './regional-story-topics.js';

// Fictional conversations, not local business listings or historical claims.
// Place names and estimated 500 m assignments come from the population window.
// No district table, geocoder, per-resident cache or extra asset request.
const local = {
  서울: ['제본공', '잔치국수', '다 읽은 책에 표지를 새로 씌워 볼까요?', '좋아요. 손때 묻은 책갈피는 그대로 두세요.', '책방에 표지 견본 전하기'],
  경기: ['재봉사', '비빔국수', '출근길에 맡긴 바지, 기장 좀 더 줄일까요?', '자전거 탈 때 체인에 안 걸릴 만큼만요.', '수선집에 옷핀 돌려주기'],
  강원: ['밭농부', '감자전', '감자 캐고 나니 자잘한 게 한 소쿠리나 남았어요.', '씻어서 쪄 놓으면 아이들이 오가며 집어 먹겠네요.', '이웃집에 감자 나누기'],
  충북: ['과수원 일꾼', '올갱이국', '사과 솎는 일 끝나셨어유?', '아직 멀었어유. 내일은 사다리도 하나 더 가져가야겠어유.', '과수원에 작업 장갑 전하기'],
  충남: ['곡물 상인', '칼국수', '콩 한 되만 따로 담아 주실래유?', '그럼유. 볶아 드실 거면 작은 알로 골라 드릴게유.', '곡물 가게에 빈 자루 전하기'],
  전북: ['반찬 가게 주인', '비빔밥', '오늘 나물은 따로 무쳐 둘까요?', '그라지요. 애들 먹을 건 고춧가루 빼고요.', '반찬 가게에 찬통 돌려주기'],
  전남: ['건어물 상인', '김밥', '김 한 톳 사서 반씩 나눌까요?', '좋지라. 제 몫은 굽지 말고 그냥 주셔요.', '이웃집에 마른김 전하기'],
  경북: ['방앗간 주인', '수제비', '들깨 다 말렸니껴?', '예. 기름 짜고 남은 깻묵도 챙겨 주이소.', '방앗간에 들깨 맡기기'],
  경남: ['국수 가게 주인', '국수', '잔치에 쓸 국수는 몇 묶음이면 되겠노?', '손님이 더 온다 카니 두 묶음 더 챙겨 주이소.', '잔칫집에 국수 전하기'],
  제주: ['과일 상인', '고기국수', '귤 상자에 편지도 같이 넣어 줄 수 이수과?', '그럼요. 젖지 않게 봉투에 한 번 더 싸 둘게요.', '과일 가게에 편지 전하기'],
  부산: ['어묵 가게 주인', '어묵', '어묵은 납작한 걸로만 담아 드릴까예?', '예. 꼬치에 꿰서 식구들하고 묵을라꼬요.', '어묵 가게에 꼬치 묶음 전하기'],
  대구: ['원단 상인', '납작만두', '앞치마 만들 천은 골랐나?', '주머니도 달아야 되니까 한 자만 더 잘라 도.', '수선집에 원단 전하기'],
  인천: ['배송 기사', '쫄면', '섬으로 보낼 짐은 따로 묶어 두셨어요?', '네. 젖으면 안 되는 건 안쪽에 넣었어요.', '배송 기사에게 포장 끈 전하기'],
  광주: ['인쇄공', '주먹밥', '동네 전시회 초대장 색이 잘 나왔네요.', '그라지요? 그림 그린 분께 먼저 보여 드리려고요.', '화실에 초대장 견본 전하기'],
  대전: ['제빵사', '칼국수', '빵 굽는 냄새가 나길래 들렀어요.', '갓 구운 건 뜨거우니 종이봉투를 열어 두세요.', '빵집에 종이봉투 전하기'],
  울산: ['용접공', '국밥', '교대 전에 보안면 점검했나?', '응. 유리 갈아 끼우고 동료 것도 같이 봤다.', '작업장에 예비 장갑 전하기'],
  세종: ['조경사', '잔치국수', '화단에 심을 모종이 더 필요해요?', '네. 그늘 쪽은 다른 꽃으로 채워 볼까 해요.', '화단에 모종 전하기'],
};

// A radius can straddle a city line (e.g. Suwon and Yongin). Preserve the
// original centre story only in the city it describes when a unit is known.
const centres = {
  busan:'부산', daegu:'대구', incheon:'인천', gwangju:'광주',
  daejeon:'대전', ulsan:'울산', sejong:'세종', jeju:'제주 제주시',
  suwon:'경기 수원시', gangneung:'강원 강릉시', cheongju:'충북 청주시',
  gongju:'충남 공주시', jeonju:'전북 전주시', mokpo:'전남 목포시',
  andong:'경북 안동시', tongyeong:'경남 통영시',
};

const shared = [
  ['자전거 정비사', '김밥', '장 보러 갈 때 자전거에 짐 싣기 힘드시죠?', '맞아요. 뒤에 바구니 하나만 달아 주세요.', '자전거 가게에 바구니 전하기'],
  ['세탁소 주인', '국수', '세탁 맡긴 옷 주머니에서 사진이 나왔어요.', '어머, 한참 찾았는데! 잘 챙겨 주셔서 고마워요.', '세탁소에 사진 봉투 전하기'],
  ['도서관 사서', '비빔밥', '같이 읽기로 한 책, 어느 쪽까지 읽었어요?', '끝까지 읽었어요. 결말은 다음 모임까지 비밀이에요.', '독서 모임에 책 전하기'],
  ['떡집 주인', '떡국', '가래떡 썰어 드릴까요?', '절반만요. 나머지는 구워서 꿀에 찍어 먹으려고요.', '떡집에 빈 쟁반 돌려주기'],
];

export function districtStory(population, x, z, day, seed, centre, dongOf, ll) {
  if (!population?.idx) return centre ?? null;
  const r = population.region;
  // Seoul's nearest-dong lookup can return a name far outside its coverage
  // during population swaps. Never project a Seoul address onto another city.
  if (!r && !(ll?.[0] >= 37.41 && ll[0] <= 37.72 && ll[1] >= 126.75 && ll[1] <= 127.2))
    return centre ?? null;
  const c = population.idx.get(Math.floor(x / 500) + ',' + Math.floor(z / 500));
  if (c === undefined) return centre ?? null;
  const place = r ? r.places[r.unitOf[c]] : dongOf?.(c);
  const prov = r ? place?.prov : '서울';
  const unit = r ? place?.name : place?.gu;
  if (!unit || !Object.prototype.hasOwnProperty.call(local,prov)) return null;
  const label = prov + ' ' + unit;
  const id = 'district:' + label;
  const name = prov === '세종' ? unit : label;
  if (centre && (centres[centre.id] === prov || centres[centre.id] === label)) {
    return {...centre, id, name};
  }
  // Stable over replay and speaker order. Alternate regional scenes with
  // everyday topics so neighbouring pairs need not tell the same story.
  const slot = ((seed ^ Math.imul(day,31)) >>> 0) % 8;
  const [work, food, opening, reply, errand] = slot < 4 ? regionalStoryTopic(prov,slot) || local[prov] : shared[slot - 4];
  return {id, name, work, food, opening, reply, errand};
}