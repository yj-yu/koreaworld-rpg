// 여정 안내(J 창 '📖 여정 안내' 탭): 지역 놀이마다 짧은 설명과 키. 숫자는 모두 각 놀이의 데이터,상수에서 받아(facts) 데이터가 바뀌면 같이 바뀜.
// 키는 여기 KEYS 하나: 엽서(Shift+P), 퀴즈(1~보기 수, Esc) 처리기가 이 값을 그대로 씀. J, B, M, /, F2 는 본 게임 키(streamer-shaders.json kMap, src/main.js, public/ui/menu.js)와 같은지 tests/journey-guide.mjs 가 확인.
// 문장은 칸(${})에 숫자만 넣은 한 문장씩이라 번역(public/i18n/en.json)이 문장마다 맞음.

import { MAIL_CITIES, MAIL_DELAY_S } from './friend-mail.js';
export const KEYS = {
  journal: { label: 'J', code: 'KeyJ' },
  search: { label: '/', code: 'Slash' },
  bus: { label: 'B', code: 'KeyB' },
  map: { label: 'M', code: 'KeyM' },
  photo: { label: 'F2', code: 'F2' },
  postcard: { label: 'Shift+P', code: 'KeyP', shift: true },
  taste: { label: 'Shift+T', code: 'KeyT', shift: true },
  hero: { label: 'Shift+R', code: 'KeyR', shift: true },
  haggle: { label: 'Shift+H', code: 'KeyH', shift: true },
  quizSkip: { label: 'Esc', code: 'Escape' },
};
// 단축키 맞춤: 같은 코드, Shift 는 정확히, Ctrl,Cmd,Alt 없이
export const keyIs = (k, e) => e.code === k.code && !!e.shiftKey === !!k.shift && !(e.ctrlKey || e.metaKey || e.altKey);
// 퀴즈 보기 키: Digit1..DigitN 이면 0 부터의 번호, 아니면 null
export const quizPick = (code, n) => { const m = /^Digit([1-9])$/.exec(code || ''); return m && +m[1] <= n ? +m[1] - 1 : null; };
export const quizKeyLabel = n => (n > 1 ? `1~${n}` : '1');

const xp = r => (Array.isArray(r) ? r[0] : r);

