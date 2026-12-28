// Local highlights chosen from the same, road-checked candidate pool as the automatic picks.
// A null outgoing name fills an empty slot. Detect source changes rather than silently
// replacing an unrelated stop, or reintroducing a place that no longer passes access checks.
import { MAX_STOPS } from '../../public/journey/tour-core.js';

const reviews = new Map([
  ['강원 강릉시', [['대관령어흘리관광지', '강릉 경포대와 경포호', 'khs']]],
  ['강원 영월군', [['라디오스타박물관', '별마로천문대', '15017323']]],
  ['강원 화천군', [['아리공원', '화천용암리선사유적', 'khs']]],
  ['경기 가평군', [[null, '칼봉산자연휴양림', '15013111']]],
  ['경남 고성군', [['고성도서관', '고성탈박물관', '15017323']]],
  ['경남 남해군', [['남해화전도서관', '남해탈공연박물관', '15017323']]],
  ['경남 함안군', [[null, '함안 동산정', 'khs']]],
  ['경남 합천군', [[null, '합천 호연정', 'khs']]],
  ['경북 성주군', [['성주도서관', '동방사지칠층석탑', 'khs']]],
  ['경북 안동시', [['북문시장', '안동구시장', '15012894']]],
  ['경북 포항시', [
    ['두호1시장', '죽도시장', '15012894'],
    ['창포메트로시티', '물빛공원', '15012890'],
  ]],
  ['전남 강진군', [['평동공원', '강진 금곡사 삼층석탑', 'khs']]],
  ['전남 곡성군', [['대신주말농장 정보화마을', '섬진강 침실습지', '15021141']]],
  ['전남 영암군', [[null, '장암정', 'khs']]],
  ['전남 진도군', [['진도도서관', '운림마을 정원', '15012890']]],
  ['전북 무주군', [['벽천공원', '향로산 자연휴양림', '15013111']]],
  ['전북 임실군', [[null, '사계절장미원', '15012890']]],
  ['전북 전주시', [['역사도심공원', '전주 경기전', 'khs']]],
  ['충남 공주시', [['산성문화공원', '공주 공산성', 'khs']]],
  ['충남 금산군', [
    ['중부프라자', '금산수삼센타', '15012894'],
    ['금산역사문화박물관', '금산인삼관', '15017323'],
  ]],
  ['충남 부여군', [['부여 군수리 사지', '부여 관북리 유적', 'khs']]],
  ['충남 태안군', [['충청남도태안교육청태안도서관', '태안 백화산성', 'city']]],
  ['충북 진천군', [['진천중앙시장', '대한성공회 진천성당', 'khs']]],
]);

const countyHighlights = new Map([
  ['강원 영월군', ['금강공원','영월 청령포','khs','1353200500000','Cheongnyeongpo Cape, Yeongwol']],
  ['강원 홍천군', ['활터녹색나눔숲','홍천박물관','15017323','4251000:2023-10-05:홍천박물관','Hongcheon Museum']],
  ['경남 함양군', ['하림공원','함양 함화루','khs','2113802580000','Hamhwaru Pavilion, Hamyang']],
  ['경북 울진군', ['울진도서관','울진향교 대성전','city','경북 울진군/울진향교 대성전','Daeseongjeon Hall at Uljin Confucian School']],
  ['경북 청송군', ['청송도서관','청송 소류정','khs','4413704970000','Soryujeong Pavilion, Cheongsong']],
  ['전남 고흥군', ['고흥평생교육관','고흥남휘루','khs','3413601830000','Namhwiru Pavilion, Goheung']],
  ['전남 구례군', ['조선수군출정공원','구례 오산 사성암 일원','khs','1353601110000','Saseongam Hermitage on Osan Mountain, Gurye']],
  ['전남 함평군', ['함평군립도서관','함평향교','khs','2113601130000','Hampyeong Confucian School']],
  ['전북 고창군', ['새마을공원','고창향교 대성전','city','전북 고창군/고창향교 대성전','Daeseongjeon Hall at Gochang Confucian School']],
  ['충북 보은군', ['보은군립도서관','보은 대야리 고분군','khs','2333301560000','Daeya-ri Ancient Tombs, Boeun']],
  ['충북 옥천군', ['가양도서관','옥천향교','khs','2113300970000','Okcheon Confucian School']],
]);

function highlighted(id,picks,valid,compatible) {
  if (!countyHighlights.has(id)) return picks;
  const [outgoing,name,source,ref] = countyHighlights.get(id);
  const matches = valid.filter(p => p.name === name && p.source === source && p.ref === ref);
  if (matches.length !== 1) throw Error(id + ' check the source record for ' + name);
  const next = matches[0];
  if (picks.some(p => p.name === name && p.ref === ref)) return picks;
  const index = picks.findIndex(p => p.name === outgoing);
  if (index < 0 || !picks.every((p,i) => i === index || compatible(p,next)))
    throw Error(id + ' changed route, please review ' + name);
  return picks.map((p,i) => i===index ? next : p);
}

export function reviewStops(id, picks, valid, compatible) {
  for (const [previous, name, source] of reviews.get(id) || []) {
    const matches = valid.filter(p => p.name === name && p.source === source);
    const candidate = matches[0];
    if (!candidate || matches.some(p => p.lat !== candidate.lat || p.lon !== candidate.lon))
      throw Error('Missing or ambiguous attraction: ' + id + ' ' + name);
    if (picks.includes(candidate)) continue;
    const index = previous === null ? picks.length : picks.findIndex(p => p.name === previous);
    if (index < 0 || index >= MAX_STOPS || !picks.every((p,i) => i === index || compatible(p,candidate)))
      throw Error('Review revised route: ' + id + ' ' + name);
    picks[index] = candidate;
  }
  return highlighted(id, picks, valid, compatible);
}
