// Literal URLs let the asset versioner update each province independently.
export const provinces = [
  ['강원', 'Gangwon', new URL('../../../data/village-programs/gw.json', import.meta.url)],
  ['경기', 'Gyeonggi', new URL('../../../data/village-programs/gg.json', import.meta.url)],
  ['경남', 'Gyeongnam', new URL('../../../data/village-programs/gn.json', import.meta.url)],
  ['경북', 'Gyeongbuk', new URL('../../../data/village-programs/gb.json', import.meta.url)],
  ['광주', 'Gwangju', new URL('../../../data/village-programs/gj.json', import.meta.url)],
  ['대구', 'Daegu', new URL('../../../data/village-programs/dg.json', import.meta.url)],
  ['대전', 'Daejeon', new URL('../../../data/village-programs/dj.json', import.meta.url)],
  ['부산', 'Busan', new URL('../../../data/village-programs/bs.json', import.meta.url)],
  ['세종시', 'Sejong', new URL('../../../data/village-programs/sj.json', import.meta.url)],
  ['울산', 'Ulsan', new URL('../../../data/village-programs/us.json', import.meta.url)],
  ['인천', 'Incheon', new URL('../../../data/village-programs/ic.json', import.meta.url)],
  ['전남', 'Jeonnam', new URL('../../../data/village-programs/jn.json', import.meta.url)],
  ['전북', 'Jeonbuk', new URL('../../../data/village-programs/jb.json', import.meta.url)],
  ['제주', 'Jeju', new URL('../../../data/village-programs/jj.json', import.meta.url)],
  ['충남', 'Chungnam', new URL('../../../data/village-programs/cn.json', import.meta.url)],
  ['충북', 'Chungbuk', new URL('../../../data/village-programs/cb.json', import.meta.url)],
];

// The extractor checks these positions against the recorded category order.
export const programs = [
  ['farming', '영농 체험'],
  ['craft', '만들기 체험'],
  ['food', '먹거리 체험'],
  ['rural', '농촌 생활'],
  ['nature', '자연 생태'],
  ['rest', '건강과 휴양'],
  ['games', '놀이 체험'],
  ['heritage', '전통 문화'],
  ['festival', '축제와 테마'],
  ['fishing', '어촌 생활'],
  ['sports', '레포츠 체험'],
];