// facts → [{ id, title(그림 글자 포함 한 덩이, 번역 한 개), lines: [문장], keys: [[키, 하는 일]] }]
export function buildGuide(f) {
  const K = KEYS, out = [];
  const add = (id, title, lines, keys = []) => out.push({ id, title, lines: lines.filter(Boolean), keys });
  add('stamps', '🧭 도시 도장', [
    `서울 밖 도시 ${f.cities}곳에 들어서면 도착 도장 (+${xp(f.reward.arrive)} XP)`,
    `도시 안 명소 ${f.spots}곳 근처(${f.spotR[0]}~${f.spotR[1]}m)에 가면 발견 도장 (+${xp(f.reward.spot)} XP)`,
    `처음 도착한 도시에서 그 고장 기념품 ${f.souvenirs}가지 중 하나를 받아요`,
  ], [[K.search.label, '장소 검색 (도시나 명소로 바로 가기)'], [K.journal.label, '여정 창 (도장 목록과 다음 발견 표시)']]);
  add('food', '🍜 맛 지도', [
    `광역시 ${f.foodCities}곳 시장,먹거리 골목 ${f.food}곳에 들르면 도장 (+${xp(f.reward.food)} XP)`,
    f.dishes ? `그곳 ${f.tasteR}m 안에서 그 고장 요리를 맛보면 맛보기 기록 (처음 +${xp(f.tasteReward.dish)} XP)` : '',
  ], f.dishes ? [[K.taste.label, '맛보기 (운전 중 제외)']] : []);
  add('rail', '🚄 철도 여행', [`KTX,SRT ${f.railLines}개 노선 역 ${f.railStations}곳: 역으로 순간이동하면 여행 카드가 뜨고 역 근처(${f.railR}m)에서 도장`]);
  add('markets', '🧺 오일장과 야시장', [
    `오일장 ${f.markets}곳은 날짜 끝자리가 맞는 날 ${f.marketHours[0]}시~${f.marketHours[1]}시에 장이 서요`,
    `야시장 ${f.night}곳은 여는 저녁에만 등과 가판이 생겨요`,
    `지역 축제 ${f.fests}개는 실제 달력 기간에만 장식이 생겨요`,
    '장날 노점 가까이에서 걸을 때 흥정 한 번 (기념품 값을 조금 깎아 줘요 / 돈은 그대로)',
  ], [[K.haggle.label, '흥정 (장날 노점 가까이 / 운전 중 제외)']]);
  if (f.review) add('review', '📖 여행 돌아보기', [
    `도장을 모두 합쳐 ${f.review}개 모으면 J 창에 다녀온 도시와 기차 거리와 맛본 음식과 사진과 축제를 돌아보는 카드가 열려요`,
  ]);
  if (f.wx) add('wx', '☔ 날씨 도장', [
    `광역시 ${f.wx}곳에서 게임 날씨가 눈이나 비면 그 도시 첫눈,첫 비를 알려 줘요. 밖에서 ${f.wxNeed / 60}분 걸으면 도시마다 한 번 날씨 도장 (+${xp(f.wxReward)} XP)`,
  ]);
  if (f.bites) add('bites', '🌙 야시장 밤참 길', [
    `주말 밤(금,토,일) 광역시 야시장이 열리면 노점 ${f.bites}곳을 잇는 짧은 길이 미니맵에 점선으로 떠요. 차례로 걸어서 들르면 밤참 도장 (+${xp(f.bitesReward)} XP)`,
  ], [['J', '야시장 밤참 길 카드']]);
  if (f.heroes) add('heroes', '🦸 동네 영웅', [
    `광역시 ${f.heroes}곳마다 지어낸 동네 사람 한 명이 명소를 도는 부탁 ${f.heroSteps}가지를 줘요 (끝내면 도장 +${xp(f.heroReward)} XP)`,
  ], [[K.hero.label, '동네 영웅에게 말 걸기 (걸을 때 곁에서)']]);
  add('mail', '💌 친구 엽서', [
    `게임 한 주에 한 번 다른 광역시 ${MAIL_CITIES.length}곳 가운데 한 곳의 지어낸 친구가 짧은 엽서로 그 도시 명소 하나를 권해요 (게임을 ${MAIL_DELAY_S}초 한 뒤)`,
    'J 창 카드의 엽서 명소로 버튼을 누르면 그 명소로 바로 가요',
  ]);
  add('radio', '📻 지역 라디오', [
    `광역시 ${f.radioCities}곳에 들어서고 ${f.radioDelay}초 뒤 지금 교통,날씨,시간대를 알려 줘요 (도시마다 ${f.radioCool}분에 한 번)`,
  ]);
  add('quiz', '🧠 도시 퀴즈', [
    `도시에 도착하면 가끔 보기 ${f.quizOpts}개짜리 퀴즈가 떠요 (정답 +${xp(f.reward.quiz)} XP이고 틀려도 근거를 알려 줘요)`,
    '여정 창에서 퀴즈를 끄거나 다시 켤 수 있어요',
  ], [[quizKeyLabel(f.quizOpts), '보기 고르기'], [K.quizSkip.label, '퀴즈 넘기기']]);
  add('tours', '🚌 시티 투어', [
    `여정 창에서 고르는 시티 투어: 도시 ${f.tours}곳에 정류장 ${f.tourStops[0]}~${f.tourStops[1]}개짜리 한 바퀴 코스이고 정류장 ${f.tourR}m 안에 들르면 다음 정류장 (+${xp(f.reward.tour)} XP 완주)`,
  ], [[K.map.label, '큰 지도 (다음 정류장 표시)']]);
  add('pass', '🎫 지역 교통 패스', [`광역시 ${f.passCities}곳에서 버스를 ${f.passGoal}번 타면 그 도시 패스 도장`], [[K.bus.label, '버스 타기,내리기 (버스 바로 옆에서)']]);
  add('metro', '🚇 역 수집가', [`지방 도시철도 ${f.metroLines}개 노선 역 ${f.metroStations}곳 출입구 ${f.metroR}m 안을 걸어서 지나면 역 수집`]);
  add('photo', '📸 사진 명소와 엽서', [
    `사진 명소 ${f.photo}곳에서 사진 모드로 둘러보면 사진 도장 (+${xp(f.reward.photo)} XP)`,
    f.scenic ? `지방 도시 명소 ${f.scenic}곳 ${f.sceneR}m 안에서 사진 모드를 켜면 명소 쪽으로 구도를 잡고 엽서 앨범에 담아요 (처음 +${xp(f.sceneReward)} XP)` : '',
    '사진 명소나 정상 또는 지방 도시 명소에서 엽서 한 장을 그림 파일로 내려받아요',
  ], [[K.photo.label, '사진 모드'], [K.postcard.label, '엽서 저장 (운전 중 제외)']]);
  add('views', '🏔️ 정상 전망', [`높은 곳 ${f.views}곳 꼭대기에서 한 바퀴 둘러보면 전망 도장 (+${xp(f.reward.view)} XP)`]);
  add('sun', '🌅 해돋이,해넘이', [`해돋이,해넘이 명소 ${f.sun}곳에서 해 뜰 때나 질 때 해 쪽을 ${f.sunHold}초 바라보면 도장 (+${xp(f.reward.sun)} XP)`]);
  add('legends', '📍 숨은 명소 핀', [`광역시 미니맵의 작은 핀 ${f.legends}곳: 가까이 가면 +${xp(f.legendReward.pin)} XP`]);
  add('week', '📅 주간 지역 도전', [
    `실제 한 주마다 과제 ${f.weekPool}가지 중 ${f.weekPick}개가 나와요 (과제 +${xp(f.weekReward.task)} XP이고 모두 끝내면 +${xp(f.weekReward.all)} XP)`,
    '월요일 0시(한국 시간)에 새 과제로 바뀌어요',
  ]);
  add('save', '💾 여정 저장 코드', [
    '여정 창에서 코드를 복사해 다른 브라우저의 여정 창에 붙여 넣으면 합치거나 덮어써요',
    '코드는 이 컴퓨터 안에서만 만들고 읽어요 (서버로 보내지 않아요)',
  ]);
  add('toasts', '🔔 여정 알림', ['여정 창에서 알림을 모두 또는 조용히(도장만) 또는 끔으로 바꿀 수 있어요']);
  return out;
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// 카드 설명 HTML: 문장마다 한 줄(<span> 안 한 문장), 키는 <kbd>키</kbd> 다음 <span>하는 일</span>
export const sectionHtml = s => s.lines.map(t => `<span>${esc(t)}</span>`).join('<br>')
  + (s.keys.length ? '<br>' + s.keys.map(([k, w]) => `<kbd>${esc(k)}</kbd> <span>${esc(w)}</span>`).join(' ') : '');
