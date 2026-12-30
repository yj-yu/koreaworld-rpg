// Operators' trail ratings and lengths (m), checked 2026-12-30. Only factual values.
// Keys match the mapped names, including spelling variants. A line can be a fraction of a course.
// Use lengths for announcements only. Physics and pathfinding need the measured geometry.
const guides = {
  // High1 slope specifications (https://www.high1.com/ski/slopeView.do?key=748)
  // as reported at https://slopecam.kr/high1/slopes/. Athena I has no match.
  high1: {
    제우스1: ['초급', 2328], 제우스2: ['초급', 2198], 제우스3: ['초급', 1835],
    아테나3: ['초급', 1862], 아테나2: ['중급', 1666],
    헤라1: ['중급', 1508], 헤라2: ['중상급', 1301], 헤라3: ['상급', 1278],
    빅토리아1: ['상급', 1439], 빅토리아2: ['상급', 1382], 빅토리아3: ['최상급', 1311],
    아폴로1: ['상급', 1506], 아폴로2: ['상급', 863], 아폴로3: ['상급', 754],
    아폴로4: ['상급', 1569], 아폴로5: ['최상급', 1239], 아폴로6: ['상급', 1543],
  },
  // https://slopecam.kr/phoenix/slopes/ reports the resort table. The old OSM
  // labels include grades. Strip those where the current listing has a match.
  phoenix: {
    '도도(초급)': ['초급', 350, '도도'], '스패로우(초급)': ['초급', 978, '스패로우'],
    '펭귄(초급)': ['초급', 665, '펭귄'], '파노라마(초.중.급)': ['중급', 1450, '파노라마'],
    듀크: ['중상급', 818], '듀크(중급)': ['중상급', 818, '듀크'],
    '밸리(중급)': ['중상급', 1110, '밸리'], 슬로프스타일: ['중상급', 602],
    '환타지(상급)': ['상급', 503, '환타지'], '챔피언(중급)': ['상급', 960, '챔피언'],
    '디지(상급)': ['최상급', 866, '디지'], '파라다이스(상급)': ['최상급', 912, '파라다이스'],
    '모글(상급)': ['최상급', 319, '모글'],
  },
  // https://slopecam.kr/elysian/slopes/ reports the resort map. Keep measured lengths.
  elysian: {
    Rabbit: ['초급', null, '래빗'], Penda: ['초급', null, '팬더'],
    Dragon: ['중급', null, '드래곤'], Puma: ['중급', null, '퓨마'], Horse: ['중급', null, '호스'],
    Deer: ['중급', null, '디어'], Pegasus: ['중급', null, '페가수스'], Zebra: ['중급', null, '제브라'],
    Jeguar: ['최상급', null, '재규어'], Leopard: ['최상급', null, '래퍼드'],
  },
  // Eden Valley grades are part of the mapped OSM labels (public/data/ski/edenvalley.json).
  // They are not an operator confirmation of current opening or grooming.
  edenvalley: {
    '초급(베이직)': ['초급', null, '베이직'], '중급(우라누스)': ['중급', null, '우라누스'],
    '중급(주피터)': ['중급', null, '주피터'], '중급(새턴)': ['중급', null, '새턴'],
    '고급(비너스)': ['상급', null, '비너스'], '고급(머큐리)': ['상급', null, '머큐리'],
  },
  // https://yongpyong.co.kr/kor/skiNboard/introduce.do
  yongpyong: {
    옐로우: ['초급', 600], 뉴엘로우: ['초급', 350, '뉴옐로우'],
    메가그린: ['초중급', 1000], 핑크: ['초중급', 600],
    '레드 파라다이스': ['중급', 1000], 'Red Paradise': ['중급', 1000, '레드 파라다이스'],
    '골드 파라다이스': ['중급', 1520], '실버 파라다이스': ['중급', 1460], '레인보우 파라다이스': ['중급', 5600],
    골드환타스틱: ['중상급', 1850], 뉴레드: ['상급', 500], 블루: ['상급', 300], 골드계곡: ['상급', 1850, '골드밸리'],
    레인보우4: ['상급', 635], 레드: ['최상급', 1000], 실버: ['최상급', 1000], 뉴골드: ['최상급', 650],
    레인보우1: ['최상급', 1607], 레인보우2: ['최상급', 752], 레인보우3: ['최상급', 1046],
  },
  // https://m.alpensia.com/ski/introduction-slope.do?lang=ko
  alpensia: {
    Alpha: ['초급', 648], Bravo: ['중급', 1351], Charlie: ['최상급', 374],
    Delta: ['상급', 634], Eco: ['상급', 762, 'Echo'], Foxtrot: ['최상급', 826],
  },
  // https://www.mdysresort.com/ski/slope_lift.asp
  muju: {
    '서역기행 상단': ['초급', 3413, '서역기행'], '서역기행 하단': ['초급', 3413, '서역기행'],
    '이스턴 상단': ['초급', 374, '이스턴'], '이스턴 하단': ['초급', 374, '이스턴'],
    루키힐: ['중급', 721], 웨스턴: ['중급', 305], 터보: ['중급', 1430], 썬다운: ['중급', 577],
    프리웨이: ['상급', 879], 파노라마: ['상급', 737], '레이더스 하단': ['상급', 473], 야마가: ['상급', 1039],
    '레이더스 상단': ['최상급', 480], '스피츠 하단': ['초급', 720],
    '실크로드 하단': ['중급', 1714], '실크로드 상단': ['중급', 4386], 커넥션: ['중급', 1078],
    미뉴에트: ['상급', 1339], 모차르트: ['최상급', 520], 알레그로: ['최상급', 467], 왈츠: ['최상급', 111],
    카텐챠: ['최상급', 252, '카덴자'], 폴카: ['최상급', 428],
  },
  // https://wapi.wellihillipark.com/sub3/eng/ski_snowboard/ski_snowboard_02.asp
  // Wave and moguls share D+ but have different ratings. Leave that line alone.
  wellihilli: {
    '알파 A2': ['초급', 598], '알파 A3': ['초급', 539],
    '브라보 B1': ['중급', 1112], '브라보 B2': ['중급', 1038],
    '챌린지 C1': ['상급', 370], '챌린지 C2': ['상급', 275], '챌린지 C3': ['최상급', 504],
    '챌린지 C4': ['상급', 827], '챌린지 C5': ['상급', 661], '델타 D1': ['초급', 620],
    '에코 E1': ['최상급', 625], '에코 E2': ['상급', 650], '에코 E3': ['최상급', 351],
    '스타익스프레스 S1': ['중급', 1786], '스타익스프레스 S2': ['초급', 814],
  },
  // https://www.sonohotelsresorts.com/skiboard/aboutus
  // Hip-hop I and II have the same rating. Techno changes level at an unmapped boundary.
  vivaldi: {
    Ballards: ['초급', 508, 'Ballad'], Reggae: ['중상급', 570], Classic: ['중상급', 450],
    Funky: ['중상급', 575], 'Hip-hop': ['중상급', 240 + 620], Blues: ['초심', 365], Jazz: ['중급', 900],
  },
  // https://oakvalley.co.kr/ski/introduction/slope
  oakvalley: { I: ['초급'], F: ['중급'], G: ['중급'] },
};

export function course(id, r) {
  // Rock has been out of service since 2024/25. Keep its geometry for the underlying terrain.
  if (id === 'vivaldi' && r.name === 'Rock') return { closed: true, bare: true };
  const entry = guides[id]?.[r.name];
  if (!Array.isArray(entry)) return;
  const [rating, length, trail = r.name] = entry;
  return { rating, metres: length ?? r.length, trail };
}
